import { BehaviorSubject, combineLatest, distinctUntilChanged, map } from 'rxjs';

export class DraftState<T> {
  private readonly _saved$: BehaviorSubject<T>;
  private readonly _draft$: BehaviorSubject<T>;

  // Allow the sections to receive the changes and display the preview.
  readonly value$;
  // Report whether there are any differences between the two values
  readonly dirty$;

  constructor(
    initial: T,
    private readonly persist: (value: T) => void,
    private readonly isEqual: (a: T, b: T) => boolean = (a, b) => JSON.stringify(a) === JSON.stringify(b)
  ) {
    this._saved$ = new BehaviorSubject<T>(structuredClone(initial));
    this._draft$ = new BehaviorSubject<T>(structuredClone(initial));

    this.value$ = this._draft$.asObservable();

    this.dirty$ = combineLatest([this._saved$, this._draft$]).pipe(
      map(([saved, draft]) => !this.isEqual(saved, draft)),
      distinctUntilChanged()
    );
  }

  get value(): T {
    return this._draft$.value;
  }

  // Update the draft without saving it.
  set(value: T): void {
    this._draft$.next(structuredClone(value));
  }

  // Persists the draft and makes it the new saved value
  commit(): void {
    const value = structuredClone(this.value);

    this.persist(value);
    this._saved$.next(value);
  }

  // Retrieve the last saved value
  revert(): void {
    this._draft$.next(structuredClone(this._saved$.value));
  }
}
