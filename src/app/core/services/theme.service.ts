import { inject, Injectable } from '@angular/core';
import { BehaviorSubject, combineLatest } from 'rxjs';

// Utils
import { DraftState } from '@settings/utils/draft-state';
import { applyCustomTheme, clearCustomTheme } from '@settings/utils/custom-theme.utils';

// Services
import { CustomThemeService } from '@settings/services/custom-theme.service';
import { resolveThemeColors } from '@settings/utils/theme-color-generator';

const BUILT_IN_PALETTES = ['ocean', 'coastal', 'pink', 'lavender'] as const;
const PREFERENCES = ['system', 'light', 'dark'] as const;
const CUSTOM_PREFIX = 'custom:';
const THEME_KEY = 'theme';
const PALETTE_KEY = 'themePalette';

export type ThemeMode = 'light' | 'dark';
export type ThemePreference = (typeof PREFERENCES)[number];
export type BuiltInThemePalette = (typeof BUILT_IN_PALETTES)[number];
export type ThemePalette = BuiltInThemePalette | `custom:${string}`;

interface ThemeSettings {
  preference: ThemePreference;
  palette: ThemePalette;
}

const DEFAULT_SETTINGS: ThemeSettings = {
  preference: 'system',
  palette: 'ocean',
};

@Injectable({ providedIn: 'root' })
export class ThemeService {
  // Order matters: the initializers below use the fields declared above them.
  private readonly _customThemes = inject(CustomThemeService);
  private readonly _systemQuery = window.matchMedia('(prefers-color-scheme: dark)');
  private readonly _settings = new DraftState<ThemeSettings>(this.readSettings(), s => this.persistSettings(s));
  private readonly _mode$ = new BehaviorSubject<ThemeMode>('light');

  readonly dirty$ = this._settings.dirty$;
  readonly themeChanges$ = this._mode$.asObservable();

  constructor() {
    // Any change (draft, custom themes, OS theme) re-renders. Preview and revert need no manual apply.
    combineLatest([this._settings.value$, this._customThemes.themes$]).subscribe(() => this.render());

    this._systemQuery.addEventListener('change', () => {
      if (this.themePreference === 'system') this.render();
    });
  }

  get theme(): ThemeMode {
    return this._mode$.value;
  }

  get themePreference(): ThemePreference {
    return this._settings.value.preference;
  }

  /** The palette in use. A deleted custom theme falls back to Ocean without touching any setting. */
  get palette(): ThemePalette {
    const { palette } = this._settings.value;
    return this.isKnownPalette(palette) ? palette : 'ocean';
  }

  previewThemePreference(preference: ThemePreference): void {
    this._settings.set({ ...this._settings.value, preference });
  }

  previewPalette(palette: ThemePalette): void {
    this._settings.set({ ...this._settings.value, palette });
  }

  commitSettings(): void {
    this._settings.commit();
  }

  revertSettings(): void {
    this._settings.revert();
  }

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

  private render(): void {
    const root = document.documentElement;
    const { preference } = this._settings.value;
    const mode: ThemeMode = preference === 'system' ? (this._systemQuery.matches ? 'dark' : 'light') : preference;

    clearCustomTheme(root);
    root.classList.remove('theme-coastal', 'theme-pink', 'theme-lavender');
    root.classList.toggle('dark-theme', mode === 'dark');

    const palette = this.palette;
    const custom = palette.startsWith(CUSTOM_PREFIX) ? this._customThemes.find(palette.slice(CUSTOM_PREFIX.length)) : undefined;

    if (custom) applyCustomTheme(resolveThemeColors(custom, mode), root);
    else if (palette !== 'ocean') root.classList.add(`theme-${palette}`);

    if (mode !== this._mode$.value) this._mode$.next(mode);
  }

  private isKnownPalette(value: string | null): value is ThemePalette {
    if (!value) return false;
    if (value.startsWith(CUSTOM_PREFIX)) return !!this._customThemes.find(value.slice(CUSTOM_PREFIX.length));
    return (BUILT_IN_PALETTES as readonly string[]).includes(value);
  }

  private persistSettings({ preference, palette }: ThemeSettings): void {
    try {
      localStorage.setItem(THEME_KEY, preference);
      localStorage.setItem(PALETTE_KEY, palette);
    } catch {
      // Storage unavailable: keep settings in memory.
    }
  }

  private readSettings(): ThemeSettings {
    try {
      const preference = localStorage.getItem(THEME_KEY);
      const palette = localStorage.getItem(PALETTE_KEY);

      return {
        preference: (PREFERENCES as readonly string[]).includes(preference ?? '') ? (preference as ThemePreference) : DEFAULT_SETTINGS.preference,
        palette: this.isKnownPalette(palette) ? palette : DEFAULT_SETTINGS.palette,
      };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }
}
