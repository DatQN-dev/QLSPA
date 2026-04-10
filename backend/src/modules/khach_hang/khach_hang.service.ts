import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { KhachHang } from 'src/models/khach_hang.model';
import { LichHen } from 'src/models/lich_hen.model';

@Injectable()
export class KhachHangService {
  constructor(
    @InjectModel(KhachHang)
    private readonly khachHangModel: typeof KhachHang,
  ) {}

  async paginate(
    filters: { search?: string; status?: string },
    paging: { page: number; limit: number },
  ) {
    const { search, status } = filters;
    const { page, limit } = paging;

    const offset = (page - 1) * limit;
    const where: Record<string | symbol, any> = {};

    if (status !== undefined && status !== '') {
      where.DANG_HOAT_DONG = status === 'true';
    }

    if (search?.trim()) {
      const kw = `%${search.trim()}%`;

      where[Op.or] = [
        { HO_TEN: { [Op.iLike]: kw } },
        { SO_DIEN_THOAI: { [Op.iLike]: kw } },
        { MA_KHACH_HANG: { [Op.iLike]: kw } },
        { EMAIL: { [Op.iLike]: kw } },
        { DIA_CHI: { [Op.iLike]: kw } },
      ];
    }

    const { rows, count } = await this.khachHangModel.findAndCountAll({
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

  private generateMaKhachHang() {
    return `KH${Date.now()}`;
  }

  async create(data: any) {
    let existingKhachHang: KhachHang | null = null;

    if (data.SO_DIEN_THOAI) {
      existingKhachHang = await this.khachHangModel.findOne({
        where: { SO_DIEN_THOAI: data.SO_DIEN_THOAI },
      });
    }

    // 2. Nếu không tìm thấy bằng SĐT, mới tìm dự phòng bằng TAI_KHOAN_ID
    if (!existingKhachHang && data.TAI_KHOAN_ID) {
      existingKhachHang = await this.khachHangModel.findOne({
        where: { TAI_KHOAN_ID: data.TAI_KHOAN_ID },
      });
    }

    if (existingKhachHang) {
      await existingKhachHang.update({
        HO_TEN: data.HO_TEN || existingKhachHang.HO_TEN,
        SO_DIEN_THOAI: data.SO_DIEN_THOAI || existingKhachHang.SO_DIEN_THOAI,
        EMAIL: data.EMAIL || existingKhachHang.EMAIL,
        DIA_CHI: data.DIA_CHI || existingKhachHang.DIA_CHI,
        TAI_KHOAN_ID: data.TAI_KHOAN_ID || existingKhachHang.TAI_KHOAN_ID,
      });

      return existingKhachHang;
    }

    const maKhachHang =
      data.MA_KHACH_HANG && String(data.MA_KHACH_HANG).trim()
        ? data.MA_KHACH_HANG
        : this.generateMaKhachHang();

    return await this.khachHangModel.create({
      ...data,
      MA_KHACH_HANG: maKhachHang,
      DANG_HOAT_DONG:
        data.DANG_HOAT_DONG !== undefined ? data.DANG_HOAT_DONG : true,
    });
  }

  async getById(id: number) {
    return await this.khachHangModel.findByPk(id, {
      include: [{ model: LichHen }],
    });
  }

  async update(id: number, data: any) {
    const customer = await this.khachHangModel.findByPk(id);

    if (!customer) {
      return null;
    }

    await customer.update(data);
    return customer;
  }

  async remove(id: number) {
    const customer = await this.khachHangModel.findByPk(id);

    if (!customer) {
      throw new NotFoundException('Khách hàng không tồn tại.');
    }

    const soLichHen = await LichHen.count({
      where: { KHACH_HANG_ID: id },
    });

    if (soLichHen > 0) {
      throw new ConflictException(
        'Không thể xoá khách hàng này vì đang có lịch hẹn liên kết. Vui lòng xoá hoặc cập nhật lịch hẹn trước.',
      );
    }

    await customer.destroy();

    return {
      message: 'Xoá khách hàng thành công.',
    };
  }
}
