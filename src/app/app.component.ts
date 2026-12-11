import { Component, inject } from '@angular/core';

import { ThemeService } from '@core/services/theme.service';
import { LanguageService } from '@core/services/language.service';

@Component({
  selector: 'app-root',
  template: '<router-outlet></router-outlet>',
})
export class AppComponent {
  private readonly _language = inject(LanguageService);

  constructor() {
    inject(ThemeService); // its constructor applies the saved theme
    this._language.initLanguage();
  }
}
