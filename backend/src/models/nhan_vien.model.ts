import {
  AutoIncrement,
  Column,
  DataType,
  HasMany,
  PrimaryKey,
  Table,
  ForeignKey, // Import thêm
  BelongsTo, // Import thêm
} from 'sequelize-typescript';
import * as Joi from 'joi';

import { TimestampsModel } from './timestamps.model';
import { LichHen } from './lich_hen.model';
import { TaiKhoan } from './tai_khoan.model'; // Import model TaiKhoan

@Table({
  tableName: 'NHAN_VIEN',
  timestamps: true,
  createdAt: 'CREATED_AT',
  updatedAt: 'UPDATED_AT',
})
export class NhanVien extends TimestampsModel {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.INTEGER)
  declare ID: number;

  @Column({ type: DataType.STRING, unique: true })
  declare MA_NHAN_VIEN: string;

  @Column({ type: DataType.STRING, allowNull: false })
  declare HO_TEN: string;

  @Column({ type: DataType.STRING, allowNull: true })
  declare SO_DIEN_THOAI: string | null;

  @Column({ type: DataType.STRING, allowNull: true })
  declare EMAIL: string | null;

  @Column({ type: DataType.TEXT, allowNull: true })
  declare HINH_ANH: string | null;

  @Column({ type: DataType.BOOLEAN, allowNull: true })
  declare GIOI_TINH: boolean | null;

  @Column({ type: DataType.BOOLEAN, defaultValue: true })
  declare DANG_HOAT_DONG: boolean;

  // ======================================================
  // KHÓA NGOẠI: MỖI NHÂN VIÊN GẮN VỚI 1 TÀI KHOẢN (NẾU CÓ)
  // ======================================================
  @ForeignKey(() => TaiKhoan)
  @Column({ type: DataType.INTEGER, allowNull: true })
  declare ID_TAI_KHOAN: number | null;

  @BelongsTo(() => TaiKhoan, 'ID_TAI_KHOAN')
  declare TAI_KHOAN: TaiKhoan;

  // ======================================================

  @HasMany(() => LichHen)
  declare DANH_SACH_LICH_HEN: LichHen[];

  public static SCHEMA = {
    MA_NHAN_VIEN: Joi.string().trim(),
    HO_TEN: Joi.string().trim().required(),
    SO_DIEN_THOAI: Joi.string().trim().allow(null, ''),
    EMAIL: Joi.string().email().allow(null, ''),
    HINH_ANH: Joi.string().trim().allow('', null),
    GIOI_TINH: Joi.boolean().allow(null),
    DANG_HOAT_DONG: Joi.boolean(),
  };

  public static VALIDATE_SCHEMA = Joi.object(NhanVien.SCHEMA);
}
