import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Logger,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';

import { KhoHangHoaService } from './kho_vat_tu.service';
import { KhoHangHoa } from '../../models/kho_hang_hoa.model';
import { DichVuVatTu } from '../../models/dich_vu_vat_tu.model';
import { LoaiNhapXuat } from '../../models/lich_su_nhap_xuat.model';
import { JwtAuthGuard } from '../login/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { NhaPhanPhoi } from '../../models/nha_phan_phoi.model';
import * as Joi from 'joi';

function normalizeFilename(filename: string) {
  const ext = extname(filename);
  const name = filename
    .replace(ext, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .toLowerCase();

  return `${Date.now()}-${name}${ext}`;
}

@Controller('kho-hang-hoa')
export class KhoHangHoaController {
  private readonly logger = new Logger(KhoHangHoaController.name);

  constructor(private readonly khoHangHoaService: KhoHangHoaService) {}

  // ── Danh sách hàng hóa (pagination + search + filter) ─────────────
  @UseGuards(JwtAuthGuard)
  @Get('paginate')
  async paginate(
    @Query('page') page = '1',
    @Query('limit') limit = '10',
    @Query('search') search?: string,
    @Query('loaiHang') loaiHang?: string,
  ) {
    const paging = {
      page: parseInt(page, 10) || 1,
      limit: parseInt(limit, 10) || 10,
    };

    const filters: { search?: string; loaiHang?: number } = { search };
    if (loaiHang) {
      const loai = parseInt(loaiHang, 10);
      if ([1, 2, 3].includes(loai)) {
        filters.loaiHang = loai;
      }
    }

    return this.khoHangHoaService.paginate(filters, paging);
  }

  // ── Danh sách hàng hóa sắp hết (cảnh báo) ────────────────────────
  @UseGuards(JwtAuthGuard)
  @Get('canh-bao')
  async getCanhBao() {
    return this.khoHangHoaService.getCanhBao();
  }

  // ── Lịch sử nhập/xuất kho ─────────────────────────────────────────
  @UseGuards(JwtAuthGuard)
  @Get('lich-su')
  async getLichSu(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('loai') loai?: string,
  ) {
    const paging = {
      page: parseInt(page, 10) || 1,
      limit: parseInt(limit, 10) || 20,
    };

    let loaiFilter: LoaiNhapXuat | undefined;
    if (loai && Object.values(LoaiNhapXuat).includes(loai as LoaiNhapXuat)) {
      loaiFilter = loai as LoaiNhapXuat;
    }

    return this.khoHangHoaService.getLichSuNhapXuat(paging, loaiFilter);
  }

  // ── Lấy tất cả mapping dịch vụ ↔ hàng hóa ────────────────────────
  @UseGuards(JwtAuthGuard)
  @Get('mapping')
  async getAllMappings() {
    const data = await this.khoHangHoaService.getAllMappings();
    return { data };
  }

  // ── Lấy mapping theo dịch vụ ───────────────────────────────────────
  @UseGuards(JwtAuthGuard)
  @Get('mapping/:dichVuId')
  async getMappingByDichVu(
    @Param('dichVuId', ParseIntPipe) dichVuId: number,
  ) {
    const data = await this.khoHangHoaService.getMappingByDichVu(dichVuId);
    return { data };
  }

  // ── Tạo mapping dịch vụ ↔ hàng hóa ────────────────────────────────
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'admin')
  @Post('mapping')
  async createMapping(@Body() body: Record<string, unknown>) {
    this.logger.log('Đang tạo mapping dịch vụ ↔ hàng hóa...');

    const { error, value } = DichVuVatTu.VALIDATE_SCHEMA.validate(body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      throw new BadRequestException({
        message: 'Dữ liệu mapping không hợp lệ',
        details: error.details.map((d) => d.message),
      });
    }

    const data = await this.khoHangHoaService.createMapping(value);
    return { message: 'Tạo mapping thành công', data };
  }

  // ── Xóa mapping ───────────────────────────────────────────────────
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'admin')
  @Delete('mapping/:id')
  async removeMapping(@Param('id', ParseIntPipe) id: number) {
    const result = await this.khoHangHoaService.removeMapping(id);

    if (!result) {
      throw new NotFoundException(`Không tìm thấy mapping ID ${id}`);
    }

    return { message: 'Đã xóa mapping thành công' };
  }

  // ── Tạo hàng hóa mới (hỗ trợ upload hình ảnh) ────────────────────
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'admin')
  @Post()
  @UseInterceptors(
    FileInterceptor('HINH_ANH', {
      storage: diskStorage({
        destination: './uploads/hang-hoa',
        filename: (_req, file, cb) => {
          cb(null, normalizeFilename(file.originalname));
        },
      }),
      fileFilter: (_req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) {
          return cb(
            new BadRequestException('Chỉ chấp nhận file hình ảnh'),
            false,
          );
        }
        cb(null, true);
      },
      limits: {
        fileSize: 5 * 1024 * 1024,
      },
    }),
  )
  async create(
    @Body() body: Record<string, unknown>,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    this.logger.log('Đang tạo hàng hóa mới...');

    const payload: Record<string, unknown> = { ...body };
    const nguoiThucHien =
      typeof payload.NGUOI_THUC_HIEN === 'string'
        ? payload.NGUOI_THUC_HIEN.trim()
        : undefined;
    const ghiChuNhap =
      typeof payload.GHI_CHU_NHAP === 'string'
        ? payload.GHI_CHU_NHAP.trim()
        : undefined;

    // Parse số từ form-data string
    if (typeof payload.LOAI_HANG === 'string') {
      payload.LOAI_HANG = Number(payload.LOAI_HANG);
    }
    if (typeof payload.GIA_NHAP === 'string') {
      payload.GIA_NHAP = Number(payload.GIA_NHAP) || 0;
    }
    if (typeof payload.GIA_BAN === 'string') {
      const val = Number(payload.GIA_BAN);
      payload.GIA_BAN = Number.isNaN(val) ? null : val;
    }
    if (typeof payload.SO_LUONG_TON === 'string') {
      payload.SO_LUONG_TON = Number(payload.SO_LUONG_TON) || 0;
    }
    if (typeof payload.MUC_TOI_THIEU === 'string') {
      payload.MUC_TOI_THIEU = Number(payload.MUC_TOI_THIEU) || 10;
    }
    if (typeof payload.NHA_PHAN_PHOI_ID === 'string') {
      const val = Number(payload.NHA_PHAN_PHOI_ID);
      payload.NHA_PHAN_PHOI_ID = Number.isNaN(val) ? null : val;
    }
    if (typeof payload.DANG_HOAT_DONG === 'string') {
      payload.DANG_HOAT_DONG = payload.DANG_HOAT_DONG === 'true';
    }

    if (file) {
      payload.HINH_ANH = `/uploads/hang-hoa/${file.filename}`;
    }

    const { error, value } = KhoHangHoa.VALIDATE_SCHEMA.validate(payload, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      throw new BadRequestException({
        message: 'Dữ liệu hàng hóa không hợp lệ',
        details: error.details.map((d) => d.message),
      });
    }

    const data = await this.khoHangHoaService.create(value, {
      nguoiThucHien,
      ghiChuNhap,
    });

    return { message: 'Tạo hàng hóa thành công', data };
  }

  // ══════════════════════════════════════════════════════════════════
  // API NHÀ PHÂN PHỐI
  // ══════════════════════════════════════════════════════════════════

  @UseGuards(JwtAuthGuard)
  @Get('nha-phan-phoi')
  async getAllNhaPhanPhoi() {
    const data = await this.khoHangHoaService.getAllNhaPhanPhoi();
    return { data };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'admin')
  @Post('nha-phan-phoi')
  async createNhaPhanPhoi(@Body() body: Record<string, unknown>) {
    const { error, value } = NhaPhanPhoi.VALIDATE_SCHEMA.validate(body, {
      abortEarly: false,
      stripUnknown: true,
    });
    if (error) {
      throw new BadRequestException({
        message: 'Dữ liệu nhà phân phối không hợp lệ',
        details: error.details.map((d) => d.message),
      });
    }

    const data = await this.khoHangHoaService.createNhaPhanPhoi(value);
    return { message: 'Thêm nhà phân phối thành công', data };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'admin')
  @Put('nha-phan-phoi/:id')
  async updateNhaPhanPhoi(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: Record<string, unknown>,
  ) {
    const { error, value } = NhaPhanPhoi.UPDATE_VALIDATE_SCHEMA.validate(body, {
      abortEarly: false,
      stripUnknown: true,
    });
    if (error) {
      throw new BadRequestException({
        message: 'Dữ liệu nhà phân phối không hợp lệ',
        details: error.details.map((d) => d.message),
      });
    }

    const result = await this.khoHangHoaService.updateNhaPhanPhoi(id, value);
    if (!result) {
      throw new NotFoundException(`Không tìm thấy nhà phân phối ID ${id}`);
    }

    return { message: 'Cập nhật thành công', data: result };
  }

  @UseGuards(JwtAuthGuard)
  @Get('nha-phan-phoi/:id/hang-hoa')
  async getHangHoaByNpp(@Param('id', ParseIntPipe) id: number) {
    const data = await this.khoHangHoaService.getHangHoaByNpp(id);
    return { data };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'admin')
  @Delete('nha-phan-phoi/:id')
  async removeNhaPhanPhoi(@Param('id', ParseIntPipe) id: number) {
    const result = await this.khoHangHoaService.removeNhaPhanPhoi(id);
    if (!result) {
      throw new NotFoundException(`Không tìm thấy nhà phân phối ID ${id}`);
    }
    return { message: 'Đã xóa nhà phân phối thành công' };
  }

  // ── Chi tiết hàng hóa ──────────────────────────────────────────────
  @UseGuards(JwtAuthGuard)
  @Get(':id')
  async getById(@Param('id', ParseIntPipe) id: number) {
    const result = await this.khoHangHoaService.getById(id);

    if (!result) {
      throw new NotFoundException(`Không tìm thấy hàng hóa với ID ${id}`);
    }

    return result;
  }

  // ── Cập nhật hàng hóa (hỗ trợ upload hình ảnh) ────────────────────
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'admin')
  @Put(':id')
  @UseInterceptors(
    FileInterceptor('HINH_ANH', {
      storage: diskStorage({
        destination: './uploads/hang-hoa',
        filename: (_req, file, cb) => {
          cb(null, normalizeFilename(file.originalname));
        },
      }),
      fileFilter: (_req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) {
          return cb(
            new BadRequestException('Chỉ chấp nhận file hình ảnh'),
            false,
          );
        }
        cb(null, true);
      },
      limits: {
        fileSize: 5 * 1024 * 1024,
      },
    }),
  )
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: Record<string, unknown>,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    this.logger.log(`Đang cập nhật hàng hóa ID: ${id}`);

    const payload: Record<string, unknown> = { ...body };

    // Parse số từ form-data string
    if (typeof payload.LOAI_HANG === 'string') {
      payload.LOAI_HANG = Number(payload.LOAI_HANG);
    }
    if (typeof payload.GIA_NHAP === 'string') {
      payload.GIA_NHAP = Number(payload.GIA_NHAP);
    }
    if (typeof payload.GIA_BAN === 'string') {
      const val = Number(payload.GIA_BAN);
      payload.GIA_BAN = Number.isNaN(val) ? null : val;
    }
    if (typeof payload.SO_LUONG_TON === 'string') {
      payload.SO_LUONG_TON = Number(payload.SO_LUONG_TON);
    }
    if (typeof payload.MUC_TOI_THIEU === 'string') {
      payload.MUC_TOI_THIEU = Number(payload.MUC_TOI_THIEU);
    }
    if (typeof payload.NHA_PHAN_PHOI_ID === 'string') {
      const val = Number(payload.NHA_PHAN_PHOI_ID);
      payload.NHA_PHAN_PHOI_ID = Number.isNaN(val) ? null : val;
    }
    if (typeof payload.DANG_HOAT_DONG === 'string') {
      payload.DANG_HOAT_DONG = payload.DANG_HOAT_DONG === 'true';
    }

    if (file) {
      payload.HINH_ANH = `/uploads/hang-hoa/${file.filename}`;
    }

    const { error, value } = KhoHangHoa.UPDATE_VALIDATE_SCHEMA.validate(payload, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      throw new BadRequestException({
        message: 'Dữ liệu cập nhật không hợp lệ',
        details: error.details.map((d) => d.message),
      });
    }

    const result = await this.khoHangHoaService.update(id, value);

    if (!result) {
      throw new NotFoundException(`Không tìm thấy hàng hóa ID ${id}`);
    }

    return { message: 'Cập nhật thành công', data: result };
  }

  // ── Xóa hàng hóa ──────────────────────────────────────────────────
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'admin')
  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    const result = await this.khoHangHoaService.remove(id);

    if (!result) {
      throw new NotFoundException(`Không tìm thấy hàng hóa ID ${id}`);
    }

    return { message: `Đã xóa hàng hóa ID ${id}` };
  }

  // ── NHẬP KHO ──────────────────────────────────────────────────────
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'admin')
  @Post('nhap-kho')
  async nhapKho(@Body() body: Record<string, unknown>) {
    this.logger.log('Đang nhập kho hàng hóa...');

    const nhapKhoSchema = Joi.object({
      HANG_HOA_ID: Joi.number().integer().required().messages({
        'any.required': 'ID hàng hóa là bắt buộc',
      }),
      SO_LUONG: Joi.number().integer().min(1).required().messages({
        'number.min': 'Số lượng nhập phải ≥ 1',
        'any.required': 'Số lượng nhập là bắt buộc',
      }),
      GIA_NHAP: Joi.number().min(0).optional(),
      GHI_CHU: Joi.string().allow(null, '').optional(),
      NGUOI_THUC_HIEN: Joi.string().allow(null, '').optional(),
      NHA_PHAN_PHOI_ID: Joi.number().integer().allow(null).optional(),
    });

    const { error, value } = nhapKhoSchema.validate(body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      throw new BadRequestException({
        message: 'Dữ liệu nhập kho không hợp lệ',
        details: error.details.map((d) => d.message),
      });
    }

    const result = await this.khoHangHoaService.nhapKho(value);

    return {
      message: `Nhập kho thành công: +${result.soLuongNhap} → Tồn mới: ${result.soLuongTonMoi}`,
      data: result,
    };
  }
}
