import { ChangeDetectionStrategy, ChangeDetectorRef, Component, inject } from '@angular/core';

// Interfaces
import { CustomTheme } from '@settings/interfaces/custom-theme.interface';

// Services
import { ThemePreference, ThemeService, ThemePalette } from '@core/services/theme.service';
import { CustomThemeService } from '@settings/services/custom-theme.service';
import { AlertsService } from '@core/services/alerts.service';
import { TranslateService } from '@ngx-translate/core';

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

  // CUSTOM THEME EDITOR
  showCustomThemeEditor = false;
  editingTheme: CustomTheme | null = null;
  customThemes: CustomTheme[] = [];

  private readonly _cdr = inject(ChangeDetectorRef);
  private readonly _theme = inject(ThemeService);
  private readonly _customThemeService = inject(CustomThemeService);
  private readonly _alerts = inject(AlertsService);
  private readonly _translate = inject(TranslateService);

  constructor() {
    this._customThemeService.themes$.subscribe(themes => {
      this.customThemes = themes;
      this._cdr.markForCheck();
    });
  }

  get currentPalette() {
    return this._theme.palette;
  }

  get currentThemePreference() {
    return this._theme.themePreference;
  }

  get isCustomThemeSelected(): boolean {
    return this.currentPalette.startsWith('custom:');
  }

  selectThemePreference(preference: ThemePreference): void {
    this._theme.previewThemePreference(preference);
  }

  selectPalette(palette: ThemePalette): void {
    this._theme.previewPalette(palette);
  }

  selectCustomTheme(theme: CustomTheme): void {
    this._theme.previewPalette(`custom:${theme.id}`);
  }

  // OPEN EDITOR
  openCreateTheme(): void {
    this.editingTheme = null;
    this.showCustomThemeEditor = true;
  }

  openEditTheme(theme: CustomTheme): void {
    this.editingTheme = theme;
    this.showCustomThemeEditor = true;
  }

  // CLOSE EDITOR
  closeCustomThemeEditor(): void {
    this.showCustomThemeEditor = false;
    this.editingTheme = null;
  }

  async deleteCustomTheme(theme: CustomTheme): Promise<void> {
    const settingsDialog = document.querySelector<HTMLDialogElement>('.settings-modal');

    const result = await this._alerts.showAlert({
      title: this._translate.instant('SETTINGS.CUSTOM_THEME.DELETE.TITLE'),
      html: this._translate.instant('SETTINGS.CUSTOM_THEME.DELETE.MESSAGE', {
        name: this.escapeHtml(theme.name),
      }),
      icon: 'warning',
      confirmText: this._translate.instant('SETTINGS.CUSTOM_THEME.DELETE.CONFIRM'),
      cancelText: this._translate.instant('SETTINGS.CUSTOM_THEME.DELETE.CANCEL'),
      opts: {
        target: settingsDialog ?? document.body,
      },
    });

    if (!result.isConfirmed) return;

    this._customThemeService.remove(theme.id);
  }

  /**
   * Escapes HTML characters to safely display the custom theme name in SweetAlert.
   */
  private escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, char => {
      const entities: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      };

      return entities[char];
    });
  }
}
