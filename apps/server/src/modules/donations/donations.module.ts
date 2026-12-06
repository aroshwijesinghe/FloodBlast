import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DonationsService } from './donations.service';
import { DonationsController } from './donations.controller';
import { DonationEntity } from '../../database/entities/donation.entity';
import { ReliefRequestEntity } from '../../database/entities/relief-request.entity';

@Module({
  imports: [TypeOrmModule.forFeature([DonationEntity, ReliefRequestEntity])],
  controllers: [DonationsController],
  providers: [DonationsService],
  exports: [DonationsService],
})
export class DonationsModule {}
