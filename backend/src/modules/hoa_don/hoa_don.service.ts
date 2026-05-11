import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { Op, Sequelize, Transaction } from 'sequelize';

import { HoaDon } from '../../models/hoa_don.model';
import { HoaDonSanPham } from '../../models/hoa_don_san_pham.model';
import { KhoHangHoa, LoaiHangHoa } from '../../models/kho_hang_hoa.model';
import { KhuyenMai } from '../../models/khuyen_mai.model';
import { AppointmentStatus, LichHen } from '../../models/lich_hen.model';
import { CreateHoaDonDto, UpdateHoaDonDto } from './dto/hoa_don.dto';
import { KhoHangHoaService } from '../kho_vat_tu/kho_vat_tu.service';

interface Paging {
  page: number;
  limit: number;
}

interface HoaDonFilters {
  search?: string;
}

type DanhSachHangHoaItem = {
  HANG_HOA_ID: number;
  SO_LUONG: number;
};

@Injectable()
export class HoaDonService {
  constructor(
    @InjectConnection() private readonly sequelize: Sequelize,

    @InjectModel(HoaDon)
    private readonly hoaDonModel: typeof HoaDon,

    @InjectModel(HoaDonSanPham)
    private readonly hoaDonSanPhamModel: typeof HoaDonSanPham,

    @InjectModel(KhoHangHoa)
    private readonly hangHoaModel: typeof KhoHangHoa,

    @InjectModel(KhuyenMai)
    private readonly khuyenMaiModel: typeof KhuyenMai,

    @InjectModel(LichHen)
    private readonly lichHenModel: typeof LichHen,

    private readonly khoHangHoaService: KhoHangHoaService,
  ) {}

  private isPaidStatus(status?: string | null) {
    if (!status) return false;
    const s = String(status).trim().toUpperCase();
    return s === 'DA_THANH_TOAN' || s === 'PAID';
  }

  private async maybeAutoConsumeVatTuByLichHen(
    lichHenId: number,
    transaction: Transaction,
  ) {
    const lichHen = await this.lichHenModel.findByPk(lichHenId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!lichHen) {
      throw new NotFoundException(`Không tìm thấy lịch hẹn với ID ${lichHenId}`);
    }

    if (lichHen.TRANG_THAI === AppointmentStatus.COMPLETED) {
      return;
    }

    await this.khoHangHoaService.xuatKhoTheoDichVu(
      lichHen.DICH_VU_ID,
      lichHen.ID,
      'Hệ thống (từ hóa đơn)',
      transaction,
    );

    await lichHen.update(
      { TRANG_THAI: AppointmentStatus.COMPLETED } as any,
      { transaction },
    );
  }

  async paginate(filters: HoaDonFilters, paging: Paging) {
    const { page, limit } = paging;
    const offset = (page - 1) * limit;

    const where: Record<string | symbol, any> = {};

    if (filters.search?.trim()) {
      where[Op.or] = [
        { MA_HOA_DON: { [Op.like]: `%${filters.search.trim()}%` } },
        { GHI_CHU: { [Op.like]: `%${filters.search.trim()}%` } },
      ];
    }

    const { rows, count } = await this.hoaDonModel.findAndCountAll({
      where,
      limit,
      offset,
      order: [['ID', 'DESC']],
      include: [
        {
          model: this.hoaDonSanPhamModel,
          include: [this.hangHoaModel],
        },
      ],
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
    return await this.hoaDonModel.findByPk(id, {
      include: [
        {
          model: this.hoaDonSanPhamModel,
          include: [this.hangHoaModel],
        },
      ],
    });
  }

  async create(payload: CreateHoaDonDto) {
    return await this.sequelize.transaction(async (transaction) => {
      const dsHangHoa = payload.DANH_SACH_SAN_PHAM ?? [];

      this.validateDanhSachHangHoa(dsHangHoa);

      const existing = await this.hoaDonModel.findOne({
        where: { MA_HOA_DON: payload.MA_HOA_DON },
        transaction,
      });

      if (existing) {
        throw new BadRequestException(
          `Mã hóa đơn ${payload.MA_HOA_DON} đã tồn tại`,
        );
      }

      const tienDichVu = Number(payload.TIEN_DICH_VU ?? 0);
      const giamGiaNhap = Number(payload.GIAM_GIA ?? 0);
      // --- LẤY TIỀN CỌC TỪ PAYLOAD ---
      const tienCoc = Number((payload as any).TIEN_COC ?? 0);

      if (Number.isNaN(tienDichVu) || tienDichVu < 0) {
        throw new BadRequestException('TIEN_DICH_VU phải lớn hơn hoặc bằng 0');
      }

      if (Number.isNaN(giamGiaNhap) || giamGiaNhap < 0) {
        throw new BadRequestException('GIAM_GIA phải lớn hơn hoặc bằng 0');
      }

      if (Number.isNaN(tienCoc) || tienCoc < 0) {
        throw new BadRequestException('TIEN_COC phải lớn hơn hoặc bằng 0');
      }

      const tienSanPham = await this.taoChiTietTamVaTinhTienSanPham(
        dsHangHoa,
        transaction,
        false,
      );

      const tongTien = tienDichVu + tienSanPham;
      // Frontend đã tính giảm giá từ khuyến mãi rồi gửi qua GIAM_GIA
      // => Không cần tính lại để tránh gấp đôi
      const giamGia = giamGiaNhap;

      // --- CẬP NHẬT LẠI CÔNG THỨC TÍNH THÀNH TIỀN ---
      const thanhTien = Math.max(tongTien - giamGia - tienCoc, 0);

      const hoaDon = await this.hoaDonModel.create(
        {
          MA_HOA_DON: payload.MA_HOA_DON,
          LICH_HEN_ID: payload.LICH_HEN_ID,
          KHUYEN_MAI_ID: payload.KHUYEN_MAI_ID ?? null,
          TIEN_DICH_VU: String(tienDichVu),
          TIEN_SAN_PHAM: String(tienSanPham),
          TONG_TIEN: String(tongTien),
          GIAM_GIA: String(giamGia),
          TIEN_COC: String(tienCoc), // <-- LƯU XUỐNG DB
          THANH_TIEN: String(thanhTien),
          PHUONG_THUC_THANH_TOAN: payload.PHUONG_THUC_THANH_TOAN ?? null,
          TRANG_THAI_THANH_TOAN: payload.TRANG_THAI_THANH_TOAN ?? null,
          NGAY_THANH_TOAN: payload.NGAY_THANH_TOAN
            ? new Date(payload.NGAY_THANH_TOAN)
            : null,
          GHI_CHU: payload.GHI_CHU ?? null,
        } as Partial<HoaDon>,
        { transaction },
      );

      await this.taoChiTietVaTruKho(hoaDon.ID, dsHangHoa, transaction);

      // ⭐ Khi hóa đơn đã thanh toán → tự động trừ vật tư theo định mức dịch vụ
      // (đảm bảo chỉ trừ 1 lần bằng cách đánh dấu lịch hẹn COMPLETED)
      if (this.isPaidStatus(payload.TRANG_THAI_THANH_TOAN)) {
        await this.maybeAutoConsumeVatTuByLichHen(payload.LICH_HEN_ID, transaction);
      }

      return await this.hoaDonModel.findByPk(hoaDon.ID, {
        include: [
          {
            model: this.hoaDonSanPhamModel,
            include: [this.hangHoaModel],
          },
        ],
        transaction,
      });
    });
  }

  async update(id: number, payload: UpdateHoaDonDto) {
    return await this.sequelize.transaction(async (transaction) => {
      const dsHangHoa = payload.DANH_SACH_SAN_PHAM ?? [];

      this.validateDanhSachHangHoa(dsHangHoa);

      const hoaDon = await this.hoaDonModel.findByPk(id, { transaction });

      if (!hoaDon) {
        return null;
      }

      const willPaid =
        payload.TRANG_THAI_THANH_TOAN !== undefined
          ? this.isPaidStatus(payload.TRANG_THAI_THANH_TOAN)
          : this.isPaidStatus(hoaDon.TRANG_THAI_THANH_TOAN);

      // VÁ LỖI: Nhận diện và chặn tuyệt đối thao tác chỉnh sửa những hoá đơn đã thanh toán
      if (
        hoaDon.TRANG_THAI_THANH_TOAN === 'PAID' ||
        hoaDon.TRANG_THAI_THANH_TOAN === 'DA_THANH_TOAN'
      ) {
        throw new BadRequestException(
          'Không thể chỉnh sửa thay đổi Hóa đơn đã được thanh toán. Vui lòng lập hóa đơn hoàn trả nếu có sai sót!',
        );
      }

      const tienDichVu = Number(
        payload.TIEN_DICH_VU ?? hoaDon.TIEN_DICH_VU ?? 0,
      );
      const giamGiaNhap = Number(payload.GIAM_GIA ?? 0);
      // --- LẤY TIỀN CỌC ---
      const tienCoc = payload.hasOwnProperty('TIEN_COC')
        ? Number((payload as any).TIEN_COC)
        : Number(hoaDon.TIEN_COC ?? 0);

      if (Number.isNaN(tienDichVu) || tienDichVu < 0) {
        throw new BadRequestException('TIEN_DICH_VU phải lớn hơn hoặc bằng 0');
      }

      if (Number.isNaN(giamGiaNhap) || giamGiaNhap < 0) {
        throw new BadRequestException('GIAM_GIA phải lớn hơn hoặc bằng 0');
      }

      if (Number.isNaN(tienCoc) || tienCoc < 0) {
        throw new BadRequestException('TIEN_COC phải lớn hơn hoặc bằng 0');
      }

      await this.hoanKhoTheoHoaDonCu(id, transaction);

      await this.hoaDonSanPhamModel.destroy({
        where: { HOA_DON_ID: id },
        transaction,
      });

      const tienSanPham = await this.taoChiTietTamVaTinhTienSanPham(
        dsHangHoa,
        transaction,
        false,
      );

      const tongTien = tienDichVu + tienSanPham;
      // Frontend đã tính giảm giá từ khuyến mãi rồi gửi qua GIAM_GIA
      // => Không cần tính lại để tránh gấp đôi
      const giamGia = giamGiaNhap;

      // --- CẬP NHẬT CÔNG THỨC THÀNH TIỀN KHI EDIT ---
      const thanhTien = Math.max(tongTien - giamGia - tienCoc, 0);

      await this.taoChiTietVaTruKho(id, dsHangHoa, transaction);

      await hoaDon.update(
        {
          LICH_HEN_ID: payload.LICH_HEN_ID ?? hoaDon.LICH_HEN_ID,
          KHUYEN_MAI_ID:
            payload.KHUYEN_MAI_ID !== undefined
              ? payload.KHUYEN_MAI_ID
              : hoaDon.KHUYEN_MAI_ID,
          TIEN_DICH_VU: String(tienDichVu),
          TIEN_SAN_PHAM: String(tienSanPham),
          TONG_TIEN: String(tongTien),
          GIAM_GIA: String(giamGia),
          TIEN_COC: String(tienCoc), // <-- LƯU KHI CẬP NHẬT
          THANH_TIEN: String(thanhTien),
          PHUONG_THUC_THANH_TOAN:
            payload.PHUONG_THUC_THANH_TOAN !== undefined
              ? payload.PHUONG_THUC_THANH_TOAN
              : hoaDon.PHUONG_THUC_THANH_TOAN,
          TRANG_THAI_THANH_TOAN:
            payload.TRANG_THAI_THANH_TOAN !== undefined
              ? payload.TRANG_THAI_THANH_TOAN
              : hoaDon.TRANG_THAI_THANH_TOAN,
          NGAY_THANH_TOAN:
            payload.NGAY_THANH_TOAN !== undefined
              ? payload.NGAY_THANH_TOAN
                ? new Date(payload.NGAY_THANH_TOAN)
                : null
              : hoaDon.NGAY_THANH_TOAN,
          GHI_CHU:
            payload.GHI_CHU !== undefined ? payload.GHI_CHU : hoaDon.GHI_CHU,
        } as Partial<HoaDon>,
        { transaction },
      );

      // ⭐ Nếu cập nhật hóa đơn sang đã thanh toán → tự động trừ vật tư theo định mức
      if (willPaid) {
        const lichHenIdToConsume =
          payload.LICH_HEN_ID ?? (hoaDon.LICH_HEN_ID as any);
        if (lichHenIdToConsume) {
          await this.maybeAutoConsumeVatTuByLichHen(
            Number(lichHenIdToConsume),
            transaction,
          );
        }
      }

      return await this.hoaDonModel.findByPk(id, {
        include: [
          {
            model: this.hoaDonSanPhamModel,
            include: [this.hangHoaModel],
          },
        ],
        transaction,
      });
    });
  }

  async remove(id: number) {
    return await this.sequelize.transaction(async (transaction) => {
      const hoaDon = await this.hoaDonModel.findByPk(id, { transaction });

      if (!hoaDon) {
        return false;
      }

      await this.hoanKhoTheoHoaDonCu(id, transaction);

      await this.hoaDonSanPhamModel.destroy({
        where: { HOA_DON_ID: id },
        transaction,
      });

      await hoaDon.destroy({ transaction });

      return true;
    });
  }

  private validateDanhSachHangHoa(danhSachHangHoa?: DanhSachHangHoaItem[]) {
    if (danhSachHangHoa == null) {
      return;
    }

    if (!Array.isArray(danhSachHangHoa)) {
      throw new BadRequestException('DANH_SACH_SAN_PHAM không hợp lệ');
    }

    if (danhSachHangHoa.length === 0) {
      return;
    }

    const seenIds = new Set<number>();

    for (const item of danhSachHangHoa) {
      if (!Number.isInteger(item.HANG_HOA_ID) || item.HANG_HOA_ID <= 0) {
        throw new BadRequestException('HANG_HOA_ID không hợp lệ');
      }

      if (!Number.isInteger(item.SO_LUONG) || item.SO_LUONG <= 0) {
        throw new BadRequestException(
          `Số lượng của hàng hóa ID ${item.HANG_HOA_ID} phải lớn hơn 0`,
        );
      }

      if (seenIds.has(item.HANG_HOA_ID)) {
        throw new BadRequestException(
          `Hàng hóa ID ${item.HANG_HOA_ID} đang bị trùng trong hóa đơn`,
        );
      }

      seenIds.add(item.HANG_HOA_ID);
    }
  }

  private async taoChiTietTamVaTinhTienSanPham(
    danhSachHangHoa: DanhSachHangHoaItem[] = [],
    transaction: Transaction,
    lockStock = false,
  ) {
    let tienSanPham = 0;

    for (const item of danhSachHangHoa) {
      const hangHoa = await this.hangHoaModel.findByPk(item.HANG_HOA_ID, {
        transaction,
        ...(lockStock ? { lock: transaction.LOCK.UPDATE } : {}),
      });

      if (!hangHoa) {
        throw new NotFoundException(
          `Không tìm thấy hàng hóa với ID là ${item.HANG_HOA_ID}`,
        );
      }

      const tenHangHoa = hangHoa.TEN_HANG || `ID ${hangHoa.ID}`;

      // Chỉ cho phép bán lẻ hàng hóa loại 1 (Bán lẻ) hoặc 3 (Cả hai)
      if (hangHoa.LOAI_HANG === LoaiHangHoa.TIEU_HAO) {
        throw new BadRequestException(
          `Hàng hóa "${tenHangHoa}" chỉ dùng nội bộ, không thể thêm vào hóa đơn`,
        );
      }

      if (!hangHoa.DANG_HOAT_DONG) {
        throw new BadRequestException(
          `Hàng hóa ${tenHangHoa} đang ngừng hoạt động`,
        );
      }

      if (item.SO_LUONG > hangHoa.SO_LUONG_TON) {
        throw new BadRequestException(
          `Hàng hóa ${tenHangHoa} chỉ còn ${hangHoa.SO_LUONG_TON} trong kho`,
        );
      }

      const donGia = Number(hangHoa.GIA_BAN ?? 0);
      const thanhTien = donGia * item.SO_LUONG;

      tienSanPham += thanhTien;
    }

    return tienSanPham;
  }

  private async taoChiTietVaTruKho(
    hoaDonId: number,
    danhSachHangHoa: DanhSachHangHoaItem[] = [],
    transaction: Transaction,
  ) {
    for (const item of danhSachHangHoa) {
      const hangHoa = await this.hangHoaModel.findByPk(item.HANG_HOA_ID, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!hangHoa) {
        throw new NotFoundException(
          `Không tìm thấy hàng hóa với ID là ${item.HANG_HOA_ID}`,
        );
      }

      // Chỉ cho phép bán lẻ hàng hóa loại 1 (Bán lẻ) hoặc 3 (Cả hai)
      if (hangHoa.LOAI_HANG === LoaiHangHoa.TIEU_HAO) {
        throw new BadRequestException(
          `Hàng hóa "${hangHoa.TEN_HANG}" chỉ dùng nội bộ, không thể thêm vào hóa đơn`,
        );
      }

      if (!hangHoa.DANG_HOAT_DONG) {
        throw new BadRequestException(
          `Hàng hóa ${hangHoa.TEN_HANG} đang ngừng hoạt động`,
        );
      }

      if (item.SO_LUONG > hangHoa.SO_LUONG_TON) {
        throw new BadRequestException(
          `Hàng hóa ${hangHoa.TEN_HANG} chỉ còn ${hangHoa.SO_LUONG_TON} trong kho`,
        );
      }

      const donGia = Number(hangHoa.GIA_BAN ?? 0);
      const thanhTien = donGia * item.SO_LUONG;

      await this.hoaDonSanPhamModel.create(
        {
          HOA_DON_ID: hoaDonId,
          HANG_HOA_ID: hangHoa.ID,
          SO_LUONG: item.SO_LUONG,
          DON_GIA: String(donGia),
          THANH_TIEN: String(thanhTien),
        } as Partial<HoaDonSanPham>,
        { transaction },
      );

      await hangHoa.update(
        {
          SO_LUONG_TON: hangHoa.SO_LUONG_TON - item.SO_LUONG,
        } as Partial<KhoHangHoa>,
        { transaction },
      );
    }
  }

  private async hoanKhoTheoHoaDonCu(
    hoaDonId: number,
    transaction: Transaction,
  ) {
    const chiTietCu = await this.hoaDonSanPhamModel.findAll({
      where: { HOA_DON_ID: hoaDonId },
      transaction,
    });

    for (const item of chiTietCu) {
      const hangHoa = await this.hangHoaModel.findByPk(item.HANG_HOA_ID, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!hangHoa) {
        continue;
      }

      await hangHoa.update(
        {
          SO_LUONG_TON: hangHoa.SO_LUONG_TON + item.SO_LUONG,
        } as Partial<KhoHangHoa>,
        { transaction },
      );
    }
  }

  private async tinhGiamGiaKhuyenMai(
    khuyenMaiId: number | null,
    tongTien: number,
    transaction: Transaction,
  ) {
    if (!khuyenMaiId) {
      return 0;
    }

    const khuyenMai = await this.khuyenMaiModel.findByPk(khuyenMaiId, {
      transaction,
    });

    if (!khuyenMai) {
      throw new NotFoundException(
        `Không tìm thấy khuyến mãi với ID là ${khuyenMaiId}`,
      );
    }

    if (!khuyenMai.TRANG_THAI) {
      throw new BadRequestException('Khuyến mãi hiện đang ngừng áp dụng');
    }

    const now = new Date();

    if (
      now < new Date(khuyenMai.NGAY_BAT_DAU) ||
      now > new Date(khuyenMai.NGAY_KET_THUC)
    ) {
      throw new BadRequestException(
        'Khuyến mãi không nằm trong thời gian áp dụng',
      );
    }

    let soTienDuocGiam = 0;

    if (khuyenMai.LOAI_GIAM_GIA === 'PHAN_TRAM') {
      const percent = Number(khuyenMai.GIA_TRI_GIAM);
      soTienDuocGiam = (tongTien * percent) / 100;
    } else if (
      khuyenMai.LOAI_GIAM_GIA === 'TIEN_MAT' ||
      khuyenMai.LOAI_GIAM_GIA === 'SO_TIEN'
    ) {
      soTienDuocGiam = Number(khuyenMai.GIA_TRI_GIAM);
    }

    // Đảm bảo không giảm lố dẫn đến âm tiền đơn hàng
    return Math.min(soTienDuocGiam, tongTien);
  }
}
