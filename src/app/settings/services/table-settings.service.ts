import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

// Utils
import { DraftState } from '@settings/utils/draft-state';

export type TableViewMode = 'basic' | 'detailed';

const STORAGE_KEY = 'pref-table-view';

@Injectable({
  providedIn: 'root',
})
export class TableSettingsService {
  private readonly _draft = new DraftState<TableViewMode>(this.read(), mode => this.persist(mode));
  private readonly _mode$ = new BehaviorSubject<TableViewMode>(this._draft.value);

  readonly mode$ = this._mode$.asObservable();
  readonly dirty$ = this._draft.dirty$;

  constructor() {
    this._draft.value$.subscribe(mode => {
      this._mode$.next(mode);
    });
  }

  get currentMode(): TableViewMode {
    return this._draft.value;
  }

  // PREVIEW SETTINGS
  setMode(mode: TableViewMode): void {
    this._draft.set(mode);
  }

  // SAVE / DISCARD
  commitSettings(): void {
    this._draft.commit();
  }

  revertSettings(): void {
    this._draft.revert();
  }

  // PERSISTENCE
  private persist(mode: TableViewMode): void {
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Storage unavailable: keep settings in memory.
    }
  }

  private read(): TableViewMode {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'basic' ? 'basic' : 'detailed';
    } catch {
      return 'detailed';
    }
  }
}
