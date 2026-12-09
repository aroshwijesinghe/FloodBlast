import { BadRequestException } from '@nestjs/common';
import { TicketsService } from './tickets.service';
import { TicketStatus, IncidentCategory } from '@floodblast/shared-types';

describe('TicketsService', () => {
  const build = () => {
    const ticketRepo = {
      findOne: jest.fn(),
      save: jest.fn(async (t) => t),
      update: jest.fn(),
      query: jest.fn(),
      createQueryBuilder: jest.fn(),
    };
    const incidentRepo = {
      findOne: jest.fn(),
      save: jest.fn(),
      query: jest.fn(),
      createQueryBuilder: jest.fn(() => ({
        update: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        execute: jest.fn(),
      })),
    };
    const activityLogRepo = {
      save: jest.fn(),
      create: jest.fn((r) => r),
    };
    const userRepo = { findOne: jest.fn() };
    const closureVoteRepo = { count: jest.fn(), findOne: jest.fn(), save: jest.fn(), create: jest.fn() };

    const service = new TicketsService(
      ticketRepo as any,
      incidentRepo as any,
      activityLogRepo as any,
      userRepo as any,
      closureVoteRepo as any,
    );
    return { service, ticketRepo, incidentRepo, activityLogRepo };
  };

  it('rejects self-merge', async () => {
    const id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
    const { service } = build();
    await expect(service.manualMerge(id, id, 'officer')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('moves incidents and logs merge', async () => {
    const source = {
      id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      ticket_code: 'INC-2026-00001',
      category: IncidentCategory.FLOOD,
      status: TicketStatus.OPEN,
    };
    const target = {
      id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
      ticket_code: 'INC-2026-00002',
      category: IncidentCategory.FLOOD,
      status: TicketStatus.OPEN,
    };
    const { service, ticketRepo, incidentRepo, activityLogRepo } = build();
    ticketRepo.findOne.mockImplementation(async ({ where }: { where: { id: string } }) => {
      if (where.id === source.id) return { ...source };
      if (where.id === target.id) return { ...target };
      return null;
    });
    incidentRepo.query.mockResolvedValue([{ total: 0 }]);

    await service.manualMerge(source.id, target.id, 'officer');

    expect(incidentRepo.createQueryBuilder).toHaveBeenCalled();
    expect(activityLogRepo.save).toHaveBeenCalled();
    expect(ticketRepo.save).toHaveBeenCalled();
  });
});