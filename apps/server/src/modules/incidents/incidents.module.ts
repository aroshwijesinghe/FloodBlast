import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { IncidentsService } from './incidents.service';
import { IncidentsController } from './incidents.controller';
import { IncidentEntity } from '../../database/entities/incident.entity';
import { ActivityLogEntity } from '../../database/entities/activity-log.entity';
import { GisModule } from '../gis/gis.module';
import { TicketsModule } from '../tickets/tickets.module';
import { VerificationModule } from '../verification/verification.module';
import { UserEntity } from '../../database/entities/user.entity';
import { NlpQueue } from '../../queues/nlp.queue';

@Module({
  imports: [
    TypeOrmModule.forFeature([IncidentEntity, UserEntity, ActivityLogEntity]),
    GisModule,
    TicketsModule,
    VerificationModule,
  ],
  controllers: [IncidentsController],
  providers: [IncidentsService, NlpQueue],
  exports: [IncidentsService, NlpQueue],
})
export class IncidentsModule {}
