import { IsEnum, IsInt, IsOptional, IsString, IsUUID, Min } from 'class-validator';
import { MealType, ReliefRequestType } from '@floodblast/shared-types';

export class CreateReliefRequestDto {
  @IsUUID()
  ticket_id: string;

  @IsEnum(ReliefRequestType)
  request_type: ReliefRequestType;

  @IsInt()
  @Min(1)
  quantity_needed: number;

  @IsOptional()
  @IsEnum(MealType)
  meal_type?: MealType;

  @IsOptional()
  @IsString()
  description?: string;
}
