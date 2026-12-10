import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, inject } from '@angular/core';

// Interfaces
import {
  CustomTheme,
  CustomThemeColors,
  CustomThemeColorsByMode,
  CustomThemeMode,
  CustomThemeOverrideKey,
  CustomThemeOverrides,
  EditableThemeColorKey,
  THEME_EDITABLE_COLOR_KEYS,
} from '@settings/interfaces/custom-theme.interface';

// Services
import { CustomThemeService } from '@settings/services/custom-theme.service';

// Utils
import { adaptPrimaryColor, generateThemeColors } from '@settings/utils/theme-color-generator';

@Component({
  selector: 'custom-theme-editor',
  templateUrl: './custom-theme-editor.component.html',
  styleUrls: ['./custom-theme-editor.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomThemeEditorComponent {
  @Input() theme: CustomTheme | null = null;

  @Output() close = new EventEmitter<void>();

  private readonly _customThemeService = inject(CustomThemeService);

  readonly colorKeys = THEME_EDITABLE_COLOR_KEYS;

  readonly modes: { value: CustomThemeMode; label: string }[] = [
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
  ];

  name = '';
  activeMode: CustomThemeMode = 'light';

  colors: CustomThemeColorsByMode = {
    light: {
      primary: '#3265a8',
      secondary: '#729bd1',
      accent: '#f59e0b',
      background: '#f8fafc',
      surface: '#ffffff',
      text: '#1f2937',
    },
    dark: {
      primary: '#78a9df',
      secondary: '#496b91',
      accent: '#e8a94f',
      background: '#18212e',
      surface: '#222e3d',
      text: '#f1f5f9',
    },
  };

  overrides: CustomThemeOverrides = {
    light: [],
    dark: [],
  };

  // INITIALIZATION
  ngOnInit(): void {
    if (this.theme) {
      this.name = this.theme.name;
      this.colors = {
        light: { ...this.theme.colors.light },
        dark: { ...this.theme.colors.dark },
      };
      this.overrides = {
        light: [...this.theme.overrides.light],
        dark: [...this.theme.overrides.dark],
      };
      return;
    }

    this.generateAllColors();
  }

  // CURRENT PALETTE
  get currentColors(): CustomThemeColors {
    return this.colors[this.activeMode];
  }

  // VALIDATION
  get isNameTaken(): boolean {
    return this._customThemeService.isNameTaken(this.name, this.theme?.id);
  }

  get isNameValid(): boolean {
    return !!this.name.trim() && !this.isNameTaken && this.name.trim().length <= 30;
  }

  get canSave(): boolean {
    return this.isNameValid;
  }

  // CHANGE ACTIVE MODE
  selectMode(mode: CustomThemeMode): void {
    this.activeMode = mode;
  }

  // UPDATE PRIMARY COLOR
  updatePrimaryColor(value: string): void {
    const otherMode: CustomThemeMode = this.activeMode === 'light' ? 'dark' : 'light';

    const otherPrimary = adaptPrimaryColor(value, this.activeMode, otherMode);

    this.colors = {
      ...this.colors,
      [this.activeMode]: {
        ...this.colors[this.activeMode],
        primary: value,
      },
      [otherMode]: {
        ...this.colors[otherMode],
        primary: otherPrimary,
      },
    };
    this.generateAllColors();
  }

  // UPDATE MANUAL COLOR
  updateColor(key: EditableThemeColorKey, value: string): void {
    if (key === 'primary') {
      this.updatePrimaryColor(value);
      return;
    }

    const mode = this.activeMode;

    this.colors = {
      ...this.colors,
      [mode]: {
        ...this.colors[mode],
        [key]: value,
      },
    };

    const overrides = new Set(this.overrides[mode]);
    overrides.add(key as CustomThemeOverrideKey);

    this.overrides = {
      ...this.overrides,
      [mode]: Array.from(overrides),
    };
  }

  // RESET MANUAL COLOR TO AUTOMATIC
  resetColor(key: CustomThemeOverrideKey): void {
    const mode = this.activeMode;
    const overrides = this.overrides[mode].filter(item => item !== key);

    this.overrides = {
      ...this.overrides,
      [mode]: overrides,
    };

    this.generateModeColors(mode);
  }

  // GENERATE BOTH PALETTES
  private generateAllColors(): void {
    this.generateModeColors('light');
    this.generateModeColors('dark');
  }

  // GENERATE COLORS FOR ONE MODE, KEEPING MANUAL OVERRIDES
  private generateModeColors(mode: CustomThemeMode): void {
    const generated = generateThemeColors(this.colors[mode].primary, mode);
    const current = this.colors[mode];

    const nextColors: CustomThemeColors = {
      ...current,
      primary: generated.primary,
      secondary: this.overrides[mode].includes('secondary') ? current.secondary : generated.secondary,
      accent: this.overrides[mode].includes('accent') ? current.accent : generated.accent,
      background: this.overrides[mode].includes('background') ? current.background : generated.background,
      surface: generated.surface,
    };

    this.colors = {
      ...this.colors,
      [mode]: nextColors,
    };
  }

  // SAVE
  saveTheme(): void {
    if (!this.canSave) return;

    const savedTheme = this._customThemeService.save({
      ...(this.theme ? { id: this.theme.id } : {}),
      name: this.name,
      colors: this.colors,
      overrides: this.overrides,
    });

    if (!savedTheme) return;

    this.close.emit();
  }

  // CLOSE
  cancel(): void {
    this.close.emit();
  }
}
