import {
  AutoIncrement,
  Column,
  PrimaryKey,
  Table,
  DataType,
  HasMany,
  HasOne, // Import thêm
} from 'sequelize-typescript';
import { TimestampsModel } from './timestamps.model';
import { NhatKyHoatDong } from './nhat-ky-hoat-dong.model';
import { NhanVien } from './nhan_vien.model'; // Import model NhanVien

@Table({
  tableName: 'TAI_KHOAN',
  timestamps: true,
  createdAt: 'CREATED_AT',
  updatedAt: 'UPDATED_AT',
})
export class TaiKhoan extends TimestampsModel {
  @PrimaryKey
  @AutoIncrement
  @Column({ field: 'ID' })
  declare ID: number;

  @Column({ field: 'TEN_DANG_NHAP', allowNull: false, unique: true })
  declare TEN_DANG_NHAP: string;

  @Column({ field: 'MAT_KHAU', allowNull: false })
  declare MAT_KHAU: string;

  @Column({ field: 'HO_TEN', allowNull: true })
  declare HO_TEN: string;

  @Column({ field: 'EMAIL', allowNull: true, unique: true })
  declare EMAIL: string;

  @Column({ field: 'SO_DIEN_THOAI', allowNull: true })
  declare SO_DIEN_THOAI: string;

  @Column({
    field: 'HINH_ANH',
    type: DataType.TEXT('long'),
    allowNull: true,
  })
  declare HINH_ANH: string;

  @Column({
    field: 'VAI_TRO',
    type: DataType.ENUM('super_admin', 'admin', 'staff', 'user'),
    allowNull: false,
    defaultValue: 'user',
  })
  declare VAI_TRO: 'super_admin' | 'admin' | 'staff' | 'user';

  @Column({ field: 'RESET_OTP', type: DataType.STRING, allowNull: true })
  declare RESET_OTP: string;

  @Column({ field: 'OTP_EXPIRY', type: DataType.DATE, allowNull: true })
  declare OTP_EXPIRY: Date;

  @HasMany(() => NhatKyHoatDong)
  declare NHAT_KY: NhatKyHoatDong[];

  // ======================================================
  // LIÊN KẾT 1-1: 1 TÀI KHOẢN SỞ HỮU 1 HỒ SƠ NHÂN VIÊN
  // ======================================================
  @HasOne(() => NhanVien, 'ID_TAI_KHOAN')
  declare THONG_TIN_NHAN_VIEN: NhanVien;
}
