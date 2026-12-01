import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

export type SettingsSection = 'appearance' | 'language' | 'animations' | 'layout' | 'table' | 'toast' | 'map' | 'other';

interface ISettingsNavigationItem {
  id: SettingsSection;
  label: string;
  icon: string;
}

@Component({
  selector: 'settings-sidebar',
  templateUrl: './settings-sidebar.component.html',
  styleUrls: ['./settings-sidebar.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsSidebarComponent {
  @Input() activeSection: SettingsSection = 'appearance';

  @Output() sectionChange = new EventEmitter<SettingsSection>();

  readonly preferenceItems: ISettingsNavigationItem[] = [
    { id: 'appearance', label: 'SETTINGS.SECTIONS.APPEARANCE', icon: 'palette' },
    { id: 'language', label: 'SETTINGS.SECTIONS.LANGUAGE', icon: 'language' },
    { id: 'animations', label: 'SETTINGS.SECTIONS.ANIMATIONS', icon: 'animation' },
    { id: 'layout', label: 'SETTINGS.SECTIONS.LAYOUT', icon: 'dashboard' },
    { id: 'table', label: 'SETTINGS.SECTIONS.TABLE', icon: 'table_chart' },
    { id: 'toast', label: 'SETTINGS.SECTIONS.TOAST', icon: 'notifications' },
    { id: 'map', label: 'SETTINGS.SECTIONS.MAP', icon: 'map' },
  ];

  readonly generalItems: ISettingsNavigationItem[] = [{ id: 'other', label: 'SETTINGS.SECTIONS.OTHER', icon: 'tune' }];

  selectSection(section: SettingsSection): void {
    this.sectionChange.emit(section);
  }
}
