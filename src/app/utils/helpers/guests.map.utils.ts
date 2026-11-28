import { WORLD, getCountryLocation } from '@config/world';
import type { IGuestTableMember, IGuestTableRow } from '@interfaces/data-structure-api';

import { UK_REGION_CODES, UkRegionCode } from '@config/map/guests-map.constants';
import type { ContinentProgress, GuestLocation, GuestMapStats, LocationMode } from '@type/guests-map.types';

// ─────────────────────────────── text / codes ───────────────────────────────

export const normalizeText = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export const isUkRegion = (code: string): code is UkRegionCode => (UK_REGION_CODES as readonly string[]).includes(code);

/** 'gb-sct' -> true */
export const isUkRegionKey = (key: string): boolean => key.startsWith('gb-') && isUkRegion(key.slice(3));

/** 'gb-sct' -> 'gb', 'es' -> 'es' */
export const toCountryCode = (areaKey: string): string => (isUkRegionKey(areaKey) ? 'gb' : areaKey);

/**
 * Turns a hometown code into an area key ('es', 'gb-sct'...) or '' when it is not a known area.
 * Accepts 'sct' and 'gb-sct' for UK nations.
 */
export function resolveAreaKey(rawCode: string | null | undefined, isKnownCountry: (iso2: string) => boolean): string {
  const code = rawCode?.toLowerCase().trim();
  if (!code) return '';

  const ukCode = code.startsWith('gb-') ? code.slice(3) : code;
  if (isUkRegion(ukCode)) return `gb-${ukCode}`;

  return code.length === 2 && isKnownCountry(code) ? code : '';
}

// ─────────────────────────────── random ───────────────────────────────

/** Reproducible random sequence from a string seed: the same guest id always gets the same position. */
export function createSeededRandom(seed: string): () => number {
  let value = 0;

  for (let i = 0; i < seed.length; i++) {
    value = (value * 31 + seed.charCodeAt(i)) | 0;
  }

  return () => {
    value = (value * 1664525 + 1013904223) | 0;
    return (value >>> 0) / 4294967296;
  };
}

// ─────────────────────────────── guest location ───────────────────────────────

/**
 * Single place that knows where each location lives in the guest model.
 * NOTE: adjust `livingIn` here if the property has a different name in IGuestTableMember.
 */
export const getGuestLocation = (person: IGuestTableMember, mode: LocationMode): GuestLocation | undefined => (mode === 'livingIn' ? person.livingIn : person.hometown);

// ─────────────────────────────── guest stats ───────────────────────────────

export const EMPTY_STATS: GuestMapStats = { counts: {}, guestIdsByArea: {}, topCountry: '' };

export function buildGuestMapStats(rows: readonly IGuestTableRow[], mode: LocationMode, isKnownCountry: (iso2: string) => boolean): GuestMapStats {
  const counts: Record<string, number> = {};
  const guestIdsByArea: Record<string, string[]> = {};
  const arrivals: Record<string, number[]> = {};

  for (const row of rows) {
    if (!row.people) continue;

    const timestamp = Date.parse(row.visitedDate);

    for (const person of row.people) {
      const key = resolveAreaKey(getGuestLocation(person, mode)?.code, isKnownCountry);
      if (!key) continue;

      counts[key] = (counts[key] ?? 0) + 1;

      if (person.guestId) (guestIdsByArea[key] ??= []).push(person.guestId);
      if (Number.isFinite(timestamp)) (arrivals[key] ??= []).push(timestamp);
    }
  }

  // Tie-break: the country that reached its current total first. If some visit dates are invalid it can't be known -> Infinity.
  const reachedTotalAt = (key: string): number => {
    const dates = arrivals[key];
    return dates && dates.length === counts[key] ? dates.reduce((max, d) => Math.max(max, d), -Infinity) : Infinity;
  };

  const [topCountry = ''] = Object.keys(counts)
    .filter(key => !isUkRegionKey(key))
    .sort((a, b) => counts[b] - counts[a] || reachedTotalAt(a) - reachedTotalAt(b) || a.localeCompare(b));

  return { counts, guestIdsByArea, topCountry };
}

// ─────────────────────────────── progress bars ───────────────────────────────

let totalsCache: Record<string, number> | undefined;

/** WORLD is static, so totals per continent are computed once. */
function getTotals(): Record<string, number> {
  if (totalsCache) return totalsCache;

  const totals: Record<string, number> = { global: 0 };

  for (const code of Object.keys(WORLD)) {
    totals['global'] += 1;
    const continent = getCountryLocation(code)?.continent;
    if (continent) totals[continent] = (totals[continent] ?? 0) + 1;
  }

  return (totalsCache = totals);
}

export function buildProgress(counts: Record<string, number>): Record<string, ContinentProgress> {
  // England, Scotland, Wales and Northern Ireland count as one country (GB).
  const visited = new Set(Object.keys(counts).map(toCountryCode));

  const visitedBy: Record<string, number> = { global: visited.size };
  for (const code of visited) {
    const continent = getCountryLocation(code)?.continent;
    if (continent) visitedBy[continent] = (visitedBy[continent] ?? 0) + 1;
  }

  const progress: Record<string, ContinentProgress> = {};
  for (const [key, total] of Object.entries(getTotals())) {
    const done = visitedBy[key] ?? 0;
    progress[key] = { visited: done, total, percentage: total ? Number(((done / total) * 100).toFixed(1)) : 0 };
  }

  return progress;
}

// ─────────────────────────────── dom ───────────────────────────────

export function createElement<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}
