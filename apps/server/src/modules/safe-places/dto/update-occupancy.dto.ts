import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class UpdateOccupancyDto {
  @IsInt()
  @Min(0)
  current_occupancy: number;

  @IsOptional()
  @IsString()
  demographics_json?: string;
}
