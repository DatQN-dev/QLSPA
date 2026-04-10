import { PartialType, OmitType } from '@nestjs/mapped-types';
import { CreateDichVuDto } from './create-dich-vu.dto';

export class UpdateDichVuDto extends PartialType(
  OmitType(CreateDichVuDto, ['ma'] as const),
) {}
