import * as L from 'leaflet';
import { environment } from '@env/environment';

export const UK_REGION_CODES = ['sct', 'wls', 'eng', 'nir'] as const;
export type UkRegionCode = (typeof UK_REGION_CODES)[number];

export const COUNTRY_COLOR_THRESHOLDS = { medium: 3, high: 5 } as const;

// We don't use fitBounds(): some global GeoJSON files contain geometries that make the bounds unusually large.
export const MAP_INITIAL_VIEW: { center: L.LatLngTuple; zoom: number } = { center: [28, 0], zoom: 2 };

export const MAP_OPTIONS: L.MapOptions = {
  preferCanvas: true,
  worldCopyJump: false,
  maxBounds: [
    [-85, -180],
    [85, 180],
  ],
  maxBoundsViscosity: 1.0,
  minZoom: 1,
  maxZoom: 18,
  zoomSnap: 0.5,
  zoomDelta: 0.5,
};

export const TILE_OPTIONS: L.TileLayerOptions = {
  attribution: '&copy; OpenStreetMap &copy; CARTO',
  subdomains: 'abcd',
  maxZoom: 19,
  keepBuffer: 3,
  updateWhenZooming: true,
  updateWhenIdle: true,
};

export const getTileUrl = (isDark: boolean): string =>
  `https://{s}.basemaps.cartocdn.com/${isDark ? 'dark_all' : 'light_all'}/{z}/{x}/{y}{r}.png?key=${environment.apiKeyCarto}`;

export const TOOLTIP_OPTIONS: L.TooltipOptions = {
  sticky: true,
  direction: 'top',
  opacity: 1,
  className: 'country-hover-tooltip',
};

export const AREA_POPUP_OPTIONS: L.PopupOptions = {
  closeButton: true,
  autoClose: true,
  closeOnClick: true,
  className: 'country-popup-container',
  maxWidth: 280,
};

export const GUEST_POPUP_OPTIONS: L.PopupOptions = {
  className: 'guest-map-popup-container',
};

// Custom HTML marker instead of Leaflet's default image icons. Created once and shared by every marker.
export const GUEST_MARKER_ICON = L.divIcon({
  className: 'guest-marker-wrapper',
  html: '<span class="guest-marker"></span>',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});
