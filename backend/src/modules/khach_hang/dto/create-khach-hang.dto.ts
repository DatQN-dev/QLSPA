import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEmail,
  IsBoolean,
  IsDateString,
} from 'class-validator';

export class CreateKhachHangDto {
  @IsString()
  @IsNotEmpty()
  readonly ma: string;

  @IsString()
  @IsNotEmpty()
  readonly ten: string;

  @IsString()
  @IsOptional()
  readonly so_dien_thoai?: string;

  @IsEmail()
  @IsOptional()
  readonly email?: string;

  @IsBoolean()
  @IsOptional()
  readonly gioi_tinh?: boolean;

  @IsDateString()
  @IsOptional()
  readonly ngay_sinh?: string;

  @IsString()
  @IsOptional()
  readonly dia_chi: string;

  @IsBoolean()
  @IsOptional()
  readonly dang_hoat_dong?: boolean;

  @IsString()
  @IsOptional()
  readonly ghi_chu?: string;
}
