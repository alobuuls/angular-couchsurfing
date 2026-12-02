import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface MapColorThresholds {
  low: number;
  medium: number;
}

const STORAGE_KEY = 'pref-map-thresholds';
const DEFAULT_THRESHOLDS: MapColorThresholds = {
  low: 2,
  medium: 4,
};

@Injectable({
  providedIn: 'root',
})
export class MapSettingsService {
  private readonly _thresholds$ = new BehaviorSubject<MapColorThresholds>(this.read());

  readonly thresholds$ = this._thresholds$.asObservable();

  get currentThresholds(): MapColorThresholds {
    return this._thresholds$.value;
  }

  setThresholds(thresholds: MapColorThresholds): void {
    if (!Number.isInteger(thresholds.low) || !Number.isInteger(thresholds.medium) || thresholds.low < 1 || thresholds.medium <= thresholds.low) {
      return;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(thresholds));
    this._thresholds$.next(thresholds);
  }

  private read(): MapColorThresholds {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) return { ...DEFAULT_THRESHOLDS };

    try {
      const parsed = JSON.parse(saved);
      const low = parsed.low;
      const medium = parsed.medium;

      if (Number.isInteger(low) && Number.isInteger(medium) && low >= 1 && medium > low) {
        return { low, medium };
      }

      return { ...DEFAULT_THRESHOLDS };
    } catch {
      return { ...DEFAULT_THRESHOLDS };
    }
  }
}
