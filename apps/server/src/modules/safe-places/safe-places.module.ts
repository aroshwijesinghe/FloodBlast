import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SafePlacesService } from './safe-places.service';
import { SafePlacesController } from './safe-places.controller';
import { SafePlaceEntity } from '../../database/entities/safe-place.entity';

@Module({
  imports: [TypeOrmModule.forFeature([SafePlaceEntity])],
  controllers: [SafePlacesController],
  providers: [SafePlacesService],
  exports: [SafePlacesService],
})
export class SafePlacesModule {}
