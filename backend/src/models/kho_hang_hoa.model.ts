import {
  AutoIncrement,
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  HasMany,
  PrimaryKey,
  Table,
} from 'sequelize-typescript';
import * as Joi from 'joi';

import { TimestampsModel } from './timestamps.model';
import { NhaPhanPhoi } from './nha_phan_phoi.model';
import { DichVuVatTu } from './dich_vu_vat_tu.model';
import { HoaDonSanPham } from './hoa_don_san_pham.model';
import { LichSuNhapXuat } from './lich_su_nhap_xuat.model';

/**
 * Loại hàng hóa:
 *   1 = Chỉ bán lẻ          → xuất hiện khi tạo hóa đơn
 *   2 = Chỉ tiêu hao nội bộ → xuất hiện khi thiết lập định mức dịch vụ
 *   3 = Cả hai               → xuất hiện ở cả 2 chỗ
 */
export enum LoaiHangHoa {
  BAN_LE = 1,
  TIEU_HAO = 2,
  CA_HAI = 3,
}

@Table({
  tableName: 'KHO_HANG_HOA',
  timestamps: true,
  createdAt: 'CREATED_AT',
  updatedAt: 'UPDATED_AT',
})
export class KhoHangHoa extends TimestampsModel {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.INTEGER)
  declare ID: number;

  @Column({
    type: DataType.STRING(50),
    unique: true,
    allowNull: false,
    comment: 'Mã hàng hóa (auto: HH0001)',
  })
  declare MA_HANG: string;

  @Column({
    type: DataType.STRING(255),
    allowNull: false,
    comment: 'Tên hàng hóa',
  })
  declare TEN_HANG: string;

  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    defaultValue: LoaiHangHoa.TIEU_HAO,
    comment: '1: Chỉ bán lẻ, 2: Chỉ tiêu hao nội bộ, 3: Cả hai',
  })
  declare LOAI_HANG: LoaiHangHoa;

  @Column({
    type: DataType.STRING(50),
    allowNull: false,
    defaultValue: 'cái',
    comment: 'Đơn vị tính: ml, cái, gói, chai, hũ...',
  })
  declare DON_VI_TINH: string;

  @Column({
    type: DataType.DECIMAL(15, 2),
    allowNull: true,
    defaultValue: 0,
    comment: 'Giá nhập gần nhất (VNĐ)',
  })
  declare GIA_NHAP: number;

  @Column({
    type: DataType.DECIMAL(18, 2),
    allowNull: true,
    defaultValue: null,
    comment: 'Giá bán lẻ (VNĐ) — chỉ áp dụng cho LOAI_HANG = 1 hoặc 3',
  })
  declare GIA_BAN: number | null;

  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    defaultValue: 0,
    comment: 'Số lượng tồn kho hiện tại',
  })
  declare SO_LUONG_TON: number;

  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    defaultValue: 10,
    comment: 'Mức tối thiểu — dưới ngưỡng này sẽ cảnh báo',
  })
  declare MUC_TOI_THIEU: number;

  @Column({
    type: DataType.STRING(500),
    allowNull: true,
    comment: 'URL hoặc đường dẫn hình ảnh sản phẩm',
  })
  declare HINH_ANH: string | null;

  @Column({
    type: DataType.DATE,
    allowNull: true,
    comment: 'Hạn sử dụng (nếu có)',
  })
  declare HAN_SU_DUNG: Date | null;

  @Column({
    type: DataType.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  })
  declare DANG_HOAT_DONG: boolean;

  // ── Quan hệ ────────────────────────────────────────────────────────

  @ForeignKey(() => NhaPhanPhoi)
  @Column({
    type: DataType.INTEGER,
    allowNull: true,
  })
  declare NHA_PHAN_PHOI_ID: number | null;

  @BelongsTo(() => NhaPhanPhoi)
  declare NHA_PHAN_PHOI: NhaPhanPhoi;

  @HasMany(() => DichVuVatTu)
  declare DANH_SACH_DICH_VU: DichVuVatTu[];

  @HasMany(() => HoaDonSanPham)
  declare DANH_SACH_HOA_DON: HoaDonSanPham[];

  @HasMany(() => LichSuNhapXuat)
  declare LICH_SU: LichSuNhapXuat[];

  // ── Joi Validation ─────────────────────────────────────────────────

  public static SCHEMA = {
    MA_HANG: Joi.string().trim().max(50),
    TEN_HANG: Joi.string().trim().max(255).required().messages({
      'string.empty': 'Tên hàng hóa không được để trống',
      'any.required': 'Tên hàng hóa là bắt buộc',
    }),
    LOAI_HANG: Joi.number()
      .integer()
      .valid(
        LoaiHangHoa.BAN_LE,
        LoaiHangHoa.TIEU_HAO,
        LoaiHangHoa.CA_HAI,
      )
      .required()
      .messages({
        'any.only': 'Loại hàng phải là 1 (Bán lẻ), 2 (Tiêu hao) hoặc 3 (Cả hai)',
        'any.required': 'Loại hàng là bắt buộc',
      }),
    DON_VI_TINH: Joi.string().trim().max(50).required().messages({
      'string.empty': 'Đơn vị tính không được để trống',
      'any.required': 'Đơn vị tính là bắt buộc',
    }),
    GIA_NHAP: Joi.number().min(0).default(0).allow(null),
    GIA_BAN: Joi.number().min(0).allow(null).default(null),
    SO_LUONG_TON: Joi.number().integer().min(0).default(0),
    MUC_TOI_THIEU: Joi.number().integer().min(0).default(10),
    HINH_ANH: Joi.string().trim().max(500).allow(null, ''),
    HAN_SU_DUNG: Joi.date().allow(null),
    DANG_HOAT_DONG: Joi.boolean().default(true),
    NHA_PHAN_PHOI_ID: Joi.number().integer().allow(null).optional(),
  };

  public static VALIDATE_SCHEMA = Joi.object(KhoHangHoa.SCHEMA);

  public static UPDATE_VALIDATE_SCHEMA = Joi.object({
    TEN_HANG: Joi.string().trim().max(255),
    LOAI_HANG: Joi.number()
      .integer()
      .valid(
        LoaiHangHoa.BAN_LE,
        LoaiHangHoa.TIEU_HAO,
        LoaiHangHoa.CA_HAI,
      ),
    DON_VI_TINH: Joi.string().trim().max(50),
    GIA_NHAP: Joi.number().min(0).allow(null),
    GIA_BAN: Joi.number().min(0).allow(null),
    SO_LUONG_TON: Joi.number().integer().min(0),
    MUC_TOI_THIEU: Joi.number().integer().min(0),
    HINH_ANH: Joi.string().trim().max(500).allow(null, ''),
    HAN_SU_DUNG: Joi.date().allow(null),
    DANG_HOAT_DONG: Joi.boolean(),
    NHA_PHAN_PHOI_ID: Joi.number().integer().allow(null).optional(),
  }).min(1);
}
