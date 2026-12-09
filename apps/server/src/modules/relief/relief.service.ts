import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ReliefRequestEntity } from '../../database/entities/relief-request.entity';
import { DonationEntity } from '../../database/entities/donation.entity';
import { CreateReliefRequestDto } from './dto/create-relief-request.dto';
import { QueryReliefDto } from './dto/query-relief.dto';
import { UpdateReliefRequestDto } from './dto/update-relief-request.dto';
import { MealType, MEAL_SCHEDULE, ReliefRequestStatus } from '@floodblast/shared-types';

const MEAL_ORDER: MealType[] = [MealType.BREAKFAST, MealType.LUNCH, MealType.DINNER];

@Injectable()
export class ReliefService {
  constructor(
    @InjectRepository(ReliefRequestEntity)
    private readonly reliefRepository: Repository<ReliefRequestEntity>,
    @InjectRepository(DonationEntity)
    private readonly donationRepository: Repository<DonationEntity>,
  ) {}

  async create(requesterId: string, dto: CreateReliefRequestDto) {
    const entity = this.reliefRepository.create({
      ...dto,
      requester_id: requesterId,
      quantity_fulfilled: 0,
      status: ReliefRequestStatus.OPEN,
    });
    return this.reliefRepository.save(entity);
  }

  async findAll(query: QueryReliefDto) {
    const qb = this.reliefRepository.createQueryBuilder('r');
    if (query.ticket_id) qb.andWhere('r.ticket_id = :ticket_id', { ticket_id: query.ticket_id });
    if (query.request_type) qb.andWhere('r.request_type = :request_type', { request_type: query.request_type });
    if (query.meal_type) qb.andWhere('r.meal_type = :meal_type', { meal_type: query.meal_type });
    if (query.status) qb.andWhere('r.status = :status', { status: query.status });
    const rows = await qb.getMany();
    const enriched = await Promise.all(rows.map((r) => this.withProgress(r)));
    return enriched.sort((a, b) => {
      const ao = a.meal_type ? MEAL_ORDER.indexOf(a.meal_type) : 99;
      const bo = b.meal_type ? MEAL_ORDER.indexOf(b.meal_type) : 99;
      return ao - bo || a.created_at.getTime() - b.created_at.getTime();
    });
  }

  async findOne(id: string) {
    const row = await this.reliefRepository.findOne({ where: { id } });
    if (!row) throw new NotFoundException('Relief request not found');
    return this.withProgress(row);
  }

  async update(id: string, dto: UpdateReliefRequestDto) {
    const row = await this.reliefRepository.findOne({ where: { id } });
    if (!row) throw new NotFoundException('Relief request not found');
    Object.assign(row, dto);
    await this.reliefRepository.save(row);
    return this.withProgress(row);
  }

  mealWindow(meal: MealType) {
    const schedule = MEAL_SCHEDULE[String(meal)];
    if (!schedule) return null;
    return {
      meal,
      startHour: schedule.startHour,
      endHour: schedule.endHour,
      label: `${String(schedule.startHour).padStart(2, '0')}:00–${String(schedule.endHour).padStart(2, '0')}:00`,
    };
  }

  private async withProgress(row: ReliefRequestEntity) {
    const pledges = await this.donationRepository.find({ where: { relief_request_id: row.id } });
    const pledged = pledges.reduce((sum, p) => sum + p.quantity_pledged, 0);
    const remaining = Math.max(0, row.quantity_needed - pledged);
    return {
      ...row,
      pledged,
      remaining,
      meal_window: row.meal_type ? this.mealWindow(row.meal_type) : null,
      allocations: pledges.map((p) => ({
        id: p.id,
        quantity: p.quantity_pledged,
        status: p.status,
        donor_id: p.donor_id,
      })),
    };
  }
}
