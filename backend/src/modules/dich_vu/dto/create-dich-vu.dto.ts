import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsInt,
  IsBoolean,
  Min,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateDichVuDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  ma: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  ten: string;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  mo_ta?: string;

  @IsInt()
  @Type(() => Number)
  @Min(1)
  @IsOptional()
  thoi_luong_mac_dinh_phut?: number;

  @IsInt()
  @Type(() => Number)
  @Min(0)
  @IsOptional()
  gia?: number;

  @IsInt()
  @Type(() => Number)
  @Min(1)
  loaiDichVuId: number;

  @IsBoolean()
  @IsOptional()
  @Type(() => Boolean)
  dang_hoat_dong?: boolean;
}
