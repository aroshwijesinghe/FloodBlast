import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserEntity } from '../../database/entities/user.entity';
import { ActivityLogEntity } from '../../database/entities/activity-log.entity';
import { UserType } from '@floodblast/shared-types';
import { EventsGateway } from '../../gateways/events.gateway';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(ActivityLogEntity)
    private readonly activityLogRepository: Repository<ActivityLogEntity>,
    private readonly eventsGateway: EventsGateway,
  ) {}

  listPendingOfficers() {
    return this.userRepository.find({
      where: { user_type: UserType.TRUSTED, is_trusted_approved: false },
      order: { created_at: 'ASC' },
    });
  }

  async approveOfficer(userId: string, actorId: string) {
    const officer = await this.userRepository.findOne({ where: { id: userId } });
    if (!officer) throw new NotFoundException('Officer not found');
    officer.is_trusted_approved = true;
    await this.userRepository.save(officer);
    await this.activityLogRepository.save(
      this.activityLogRepository.create({
        user_id: actorId,
        action: 'OFFICER_APPROVED',
        description: `Approved officer ${userId}`,
        metadata: { officerId: userId },
      }),
    );
    return officer;
  }

  async rejectOfficer(userId: string, actorId: string) {
    const officer = await this.userRepository.findOne({ where: { id: userId } });
    if (!officer) throw new NotFoundException('Officer not found');
    officer.is_active = false;
    officer.is_trusted_approved = false;
    await this.userRepository.save(officer);
    await this.activityLogRepository.save(
      this.activityLogRepository.create({
        user_id: actorId,
        action: 'OFFICER_REJECTED',
        description: `Rejected officer ${userId}`,
        metadata: { officerId: userId },
      }),
    );
    return officer;
  }

  listAuditLogs(limit = 100) {
    return this.activityLogRepository.find({
      order: { created_at: 'DESC' },
      take: Math.min(limit, 500),
    });
  }

  async broadcast(actorId: string, message: string, district?: string) {
    const targetDistrict = district ?? 'NATIONAL';
    const entry = await this.activityLogRepository.save(
      this.activityLogRepository.create({
        user_id: actorId,
        action: 'EOC_BROADCAST',
        description: message,
        metadata: { district: targetDistrict },
      }),
    );
    this.eventsGateway.broadcastAlert(targetDistrict, {
      message,
      broadcastId: entry.id,
      createdAt: entry.created_at,
    });
    return entry;
  }

  listBroadcastLogs(limit = 50) {
    return this.activityLogRepository.find({
      where: { action: 'EOC_BROADCAST' },
      order: { created_at: 'DESC' },
      take: Math.min(limit, 200),
    });
  }
}
