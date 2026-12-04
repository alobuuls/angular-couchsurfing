import { Observable } from 'rxjs';

export interface PersistableSettings {
  readonly dirty$: Observable<boolean>;

  commit(): void;
  revert(): void;
}
