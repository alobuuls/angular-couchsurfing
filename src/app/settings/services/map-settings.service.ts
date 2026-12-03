import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { MapColorKey, MapColorThresholds, MapSettings } from '@settings/interfaces/map-settings.interface';

const STORAGE_KEY = 'pref-map-settings';
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
export const MAX_GUESTS_THRESHOLD = 100000;

const DEFAULT_SETTINGS: MapSettings = {
  thresholds: { low: 2, medium: 4 },
  colors: { low: null, medium: null, high: null, winner: null },
};

@Injectable({ providedIn: 'root' })
export class MapSettingsService {
  private readonly _settings$ = new BehaviorSubject<MapSettings>(this.read());
  readonly settings$ = this._settings$.asObservable();

  get currentSettings(): MapSettings {
    return this._settings$.value;
  }

  get currentThresholds(): MapColorThresholds {
    return this.currentSettings.thresholds;
  }

  /** Returns false, and changes nothing, when the settings are invalid. */
  setSettings(settings: MapSettings): boolean {
    if (!this.isValid(settings)) return false;

    const updated = structuredClone(settings);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Storage unavailable (private mode, quota): keep it in memory only.
    }
    this._settings$.next(updated);
    return true;
  }

  setThresholds(thresholds: MapColorThresholds): boolean {
    return this.setSettings({ ...this.currentSettings, thresholds });
  }

  setColor(key: MapColorKey, color: string | null): boolean {
    return this.setSettings({ ...this.currentSettings, colors: { ...this.currentSettings.colors, [key]: color } });
  }

  resetSettings(): void {
    this.setSettings(DEFAULT_SETTINGS);
  }

  private isValid({ thresholds: { low, medium }, colors }: MapSettings): boolean {
    return (
      Number.isInteger(low) &&
      Number.isInteger(medium) &&
      low >= 1 &&
      medium > low &&
      medium <= MAX_GUESTS_THRESHOLD &&
      Object.values(colors).every(color => color === null || HEX_COLOR.test(color))
    );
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
