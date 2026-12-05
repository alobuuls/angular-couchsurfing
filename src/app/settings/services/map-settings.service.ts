import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { DraftState } from '@settings/utils/draft-state';

// Interfaces
import { MapColorKey, MapColorThresholds, MapSettings } from '@settings/interfaces/map-settings.interface';

const STORAGE_KEY = 'pref-map-settings';
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
export const MAX_GUESTS_THRESHOLD = 999;

const DEFAULT_SETTINGS: MapSettings = {
  thresholds: { low: 2, medium: 4, high: 6 },
  colors: { low: null, medium: null, high: null, winner: null },
  markerColor: null,
};

@Injectable({ providedIn: 'root' })
export class MapSettingsService {
  private readonly _draft = new DraftState<MapSettings>(this.read(), settings => this.persist(settings));

  private readonly _settings$ = new BehaviorSubject<MapSettings>(this._draft.value);

  readonly settings$ = this._settings$.asObservable();
  readonly dirty$ = this._draft.dirty$;

  constructor() {
    this._draft.value$.subscribe(settings => {
      this._settings$.next(settings);
    });
  }

  get currentSettings(): MapSettings {
    return this._draft.value;
  }

  get currentThresholds(): MapColorThresholds {
    return this.currentSettings.thresholds;
  }

  // Returns false, and changes nothing, when the settings are invalid
  setSettings(settings: MapSettings): boolean {
    if (!this.isValid(settings)) return false;

    this._draft.set(settings);
    return true;
  }

  setThresholds(thresholds: MapColorThresholds): boolean {
    return this.setSettings({
      ...this.currentSettings,
      thresholds,
    });
  }

  setColor(key: MapColorKey, color: string | null): boolean {
    return this.setSettings({
      ...this.currentSettings,
      colors: {
        ...this.currentSettings.colors,
        [key]: color,
      },
    });
  }

  setMarkerColor(color: string | null): boolean {
    return this.setSettings({
      ...this.currentSettings,
      markerColor: color,
    });
  }

  resetSettings(): void {
    this.setSettings(DEFAULT_SETTINGS);
  }

  // SAVE / DISCARD
  commitSettings(): void {
    this._draft.commit();
  }

  revertSettings(): void {
    this._draft.revert();
  }

  // VALIDATION
  private isValid({ thresholds, colors, markerColor }: MapSettings): boolean {
    const { low, medium, high } = thresholds;

    const validThresholds =
      Number.isInteger(low) &&
      Number.isInteger(medium) &&
      Number.isInteger(high) &&
      low >= 1 &&
      medium > low &&
      medium <= MAX_GUESTS_THRESHOLD &&
      high > medium &&
      high <= MAX_GUESTS_THRESHOLD;

    const isValidColor = (color: string | null): boolean => color === null || (typeof color === 'string' && HEX_COLOR.test(color));

    const validColors = Object.values(colors).every(isValidColor) && isValidColor(markerColor);

    return validThresholds && validColors;
  }

  // PERSISTENCE
  private persist(settings: MapSettings): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Storage unavailable: keep settings in memory.
    }
  }

  private read(): MapSettings {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as MapSettings | null;
      return saved && this.isValid(saved) ? saved : structuredClone(DEFAULT_SETTINGS);
    } catch {
      return structuredClone(DEFAULT_SETTINGS);
    }
  }
}
