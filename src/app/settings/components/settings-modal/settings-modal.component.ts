import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  EventEmitter,
  inject,
  OnDestroy,
  OnInit,
  Output,
  ViewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

// Services
import { SettingsDraftService } from '@settings/services/draft.service';

// Component
import { SettingsSection } from '@settings/components/settings-sidebar/settings-sidebar.component';

@Component({
  selector: 'settings-modal',
  templateUrl: './settings-modal.component.html',
  styleUrls: ['./settings-modal.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsModalComponent implements OnInit, AfterViewInit, OnDestroy {
  @Output() close = new EventEmitter<void>();

  @ViewChild('settingsDialog')
  private settingsDialog!: ElementRef<HTMLDialogElement>;

  @ViewChild('closeButton')
  private closeButton!: ElementRef<HTMLButtonElement>;

  private readonly _draft = inject(SettingsDraftService);
  private readonly _cdr = inject(ChangeDetectorRef);
  private readonly _destroyRef = inject(DestroyRef);

  private previousFocus: HTMLElement | null = null;
  private previousBodyOverflow = '';

  hasChanges = false;
  showCloseConfirmation = false;

  // Sidebar
  activeSection: SettingsSection = 'appearance';

  selectSection(section: SettingsSection): void {
    this.activeSection = section;
  }

  get activeSectionLabel(): string {
    return `SETTINGS.SECTIONS.${this.activeSection.toUpperCase()}`;
  }

  ngOnInit(): void {
    this.previousFocus = document.activeElement as HTMLElement;
    this.previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    this._draft.hasChanges$.pipe(takeUntilDestroyed(this._destroyRef)).subscribe(hasChanges => {
      this.hasChanges = hasChanges;
      this._cdr.markForCheck();
    });
  }

  ngAfterViewInit(): void {
    const dialog = this.settingsDialog.nativeElement;
    dialog.showModal();
    this.closeButton.nativeElement.focus();
  }

  ngOnDestroy(): void {
    document.body.style.overflow = this.previousBodyOverflow;
    this.previousFocus?.focus();
  }

  // CLOSE MODAL
  onClose(): void {
    if (this.hasChanges) {
      this.showCloseConfirmation = true;
      return;
    }
    this.closeDialog();
  }

  private closeDialog(): void {
    this.settingsDialog.nativeElement.close();
  }

  onDialogClose(): void {
    this.close.emit();
  }

  // CLOSE CONFIRMATION
  saveAndClose(): void {
    this._draft.save();
    this.closeDialog();
  }
  discardAndClose(): void {
    this._draft.discard();
    this.closeDialog();
  }

  continueEditing(): void {
    this.showCloseConfirmation = false;
  }

  // KEYBOARD
  onCancel(event: Event): void {
    event.preventDefault();

    if (this.showCloseConfirmation) {
      this.continueEditing();
      return;
    }
    this.onClose();
  }

  // BACKDROP
  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.onClose();
    }
  }

  // FOOTER EVENTS
  saveChanges(): void {
    if (!this.hasChanges) return;
    this._draft.save();
  }

  discardChanges(): void {
    if (!this.hasChanges) return;
    this._draft.discard();
  }
}
