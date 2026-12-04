import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

// Utils
import { DraftState } from '@settings/utils/draft-state';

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

@Injectable({ providedIn: 'root' })
export class ToastSettingsService {
  private readonly _draft = new DraftState<ToastSettings>(this.read(), settings => this.persist(settings));
  private readonly _settings$ = new BehaviorSubject<ToastSettings>(this._draft.value);

  readonly settings$ = this._settings$.asObservable();
  readonly dirty$ = this._draft.dirty$;

  constructor() {
    this._draft.value$.subscribe(settings => {
      this._settings$.next(settings);
    });
  }

  get currentSettings(): ToastSettings {
    return this._draft.value;
  }

  // PREVIEW SETTINGS
  setSettings(settings: ToastSettings): void {
    if (!this.isValid(settings)) return;

    this._draft.set(settings);
  }

  // SAVE / DISCARD
  commitSettings(): void {
    this._draft.commit();
  }

  revertSettings(): void {
    this._draft.revert();
  }

  // VALIDATION
  private isValid(settings: ToastSettings): boolean {
    return (
      (settings.durationMode === 'default' || settings.durationMode === 'custom') &&
      typeof settings.customDuration === 'number' &&
      settings.customDuration >= 1 &&
      settings.customDuration <= 10 &&
      typeof settings.accumulative === 'boolean'
    );
  }

  // PERSISTENCE
  private persist(settings: ToastSettings): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Storage unavailable: keep settings in memory.
    }
  }

  private read(): ToastSettings {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return { ...DEFAULT_SETTINGS };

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
