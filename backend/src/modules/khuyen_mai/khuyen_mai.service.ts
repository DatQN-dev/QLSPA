import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { KhuyenMai } from 'src/models/khuyen_mai.model';
import { LichHen } from 'src/models/lich_hen.model'; // Bổ sung để đếm số lần đi Spa

@Injectable()
export class KhuyenMaiService {
  constructor(
    @InjectModel(KhuyenMai)
    private readonly khuyenMaiModel: typeof KhuyenMai,

    @InjectModel(LichHen)
    private readonly lichHenModel: typeof LichHen,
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
      where.TRANG_THAI = status === 'true';
    }

    if (search?.trim()) {
      const kw = `%${search.trim()}%`;

      where[Op.or] = [
        { TEN_KHUYEN_MAI: { [Op.like]: kw } },
        { MA_KHUYEN_MAI: { [Op.like]: kw } },
        { MO_TA: { [Op.like]: kw } },
      ];
    }

    const { rows, count } = await this.khuyenMaiModel.findAndCountAll({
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

  // --- LOGIC XỬ LÝ KHÁCH HÀNG THÂN THIẾT ---
  async getValidPromotions(khachHangId: number) {
    // 1. Đếm số lần khách hàng đã sử dụng dịch vụ (dựa vào Lịch hẹn đã hoàn thành)
    const soLanSuDung = await this.lichHenModel.count({
      where: {
        KHACH_HANG_ID: khachHangId,
        TRANG_THAI: 'COMPLETED', // Hoặc 'CONFIRMED' tùy vào luồng code thực tế của bạn
      },
    });

    const today = new Date();

    // 2. Lấy các khuyến mãi đang có hiệu lực (chưa hết hạn, trạng thái true)
    // Và thỏa mãn điều kiện: (Loại ALL) HOẶC (Loại LOYAL và đã đi đủ số lần yêu cầu)
    const validPromos = await this.khuyenMaiModel.findAll({
      where: {
        TRANG_THAI: true,
        NGAY_BAT_DAU: { [Op.lte]: today },
        NGAY_KET_THUC: { [Op.gte]: today },
        [Op.or]: [
          { LOAI_DOI_TUONG: 'ALL' },
          {
            [Op.and]: [
              { LOAI_DOI_TUONG: 'LOYAL' },
              { SO_LAN_TOI_THIEU: { [Op.lte]: soLanSuDung } }, // SO_LAN_TOI_THIEU <= soLanSuDung
            ],
          },
        ],
      },
      order: [['GIA_TRI_GIAM', 'DESC']], // Khuyến mãi giảm nhiều nhất xếp lên đầu
    });

    return {
      data: validPromos,
      soLanDaDi: soLanSuDung, // Trả về cho Frontend biết khách này đã đến Spa mấy lần
    };
  }

  private generateRandomCode(length = 4): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  private generatePromoCode(): string {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');

    return `KM${yyyy}${mm}${dd}${this.generateRandomCode(4)}`;
  }

  private async createUniquePromoCode(): Promise<string> {
    let code: string;
    let exists = true;

    while (exists) {
      code = this.generatePromoCode();

      const found = await this.khuyenMaiModel.findOne({
        where: { MA_KHUYEN_MAI: code },
      });

      exists = !!found;
    }

    return code!;
  }

  async create(data: any) {
    if (!data.MA_KHUYEN_MAI || !data.MA_KHUYEN_MAI.trim()) {
      data.MA_KHUYEN_MAI = await this.createUniquePromoCode();
    }

    return await this.khuyenMaiModel.create(data);
  }

  async getById(id: number) {
    return await this.khuyenMaiModel.findByPk(id);
  }

  async update(id: number, data: any) {
    const khuyenMai = await this.khuyenMaiModel.findByPk(id);

    if (!khuyenMai) {
      return null;
    }

    await khuyenMai.update(data);
    return khuyenMai;
  }

  async remove(id: number) {
    const khuyenMai = await this.khuyenMaiModel.findByPk(id);

    if (!khuyenMai) {
      return null;
    }

    await khuyenMai.destroy();
    return khuyenMai;
  }
}
