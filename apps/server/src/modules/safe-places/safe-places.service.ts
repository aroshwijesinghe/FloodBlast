import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SafePlaceEntity } from '../../database/entities/safe-place.entity';
import { CreateSafePlaceDto } from './dto/create-safe-place.dto';
import { UpdateOccupancyDto } from './dto/update-occupancy.dto';
import { AuditFacilityDto } from './dto/audit-facility.dto';
import { SafePlaceStatus, SafePlaceVerification } from '@floodblast/shared-types';

@Injectable()
export class SafePlacesService {
  constructor(
    @InjectRepository(SafePlaceEntity)
    private readonly safePlaceRepository: Repository<SafePlaceEntity>,
  ) {}

  create(addedBy: string, dto: CreateSafePlaceDto) {
    const entity = this.safePlaceRepository.create({
      name: dto.name,
      address: dto.address,
      capacity: dto.capacity,
      current_occupancy: 0,
      facilities_description: dto.facilities_description,
      ticket_id: dto.ticket_id,
      added_by: addedBy,
      location: { type: 'Point', coordinates: [dto.longitude, dto.latitude] },
      status: SafePlaceStatus.ACTIVE,
      verification_status: SafePlaceVerification.UNVERIFIED,
    });
    return this.safePlaceRepository.save(entity);
  }

  async list() {
    const rows = await this.safePlaceRepository.find({ order: { name: 'ASC' } });
    return rows.map((r) => this.withAvailability(r));
  }

  async findOne(id: string) {
    const row = await this.safePlaceRepository.findOne({ where: { id } });
    if (!row) throw new NotFoundException('Safe place not found');
    return this.withAvailability(row);
  }

  async updateOccupancy(id: string, dto: UpdateOccupancyDto) {
    const row = await this.safePlaceRepository.findOne({ where: { id } });
    if (!row) throw new NotFoundException('Safe place not found');
    if (dto.current_occupancy > row.capacity) {
      throw new BadRequestException('Occupancy cannot exceed capacity');
    }
    row.current_occupancy = dto.current_occupancy;
    row.status =
      dto.current_occupancy >= row.capacity ? SafePlaceStatus.FULL : SafePlaceStatus.ACTIVE;
    if (dto.demographics_json) {
      row.facilities_description = [
        row.facilities_description || '',
        `demographics:${dto.demographics_json}`,
      ]
        .filter(Boolean)
        .join('\n');
    }
    await this.safePlaceRepository.save(row);
    return this.withAvailability(row);
  }

  async audit(id: string, dto: AuditFacilityDto) {
    const row = await this.safePlaceRepository.findOne({ where: { id } });
    if (!row) throw new NotFoundException('Safe place not found');
    const facilities = {
      drinking_water: dto.drinking_water ?? false,
      backup_power: dto.backup_power ?? false,
      toilets: dto.toilets ?? false,
      kitchen: dto.kitchen ?? false,
      medical_post: dto.medical_post ?? false,
      wheelchair_accessible: dto.wheelchair_accessible ?? false,
      notes: dto.notes ?? '',
    };
    row.facilities_description = JSON.stringify(facilities);
    row.verification_status = SafePlaceVerification.VERIFIED;
    await this.safePlaceRepository.save(row);
    return this.withAvailability(row);
  }

  /** FR-SAF-04: occupancy → rough daily meal plan */
  async dailyNeeds(id: string) {
    const place = await this.findOne(id);
    const heads = place.current_occupancy;
    return {
      safe_place_id: id,
      occupancy: heads,
      breakfast: heads,
      lunch: heads,
      dinner: heads,
      water_litres: heads * 3,
    };
  }

  private withAvailability(row: SafePlaceEntity) {
    return {
      ...row,
      available: Math.max(0, row.capacity - row.current_occupancy),
    };
  }
}
