import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';

export interface AdminLocation {
  gn_division: string | null;
  ds_division: string | null;
  district: string | null;
  province: string | null;
}

const EMPTY_ADMIN_LOCATION: AdminLocation = {
  gn_division: null,
  ds_division: null,
  district: null,
  province: null,
};

@Injectable()
export class GisService {
  private readonly logger = new Logger(GisService.name);

  constructor(private dataSource: DataSource) {}

  /**
   * FR-GEO-03: resolve GPS → GN → DS → district → province via PostGIS ST_Contains.
   * Falls back to null tiers when boundaries are missing or the DB function fails.
   */
  async reverseGeocode(lat: number, lon: number): Promise<AdminLocation> {
    const fromFn = await this.tryResolveAdminFunction(lon, lat);
    if (fromFn) return fromFn;

    const fromDirect = await this.tryDirectBoundaryQuery(lon, lat);
    if (fromDirect) return fromDirect;

    return { ...EMPTY_ADMIN_LOCATION };
  }

  async resolveLocation(lng: number, lat: number): Promise<AdminLocation> {
    return this.reverseGeocode(lat, lng);
  }

  private async tryResolveAdminFunction(lng: number, lat: number): Promise<AdminLocation | null> {
    try {
      const result = await this.dataSource.query(
        `SELECT * FROM resolve_admin_location(ST_SetSRID(ST_MakePoint($1, $2), 4326))`,
        [lng, lat],
      );
      if (!result?.[0]) return null;
      return this.normalizeAdminRow(result[0]);
    } catch (err) {
      this.logger.warn(`resolve_admin_location failed: ${(err as Error).message}`);
      return null;
    }
  }

  private async tryDirectBoundaryQuery(lng: number, lat: number): Promise<AdminLocation | null> {
    try {
      const result = await this.dataSource.query(
        `SELECT
          gn.name_en AS gn_division,
          ds.name_en AS ds_division,
          dist.name_en AS district,
          prov.name_en AS province
        FROM admin_boundaries gn
        LEFT JOIN admin_boundaries ds ON ds.code = gn.parent_code AND ds.level = 'DS_DIVISION'
        LEFT JOIN admin_boundaries dist ON dist.code = ds.parent_code AND dist.level = 'DISTRICT'
        LEFT JOIN admin_boundaries prov ON prov.code = dist.parent_code AND prov.level = 'PROVINCE'
        WHERE gn.level = 'GN_DIVISION'
          AND gn.boundary IS NOT NULL
          AND ST_Contains(gn.boundary, ST_SetSRID(ST_MakePoint($1, $2), 4326))
        LIMIT 1`,
        [lng, lat],
      );
      if (!result?.[0]) return null;
      return this.normalizeAdminRow(result[0]);
    } catch (err) {
      this.logger.warn(`admin_boundaries ST_Contains failed: ${(err as Error).message}`);
      return null;
    }
  }

  private normalizeAdminRow(row: Record<string, unknown>): AdminLocation {
    return {
      gn_division: (row.gn_division as string) ?? null,
      ds_division: (row.ds_division as string) ?? null,
      district: (row.district as string) ?? null,
      province: (row.province as string) ?? null,
    };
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