import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { IncidentEntity } from '../../database/entities/incident.entity';
import { IncidentStatus } from '@floodblast/shared-types';
import { decayedScore, statusFromScore } from '../verification/verification-scoring';

@Injectable()
export class ConfidenceDecayCron {
  private readonly logger = new Logger(ConfidenceDecayCron.name);

  constructor(
    @InjectRepository(IncidentEntity)
    private readonly incidentRepository: Repository<IncidentEntity>,
  ) {}

  @Cron(CronExpression.EVERY_30_MINUTES)
  async applyDecay() {
    const open = await this.incidentRepository.find({
      where: {
        status: In([IncidentStatus.UNVERIFIED, IncidentStatus.VERIFIED, IncidentStatus.DISPUTED]),
      },
      take: 500,
    });
    let updated = 0;
    for (const incident of open) {
      const effective = decayedScore(
        incident.confidence_score,
        incident.category,
        incident.created_at,
      );
      const status = statusFromScore(effective);
      if (status !== incident.status) {
        incident.status = status;
        await this.incidentRepository.save(incident);
        updated += 1;
      }
    }
    if (updated) this.logger.log(`Decayed confidence on ${updated} incidents`);
  }
}
