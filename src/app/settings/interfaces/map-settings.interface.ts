export type MapColorKey = 'low' | 'medium' | 'high' | 'winner';

export type MapColors = Record<MapColorKey, string | null>;

export interface MapColorThresholds {
  low: number;
  medium: number;
  high: number;
}

export interface MapSettings {
  thresholds: MapColorThresholds;
  colors: MapColors;
  markerColor: string | null;
}
