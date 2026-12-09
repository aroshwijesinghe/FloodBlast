import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { UserEntity } from '../../database/entities/user.entity';
import { ActivityLogEntity } from '../../database/entities/activity-log.entity';
import { EventsModule } from '../../gateways/events.module';

@Module({
  imports: [TypeOrmModule.forFeature([UserEntity, ActivityLogEntity]), EventsModule],
  controllers: [AdminController],
  providers: [AdminService],
  exports: [AdminService],
})
export class AdminModule {}
