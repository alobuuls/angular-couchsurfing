import { inject, Injectable } from '@angular/core';
import Swal, { SweetAlertResult } from 'sweetalert2';
import { TranslateService } from '@ngx-translate/core';

// Interfaces
import { IAlert, IToast, IToastNotification } from '@interfaces/alerts.interface';
import { DEFAULT_TOAST_DURATION_SECONDS, ToastSettingsService } from '@settings/services/toast-settings.service';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class AlertsService {
  private _translate = inject(TranslateService);
  private readonly _toastSettings = inject(ToastSettingsService);

  private readonly _toasts$ = new BehaviorSubject<IToastNotification[]>([]);
  readonly toasts$ = this._toasts$.asObservable();

  private _toastId = 0;

  showToast({ icon, title, time, stopTimer = true }: IToast): void {
    const settings = this._toastSettings.currentSettings;
    const duration = time ?? (settings.durationMode === 'custom' ? settings.customDuration * 1000 : 3500);
    const notification: IToastNotification = {
      id: ++this._toastId,
      icon,
      title,
      duration,
      stopTimer,
    };

    const currentToasts = settings.accumulative ? [...this._toasts$.value, notification] : [notification];
    this._toasts$.next(currentToasts);
  }

  removeToast(id: number): void {
    const currentToasts = this._toasts$.value.filter(toast => toast.id !== id);
    this._toasts$.next(currentToasts);
  }

  showAlert({ title, html, icon, allowClose = true, confirmText, cancelText, showCancelButton = true, opts }: IAlert) {
    const translatedConfirmText = confirmText ?? this._translate.instant('ALERTS.BUTTONS.SAVE');
    const translatedCancelText = cancelText ?? this._translate.instant('ALERTS.BUTTONS.CLOSE');

    return Swal.fire({
      title,
      html,
      icon,
      showConfirmButton: true,
      showCancelButton,
      confirmButtonText: translatedConfirmText,
      cancelButtonText: translatedCancelText,
      allowEscapeKey: allowClose,
      allowOutsideClick: allowClose,
      reverseButtons: true,
      customClass: {
        popup: 'custom-swal',
        confirmButton: 'custom-swal-confirm',
        cancelButton: 'custom-swal-cancel',
      },
      ...opts,
    });
  }

  showDeleteConfirmation(title: string, fullname: string): Promise<SweetAlertResult> {
    return Swal.fire({
      title,
      input: 'text',
      inputPlaceholder: fullname,
      showCancelButton: true,
      confirmButtonText: this._translate.instant('ALERTS.BUTTONS.DELETE'),
      cancelButtonText: this._translate.instant('ALERTS.BUTTONS.CLOSE'),
      reverseButtons: true,
      customClass: {
        popup: 'custom-swal',
        confirmButton: 'custom-swal-danger',
        cancelButton: 'custom-swal-cancel',
      },
      didOpen: popup => {
        const input = Swal.getInput();
        if (!input) return;

        const copyButton = document.createElement('button');
        copyButton.type = 'button';
        copyButton.className = 'swal-copy-name';
        copyButton.textContent = `📋 ${this._translate.instant('ALERTS.BUTTONS.COPY')}`;

        copyButton.addEventListener('click', async () => {
          try {
            await navigator.clipboard.writeText(fullname);

            copyButton.textContent = `✓ ${this._translate.instant('ALERTS.BUTTONS.COPIED')}`;
            copyButton.classList.add('copied');
          } catch {
            // Clipboard permission or browser support error
          }
        });

        input.insertAdjacentElement('afterend', copyButton);
      },
      preConfirm: (value: string) => {
        if (value === fullname) return true;

        Swal.showValidationMessage(this._translate.instant('ALERTS.VALIDATION.TYPE_NAME_EXACTLY', { name: fullname }));

        return false;
      },
    });
  }

  showDraftExitConfirmation(): Promise<SweetAlertResult> {
    return Swal.fire({
      title: this._translate.instant('ALERTS.DRAFT_EXIT.TITLE'),
      html: this._translate.instant('ALERTS.DRAFT_EXIT.DESCRIPTION'),
      icon: 'question',

      showConfirmButton: true,
      showDenyButton: true,
      showCancelButton: true,

      confirmButtonText: this._translate.instant('ALERTS.DRAFT_EXIT.SAVE_AND_EXIT'),
      denyButtonText: this._translate.instant('ALERTS.DRAFT_EXIT.DISCARD_AND_EXIT'),
      cancelButtonText: this._translate.instant('ALERTS.DRAFT_EXIT.STAY'),

      allowEscapeKey: true,
      allowOutsideClick: false,

      reverseButtons: false,

      customClass: {
        popup: 'custom-swal',
        confirmButton: 'custom-swal-confirm',
        denyButton: 'custom-swal-danger',
        cancelButton: 'custom-swal-cancel',
      },
    });
  }
}
