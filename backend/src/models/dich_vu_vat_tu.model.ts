import {
  AutoIncrement,
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  PrimaryKey,
  Table,
  Unique,
} from 'sequelize-typescript';
import * as Joi from 'joi';

import { TimestampsModel } from './timestamps.model';
import { DichVu } from './dich_vu.model';
import { KhoHangHoa } from './kho_hang_hoa.model';

/**
 * Bảng trung gian N-N: Mỗi dịch vụ cần tiêu thụ bao nhiêu hàng hóa
 * VD: Dịch vụ "Massage thư giãn" cần 50ml Tinh dầu + 2 Khăn lạnh
 *
 * Khi LichHen chuyển sang COMPLETED → hệ thống sẽ:
 *   1. Tìm tất cả record DICH_VU_VAT_TU theo DICH_VU_ID
 *   2. Trừ SO_LUONG_SU_DUNG từ KHO_HANG_HOA.SO_LUONG_TON
 *   3. Ghi log vào LICH_SU_NHAP_XUAT
 */
@Table({
  tableName: 'DICH_VU_VAT_TU',
  timestamps: true,
  createdAt: 'CREATED_AT',
  updatedAt: 'UPDATED_AT',
  indexes: [
    {
      unique: true,
      fields: ['DICH_VU_ID', 'HANG_HOA_ID'],
      name: 'UQ_DICH_VU_HANG_HOA',
    },
  ],
})
export class DichVuVatTu extends TimestampsModel {
  @PrimaryKey
  @AutoIncrement
  @Column(DataType.INTEGER)
  declare ID: number;

  @ForeignKey(() => DichVu)
  @Unique('UQ_DICH_VU_HANG_HOA')
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
  })
  declare DICH_VU_ID: number;

  @BelongsTo(() => DichVu)
  declare DICH_VU: DichVu;

  @ForeignKey(() => KhoHangHoa)
  @Unique('UQ_DICH_VU_HANG_HOA')
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
  })
  declare HANG_HOA_ID: number;

  @BelongsTo(() => KhoHangHoa)
  declare HANG_HOA: KhoHangHoa;

  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    comment: 'Số lượng hàng hóa tiêu thụ mỗi lần thực hiện dịch vụ',
  })
  declare SO_LUONG_SU_DUNG: number;

  // ── Joi Validation ─────────────────────────────────────────────────
  public static SCHEMA = {
    DICH_VU_ID: Joi.number().integer().required().messages({
      'any.required': 'ID dịch vụ là bắt buộc',
    }),
    HANG_HOA_ID: Joi.number().integer().required().messages({
      'any.required': 'ID hàng hóa là bắt buộc',
    }),
    SO_LUONG_SU_DUNG: Joi.number().integer().min(1).required().messages({
      'number.min': 'Số lượng sử dụng phải ≥ 1',
      'any.required': 'Số lượng sử dụng là bắt buộc',
    }),
  };

  public static VALIDATE_SCHEMA = Joi.object(DichVuVatTu.SCHEMA);
}
