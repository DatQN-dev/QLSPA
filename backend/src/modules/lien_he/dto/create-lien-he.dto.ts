import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateLienHeDto {
  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập họ tên' })
  HO_TEN: string;

  @IsEmail({}, { message: 'Email không hợp lệ' })
  @IsNotEmpty({ message: 'Vui lòng nhập email' })
  EMAIL: string;

  @IsOptional()
  @IsString()
  SO_DIEN_THOAI?: string;

  @IsOptional()
  @IsString()
  TIEU_DE?: string;

  @IsString()
  @IsNotEmpty({ message: 'Vui lòng nhập nội dung' })
  NOI_DUNG: string;
}
