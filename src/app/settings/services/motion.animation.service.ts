import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { DraftState } from '@settings/utils/draft-state';

export type MotionPref = 'default' | 'enabled' | 'disabled';

const STORAGE_KEY = 'pref-motion';

@Injectable({ providedIn: 'root' })
export class MotionAnimationService {
  private readonly _draft = new DraftState<MotionPref>(this.read(), pref => this.persist(pref));
  private readonly _pref$ = new BehaviorSubject<MotionPref>(this._draft.value);

  readonly pref$ = this._pref$.asObservable();
  readonly dirty$ = this._draft.dirty$;

  constructor() {
    this.apply(this._draft.value);

    this._draft.value$.subscribe(pref => {
      this._pref$.next(pref);
      this.apply(pref);
    });
  }

  get current(): MotionPref {
    return this._draft.value;
  }

  get reduced(): boolean {
    const pref = this._draft.value;
    if (pref === 'disabled') return true;
    if (pref === 'enabled') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  // PREVIEW SETTINGS
  set(pref: MotionPref): void {
    this._draft.set(pref);
  }

  // SAVE / DISCARD
  commitSettings(): void {
    this._draft.commit();
  }

  revertSettings(): void {
    this._draft.revert();
  }

  // PERSISTENCE
  private persist(pref: MotionPref): void {
    try {
      localStorage.setItem(STORAGE_KEY, pref);
    } catch {
      // Storage unavailable: keep settings in memory.
    }
  }

  private read(): MotionPref {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === 'enabled' || saved === 'disabled' ? saved : 'default';
    } catch {
      return 'default';
    }
  }

  // APPLY SETTINGS
  private apply(pref: MotionPref): void {
    document.documentElement.setAttribute('data-motion', pref);
  }
}
