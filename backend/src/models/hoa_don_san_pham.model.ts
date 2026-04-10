import {
  AutoIncrement,
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  PrimaryKey,
  Table,
} from 'sequelize-typescript';
import * as Joi from 'joi';

import { HoaDon } from './hoa_don.model';
import { SanPham } from './san_pham.model';
import { TimestampsModel } from './timestamps.model';

@Table({
  tableName: 'HOA_DON_SAN_PHAM',
  timestamps: true,
  createdAt: 'CREATED_AT',
  updatedAt: 'UPDATED_AT',
  // indexes: [
  //   {
  //     unique: true,
  //     fields: ['HOA_DON_ID', 'SAN_PHAM_ID'],
  //   },
  // ],
})
export class HoaDonSanPham extends TimestampsModel {
  @PrimaryKey
  @AutoIncrement
  @Column({
    type: DataType.INTEGER,
  })
  declare ID: number;

  @ForeignKey(() => HoaDon)
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
  })
  declare HOA_DON_ID: number;

  @ForeignKey(() => SanPham)
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
  })
  declare SAN_PHAM_ID: number;

  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    defaultValue: 1,
  })
  declare SO_LUONG: number;

  @Column({
    type: DataType.DECIMAL(18, 2),
    allowNull: false,
    defaultValue: 0,
  })
  declare DON_GIA: string;

  @Column({
    type: DataType.DECIMAL(18, 2),
    allowNull: false,
    defaultValue: 0,
  })
  declare THANH_TIEN: string;

  @BelongsTo(() => HoaDon)
  declare HOA_DON: HoaDon;

  @BelongsTo(() => SanPham)
  declare SAN_PHAM: SanPham;

  public static SCHEMA = {
    HOA_DON_ID: Joi.number().integer(),
    SAN_PHAM_ID: Joi.number().integer().required(),
    SO_LUONG: Joi.number().integer().min(1).required(),
    DON_GIA: Joi.number().min(0),
    THANH_TIEN: Joi.number().min(0),
  };

  public static VALIDATE_SCHEMA = Joi.object(HoaDonSanPham.SCHEMA);
}
