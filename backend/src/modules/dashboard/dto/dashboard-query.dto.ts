import { Type } from 'class-transformer';
import { IsDateString, IsInt, IsOptional, Min } from 'class-validator';

export class DashboardQueryDto {
  @IsOptional()
  @IsDateString()
  date?: string; // yyyy-mm-dd

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  lowStockThreshold: number = 10;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  lowStockLimit: number = 10;
}
