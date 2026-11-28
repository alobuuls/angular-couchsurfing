import { Injectable, inject } from '@angular/core';
import type { Feature, Polygon } from 'geojson';
import { area, bbox, booleanPointInPolygon, feature as toFeature, featureCollection, point, union } from '@turf/turf';

import { COUNTRY_POLYGON_ALIASES, REGION_NAME_ALIASES } from '@config/world';
import type { IAdminRegionsGeoJson, IWorldGeoJson } from '@interfaces/map-interface';

import { UK_REGION_CODES } from '@config/map/guests-map.constants';
import type { AreaPolygon, LatLngTuple } from '@type/guests-map.types';
import { createSeededRandom, isUkRegion, normalizeText } from '@utils';
import { CountryResolverService } from '@pages/guests/services/country-resolver.service';

interface IndexedAdminFeature {
  feature: AreaPolygon;
  names: ReadonlySet<string>;
}

const MAX_POINT_ATTEMPTS = 5000;

/**
 * Owns everything geometric: country index, dissolved UK nations, hometown polygons and
 * deterministic marker coordinates. All the heavy turf work is indexed once and cached.
 */
@Injectable()
export class GuestsMapGeometryService {
  private readonly _resolver = inject(CountryResolverService);

  private readonly countryFeatures = new Map<string, AreaPolygon>();
  private readonly adminByCountry = new Map<string, IndexedAdminFeature[]>();
  private readonly ukNations = new Map<string, AreaPolygon>();
  private readonly hometownCache = new Map<string, AreaPolygon | null>();

  // WORLD
  setWorld(geoJson: IWorldGeoJson): void {
    this.countryFeatures.clear();

    for (const item of geoJson.features as unknown as AreaPolygon[]) {
      if (!['Polygon', 'MultiPolygon'].includes(item.geometry?.type)) continue;

      const { iso2 } = this._resolver.fromFeature(item);
      if (iso2 && !this.countryFeatures.has(iso2)) this.countryFeatures.set(iso2, item);
    }
  }

  // ADM1
  setAdminRegions(geoJson: IAdminRegionsGeoJson): void {
    this.adminByCountry.clear();
    this.ukNations.clear();
    this.hometownCache.clear();

    const ukParts: Record<string, AreaPolygon[]> = {};

    for (const item of geoJson.features as unknown as AreaPolygon[]) {
      const properties: Record<string, unknown> = item.properties ?? {};

      // UK nations: Scotland = Highland + Glasgow + Borders...
      const nation = normalizeText(String(properties['gu_a3'] ?? ''));
      if (isUkRegion(nation)) (ukParts[nation] ??= []).push(item);

      // Index by country so a hometown lookup doesn't scan the whole ADM1 file.
      const country = normalizeText(String(properties['iso_a2'] ?? ''));
      if (!country) continue;

      const names = new Set(
        [properties['name'], properties['name_es'], properties['name_alt'], properties['region'], properties['region_sub']]
          .filter((value): value is string => typeof value === 'string')
          .map(normalizeText)
          .filter(Boolean)
      );

      const list = this.adminByCountry.get(country) ?? [];
      list.push({ feature: item, names });
      this.adminByCountry.set(country, list);
    }

    for (const code of UK_REGION_CODES) {
      const merged = this.dissolve(ukParts[code] ?? []);
      if (merged) this.ukNations.set(code, { ...merged, properties: { regionCode: code } });
    }
  }

  /** One merged geometry per UK nation (SCT, WLS, ENG, NIR), with `properties.regionCode`. */
  getUkNationFeatures(): AreaPolygon[] {
    return [...this.ukNations.values()];
  }

  /**
   * Stable position for a guest: inside the hometown polygon, or inside the country when the
   * hometown can't be matched.
   */
  getGuestCoordinates(countryCode: string, stateName: string, guestId: string): LatLngTuple | null {
    const polygon = this.getHometownPolygon(countryCode, stateName) ?? this.getCountryPolygon(countryCode);

    if (!polygon) {
      console.warn('[Guest marker] Polygon not found:', { countryCode, stateName });
      return null;
    }

    return randomPointInside(polygon, guestId);
  }

  private getCountryPolygon(countryCode: string): AreaPolygon | null {
    const code = countryCode.toLowerCase().trim();
    const iso2 = code.startsWith('gb-') ? 'gb' : code;

    return this.countryFeatures.get(COUNTRY_POLYGON_ALIASES[iso2] ?? iso2) ?? null;
  }

  private getHometownPolygon(countryCode: string, stateName: string): AreaPolygon | null {
    const country = normalizeText(countryCode);
    const state = normalizeText(stateName);
    if (!country) return null;

    const cacheKey = `${country}|${state}`;
    const cached = this.hometownCache.get(cacheKey);
    if (cached !== undefined) return cached;

    const polygon = this.findHometownPolygon(country, state);
    this.hometownCache.set(cacheKey, polygon);
    return polygon;
  }

  private findHometownPolygon(country: string, state: string): AreaPolygon | null {
    // UK nation codes, e.g. gb-sct
    if (country.startsWith('gb-')) {
      return this.ukNations.get(country.slice(3)) ?? null;
    }

    if (!state) return null;

    const searchNames = [state, ...(REGION_NAME_ALIASES[state] ?? []).map(normalizeText)];
    const matches = (this.adminByCountry.get(country) ?? []).filter(item => searchNames.some(name => item.names.has(name)));

    return this.dissolve(matches.map(item => item.feature));
  }

  private dissolve(features: AreaPolygon[]): AreaPolygon | null {
    if (!features.length) return null;
    if (features.length === 1) return features[0];

    try {
      return union(featureCollection(features)) as AreaPolygon | null;
    } catch (error) {
      console.error('Error merging polygons:', error);
      return null;
    }
  }
}

/** Deterministic random point inside a (Multi)Polygon, weighted by each part's area. */
function randomPointInside(shape: AreaPolygon, seed: string): LatLngTuple | null {
  const random = createSeededRandom(seed);

  const parts: Feature<Polygon>[] =
    shape.geometry.type === 'Polygon' ? [shape as Feature<Polygon>] : shape.geometry.coordinates.map(coordinates => toFeature<Polygon>({ type: 'Polygon', coordinates }));

  const areas = parts.map(part => area(part));
  const totalArea = areas.reduce((total, value) => total + value, 0);
  if (!totalArea) return null;

  let remaining = random() * totalArea;
  const index = areas.findIndex(value => (remaining -= value) <= 0);
  const selected = parts[index === -1 ? 0 : index];

  const [minLng, minLat, maxLng, maxLat] = bbox(selected);

  for (let attempt = 0; attempt < MAX_POINT_ATTEMPTS; attempt++) {
    const lng = minLng + random() * (maxLng - minLng);
    const lat = minLat + random() * (maxLat - minLat);

    if (booleanPointInPolygon(point([lng, lat]), selected)) return [lat, lng];
  }

  return null;
}
