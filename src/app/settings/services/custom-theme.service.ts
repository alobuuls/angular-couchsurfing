import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

// Interfaces
import { CustomTheme, CustomThemeMode, MAX_THEME_NAME_LENGTH, THEME_OVERRIDABLE_KEYS } from '@settings/interfaces/custom-theme.interface';

const STORAGE_KEY = 'pref-custom-themes';
export const MAX_THEMES = 1;
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
export const MAX_CUSTOM_THEMES = 1;
const MODES: CustomThemeMode[] = ['light', 'dark'];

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

      return themes;
    } catch {
      return [];
    }
  }

  // VALIDATION BEFORE ACCEPTING A THEME
  private sanitize(raw: any): CustomTheme | null {
    const name = String(raw?.name ?? '')
      .trim()
      .slice(0, MAX_THEME_NAME_LENGTH);
    if (typeof raw?.id !== 'string' || !raw.id || !name) return null;

    const overrides: CustomTheme['overrides'] = { light: {}, dark: {} };

    for (const mode of MODES) {
      for (const key of THEME_OVERRIDABLE_KEYS) {
        const value = raw.overrides?.[mode]?.[key];
        if (value === undefined) continue;
        if (typeof value !== 'string' || !HEX_COLOR.test(value)) return null;
        overrides[mode][key] = value.toLowerCase();
      }
    }

    return { id: raw.id, name, overrides };
  }
}
