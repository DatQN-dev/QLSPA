import { PartialType, OmitType } from '@nestjs/mapped-types';
import { CreateLoaiDichVuDto } from './create-loai-dich-vu.dto';

export class UpdateLoaiDichVuDto extends PartialType(
  OmitType(CreateLoaiDichVuDto, ['ma'] as const),
) {}
