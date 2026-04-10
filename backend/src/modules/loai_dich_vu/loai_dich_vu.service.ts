import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, WhereOptions } from 'sequelize';
import { LoaiDichVu } from 'src/models/loai_dich_vu.model';
import { DichVu } from 'src/models/dich_vu.model';
import { NhatKyService } from '../nhat_ky/nhat_ky.service';

interface LoaiDichVuFilters {
  search?: string;
}

interface PagingParams {
  page: number;
  limit: number;
}

@Injectable()
export class LoaiDichVuService {
  constructor(
    @InjectModel(LoaiDichVu)
    private readonly loaiDichVuModel: typeof LoaiDichVu,
    private readonly nhatKyService: NhatKyService, // Thư ký đã sẵn sàng
  ) {}

  private buildWhere(filters: LoaiDichVuFilters): WhereOptions {
    const { search } = filters;
    const where: WhereOptions = {};

    if (search?.trim()) {
      const kw = `%${search.trim()}%`;
      Object.assign(where, {
        [Op.or]: [
          { TEN_LOAI: { [Op.iLike]: kw } },
          { MA_LOAI: { [Op.iLike]: kw } },
        ],
      });
    }

    return where;
  }

  async findAll(filters: LoaiDichVuFilters = {}) {
    const where = this.buildWhere(filters);
    return await this.loaiDichVuModel.findAll({
      where,
      order: [['ID', 'ASC']],
    });
  }

  async paginate(filters: LoaiDichVuFilters, paging: PagingParams) {
    const { page, limit } = paging;
    const offset = (page - 1) * limit;
    const where = this.buildWhere(filters);

    const { rows, count } = await this.loaiDichVuModel.findAndCountAll({
      where,
      limit,
      offset,
      order: [['ID', 'ASC']],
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

  private async taoMaLoaiTiepTheo(): Promise<string> {
    const dsLoai = await this.loaiDichVuModel.findAll({
      attributes: ['MA_LOAI'],
      raw: true,
    });

    if (!dsLoai || dsLoai.length === 0) {
      return 'LDV01';
    }

    const maxSo = dsLoai.reduce((max, item: any) => {
      const ma = String(item.MA_LOAI ?? '')
        .trim()
        .toUpperCase();

      const match = ma.match(/^LDV(\d+)$/);
      const so = match ? parseInt(match[1], 10) : 0;

      return so > max ? so : max;
    }, 0);

    const soTiepTheo = maxSo + 1;
    return `LDV${String(soTiepTheo).padStart(2, '0')}`;
  }

  async getById(id: number) {
    return await this.loaiDichVuModel.findByPk(id, {
      include: [{ model: DichVu }],
    });
  }

  // =======================================================
  // CÁC HÀM CÓ GHI NHẬT KÝ BÊN DƯỚI
  // =======================================================

  // 1. THÊM MỚI
  async create(data: Record<string, unknown>, userId: number) {
    const maLoai = await this.taoMaLoaiTiepTheo();

    const newItem = await this.loaiDichVuModel.create({
      ...data,
      MA_LOAI: maLoai,
    });

    // 🚀 Ghi log Thêm mới
    this.nhatKyService.ghiNhatKy({
      ID_TAI_KHOAN: userId,
      HANH_DONG: 'CREATE',
      BANG_TAC_DONG: 'LOAI_DICH_VU',
      RECORD_ID: newItem.ID, // Lấy ID vừa tạo
      DU_LIEU_MOI: newItem.toJSON(),
      GHI_CHU: `Thêm mới loại dịch vụ: ${newItem.TEN_LOAI || maLoai}`,
    });

    return newItem;
  }

  // 2. CẬP NHẬT
  async update(id: number, data: Record<string, unknown>, userId: number) {
    const item = await this.loaiDichVuModel.findByPk(id);

    if (!item) {
      return null;
    }

    // Lấy dữ liệu CŨ trước khi lưu cập nhật
    const duLieuCu = item.toJSON();

    const payload = { ...data } as Record<string, unknown>;
    delete payload.MA_LOAI;

    await item.update(payload);

    // 🚀 Ghi log Cập nhật
    this.nhatKyService.ghiNhatKy({
      ID_TAI_KHOAN: userId,
      HANH_DONG: 'UPDATE',
      BANG_TAC_DONG: 'LOAI_DICH_VU',
      RECORD_ID: item.ID,
      DU_LIEU_CU: duLieuCu, // Data cũ
      DU_LIEU_MOI: item.toJSON(), // Data mới sau khi update
      GHI_CHU: `Cập nhật loại dịch vụ: ${item.TEN_LOAI}`,
    });

    return item;
  }

  // 3. XÓA
  async remove(id: number, userId: number) {
    const item = await this.loaiDichVuModel.findByPk(id);

    if (!item) {
      return null;
    }

    // Lấy dữ liệu CŨ để nhỡ có xóa nhầm thì còn biết đường khôi phục
    const duLieuCu = item.toJSON();

    await item.destroy();

    // this.nhatKyService.ghiNhatKy({
    //   ID_TAI_KHOAN: userId,
    //   HANH_DONG: 'DELETE',
    //   BANG_TAC_DONG: 'LOAI_DICH_VU',
    //   RECORD_ID: item.ID,
    //   DU_LIEU_CU: duLieuCu, // Chỉ có data cũ bị xóa
    //   GHI_CHU: `Xóa loại dịch vụ: ${item.TEN_LOAI}`,
    // });

    return item;
  }
}
