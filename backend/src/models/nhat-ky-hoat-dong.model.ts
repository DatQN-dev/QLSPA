import {
  AutoIncrement,
  Column,
  PrimaryKey,
  Table,
  DataType,
  ForeignKey,
  BelongsTo,
  Model,
} from 'sequelize-typescript';
import { TaiKhoan } from './tai_khoan.model';

@Table({
  tableName: 'NHAT_KY_HOAT_DONG',
  timestamps: true,
  createdAt: 'CREATED_AT',
  updatedAt: false, // Chuẩn: Nhật ký thì chỉ tạo ra, không bao giờ được phép sửa
})
export class NhatKyHoatDong extends Model {
  @PrimaryKey
  @AutoIncrement
  @Column({ field: 'ID' })
  declare ID: number;

  // Khóa ngoại liên kết tới người thực hiện hành động
  @ForeignKey(() => TaiKhoan)
  @Column({ field: 'ID_TAI_KHOAN', allowNull: false })
  declare ID_TAI_KHOAN: number;

  // ĐÃ FIX LỖI Ở ĐÂY: Sửa tên biến và thêm alias 'TAI_KHOAN' cho khớp với câu Query
  @BelongsTo(() => TaiKhoan, { as: 'TAI_KHOAN' })
  declare TAI_KHOAN: TaiKhoan;

  // Hành động: CREATE, UPDATE, DELETE, LOGIN, PROMOTION...
  @Column({ field: 'HANH_DONG', allowNull: false, type: DataType.STRING(50) })
  declare HANH_DONG: string;

  // Bảng bị tác động: TAI_KHOAN, DICH_VU, SAN_PHAM, HOA_DON...
  @Column({
    field: 'BANG_TAC_DONG',
    allowNull: false,
    type: DataType.STRING(50),
  })
  declare BANG_TAC_DONG: string;

  // ID của bản ghi bị tác động (để dễ tìm kiếm sau này)
  @Column({ field: 'RECORD_ID', allowNull: true, type: DataType.INTEGER })
  declare RECORD_ID: number;

  // Dữ liệu TRƯỚC khi sửa/xóa (Lưu dạng JSONB để tối ưu cho Postgres)
  @Column({ field: 'DU_LIEU_CU', type: DataType.JSONB, allowNull: true })
  declare DU_LIEU_CU: Record<string, any> | null;

  // Dữ liệu SAU khi thêm/sửa
  @Column({ field: 'DU_LIEU_MOI', type: DataType.JSONB, allowNull: true })
  declare DU_LIEU_MOI: Record<string, any> | null;

  // Ghi chú thêm bằng chữ nếu cần
  @Column({ field: 'GHI_CHU', type: DataType.TEXT, allowNull: true })
  declare GHI_CHU: string;
}
