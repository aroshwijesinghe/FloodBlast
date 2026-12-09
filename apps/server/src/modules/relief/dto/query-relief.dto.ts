import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { MealType, ReliefRequestStatus, ReliefRequestType } from '@floodblast/shared-types';

export class QueryReliefDto {
  @IsOptional()
  @IsUUID()
  ticket_id?: string;

  @IsOptional()
  @IsEnum(ReliefRequestType)
  request_type?: ReliefRequestType;

  @IsOptional()
  @IsEnum(MealType)
  meal_type?: MealType;

  @IsOptional()
  @IsEnum(ReliefRequestStatus)
  status?: ReliefRequestStatus;
}
