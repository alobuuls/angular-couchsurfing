import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

// Services
import { LanguageService } from '@core/services/language.service';

// Types
import { Language } from '@type/word.types';

@Component({
  selector: 'settings-language',
  templateUrl: './language.component.html',
  styleUrls: ['./language.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LanguageComponent {
  readonly languages: {
    value: Language;
    label: string;
    flag: string;
  }[] = [
    { value: 'es', label: 'Español', flag: 'es' },
    { value: 'en', label: 'English', flag: 'us' },
    { value: 'fr', label: 'Français', flag: 'fr' },
    { value: 'it', label: 'Italiano', flag: 'it' },
    { value: 'pt', label: 'Português', flag: 'pt' },
    { value: 'de', label: 'Deutsch', flag: 'de' },
    { value: 'ru', label: 'Русский', flag: 'ru' },
    { value: 'zh', label: '中文', flag: 'cn' },
    { value: 'ja', label: '日本語', flag: 'jp' },
    { value: 'hi', label: 'हिन्दी', flag: 'in' },
    { value: 'ko', label: '한국어', flag: 'kr' },
    { value: 'he', label: 'עברית', flag: 'il' },
  ];

  private readonly _language = inject(LanguageService);

  get currentLanguage(): Language {
    return this._language.currentLanguage;
  }

  selectLanguage(language: Language): void {
    this._language.previewLanguage(language);
  }
}
