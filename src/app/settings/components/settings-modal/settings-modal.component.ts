import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, EventEmitter, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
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

  private previousFocus: HTMLElement | null = null;
  private previousBodyOverflow = '';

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
    this.settingsDialog.nativeElement.addEventListener('transitionend', () => {
      this.settingsDialog.nativeElement.close();
    });
  }

  onDialogClose(): void {
    this.close.emit();
  }

  // BACKDROP
  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.onClose();
    }
  }
}
