import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TableSettingsService, TableViewMode } from '@settings/services/table-settings.service';

@Component({
  selector: 'settings-table',
  templateUrl: './table.component.html',
  styleUrls: ['./table.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableComponent {
  private readonly _tableSettings = inject(TableSettingsService);

  readonly currentMode$ = this._tableSettings.mode$;

  readonly options: { value: TableViewMode; labelKey: string; descKey: string }[] = [
    {
      value: 'basic',
      labelKey: 'SETTINGS.TABLE.BASIC',
      descKey: 'SETTINGS.TABLE.BASIC_DESC',
    },
    {
      value: 'detailed',
      labelKey: 'SETTINGS.TABLE.DETAILED',
      descKey: 'SETTINGS.TABLE.DETAILED_DESC',
    },
  ];

  selectMode(mode: TableViewMode): void {
    this._tableSettings.setMode(mode);
  }
}
