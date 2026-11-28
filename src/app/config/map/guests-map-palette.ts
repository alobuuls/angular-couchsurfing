import type { MapPalette } from '@type/guests-map.types';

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

/**
 * Reads every CSS variable ONCE with a single getComputedStyle call.
 * The old code called getComputedStyle for every feature on every style refresh.
 */
export function readMapPalette(element: HTMLElement): MapPalette {
  const css = getComputedStyle(element);
  const read = (variable: string, fallback: string): string => css.getPropertyValue(variable).trim() || fallback;
  const d = DEFAULT_PALETTE;

  return {
    border: read('--map-country-border', d.border),
    empty: read('--map-country-empty', d.empty),
    low: read('--map-country-low', d.low),
    medium: read('--map-country-medium', d.medium),
    high: read('--map-country-high', d.high),
    winner: read('--map-country-winner', d.winner),
    selectedStroke: read('--color-primary', d.selectedStroke),
    selectedFill: read('--color-accent', d.selectedFill),
    hoverStroke: read('--color-text', d.hoverStroke),
    hoverFill: read('--color-hover-country', d.hoverFill),
  };
}

export const isDarkTheme = (): boolean => document.documentElement.classList.contains('dark-theme') || document.body.classList.contains('dark-theme');
