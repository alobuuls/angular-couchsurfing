import { Injectable, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

import { WORLD, COUNTRY_NAME_ALIASES } from '@config/world';
import { LanguageService } from '@core/services/language.service';
import type { ICountry } from '@type/word.types';

import type { CountryMatch, FeatureLike } from '@type/guests-map.types';
import { isUkRegionKey, normalizeText } from '@utils';

const ISO2_KEYS = ['ISO_A2', 'ISO_A2_EH', 'ISO2', 'iso_a2', 'iso_a2_eh', 'ISO3166-1-Alpha-2'];
const NAME_KEYS = ['name', 'ADMIN', 'NAME_EN', 'NAME', 'name_en', 'admin'];

/**
 * Single place that knows how to map a GeoJSON feature (or an ISO code) to our WORLD config.
 * Lookups are built once and results are memoized per feature object.
 */
@Injectable({ providedIn: 'root' })
export class CountryResolverService {
  private readonly _language = inject(LanguageService);
  private readonly _translate = inject(TranslateService);

  private readonly byIso2 = new Map<string, ICountry>();
  private readonly byName = new Map<string, ICountry>();
  private readonly iso2ByCountry = new Map<ICountry, string>();
  private readonly featureCache = new WeakMap<object, CountryMatch>();

  constructor() {
    for (const [code, country] of Object.entries(WORLD) as [string, ICountry][]) {
      const iso2 = code.toLowerCase().trim();

      this.byIso2.set(iso2, country);
      this.iso2ByCountry.set(country, iso2);

      if (country.name?.en) this.byName.set(normalizeText(country.name.en), country);
    }
  }

  isKnownCountry(iso2: string): boolean {
    return this.byIso2.has(iso2);
  }

  getCountry(code: string | null | undefined): ICountry | undefined {
    return code ? this.byIso2.get(code.toLowerCase().trim()) : undefined;
  }

  fromFeature(feature: FeatureLike): CountryMatch {
    const cached = this.featureCache.get(feature);
    if (cached) return cached;

    const match = this.resolve(feature.properties ?? {});
    this.featureCache.set(feature, match);
    return match;
  }

  /** flag-icons class. Supports UK nations ('gb-sct'...). */
  flagClass(code?: string | null): string {
    if (!code) return 'fi fi-xx';

    const key = code.trim().toLowerCase();
    return this.byIso2.has(key) || isUkRegionKey(key) ? `fi fi-${key}` : 'fi fi-xx';
  }

  localizedName(country: ICountry | undefined, fallback = ''): string {
    return country?.name[this._language.currentLanguage] ?? country?.name.en ?? fallback;
  }

  /** Name for a GeoJSON feature: our translation first, then whatever the GeoJSON says. */
  featureName(match: CountryMatch, properties?: Record<string, any> | null): string {
    return (
      this.localizedName(match.country) ||
      properties?.['name'] ||
      properties?.['ADMIN'] ||
      properties?.['NAME_EN'] ||
      properties?.['NAME'] ||
      this._translate.instant('MAP.UNKNOWN_COUNTRY')
    );
  }

  private resolve(properties: Record<string, any>): CountryMatch {
    // 1. ISO2 properties
    for (const key of ISO2_KEYS) {
      const code = String(properties[key] ?? '')
        .toLowerCase()
        .trim();
      if (code.length !== 2) continue; // also discards '-99'

      const country = this.byIso2.get(code);
      if (country) return { iso2: code, country };
    }

    const names = NAME_KEYS.map(key => properties[key])
      .filter(Boolean)
      .map(value => normalizeText(String(value)));

    // 2. Exact name
    for (const name of names) {
      const country = this.byName.get(name);
      if (country) return { iso2: this.iso2ByCountry.get(country) ?? '', country };
    }

    // 3. Name aliases
    for (const name of names) {
      const alias = COUNTRY_NAME_ALIASES[name];
      const country = alias ? this.byIso2.get(alias) : undefined;
      if (country) return { iso2: alias, country };
    }

    return { iso2: '' };
  }
}
