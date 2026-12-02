import { Component, DestroyRef, EventEmitter, Inject, inject, Input, OnInit, Output } from '@angular/core';
import { PageEvent } from '@angular/material/paginator';
import { Sort } from '@angular/material/sort';

// Interfaces
import { IGuestListItem, IApiCsPag } from '@interfaces/guests.interface';
import { IGuestTableRow } from '@interfaces/data-structure-api';
import { Continents } from '@type/word.types';

// Services
import { FormatService } from '@shared/services/format.service';
import { GeonameService } from '@shared/services/geoname.service';

// Helpers
import { isGroup } from '@utils';
import { getGuestDetailRoute } from '@utils';
import { GuestsNavigationService } from '@pages/guests/services/guests-navigation.service';
import { TableSettingsService, TableViewMode } from '@settings/services/table-settings.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'guests-table',
  templateUrl: './guests-table.component.html',
  styleUrls: ['./guests-table.component.css'],
})
export class GuestsTableComponent implements OnInit {
  _format = inject(FormatService);
  csUrl: string = 'https://www.couchsurfing.com/c/users/';

  @Input() pagination?: IApiCsPag;

  @Input() offset = 0;

  private _data: IGuestTableRow[] = [];
  private readonly _geoname = inject(GeonameService);
  private _nav = inject(GuestsNavigationService);

  @Input() set data(value: IGuestTableRow[]) {
    this._data = value ?? [];
  }

  get data(): IGuestTableRow[] {
    return this._data;
  }

  @Output() remove = new EventEmitter<IGuestListItem>();

  @Output() page = new EventEmitter<PageEvent>();
  @Output() sort = new EventEmitter<Sort>();

  private readonly _tableSettings = inject(TableSettingsService);
  private readonly _destroyRef = inject(DestroyRef);

  private readonly _allColumns: string[] = [
    'no',
    'hangOut',
    'nights',
    'gender',
    'birth_date',
    'fullName',
    'continent',
    'hometownCode',
    'livingInCode',
    'visitedDate',
    'rating',
    'actions',
  ];

  displayedColumns: string[] = [...this._allColumns];

  ngOnInit(): void {
    this._tableSettings.mode$.pipe(takeUntilDestroyed(this._destroyRef)).subscribe(mode => {
      this.updateDisplayedColumns(mode);
    });
  }

  getContinentName(continent: Continents): string {
    return this._geoname.getContinentName(continent);
  }

  getEditRoute(guest: IGuestListItem): string[] {
    if (isGroup(guest)) return ['/guests/groups', guest.groupId, 'edit'];
    return ['/guests', guest.guestId, 'edit'];
  }

  trackByIndexPhone(index: number): number {
    return index;
  }

  trackByIndexAge(index: number): number {
    return index;
  }

  private updateDisplayedColumns(mode: TableViewMode): void {
    const hiddenColumns = ['hangOut', 'livingInCode', 'rating'];
    this.displayedColumns = mode === 'basic' ? this._allColumns.filter(column => !hiddenColumns.includes(column)) : [...this._allColumns];
  }

  // View guest details
  async navigateToDetail(guest: IGuestListItem): Promise<void> {
    await this._nav.toDetail(getGuestDetailRoute(guest));
  }
}
