import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type MotionPref = 'default' | 'enabled' | 'disabled';

const STORAGE_KEY = 'pref-motion';

@Injectable({ providedIn: 'root' })
export class MotionAnimationService {
  private readonly _pref$ = new BehaviorSubject<MotionPref>(this.read());
  readonly pref$ = this._pref$.asObservable();

  constructor() {
    this.apply(this._pref$.value);
  }

  get current(): MotionPref {
    return this._pref$.value;
  }

  get reduced(): boolean {
    const pref = this._pref$.value;
    if (pref === 'disabled') return true;
    if (pref === 'enabled') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  set(pref: MotionPref): void {
    localStorage.setItem(STORAGE_KEY, pref);
    this._pref$.next(pref);
    this.apply(pref);
  }

  private read(): MotionPref {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'enabled' || saved === 'disabled' ? saved : 'default';
  }

  private apply(pref: MotionPref): void {
    document.documentElement.setAttribute('data-motion', pref);
  }
}
