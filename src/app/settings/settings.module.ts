import { NgModule } from '@angular/core';

// Modules
import { SharedModule } from '@shared/shared.module';

// Components
import { SettingsModalComponent } from './components/settings-modal/settings-modal.component';
import { MaterialModule } from '../material/material.module';

@NgModule({
  declarations: [SettingsModalComponent],
  imports: [SharedModule, MaterialModule],
  exports: [SettingsModalComponent],
})
export class SettingsModule {}
