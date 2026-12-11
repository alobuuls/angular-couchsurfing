export const THEME_OVERRIDABLE_KEYS = ['primary', 'secondary', 'accent', 'background'] as const;
export type ThemeOverridableKey = (typeof THEME_OVERRIDABLE_KEYS)[number];

// What gets written to the DOM: the overridable colors plus two derived ones.
export const THEME_CSS_KEYS = [...THEME_OVERRIDABLE_KEYS, 'surface', 'text'] as const;
export type ThemeColorKey = (typeof THEME_CSS_KEYS)[number];

export type CustomThemeMode = 'light' | 'dark';
export type CustomThemeColors = Record<ThemeColorKey, string>;
export type CustomThemeOverrides = Partial<Record<ThemeOverridableKey, string>>;

export interface CustomTheme {
  id: string;
  name: string;
  /** Only what the user set by hand. Everything else is derived. */
  overrides: Record<CustomThemeMode, CustomThemeOverrides>;
}

export const MAX_THEME_NAME_LENGTH = 30;
