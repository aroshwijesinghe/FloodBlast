import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards } from '@nestjs/common';
import { TicketsService } from './tickets.service';
import { QueryTicketsDto } from './dto/query-tickets.dto';
import { ClosureVoteDto } from './dto/closure-vote.dto';
import { MergeTicketsDto } from './dto/merge-tickets.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserType } from '@floodblast/shared-types';

@Controller('tickets')
@UseGuards(JwtAuthGuard)
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Get()
  findAll(@Query() query: QueryTicketsDto) {
    return this.ticketsService.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.ticketsService.findOne(id);
  }

  @Post('merge')
  @UseGuards(RolesGuard)
  @Roles(UserType.TRUSTED, UserType.ADMIN)
  merge(@CurrentUser() user: any, @Body() dto: MergeTicketsDto) {
    return this.ticketsService.manualMerge(dto.source_ticket_id, dto.target_ticket_id, user.id);
  }

  @Post('link-incident/:incidentId')
  linkIncident(@Param('incidentId') incidentId: string) {
    return this.ticketsService.linkOrCreateTicket(incidentId);
  }

  @Patch(':id/request-closure')
  requestClosure(@Param('id') id: string, @CurrentUser() user: any) {
    return this.ticketsService.requestClosure(id, user.id);
  }

  @Post(':id/closure-vote')
  castVote(@Param('id') id: string, @CurrentUser() user: any, @Body() dto: ClosureVoteDto) {
    return this.ticketsService.castClosureVote(id, user.id, dto);
  }
}
