import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IncidentEntity } from '../../database/entities/incident.entity';
import { UserEntity } from '../../database/entities/user.entity';
import { GisService } from '../gis/gis.service';
import { TicketsService } from '../tickets/tickets.service';
import { VerificationService } from '../verification/verification.service';
import { CreateIncidentDto } from './dto/create-incident.dto';
import { UpdateIncidentDto } from './dto/update-incident.dto';
import { QueryIncidentsDto } from './dto/query-incidents.dto';
import { NlpQueue } from '../../queues/nlp.queue';

@Injectable()
export class IncidentsService {
  private readonly logger = new Logger(IncidentsService.name);

  constructor(
    @InjectRepository(IncidentEntity)
    private readonly incidentRepository: Repository<IncidentEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    private readonly gisService: GisService,
    private readonly ticketsService: TicketsService,
    private readonly verificationService: VerificationService,
    private readonly nlpQueue: NlpQueue,
  ) {}

  async create(reporterId: string, dto: CreateIncidentDto): Promise<IncidentEntity> {
    const reporter = await this.userRepository.findOne({ where: { id: reporterId } });
    await this.verificationService.assertDeviceReportRateLimit(reporter?.device_id);

    const adminLocation = await this.gisService.reverseGeocode(dto.latitude, dto.longitude);
    const point = {
      type: 'Point',
      coordinates: [dto.longitude, dto.latitude],
    };

    let incident = this.incidentRepository.create({
      ...dto,
      reporter_id: reporterId,
      location: point as any,
      gn_division: adminLocation?.gn_division,
      ds_division: adminLocation?.ds_division,
      district: adminLocation?.district,
    });

    incident = await this.incidentRepository.save(incident);

    try {
      const ticket = await this.ticketsService.linkOrCreateTicket(incident.id);
      incident.ticket_id = ticket.id;
    } catch (err) {
      this.logger.warn(`Ticket link failed (non-blocking): ${(err as Error).message}`);
    }

    // AI triage is async — never block SOS acknowledgement
    void this.nlpQueue.enqueueIncidentText(incident.id, dto.description).catch((err) => {
      this.logger.warn(`NLP enqueue failed: ${(err as Error).message}`);
    });

    return this.findOne(incident.id);
  }

  async findAll(query: QueryIncidentsDto): Promise<IncidentEntity[]> {
    const qb = this.incidentRepository.createQueryBuilder('incident');

    if (query.category) {
      qb.andWhere('incident.category = :category', { category: query.category });
    }
    if (query.status) {
      qb.andWhere('incident.status = :status', { status: query.status });
    }
    if (query.district) {
      qb.andWhere('incident.district = :district', { district: query.district });
    }

    if (query.minLat && query.maxLat && query.minLng && query.maxLng) {
      qb.andWhere(
        `ST_Intersects(incident.location, ST_MakeEnvelope(:minLng, :minLat, :maxLng, :maxLat, 4326))`,
      ).setParameters({
        minLng: parseFloat(query.minLng),
        minLat: parseFloat(query.minLat),
        maxLng: parseFloat(query.maxLng),
        maxLat: parseFloat(query.maxLat),
      });
    }

    return qb.getMany();
  }

  async findOne(id: string): Promise<IncidentEntity> {
    const incident = await this.incidentRepository.findOne({
      where: { id },
      relations: ['reporter'],
    });
    if (!incident) throw new NotFoundException('Incident not found');
    return incident;
  }

  async findNearby(lat: number, lng: number, radius: number): Promise<any[]> {
    return this.incidentRepository.query(`SELECT * FROM find_nearby_incidents($1, $2, $3)`, [
      lng,
      lat,
      radius,
    ]);
  }

  async findClusters(category: string, hours: number = 24): Promise<any[]> {
    return this.incidentRepository.query(`SELECT * FROM cluster_incidents($1, $2)`, [
      category,
      hours,
    ]);
  }

  async update(id: string, dto: UpdateIncidentDto): Promise<IncidentEntity> {
    const incident = await this.findOne(id);
    if (dto.status) {
      incident.status = dto.status;
    }
    return this.incidentRepository.save(incident);
  }
}
