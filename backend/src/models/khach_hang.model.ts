import {
  AutoIncrement,
  Column,
  DataType,
  HasMany,
  PrimaryKey,
  Table,
} from 'sequelize-typescript';
import * as Joi from 'joi';

import { LichHen } from './lich_hen.model';
import { TimestampsModel } from './timestamps.model';

@Table({
  tableName: 'KHACH_HANG',
  timestamps: true,
  createdAt: 'CREATED_AT',
  updatedAt: 'UPDATED_AT',
  // paranoid: true,
  // deletedAt: 'DELETED_AT',
})
export class KhachHang extends TimestampsModel {
  @PrimaryKey
  @AutoIncrement
  @Column({ type: DataType.INTEGER })
  declare ID: number;

  @Column({ type: DataType.STRING, unique: true, allowNull: false })
  declare MA_KHACH_HANG: string;

  // BỔ SUNG CỘT LIÊN KẾT TÀI KHOẢN VÀO ĐÂY
  @Column({ type: DataType.INTEGER, allowNull: true })
  declare TAI_KHOAN_ID: number | null;

  @Column({ type: DataType.STRING, allowNull: false })
  declare HO_TEN: string;

  @Column({ type: DataType.STRING, allowNull: true })
  declare SO_DIEN_THOAI: string | null;

  @Column({ type: DataType.STRING, allowNull: true })
  declare EMAIL: string | null;

  @Column({ type: DataType.BOOLEAN, allowNull: true })
  declare GIOI_TINH: boolean | null;

  @Column({ type: DataType.DATE, allowNull: true })
  declare NGAY_SINH: Date | null;

  @Column({ type: DataType.STRING, allowNull: true })
  declare DIA_CHI: string | null;

  @Column({ type: DataType.BOOLEAN, defaultValue: true })
  declare DANG_HOAT_DONG: boolean;

  @Column({ type: DataType.TEXT, allowNull: true })
  declare GHI_CHU: string | null;

  @HasMany(() => LichHen)
  declare DANH_SACH_LICH_HEN: LichHen[];

  public static SCHEMA = {
    MA_KHACH_HANG: Joi.string().trim().min(1),
    TAI_KHOAN_ID: Joi.number().integer().allow(null), // Bổ sung vào Schema Validate
    HO_TEN: Joi.string().trim().required(),
    SO_DIEN_THOAI: Joi.string()
      .trim()
      .pattern(/^[0-9]+$/)
      .allow(null, ''),
    EMAIL: Joi.string().email().allow(null, ''),
    GIOI_TINH: Joi.boolean().allow(null),
    NGAY_SINH: Joi.date().allow(null),
    DIA_CHI: Joi.string().allow(null, ''),
    DANG_HOAT_DONG: Joi.boolean(),
    GHI_CHU: Joi.string().allow(null, ''),
  };

  public static VALIDATE_SCHEMA = Joi.object(KhachHang.SCHEMA);
}
