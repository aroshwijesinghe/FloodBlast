import { Controller, Get, Query } from '@nestjs/common';
import { GisService } from './gis.service';

@Controller('gis')
export class GisController {
  constructor(private readonly gisService: GisService) {}

  /** FR-GEO-03 reverse-geocode */
  @Get('resolve')
  resolve(@Query('lat') lat: string, @Query('lng') lng: string) {
    return this.gisService.reverseGeocode(parseFloat(lat), parseFloat(lng));
  }

  @Get('reverse')
  reverse(@Query('lat') lat: string, @Query('lon') lon: string) {
    return this.gisService.reverseGeocode(parseFloat(lat), parseFloat(lon));
  }
}
