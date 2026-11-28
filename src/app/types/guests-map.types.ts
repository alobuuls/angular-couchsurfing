import type { Feature, MultiPolygon, Polygon } from 'geojson';

import type { ICountry, Continents } from '@type/word.types';

export type AreaPolygon = Feature<Polygon | MultiPolygon>;

/** Anything that carries GeoJSON-like properties (world features, ADM1 features...). */
export type FeatureLike = { properties?: Record<string, any> | null };

/** Which of the guest's locations the map is showing. */
export type LocationMode = 'hometown' | 'livingIn';

export interface GuestLocation {
  code?: string | null;
  state?: string | null;
  city?: string | null;
}

export type LatLngTuple = [lat: number, lng: number];

export interface CountryMatch {
  iso2: string;
  country?: ICountry;
}

/**
 * Area keys:
 *  - countries        -> 'es', 'fr'...
 *  - UK nations       -> 'gb-sct', 'gb-wls', 'gb-eng', 'gb-nir'
 */
export interface GuestMapStats {
  counts: Record<string, number>;
  guestIdsByArea: Record<string, string[]>;
  /** Country (never a UK nation) with most guests. Ties -> who reached its total first. */
  topCountry: string;
}

/** What a country / UK-nation popup needs to render. `code` is 'es' for countries and 'sct' for UK nations. */
export interface MapArea {
  kind: 'country' | 'region';
  code: string;
  count: number;
  guestIds: readonly string[];
}

export type ProgressKey = Continents | 'global';

export interface ContinentProgress {
  visited: number;
  total: number;
  percentage: number;
}

export interface MapPalette {
  border: string;
  empty: string;
  low: string;
  medium: string;
  high: string;
  winner: string;
  selectedStroke: string;
  selectedFill: string;
  hoverStroke: string;
  hoverFill: string;
}
