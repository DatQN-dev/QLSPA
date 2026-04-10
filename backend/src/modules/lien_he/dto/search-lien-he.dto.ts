import { IsBooleanString, IsOptional, IsString } from 'class-validator';

export class SearchLienHeDto {
  @IsOptional()
  @IsString()
  keyword?: string;

  @IsOptional()
  page?: string;

  @IsOptional()
  limit?: string;

  @IsOptional()
  @IsBooleanString()
  DA_DOC?: string;
}
