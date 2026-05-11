import {
  AutoIncrement,
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  PrimaryKey,
  Table,
} from 'sequelize-typescript';

import { TimestampsModel } from './timestamps.model';
import { KhoHangHoa } from './kho_hang_hoa.model';
import { LichHen } from './lich_hen.model';
import { NhaPhanPhoi } from './nha_phan_phoi.model';

/**
 * Log mọi giao dịch nhập/xuất kho
 * - NHAP: Admin nhập kho thủ công
 * - XUAT: Hệ thống tự động trừ khi LichHen hoàn thành
 */
export enum LoaiNhapXuat {
  NHAP = 'NHAP',
  XUAT = 'XUAT',
}

@Table({
  tableName: 'LICH_SU_NHAP_XUAT',
  timestamps: true,
  createdAt: 'CREATED_AT',
  updatedAt: 'UPDATED_AT',
})
export class LichSuNhapXuat extends TimestampsModel {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.INTEGER)
  declare ID: number;

  @ForeignKey(() => KhoHangHoa)
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
  })
  declare HANG_HOA_ID: number;

  @BelongsTo(() => KhoHangHoa)
  declare HANG_HOA: KhoHangHoa;

  @Column({
    type: DataType.ENUM(...Object.values(LoaiNhapXuat)),
    allowNull: false,
    comment: 'NHAP = nhập kho, XUAT = xuất kho (thủ công hoặc tự động)',
  })
  declare LOAI: LoaiNhapXuat;

  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    comment: 'Số lượng nhập hoặc xuất',
  })
  declare SO_LUONG: number;

  @Column({
    type: DataType.TEXT,
    allowNull: true,
    comment: 'VD: "Nhập từ NCC ABC" hoặc "Tự động trừ kho - LH12345"',
  })
  declare GHI_CHU: string | null;

  @Column({
    type: DataType.STRING(255),
    allowNull: true,
    comment: 'Tên người thực hiện giao dịch',
  })
  declare NGUOI_THUC_HIEN: string | null;

  @ForeignKey(() => LichHen)
  @Column({
    type: DataType.INTEGER,
    allowNull: true,
    comment: 'Reference lịch hẹn nếu đây là xuất kho tự động',
  })
  declare LICH_HEN_ID: number | null;

  @BelongsTo(() => LichHen)
  declare LICH_HEN: LichHen;

  @ForeignKey(() => NhaPhanPhoi)
  @Column({
    type: DataType.INTEGER,
    allowNull: true,
    comment: 'Nhà phân phối (nếu là nhập kho)',
  })
  declare NHA_PHAN_PHOI_ID: number | null;

  @BelongsTo(() => NhaPhanPhoi)
  declare NHA_PHAN_PHOI: NhaPhanPhoi;
}
