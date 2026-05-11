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
  tableName: 'NHA_PHAN_PHOI',
  timestamps: true,
  createdAt: 'CREATED_AT',
  updatedAt: 'UPDATED_AT',
})
export class NhaPhanPhoi extends TimestampsModel {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.INTEGER)
  declare ID: number;

  @Column({
    type: DataType.STRING(255),
    allowNull: false,
  })
  declare TEN_NHA_PHAN_PHOI: string;

  @Column({
    type: DataType.STRING(50),
    allowNull: true,
  })
  declare SO_DIEN_THOAI: string | null;

  @Column({
    type: DataType.STRING(500),
    allowNull: true,
  })
  declare DIA_CHI: string | null;

  @Column({
    type: DataType.TEXT,
    allowNull: true,
  })
  declare GHI_CHU: string | null;

  public static SCHEMA = {
    TEN_NHA_PHAN_PHOI: Joi.string().trim().max(255).required().messages({
      'any.required': 'Tên nhà phân phối là bắt buộc',
      'string.empty': 'Tên nhà phân phối không được để trống',
    }),
    SO_DIEN_THOAI: Joi.string().trim().max(50).allow(null, '').optional(),
    DIA_CHI: Joi.string().trim().max(500).allow(null, '').optional(),
    GHI_CHU: Joi.string().allow(null, '').optional(),
  };

  public static VALIDATE_SCHEMA = Joi.object(NhaPhanPhoi.SCHEMA);
  public static UPDATE_VALIDATE_SCHEMA = Joi.object({
    ...NhaPhanPhoi.SCHEMA,
    TEN_NHA_PHAN_PHOI: Joi.string().trim().max(255).optional(), // Optional on update
  });
}
