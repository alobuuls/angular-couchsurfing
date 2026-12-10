export const THEME_COLOR_KEYS = ['primary', 'secondary', 'accent', 'background', 'surface', 'text'] as const;

export type ThemeColorKey = (typeof THEME_COLOR_KEYS)[number];

export const THEME_EDITABLE_COLOR_KEYS = ['primary', 'secondary', 'accent', 'background'] as const;

export type EditableThemeColorKey = (typeof THEME_EDITABLE_COLOR_KEYS)[number];

export type CustomThemeMode = 'light' | 'dark';

export type CustomThemeColors = Record<ThemeColorKey, string>;

export type CustomThemeColorsByMode = Record<CustomThemeMode, CustomThemeColors>;

export type CustomThemeOverrideKey = Exclude<EditableThemeColorKey, 'primary'>;

export type CustomThemeOverrides = Record<CustomThemeMode, CustomThemeOverrideKey[]>;

export interface CustomTheme {
  id: string;
  name: string;
  colors: CustomThemeColorsByMode;
  overrides: CustomThemeOverrides;
}
