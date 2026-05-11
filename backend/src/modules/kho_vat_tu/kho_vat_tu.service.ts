import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/sequelize';
import { Op, Sequelize, Transaction } from 'sequelize';

import { KhoHangHoa, LoaiHangHoa } from 'src/models/kho_hang_hoa.model';
import { DichVuVatTu } from 'src/models/dich_vu_vat_tu.model';
import {
  LichSuNhapXuat,
  LoaiNhapXuat,
} from 'src/models/lich_su_nhap_xuat.model';
import { DichVu } from 'src/models/dich_vu.model';
import { LichHen } from 'src/models/lich_hen.model';
import { NhaPhanPhoi } from 'src/models/nha_phan_phoi.model';

// ══════════════════════════════════════════════════════════════════════
// Types
// ══════════════════════════════════════════════════════════════════════

type PaginateFilters = { search?: string; loaiHang?: number };
type PagingParams = { page: number; limit: number };

type CreateHangHoaData = {
  MA_HANG?: string;
  TEN_HANG: string;
  LOAI_HANG: LoaiHangHoa;
  DON_VI_TINH: string;
  GIA_NHAP?: number;
  GIA_BAN?: number | null;
  SO_LUONG_TON?: number;
  MUC_TOI_THIEU?: number;
  HINH_ANH?: string | null;
  HAN_SU_DUNG?: Date | null;
  DANG_HOAT_DONG?: boolean;
  NHA_PHAN_PHOI_ID?: number | null;
};

type UpdateHangHoaData = Partial<CreateHangHoaData>;
type CreateHangHoaMeta = {
  nguoiThucHien?: string;
  ghiChuNhap?: string;
};

type NhapKhoData = {
  HANG_HOA_ID: number;
  SO_LUONG: number;
  GIA_NHAP?: number;
  GHI_CHU?: string;
  NGUOI_THUC_HIEN?: string;
  NHA_PHAN_PHOI_ID?: number;
};

// ══════════════════════════════════════════════════════════════════════
// Seed Data — Dữ liệu mẫu để chấm điểm
// ══════════════════════════════════════════════════════════════════════

const SEED_HANG_HOA = [
  // --- Vật tư tiêu hao nội bộ (LOAI_HANG = 2) ---
  {
    MA_HANG: 'HH0001',
    TEN_HANG: 'Tinh dầu massage lavender',
    LOAI_HANG: LoaiHangHoa.TIEU_HAO,
    DON_VI_TINH: 'ml',
    SO_LUONG_TON: 500,
    MUC_TOI_THIEU: 100,
    GIA_NHAP: 150000,
  },
  {
    MA_HANG: 'HH0002',
    TEN_HANG: 'Kem dưỡng da mặt',
    LOAI_HANG: LoaiHangHoa.TIEU_HAO,
    DON_VI_TINH: 'hũ',
    SO_LUONG_TON: 30,
    MUC_TOI_THIEU: 10,
    GIA_NHAP: 250000,
  },
  {
    MA_HANG: 'HH0003',
    TEN_HANG: 'Khăn lạnh',
    LOAI_HANG: LoaiHangHoa.TIEU_HAO,
    DON_VI_TINH: 'cái',
    SO_LUONG_TON: 200,
    MUC_TOI_THIEU: 50,
    GIA_NHAP: 5000,
  },
  {
    MA_HANG: 'HH0004',
    TEN_HANG: 'Muối tắm khoáng',
    LOAI_HANG: LoaiHangHoa.TIEU_HAO,
    DON_VI_TINH: 'gói',
    SO_LUONG_TON: 8, // ← cố ý thấp hơn mức tối thiểu để test cảnh báo
    MUC_TOI_THIEU: 15,
    GIA_NHAP: 45000,
  },
  {
    MA_HANG: 'HH0005',
    TEN_HANG: 'Mặt nạ collagen',
    LOAI_HANG: LoaiHangHoa.CA_HAI, // Cả tiêu hao + bán lẻ
    DON_VI_TINH: 'miếng',
    SO_LUONG_TON: 50,
    MUC_TOI_THIEU: 20,
    GIA_NHAP: 35000,
    GIA_BAN: 75000,
  },
  // --- Sản phẩm bán lẻ (LOAI_HANG = 1) ---
  {
    MA_HANG: 'HH0006',
    TEN_HANG: 'Serum dưỡng ẩm Hyaluronic',
    LOAI_HANG: LoaiHangHoa.BAN_LE,
    DON_VI_TINH: 'chai',
    SO_LUONG_TON: 25,
    MUC_TOI_THIEU: 5,
    GIA_NHAP: 180000,
    GIA_BAN: 350000,
  },
  {
    MA_HANG: 'HH0007',
    TEN_HANG: 'Kem chống nắng SPF50',
    LOAI_HANG: LoaiHangHoa.BAN_LE,
    DON_VI_TINH: 'tuýp',
    SO_LUONG_TON: 40,
    MUC_TOI_THIEU: 10,
    GIA_NHAP: 120000,
    GIA_BAN: 250000,
  },
];

@Injectable()
export class KhoHangHoaService implements OnModuleInit {
  private readonly logger = new Logger(KhoHangHoaService.name);

  constructor(
    @InjectConnection() private readonly sequelize: Sequelize,

    @InjectModel(KhoHangHoa)
    private readonly hangHoaModel: typeof KhoHangHoa,

    @InjectModel(DichVuVatTu)
    private readonly dichVuVatTuModel: typeof DichVuVatTu,

    @InjectModel(LichSuNhapXuat)
    private readonly lichSuModel: typeof LichSuNhapXuat,

    @InjectModel(DichVu)
    private readonly dichVuModel: typeof DichVu,

    @InjectModel(NhaPhanPhoi)
    private readonly nhaPhanPhoiModel: typeof NhaPhanPhoi,
  ) {}

  // ══════════════════════════════════════════════════════════════════
  // AUTO SEED — Tạo dữ liệu mẫu khi khởi động
  // ══════════════════════════════════════════════════════════════════

  async onModuleInit() {
    try {
      const count = await this.hangHoaModel.count();

      if (count === 0) {
        await this.hangHoaModel.bulkCreate(SEED_HANG_HOA as any[]);
        this.logger.log(
          `✅ Seed ${SEED_HANG_HOA.length} hàng hóa mẫu thành công`,
        );

        // Seed mapping dịch vụ ↔ hàng hóa (nếu có dịch vụ trong DB)
        await this.seedDichVuMapping();
      } else {
        this.logger.log('ℹ️  Dữ liệu kho hàng hóa đã tồn tại, bỏ qua seed');
      }
    } catch (error) {
      this.logger.error('❌ Lỗi seed dữ liệu kho hàng hóa:', error);
    }
  }

  /**
   * Seed mapping: Tìm dịch vụ đầu tiên trong DB → gắn hàng hóa cho nó
   * Chỉ chạy nếu chưa có mapping nào
   */
  private async seedDichVuMapping() {
    try {
      const mappingCount = await this.dichVuVatTuModel.count();
      if (mappingCount > 0) return;

      const dichVu = await this.dichVuModel.findOne({
        order: [['ID', 'ASC']],
      });

      if (!dichVu) {
        this.logger.warn(
          '⚠️  Chưa có dịch vụ nào trong DB, bỏ qua seed mapping',
        );
        return;
      }

      // Gắn HH0001 (Tinh dầu: 50ml) + HH0003 (Khăn lạnh: 2 cái) cho dịch vụ đầu tiên
      const hangHoa1 = await this.hangHoaModel.findOne({
        where: { MA_HANG: 'HH0001' },
      });
      const hangHoa3 = await this.hangHoaModel.findOne({
        where: { MA_HANG: 'HH0003' },
      });

      const mappings: any[] = [];
      if (hangHoa1) {
        mappings.push({
          DICH_VU_ID: dichVu.ID,
          HANG_HOA_ID: hangHoa1.ID,
          SO_LUONG_SU_DUNG: 50,
        });
      }
      if (hangHoa3) {
        mappings.push({
          DICH_VU_ID: dichVu.ID,
          HANG_HOA_ID: hangHoa3.ID,
          SO_LUONG_SU_DUNG: 2,
        });
      }

      if (mappings.length > 0) {
        await this.dichVuVatTuModel.bulkCreate(mappings);
        this.logger.log(
          `✅ Seed ${mappings.length} mapping dịch vụ "${dichVu.TEN_DICH_VU}" ↔ hàng hóa`,
        );
      }
    } catch (error) {
      this.logger.error('❌ Lỗi seed mapping dịch vụ ↔ hàng hóa:', error);
    }
  }

  // ══════════════════════════════════════════════════════════════════
  // CRUD HÀNG HÓA
  // ══════════════════════════════════════════════════════════════════

  /**
   * Auto-generate mã hàng: HH0001, HH0002, ...
   */
  private async generateMaHang(): Promise<string> {
    const last = await this.hangHoaModel.findOne({
      order: [['ID', 'DESC']],
    });

    if (!last?.MA_HANG) return 'HH0001';

    const match = last.MA_HANG.match(/(\d+)$/);
    const nextNum = match ? Number(match[1]) + 1 : 1;
    return `HH${String(nextNum).padStart(4, '0')}`;
  }

  async paginate(filters: PaginateFilters, paging: PagingParams) {
    const { search, loaiHang } = filters;
    const { page, limit } = paging;
    const offset = (page - 1) * limit;

    const where: Record<string | symbol, unknown> = {};

    // Filter theo loại hàng
    if (loaiHang && [1, 2, 3].includes(loaiHang)) {
      where.LOAI_HANG = loaiHang;
    }

    if (search?.trim()) {
      const kw = `%${search.trim()}%`;
      where[Op.or] = [
        { TEN_HANG: { [Op.iLike]: kw } },
        { MA_HANG: { [Op.iLike]: kw } },
        { DON_VI_TINH: { [Op.iLike]: kw } },
      ];
    }

    const { rows, count } = await this.hangHoaModel.findAndCountAll({
      where,
      limit,
      offset,
      order: [['ID', 'DESC']],
      include: [{ model: NhaPhanPhoi }],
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

  async create(data: CreateHangHoaData, meta: CreateHangHoaMeta = {}) {
    let maHang = data.MA_HANG?.trim();

    if (!maHang) {
      maHang = await this.generateMaHang();
    } else {
      // Kiểm tra trùng mã
      const existed = await this.hangHoaModel.findOne({
        where: { MA_HANG: maHang },
      });
      if (existed) {
        throw new BadRequestException(`Mã hàng hóa ${maHang} đã tồn tại`);
      }
    }

    return await this.sequelize.transaction(async (transaction) => {
      const created = await this.hangHoaModel.create(
        {
          ...data,
          MA_HANG: maHang,
        } as any,
        { transaction },
      );

      // Nếu có tồn đầu kỳ > 0 → tạo lịch sử NHẬP
      const soLuongTon = Number(created.SO_LUONG_TON ?? 0);
      if (soLuongTon > 0) {
        await this.lichSuModel.create(
          {
            HANG_HOA_ID: created.ID,
            LOAI: LoaiNhapXuat.NHAP,
            SO_LUONG: soLuongTon,
            GHI_CHU: meta.ghiChuNhap || 'Tồn đầu kỳ (tạo mới hàng hóa)',
            NGUOI_THUC_HIEN: meta.nguoiThucHien || null,
            LICH_HEN_ID: null,
            NHA_PHAN_PHOI_ID: created.NHA_PHAN_PHOI_ID || null,
          } as any,
          { transaction },
        );
      }

      return created;
    });
  }

  async getById(id: number) {
    return await this.hangHoaModel.findByPk(id, {
      include: [{ model: NhaPhanPhoi }],
    });
  }

  async update(id: number, data: UpdateHangHoaData) {
    return await this.sequelize.transaction(async (transaction) => {
      const hangHoa = await this.hangHoaModel.findByPk(id, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!hangHoa) return null;

      const oldTon = Number(hangHoa.SO_LUONG_TON ?? 0);

      await hangHoa.update(data, { transaction });

      // Nếu admin chỉnh trực tiếp SO_LUONG_TON → ghi lịch sử theo chênh lệch
      if (data.SO_LUONG_TON != null) {
        const newTon = Number(hangHoa.SO_LUONG_TON ?? 0);
        const delta = newTon - oldTon;

        if (delta !== 0) {
          const loai = delta > 0 ? LoaiNhapXuat.NHAP : LoaiNhapXuat.XUAT;
          await this.lichSuModel.create(
            {
              HANG_HOA_ID: hangHoa.ID,
              LOAI: loai,
              SO_LUONG: Math.abs(delta),
              GHI_CHU:
                delta > 0
                  ? `Điều chỉnh tăng tồn kho (từ ${oldTon} → ${newTon})`
                  : `Điều chỉnh giảm tồn kho (từ ${oldTon} → ${newTon})`,
              NGUOI_THUC_HIEN: null,
              LICH_HEN_ID: null,
              NHA_PHAN_PHOI_ID: hangHoa.NHA_PHAN_PHOI_ID || null,
            } as any,
            { transaction },
          );
        }
      }

      return hangHoa;
    });
  }

  async remove(id: number) {
    const hangHoa = await this.hangHoaModel.findByPk(id);
    if (!hangHoa) return null;

    // Kiểm tra xem hàng hóa có đang được mapping với dịch vụ nào không
    const mappingCount = await this.dichVuVatTuModel.count({
      where: { HANG_HOA_ID: id },
    });

    if (mappingCount > 0) {
      throw new BadRequestException(
        `Không thể xóa: Hàng hóa "${hangHoa.TEN_HANG}" đang được sử dụng bởi ${mappingCount} dịch vụ`,
      );
    }

    await hangHoa.destroy();
    return hangHoa;
  }

  // ══════════════════════════════════════════════════════════════════
  // NHẬP KHO — Admin nhập thủ công
  // ══════════════════════════════════════════════════════════════════

  /**
   * Nhập kho: Tăng số lượng tồn + ghi log NHAP
   * @param data - Thông tin nhập kho (HANG_HOA_ID, SO_LUONG, GHI_CHU, ...)
   */
  async nhapKho(data: NhapKhoData) {
    return await this.sequelize.transaction(async (transaction) => {
      // 1. Tìm hàng hóa (lock row để tránh race condition)
      const hangHoa = await this.hangHoaModel.findByPk(data.HANG_HOA_ID, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!hangHoa) {
        throw new NotFoundException(
          `Không tìm thấy hàng hóa với ID ${data.HANG_HOA_ID}`,
        );
      }

      if (data.SO_LUONG <= 0) {
        throw new BadRequestException('Số lượng nhập phải lớn hơn 0');
      }

      // 2. Tăng số lượng tồn kho
      const soLuongMoi = hangHoa.SO_LUONG_TON + data.SO_LUONG;

      await hangHoa.update(
        {
          SO_LUONG_TON: soLuongMoi,
          ...(data.GIA_NHAP != null ? { GIA_NHAP: data.GIA_NHAP } : {}),
        } as Partial<KhoHangHoa>,
        { transaction },
      );

      // 3. Ghi log lịch sử NHẬP
      await this.lichSuModel.create(
        {
          HANG_HOA_ID: hangHoa.ID,
          LOAI: LoaiNhapXuat.NHAP,
          SO_LUONG: data.SO_LUONG,
          GHI_CHU: data.GHI_CHU || `Nhập kho ${data.SO_LUONG} ${hangHoa.DON_VI_TINH}`,
          NGUOI_THUC_HIEN: data.NGUOI_THUC_HIEN || null,
          LICH_HEN_ID: null, // Nhập kho thủ công không có lịch hẹn
          NHA_PHAN_PHOI_ID: data.NHA_PHAN_PHOI_ID || null, // Lưu nhà phân phối nếu có
        } as any,
        { transaction },
      );

      this.logger.log(
        `📦 Nhập kho: +${data.SO_LUONG} ${hangHoa.DON_VI_TINH} "${hangHoa.TEN_HANG}" → Tồn: ${soLuongMoi}`,
      );

      return {
        hangHoa: await this.hangHoaModel.findByPk(hangHoa.ID, { transaction }),
        soLuongNhap: data.SO_LUONG,
        soLuongTonMoi: soLuongMoi,
      };
    });
  }

  // ══════════════════════════════════════════════════════════════════
  // XUẤT KHO TỰ ĐỘNG — Khi LichHen hoàn thành (COMPLETED)
  // ══════════════════════════════════════════════════════════════════

  /**
   * ⭐ CORE LOGIC: Tự động trừ kho khi lịch hẹn hoàn thành
   *
   * Luồng xử lý:
   *   1. Tìm tất cả mapping DICH_VU_VAT_TU theo dichVuId
   *   2. Với mỗi hàng hóa cần dùng:
   *      a. Lock row hàng hóa (tránh race condition)
   *      b. Kiểm tra tồn kho >= cần dùng
   *      c. Trừ SO_LUONG_TON
   *      d. Ghi log LICH_SU_NHAP_XUAT loại XUAT
   *   3. Nếu bất kỳ hàng hóa nào không đủ → throw error (rollback toàn bộ)
   *
   * @param dichVuId - ID dịch vụ trong lịch hẹn
   * @param lichHenId - ID lịch hẹn (để reference trong log)
   * @param nguoiThucHien - Tên người thực hiện (thường là 'Hệ thống')
   * @param transaction - Transaction từ caller (LichHenService) nếu có
   */
  async xuatKhoTheoDichVu(
    dichVuId: number,
    lichHenId: number,
    nguoiThucHien: string = 'Hệ thống',
    transaction?: Transaction,
  ) {
    // Hàm thực hiện logic bên trong transaction
    const doXuatKho = async (t: Transaction) => {
      // 1. Tìm tất cả mapping: dịch vụ này cần những hàng hóa gì?
      const mappings = await this.dichVuVatTuModel.findAll({
        where: { DICH_VU_ID: dichVuId },
        include: [{ model: KhoHangHoa }],
        transaction: t,
      });

      // Nếu dịch vụ không cần hàng hóa gì → bỏ qua
      if (mappings.length === 0) {
        this.logger.log(
          `ℹ️  Dịch vụ ID ${dichVuId} không có mapping hàng hóa, bỏ qua xuất kho`,
        );
        return;
      }

      this.logger.log(
        `🔄 Đang xuất kho cho dịch vụ ID ${dichVuId} — ${mappings.length} loại hàng hóa`,
      );

      // 2. Với mỗi hàng hóa cần dùng
      for (const mapping of mappings) {
        // 2a. Lock row hàng hóa (pessimistic locking)
        const hangHoa = await this.hangHoaModel.findByPk(mapping.HANG_HOA_ID, {
          transaction: t,
          lock: t.LOCK.UPDATE,
        });

        if (!hangHoa) {
          throw new NotFoundException(
            `Hàng hóa ID ${mapping.HANG_HOA_ID} không tồn tại trong kho`,
          );
        }

        const canDung = mapping.SO_LUONG_SU_DUNG;

        // 2b. KIỂM TRA TỒN KHO — Nếu không đủ → THROW ERROR
        if (hangHoa.SO_LUONG_TON < canDung) {
          throw new BadRequestException(
            `❌ Kho không đủ hàng hóa "${hangHoa.TEN_HANG}" (cần ${canDung} ${hangHoa.DON_VI_TINH}, tồn kho chỉ còn ${hangHoa.SO_LUONG_TON}). ` +
              `Vui lòng nhập thêm kho trước khi hoàn thành lịch hẹn.`,
          );
        }

        // 2c. Trừ số lượng tồn kho
        const soLuongMoi = hangHoa.SO_LUONG_TON - canDung;

        await hangHoa.update(
          { SO_LUONG_TON: soLuongMoi } as Partial<KhoHangHoa>,
          { transaction: t },
        );

        // 2d. Ghi log XUẤT KHO
        await this.lichSuModel.create(
          {
            HANG_HOA_ID: hangHoa.ID,
            LOAI: LoaiNhapXuat.XUAT,
            SO_LUONG: canDung,
            GHI_CHU: `Tự động trừ kho — Lịch hẹn #${lichHenId}`,
            NGUOI_THUC_HIEN: nguoiThucHien,
            LICH_HEN_ID: lichHenId,
          } as any,
          { transaction: t },
        );

        this.logger.log(
          `  📤 Xuất: -${canDung} ${hangHoa.DON_VI_TINH} "${hangHoa.TEN_HANG}" → Tồn: ${soLuongMoi}`,
        );
      }

      this.logger.log(
        `✅ Xuất kho hoàn tất cho lịch hẹn #${lichHenId}`,
      );
    };

    // Nếu caller đã truyền transaction → dùng luôn, nếu không → tạo mới
    if (transaction) {
      await doXuatKho(transaction);
    } else {
      await this.sequelize.transaction(async (t) => {
        await doXuatKho(t);
      });
    }
  }

  // ══════════════════════════════════════════════════════════════════
  // LỊCH SỬ NHẬP/XUẤT
  // ══════════════════════════════════════════════════════════════════

  async getLichSuNhapXuat(paging: PagingParams, loai?: LoaiNhapXuat) {
    const { page, limit } = paging;
    const offset = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (loai) {
      where.LOAI = loai;
    }

    const { rows, count } = await this.lichSuModel.findAndCountAll({
      where,
      limit,
      offset,
      include: [{ model: KhoHangHoa }, { model: NhaPhanPhoi }],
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

  // ══════════════════════════════════════════════════════════════════
  // CẢNH BÁO HÀNG HÓA SẮP HẾT
  // ══════════════════════════════════════════════════════════════════

  /**
   * Trả về danh sách hàng hóa có SO_LUONG_TON < MUC_TOI_THIEU
   */
  async getCanhBao() {
    const data = await this.hangHoaModel.findAll({
      where: this.sequelize.literal('"SO_LUONG_TON" < "MUC_TOI_THIEU"'),
      order: [['SO_LUONG_TON', 'ASC']],
    });

    return { data, count: data.length };
  }

  // ══════════════════════════════════════════════════════════════════
  // CRUD MAPPING DỊCH VỤ ↔ HÀNG HÓA
  // ══════════════════════════════════════════════════════════════════

  async createMapping(data: {
    DICH_VU_ID: number;
    HANG_HOA_ID: number;
    SO_LUONG_SU_DUNG: number;
  }) {
    // Kiểm tra dịch vụ tồn tại
    const dichVu = await this.dichVuModel.findByPk(data.DICH_VU_ID);
    if (!dichVu) {
      throw new NotFoundException(
        `Dịch vụ ID ${data.DICH_VU_ID} không tồn tại`,
      );
    }

    // Kiểm tra hàng hóa tồn tại
    const hangHoa = await this.hangHoaModel.findByPk(data.HANG_HOA_ID);
    if (!hangHoa) {
      throw new NotFoundException(
        `Hàng hóa ID ${data.HANG_HOA_ID} không tồn tại`,
      );
    }

    // Chỉ cho phép mapping hàng hóa loại tiêu hao (2) hoặc cả hai (3)
    if (hangHoa.LOAI_HANG === LoaiHangHoa.BAN_LE) {
      throw new BadRequestException(
        `Hàng hóa "${hangHoa.TEN_HANG}" chỉ dành cho bán lẻ, không thể gắn vào định mức dịch vụ`,
      );
    }

    // Kiểm tra trùng mapping
    const existed = await this.dichVuVatTuModel.findOne({
      where: {
        DICH_VU_ID: data.DICH_VU_ID,
        HANG_HOA_ID: data.HANG_HOA_ID,
      },
    });

    if (existed) {
      throw new BadRequestException(
        `Dịch vụ "${dichVu.TEN_DICH_VU}" đã được mapping với hàng hóa "${hangHoa.TEN_HANG}"`,
      );
    }

    return await this.dichVuVatTuModel.create(data as any);
  }

  async getMappingByDichVu(dichVuId: number) {
    return await this.dichVuVatTuModel.findAll({
      where: { DICH_VU_ID: dichVuId },
      include: [{ model: KhoHangHoa }, { model: DichVu }],
    });
  }

  async removeMapping(id: number) {
    const mapping = await this.dichVuVatTuModel.findByPk(id);
    if (!mapping) return null;

    await mapping.destroy();
    return mapping;
  }

  async getAllMappings() {
    return await this.dichVuVatTuModel.findAll({
      include: [{ model: KhoHangHoa }, { model: DichVu }],
      order: [['DICH_VU_ID', 'ASC']],
    });
  }

  // ══════════════════════════════════════════════════════════════════
  // CRUD NHÀ PHÂN PHỐI
  // ══════════════════════════════════════════════════════════════════

  async getAllNhaPhanPhoi() {
    return await this.nhaPhanPhoiModel.findAll({
      order: [['ID', 'DESC']],
    });
  }

  async createNhaPhanPhoi(data: Partial<NhaPhanPhoi>) {
    return await this.nhaPhanPhoiModel.create(data as any);
  }

  async updateNhaPhanPhoi(id: number, data: Partial<NhaPhanPhoi>) {
    const npp = await this.nhaPhanPhoiModel.findByPk(id);
    if (!npp) return null;
    await npp.update(data);
    return npp;
  }

  async removeNhaPhanPhoi(id: number) {
    const npp = await this.nhaPhanPhoiModel.findByPk(id);
    if (!npp) return null;

    // Kiểm tra xem đã có giao dịch nào dùng NPP này chưa
    const usedCount = await this.lichSuModel.count({
      where: { NHA_PHAN_PHOI_ID: id },
    });

    if (usedCount > 0) {
      throw new BadRequestException(
        `Không thể xóa: Nhà phân phối đang gắn với ${usedCount} giao dịch nhập kho`
      );
    }

    await npp.destroy();
    return npp;
  }

  async getHangHoaByNpp(nppId: number) {
    return await this.hangHoaModel.findAll({
      where: {
        NHA_PHAN_PHOI_ID: nppId,
        DANG_HOAT_DONG: true,
      },
      order: [['TEN_HANG', 'ASC']],
    });
  }
}
