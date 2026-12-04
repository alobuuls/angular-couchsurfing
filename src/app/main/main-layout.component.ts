import { Component, HostListener } from '@angular/core';

@Component({
  selector: 'app-main-layout',
  templateUrl: './main-layout.component.html',
  styleUrls: ['./main-layout.component.css'],
})
export class MainLayoutComponent {
  isSettingsOpen = false;

  @HostListener('document:keydown', ['$event'])
  onGlobalShortcut(event: KeyboardEvent): void {
    const isSettingsShortcut = (event.ctrlKey || event.metaKey) && event.code === 'Comma';

    if (!isSettingsShortcut || event.repeat) return;

    event.preventDefault();

    this.isSettingsOpen ? this.closeSettings() : this.openSettings();
  }

  openSettings(): void {
    this.isSettingsOpen = true;
  }

  closeSettings(): void {
    this.isSettingsOpen = false;
  }
}
