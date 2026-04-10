import {
  AutoIncrement,
  BelongsTo,
  Column,
  DataType,
  Default,
  ForeignKey,
  PrimaryKey,
  Table,
} from 'sequelize-typescript';
import * as Joi from 'joi';

import { NhanVien } from './nhan_vien.model';
import { KhachHang } from './khach_hang.model';
import { DichVu } from './dich_vu.model';
import { TimestampsModel } from './timestamps.model';

// --- CẬP NHẬT BỘ TRẠNG THÁI CHUẨN ---
export enum AppointmentStatus {
  PENDING = 'PENDING', // Chưa xác nhận (Khách vừa đặt)
  DEPOSITED = 'DEPOSITED', // Đã đặt cọc (Thanh toán online thành công)
  CONFIRMED = 'CONFIRMED', // Đã xác nhận (Lễ tân chốt lịch)
  COMPLETED = 'COMPLETED', // Đã hoàn thành (Khách làm xong dịch vụ, dùng để tính doanh thu)
  CANCELLED = 'CANCELLED', // Đã hủy
}

@Table({
  tableName: 'LICH_HEN',
  timestamps: true,
  createdAt: 'CREATED_AT',
  updatedAt: 'UPDATED_AT',
})
export class LichHen extends TimestampsModel {
  @PrimaryKey
  @AutoIncrement
  @Column({ type: DataType.INTEGER })
  declare ID: number;

  @Column({ type: DataType.STRING, unique: true, allowNull: false })
  declare MA_LICH_HEN: string;

  @ForeignKey(() => KhachHang)
  @Column({ type: DataType.INTEGER, allowNull: false })
  declare KHACH_HANG_ID: number;

  @BelongsTo(() => KhachHang)
  declare KHACH_HANG: KhachHang;

  @ForeignKey(() => NhanVien)
  @Column({ type: DataType.INTEGER, allowNull: true })
  declare NHAN_VIEN_ID: number | null;

  @BelongsTo(() => NhanVien)
  declare NHAN_VIEN: NhanVien;

  @ForeignKey(() => DichVu)
  @Column({ type: DataType.INTEGER, allowNull: false })
  declare DICH_VU_ID: number;

  @BelongsTo(() => DichVu)
  declare DICH_VU: DichVu;

  @Column({ type: DataType.DATE, allowNull: false })
  declare NGAY_HEN: Date;

  @Column({ type: DataType.STRING, allowNull: false })
  declare GIO_BAT_DAU: string;

  @Column({ type: DataType.STRING, allowNull: false })
  declare GIO_KET_THUC: string;

  @Column({
    field: 'DA_DOC',
    type: DataType.BOOLEAN,
    defaultValue: false,
    allowNull: false,
  })
  declare DA_DOC: boolean;

  // Áp dụng bộ Enum mới vào Column CSDL
  @Default(AppointmentStatus.PENDING)
  @Column({
    type: DataType.ENUM(...Object.values(AppointmentStatus)),
    allowNull: false,
  })
  declare TRANG_THAI: AppointmentStatus;

  @Column({ type: DataType.TEXT, allowNull: true })
  declare GHI_CHU: string | null;

  // --- JOI VALIDATION SCHEMA ---
  public static SCHEMA = {
    MA_LICH_HEN: Joi.string().trim().min(1),
    KHACH_HANG_ID: Joi.number().integer().required(),
    NHAN_VIEN_ID: Joi.number().integer().allow(null),
    DICH_VU_ID: Joi.number().integer().required(),
    NGAY_HEN: Joi.date().required(),

    GIO_BAT_DAU: Joi.string()
      .trim()
      .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
      .required(),

    GIO_KET_THUC: Joi.string()
      .trim()
      .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
      .required(),

    // Validate chặt chẽ với các trạng thái mới
    TRANG_THAI: Joi.string()
      .valid(...Object.values(AppointmentStatus))
      .default(AppointmentStatus.PENDING),

    GHI_CHU: Joi.string().allow(null, ''),
  };

  public static VALIDATE_SCHEMA = Joi.object(LichHen.SCHEMA);

  public static UPDATE_VALIDATE_SCHEMA = Joi.object({
    MA_LICH_HEN: Joi.string().trim().min(1),
    KHACH_HANG_ID: Joi.number().integer(),
    NHAN_VIEN_ID: Joi.number().integer().allow(null),
    DICH_VU_ID: Joi.number().integer(),
    NGAY_HEN: Joi.date(),

    GIO_BAT_DAU: Joi.string()
      .trim()
      .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/),

    GIO_KET_THUC: Joi.string()
      .trim()
      .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/),

    TRANG_THAI: Joi.string().valid(...Object.values(AppointmentStatus)),
    GHI_CHU: Joi.string().allow(null, ''),
  }).min(1);
}
