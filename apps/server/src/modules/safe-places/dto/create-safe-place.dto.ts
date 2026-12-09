import { IsInt, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class CreateSafePlaceDto {
  @IsString()
  name: string;

  @IsNumber()
  latitude: number;

  @IsNumber()
  longitude: number;

  @IsOptional()
  @IsString()
  address?: string;

  @IsInt()
  @Min(0)
  capacity: number;

  @IsOptional()
  @IsString()
  facilities_description?: string;

  @IsOptional()
  @IsUUID()
  ticket_id?: string;
}
