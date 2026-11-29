import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';

import { IQueryParamsGuests } from '@interfaces/guests.interface';

type TransitionDirection = 'forward' | 'backward';

type TransitionDocument = Document & {
  startViewTransition?: (callback: () => Promise<void>) => {
    finished: Promise<void>;
  };
};

@Injectable({ providedIn: 'root' })
export class GuestsNavigationService {
  private readonly _router = inject(Router);

  // Navigate to the guests list with filters.
  toList(filters: Partial<IQueryParamsGuests> = {}): void {
    this._router.navigate(['/guests'], {
      queryParams: { view: 'cards', ...filters },
    });
  }

  // Navigate to guest or group details.
  toGuest(guestId: string, groupType?: string | null, groupId?: string | null): Promise<void> {
    const route = groupType !== 'solo' && groupId ? ['/guests/groups', groupId] : ['/guests', guestId];
    return this.toDetail(route);
  }

  // Navigate to detail with forward View Transition.
  async toDetail(route: string[]): Promise<void> {
    const returnUrl = this._router.url;
    const url = this._router.createUrlTree(route);
    await this._navigateWithTransition(url, { returnUrl }, 'forward');
  }

  // Return to the previous view with backward View Transition.
  async goBack(): Promise<void> {
    const returnUrl = history.state?.returnUrl || '/guests';
    await this._navigateWithTransition(returnUrl, {}, 'backward');
  }

  // Handle navigation with optional View Transition.
  private async _navigateWithTransition(url: string | ReturnType<Router['createUrlTree']>, state: Record<string, unknown>, direction: TransitionDirection): Promise<void> {
    const documentWithTransitions = document as TransitionDocument;

    if (!documentWithTransitions.startViewTransition) {
      await this._router.navigateByUrl(url, { state });
      return;
    }

    const root = document.documentElement;
    root.classList.add(direction);

    try {
      const transition = documentWithTransitions.startViewTransition(async () => {
        await this._router.navigateByUrl(url, { state });
      });

      await transition.finished;
    } finally {
      root.classList.remove(direction);
    }
  }
}
