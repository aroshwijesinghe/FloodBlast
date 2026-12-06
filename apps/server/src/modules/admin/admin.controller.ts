import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserType } from '@floodblast/shared-types';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserType.ADMIN)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('officers/pending')
  pendingOfficers() {
    return this.adminService.listPendingOfficers();
  }

  @Patch('officers/:id/approve')
  approve(@Param('id') id: string, @CurrentUser() user: any) {
    return this.adminService.approveOfficer(id, user.id);
  }

  @Patch('officers/:id/reject')
  reject(@Param('id') id: string, @CurrentUser() user: any) {
    return this.adminService.rejectOfficer(id, user.id);
  }

  @Get('audit-logs')
  auditLogs(@Query('limit') limit?: string) {
    return this.adminService.listAuditLogs(limit ? parseInt(limit, 10) : 100);
  }

  @Post('broadcast')
  broadcast(
    @CurrentUser() user: any,
    @Body() body: { message: string; district?: string },
  ) {
    return this.adminService.broadcast(user.id, body.message, body.district);
  }

  @Get('broadcast-logs')
  broadcastLogs(@Query('limit') limit?: string) {
    return this.adminService.listBroadcastLogs(limit ? parseInt(limit, 10) : 50);
  }
}
