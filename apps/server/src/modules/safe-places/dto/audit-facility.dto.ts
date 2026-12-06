import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class AuditFacilityDto {
  @IsOptional() @IsBoolean() drinking_water?: boolean;
  @IsOptional() @IsBoolean() backup_power?: boolean;
  @IsOptional() @IsBoolean() toilets?: boolean;
  @IsOptional() @IsBoolean() kitchen?: boolean;
  @IsOptional() @IsBoolean() medical_post?: boolean;
  @IsOptional() @IsBoolean() wheelchair_accessible?: boolean;
  @IsOptional() @IsString() notes?: string;
}
