import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { NhatKyHoatDong } from '../../models/nhat-ky-hoat-dong.model';

export interface LogDataDto {
  ID_TAI_KHOAN: number;
  HANH_DONG: string;
  BANG_TAC_DONG: string;
  RECORD_ID?: number;
  DU_LIEU_CU?: Record<string, any> | null;
  DU_LIEU_MOI?: Record<string, any> | null;
  GHI_CHU?: string;
}

@Injectable()
export class NhatKyService {
  private readonly logger = new Logger(NhatKyService.name);

  constructor(
    @InjectModel(NhatKyHoatDong)
    private readonly nhatKyModel: typeof NhatKyHoatDong,
  ) {}

  async ghiNhatKy(data: LogDataDto): Promise<void> {
    try {
      await this.nhatKyModel.create({
        ID_TAI_KHOAN: data.ID_TAI_KHOAN,
        HANH_DONG: data.HANH_DONG,
        BANG_TAC_DONG: data.BANG_TAC_DONG,
        RECORD_ID: data.RECORD_ID || null,
        DU_LIEU_CU: data.DU_LIEU_CU || null,
        DU_LIEU_MOI: data.DU_LIEU_MOI || null,
        GHI_CHU: data.GHI_CHU || '',
      });
    } catch (error: any) {
      this.logger.error(
        `Lỗi khi ghi nhật ký hoạt động: ${error.message}`,
        error.stack,
      );
    }
  }

  async layDanhSachNhatKy(
    page: number = 1,
    limit: number = 10,
    isGetAll: boolean = false,
  ) {
    const currentPage = Math.max(1, page);
    const offset = (currentPage - 1) * limit;

    const queryOptions: any = {
      order: [['CREATED_AT', 'DESC']],
      include: [
        {
          association: 'TAI_KHOAN',
          attributes: ['HO_TEN', 'EMAIL', 'VAI_TRO'],
        },
      ],
    };

    if (!isGetAll) {
      queryOptions.limit = limit;
      queryOptions.offset = offset;
    }

    const { rows, count } =
      await this.nhatKyModel.findAndCountAll(queryOptions);

    return {
      data: rows,
      meta: {
        totalItems: count,
        itemCount: rows.length,
        itemsPerPage: isGetAll ? count : limit,
        totalPages: isGetAll ? 1 : Math.max(1, Math.ceil(count / limit)),
        currentPage: currentPage,
      },
    };
  }
}
