import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { DonationEntity } from '../../database/entities/donation.entity';
import { ReliefRequestEntity } from '../../database/entities/relief-request.entity';
import { CreateDonationDto } from './dto/create-donation.dto';
import { UpdateDonationDto } from './dto/update-donation.dto';
import { DonationStatus, ReliefRequestStatus } from '@floodblast/shared-types';

@Injectable()
export class DonationsService {
  constructor(
    @InjectRepository(DonationEntity)
    private readonly donationRepository: Repository<DonationEntity>,
    @InjectRepository(ReliefRequestEntity)
    private readonly reliefRepository: Repository<ReliefRequestEntity>,
    private readonly dataSource: DataSource,
  ) {}

  /** Atomic partial pledge — two donors cannot oversell remaining balance */
  async pledge(donorId: string, dto: CreateDonationDto) {
    return this.dataSource.transaction(async (manager) => {
      const reliefRepo = manager.getRepository(ReliefRequestEntity);
      const donationRepo = manager.getRepository(DonationEntity);

      const request = await reliefRepo
        .createQueryBuilder('r')
        .setLock('pessimistic_write')
        .where('r.id = :id', { id: dto.relief_request_id })
        .getOne();
      if (!request) throw new NotFoundException('Relief request not found');

      const existing = await donationRepo.find({
        where: { relief_request_id: request.id },
      });
      const pledged = existing.reduce((sum, p) => sum + p.quantity_pledged, 0);
      const remaining = request.quantity_needed - pledged;
      if (dto.quantity_pledged > remaining) {
        throw new ConflictException('Quantity exceeds remaining balance');
      }

      const donation = donationRepo.create({
        relief_request_id: request.id,
        donor_id: donorId,
        quantity_pledged: dto.quantity_pledged,
        status: DonationStatus.PLEDGED,
      });
      const saved = await donationRepo.save(donation);

      const newPledged = pledged + dto.quantity_pledged;
      request.quantity_fulfilled = newPledged;
      if (newPledged >= request.quantity_needed) request.status = ReliefRequestStatus.FULFILLED;
      else if (newPledged > 0) request.status = ReliefRequestStatus.PARTIALLY_FILLED;
      await reliefRepo.save(request);

      return {
        ...saved,
        remaining: request.quantity_needed - newPledged,
        request_status: request.status,
      };
    });
  }

  history(donorId: string) {
    return this.donationRepository.find({
      where: { donor_id: donorId },
      relations: ['relief_request'],
      order: { pledged_at: 'DESC' },
    });
  }

  async advance(id: string, dto: UpdateDonationDto) {
    const donation = await this.donationRepository.findOne({ where: { id } });
    if (!donation) throw new NotFoundException('Donation not found');

    const transitions: Record<DonationStatus, DonationStatus | null> = {
      [DonationStatus.PLEDGED]: DonationStatus.IN_TRANSIT,
      [DonationStatus.IN_TRANSIT]: DonationStatus.DELIVERED,
      [DonationStatus.DELIVERED]: null,
      [DonationStatus.CANCELLED]: null,
    };
    const next = transitions[donation.status];
    if (!next || dto.status !== next) {
      throw new BadRequestException(`Invalid transition from ${donation.status} to ${dto.status}`);
    }
    donation.status = dto.status;
    if (dto.status === DonationStatus.DELIVERED) donation.delivered_at = new Date();
    return this.donationRepository.save(donation);
  }
}
