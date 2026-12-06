import { IsInt, IsOptional, IsString, IsUUID, Min } from 'class-validator';

export class CreateDonationDto {
  @IsUUID()
  relief_request_id: string;

  @IsInt()
  @Min(1)
  quantity_pledged: number;

  /** Idempotency key for retry-safe pledges */
  @IsOptional()
  @IsString()
  submission_id?: string;
}
