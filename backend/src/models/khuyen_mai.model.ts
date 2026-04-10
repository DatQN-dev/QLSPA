import {
  AutoIncrement,
  Column,
  DataType,
  PrimaryKey,
  Table,
} from 'sequelize-typescript';
import * as Joi from 'joi';

import { TimestampsModel } from './timestamps.model';

@Table({
  tableName: 'KHUYEN_MAI',
  timestamps: true,
  createdAt: 'CREATED_AT',
  updatedAt: 'UPDATED_AT',
})
export class KhuyenMai extends TimestampsModel {
  @PrimaryKey
  @AutoIncrement
  @Column({ type: DataType.INTEGER })
  declare ID: number;

  @Column({
    type: DataType.STRING,
    unique: true,
    allowNull: false,
  })
  declare MA_KHUYEN_MAI: string;

  @Column({
    type: DataType.STRING,
    allowNull: false,
  })
  declare TEN_KHUYEN_MAI: string;

  @Column({
    type: DataType.ENUM('PHAN_TRAM'),
    allowNull: false,
    defaultValue: 'PHAN_TRAM',
  })
  declare LOAI_GIAM_GIA: 'PHAN_TRAM';

  @Column({
    type: DataType.DECIMAL(18, 2),
    allowNull: false,
    defaultValue: 0,
  })
  declare GIA_TRI_GIAM: string;

  // --- 2 CỘT MỚI CHO TÍNH NĂNG KHÁCH HÀNG THÂN THIẾT ---
  @Column({
    type: DataType.ENUM('ALL', 'LOYAL'),
    allowNull: false,
    defaultValue: 'ALL',
    comment: 'ALL: Tất cả mọi người | LOYAL: Dành riêng khách thân thiết',
  })
  declare LOAI_DOI_TUONG: 'ALL' | 'LOYAL';

  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    defaultValue: 0,
    comment: 'Số lần hoàn thành dịch vụ tối thiểu để được áp dụng',
  })
  declare SO_LAN_TOI_THIEU: number;
  // -----------------------------------------------------

  @Column({
    type: DataType.DATE,
    allowNull: false,
  })
  declare NGAY_BAT_DAU: Date;

  @Column({
    type: DataType.DATE,
    allowNull: false,
  })
  declare NGAY_KET_THUC: Date;

  @Column({
    type: DataType.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  })
  declare TRANG_THAI: boolean;

  @Column({
    type: DataType.TEXT,
    allowNull: true,
  })
  declare MO_TA: string | null;

  public static SCHEMA = {
    MA_KHUYEN_MAI: Joi.string().trim().min(1),
    TEN_KHUYEN_MAI: Joi.string().trim().required().min(1),
    LOAI_GIAM_GIA: Joi.string().valid('PHAN_TRAM').default('PHAN_TRAM'),
    GIA_TRI_GIAM: Joi.number().min(0).max(100).required(),

    // Cập nhật schema Validate cho 2 cột mới
    LOAI_DOI_TUONG: Joi.string().valid('ALL', 'LOYAL').default('ALL'),
    SO_LAN_TOI_THIEU: Joi.number().integer().min(0).default(0),

    NGAY_BAT_DAU: Joi.date().required(),
    NGAY_KET_THUC: Joi.date().required(),
    TRANG_THAI: Joi.boolean().default(true),
    MO_TA: Joi.string().trim().allow('', null),
  };

  public static VALIDATE_SCHEMA = Joi.object(KhuyenMai.SCHEMA).custom(
    (value: any, helpers) => {
      if (new Date(value.NGAY_KET_THUC) < new Date(value.NGAY_BAT_DAU)) {
        return helpers.error('any.invalid');
      }
      return value;
    },
    'Kiểm tra ngày bắt đầu và ngày kết thúc',
  );

  public static UPDATE_VALIDATE_SCHEMA = Joi.object({
    MA_KHUYEN_MAI: Joi.string().trim().min(1),
    TEN_KHUYEN_MAI: Joi.string().trim().min(1),
    LOAI_GIAM_GIA: Joi.string().valid('PHAN_TRAM'),
    GIA_TRI_GIAM: Joi.number().min(0).max(100),

    // Cập nhật Update schema cho 2 cột mới
    LOAI_DOI_TUONG: Joi.string().valid('ALL', 'LOYAL'),
    SO_LAN_TOI_THIEU: Joi.number().integer().min(0),

    NGAY_BAT_DAU: Joi.date(),
    NGAY_KET_THUC: Joi.date(),
    TRANG_THAI: Joi.boolean(),
    MO_TA: Joi.string().trim().allow('', null),
  })
    .min(1)
    .custom((value: any, helpers) => {
      if (
        value.NGAY_BAT_DAU &&
        value.NGAY_KET_THUC &&
        new Date(value.NGAY_KET_THUC) < new Date(value.NGAY_BAT_DAU)
      ) {
        return helpers.error('any.invalid');
      }
      return value;
    }, 'Kiểm tra ngày bắt đầu và ngày kết thúc');
}
