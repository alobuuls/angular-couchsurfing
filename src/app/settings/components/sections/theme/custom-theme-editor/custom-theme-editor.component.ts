import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';

// Interfaces
import {
  CustomTheme,
  CustomThemeColors,
  CustomThemeMode,
  CustomThemeOverrides,
  MAX_THEME_NAME_LENGTH,
  THEME_OVERRIDABLE_KEYS,
  ThemeOverridableKey,
} from '@settings/interfaces/custom-theme.interface';

// Services
import { CustomThemeService } from '@settings/services/custom-theme.service';

// Utils
import { resolveThemeColors } from '@settings/utils/theme-color-generator';

@Component({
  selector: 'custom-theme-editor',
  templateUrl: './custom-theme-editor.component.html',
  styleUrls: ['./custom-theme-editor.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomThemeEditorComponent implements OnInit {
  @Input() theme: CustomTheme | null = null;
  @Output() saved = new EventEmitter<CustomTheme>();
  @Output() cancelled = new EventEmitter<void>();

  readonly keys = THEME_OVERRIDABLE_KEYS;
  readonly maxNameLength = MAX_THEME_NAME_LENGTH;
  readonly modes: { value: CustomThemeMode; icon: string; label: string }[] = [
    { value: 'light', icon: 'light_mode', label: 'SETTINGS.APPEARANCE.LIGHT' },
    { value: 'dark', icon: 'dark_mode', label: 'SETTINGS.APPEARANCE.DARK' },
  ];

  name = '';
  activeMode: CustomThemeMode = 'light';
  colors!: CustomThemeColors; // resolved palette of the active mode, computed once per change

  private overrides: CustomTheme['overrides'] = { light: {}, dark: {} };
  private readonly _themes = inject(CustomThemeService);

  ngOnInit(): void {
    if (this.theme) {
      this.name = this.theme.name;
      this.overrides = structuredClone(this.theme.overrides);
    }
    this.refresh();
  }

  get isNameTaken(): boolean {
    return this._themes.isNameTaken(this.name, this.theme?.id);
  }

  get canSave(): boolean {
    const name = this.name.trim();
    return !!name && name.length <= this.maxNameLength && !this.isNameTaken;
  }

  isOverridden(key: ThemeOverridableKey): boolean {
    return this.overrides[this.activeMode][key] !== undefined;
  }

  selectMode(mode: CustomThemeMode): void {
    this.activeMode = mode;
    this.refresh();
  }

  updateColor(key: ThemeOverridableKey, value: string): void {
    this.setModeOverrides({ ...this.overrides[this.activeMode], [key]: value });
  }

  resetColor(key: ThemeOverridableKey): void {
    const next = { ...this.overrides[this.activeMode] };
    delete next[key];
    this.setModeOverrides(next);
  }

  save(): void {
    if (!this.canSave) return;
    const saved = this._themes.save({ id: this.theme?.id, name: this.name, overrides: this.overrides });
    if (saved) this.saved.emit(saved);
  }

  cancel(): void {
    this.cancelled.emit();
  }

  private setModeOverrides(next: CustomThemeOverrides): void {
    this.overrides = { ...this.overrides, [this.activeMode]: next };
    this.refresh();
  }

  private refresh(): void {
    this.colors = resolveThemeColors({ overrides: this.overrides }, this.activeMode);
  }
}
