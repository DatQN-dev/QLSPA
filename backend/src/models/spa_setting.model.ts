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
  tableName: 'SPA_SETTING',
  timestamps: true,
  createdAt: 'CREATED_AT',
  updatedAt: 'UPDATED_AT',
})
export class SpaSetting extends TimestampsModel {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.INTEGER)
  declare ID: number;

  @Column({
    type: DataType.STRING(255),
    allowNull: false,
    comment: 'Tên Spa hiển thị trên hệ thống',
  })
  declare TEN_SPA: string;

  @Column({
    type: DataType.STRING(500),
    allowNull: false,
    comment: 'Địa chỉ vật lý của Spa',
  })
  declare DIA_CHI: string;

  @Column({
    type: DataType.STRING(10),
    allowNull: false,
    comment: 'Giờ mở cửa (HH:mm)',
  })
  declare GIO_MO_CUA: string;

  @Column({
    type: DataType.STRING(10),
    allowNull: false,
    comment: 'Giờ đóng cửa (HH:mm)',
  })
  declare GIO_DONG_CUA: string;

  @Column({
    type: DataType.STRING(20),
    allowNull: false,
    comment: 'Số hotline liên hệ',
  })
  declare HOTLINE: string;

  @Column({
    type: DataType.TEXT,
    allowNull: true,
    comment: 'Chính sách hủy lịch hẹn (plain text hoặc markdown)',
  })
  declare CHINH_SACH_HUY_LICH: string | null;

  // ── Joi Validation Schema ──────────────────────────────────────────
  public static SCHEMA = {
    TEN_SPA: Joi.string().trim().max(255).required().messages({
      'string.empty': 'Tên Spa không được để trống',
      'string.max': 'Tên Spa không được vượt quá 255 ký tự',
      'any.required': 'Tên Spa là bắt buộc',
    }),
    DIA_CHI: Joi.string().trim().max(500).required().messages({
      'string.empty': 'Địa chỉ không được để trống',
      'string.max': 'Địa chỉ không được vượt quá 500 ký tự',
      'any.required': 'Địa chỉ là bắt buộc',
    }),
    GIO_MO_CUA: Joi.string()
      .trim()
      .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
      .required()
      .messages({
        'string.pattern.base': 'Giờ mở cửa phải theo định dạng HH:mm (VD: 08:00)',
        'any.required': 'Giờ mở cửa là bắt buộc',
      }),
    GIO_DONG_CUA: Joi.string()
      .trim()
      .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
      .required()
      .messages({
        'string.pattern.base': 'Giờ đóng cửa phải theo định dạng HH:mm (VD: 21:00)',
        'any.required': 'Giờ đóng cửa là bắt buộc',
      }),
    HOTLINE: Joi.string()
      .trim()
      .pattern(/^[0-9+\-\s]{8,20}$/)
      .required()
      .messages({
        'string.pattern.base': 'Hotline phải là số điện thoại hợp lệ (8-20 ký tự)',
        'any.required': 'Hotline là bắt buộc',
      }),
    CHINH_SACH_HUY_LICH: Joi.string().allow(null, '').optional(),
  };

  public static VALIDATE_SCHEMA = Joi.object(SpaSetting.SCHEMA);
}
