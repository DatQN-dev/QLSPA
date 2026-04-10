import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';

import { DichVu } from 'src/models/dich_vu.model';
import { KhachHang } from 'src/models/khach_hang.model';
import { LichHen, AppointmentStatus } from 'src/models/lich_hen.model';
import { NhanVien } from 'src/models/nhan_vien.model';

type PaginateFilters = {
  search?: string;
  TRANG_THAI?: AppointmentStatus;
  KHACH_HANG_ID?: number;
};

type PagingParams = {
  page: number;
  limit: number;
};

type CreateLichHenData = {
  MA_LICH_HEN?: string;
  KHACH_HANG_ID: number;
  NHAN_VIEN_ID?: number | null;
  DICH_VU_ID: number;
  NGAY_HEN: Date | string;
  GIO_BAT_DAU: string;
  GIO_KET_THUC: string;
  TRANG_THAI?: AppointmentStatus;
  GHI_CHU?: string | null;
};

type UpdateLichHenData = Partial<CreateLichHenData>;

function timeToMinutes(time: string): number {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
}

@Injectable()
export class LichHenService {
  constructor(
    @InjectModel(LichHen)
    private readonly lichHenModel: typeof LichHen,

    @InjectModel(DichVu)
    private readonly dichVuModel: typeof DichVu,

    @InjectModel(KhachHang)
    private readonly khachHangModel: typeof KhachHang,

    @InjectModel(NhanVien)
    private readonly nhanVienModel: typeof NhanVien,
  ) {}

  async paginate(filters: PaginateFilters, paging: PagingParams) {
    const { search, TRANG_THAI, KHACH_HANG_ID } = filters;
    const { page, limit } = paging;

    const offset = (page - 1) * limit;
    const where: Record<string | symbol, unknown> = {};

    if (TRANG_THAI) {
      where.TRANG_THAI = TRANG_THAI;
    }

    if (KHACH_HANG_ID) {
      console.log(
        '=> 1. GỬI LÊN KHACH_HANG_ID / TAI_KHOAN_ID LÀ:',
        KHACH_HANG_ID,
      );

      const khachHang = await this.khachHangModel.findOne({
        where: { TAI_KHOAN_ID: KHACH_HANG_ID },
      });

      if (khachHang) {
        console.log(
          '=> 2. ĐÃ TÌM THẤY KHÁCH HÀNG! ID CỦA KHÁCH HÀNG LÀ:',
          khachHang.ID,
        );
        where.KHACH_HANG_ID = khachHang.ID;
      } else {
        console.log(
          '=> 2. KHÔNG CÓ KHÁCH HÀNG NÀO CÓ TAI_KHOAN_ID =',
          KHACH_HANG_ID,
        );
        // Gắn ID = -1 để nó trả về mảng rỗng thay vì ném lỗi sập hệ thống
        where.KHACH_HANG_ID = -1;
      }
    }

    if (search?.trim()) {
      const kw = `%${search.trim()}%`;
      where[Op.or] = [
        { MA_LICH_HEN: { [Op.iLike]: kw } },
        { '$KHACH_HANG.HO_TEN$': { [Op.iLike]: kw } },
        { '$KHACH_HANG.SO_DIEN_THOAI$': { [Op.iLike]: kw } },
        { '$NHAN_VIEN.HO_TEN$': { [Op.iLike]: kw } },
        { '$DICH_VU.TEN_DICH_VU$': { [Op.iLike]: kw } },
      ];
    }

    const { rows, count } = await this.lichHenModel.findAndCountAll({
      where,
      limit,
      offset,
      include: [
        { model: KhachHang, required: false },
        { model: NhanVien, required: false },
        { model: DichVu, required: false },
      ],
      order: [['ID', 'DESC']],
      distinct: true,
    });

    return {
      data: rows,
      meta: {
        totalItems: count,
        itemCount: rows.length,
        itemsPerPage: limit,
        totalPages: Math.max(1, Math.ceil(count / limit)),
        currentPage: page,
      },
    };
  }

  async notificationList(query: { limit?: string }) {
    const limit = Number(query?.limit) > 0 ? Number(query.limit) : 6;

    const data = await this.lichHenModel.findAll({
      where: { DA_DOC: false },
      limit,
      include: [
        { model: KhachHang, required: false },
        { model: DichVu, required: false },
      ],
      order: [['ID', 'DESC']],
    });

    return { data };
  }

  async notificationCount() {
    const count = await this.lichHenModel.count({
      where: { DA_DOC: false },
    });
    return { count };
  }

  async markAsRead(id: number) {
    const [affectedCount] = await this.lichHenModel.update(
      { DA_DOC: true } as any,
      { where: { ID: id } },
    );
    return affectedCount > 0;
  }

  async create(data: CreateLichHenData) {
    await this.validateRelations(data);
    this.validateTimeRange(data.GIO_BAT_DAU, data.GIO_KET_THUC);

    const maLichHen = data.MA_LICH_HEN?.trim() || this.generateMaLichHen();

    const existedCode = await this.lichHenModel.findOne({
      where: { MA_LICH_HEN: maLichHen },
    });

    if (existedCode) {
      throw new BadRequestException(`Mã lịch hẹn ${maLichHen} đã tồn tại`);
    }

    return await this.lichHenModel.create({
      ...data,
      MA_LICH_HEN: maLichHen,
      TRANG_THAI: data.TRANG_THAI ?? AppointmentStatus.PENDING,
      DA_DOC: false,
    } as any);
  }

  async getById(id: number) {
    return await this.lichHenModel.findByPk(id, {
      include: [{ model: KhachHang }, { model: NhanVien }, { model: DichVu }],
    });
  }

  async update(id: number, data: UpdateLichHenData) {
    const appointment = await this.lichHenModel.findByPk(id);
    if (!appointment) return null;

    // Validate logic nếu có update giờ
    if (data.GIO_BAT_DAU && data.GIO_KET_THUC) {
      this.validateTimeRange(data.GIO_BAT_DAU, data.GIO_KET_THUC);
    } else if (data.GIO_BAT_DAU || data.GIO_KET_THUC) {
      const start = data.GIO_BAT_DAU || appointment.getDataValue('GIO_BAT_DAU');
      const end = data.GIO_KET_THUC || appointment.getDataValue('GIO_KET_THUC');
      this.validateTimeRange(start, end);
    }

    await appointment.update(data);
    return appointment;
  }

  async remove(id: number) {
    const appointment = await this.lichHenModel.findByPk(id);
    if (!appointment) return null;
    await appointment.destroy();
    return appointment;
  }

  async getHistoryByTaiKhoanId(taiKhoanId: number) {
    const khachHangs = await this.khachHangModel.findAll({
      where: { TAI_KHOAN_ID: taiKhoanId },
    });

    if (!khachHangs || khachHangs.length === 0) {
      return [];
    }

    const khachHangIds = khachHangs.map((kh) => kh.ID);

    const lichHens = await this.lichHenModel.findAll({
      where: {
        KHACH_HANG_ID: { [Op.in]: khachHangIds },
      },
      include: [{ model: DichVu, required: false }],
      order: [
        ['NGAY_HEN', 'DESC'],
        ['GIO_BAT_DAU', 'DESC'],
      ],
    });

    return this.formatLichHenForFrontend(lichHens);
  }

  async traCuuTheoSdt(sdt: string) {
    const lichHens = await this.lichHenModel.findAll({
      include: [
        {
          model: KhachHang,
          where: { SO_DIEN_THOAI: sdt },
          required: true,
        },
        {
          model: DichVu,
          required: false,
        },
      ],
      order: [
        ['NGAY_HEN', 'DESC'],
        ['GIO_BAT_DAU', 'DESC'],
      ],
    });

    return this.formatLichHenForFrontend(lichHens);
  }

  private formatLichHenForFrontend(lichHens: any[]) {
    return lichHens.map((lh: any) => {
      const item = lh as any;

      return {
        ID: item.ID,
        NGAY_HEN: item.NGAY_HEN,
        GIO_BAT_DAU: item.GIO_BAT_DAU,
        GIO_KET_THUC: item.GIO_KET_THUC,
        TRANG_THAI: item.TRANG_THAI,
        DICH_VU_NAME: item.DICH_VU?.TEN_DICH_VU || 'Chưa xác định',
        GIA_TIEN: item.DICH_VU?.GIA_DICH_VU || 0,
        HINH_ANH_URL: item.DICH_VU?.HINH_ANH_URL || null,
        // Gắn thêm object KHACH_HANG để frontend bóc xuất tên hiển thị (lookupCustomerName)
        KHACH_HANG: {
          HO_TEN: item.KHACH_HANG?.HO_TEN || 'Khách hàng',
        },
      };
    });
  }

  private generateMaLichHen() {
    return `LH${Date.now()}`;
  }

  private validateTimeRange(start: string, end: string) {
    if (timeToMinutes(start) >= timeToMinutes(end)) {
      throw new BadRequestException('Giờ bắt đầu phải nhỏ hơn giờ kết thúc');
    }
  }

  private async validateRelations(data: any) {
    const khachHang = await this.khachHangModel.findByPk(data.KHACH_HANG_ID);
    if (!khachHang)
      throw new NotFoundException(
        'Không tìm thấy khách hàng trong cơ sở dữ liệu',
      );

    const dichVu = await this.dichVuModel.findByPk(data.DICH_VU_ID);
    if (!dichVu)
      throw new NotFoundException('Dịch vụ này không tồn tại hoặc đã bị xóa');
  }
}
