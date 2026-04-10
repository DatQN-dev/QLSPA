import {
  AutoIncrement,
  Column,
  DataType,
  PrimaryKey,
  Table,
  ForeignKey, // Import thêm
  BelongsTo, // Import thêm
} from 'sequelize-typescript';
import * as Joi from 'joi';

import { TimestampsModel } from './timestamps.model';
import { TaiKhoan } from './tai_khoan.model'; // Import bảng Tài Khoản

@Table({
  tableName: 'SU_KIEN',
  timestamps: true,
  createdAt: 'CREATED_AT',
  updatedAt: 'UPDATED_AT',
})
export class SuKien extends TimestampsModel {
  @PrimaryKey
  @AutoIncrement
  @Column({ type: DataType.INTEGER })
  declare ID: number;

  @Column({ type: DataType.STRING, allowNull: false })
  declare TEN_SU_KIEN: string;

  @Column({ type: DataType.TEXT, allowNull: true })
  declare MO_TA_NGAN: string | null;

  @Column({ type: DataType.TEXT, allowNull: true })
  declare NOI_DUNG: string | null;

  @Column({ type: DataType.STRING, allowNull: true })
  declare ANH_SU_KIEN: string | null;

  @Column({ type: DataType.DATE, allowNull: false })
  declare THOI_GIAN_BAT_DAU: Date;

  @Column({ type: DataType.DATE, allowNull: false })
  declare THOI_GIAN_KET_THUC: Date;

  @Column({ type: DataType.STRING, allowNull: true })
  declare DIA_DIEM: string | null;

  // ======================================================
  // LIÊN KẾT: LƯU LẠI AI LÀ NGƯỜI TẠO SỰ KIỆN NÀY
  // ======================================================
  @ForeignKey(() => TaiKhoan)
  @Column({ type: DataType.INTEGER, allowNull: true })
  declare ID_TAI_KHOAN: number | null;

  @BelongsTo(() => TaiKhoan, 'ID_TAI_KHOAN')
  declare NGUOI_TAO: TaiKhoan;
  // ======================================================

  public static SCHEMA = {
    TEN_SU_KIEN: Joi.string().trim().required(),
    MO_TA_NGAN: Joi.string().allow(null, ''),
    NOI_DUNG: Joi.string().allow(null, ''),
    ANH_SU_KIEN: Joi.string().allow(null, ''),
    THOI_GIAN_BAT_DAU: Joi.date().required(),
    THOI_GIAN_KET_THUC: Joi.date().required(),
    DIA_DIEM: Joi.string().allow(null, ''),
    ID_TAI_KHOAN: Joi.number().integer().allow(null).optional(), // Thêm vào validate
  };

  public static VALIDATE_SCHEMA = Joi.object(SuKien.SCHEMA);
}
