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
  tableName: 'BLOG',
  timestamps: true,
  createdAt: 'CREATED_AT',
  updatedAt: 'UPDATED_AT',
})
export class Blog extends TimestampsModel {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.INTEGER)
  declare ID: number;

  @Column({
    type: DataType.STRING(50),
    unique: true,
    allowNull: false,
  })
  declare MA_BLOG: string;

  @Column({
    type: DataType.STRING(255),
    allowNull: false,
  })
  declare TIEU_DE: string;

  @Column({
    type: DataType.STRING(500),
    allowNull: true,
    comment: 'Mô tả ngắn của bài viết',
  })
  declare TOM_TAT: string | null;

  @Column({
    type: DataType.TEXT,
    allowNull: false,
    comment: 'Nội dung chi tiết bài viết',
  })
  declare NOI_DUNG: string;

  @Column({
    type: DataType.STRING(500),
    allowNull: true,
    comment: 'URL hoặc đường dẫn ảnh đại diện của blog',
  })
  declare HINH_ANH_URL: string | null;

  @Column({
    type: DataType.STRING(255),
    allowNull: true,
    unique: true,
    comment: 'Slug dùng cho URL bài viết',
  })
  declare SLUG: string | null;

  @Column({
    type: DataType.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  })
  declare DANG_HIEN_THI: boolean;

  // ======================================================
  // LIÊN KẾT: LƯU LẠI AI LÀ NGƯỜI ĐĂNG BÀI BLOG NÀY
  // ======================================================
  @ForeignKey(() => TaiKhoan)
  @Column({ type: DataType.INTEGER, allowNull: true })
  declare ID_TAI_KHOAN: number | null;

  @BelongsTo(() => TaiKhoan, 'ID_TAI_KHOAN')
  declare NGUOI_DANG: TaiKhoan;
  // ======================================================

  public static SCHEMA = {
    MA_BLOG: Joi.string().trim().max(50),
    TIEU_DE: Joi.string().trim().max(255).required(),
    TOM_TAT: Joi.string().trim().max(500).allow(null, '').optional(),
    NOI_DUNG: Joi.string().allow('').required(),
    HINH_ANH_URL: Joi.string().trim().max(500).allow(null, '').optional(),
    SLUG: Joi.string().trim().max(255).allow(null, '').optional(),
    DANG_HIEN_THI: Joi.boolean().optional(),
    ID_TAI_KHOAN: Joi.number().integer().allow(null).optional(), // Thêm vào validate
  };

  public static VALIDATE_SCHEMA = Joi.object(Blog.SCHEMA);
}
