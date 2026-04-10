import { IsString, IsNotEmpty, IsOptional, MaxLength } from 'class-validator';

export class CreateLoaiDichVuDto {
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
  mo_ta?: string;
}
