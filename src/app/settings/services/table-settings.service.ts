import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type TableViewMode = 'basic' | 'detailed';

const STORAGE_KEY = 'pref-table-view';

@Injectable({
  providedIn: 'root',
})
export class TableSettingsService {
  private readonly _mode$ = new BehaviorSubject<TableViewMode>(this.read());
  readonly mode$ = this._mode$.asObservable();

  get currentMode(): TableViewMode {
    return this._mode$.value;
  }

  setMode(mode: TableViewMode): void {
    localStorage.setItem(STORAGE_KEY, mode);
    this._mode$.next(mode);
  }

  private read(): TableViewMode {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'basic' ? 'basic' : 'detailed';
  }
}
