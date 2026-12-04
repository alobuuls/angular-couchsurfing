import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

// Utils
import { DraftState } from '@settings/utils/draft-state';

export type ThemeMode = 'light' | 'dark';
export type ThemePreference = 'system' | ThemeMode;
export type ThemePalette = 'coastal' | 'ocean' | 'pink' | 'lavender';

interface ThemeSettings {
  preference: ThemePreference;
  palette: ThemePalette;
}

const DEFAULT_SETTINGS: ThemeSettings = {
  preference: 'system',
  palette: 'ocean',
};

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private readonly themeKey = 'theme';
  private readonly paletteKey = 'themePalette';

  private readonly _settings = new DraftState<ThemeSettings>(this.readSettings(), settings => this.persistSettings(settings));

  readonly dirty$ = this._settings.dirty$;

  // Notifies components when the theme changes.
  private themeSubject = new BehaviorSubject<ThemeMode>('light');
  readonly themeChanges$ = this.themeSubject.asObservable();

  private currentTheme: ThemeMode = 'light';
  private systemThemeQuery?: MediaQueryList;

  // Detects system theme changes while automatic mode is active.
  private readonly onSystemThemeChange = (event: MediaQueryListEvent): void => {
    if (this.themePreference === 'system') this.applyTheme(event.matches ? 'dark' : 'light');
  };

  // CURRENT SETTINGS
  get theme(): ThemeMode {
    return this.currentTheme;
  }

  get themePreference(): ThemePreference {
    return this._settings.value.preference;
  }

  get palette(): ThemePalette {
    return this._settings.value.palette;
  }

  // INITIALIZATION
  // Initializes the theme preference and palette.
  initTheme(): void {
    this.applySettings(this._settings.value);
  }

  // PREVIEW SETTINGS (without saving)
  previewThemePreference(preference: ThemePreference): void {
    this._settings.set({
      ...this._settings.value,
      preference,
    });
    this.applyThemePreference(preference);
  }

  previewPalette(palette: ThemePalette): void {
    this._settings.set({
      ...this._settings.value,
      palette,
    });
    this.applyPalette(palette);
  }

  // SAVE / DISCARD
  commitSettings(): void {
    this._settings.commit();
  }

  revertSettings(): void {
    this._settings.revert();
    this.applySettings(this._settings.value);
  }

  // IMMEDIATE SETTINGS (menu)
  setThemePreference(preference: ThemePreference): void {
    this.previewThemePreference(preference);
    this.commitSettings();
  }

  setTheme(theme: ThemeMode): void {
    this.setThemePreference(theme);
  }

  setPalette(palette: ThemePalette): void {
    this.previewPalette(palette);
    this.commitSettings();
  }

  // APPLY SETTINGS
  private applySettings(settings: ThemeSettings): void {
    this.applyThemePreference(settings.preference);
    this.applyPalette(settings.palette);
  }

  private applyThemePreference(preference: ThemePreference): void {
    this.stopListeningToSystemTheme();

    if (preference === 'system') {
      this.systemThemeQuery = window.matchMedia('(prefers-color-scheme: dark)');
      this.applyTheme(this.systemThemeQuery.matches ? 'dark' : 'light');
      this.systemThemeQuery.addEventListener('change', this.onSystemThemeChange);
      return;
    }
    this.applyTheme(preference);
  }

  private applyTheme(theme: ThemeMode): void {
    this.currentTheme = theme;

    document.documentElement.classList.toggle('dark-theme', theme === 'dark');

    this.themeSubject.next(theme);
  }

  private applyPalette(palette: ThemePalette): void {
    const root = document.documentElement;
    root.classList.remove('theme-coastal', 'theme-pink', 'theme-lavender');
    if (palette !== 'ocean') root.classList.add(`theme-${palette}`);
  }

  private stopListeningToSystemTheme(): void {
    this.systemThemeQuery?.removeEventListener('change', this.onSystemThemeChange);
    this.systemThemeQuery = undefined;
  }

  // PERSISTENCE
  private persistSettings(settings: ThemeSettings): void {
    try {
      localStorage.setItem(this.themeKey, settings.preference);
      localStorage.setItem(this.paletteKey, settings.palette);
    } catch {
      // Storage unavailable: keep settings in memory.
    }
  }

  private readSettings(): ThemeSettings {
    try {
      const preference = localStorage.getItem(this.themeKey);
      const palette = localStorage.getItem(this.paletteKey);

      return {
        preference: preference === 'light' || preference === 'dark' || preference === 'system' ? preference : DEFAULT_SETTINGS.preference,
        palette: palette === 'coastal' || palette === 'ocean' || palette === 'pink' || palette === 'lavender' ? palette : DEFAULT_SETTINGS.palette,
      };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }
}
