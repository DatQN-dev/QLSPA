import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { Op, Sequelize, Transaction } from 'sequelize';

import { ConsultCallRequest } from '../../models/consult-call-request.model';
import {
  CONSULT_CALL_PROVIDER,
  CONSULT_CALL_STATUS,
} from './constants/consult-call.constant';
import {
  AcceptConsultCallDto,
  CancelConsultCallDto,
  CreateConsultCallDto,
  EndConsultCallDto,
  RejectConsultCallDto,
} from './dto/consult-call.dto';
import { ConsultCallGateway } from './consult-call.gateway';

interface Paging {
  page: number;
  limit: number;
}

interface ConsultCallFilters {
  status?: string;
  search?: string;
}

@Injectable()
export class ConsultCallService {
  constructor(
    @InjectConnection() private readonly sequelize: Sequelize,

    @InjectModel(ConsultCallRequest)
    private readonly consultCallRequestModel: typeof ConsultCallRequest,

    private readonly consultCallGateway: ConsultCallGateway,
  ) {}

  private validatePayload<T>(schema: any, payload: T): T {
    const { error, value } = schema.validate(payload, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      throw new BadRequestException(
        error.details.map((item: any) => item.message).join(', '),
      );
    }

    return value;
  }

  private normalizePhone(phone: string) {
    return phone.replace(/\s+/g, '');
  }

  private normalizeNullableString(value?: string | null) {
    if (value == null) return null;

    const trimmed = value.trim();
    return trimmed.length ? trimmed : null;
  }

  private async generateRequestCode(transaction?: Transaction) {
    const now = new Date();
    const yyyymmdd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
      2,
      '0',
    )}${String(now.getDate()).padStart(2, '0')}`;

    const countToday = await this.consultCallRequestModel.count({
      where: {
        CREATED_AT: {
          [Op.gte]: new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate(),
            0,
            0,
            0,
            0,
          ),
          [Op.lt]: new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate() + 1,
            0,
            0,
            0,
            0,
          ),
        },
      },
      transaction,
    });

    return `TVG-${yyyymmdd}-${String(countToday + 1).padStart(4, '0')}`;
  }

  private async ensureNoActiveRequestByPhone(
    phone: string,
    transaction?: Transaction,
  ) {
    const existing = await this.consultCallRequestModel.findOne({
      where: {
        SO_DIEN_THOAI: phone,
        TRANG_THAI: {
          [Op.in]: [
            CONSULT_CALL_STATUS.PENDING,
            CONSULT_CALL_STATUS.RINGING,
            CONSULT_CALL_STATUS.ACCEPTED,
          ],
        },
      },
      order: [['ID', 'DESC']],
      transaction,
    });

    if (existing) {
      throw new BadRequestException(
        'Số điện thoại này đang có một yêu cầu gọi tư vấn chưa kết thúc',
      );
    }
  }

  private async getByIdOrThrow(id: number, transaction?: Transaction) {
    const request = await this.consultCallRequestModel.findByPk(id, {
      transaction,
      ...(transaction ? { lock: transaction.LOCK.UPDATE } : {}),
    });

    if (!request) {
      throw new NotFoundException(`Không tìm thấy yêu cầu gọi với ID ${id}`);
    }

    return request;
  }

  private async createVoiceSession(requestId: number) {
    const roomCode = `consult_call_${requestId}_${Date.now()}`;

    return {
      provider: CONSULT_CALL_PROVIDER.AGORA,
      roomCode,
      rtcToken: null, // nối Agora thật thì generate token ở đây
    };
  }

  async paginateForAdmin(filters: ConsultCallFilters, paging: Paging) {
    const where: Record<string | symbol, any> = {};
    const page = Math.max(1, Number(paging.page || 1));
    const limit = Math.max(1, Number(paging.limit || 20));
    const offset = (page - 1) * limit;

    if (filters.status?.trim()) {
      where.TRANG_THAI = filters.status.trim();
    }

    if (filters.search?.trim()) {
      const keyword = filters.search.trim();

      where[Op.or] = [
        { MA_YEU_CAU: { [Op.like]: `%${keyword}%` } },
        { HO_TEN: { [Op.like]: `%${keyword}%` } },
        { SO_DIEN_THOAI: { [Op.like]: `%${keyword}%` } },
      ];
    }

    const { rows, count } = await this.consultCallRequestModel.findAndCountAll({
      where,
      limit,
      offset,
      order: [['ID', 'DESC']],
    });

    return {
      data: rows,
      pagination: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit),
      },
    };
  }

  async getById(id: number) {
    return await this.consultCallRequestModel.findByPk(id);
  }

  async createRequest(payload: CreateConsultCallDto) {
    const data = this.validatePayload(
      CreateConsultCallDto.VALIDATE_SCHEMA,
      payload,
    );

    let created: ConsultCallRequest | null = null;

    await this.sequelize.transaction(async (transaction) => {
      const soDienThoai = this.normalizePhone(data.SO_DIEN_THOAI);

      await this.ensureNoActiveRequestByPhone(soDienThoai, transaction);

      const maYeuCau = await this.generateRequestCode(transaction);

      created = await this.consultCallRequestModel.create(
        {
          MA_YEU_CAU: maYeuCau,
          KHACH_HANG_ID: data.KHACH_HANG_ID ?? null,
          HO_TEN: data.HO_TEN.trim(),
          SO_DIEN_THOAI: soDienThoai,
          NOI_DUNG: this.normalizeNullableString(data.NOI_DUNG),
          TRANG_THAI: CONSULT_CALL_STATUS.PENDING,
          ADMIN_ID: null,
          ROOM_CODE: null,
          PROVIDER: null,
          RINGING_AT: null,
          ACCEPTED_AT: null,
          REJECTED_AT: null,
          CANCELLED_AT: null,
          ENDED_AT: null,
          REJECT_REASON: null,
          END_REASON: null,
        } as Partial<ConsultCallRequest>,
        { transaction },
      );
    });

    this.consultCallGateway.notifyAdminsNewRequest(created);

    return created;
  }

  async acceptRequest(
    id: number,
    adminId: number,
    payload: AcceptConsultCallDto,
  ) {
    if (!Number.isInteger(adminId) || adminId <= 0) {
      throw new BadRequestException('Không xác định được admin');
    }

    const data = this.validatePayload(
      AcceptConsultCallDto.VALIDATE_SCHEMA,
      payload,
    );

    let updated: ConsultCallRequest | null = null;
    let voiceSession: any = null;

    await this.sequelize.transaction(async (transaction) => {
      const request = await this.getByIdOrThrow(id, transaction);

      if (request.TRANG_THAI !== CONSULT_CALL_STATUS.PENDING) {
        throw new BadRequestException('Yêu cầu này không còn ở trạng thái chờ');
      }

      voiceSession = await this.createVoiceSession(request.ID);

      await request.update(
        {
          TRANG_THAI: CONSULT_CALL_STATUS.ACCEPTED,
          ADMIN_ID: adminId,
          PROVIDER: data.PROVIDER ?? voiceSession.provider,
          ROOM_CODE: voiceSession.roomCode,
          RINGING_AT: new Date(),
          ACCEPTED_AT: new Date(),
          REJECTED_AT: null,
          CANCELLED_AT: null,
          ENDED_AT: null,
          REJECT_REASON: null,
        } as Partial<ConsultCallRequest>,
        { transaction },
      );

      updated = await this.consultCallRequestModel.findByPk(id, {
        transaction,
      });
    });

    this.consultCallGateway.notifyAdminsUpdated(updated);
    this.consultCallGateway.notifyCustomerAccepted(id, {
      request: updated,
      roomCode: voiceSession?.roomCode ?? null,
      provider: voiceSession?.provider ?? null,
      rtcToken: voiceSession?.rtcToken ?? null,
    });

    return {
      request: updated,
      roomCode: voiceSession?.roomCode ?? null,
      provider: voiceSession?.provider ?? null,
      rtcToken: voiceSession?.rtcToken ?? null,
    };
  }

  async rejectRequest(
    id: number,
    adminId: number,
    payload: RejectConsultCallDto,
  ) {
    if (!Number.isInteger(adminId) || adminId <= 0) {
      throw new BadRequestException('Không xác định được admin');
    }

    const data = this.validatePayload(
      RejectConsultCallDto.VALIDATE_SCHEMA,
      payload,
    );

    let updated: ConsultCallRequest | null = null;

    await this.sequelize.transaction(async (transaction) => {
      const request = await this.getByIdOrThrow(id, transaction);

      // Thay vì dùng includes, dùng toán tử !== để tránh lỗi Type của TypeScript
      if (
        request.TRANG_THAI !== CONSULT_CALL_STATUS.PENDING &&
        request.TRANG_THAI !== CONSULT_CALL_STATUS.RINGING
      ) {
        throw new BadRequestException(
          'Chỉ được từ chối yêu cầu đang chờ hoặc đang rung',
        );
      }

      await request.update(
        {
          TRANG_THAI: CONSULT_CALL_STATUS.REJECTED,
          ADMIN_ID: adminId,
          REJECTED_AT: new Date(),
          REJECT_REASON: this.normalizeNullableString(data.REASON),
        } as Partial<ConsultCallRequest>,
        { transaction },
      );

      updated = await this.consultCallRequestModel.findByPk(id, {
        transaction,
      });
    });

    this.consultCallGateway.notifyAdminsUpdated(updated);
    this.consultCallGateway.notifyCustomerRejected(id, updated);

    return updated;
  }

  async cancelRequest(id: number, payload: CancelConsultCallDto) {
    const data = this.validatePayload(
      CancelConsultCallDto.VALIDATE_SCHEMA,
      payload,
    );

    let updated: ConsultCallRequest | null = null;

    await this.sequelize.transaction(async (transaction) => {
      const request = await this.getByIdOrThrow(id, transaction);

      // Thay vì dùng includes, dùng toán tử !== để tránh lỗi Type của TypeScript
      if (
        request.TRANG_THAI !== CONSULT_CALL_STATUS.PENDING &&
        request.TRANG_THAI !== CONSULT_CALL_STATUS.RINGING
      ) {
        throw new BadRequestException(
          'Chỉ được huỷ yêu cầu đang chờ hoặc đang rung',
        );
      }

      await request.update(
        {
          TRANG_THAI: CONSULT_CALL_STATUS.CANCELLED,
          CANCELLED_AT: new Date(),
          END_REASON: this.normalizeNullableString(data.REASON),
        } as Partial<ConsultCallRequest>,
        { transaction },
      );

      updated = await this.consultCallRequestModel.findByPk(id, {
        transaction,
      });
    });

    this.consultCallGateway.notifyAdminsCancelled(updated);
    this.consultCallGateway.notifyCustomerCancelled(id, updated);

    return updated;
  }

  async endCall(id: number, adminId: number, payload: EndConsultCallDto) {
    if (!Number.isInteger(adminId) || adminId <= 0) {
      throw new BadRequestException('Không xác định được admin');
    }

    const data = this.validatePayload(
      EndConsultCallDto.VALIDATE_SCHEMA,
      payload,
    );

    let updated: ConsultCallRequest | null = null;

    await this.sequelize.transaction(async (transaction) => {
      const request = await this.getByIdOrThrow(id, transaction);

      if (request.TRANG_THAI !== CONSULT_CALL_STATUS.ACCEPTED) {
        throw new BadRequestException(
          'Chỉ được kết thúc cuộc gọi đang diễn ra',
        );
      }

      await request.update(
        {
          TRANG_THAI: CONSULT_CALL_STATUS.ENDED,
          ADMIN_ID: request.ADMIN_ID ?? adminId,
          ENDED_AT: new Date(),
          END_REASON: this.normalizeNullableString(data.REASON),
        } as Partial<ConsultCallRequest>,
        { transaction },
      );

      updated = await this.consultCallRequestModel.findByPk(id, {
        transaction,
      });
    });

    this.consultCallGateway.notifyAdminsUpdated(updated);
    this.consultCallGateway.notifyCustomerEnded(id, updated);

    return updated;
  }
}
