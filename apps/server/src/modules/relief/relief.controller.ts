import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ReliefService } from './relief.service';
import { CreateReliefRequestDto } from './dto/create-relief-request.dto';
import { QueryReliefDto } from './dto/query-relief.dto';
import { UpdateReliefRequestDto } from './dto/update-relief-request.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { MealType } from '@floodblast/shared-types';

@Controller('relief')
export class ReliefController {
  constructor(private readonly reliefService: ReliefService) {}

  @Get()
  list(@Query() query: QueryReliefDto) {
    return this.reliefService.findAll(query);
  }

  @Get('meals/windows')
  mealWindows() {
    return [MealType.BREAKFAST, MealType.LUNCH, MealType.DINNER].map((m) =>
      this.reliefService.mealWindow(m),
    );
  }

  @Get(':id')
  one(@Param('id') id: string) {
    return this.reliefService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  create(@CurrentUser() user: any, @Body() dto: CreateReliefRequestDto) {
    return this.reliefService.create(user.id, dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  update(@Param('id') id: string, @Body() dto: UpdateReliefRequestDto) {
    return this.reliefService.update(id, dto);
  }
}
