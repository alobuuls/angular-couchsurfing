import { Component, DestroyRef, ElementRef, Input, NgZone, OnChanges, OnDestroy, OnInit, SimpleChanges, ViewChild, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslateService } from '@ngx-translate/core';
import * as L from 'leaflet';
import type { FeatureCollection } from 'geojson';

// Services
import { MapService } from '@shared/services/map.service';
import { GeonameService } from '@shared/services/geoname.service';

// Interfaces / types
import type { IGuestTableRow } from '@interfaces/data-structure-api';
import type { IWorldGeoJson } from '@interfaces/map-interface';
import type { Continents } from '@type/word.types';

// Local
import {
  AREA_POPUP_OPTIONS,
  COUNTRY_COLOR_THRESHOLDS,
  GUEST_MARKER_ICON,
  GUEST_POPUP_OPTIONS,
  MAP_INITIAL_VIEW,
  MAP_OPTIONS,
  TILE_OPTIONS,
  TOOLTIP_OPTIONS,
  getTileUrl,
} from '@config/map/guests-map.constants';
import { DEFAULT_PALETTE, isDarkTheme, readMapPalette } from '@config/map/guests-map-palette';
import type { ContinentProgress, CountryMatch, FeatureLike, GuestMapStats, LocationMode, MapArea, MapPalette } from '@type/guests-map.types';
import { EMPTY_STATS, buildGuestMapStats, buildProgress, createElement, getGuestLocation } from '@utils';
import { CountryResolverService } from '@pages/guests/services/country-resolver.service';
import { GuestsMapGeometryService } from '@pages/guests/services/guests-maps-geometry.service';
import { GuestsMapPopupFactory } from '@pages/guests/map/guests-map-popup-factory';
import { MapSettingsService } from '@settings/services/map-settings.service';

@Component({
  providers: [MapService, GuestsMapGeometryService, GuestsMapPopupFactory],
  selector: 'guests-map',
  templateUrl: './guests-map.component.html',
  styleUrls: ['./guests-map.component.css'],
})
export class GuestsMapComponent implements OnInit, OnChanges, OnDestroy {
  @Input() data: IGuestTableRow[] = [];

  /** 'hometown' (default) or 'livingIn'. Drives colors, counts, progress bars and markers. */
  locationMode: LocationMode = 'hometown';

  readonly progressBars: Continents[] = ['global', 'america', 'europe', 'asia', 'africa', 'oceania'];

  private readonly destroyRef = inject(DestroyRef);
  private readonly _zone = inject(NgZone);
  private readonly _translate = inject(TranslateService);
  private readonly _geoname = inject(GeonameService);
  private readonly _mapService = inject(MapService);
  private readonly _resolver = inject(CountryResolverService);
  private readonly _geometry = inject(GuestsMapGeometryService);
  private readonly _popups = inject(GuestsMapPopupFactory);
  private readonly _mapSettings = inject(MapSettingsService);

  // Data derived from `data`
  private stats: GuestMapStats = EMPTY_STATS;
  private progress: Record<string, ContinentProgress> = {};

  // GeoJSON
  private worldGeoJson?: IWorldGeoJson;
  private adminRegionsSettled = false;

  // Leaflet
  private mapContainer?: HTMLDivElement;
  private map?: L.Map;
  private tileLayer?: L.TileLayer;
  private countriesLayer?: L.GeoJSON;
  private regionsLayer?: L.GeoJSON;
  private markersLayer?: L.LayerGroup;
  private areaPopup?: L.Popup;
  private openPopup?: L.Popup;

  private resizeObserver?: ResizeObserver;
  private themeObserver?: MutationObserver;

  private palette: MapPalette = DEFAULT_PALETTE;
  private isDark?: boolean;
  private selectedCountry = '';

  @ViewChild('mapCtn')
  set mapCtn(element: ElementRef<HTMLDivElement> | undefined) {
    const container = element?.nativeElement;
    if (container === this.mapContainer) return;

    // The container was replaced (e.g. *ngIf): the old map would be bound to a detached node.
    this.destroyMap();
    this.mapContainer = container;
    this.tryInitMap();
  }

  // LIFECYCLE
  ngOnInit(): void {
    this.refreshStats();
    this.loadGeoData();

    this._mapSettings.settings$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this._zone.runOutsideAngular(() => {
        this.updatePalette();
        this.refreshStyles();
        this.updateMarkerColor();
      });
    });

    this._translate.onLangChange.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.openPopup?.update());
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['data'] || changes['data'].firstChange) return;

    this.refreshStats();

    // Leaflet registers DOM listeners: keep it outside Angular so mouse moves don't trigger change detection.
    this._zone.runOutsideAngular(() => {
      this.refreshStyles();
      this.renderGuestMarkers();
      this.openPopup?.update();
    });
  }

  ngOnDestroy(): void {
    this.destroyMap();
    this.mapContainer = undefined;
    this.worldGeoJson = undefined;
  }

  // TEMPLATE API (kept as-is so the template doesn't change; values are precomputed)
  visitedCount(continent: Continents | 'global'): number {
    return this.progress[continent]?.visited ?? 0;
  }

  totalCount(continent: Continents | 'global'): number {
    return this.progress[continent]?.total ?? 0;
  }

  visitedPercentage(continent: Continents | 'global'): number {
    return this.progress[continent]?.percentage ?? 0;
  }

  getContinentName(continent: Continents): string {
    return this._geoname.getContinentName(continent);
  }

  get isLivingInMode(): boolean {
    return this.locationMode === 'livingIn';
  }

  /** Translation key of the button tooltip: it names the mode you will switch TO. */
  get toggleLocationTooltip(): string {
    return this.isLivingInMode ? 'MAP.SHOW_BY_HOMETOWN' : 'MAP.SHOW_BY_LIVING_IN';
  }

  toggleLocationMode(): void {
    this.setLocationMode(this.isLivingInMode ? 'hometown' : 'livingIn');
  }

  setLocationMode(mode: LocationMode): void {
    if (mode === this.locationMode) return;

    this.locationMode = mode;
    this.refreshStats();

    this._zone.runOutsideAngular(() => {
      this.map?.closePopup(); // also clears the selected country via 'popupclose'
      this.refreshStyles();
      this.renderGuestMarkers();
    });
  }

  // DATA
  private refreshStats(): void {
    this.stats = buildGuestMapStats(this.data, this.locationMode, code => this._resolver.isKnownCountry(code));
    this.progress = buildProgress(this.stats.counts);
  }

  private loadGeoData(): void {
    this._mapService
      .getWorldMap()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: geoJson => {
          this.worldGeoJson = geoJson;
          this._geometry.setWorld(geoJson);
          this.tryInitMap();
        },
        error: error => console.error('Error loading world GeoJSON:', error),
      });

    this._mapService
      .getAdminRegionsMap()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: geoJson => {
          this._geometry.setAdminRegions(geoJson);
          this.onAdminRegionsSettled();
        },
        error: error => {
          console.error('Error loading Natural Earth ADM1:', error);
          // Markers can still be placed inside country polygons.
          this.onAdminRegionsSettled();
        },
      });
  }

  private onAdminRegionsSettled(): void {
    this.adminRegionsSettled = true;

    this._zone.runOutsideAngular(() => {
      this.renderRegionsLayer();
      this.renderGuestMarkers();
    });
  }

  // MAP LIFECYCLE
  private tryInitMap(): void {
    const container = this.mapContainer;
    if (this.map || !container || !this.worldGeoJson) return;

    this._zone.runOutsideAngular(() => {
      const map = L.map(container, MAP_OPTIONS).setView(MAP_INITIAL_VIEW.center, MAP_INITIAL_VIEW.zoom);

      this.map = map;
      this.markersLayer = L.layerGroup().addTo(map);

      this.syncTheme();
      this.updateMarkerColor();

      this.renderCountriesLayer();
      this.renderRegionsLayer();
      this.renderGuestMarkers();

      this.bindMapEvents(map);
      this.observeResize(container);
      this.observeTheme();
    });
  }

  private destroyMap(): void {
    this.resizeObserver?.disconnect();
    this.themeObserver?.disconnect();
    this.map?.remove(); // also removes every layer and listener

    this.resizeObserver = undefined;
    this.themeObserver = undefined;
    this.map = undefined;
    this.tileLayer = undefined;
    this.countriesLayer = undefined;
    this.regionsLayer = undefined;
    this.markersLayer = undefined;
    this.areaPopup = undefined;
    this.openPopup = undefined;
    this.isDark = undefined;
    this.selectedCountry = '';
  }

  private bindMapEvents(map: L.Map): void {
    map.on('popupopen', (event: L.PopupEvent) => (this.openPopup = event.popup));

    map.on('popupclose', (event: L.PopupEvent) => {
      if (this.openPopup === event.popup) this.openPopup = undefined;

      // Remove the selected country highlight when its popup closes.
      if (event.popup === this.areaPopup && this.selectedCountry) {
        this.selectedCountry = '';
        this.refreshCountryStyles();
      }
    });
  }

  // ResizeObserver fires once on observe(), so the old rAF + setTimeout(invalidateSize) calls are not needed.
  private observeResize(container: HTMLElement): void {
    this.resizeObserver?.disconnect();
    this.resizeObserver = new ResizeObserver(() => this.map?.invalidateSize({ animate: false }));
    this.resizeObserver.observe(container);
  }

  // THEME
  private observeTheme(): void {
    const options = { attributes: true, attributeFilter: ['class'] };

    this.themeObserver?.disconnect();
    this.themeObserver = new MutationObserver(() => this.syncTheme());
    this.themeObserver.observe(document.documentElement, options);
    this.themeObserver.observe(document.body, options);
  }

  private updatePalette(): boolean {
    if (!this.mapContainer) return false;

    const next = readMapPalette(this.mapContainer, this._mapSettings.currentSettings.colors);
    const changed = (Object.keys(next) as (keyof MapPalette)[]).some(key => next[key] !== this.palette[key]);

    this.palette = next;
    return changed;
  }

  private syncTheme(): void {
    if (!this.map || !this.mapContainer) return;

    const isDark = isDarkTheme();

    if (!this.tileLayer) {
      this.tileLayer = L.tileLayer(getTileUrl(isDark), TILE_OPTIONS).addTo(this.map);
    } else if (isDark !== this.isDark) {
      this.tileLayer.setUrl(getTileUrl(isDark)); // no need to destroy and recreate the layer
    }
    this.isDark = isDark;

    if (this.updatePalette()) this.refreshStyles();
  }

  // COUNTRIES LAYER
  private renderCountriesLayer(): void {
    if (!this.map || !this.worldGeoJson) return;

    this.countriesLayer?.remove();
    this.countriesLayer = L.geoJSON(this.worldGeoJson as unknown as FeatureCollection, {
      style: feature => this.countryStyle(feature),
      onEachFeature: (feature, layer) => this.bindCountryLayer(feature, layer),
    }).addTo(this.map);
  }

  private bindCountryLayer(feature: FeatureLike, layer: L.Layer): void {
    const match = this._resolver.fromFeature(feature);

    layer.bindTooltip(() => this.createTooltip(this._resolver.featureName(match, feature.properties)), TOOLTIP_OPTIONS);

    layer.on({
      mouseover: event => {
        const target = event.target as L.Path;
        target.setStyle({ weight: 1.5, color: this.palette.hoverStroke, fillColor: this.palette.hoverFill, fillOpacity: 0.45 });
        target.bringToFront();
      },
      mouseout: event => this.countriesLayer?.resetStyle(event.target),
      click: event => this.selectCountry(match, event.latlng),
    });
  }

  private selectCountry({ iso2, country }: CountryMatch, latlng: L.LatLng): void {
    // Only countries with guests can be selected.
    if (!iso2 || !country || !(this.stats.counts[iso2] > 0)) return;

    // Open first: it closes the previous popup, whose 'popupclose' clears the previous selection.
    this.openAreaPopup(latlng, 'country', iso2);
    this.selectedCountry = iso2;
    this.refreshCountryStyles();
  }

  private countryStyle(feature?: FeatureLike): L.PathOptions {
    const iso2 = feature ? this._resolver.fromFeature(feature).iso2 : '';
    const count = this.stats.counts[iso2] ?? 0;
    const p = this.palette;

    if (iso2 && iso2 === this.selectedCountry) {
      return { color: p.selectedStroke, weight: 2, opacity: 1, fillColor: p.selectedFill, fillOpacity: 0.95 };
    }

    if (iso2 && iso2 === this.stats.topCountry && count > 0) {
      return { color: p.border, weight: 1.5, opacity: 1, fillColor: p.winner, fillOpacity: 0.75 };
    }

    if (count === 0) {
      return { color: p.border, weight: 0.7, opacity: 0.8, fillColor: p.empty, fillOpacity: 0.55 };
    }

    return { color: p.border, weight: 0.7, opacity: 1, fillColor: this.countryColor(count), fillOpacity: 0.85 };
  }

  private countryColor(count: number): string {
    const { low, medium } = this._mapSettings.currentThresholds;
    if (count <= low) return this.palette.low;
    if (count <= medium) return this.palette.medium;
    return this.palette.high;
  }

  // UK NATIONS LAYER
  private renderRegionsLayer(): void {
    if (!this.map) return;

    this.regionsLayer?.remove();
    this.regionsLayer = undefined;

    const features = this._geometry.getUkNationFeatures();
    if (!features.length) return;

    this.regionsLayer = L.geoJSON({ type: 'FeatureCollection', features } as FeatureCollection, {
      style: feature => this.regionStyle(feature),
      onEachFeature: (feature, layer) => this.bindRegionLayer(feature, layer),
    }).addTo(this.map);
  }

  private bindRegionLayer(feature: FeatureLike, layer: L.Layer): void {
    const code = this.getRegionCode(feature);
    if (!code) return;

    layer.bindTooltip(() => this.createTooltip(this._translate.instant(`UK_REGIONS.${code}`)), TOOLTIP_OPTIONS);

    layer.on({
      mouseover: event => {
        const target = event.target as L.Path;
        target.setStyle({ weight: 2, color: this.palette.border, fillOpacity: (this.stats.counts[`gb-${code}`] ?? 0) > 0 ? 0.95 : 0.45 });
        target.bringToFront();
      },
      mouseout: event => this.regionsLayer?.resetStyle(event.target),
      click: event => {
        if (!(this.stats.counts[`gb-${code}`] > 0)) return;
        this.openAreaPopup(event.latlng, 'region', code);
      },
    });
  }

  private regionStyle(feature?: FeatureLike): L.PathOptions {
    const code = feature ? this.getRegionCode(feature) : '';
    const count = this.stats.counts[`gb-${code}`] ?? 0;
    const p = this.palette;

    return {
      color: p.border,
      weight: count > 0 ? 1.5 : 0.7,
      opacity: 1,
      fillColor: count > 0 ? this.countryColor(count) : p.empty,
      fillOpacity: count > 0 ? 0.85 : 0.55,
    };
  }

  private getRegionCode(feature: FeatureLike): string {
    return String(feature.properties?.['regionCode'] ?? '');
  }

  // STYLE REFRESH
  private refreshStyles(): void {
    this.refreshCountryStyles();
    this.refreshRegionStyles();
  }

  private refreshCountryStyles(): void {
    this.countriesLayer?.setStyle(feature => this.countryStyle(feature));
  }

  private refreshRegionStyles(): void {
    this.regionsLayer?.setStyle(feature => this.regionStyle(feature));
  }

  // POPUPS
  /**
   * A single shared popup for countries and UK nations. Its content is a function, so it is rebuilt
   * from the *current* stats and language every time it opens or `update()` is called.
   */
  private openAreaPopup(latlng: L.LatLng, kind: MapArea['kind'], code: string): void {
    if (!this.map) return;

    this.areaPopup ??= L.popup(AREA_POPUP_OPTIONS);
    this.areaPopup
      .setLatLng(latlng)
      .setContent(() => this._popups.createAreaPopup(this.buildArea(kind, code), this.locationMode))
      .openOn(this.map);
  }

  private buildArea(kind: MapArea['kind'], code: string): MapArea {
    const key = kind === 'region' ? `gb-${code}` : code;

    return {
      kind,
      code,
      count: this.stats.counts[key] ?? 0,
      guestIds: this.stats.guestIdsByArea[key] ?? [],
    };
  }

  // Tooltip content as a node (not an HTML string): names come from remote GeoJSON.
  private createTooltip(text: string): HTMLElement {
    return createElement('strong', undefined, text);
  }

  // GUEST MARKERS
  private renderGuestMarkers(): void {
    // Wait for ADM1 (or its failure) so markers don't jump from country to hometown polygons.
    if (!this.map || !this.markersLayer || !this.adminRegionsSettled) return;

    const layer = this.markersLayer;
    layer.clearLayers();

    const processed = new Set<string>();

    for (const row of this.data) {
      for (const person of row.people ?? []) {
        const { guestId } = person;
        const location = getGuestLocation(person, this.locationMode);
        const countryCode = location?.code;
        const stateName = location?.state;

        // Skip guests without location data or already processed.
        if (!guestId || !countryCode || !stateName || processed.has(guestId)) continue;
        processed.add(guestId);

        const coordinates = this._geometry.getGuestCoordinates(countryCode, stateName, guestId);
        if (!coordinates) continue;

        L.marker(coordinates, { title: person.fullName, icon: GUEST_MARKER_ICON })
          .bindPopup(() => this._popups.createGuestPopup(person, this.locationMode), GUEST_POPUP_OPTIONS)
          .addTo(layer);
      }
    }
  }

  private updateMarkerColor(): void {
    const color = this._mapSettings.currentSettings.markerColor;

    this.mapContainer?.style.setProperty('--guest-marker-color', color ?? 'var(--color-accent)');
  }
}
