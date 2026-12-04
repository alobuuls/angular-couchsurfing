import { Injectable, inject } from '@angular/core';
import { combineLatest, map, distinctUntilChanged } from 'rxjs';

// Services
import { ThemeService } from '@core/services/theme.service';
import { LanguageService } from '@core/services/language.service';
import { MotionAnimationService } from '@settings/services/motion.animation.service';
import { TableSettingsService } from '@settings/services/table-settings.service';
import { ToastSettingsService } from '@settings/services/toast-settings.service';
import { MapSettingsService } from '@settings/services/map-settings.service';

@Injectable({
  providedIn: 'root',
})
export class SettingsDraftService {
  private readonly _theme = inject(ThemeService);
  private readonly _language = inject(LanguageService);
  private readonly _motion = inject(MotionAnimationService);
  private readonly _table = inject(TableSettingsService);
  private readonly _toast = inject(ToastSettingsService);
  private readonly _map = inject(MapSettingsService);

  readonly hasChanges$ = combineLatest([this._theme.dirty$, this._language.dirty$, this._motion.dirty$, this._table.dirty$, this._toast.dirty$, this._map.dirty$]).pipe(
    map(dirtyStates => dirtyStates.some(Boolean)),
    distinctUntilChanged()
  );

  save(): void {
    this._theme.commitSettings();
    this._language.commitSettings();
    this._motion.commitSettings();
    this._table.commitSettings();
    this._toast.commitSettings();
    this._map.commitSettings();
  }

  discard(): void {
    this._theme.revertSettings();
    this._language.revertSettings();
    this._motion.revertSettings();
    this._table.revertSettings();
    this._toast.revertSettings();
    this._map.revertSettings();
  }
}
