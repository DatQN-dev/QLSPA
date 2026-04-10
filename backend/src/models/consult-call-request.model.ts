import {
  AutoIncrement,
  Column,
  DataType,
  PrimaryKey,
  Table,
  ForeignKey, // Thêm import này
  BelongsTo, // Thêm import này
} from 'sequelize-typescript';
import * as Joi from 'joi';

import { TimestampsModel } from './timestamps.model';
import { TaiKhoan } from './tai_khoan.model'; // Import bảng Tài khoản
import { KhachHang } from './khach_hang.model'; // Import bảng Khách hàng
import {
  CONSULT_CALL_PROVIDER,
  CONSULT_CALL_PROVIDER_VALUES,
  CONSULT_CALL_STATUS,
  CONSULT_CALL_STATUS_VALUES,
  ConsultCallProvider,
  type ConsultCallStatus,
} from 'src/modules/call/constants/consult-call.constant';

@Table({
  tableName: 'CONSULT_CALL_REQUEST',
  timestamps: true,
  createdAt: 'CREATED_AT',
  updatedAt: 'UPDATED_AT',
})
export class ConsultCallRequest extends TimestampsModel {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.INTEGER)
  declare ID: number;

  @Column({
    type: DataType.STRING(50),
    unique: true,
    allowNull: false,
  })
  declare MA_YEU_CAU: string;

  // ======================================================
  // LIÊN KẾT KHÓA NGOẠI: KHÁCH HÀNG
  // ======================================================
  @ForeignKey(() => KhachHang)
  @Column({
    type: DataType.INTEGER,
    allowNull: true,
    comment: 'ID khách hàng nếu có đăng nhập',
  })
  declare KHACH_HANG_ID: number | null;

  @BelongsTo(() => KhachHang, 'KHACH_HANG_ID')
  declare KHACH_HANG: KhachHang;

  @Column({
    type: DataType.STRING(255),
    allowNull: false,
  })
  declare HO_TEN: string;

  @Column({
    type: DataType.STRING(20),
    allowNull: false,
  })
  declare SO_DIEN_THOAI: string;

  @Column({
    type: DataType.TEXT,
    allowNull: true,
    comment: 'Nội dung khách cần tư vấn',
  })
  declare NOI_DUNG: string | null;

  @Column({
    type: DataType.ENUM(...CONSULT_CALL_STATUS_VALUES),
    allowNull: false,
    defaultValue: CONSULT_CALL_STATUS.PENDING,
  })
  declare TRANG_THAI: ConsultCallStatus;

  // ======================================================
  // LIÊN KẾT KHÓA NGOẠI: ADMIN (NGƯỜI XỬ LÝ)
  // ======================================================
  @ForeignKey(() => TaiKhoan)
  @Column({
    type: DataType.INTEGER,
    allowNull: true,
    comment: 'Admin nhận cuộc gọi',
  })
  declare ADMIN_ID: number | null;

  @BelongsTo(() => TaiKhoan, 'ADMIN_ID')
  declare ADMIN_XU_LY: TaiKhoan;

  @Column({
    type: DataType.STRING(100),
    allowNull: true,
    unique: true,
    comment: 'Mã phòng voice call',
  })
  declare ROOM_CODE: string | null;

  @Column({
    type: DataType.ENUM(...CONSULT_CALL_PROVIDER_VALUES),
    allowNull: true,
  })
  declare PROVIDER: ConsultCallProvider | null;

  @Column({
    type: DataType.DATE,
    allowNull: true,
  })
  declare RINGING_AT: Date | null;

  @Column({
    type: DataType.DATE,
    allowNull: true,
  })
  declare ACCEPTED_AT: Date | null;

  @Column({
    type: DataType.DATE,
    allowNull: true,
  })
  declare REJECTED_AT: Date | null;

  @Column({
    type: DataType.DATE,
    allowNull: true,
  })
  declare CANCELLED_AT: Date | null;

  @Column({
    type: DataType.DATE,
    allowNull: true,
  })
  declare ENDED_AT: Date | null;

  @Column({
    type: DataType.STRING(255),
    allowNull: true,
  })
  declare REJECT_REASON: string | null;

  @Column({
    type: DataType.STRING(255),
    allowNull: true,
  })
  declare END_REASON: string | null;

  public static SCHEMA = {
    MA_YEU_CAU: Joi.string().trim().max(50),
    KHACH_HANG_ID: Joi.number().integer().positive().allow(null).optional(),
    HO_TEN: Joi.string().trim().max(255).required(),
    SO_DIEN_THOAI: Joi.string().trim().max(20).required(),
    NOI_DUNG: Joi.string().allow(null, '').optional(),
    TRANG_THAI: Joi.string()
      .valid(...CONSULT_CALL_STATUS_VALUES)
      .optional(),
    ADMIN_ID: Joi.number().integer().positive().allow(null).optional(),
    ROOM_CODE: Joi.string().trim().max(100).allow(null, '').optional(),
    PROVIDER: Joi.string()
      .valid(...CONSULT_CALL_PROVIDER_VALUES)
      .allow(null, '')
      .optional(),
    REJECT_REASON: Joi.string().trim().max(255).allow(null, '').optional(),
    END_REASON: Joi.string().trim().max(255).allow(null, '').optional(),
  };

  public static VALIDATE_SCHEMA = Joi.object(ConsultCallRequest.SCHEMA);
}
