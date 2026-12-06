import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';

export interface AdminLocation {
  gn_division: string | null;
  ds_division: string | null;
  district: string | null;
  province: string | null;
}

@Injectable()
export class GisService {
  private readonly logger = new Logger(GisService.name);

  constructor(private dataSource: DataSource) {}

  /**
   * FR-GEO-03: resolve GPS → GN → DS → district → province via PostGIS ST_Contains.
   * Falls back to null tiers when boundaries are missing or the DB function fails.
   */
  async resolveLocation(lng: number, lat: number): Promise<AdminLocation> {
    const empty: AdminLocation = {
      gn_division: null,
      ds_division: null,
      district: null,
      province: null,
    };
    try {
      const result = await this.dataSource.query(
        `SELECT * FROM resolve_admin_location(ST_SetSRID(ST_MakePoint($1, $2), 4326))`,
        [lng, lat],
      );
      if (!result?.[0]) return empty;
      return {
        gn_division: result[0].gn_division ?? null,
        ds_division: result[0].ds_division ?? null,
        district: result[0].district ?? null,
        province: result[0].province ?? null,
      };
    } catch (err) {
      this.logger.warn(`resolveLocation failed: ${(err as Error).message}`);
      return empty;
    }
  }

  async isWithinRange(
    lng1: number,
    lat1: number,
    lng2: number,
    lat2: number,
    meters: number,
  ): Promise<boolean> {
    const result = await this.dataSource.query(
      `SELECT ST_DWithin(
        ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
        ST_SetSRID(ST_MakePoint($3, $4), 4326)::geography,
        $5
      ) as is_within`,
      [lng1, lat1, lng2, lat2, meters],
    );
    return Boolean(result[0]?.is_within);
  }

  async distanceMeters(
    lng1: number,
    lat1: number,
    lng2: number,
    lat2: number,
  ): Promise<number> {
    const result = await this.dataSource.query(
      `SELECT ST_Distance(
        ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
        ST_SetSRID(ST_MakePoint($3, $4), 4326)::geography
      ) as distance`,
      [lng1, lat1, lng2, lat2],
    );
    return Number(result[0]?.distance ?? Number.POSITIVE_INFINITY);
  }
}
