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

import { TimestampsModel } from './timestamps.model';
import { LoaiDichVu } from './loai_dich_vu.model';

@Table({
  tableName: 'DICH_VU',
  timestamps: true,
  createdAt: 'CREATED_AT',
  updatedAt: 'UPDATED_AT',
})
export class DichVu extends TimestampsModel {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.INTEGER)
  declare ID: number;

  @Column({
    type: DataType.STRING(50),
    unique: true,
    allowNull: false,
  })
  declare MA_DICH_VU: string;

  @Column({
    type: DataType.STRING(255),
    allowNull: false,
  })
  declare TEN_DICH_VU: string;

  @Column({
    type: DataType.TEXT,
    allowNull: true,
  })
  declare MO_TA: string | null;

  @Column({
    type: DataType.DECIMAL(15, 2),
    allowNull: false,
  })
  declare GIA_DICH_VU: number;

  @Column({
    type: DataType.INTEGER,
    allowNull: false,
  })
  declare THOI_LUONG_PHUT: number;

  @Column({
    type: DataType.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  })
  declare DANG_HOAT_DONG: boolean;

  @Column({
    type: DataType.STRING(500),
    allowNull: true,
    comment: 'URL hoặc đường dẫn ảnh đại diện của dịch vụ',
  })
  declare HINH_ANH_URL: string | null;

  @ForeignKey(() => LoaiDichVu)
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
  })
  declare LOAI_DICH_VU_ID: number;

  @BelongsTo(() => LoaiDichVu)
  declare LOAI_DICH_VU: LoaiDichVu;

  public static SCHEMA = {
    MA_DICH_VU: Joi.string().trim().max(50),
    TEN_DICH_VU: Joi.string().trim().max(255).required(),
    MO_TA: Joi.string().allow(null, '').optional(),
    GIA_DICH_VU: Joi.number().min(0).required(),
    THOI_LUONG_PHUT: Joi.number().integer().min(1).required(),
    DANG_HOAT_DONG: Joi.boolean().optional(),
    HINH_ANH_URL: Joi.string().trim().max(500).allow(null, '').optional(),
    LOAI_DICH_VU_ID: Joi.number().integer().required(),
  };

  public static VALIDATE_SCHEMA = Joi.object(DichVu.SCHEMA);
}
