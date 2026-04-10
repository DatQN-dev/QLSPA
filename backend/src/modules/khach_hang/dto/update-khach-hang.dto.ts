import { PartialType, OmitType } from '@nestjs/mapped-types';
import { CreateKhachHangDto } from './create-khach-hang.dto';

export class UpdateKhachHangDto extends PartialType(
  OmitType(CreateKhachHangDto, ['ma'] as const),
) {}
