import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, inject } from '@angular/core';

// Interfaces
import { CustomTheme, CustomThemeColors, EditableThemeColorKey, THEME_EDITABLE_COLOR_KEYS } from '@settings/interfaces/custom-theme.interface';

// Services
import { CustomThemeService } from '@settings/services/custom-theme.service';
import { generateThemeColors } from '@settings/utils/theme-color-generator';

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

  name = '';
  readonly mode = 'light' as const;

  colors: CustomThemeColors = {
    primary: '#3265a8',
    secondary: '#729bd1',
    accent: '#f59e0b',
    background: '#f8fafc',
    surface: '#ffffff',
    text: '#1f2937',
  };

  // INITIALIZATION
  ngOnInit(): void {
    if (this.theme) {
      this.name = this.theme.name;
      this.colors = { ...this.theme.colors };
      return;
    }

    this.generateColors();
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

  // UPDATE COLORS

  updatePrimaryColor(value: string): void {
    this.colors = {
      ...this.colors,
      primary: value,
    };

    this.generateColors();
  }

  updateColor(key: EditableThemeColorKey, value: string): void {
    this.colors = {
      ...this.colors,
      [key]: value,
    };
  }

  // Generates a light palette using the primary color, Keeps surface and text unchanged.
  private generateColors(): void {
    const generatedColors = generateThemeColors(this.colors.primary, this.mode);

    this.colors = {
      ...this.colors,
      ...generatedColors,
    };
  }

  // SAVE
  saveTheme(): void {
    if (!this.canSave) return;

    const savedTheme = this._customThemeService.save({
      ...(this.theme ? { id: this.theme.id } : {}),
      name: this.name,
      mode: this.mode,
      colors: this.colors,
    });

    if (!savedTheme) return;
    this.close.emit();
  }

  // CLOSE
  cancel(): void {
    this.close.emit();
  }
}
