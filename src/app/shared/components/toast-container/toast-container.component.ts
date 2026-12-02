import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { SweetAlertIcon } from 'sweetalert2';
import { IToastNotification } from '@interfaces/alerts.interface';
import { AlertsService } from '@core/services/alerts.service';

interface IToastTimer {
  timeoutId: ReturnType<typeof setTimeout>;
  startedAt: number;
  remaining: number;
}

@Component({
  selector: 'app-toast-container',
  templateUrl: './toast-container.component.html',
  styleUrls: ['./toast-container.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastContainerComponent implements OnInit, OnDestroy {
  private readonly _alerts = inject(AlertsService);
  readonly toasts$ = this._alerts.toasts$;
  private readonly _timers = new Map<number, IToastTimer>();
  readonly pausedToastIds = new Set<number>();

  ngOnInit(): void {
    this._alerts.toasts$.subscribe(toasts => {
      this.syncTimers(toasts);
    });
  }

  ngOnDestroy(): void {
    this._timers.forEach(timer => clearTimeout(timer.timeoutId));
    this._timers.clear();
    this.pausedToastIds.clear();
  }

  trackById(_: number, toast: IToastNotification): number {
    return toast.id;
  }

  getIconSymbol(icon: SweetAlertIcon): string {
    const icons: Record<SweetAlertIcon, string> = {
      success: '✓',
      error: '×',
      warning: '!',
      info: 'i',
      question: '?',
    };
    return icons[icon];
  }

  dismissToast(id: number): void {
    this._alerts.removeToast(id);
  }

  onMouseEnter(toast: IToastNotification): void {
    if (!toast.stopTimer) return;

    const timer = this._timers.get(toast.id);
    if (!timer) return;

    clearTimeout(timer.timeoutId);

    timer.remaining -= Date.now() - timer.startedAt;
    this.pausedToastIds.add(toast.id);
  }

  onMouseLeave(toast: IToastNotification): void {
    if (!toast.stopTimer) return;
    this.pausedToastIds.delete(toast.id);
    this.startTimer(toast.id);
  }

  private syncTimers(toasts: IToastNotification[]): void {
    const activeIds = new Set(toasts.map(toast => toast.id));

    // Limpiar temporizadores de notificaciones que ya no existen.
    this._timers.forEach((timer, id) => {
      if (!activeIds.has(id)) {
        clearTimeout(timer.timeoutId);
        this._timers.delete(id);
        this.pausedToastIds.delete(id);
      }
    });

    // Iniciar temporizadores para nuevas notificaciones.
    toasts.forEach(toast => {
      if (!this._timers.has(toast.id)) {
        this.startTimer(toast.id, toast.duration);
      }
    });
  }

  private startTimer(id: number, duration?: number): void {
    const currentTimer = this._timers.get(id);
    const remaining = duration ?? currentTimer?.remaining ?? 0;
    const timer: IToastTimer = {
      timeoutId: setTimeout(() => this.dismissToast(id), remaining),
      startedAt: Date.now(),
      remaining,
    };
    this._timers.set(id, timer);
  }
}
