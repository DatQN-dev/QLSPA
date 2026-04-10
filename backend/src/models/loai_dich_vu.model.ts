import {
  AutoIncrement,
  Column,
  DataType,
  HasMany,
  PrimaryKey,
  Table,
} from 'sequelize-typescript';
import * as Joi from 'joi';

import { TimestampsModel } from './timestamps.model';
import { DichVu } from './dich_vu.model';

@Table({
  tableName: 'LOAI_DICH_VU',
  timestamps: true,
  createdAt: 'CREATED_AT',
  updatedAt: 'UPDATED_AT',
})
export class LoaiDichVu extends TimestampsModel {
  @PrimaryKey
  @AutoIncrement
  @Column({ type: DataType.INTEGER })
  declare ID: number;

  @Column({ type: DataType.STRING, unique: true, allowNull: false })
  declare MA_LOAI: string;

  @Column({ type: DataType.STRING, unique: true, allowNull: false })
  declare TEN_LOAI: string;

  @Column({ type: DataType.TEXT, allowNull: true })
  declare MO_TA: string | null;

  @HasMany(() => DichVu)
  declare DANH_SACH_DICH_VU: DichVu[];

  public static SCHEMA = {
    MA_LOAI: Joi.string().trim(),
    TEN_LOAI: Joi.string().trim().required(),
    MO_TA: Joi.string().allow(null, ''),
  };

  public static VALIDATE_SCHEMA = Joi.object(LoaiDichVu.SCHEMA);
}
