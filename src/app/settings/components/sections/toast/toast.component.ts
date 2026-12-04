import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastSettings, ToastSettingsService } from '@settings/services/toast-settings.service';

@Component({
  selector: 'settings-toast',
  templateUrl: './toast.component.html',
  styleUrls: ['./toast.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastComponent {
  private readonly _toastSettings = inject(ToastSettingsService);

  readonly durations = Array.from({ length: 10 }, (_, index) => index + 1);
  readonly currentSettings$ = this._toastSettings.settings$;

  get currentSettings(): ToastSettings {
    return this._toastSettings.currentSettings;
  }

  selectDuration(seconds: number): void {
    this._toastSettings.setSettings({
      ...this.currentSettings,
      durationMode: 'custom',
      customDuration: seconds,
    });
  }

  selectDefault(): void {
    this._toastSettings.setSettings({
      ...this.currentSettings,
      durationMode: 'default',
    });
  }

  toggleAccumulative(enabled: boolean): void {
    this._toastSettings.setSettings({
      ...this.currentSettings,
      accumulative: enabled,
    });
  }
}
