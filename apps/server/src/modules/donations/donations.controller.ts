import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { DonationsService } from './donations.service';
import { CreateDonationDto } from './dto/create-donation.dto';
import { UpdateDonationDto } from './dto/update-donation.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('donations')
@UseGuards(JwtAuthGuard)
export class DonationsController {
  constructor(private readonly donationsService: DonationsService) {}

  @Post()
  pledge(@CurrentUser() user: any, @Body() dto: CreateDonationDto) {
    return this.donationsService.pledge(user.id, dto);
  }

  @Get('mine')
  history(@CurrentUser() user: any) {
    return this.donationsService.history(user.id);
  }

  @Patch(':id/status')
  advance(@Param('id') id: string, @Body() dto: UpdateDonationDto) {
    return this.donationsService.advance(id, dto);
  }
}
