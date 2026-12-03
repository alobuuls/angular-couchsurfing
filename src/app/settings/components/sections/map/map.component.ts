import { ChangeDetectionStrategy, Component, ElementRef, inject } from '@angular/core';
import { map } from 'rxjs';

// Services
import { MapSettingsService, MAX_GUESTS_THRESHOLD } from '@settings/services/map-settings.service';

// Interfaces
import { MapColorKey, MapColorThresholds } from '@settings/interfaces/map-settings.interface';

// Constants
import { readMapPalette } from '@config/map/guests-map-palette';

// Utils
import { cssColorToHex } from '@utils';

interface Level {
  key: MapColorKey;
  title: string;
  description: string;
  // only low and medium have an editable upper limit
  threshold?: keyof MapColorThresholds;
}

@Component({
  selector: 'settings-map',
  templateUrl: './map.component.html',
  styleUrls: ['./map.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapComponent {
  readonly maxThreshold = MAX_GUESTS_THRESHOLD;

  readonly levels: readonly Level[] = [
    { key: 'low', title: 'SETTINGS.MAP.LOW', description: 'SETTINGS.MAP.LOW_DESCRIPTION', threshold: 'low' },
    { key: 'medium', title: 'SETTINGS.MAP.MEDIUM', description: 'SETTINGS.MAP.MEDIUM_DESCRIPTION', threshold: 'medium' },
    { key: 'high', title: 'SETTINGS.MAP.HIGH', description: 'SETTINGS.MAP.HIGH_DESCRIPTION' },
    { key: 'winner', title: 'SETTINGS.MAP.WINNER', description: 'SETTINGS.MAP.WINNER_DESCRIPTION' },
  ];

  private readonly _mapSettings = inject(MapSettingsService);
  private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  // Computed once per settings change, not on every change detection.
  readonly vm$ = this._mapSettings.settings$.pipe(
    map(({ thresholds, colors }) => {
      const palette = readMapPalette(this._host, colors);
      const surface = getComputedStyle(this._host).getPropertyValue('--color-surface').trim() || '#ffffff';
      const swatch = (key: MapColorKey) => ({ css: palette[key], hex: cssColorToHex(palette[key], surface) });

      return {
        thresholds,
        colors: { low: swatch('low'), medium: swatch('medium'), high: swatch('high'), winner: swatch('winner') },
      };
    })
  );

  updateThreshold(key: keyof MapColorThresholds, input: HTMLInputElement): void {
    const applied = this._mapSettings.setThresholds({ ...this._mapSettings.currentThresholds, [key]: Number(input.value) });
    if (!applied) input.value = String(this._mapSettings.currentThresholds[key]);
  }

  updateColor(key: MapColorKey, input: HTMLInputElement): void {
    this._mapSettings.setColor(key, input.value);
  }

  resetSettings(): void {
    this._mapSettings.resetSettings();
  }
}
