import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import * as bcrypt from 'bcrypt'; // Thêm để băm mật khẩu

import { NhanVien } from 'src/models/nhan_vien.model';
import { TaiKhoan } from 'src/models/tai_khoan.model'; // Bổ sung model Tài Khoản
import { NhatKyService } from '../nhat_ky/nhat_ky.service';

type PaginateFilters = {
  search?: string;
  role?: string;
};

type PagingParams = {
  page: number;
  limit: number;
};

type CreateNhanVienData = {
  HO_TEN: string;
  SO_DIEN_THOAI?: string | null;
  EMAIL?: string | null;
  HINH_ANH?: string | null;
  GIOI_TINH?: boolean | null;
  DANG_HOAT_DONG?: boolean;
  VAI_TRO?: string | null; // Frontend gửi lên trường này
};

type UpdateNhanVienData = Partial<CreateNhanVienData> & {
  MA_NHAN_VIEN?: string;
};

@Injectable()
export class NhanVienService {
  constructor(
    @InjectModel(NhanVien)
    private readonly nhanVienModel: typeof NhanVien,

    // Bơm model TaiKhoan vào để thao tác
    @InjectModel(TaiKhoan)
    private readonly taiKhoanModel: typeof TaiKhoan,

    private readonly nhatKyService: NhatKyService,
  ) {}

  private async generateMaNhanVien(): Promise<string> {
    const lastNhanVien = await this.nhanVienModel.findOne({
      order: [['ID', 'DESC']],
      attributes: ['MA_NHAN_VIEN', 'ID'],
    });

    if (!lastNhanVien?.MA_NHAN_VIEN) return 'NV0001';

    const match = String(lastNhanVien.MA_NHAN_VIEN).match(/\d+$/);
    const lastNumber = match ? Number(match[0]) : 0;
    const newNumber = lastNumber + 1;

    return `NV${String(newNumber).padStart(4, '0')}`;
  }

  // =======================================================================
  // 1. LẤY DANH SÁCH (Kèm theo Vai trò từ bảng Tài Khoản)
  // =======================================================================
  async paginate(filters: PaginateFilters, paging: PagingParams) {
    const { search, role } = filters;
    const { page, limit } = paging;

    const offset = (page - 1) * limit;
    const whereNhanVien: Record<string | symbol, unknown> = {};
    const whereTaiKhoan: Record<string, unknown> = {};

    // Nếu có lọc theo role, gán điều kiện vào bảng TaiKhoan
    if (role) {
      whereTaiKhoan.VAI_TRO = role;
    }

    if (search?.trim()) {
      const kw = `%${search.trim()}%`;
      whereNhanVien[Op.or] = [
        { HO_TEN: { [Op.iLike]: kw } },
        { MA_NHAN_VIEN: { [Op.iLike]: kw } },
        { SO_DIEN_THOAI: { [Op.iLike]: kw } },
        { EMAIL: { [Op.iLike]: kw } },
      ];
    }

    const { rows, count } = await this.nhanVienModel.findAndCountAll({
      where: whereNhanVien,
      limit,
      offset,
      order: [['ID', 'DESC']],
      // JOIN với bảng TaiKhoan để lấy VAI_TRO
      include: [
        {
          model: TaiKhoan,
          attributes: ['VAI_TRO', 'TEN_DANG_NHAP'],
          where: Object.keys(whereTaiKhoan).length ? whereTaiKhoan : undefined,
          required: Object.keys(whereTaiKhoan).length > 0, // Chỉ bắt buộc Join nếu có tìm kiếm theo Role
        },
      ],
    });

    // Ép phẳng dữ liệu để Frontend Next.js đọc được x.VAI_TRO như cũ
    const mappedRows = rows.map((row) => {
      const json = row.toJSON() as any;
      json.VAI_TRO = json.TAI_KHOAN?.VAI_TRO || 'staff';
      json.TEN_DANG_NHAP = json.TAI_KHOAN?.TEN_DANG_NHAP || '';
      return json;
    });

    return {
      data: mappedRows,
      meta: {
        totalItems: count,
        itemCount: rows.length,
        itemsPerPage: limit,
        totalPages: Math.max(1, Math.ceil(count / limit)),
        currentPage: page,
      },
    };
  }

  // =======================================================================
  // 2. TẠO MỚI (Tự động sinh Tài khoản)
  // =======================================================================
  async create(data: CreateNhanVienData, userHienTai: any) {
    // Tách riêng VAI_TRO ra, vì bảng NHAN_VIEN không có cột VAI_TRO
    const { VAI_TRO, ...nhanVienData } = data;

    let maNhanVien = await this.generateMaNhanVien();
    while (
      await this.nhanVienModel.findOne({ where: { MA_NHAN_VIEN: maNhanVien } })
    ) {
      maNhanVien = await this.generateMaNhanVien();
    }

    // A. TẠO TÀI KHOẢN TRƯỚC
    const tenDangNhapMoi = nhanVienData.EMAIL || maNhanVien;
    const matKhauMacDinh = await bcrypt.hash('123456', 10);

    const taiKhoanMoi = await this.taiKhoanModel.create({
      TEN_DANG_NHAP: tenDangNhapMoi,
      MAT_KHAU: matKhauMacDinh,
      HO_TEN: nhanVienData.HO_TEN,
      EMAIL: nhanVienData.EMAIL || null,
      SO_DIEN_THOAI: nhanVienData.SO_DIEN_THOAI || null,
      VAI_TRO: VAI_TRO || 'staff', // Lấy vai trò Super Admin truyền lên
    });

    // B. TẠO HỒ SƠ NHÂN VIÊN VÀ MÓC NỐI
    const nhanVienMoi = await this.nhanVienModel.create({
      ...nhanVienData,
      MA_NHAN_VIEN: maNhanVien,
      ID_TAI_KHOAN: taiKhoanMoi.ID, // Móc nối vào đây
    });

    // C. GHI NHẬT KÝ
    await this.nhatKyService.ghiNhatKy({
      ID_TAI_KHOAN: userHienTai.id,
      HANH_DONG: 'CREATE',
      BANG_TAC_DONG: 'NHAN_VIEN',
      RECORD_ID: nhanVienMoi.get('ID') as number,
      DU_LIEU_CU: null,
      DU_LIEU_MOI: nhanVienMoi.toJSON(),
      GHI_CHU: `Tạo nhân viên mới: ${nhanVienMoi.HO_TEN} (Quyền: ${taiKhoanMoi.VAI_TRO}, TK: ${tenDangNhapMoi})`,
    });

    return nhanVienMoi;
  }

  async getById(id: number) {
    const result = await this.nhanVienModel.findByPk(id, {
      include: [{ model: TaiKhoan, attributes: ['VAI_TRO', 'TEN_DANG_NHAP'] }],
    });

    if (result) {
      const json = result.toJSON() as any;
      json.VAI_TRO = json.TAI_KHOAN?.VAI_TRO || 'staff';
      json.TEN_DANG_NHAP = json.TAI_KHOAN?.TEN_DANG_NHAP || '';
      return json;
    }
    return null;
  }

  // =======================================================================
  // 3. CẬP NHẬT (Hỗ trợ quản lý Vai trò)
  // =======================================================================
  async update(id: number, data: UpdateNhanVienData, userHienTai: any) {
    const nhanVien = await this.nhanVienModel.findByPk(id);
    if (!nhanVien) return null;

    // Tách riêng VAI_TRO ra
    const { VAI_TRO, ...nhanVienData } = data;

    if (
      nhanVienData.MA_NHAN_VIEN &&
      nhanVienData.MA_NHAN_VIEN !== nhanVien.MA_NHAN_VIEN
    ) {
      const existed = await this.nhanVienModel.findOne({
        where: { MA_NHAN_VIEN: nhanVienData.MA_NHAN_VIEN, ID: { [Op.ne]: id } },
      });
      if (existed)
        throw new BadRequestException(
          `Mã nhân viên ${nhanVienData.MA_NHAN_VIEN} đã tồn tại`,
        );
    }

    const duLieuCuJson = nhanVien.toJSON();

    // A. CẬP NHẬT THÔNG TIN NHÂN VIÊN
    await nhanVien.update(nhanVienData);

    // B. CẬP NHẬT VAI TRÒ TRONG BẢNG TÀI KHOẢN (Nếu Super Admin có thay đổi)
    if (VAI_TRO && nhanVien.ID_TAI_KHOAN) {
      await this.taiKhoanModel.update(
        { VAI_TRO: VAI_TRO as 'super_admin' | 'admin' | 'staff' | 'user' },
        { where: { ID: nhanVien.ID_TAI_KHOAN } },
      );
    }

    // C. GHI NHẬT KÝ
    // await this.nhatKyService.ghiNhatKy({
    //   ID_TAI_KHOAN: userHienTai.id,
    //   HANH_DONG: 'UPDATE',
    //   BANG_TAC_DONG: 'NHAN_VIEN',
    //   RECORD_ID: id,
    //   DU_LIEU_CU: duLieuCuJson,
    //   DU_LIEU_MOI: { ...nhanVien.toJSON(), VAI_TRO }, // Log luôn cả vai trò mới
    //   GHI_CHU: `Cập nhật thông tin/vai trò nhân viên ID ${id}`,
    // });

    return nhanVien;
  }

  async remove(id: number, userHienTai: any) {
    const nhanVien = await this.nhanVienModel.findByPk(id);
    if (!nhanVien) return null;

    const duLieuCuJson = nhanVien.toJSON();
    const idTaiKhoanLienKet = nhanVien.ID_TAI_KHOAN;

    // Xóa nhân viên trước
    await nhanVien.destroy();

    // Xóa tài khoản liên kết đi kèm (nếu có)
    if (idTaiKhoanLienKet) {
      await this.taiKhoanModel.destroy({ where: { ID: idTaiKhoanLienKet } });
    }

    // GHI NHẬT KÝ
    await this.nhatKyService.ghiNhatKy({
      ID_TAI_KHOAN: userHienTai.id,
      HANH_DONG: 'DELETE',
      BANG_TAC_DONG: 'NHAN_VIEN',
      RECORD_ID: id,
      DU_LIEU_CU: duLieuCuJson,
      DU_LIEU_MOI: null,
      GHI_CHU: `Xóa nhân viên ID ${id} và tài khoản liên kết`,
    });

    return nhanVien;
  }
}
