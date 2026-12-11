import { CustomTheme, CustomThemeColors, CustomThemeMode } from '@settings/interfaces/custom-theme.interface';

type GeneratedColors = Pick<CustomThemeColors, 'secondary' | 'accent' | 'background' | 'surface'>;

const DEFAULT_PRIMARY = '#3265a8';
const DARK_TEXT = '#1f2937';
const LIGHT_TEXT = '#f1f5f9';

function luminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const [R, G, B] = [r, g, b].map(v => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Dark or light text, whichever reads better on the background. */
const readableText = (background: string): string => (contrastRatio(DARK_TEXT, background) >= contrastRatio(LIGHT_TEXT, background) ? DARK_TEXT : LIGHT_TEXT);

function resolvePrimary(overrides: CustomTheme['overrides'], mode: CustomThemeMode): string {
  const own = overrides[mode].primary;
  if (own) return own;

  const other: CustomThemeMode = mode === 'light' ? 'dark' : 'light';
  const fromOther = overrides[other].primary;
  return adaptPrimaryColor(fromOther ?? DEFAULT_PRIMARY, fromOther ? other : 'light', mode);
}

/** The full palette for a mode: manual choices first, derived values for the rest. */
export function resolveThemeColors(theme: Pick<CustomTheme, 'overrides'>, mode: CustomThemeMode): CustomThemeColors {
  const own = theme.overrides[mode];
  const primary = resolvePrimary(theme.overrides, mode);
  const generated = generateThemeColors(primary, mode);
  const background = own.background ?? generated.background;

  return {
    primary,
    secondary: own.secondary ?? generated.secondary,
    accent: own.accent ?? generated.accent,
    background,
    surface: generated.surface,
    text: readableText(background),
  };
}

// Converts a HEX color into RGB values.
function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const normalized = hex.replace('#', '');

  return {
    r: parseInt(normalized.slice(0, 2), 16),
    g: parseInt(normalized.slice(2, 4), 16),
    b: parseInt(normalized.slice(4, 6), 16),
  };
}

// Converts RGB values into a HEX color.
function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (value: number) => Math.round(value).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

// Mixes two colors using a percentage.
function mixColors(color1: string, color2: string, amount: number): string {
  const first = hexToRgb(color1);
  const second = hexToRgb(color2);
  return rgbToHex(first.r + (second.r - first.r) * amount, first.g + (second.g - first.g) * amount, first.b + (second.b - first.b) * amount);
}

// Converts a HEX color into HSL values.
function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const { r, g, b } = hexToRgb(hex);

  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;

  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);

  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const delta = max - min;

    s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);

    switch (max) {
      case red:
        h = (green - blue) / delta + (green < blue ? 6 : 0);
        break;
      case green:
        h = (blue - red) / delta + 2;
        break;
      default:
        h = (red - green) / delta + 4;
    }

    h *= 60;
  }
  return {
    h,
    s: s * 100,
    l: l * 100,
  };
}

// Converts HSL values into a HEX color.
function hslToHex(h: number, s: number, l: number): string {
  const saturation = s / 100;
  const lightness = l / 100;
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const hue = h / 60;
  const x = chroma * (1 - Math.abs((hue % 2) - 1));

  let r = 0;
  let g = 0;
  let b = 0;

  if (hue < 1) [r, g, b] = [chroma, x, 0];
  else if (hue < 2) [r, g, b] = [x, chroma, 0];
  else if (hue < 3) [r, g, b] = [0, chroma, x];
  else if (hue < 4) [r, g, b] = [0, x, chroma];
  else if (hue < 5) [r, g, b] = [x, 0, chroma];
  else [r, g, b] = [chroma, 0, x];

  const offset = lightness - chroma / 2;
  return rgbToHex((r + offset) * 255, (g + offset) * 255, (b + offset) * 255);
}

// Generates the equivalent primary color for the opposite theme mode.
export function adaptPrimaryColor(primary: string, fromMode: CustomThemeMode, toMode: CustomThemeMode): string {
  if (fromMode === toMode) return primary;

  const { h, s, l } = hexToHsl(primary);

  const adjustedLightness = fromMode === 'light' ? Math.min(80, Math.max(55, l + 20)) : Math.min(60, Math.max(30, l - 20));

  return hslToHex(h, s, adjustedLightness);
}

// Generates a color palette from the primary color.
export function generateThemeColors(primary: string, mode: CustomThemeMode): GeneratedColors {
  const { h, s } = hexToHsl(primary);
  const isDark = mode === 'dark';

  return {
    secondary: mixColors(primary, '#ffffff', isDark ? 0.25 : 0.35),
    accent: hslToHex((h + 150) % 360, Math.max(45, Math.min(s, 75)), isDark ? 65 : 55),
    background: mixColors(primary, isDark ? '#000000' : '#ffffff', 0.94),
    surface: isDark ? mixColors('#222e3d', primary, 0.16) : mixColors('#ffffff', primary, 0.04),
  };
}
