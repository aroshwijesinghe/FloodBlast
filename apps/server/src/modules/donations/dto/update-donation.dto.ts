import { IsEnum } from 'class-validator';
import { DonationStatus } from '@floodblast/shared-types';

export class UpdateDonationDto {
  @IsEnum(DonationStatus)
  status: DonationStatus;
}
