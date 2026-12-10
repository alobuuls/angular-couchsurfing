import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

// Interfaces
import { CustomTheme, CustomThemeColors, THEME_COLOR_KEYS } from '@settings/interfaces/custom-theme.interface';

const STORAGE_KEY = 'pref-custom-themes';
const MAX_THEMES = 1;
const MAX_NAME_LENGTH = 30;
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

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

  // find a theme by id
  find(id: string): CustomTheme | undefined {
    return this.themes.find(theme => theme.id === id);
  }

  // avoid duplicated theme names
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

  // get theme in ls
  private read(): CustomTheme[] {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');

      if (!Array.isArray(raw)) return [];

      return raw
        .map(item => this.sanitize(item))
        .filter((theme): theme is CustomTheme => !!theme)
        .slice(0, MAX_THEMES);
    } catch {
      return [];
    }
  }

  // VALIDATION before to accept
  private sanitize(raw: any): CustomTheme | null {
    const name = String(raw?.name ?? '')
      .trim()
      .slice(0, MAX_NAME_LENGTH);
    const mode = 'light' as const;

    if (typeof raw?.id !== 'string' || !raw.id || !name) return null;

    const colors = {} as CustomThemeColors;

    for (const key of THEME_COLOR_KEYS) {
      const value = raw.colors?.[key];
      if (typeof value !== 'string' || !HEX_COLOR.test(value)) return null;
      colors[key] = value.toLowerCase();
    }

    return { id: raw.id, name, mode, colors };
  }
}
