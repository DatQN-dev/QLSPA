import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { Op, Sequelize, Transaction } from 'sequelize';

import { HoaDon } from '../../models/hoa_don.model';
import { HoaDonSanPham } from '../../models/hoa_don_san_pham.model';
import { SanPham } from '../../models/san_pham.model';
import { KhuyenMai } from '../../models/khuyen_mai.model';
import { CreateHoaDonDto, UpdateHoaDonDto } from './dto/hoa_don.dto';

interface Paging {
  page: number;
  limit: number;
}

interface HoaDonFilters {
  search?: string;
}

type DanhSachSanPhamItem = {
  SAN_PHAM_ID: number;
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

    @InjectModel(SanPham)
    private readonly sanPhamModel: typeof SanPham,

    @InjectModel(KhuyenMai)
    private readonly khuyenMaiModel: typeof KhuyenMai,
  ) {}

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
          include: [this.sanPhamModel],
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
          include: [this.sanPhamModel],
        },
      ],
    });
  }

  async create(payload: CreateHoaDonDto) {
    return await this.sequelize.transaction(async (transaction) => {
      const dsSanPham = payload.DANH_SACH_SAN_PHAM ?? [];

      this.validateDanhSachSanPham(dsSanPham);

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
        dsSanPham,
        transaction,
        false,
      );

      const giamGiaKhuyenMai = await this.tinhGiamGiaKhuyenMai(
        payload.KHUYEN_MAI_ID ?? null,
        tienDichVu + tienSanPham,
        transaction,
      );

      const tongTien = tienDichVu + tienSanPham;
      const giamGia = giamGiaNhap + giamGiaKhuyenMai;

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

      await this.taoChiTietVaTruKho(hoaDon.ID, dsSanPham, transaction);

      return await this.hoaDonModel.findByPk(hoaDon.ID, {
        include: [
          {
            model: this.hoaDonSanPhamModel,
            include: [this.sanPhamModel],
          },
        ],
        transaction,
      });
    });
  }

  async update(id: number, payload: UpdateHoaDonDto) {
    return await this.sequelize.transaction(async (transaction) => {
      const dsSanPham = payload.DANH_SACH_SAN_PHAM ?? [];

      this.validateDanhSachSanPham(dsSanPham);

      const hoaDon = await this.hoaDonModel.findByPk(id, { transaction });

      if (!hoaDon) {
        return null;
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
        dsSanPham,
        transaction,
        false,
      );

      const giamGiaKhuyenMai = await this.tinhGiamGiaKhuyenMai(
        payload.KHUYEN_MAI_ID ?? hoaDon.KHUYEN_MAI_ID ?? null,
        tienDichVu + tienSanPham,
        transaction,
      );

      const tongTien = tienDichVu + tienSanPham;
      const giamGia = giamGiaNhap + giamGiaKhuyenMai;

      // --- CẬP NHẬT CÔNG THỨC THÀNH TIỀN KHI EDIT ---
      const thanhTien = Math.max(tongTien - giamGia - tienCoc, 0);

      await this.taoChiTietVaTruKho(id, dsSanPham, transaction);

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

      return await this.hoaDonModel.findByPk(id, {
        include: [
          {
            model: this.hoaDonSanPhamModel,
            include: [this.sanPhamModel],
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

  private validateDanhSachSanPham(danhSachSanPham?: DanhSachSanPhamItem[]) {
    if (danhSachSanPham == null) {
      return;
    }

    if (!Array.isArray(danhSachSanPham)) {
      throw new BadRequestException('DANH_SACH_SAN_PHAM không hợp lệ');
    }

    if (danhSachSanPham.length === 0) {
      return;
    }

    const seenIds = new Set<number>();

    for (const item of danhSachSanPham) {
      if (!Number.isInteger(item.SAN_PHAM_ID) || item.SAN_PHAM_ID <= 0) {
        throw new BadRequestException('SAN_PHAM_ID không hợp lệ');
      }

      if (!Number.isInteger(item.SO_LUONG) || item.SO_LUONG <= 0) {
        throw new BadRequestException(
          `Số lượng của sản phẩm ID ${item.SAN_PHAM_ID} phải lớn hơn 0`,
        );
      }

      if (seenIds.has(item.SAN_PHAM_ID)) {
        throw new BadRequestException(
          `Sản phẩm ID ${item.SAN_PHAM_ID} đang bị trùng trong hóa đơn`,
        );
      }

      seenIds.add(item.SAN_PHAM_ID);
    }
  }

  private async taoChiTietTamVaTinhTienSanPham(
    danhSachSanPham: DanhSachSanPhamItem[] = [],
    transaction: Transaction,
    lockStock = false,
  ) {
    let tienSanPham = 0;

    for (const item of danhSachSanPham) {
      const sanPham = await this.sanPhamModel.findByPk(item.SAN_PHAM_ID, {
        transaction,
        ...(lockStock ? { lock: transaction.LOCK.UPDATE } : {}),
      });

      if (!sanPham) {
        throw new NotFoundException(
          `Không tìm thấy sản phẩm với ID là ${item.SAN_PHAM_ID}`,
        );
      }

      const tenSanPham = sanPham.TEN_SAN_PHAM || `ID ${sanPham.ID}`;

      if (!sanPham.DANG_HOAT_DONG) {
        throw new BadRequestException(
          `Sản phẩm ${tenSanPham} đang ngừng hoạt động`,
        );
      }

      if (item.SO_LUONG > sanPham.SO_LUONG_TON) {
        throw new BadRequestException(
          `Sản phẩm ${tenSanPham} chỉ còn ${sanPham.SO_LUONG_TON} trong kho`,
        );
      }

      const donGia = Number(sanPham.GIA_BAN);
      const thanhTien = donGia * item.SO_LUONG;

      tienSanPham += thanhTien;
    }

    return tienSanPham;
  }

  private async taoChiTietVaTruKho(
    hoaDonId: number,
    danhSachSanPham: DanhSachSanPhamItem[] = [],
    transaction: Transaction,
  ) {
    for (const item of danhSachSanPham) {
      const sanPham = await this.sanPhamModel.findByPk(item.SAN_PHAM_ID, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!sanPham) {
        throw new NotFoundException(
          `Không tìm thấy sản phẩm với ID là ${item.SAN_PHAM_ID}`,
        );
      }

      if (!sanPham.DANG_HOAT_DONG) {
        throw new BadRequestException(
          `Sản phẩm ${sanPham.TEN_SAN_PHAM} đang ngừng hoạt động`,
        );
      }

      if (item.SO_LUONG > sanPham.SO_LUONG_TON) {
        throw new BadRequestException(
          `Sản phẩm ${sanPham.TEN_SAN_PHAM} chỉ còn ${sanPham.SO_LUONG_TON} trong kho`,
        );
      }

      const donGia = Number(sanPham.GIA_BAN);
      const thanhTien = donGia * item.SO_LUONG;

      await this.hoaDonSanPhamModel.create(
        {
          HOA_DON_ID: hoaDonId,
          SAN_PHAM_ID: sanPham.ID,
          SO_LUONG: item.SO_LUONG,
          DON_GIA: String(donGia),
          THANH_TIEN: String(thanhTien),
        } as Partial<HoaDonSanPham>,
        { transaction },
      );

      await sanPham.update(
        {
          SO_LUONG_TON: sanPham.SO_LUONG_TON - item.SO_LUONG,
        } as Partial<SanPham>,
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
      const sanPham = await this.sanPhamModel.findByPk(item.SAN_PHAM_ID, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!sanPham) {
        continue;
      }

      await sanPham.update(
        {
          SO_LUONG_TON: sanPham.SO_LUONG_TON + item.SO_LUONG,
        } as Partial<SanPham>,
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

    if (khuyenMai.LOAI_GIAM_GIA === 'PHAN_TRAM') {
      const percent = Number(khuyenMai.GIA_TRI_GIAM);
      return (tongTien * percent) / 100;
    }

    return 0;
  }
}
