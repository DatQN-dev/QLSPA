import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEmail,
  IsBoolean,
} from 'class-validator';

export class CreateNhanVienDto {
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

  @IsBoolean()
  @IsOptional()
  readonly dang_hoat_dong?: boolean;
}
