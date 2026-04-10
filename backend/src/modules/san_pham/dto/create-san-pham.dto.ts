import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsDateString,
  IsNumber,
} from 'class-validator';

export class CreateSanPhamDto {
  @IsString()
  @IsNotEmpty()
  ma: string;

  @IsString()
  @IsNotEmpty()
  ten: string;

  @IsString()
  @IsOptional()
  hinh_anh: string;

  @IsOptional()
  @IsNumber()
  gia?: number;

  @IsOptional()
  @IsDateString()
  han_su_dung?: string;

  @IsOptional()
  @IsBoolean()
  dang_hoat_dong?: boolean;
}
