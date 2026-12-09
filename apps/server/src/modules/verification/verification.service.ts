import {
  Injectable,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VerificationEntity } from '../../database/entities/verification.entity';
import { IncidentEntity } from '../../database/entities/incident.entity';
import { UserEntity } from '../../database/entities/user.entity';
import { CreateVerificationDto } from './dto/create-verification.dto';
import {
  IncidentStatus,
  DEVICE_REPORT_RATE_LIMIT_PER_HOUR,
  VERIFICATION_BLOCK_RADIUS_METERS,
  VERIFICATION_PROXIMITY_RADIUS_METERS,
  VerificationVote,
} from '@floodblast/shared-types';
import { decayedScore, statusFromScore, voteWeight } from './verification-scoring';

@Injectable()
export class VerificationService {
  constructor(
    @InjectRepository(VerificationEntity)
    private readonly verificationRepository: Repository<VerificationEntity>,
    @InjectRepository(IncidentEntity)
    private readonly incidentRepository: Repository<IncidentEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
  ) {}

  async castVote(userId: string, dto: CreateVerificationDto): Promise<VerificationEntity> {
    const incident = await this.incidentRepository.findOne({ where: { id: dto.incident_id } });
    if (!incident) throw new NotFoundException('Incident not found');

    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const existing = await this.verificationRepository.findOne({
      where: { incident_id: dto.incident_id, user_id: userId },
    });
    if (existing) throw new ConflictException('One vote per user per incident');

    const distanceQuery = await this.incidentRepository.query(
      `SELECT ST_Distance(
        location::geography,
        ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography
      ) as distance
      FROM incidents WHERE id = $3`,
      [dto.longitude, dto.latitude, incident.id],
    );
    const distance = Number(distanceQuery[0]?.distance ?? Number.POSITIVE_INFINITY);

    if (distance > VERIFICATION_BLOCK_RADIUS_METERS) {
      throw new ForbiddenException('Vote blocked: more than 5 km from the incident');
    }
    if (distance > VERIFICATION_PROXIMITY_RADIUS_METERS) {
      throw new BadRequestException(
        `Voter must be within ${VERIFICATION_PROXIMITY_RADIUS_METERS} m of the incident`,
      );
    }

    const weight = voteWeight(user.user_type, dto.vote);
    const verification = this.verificationRepository.create({
      incident_id: dto.incident_id,
      user_id: userId,
      vote: dto.vote,
      voter_location: { type: 'Point', coordinates: [dto.longitude, dto.latitude] },
      distance_to_incident: distance,
      voter_weight: Math.abs(weight),
    });
    await this.verificationRepository.save(verification);

    const signed = dto.vote === VerificationVote.CONFIRM ? Math.abs(weight) : -Math.abs(weight);
    const raw = (incident.confidence_score || 0) + signed;
    incident.confidence_score = raw;
    const effective = decayedScore(raw, incident.category, incident.created_at);
    incident.status = statusFromScore(effective);
    if (incident.status === IncidentStatus.VERIFIED) incident.verified_at = new Date();
    await this.incidentRepository.save(incident);

    return verification;
  }

  async assertDeviceReportRateLimit(deviceId: string | null | undefined): Promise<void> {
    if (!deviceId) return;
    const since = new Date(Date.now() - 60 * 60 * 1000);
    const count = await this.userRepository.manager
      .getRepository(IncidentEntity)
      .createQueryBuilder('incident')
      .innerJoin(UserEntity, 'u', 'u.id = incident.reporter_id')
      .where('u.device_id = :deviceId', { deviceId })
      .andWhere('incident.created_at > :since', { since })
      .getCount();
    if (count >= DEVICE_REPORT_RATE_LIMIT_PER_HOUR) {
      throw new BadRequestException(
        `Device rate limit: max ${DEVICE_REPORT_RATE_LIMIT_PER_HOUR} reports per hour`,
      );
    }
  }

  async getPendingVerifications(lat: number, lng: number): Promise<any[]> {
    return this.incidentRepository.query(`SELECT * FROM find_nearby_incidents($1, $2, $3)`, [
      lng,
      lat,
      VERIFICATION_PROXIMITY_RADIUS_METERS,
    ]);
  }
}
