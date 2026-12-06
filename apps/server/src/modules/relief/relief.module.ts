import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReliefService } from './relief.service';
import { ReliefController } from './relief.controller';
import { ReliefRequestEntity } from '../../database/entities/relief-request.entity';
import { DonationEntity } from '../../database/entities/donation.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ReliefRequestEntity, DonationEntity])],
  controllers: [ReliefController],
  providers: [ReliefService],
  exports: [ReliefService],
})
export class ReliefModule {}
