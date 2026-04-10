import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { SanPham } from 'src/models/san_pham.model';

type PaginateFilters = {
  search?: string;
};

type PagingParams = {
  page: number;
  limit: number;
};

type CreateSanPhamData = {
  TEN_SAN_PHAM: string;
  HINH_ANH?: string | null;
  GIA_BAN?: number;
  DANG_HOAT_DONG?: boolean;
  SO_LUONG_TON?: number;
  HAN_SU_DUNG?: Date | null;
};

type UpdateSanPhamData = Partial<CreateSanPhamData> & {
  MA_SAN_PHAM?: string;
};

@Injectable()
export class SanPhamService {
  constructor(
    @InjectModel(SanPham)
    private readonly sanPhamModel: typeof SanPham,
  ) {}

  private async generateMaSanPham(): Promise<string> {
    const lastSanPham = await this.sanPhamModel.findOne({
      order: [['ID', 'DESC']],
      attributes: ['MA_SAN_PHAM', 'ID'],
    });

    if (!lastSanPham?.MA_SAN_PHAM) {
      return 'SP0001';
    }

    const match = String(lastSanPham.MA_SAN_PHAM).match(/\d+$/);
    const lastNumber = match ? Number(match[0]) : 0;
    const newNumber = lastNumber + 1;

    return `SP${String(newNumber).padStart(4, '0')}`;
  }

  async paginate(filters: PaginateFilters, paging: PagingParams) {
    const { search } = filters;
    const { page, limit } = paging;

    const offset = (page - 1) * limit;
    const where: Record<string | symbol, unknown> = {};

    if (search?.trim()) {
      const kw = `%${search.trim()}%`;

      where[Op.or] = [
        { TEN_SAN_PHAM: { [Op.iLike]: kw } },
        { MA_SAN_PHAM: { [Op.iLike]: kw } },
        { HINH_ANH: { [Op.iLike]: kw } },
      ];
    }

    const { rows, count } = await this.sanPhamModel.findAndCountAll({
      where,
      limit,
      offset,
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

  async create(data: CreateSanPhamData) {
    let maSanPham = await this.generateMaSanPham();

    while (
      await this.sanPhamModel.findOne({
        where: { MA_SAN_PHAM: maSanPham },
      })
    ) {
      maSanPham = await this.generateMaSanPham();
    }

    return await this.sanPhamModel.create({
      ...data,
      MA_SAN_PHAM: maSanPham,
    });
  }

  async getById(id: number) {
    return await this.sanPhamModel.findByPk(id);
  }

  async update(id: number, data: UpdateSanPhamData) {
    const sanPham = await this.sanPhamModel.findByPk(id);

    if (!sanPham) {
      return null;
    }

    if (data.MA_SAN_PHAM && data.MA_SAN_PHAM !== sanPham.MA_SAN_PHAM) {
      const existed = await this.sanPhamModel.findOne({
        where: {
          MA_SAN_PHAM: data.MA_SAN_PHAM,
          ID: { [Op.ne]: id },
        },
      });

      if (existed) {
        throw new BadRequestException(
          `Mã sản phẩm ${data.MA_SAN_PHAM} đã tồn tại`,
        );
      }
    }

    await sanPham.update(data);
    return sanPham;
  }

  async remove(id: number) {
    const sanPham = await this.sanPhamModel.findByPk(id);

    if (!sanPham) {
      return null;
    }

    await sanPham.destroy();
    return sanPham;
  }
}
