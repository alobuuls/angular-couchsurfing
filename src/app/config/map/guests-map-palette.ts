import type { MapPalette } from '@type/guests-map.types';
import { MapColorKey, MapColors } from '@settings/interfaces/map-settings.interface';

export const DEFAULT_PALETTE: MapPalette = {
  border: '#ffffff',
  empty: '#e5e7eb',
  low: '#b3c9e8',
  medium: '#729bd1',
  high: '#3265a8',
  winner: '#f59e0b',
  selectedStroke: '#2457a7',
  selectedFill: '#e5bd63',
  hoverStroke: '#000000',
  hoverFill: '#590000',
};

//  Reads CSS variables once and applies custom map colors when provided.
export function readMapPalette(element: HTMLElement, customColors: Partial<MapColors> = {}): MapPalette {
  const css = getComputedStyle(element);
  const read = (variable: string, fallback: string): string => css.getPropertyValue(variable).trim() || fallback;
  const d = DEFAULT_PALETTE;

  // A custom color wins; otherwise the theme variable; otherwise the default.
  const level = (key: MapColorKey): string => customColors[key] ?? read(`--map-country-${key}`, d[key]);

  return {
    border: read('--map-country-border', d.border),
    empty: read('--map-country-empty', d.empty),
    low: level('low'),
    medium: level('medium'),
    high: level('high'),
    winner: level('winner'),
    selectedStroke: read('--color-primary', d.selectedStroke),
    selectedFill: read('--color-accent', d.selectedFill),
    hoverStroke: read('--color-text', d.hoverStroke),
    hoverFill: read('--color-hover-country', d.hoverFill),
  };
}

export const isDarkTheme = (): boolean => document.documentElement.classList.contains('dark-theme') || document.body.classList.contains('dark-theme');
