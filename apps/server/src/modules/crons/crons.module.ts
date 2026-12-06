import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TicketExpiryCron } from './ticket-expiry.cron';
import { ConfidenceDecayCron } from './confidence-decay.cron';
import { TicketEntity } from '../../database/entities/ticket.entity';
import { IncidentEntity } from '../../database/entities/incident.entity';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    TypeOrmModule.forFeature([TicketEntity, IncidentEntity]),
  ],
  providers: [TicketExpiryCron, ConfidenceDecayCron],
})
export class CronsModule {}
