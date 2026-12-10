import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

// Interfaces
import {
  CustomTheme,
  CustomThemeColors,
  CustomThemeColorsByMode,
  CustomThemeMode,
  CustomThemeOverrideKey,
  CustomThemeOverrides,
  THEME_COLOR_KEYS,
} from '@settings/interfaces/custom-theme.interface';

// Utils
import { generateThemeColors } from '@settings/utils/theme-color-generator';

const STORAGE_KEY = 'pref-custom-themes';
const MAX_THEMES = 1;
const MAX_NAME_LENGTH = 30;
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
const LEGACY_LIGHT_OVERRIDES: CustomThemeOverrideKey[] = ['secondary', 'accent', 'background'];

@Injectable({
  providedIn: 'root',
})
export class CustomThemeService {
  private readonly _themes$ = new BehaviorSubject<CustomTheme[]>(this.read());

  readonly themes$ = this._themes$.asObservable();

  // CURRENT THEMES
  get themes(): CustomTheme[] {
    return this._themes$.value;
  }

  // FIND A THEME BY ID
  find(id: string): CustomTheme | undefined {
    return this.themes.find(theme => theme.id === id);
  }

  // AVOID DUPLICATED THEME NAMES
  isNameTaken(name: string, exceptId?: string): boolean {
    const normalized = name.trim().toLowerCase();

    return this.themes.some(theme => theme.id !== exceptId && theme.name.toLowerCase() === normalized);
  }

  // CREATE / UPDATE
  save(input: Omit<CustomTheme, 'id'> & { id?: string }): CustomTheme | null {
    const theme = this.sanitize({
      ...input,
      id: input.id ?? crypto.randomUUID(),
    });

    if (!theme || this.isNameTaken(theme.name, theme.id)) return null;

    const exists = this.find(theme.id);

    if (!exists && this.themes.length >= MAX_THEMES) return null;

    const next = exists ? this.themes.map(item => (item.id === theme.id ? theme : item)) : [...this.themes, theme];

    this.persist(next);

    return theme;
  }

  // DELETE
  remove(id: string): void {
    this.persist(this.themes.filter(theme => theme.id !== id));
  }

  // PERSISTENCE
  private persist(themes: CustomTheme[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(themes));
    } catch {
      // Storage unavailable: keep themes in memory for this session.
    }
    this._themes$.next(themes);
  }

  // READ THEMES FROM LOCAL STORAGE
  private read(): CustomTheme[] {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');

      if (!Array.isArray(raw)) return [];

      const themes = raw
        .map(item => this.sanitize(item))
        .filter((theme): theme is CustomTheme => !!theme)
        .slice(0, MAX_THEMES);

      // Persist migrated themes using the new structure.
      if (themes.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(themes));

      return themes;
    } catch {
      return [];
    }
  }

  // VALIDATE AND NORMALIZE A COLOR PALETTE
  private sanitizeColors(raw: any): CustomThemeColors | null {
    const colors = {} as CustomThemeColors;

    for (const key of THEME_COLOR_KEYS) {
      const value = raw?.[key];

      if (typeof value !== 'string' || !HEX_COLOR.test(value)) return null;

      colors[key] = value.toLowerCase();
    }

    return colors;
  }

  // VALIDATE MANUAL COLOR OVERRIDES
  private sanitizeOverrides(raw: any): CustomThemeOverrides | null {
    const modes: CustomThemeMode[] = ['light', 'dark'];
    const overrides = {} as CustomThemeOverrides;

    for (const mode of modes) {
      const values = raw?.[mode] ?? [];

      if (!Array.isArray(values)) return null;

      if (values.some((key: unknown) => key !== 'secondary' && key !== 'accent' && key !== 'background')) return null;

      overrides[mode] = [...new Set(values)] as CustomThemeOverrideKey[];
    }
    return overrides;
  }

  // MIGRATE OLD SINGLE-PALETTE THEMES
  private migrateLegacyTheme(raw: any): CustomThemeColorsByMode | null {
    const legacyLight = this.sanitizeColors(raw?.colors);

    if (!legacyLight) return null;

    const generatedLight = generateThemeColors(legacyLight.primary, 'light');
    const generatedDark = generateThemeColors(legacyLight.primary, 'dark');

    const light: CustomThemeColors = {
      ...legacyLight,
      surface: generatedLight.surface,
    };

    const dark: CustomThemeColors = {
      ...generatedDark,
      surface: generatedDark.surface,
      text: '#f1f5f9',
    };

    return { light, dark };
  }

  // VALIDATION BEFORE ACCEPTING A THEME
  private sanitize(raw: any): CustomTheme | null {
    const name = String(raw?.name ?? '')
      .trim()
      .slice(0, MAX_NAME_LENGTH);

    if (typeof raw?.id !== 'string' || !raw.id || !name) return null;

    // New format: separate Light and Dark palettes.
    if (raw.colors?.light && raw.colors?.dark) {
      const light = this.sanitizeColors(raw.colors.light);
      const dark = this.sanitizeColors(raw.colors.dark);
      const overrides = this.sanitizeOverrides(raw.overrides);

      if (!light || !dark || !overrides) return null;

      const generatedLight = generateThemeColors(light.primary, 'light');
      const generatedDark = generateThemeColors(dark.primary, 'dark');

      return {
        id: raw.id,
        name,
        colors: {
          light: {
            ...light,
            surface: generatedLight.surface,
          },
          dark: {
            ...dark,
            surface: generatedDark.surface,
          },
        },
        overrides,
      };
    }

    // Legacy format: one Light palette.
    const colors = this.migrateLegacyTheme(raw);

    if (!colors) return null;

    return {
      id: raw.id,
      name,
      colors,
      overrides: {
        light: [...LEGACY_LIGHT_OVERRIDES],
        dark: [],
      },
    };
  }
}
