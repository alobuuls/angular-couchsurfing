import { CustomThemeColors, THEME_CSS_KEYS } from '@settings/interfaces/custom-theme.interface';

export const applyCustomTheme = (colors: CustomThemeColors, root: HTMLElement = document.documentElement): void => {
  root.classList.add('theme-custom');
  for (const key of THEME_CSS_KEYS) root.style.setProperty(`--color-${key}`, colors[key]);
};

export const clearCustomTheme = (root: HTMLElement = document.documentElement): void => {
  root.classList.remove('theme-custom');
  for (const key of THEME_CSS_KEYS) root.style.removeProperty(`--color-${key}`);
};
