import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type ToastDurationMode = 'default' | 'custom';

export interface ToastSettings {
  durationMode: ToastDurationMode;
  customDuration: number;
  accumulative: boolean;
}

const STORAGE_KEY = 'pref-toast-settings';

export const DEFAULT_TOAST_DURATION_SECONDS = 3.5;

const DEFAULT_SETTINGS: ToastSettings = {
  durationMode: 'default',
  customDuration: DEFAULT_TOAST_DURATION_SECONDS,
  accumulative: false,
};

@Injectable({
  providedIn: 'root',
})
export class ToastSettingsService {
  private readonly _settings$ = new BehaviorSubject<ToastSettings>(this.read());
  readonly settings$ = this._settings$.asObservable();

  get currentSettings(): ToastSettings {
    return this._settings$.value;
  }

  setSettings(settings: ToastSettings): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    this._settings$.next(settings);
  }

  private read(): ToastSettings {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return { ...DEFAULT_SETTINGS };

    try {
      const parsed = JSON.parse(saved);
      return {
        durationMode: parsed.durationMode === 'custom' ? 'custom' : 'default',
        customDuration:
          typeof parsed.customDuration === 'number' && parsed.customDuration >= 1 && parsed.customDuration <= 10 ? parsed.customDuration : DEFAULT_SETTINGS.customDuration,
        accumulative: typeof parsed.accumulative === 'boolean' ? parsed.accumulative : DEFAULT_SETTINGS.accumulative,
      };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }
}
