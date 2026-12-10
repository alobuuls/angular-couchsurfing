import { CustomTheme, CustomThemeMode, THEME_COLOR_KEYS } from '../interfaces/custom-theme.interface';

export const applyCustomTheme = (theme: CustomTheme, mode: CustomThemeMode, root: HTMLElement = document.documentElement): void => {
  // add css class to html element
  root.classList.add('theme-custom');
  // toogle dark theme deppending on theme mode
  root.classList.toggle('dark-theme', mode === 'dark');
  // aply colors as css variables

  const colors = theme.colors[mode];

  for (const key of THEME_COLOR_KEYS) {
    root.style.setProperty(`--color-${key}`, colors[key]);
  }
};

// clean / remove personalized class
export const clearCustomTheme = (root: HTMLElement = document.documentElement): void => {
  root.classList.remove('theme-custom');

  for (const key of THEME_COLOR_KEYS) {
    root.style.removeProperty(`--color-${key}`);
  }
};
