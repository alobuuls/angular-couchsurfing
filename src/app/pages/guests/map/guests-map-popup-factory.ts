import { Injectable, NgZone, inject } from '@angular/core';
import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';

import { getCountryLocation } from '@config/world';
import { GeonameService } from '@shared/services/geoname.service';
import type { IGuestTableMember } from '@interfaces/data-structure-api';
import { GUEST_GENDER_CONFIG, createElement, getGuestLocation, toCountryCode } from '@utils';

import type { LocationMode, MapArea } from '@type/guests-map.types';
import { CountryResolverService } from '@pages/guests/services/country-resolver.service';

/**
 * Builds popup content as real DOM nodes (no innerHTML, so remote names can't inject markup) and
 * wires its own click handlers. That removes the old "find the button after the popup opens" dance.
 *
 * Leaflet re-runs content functions on every open and on `popup.update()`, so these are meant to be
 * used as `bindPopup(() => factory.createX(...))` and language changes come for free.
 */
@Injectable()
export class GuestsMapPopupFactory {
  private readonly _router = inject(Router);
  private readonly _zone = inject(NgZone);
  private readonly _translate = inject(TranslateService);
  private readonly _geoname = inject(GeonameService);
  private readonly _resolver = inject(CountryResolverService);

  // COUNTRY / UK NATION
  createAreaPopup(area: MapArea, mode: LocationMode): HTMLElement {
    const isRegion = area.kind === 'region';

    // Flag + navigation use 'gb-sct'; the continent / region lookup uses the parent country.
    const code = isRegion ? `gb-${area.code}` : area.code;
    const name = isRegion ? this._translate.instant(`UK_REGIONS.${area.code}`) : this._resolver.localizedName(this._resolver.getCountry(area.code), area.code.toUpperCase());

    const location = getCountryLocation(toCountryCode(code));
    const region = location ? this._geoname.getRegionName(location.region) : '';
    const continent = location ? this._geoname.getContinentName(location.continent) : '';

    const root = createElement('div', 'country-popup');

    const flagWrapper = createElement('div', 'country-popup-code');
    const flag = createElement('span', this._resolver.flagClass(code));
    flag.setAttribute('role', 'img');
    flag.setAttribute('aria-label', name);
    flagWrapper.append(flag);

    root.append(
      createElement('div', 'country-popup-title', name),
      flagWrapper,
      createElement('div', 'country-popup-divider'),
      this.createRow('MAP.GUESTS', String(area.count)),
      this.createRow('MAP.REGION', region),
      this.createRow('MAP.CONTINENT', continent),
      this.createGuestsLink(area, code, mode)
    );

    return root;
  }

  private createRow(labelKey: string, value: string): HTMLElement {
    const row = createElement('div', 'country-popup-row');
    row.append(createElement('span', undefined, this._translate.instant(labelKey)), createElement('strong', undefined, value));
    return row;
  }

  private createGuestsLink(area: MapArea, code: string, mode: LocationMode): HTMLElement {
    const link = createElement('a', 'view-country-guests', this._translate.instant(area.count === 1 ? 'MAP.VIEW_GUEST' : 'MAP.VIEW_GUESTS'));
    link.setAttribute('role', 'button');
    link.tabIndex = 0;

    const open = () => this.openGuests(code, area, mode);
    link.addEventListener('click', open);
    link.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open();
      }
    });

    return link;
  }

  private openGuests(code: string, area: MapArea, mode: LocationMode): void {
    // Leaflet runs outside Angular: navigation must go back inside the zone.
    this._zone.run(() => {
      if (area.count === 1 && area.guestIds.length === 1) {
        void this._router.navigate(['/guests', area.guestIds[0]]);
        return;
      }

      // hometown mode filters by `country`; living-in mode filters by `livingIn`
      const filterParam = mode === 'livingIn' ? 'livingIn' : 'country';
      void this._router.navigate(['/guests'], { queryParams: { view: 'cards', [filterParam]: code } });
    });
  }

  // GUEST
  createGuestPopup(person: IGuestTableMember, mode: LocationMode): HTMLElement {
    const container = createElement('div', 'guest-map-popup');

    // Header: name, gender, rating
    const header = createElement('div', 'guest-map-popup-header');
    header.append(createElement('strong', 'guest-map-popup-name', person.fullName));

    const gender = GUEST_GENDER_CONFIG[person.gender];
    if (gender) {
      const genderIcon = createElement('span', 'material-symbols-outlined guest-map-popup-gender', gender.icon);
      genderIcon.style.color = gender.color;
      header.append(genderIcon);
    }

    const rating = createElement('div', 'guest-map-popup-rating');
    rating.append(createElement('span', undefined, String(person.rating)), createElement('span', 'material-symbols-outlined', 'star'));
    header.append(rating);
    container.append(header);

    // Hometown or current residence, depending on the map mode
    const place = getGuestLocation(person, mode);
    const countryCode = place?.code;
    const countryName = this._resolver.localizedName(this._resolver.getCountry(countryCode ? toCountryCode(countryCode.trim().toLowerCase()) : undefined));

    const flag = createElement('span', this._resolver.flagClass(countryCode));
    if (countryName) {
      flag.title = countryName;
      flag.setAttribute('aria-label', countryName);
    }

    const hometown = createElement('div', 'guest-map-popup-location');
    hometown.title = this._translate.instant(mode === 'livingIn' ? 'MAP.LIVING_IN' : 'MAP.HOMETOWN');
    hometown.append(flag);

    const location = [place?.city, place?.state].filter(Boolean).join(', ');
    if (location) hometown.append(document.createTextNode(` ${location}`));
    container.append(hometown);

    // Age
    const age = person.age?.ageWhenVisited;

    if (typeof age === 'number' && Number.isFinite(age)) {
      const text = this._translate.instant('MAP.AGE_YEARS', { age });
      container.append(this.createInfoItem('cake', text === 'MAP.AGE_YEARS' ? String(age) : text));
    }

    // View guest
    const button = createElement('button', 'guest-map-popup-btn', this._translate.instant('MAP.VIEW_GUEST'));
    button.type = 'button';
    button.disabled = !person.guestId;
    button.addEventListener('click', () => {
      if (!person.guestId) return;
      this._zone.run(() => void this._router.navigate(['/guests', person.guestId]));
    });
    container.append(button);

    return container;
  }

  private createInfoItem(icon: string, value: string): HTMLElement {
    const item = createElement('div', 'guest-map-popup-info-item');
    item.append(createElement('span', 'material-symbols-outlined', icon), createElement('span', undefined, value));
    return item;
  }
}
