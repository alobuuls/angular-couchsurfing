import { NgModule } from '@angular/core';

// Modules
import { SharedModule } from '@shared/shared.module';
import { MaterialModule } from '../material/material.module';

import { SettingsModalComponent } from '@settings/components/settings-modal/settings-modal.component';
import { SettingsSidebarComponent } from '@settings/components/settings-sidebar/settings-sidebar.component';

@NgModule({
  declarations: [SettingsModalComponent, SettingsSidebarComponent],
  imports: [SharedModule, MaterialModule],
  exports: [SettingsModalComponent],
})
export class SettingsModule {}
