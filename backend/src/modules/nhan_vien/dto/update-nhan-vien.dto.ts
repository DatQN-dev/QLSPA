import { PartialType, OmitType } from '@nestjs/mapped-types';
import { CreateNhanVienDto } from './create-nhan-vien.dto';

export class UpdateNhanVienDto extends PartialType(
  OmitType(CreateNhanVienDto, ['ma'] as const),
) {}
