import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { map, pairwise } from 'rxjs';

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
  // Only low and medium have an editable upper limit.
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

  thresholdErrors: Partial<Record<keyof MapColorThresholds, string>> = {};

  readonly levels: readonly Level[] = [
    { key: 'low', title: 'SETTINGS.MAP.LOW', description: 'SETTINGS.MAP.LOW_DESCRIPTION', threshold: 'low' },
    { key: 'medium', title: 'SETTINGS.MAP.MEDIUM', description: 'SETTINGS.MAP.MEDIUM_DESCRIPTION', threshold: 'medium' },
    { key: 'high', title: 'SETTINGS.MAP.HIGH', description: 'SETTINGS.MAP.HIGH_DESCRIPTION', threshold: 'high' },
    { key: 'winner', title: 'SETTINGS.MAP.WINNER', description: 'SETTINGS.MAP.WINNER_DESCRIPTION' },
  ];

  private readonly _mapSettings = inject(MapSettingsService);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  // Clear outdated validation errors when map settings change.
  // pairwise() provides the previous and current values for comparison.
  // takeUntilDestroyed() automatically unsubscribes when the component is destroyed.
  constructor() {
    this._mapSettings.settings$.pipe(pairwise(), takeUntilDestroyed(this._destroyRef)).subscribe(([previous, current]) => {
      if (JSON.stringify(previous) !== JSON.stringify(current)) {
        this.clearThresholdErrors();
      }
    });
  }

  private validateThreshold(key: keyof MapColorThresholds, value: number, current: MapColorThresholds): string | null {
    if (!Number.isInteger(value) || value < 1 || value > this.maxThreshold) {
      return 'SETTINGS.MAP.ERROR_INVALID_RANGE';
    }

    const validations: Record<keyof MapColorThresholds, { condition: boolean; error: string }[]> = {
      low: [{ condition: value >= current.medium, error: 'SETTINGS.MAP.ERROR_LOW' }],
      medium: [
        { condition: value <= current.low, error: 'SETTINGS.MAP.ERROR_MEDIUM_LOW' },
        { condition: value >= current.high, error: 'SETTINGS.MAP.ERROR_MEDIUM_HIGH' },
      ],
      high: [{ condition: value <= current.medium, error: 'SETTINGS.MAP.ERROR_HIGH' }],
    };

    return validations[key].find(rule => rule.condition)?.error ?? null;
  }

  // Computed once per settings change, not on every change detection.
  readonly vm$ = this._mapSettings.settings$.pipe(
    map(({ thresholds, colors, markerColor }) => {
      const palette = readMapPalette(this._host, colors);
      const surface = getComputedStyle(this._host).getPropertyValue('--color-surface').trim() || '#ffffff';
      const swatch = (key: MapColorKey) => ({
        css: palette[key],
        hex: cssColorToHex(palette[key], surface),
      });

      // Use the theme accent color when no custom marker color is selected.
      const markerCss = markerColor ?? (getComputedStyle(this._host).getPropertyValue('--color-accent').trim() || '#e5bd63');

      return {
        thresholds,
        colors: {
          low: swatch('low'),
          medium: swatch('medium'),
          high: swatch('high'),
          winner: swatch('winner'),
        },
        markerColor: {
          css: markerCss,
          hex: cssColorToHex(markerCss, surface),
        },
      };
    })
  );

  updateThreshold(key: keyof MapColorThresholds, input: HTMLInputElement): void {
    const current = this._mapSettings.currentThresholds;
    const value = Number(input.value);
    const error = this.validateThreshold(key, value, current);

    if (error) {
      this.thresholdErrors[key] = error;
      return;
    }

    delete this.thresholdErrors[key];

    const updated: MapColorThresholds = {
      ...current,
      [key]: value,
    };

    if (this._mapSettings.setThresholds(updated)) {
      this.refreshThresholdErrors(updated);
    }
  }

  private refreshThresholdErrors(thresholds: MapColorThresholds): void {
    const keys: (keyof MapColorThresholds)[] = ['low', 'medium', 'high'];

    keys.forEach(key => {
      const error = this.validateThreshold(key, thresholds[key], thresholds);

      if (error) {
        this.thresholdErrors[key] = error;
      } else {
        delete this.thresholdErrors[key];
      }
    });
  }

  clearThresholdErrors(): void {
    this.thresholdErrors = {};
  }

  updateColor(key: MapColorKey, input: HTMLInputElement): void {
    this._mapSettings.setColor(key, input.value);
  }

  updateMarkerColor(input: HTMLInputElement): void {
    this._mapSettings.setMarkerColor(input.value);
  }

  resetSettings(): void {
    this._mapSettings.resetSettings();
  }
}
