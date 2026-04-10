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

import { LichHen } from './lich_hen.model';
import { KhuyenMai } from './khuyen_mai.model';
import { HoaDonSanPham } from './hoa_don_san_pham.model';
import { TimestampsModel } from './timestamps.model';

@Table({
  tableName: 'HOA_DON',
  timestamps: true,
  createdAt: 'CREATED_AT',
  updatedAt: 'UPDATED_AT',
})
export class HoaDon extends TimestampsModel {
  @PrimaryKey
  @AutoIncrement
  @Column({ type: DataType.INTEGER })
  declare ID: number;

  @Column({ type: DataType.STRING, unique: true, allowNull: false })
  declare MA_HOA_DON: string;

  @ForeignKey(() => LichHen)
  @Column({ type: DataType.INTEGER, allowNull: false })
  declare LICH_HEN_ID: number;

  @ForeignKey(() => KhuyenMai)
  @Column({ type: DataType.INTEGER, allowNull: true })
  declare KHUYEN_MAI_ID: number | null;

  @Column({ type: DataType.DECIMAL(18, 2), allowNull: false, defaultValue: 0 })
  declare TIEN_DICH_VU: string;

  @Column({ type: DataType.DECIMAL(18, 2), allowNull: false, defaultValue: 0 })
  declare TIEN_SAN_PHAM: string;

  @Column({ type: DataType.DECIMAL(18, 2), allowNull: false, defaultValue: 0 })
  declare TONG_TIEN: string;

  @Column({ type: DataType.DECIMAL(18, 2), allowNull: false, defaultValue: 0 })
  declare GIAM_GIA: string;

  // --- BỔ SUNG CỘT TIỀN CỌC ---
  @Column({ type: DataType.DECIMAL(18, 2), allowNull: false, defaultValue: 0 })
  declare TIEN_COC: string;

  @Column({ type: DataType.DECIMAL(18, 2), allowNull: false, defaultValue: 0 })
  declare THANH_TIEN: string;

  @Column({ type: DataType.STRING, allowNull: true })
  declare PHUONG_THUC_THANH_TOAN: string | null;

  @Column({ type: DataType.STRING, allowNull: true })
  declare TRANG_THAI_THANH_TOAN: string | null;

  @Column({ type: DataType.DATE, allowNull: true })
  declare NGAY_THANH_TOAN: Date | null;

  @Column({ type: DataType.TEXT, allowNull: true })
  declare GHI_CHU: string | null;

  @BelongsTo(() => LichHen)
  declare LICH_HEN: LichHen;

  @BelongsTo(() => KhuyenMai)
  declare KHUYEN_MAI: KhuyenMai;

  @HasMany(() => HoaDonSanPham)
  declare DANH_SACH_SAN_PHAM: HoaDonSanPham[];

  public static SCHEMA = {
    MA_HOA_DON: Joi.string().trim().min(1),
    LICH_HEN_ID: Joi.number().integer().required(),
    KHUYEN_MAI_ID: Joi.number().integer().allow(null),
    TIEN_DICH_VU: Joi.number().min(0).required(),
    TIEN_SAN_PHAM: Joi.number().min(0).required(),
    TONG_TIEN: Joi.number().min(0).required(),
    GIAM_GIA: Joi.number().min(0).allow(0),

    // --- BỔ SUNG VALIDATE CHO TIỀN CỌC ---
    TIEN_COC: Joi.number().min(0).allow(0).default(0),

    THANH_TIEN: Joi.number().min(0).required(),
    PHUONG_THUC_THANH_TOAN: Joi.string().trim().allow(null, ''),
    TRANG_THAI_THANH_TOAN: Joi.string().trim().allow(null, ''),
    NGAY_THANH_TOAN: Joi.date().allow(null),
    GHI_CHU: Joi.string().allow(null, ''),
  };

  public static VALIDATE_SCHEMA = Joi.object(HoaDon.SCHEMA);
}
