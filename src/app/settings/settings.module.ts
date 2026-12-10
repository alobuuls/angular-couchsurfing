import { NgModule } from '@angular/core';

// Modules
import { SharedModule } from '@shared/shared.module';
import { MaterialModule } from '../material/material.module';

// Components
import { SettingsModalComponent } from '@settings/components/settings-modal/settings-modal.component';
import { SettingsSidebarComponent } from '@settings/components/settings-sidebar/settings-sidebar.component';
import { ThemeComponent } from '@settings/components/sections/theme/theme.component';
import { LanguageComponent } from '@settings/components/sections/language/language.component';
import { AnimationsComponent } from '@settings/components/sections/animations/animations.component';
import { LayoutComponent } from '@settings/components/sections/layout/layout.component';
import { TableComponent } from '@settings/components/sections/table/table.component';
import { MapComponent } from '@settings/components/sections/map/map.component';
import { ToastComponent } from '@settings/components/sections/toast/toast.component';
import { CustomThemeEditorComponent } from '@settings/components/sections/theme/custom-theme-editor/custom-theme-editor.component';

@NgModule({
  declarations: [
    SettingsModalComponent,
    SettingsSidebarComponent,
    ThemeComponent,
    CustomThemeEditorComponent,
    LanguageComponent,
    AnimationsComponent,
    LayoutComponent,
    TableComponent,
    MapComponent,
    ToastComponent,
  ],
  imports: [SharedModule, MaterialModule],
  exports: [SettingsModalComponent],
})
export class SettingsModule {}
