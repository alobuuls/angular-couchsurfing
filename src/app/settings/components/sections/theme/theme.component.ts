import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

// Services
import { ThemePreference, ThemeService, ThemePalette } from '@core/services/theme.service';

@Component({
  selector: 'settings-theme',
  templateUrl: './theme.component.html',
  styleUrls: ['./theme.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThemeComponent {
  readonly themePreferences: {
    value: ThemePreference;
    label: string;
  }[] = [
    { value: 'system', label: 'SETTINGS.APPEARANCE.SYSTEM' },
    { value: 'light', label: 'SETTINGS.APPEARANCE.LIGHT' },
    { value: 'dark', label: 'SETTINGS.APPEARANCE.DARK' },
  ];

  readonly themePalettes: {
    value: ThemePalette;
    label: string;
  }[] = [
    { value: 'ocean', label: 'SETTINGS.APPEARANCE.PALETTES.OCEAN' },
    { value: 'coastal', label: 'SETTINGS.APPEARANCE.PALETTES.COASTAL' },
    { value: 'pink', label: 'SETTINGS.APPEARANCE.PALETTES.PINK' },
    { value: 'lavender', label: 'SETTINGS.APPEARANCE.PALETTES.LAVENDER' },
  ];

  private readonly _theme = inject(ThemeService);

  get currentPalette() {
    return this._theme.palette;
  }

  get currentThemePreference() {
    return this._theme.themePreference;
  }

  selectThemePreference(preference: ThemePreference): void {
    this._theme.previewThemePreference(preference);
  }

  selectPalette(palette: ThemePalette): void {
    this._theme.previewPalette(palette);
  }
}
