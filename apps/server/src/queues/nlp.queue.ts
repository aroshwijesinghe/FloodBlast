import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IncidentEntity } from '../database/entities/incident.entity';
import { ActivityLogEntity } from '../database/entities/activity-log.entity';

/**
 * Fire-and-forget NLP bridge to the FastAPI AI service.
 * Incident ingestion must succeed even if AI is down.
 */
@Injectable()
export class NlpQueue {
  private readonly logger = new Logger(NlpQueue.name);

  constructor(
    private readonly config: ConfigService,
    @InjectRepository(IncidentEntity)
    private readonly incidentRepository: Repository<IncidentEntity>,
    @InjectRepository(ActivityLogEntity)
    private readonly activityLogRepository: Repository<ActivityLogEntity>,
  ) {}

  async enqueueIncidentText(incidentId: string, text: string): Promise<void> {
    const base = this.config.get<string>('AI_SERVICE_URL', 'http://localhost:8000');
    try {
      const classifyRes = await fetch(`${base}/classify/text`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, incident_id: incidentId }),
      });
      if (!classifyRes.ok) {
        this.logger.warn(`classify HTTP ${classifyRes.status}`);
        return;
      }
      const classification = await classifyRes.json();

      const nerRes = await fetch(`${base}/classify/entities`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, incident_id: incidentId }),
      });
      const entities = nerRes.ok ? await nerRes.json() : null;

      const incident = await this.incidentRepository.findOne({ where: { id: incidentId } });
      if (!incident) return;

      await this.activityLogRepository.save(
        this.activityLogRepository.create({
          incident_id: incidentId,
          ticket_id: incident.ticket_id,
          action: 'AI_CLASSIFY',
          description: 'Async AI triage attached to timeline',
          metadata: { classification, entities },
        }),
      );
    } catch (err) {
      this.logger.warn(`AI bridge error: ${(err as Error).message}`);
    }
  }

  async enqueueTranscription(incidentId: string, mediaUrl: string): Promise<void> {
    const base = this.config.get<string>('AI_SERVICE_URL', 'http://localhost:8000');
    try {
      const res = await fetch(`${base}/transcribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ media_url: mediaUrl, incident_id: incidentId }),
      });
      if (!res.ok) return;
      const body = await res.json();
      const incident = await this.incidentRepository.findOne({ where: { id: incidentId } });
      if (!incident) return;
      incident.voice_transcript = body.transcript ?? body.text ?? '';
      await this.incidentRepository.save(incident);
      await this.activityLogRepository.save(
        this.activityLogRepository.create({
          incident_id: incidentId,
          ticket_id: incident.ticket_id,
          action: 'AI_TRANSCRIBE',
          description: 'Voice note transcribed',
          metadata: body,
        }),
      );
    } catch (err) {
      this.logger.warn(`transcription bridge error: ${(err as Error).message}`);
    }
  }
}
