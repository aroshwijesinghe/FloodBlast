import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { SafePlacesService } from './safe-places.service';
import { CreateSafePlaceDto } from './dto/create-safe-place.dto';
import { UpdateOccupancyDto } from './dto/update-occupancy.dto';
import { AuditFacilityDto } from './dto/audit-facility.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('safe-places')
export class SafePlacesController {
  constructor(private readonly safePlacesService: SafePlacesService) {}

  @Get()
  list() {
    return this.safePlacesService.list();
  }

  @Get(':id')
  one(@Param('id') id: string) {
    return this.safePlacesService.findOne(id);
  }

  @Get(':id/needs')
  needs(@Param('id') id: string) {
    return this.safePlacesService.dailyNeeds(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  create(@CurrentUser() user: any, @Body() dto: CreateSafePlaceDto) {
    return this.safePlacesService.create(user.id, dto);
  }

  @Patch(':id/occupancy')
  @UseGuards(JwtAuthGuard)
  occupancy(@Param('id') id: string, @Body() dto: UpdateOccupancyDto) {
    return this.safePlacesService.updateOccupancy(id, dto);
  }

  @Patch(':id/audit')
  @UseGuards(JwtAuthGuard)
  audit(@Param('id') id: string, @Body() dto: AuditFacilityDto) {
    return this.safePlacesService.audit(id, dto);
  }
}
