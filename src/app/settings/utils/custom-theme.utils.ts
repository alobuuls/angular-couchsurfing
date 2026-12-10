import { CustomTheme, THEME_COLOR_KEYS } from '@settings/interfaces/custom-theme.interface';
import { el } from 'date-fns/locale';

export function applyCustomTheme(theme: CustomTheme, root: HTMLElement = document.documentElement): void {
  // add css class to html element
  root.classList.add('theme-custom');
  // toogle dark theme deppending on theme mode
  root.classList.remove('dark-theme');
  // aply colors as css variables
  for (const key of THEME_COLOR_KEYS) {
    root.style.setProperty(`--color-${key}`, theme.colors[key]);
  }
}

// clean / remove personalized class
export function clearCustomTheme(root: HTMLElement = document.documentElement): void {
  root.classList.remove('theme-custom');

  for (const key of THEME_COLOR_KEYS) {
    root.style.removeProperty(`--color-${key}`);
  }
}
