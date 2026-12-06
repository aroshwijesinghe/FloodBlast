import { IsEnum, IsInt, IsOptional, Min } from 'class-validator';
import { ReliefRequestStatus } from '@floodblast/shared-types';

export class UpdateReliefRequestDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  quantity_needed?: number;

  @IsOptional()
  @IsEnum(ReliefRequestStatus)
  status?: ReliefRequestStatus;
}
