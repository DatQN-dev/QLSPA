import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { DichVu } from 'src/models/dich_vu.model';
import { LoaiDichVu } from 'src/models/loai_dich_vu.model';

type PaginateFilters = {
  search?: string;
  loaiId?: string;
};

type PagingParams = {
  page: number;
  limit: number;
};

type CreateDichVuData = {
  MA_DICH_VU?: string;
  TEN_DICH_VU: string;
  MO_TA?: string | null;
  GIA_DICH_VU: number;
  THOI_LUONG_PHUT: number;
  DANG_HOAT_DONG?: boolean;
  HINH_ANH_URL?: string | null;
  LOAI_DICH_VU_ID: number;
};

type UpdateDichVuData = Partial<CreateDichVuData>;

@Injectable()
export class DichVuService {
  constructor(
    @InjectModel(DichVu)
    private readonly dichVuModel: typeof DichVu,
  ) {}

  private async generateMaDichVu() {
    const lastDichVu = await this.dichVuModel.findOne({
      order: [['ID', 'DESC']],
    });

    if (!lastDichVu?.MA_DICH_VU) {
      return 'DV0001';
    }

    const match = lastDichVu.MA_DICH_VU.match(/(\d+)$/);
    const lastNumber = match ? Number(match[1]) : 0;
    const nextNumber = lastNumber + 1;

    return `DV${String(nextNumber).padStart(4, '0')}`;
  }

  async paginate(filters: PaginateFilters, paging: PagingParams) {
    const { search, loaiId } = filters;
    const { page, limit } = paging;

    const offset = (page - 1) * limit;
    const where: Record<string | symbol, unknown> = {};

    if (loaiId?.trim()) {
      where.LOAI_DICH_VU_ID = Number(loaiId);
    }

    if (search?.trim()) {
      const kw = `%${search.trim()}%`;

      where[Op.or] = [
        { TEN_DICH_VU: { [Op.iLike]: kw } },
        { MA_DICH_VU: { [Op.iLike]: kw } },
        { HINH_ANH_URL: { [Op.iLike]: kw } },
      ];
    }

    const { rows, count } = await this.dichVuModel.findAndCountAll({
      where,
      limit,
      offset,
      include: [{ model: LoaiDichVu }],
      order: [['ID', 'DESC']],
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

  async create(data: CreateDichVuData) {
    let maDichVu = data.MA_DICH_VU?.trim();

    if (!maDichVu) {
      maDichVu = await this.generateMaDichVu();
    } else {
      const existed = await this.dichVuModel.findOne({
        where: { MA_DICH_VU: maDichVu },
      });

      if (existed) {
        throw new BadRequestException(`Mã dịch vụ ${maDichVu} đã tồn tại`);
      }
    }

    return await this.dichVuModel.create({
      ...data,
      MA_DICH_VU: maDichVu,
    });
  }

  async getById(id: number) {
    return await this.dichVuModel.findByPk(id, {
      include: [{ model: LoaiDichVu }],
    });
  }

  async update(id: number, data: UpdateDichVuData) {
    const dichVu = await this.dichVuModel.findByPk(id);

    if (!dichVu) {
      return null;
    }

    if (data.MA_DICH_VU && data.MA_DICH_VU !== dichVu.MA_DICH_VU) {
      const existed = await this.dichVuModel.findOne({
        where: {
          MA_DICH_VU: data.MA_DICH_VU,
          ID: { [Op.ne]: id },
        },
      });

      if (existed) {
        throw new BadRequestException(
          `Mã dịch vụ ${data.MA_DICH_VU} đã tồn tại`,
        );
      }
    }

    await dichVu.update(data);
    return dichVu;
  }

  async remove(id: number) {
    const dichVu = await this.dichVuModel.findByPk(id);

    if (!dichVu) {
      return null;
    }

    await dichVu.destroy();
    return dichVu;
  }
}
