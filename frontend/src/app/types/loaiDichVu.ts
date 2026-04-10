import { DichVu } from "./dichVu"; // Đảm bảo import đúng file type DichVu

export type LoaiDichVu = {
  /** * ID là Primary Key, tự động tăng
   */
  ID: number;

  /** * Mã loại dịch vụ (Unique - Duy nhất)
   * Ví dụ: 'MS', 'SKIN'
   */
  MA_LOAI: string;

  /** * Tên loại dịch vụ (Unique - Duy nhất)
   * Ví dụ: 'Massage', 'Chăm sóc da'
   */
  TEN_LOAI: string;

  /** * Mô tả chi tiết về loại dịch vụ
   */
  MO_TA?: string | null;

  /** * Danh sách các dịch vụ thuộc loại này
   * Trường này thường xuất hiện khi bạn dùng "include" trong Sequelize
   */
  DANH_SACH_DICH_VU?: DichVu[];

  /** * Timestamps (Khớp với cấu hình trong model)
   */
  CREATED_AT?: string | Date;
  UPDATED_AT?: string | Date;
};
