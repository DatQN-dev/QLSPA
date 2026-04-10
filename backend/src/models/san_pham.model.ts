import {
  AutoIncrement,
  Column,
  DataType,
  HasMany,
  PrimaryKey,
  Table,
} from 'sequelize-typescript';
import * as Joi from 'joi';

import { HoaDonSanPham } from './hoa_don_san_pham.model';
import { TimestampsModel } from './timestamps.model';

@Table({
  tableName: 'SAN_PHAM',
  timestamps: true,
  createdAt: 'CREATED_AT',
  updatedAt: 'UPDATED_AT',
})
export class SanPham extends TimestampsModel {
  @PrimaryKey
  @AutoIncrement
  @Column({ type: DataType.INTEGER })
  declare ID: number;

  @Column({
    type: DataType.STRING,
    unique: true,
    allowNull: false,
  })
  declare MA_SAN_PHAM: string;

  @Column({
    type: DataType.STRING,
    allowNull: false,
  })
  declare TEN_SAN_PHAM: string;

  @Column({
    type: DataType.STRING,
    allowNull: true,
  })
  declare HINH_ANH: string | null;

  @Column({
    type: DataType.DECIMAL(18, 2),
    allowNull: false,
    defaultValue: 0,
  })
  declare GIA_BAN: string;

  @Column({
    type: DataType.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  })
  declare DANG_HOAT_DONG: boolean;

  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    defaultValue: 0,
  })
  declare SO_LUONG_TON: number;

  @Column({
    type: DataType.DATE,
    allowNull: true,
  })
  declare HAN_SU_DUNG: Date | null;

  @HasMany(() => HoaDonSanPham)
  declare DANH_SACH_HOA_DON: HoaDonSanPham[];

  public static SCHEMA = {
    MA_SAN_PHAM: Joi.string().trim().min(1),
    TEN_SAN_PHAM: Joi.string().trim().required().min(1),
    HINH_ANH: Joi.string().trim().allow('', null),
    GIA_BAN: Joi.number().min(0).default(0),
    DANG_HOAT_DONG: Joi.boolean().default(true),
    SO_LUONG_TON: Joi.number().integer().min(0).default(0),
    HAN_SU_DUNG: Joi.date().allow(null),
  };

  public static VALIDATE_SCHEMA = Joi.object(SanPham.SCHEMA);

  public static UPDATE_VALIDATE_SCHEMA = Joi.object({
    MA_SAN_PHAM: Joi.string().trim().min(1),
    TEN_SAN_PHAM: Joi.string().trim().min(1),
    HINH_ANH: Joi.string().trim().allow('', null),
    GIA_BAN: Joi.number().min(0),
    DANG_HOAT_DONG: Joi.boolean(),
    SO_LUONG_TON: Joi.number().integer().min(0),
    HAN_SU_DUNG: Joi.date().allow(null),
  }).min(1);
}
