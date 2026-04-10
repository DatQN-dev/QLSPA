import {
  Column,
  Model,
  Table,
  DataType,
  ForeignKey,
  BelongsTo,
} from 'sequelize-typescript';
import { NhanVien } from './nhan_vien.model';

@Table({
  tableName: 'LICH_LAM_VIEC',
  timestamps: true, // Tự động tạo CREATED_AT, UPDATED_AT
})
export class LichLamViec extends Model<LichLamViec> {
  @Column({
    type: DataType.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  })
  ID: number;

  @ForeignKey(() => NhanVien)
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
  })
  ID_NHAN_VIEN: number;

  @BelongsTo(() => NhanVien)
  NHAN_VIEN: NhanVien;

  @Column({
    type: DataType.DATEONLY, // Chỉ lưu ngày (YYYY-MM-DD)
    allowNull: false,
  })
  NGAY: string;

  @Column({
    type: DataType.TIME, // Lưu giờ (HH:mm:ss)
    allowNull: false,
  })
  GIO_BAT_DAU: string;

  @Column({
    type: DataType.TIME, // Lưu giờ (HH:mm:ss)
    allowNull: false,
  })
  GIO_KET_THUC: string;

  @Column({
    type: DataType.ENUM('CHUA_BAT_DAU', 'DANG_LAM', 'DA_KET_THUC', 'HUY'),
    defaultValue: 'CHUA_BAT_DAU',
  })
  TRANG_THAI: string;
}
