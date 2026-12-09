import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TicketEntity } from '../../database/entities/ticket.entity';
import { IncidentEntity } from '../../database/entities/incident.entity';
import { ActivityLogEntity } from '../../database/entities/activity-log.entity';
import { UserEntity } from '../../database/entities/user.entity';
import { TicketClosureVoteEntity } from '../../database/entities/ticket-closure-vote.entity';
import { QueryTicketsDto } from './dto/query-tickets.dto';
import { ClosureVoteDto } from './dto/closure-vote.dto';
import {
  TicketStatus,
  UserType,
  VerificationVote,
  CLUSTER_RADIUS_METERS,
  CLOSURE_PROXIMITY_RADIUS_METERS,
  AUTO_EXPIRY_DAYS,
} from '@floodblast/shared-types';

@Injectable()
export class TicketsService {
  constructor(
    @InjectRepository(TicketEntity)
    private readonly ticketRepository: Repository<TicketEntity>,
    @InjectRepository(IncidentEntity)
    private readonly incidentRepository: Repository<IncidentEntity>,
    @InjectRepository(ActivityLogEntity)
    private readonly activityLogRepository: Repository<ActivityLogEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(TicketClosureVoteEntity)
    private readonly closureVoteRepository: Repository<TicketClosureVoteEntity>,
  ) {}

  async findAll(query: QueryTicketsDto): Promise<TicketEntity[]> {
    const qb = this.ticketRepository.createQueryBuilder('ticket');
    if (query.status) qb.andWhere('ticket.status = :status', { status: query.status });
    if (query.category) qb.andWhere('ticket.category = :category', { category: query.category });
    if (query.district) qb.andWhere('ticket.district = :district', { district: query.district });
    return qb.orderBy('ticket.updated_at', 'DESC').getMany();
  }

  async findOne(id: string): Promise<TicketEntity> {
    const ticket = await this.ticketRepository.findOne({ where: { id } });
    if (!ticket) throw new NotFoundException('Ticket not found');
    return ticket;
  }

  /** FR-TCK-01..03: link incident into nearby same-category ticket or create one */
  async linkOrCreateTicket(incidentId: string): Promise<TicketEntity> {
    const incident = await this.incidentRepository.findOne({ where: { id: incidentId } });
    if (!incident) throw new NotFoundException('Incident not found');
    if (incident.ticket_id) return this.findOne(incident.ticket_id);

    const [lng, lat] = incident.location.coordinates;
    const nearby = await this.ticketRepository.query(
      `SELECT id FROM tickets
       WHERE category = $1
         AND status IN ('OPEN', 'VERIFIED', 'CLOSING_REQUESTED')
         AND centroid IS NOT NULL
         AND ST_DWithin(
           centroid::geography,
           ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography,
           $4
         )
       ORDER BY created_at ASC
       LIMIT 1`,
      [incident.category, lng, lat, CLUSTER_RADIUS_METERS],
    );

    let ticket: TicketEntity;
    if (nearby?.[0]?.id) {
      ticket = await this.findOne(nearby[0].id);
    } else {
      const expiryDays = AUTO_EXPIRY_DAYS[incident.category];
      ticket = this.ticketRepository.create({
        category: incident.category,
        status: TicketStatus.OPEN,
        centroid: incident.location,
        district: incident.district,
        ds_division: incident.ds_division,
        gn_division: incident.gn_division,
        total_affected_persons: 0,
        ticket_code: await this.nextTicketCode(),
        auto_expire_at:
          expiryDays == null ? null : new Date(Date.now() + expiryDays * 86_400_000),
      });
      ticket = await this.ticketRepository.save(ticket);
    }

    incident.ticket_id = ticket.id;
    await this.incidentRepository.save(incident);
    await this.reaggregateVictims(ticket.id);
    return this.findOne(ticket.id);
  }

  /** Sum reported persons across linked incidents (each report kept; officers review merges). */
  async reaggregateVictims(ticketId: string): Promise<void> {
    const rows = await this.incidentRepository.query(
      `SELECT COALESCE(SUM(COALESCE(vr.total_persons, 0)), 0) AS total
       FROM incidents i
       LEFT JOIN victim_reports vr ON vr.incident_id = i.id
       WHERE i.ticket_id = $1`,
      [ticketId],
    );
    await this.ticketRepository.update(ticketId, {
      total_affected_persons: Number(rows[0]?.total ?? 0),
    });
  }

  async manualMerge(sourceTicketId: string, targetTicketId: string, userId: string): Promise<TicketEntity> {
    if (sourceTicketId === targetTicketId) {
      throw new BadRequestException('Cannot merge a ticket into itself');
    }
    const source = await this.findOne(sourceTicketId);
    const target = await this.findOne(targetTicketId);
    if (source.category !== target.category) {
      throw new BadRequestException('Only same-category tickets can be merged');
    }

    await this.incidentRepository
      .createQueryBuilder()
      .update(IncidentEntity)
      .set({ ticket_id: target.id })
      .where('ticket_id = :sourceTicketId', { sourceTicketId })
      .execute();

    source.status = TicketStatus.DISMISSED;
    await this.ticketRepository.save(source);
    await this.reaggregateVictims(target.id);

    await this.activityLogRepository.save(
      this.activityLogRepository.create({
        ticket_id: target.id,
        user_id: userId,
        action: 'TICKET_MERGE',
        description: `Merged ${source.ticket_code || source.id} into ${target.ticket_code || target.id}`,
        metadata: { sourceTicketId, targetTicketId },
      }),
    );
    return this.findOne(target.id);
  }

  async requestClosure(id: string, userId: string): Promise<TicketEntity> {
    const ticket = await this.findOne(id);
    if (ticket.status === TicketStatus.CLOSED) throw new BadRequestException('Already closed');

    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (user?.user_type === UserType.TRUSTED || user?.user_type === UserType.ADMIN) {
      if (user.user_type === UserType.TRUSTED && !user.is_trusted_approved) {
        throw new BadRequestException('Officer credentials are pending approval');
      }
      ticket.status = TicketStatus.CLOSED;
      ticket.closed_at = new Date();
    } else {
      ticket.status = TicketStatus.CLOSING_REQUESTED;
    }

    await this.ticketRepository.save(ticket);
    await this.activityLogRepository.save(
      this.activityLogRepository.create({
        ticket_id: id,
        user_id: userId,
        action: 'TICKET_CLOSURE_REQUEST',
        description: `Closure requested by user ${userId}`,
      }),
    );
    return ticket;
  }

  async castClosureVote(id: string, userId: string, dto: ClosureVoteDto): Promise<any> {
    const ticket = await this.findOne(id);
    if (![TicketStatus.OPEN, TicketStatus.VERIFIED, TicketStatus.CLOSING_REQUESTED].includes(ticket.status)) {
      throw new BadRequestException('Ticket is not open for closure votes');
    }
    if (!ticket.centroid) throw new BadRequestException('Ticket has no centroid');

    const existing = await this.closureVoteRepository.findOne({
      where: { ticket_id: id, user_id: userId },
    });
    if (existing) throw new ConflictException('One closure vote per user per ticket');

    const [lng, lat] = ticket.centroid.coordinates;
    const withinRows = await this.ticketRepository.query(
      `SELECT ST_DWithin(
        ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
        ST_SetSRID(ST_MakePoint($3, $4), 4326)::geography,
        $5
      ) as is_within,
      ST_Distance(
        ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
        ST_SetSRID(ST_MakePoint($3, $4), 4326)::geography
      ) as distance`,
      [lng, lat, dto.longitude, dto.latitude, CLOSURE_PROXIMITY_RADIUS_METERS],
    );
    const isWithin = Boolean(withinRows[0]?.is_within);
    const distance = Number(withinRows[0]?.distance ?? Number.POSITIVE_INFINITY);
    if (!isWithin) {
      throw new BadRequestException(
        `Closure voters must be within ${CLOSURE_PROXIMITY_RADIUS_METERS} m`,
      );
    }

    await this.closureVoteRepository.save(
      this.closureVoteRepository.create({
        ticket_id: id,
        user_id: userId,
        vote: dto.vote,
        voter_location: { type: 'Point', coordinates: [dto.longitude, dto.latitude] },
      }),
    );

    await this.activityLogRepository.save(
      this.activityLogRepository.create({
        ticket_id: id,
        user_id: userId,
        action: 'TICKET_CLOSURE_VOTE',
        description: `Voted to ${dto.vote} closure`,
        metadata: { vote: dto.vote, distance },
      }),
    );

    if (dto.vote === VerificationVote.DENY && ticket.status === TicketStatus.CLOSING_REQUESTED) {
      ticket.status = TicketStatus.VERIFIED;
      await this.ticketRepository.save(ticket);
    }

    const confirmCount = await this.closureVoteRepository.count({
      where: { ticket_id: id, vote: VerificationVote.CONFIRM },
    });
    if (
      ticket.status === TicketStatus.CLOSING_REQUESTED &&
      dto.vote === VerificationVote.CONFIRM &&
      confirmCount >= 3
    ) {
      ticket.status = TicketStatus.CLOSED;
      ticket.closed_at = new Date();
      await this.ticketRepository.save(ticket);
    }

    return { success: true, distance, confirmCount };
  }

  private async nextTicketCode(): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `INC-${year}-`;
    const latest = await this.ticketRepository
      .createQueryBuilder('t')
      .where('t.ticket_code LIKE :prefix', { prefix: `${prefix}%` })
      .orderBy('t.ticket_code', 'DESC')
      .getOne();
    const next = latest?.ticket_code
      ? Number(latest.ticket_code.slice(prefix.length)) + 1
      : 1;
    return `${prefix}${String(next).padStart(5, '0')}`;
  }
}
