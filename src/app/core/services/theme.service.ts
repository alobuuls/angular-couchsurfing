import { inject, Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

// Utils
import { DraftState } from '@settings/utils/draft-state';
import { applyCustomTheme, clearCustomTheme } from '@settings/utils/custom-theme.utils';

// Services
import { CustomThemeService } from '@settings/services/custom-theme.service';

export type ThemeMode = 'light' | 'dark';
export type ThemePreference = 'system' | ThemeMode;
export type BuiltInThemePalette = 'coastal' | 'ocean' | 'pink' | 'lavender';
export type ThemePalette = BuiltInThemePalette | `custom:${string}`;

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

  // Detects system theme changes while automatic mode is active and prevent a system change from overwriting the custom theme mode.
  private readonly onSystemThemeChange = (event: MediaQueryListEvent): void => {
    if (this.themePreference === 'system') {
      this.applyTheme(event.matches ? 'dark' : 'light');

      if (this.palette.startsWith('custom:')) {
        this.applyCustomPalette(this.palette);
      }
    }
  };

  private readonly _customThemes = inject(CustomThemeService);

  constructor() {
    this._customThemes.themes$.subscribe(() => {
      const palette = this.palette;

      if (!palette.startsWith('custom:')) return;

      const themeId = palette.slice(7);
      const theme = this.findCustomTheme(themeId);

      if (!theme) {
        // The selected custom theme no longer exists.
        this._settings.set({
          preference: 'system',
          palette: 'ocean',
        });

        this._settings.commit();
        this.applySettings(this._settings.value);
        return;
      }

      // Refresh the selected custom theme when its colors or mode change.
      this.applyPalette(palette);
    });
  }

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

    if (this.palette.startsWith('custom:')) this.applyCustomPalette(this.palette);
  }

  private applyPalette(palette: ThemePalette): void {
    const root = document.documentElement;

    // Remove any previously applied custom theme.
    clearCustomTheme(root);

    root.classList.remove('theme-coastal', 'theme-pink', 'theme-lavender');

    if (palette.startsWith('custom:')) {
      this.applyCustomPalette(palette);
      return;
    }

    // Restore the selected light/dark preference for built-in themes.
    this.applyThemePreference(this.themePreference);

    if (palette !== 'ocean') {
      root.classList.add(`theme-${palette}`);
    }
  }

  private applyCustomPalette(palette: ThemePalette): void {
    const theme = this.findCustomTheme(palette.slice(7));

    if (!theme) {
      this.applyThemePreference(this.themePreference);
      return;
    }
    const mode = this.currentTheme;

    applyCustomTheme(theme, mode);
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

        palette:
          palette === 'coastal' || palette === 'ocean' || palette === 'pink' || palette === 'lavender' || (palette?.startsWith('custom:') && palette.length > 7)
            ? (palette as ThemePalette)
            : DEFAULT_SETTINGS.palette,
      };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  findCustomTheme(id: string) {
    return this._customThemes.find(id);
  }

  isValidPalette(palette: ThemePalette): boolean {
    if (!palette.startsWith('custom:')) return true;
    return !!this.findCustomTheme(palette.slice(7));
  }
}
