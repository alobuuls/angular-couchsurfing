import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MapColorThresholds, MapSettingsService } from '@settings/services/map-settings.service';

@Component({
  selector: 'settings-map',
  templateUrl: './map.component.html',
  styleUrls: ['./map.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapComponent {
  private readonly _mapSettings = inject(MapSettingsService);

  get currentThresholds(): MapColorThresholds {
    return this._mapSettings.currentThresholds;
  }

  updateThreshold(key: keyof MapColorThresholds, input: HTMLInputElement): void {
    const value = Number(input.value);
    const isValid = Number.isInteger(value) && (key === 'low' ? value >= 1 && value < this.currentThresholds.medium : value > this.currentThresholds.low);

    if (!isValid) {
      input.value = String(this.currentThresholds[key]);
      return;
    }

    this._mapSettings.setThresholds({
      ...this.currentThresholds,
      [key]: value,
    });
  }
}
