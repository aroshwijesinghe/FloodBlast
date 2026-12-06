import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { In, LessThan, Repository } from 'typeorm';
import { TicketEntity } from '../../database/entities/ticket.entity';
import { TicketStatus } from '@floodblast/shared-types';

@Injectable()
export class TicketExpiryCron {
  private readonly logger = new Logger(TicketExpiryCron.name);

  constructor(
    @InjectRepository(TicketEntity)
    private readonly ticketRepository: Repository<TicketEntity>,
  ) {}

  /** FR-CLS-03: archive tickets past auto_expire_at */
  @Cron(CronExpression.EVERY_HOUR)
  async archiveExpired() {
    const due = await this.ticketRepository.find({
      where: {
        auto_expire_at: LessThan(new Date()),
        status: In([TicketStatus.OPEN, TicketStatus.VERIFIED, TicketStatus.CLOSING_REQUESTED]),
      },
    });
    for (const ticket of due) {
      ticket.status = TicketStatus.AUTO_EXPIRED;
      ticket.closed_at = new Date();
      await this.ticketRepository.save(ticket);
    }
    if (due.length) this.logger.log(`Auto-archived ${due.length} tickets`);
  }
}
