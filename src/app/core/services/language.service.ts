import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { DateAdapter } from '@angular/material/core';
import { TranslateService } from '@ngx-translate/core';

// Config
import { LANGUAGE_LOCALES } from '@config/lang/lang.config';

// Types
import { LANG, Language } from '@type/word.types';

// External Libraries
import { enUS, es, de, zhCN, fr, it, pt, ru, ja, hi, ko, he, Locale } from 'date-fns/locale';

// Utils
import { DraftState } from '@settings/utils/draft-state';

const DATE_FNS_LOCALES: Record<Language, Locale> = {
  en: enUS,
  es,
  de,
  zh: zhCN,
  fr,
  it,
  pt,
  ru,
  ja,
  hi,
  ko,
  he,
};

const STORAGE_KEY = 'language';

@Injectable({
  providedIn: 'root',
})
export class LanguageService {
  private readonly _translate = inject(TranslateService);
  private readonly _dateAdapter = inject(DateAdapter);
  private readonly _platformId = inject(PLATFORM_ID);
  private readonly _languages: readonly Language[] = LANG;

  private readonly _draft = new DraftState<Language>(this.readLanguage(), language => this.persistLanguage(language));

  readonly dirty$ = this._draft.dirty$;

  private get isBrowser(): boolean {
    return isPlatformBrowser(this._platformId);
  }

  // CURRENT SETTINGS
  get currentLanguage(): Language {
    return this._draft.value;
  }

  get dateFnsLocale(): Locale {
    return DATE_FNS_LOCALES[this.currentLanguage];
  }

  get currentLocale(): string {
    return LANGUAGE_LOCALES[this.currentLanguage];
  }

  getLocale(language: Language): string {
    return LANGUAGE_LOCALES[language];
  }

  // INITIALIZATION
  initLanguage(): void {
    this._translate.setDefaultLang('en');
    this.applyLanguage(this.currentLanguage);
  }

  // PREVIEW SETTINGS
  previewLanguage(language: Language) {
    if (!this._languages.includes(language)) return;
    this._draft.set(language);
    return this.applyLanguage(language);
  }

  // IMMEDIATE SETTINGS (MENU)
  setLanguage(language: Language) {
    if (!this._languages.includes(language)) return;
    this._draft.set(language);
    this._draft.commit();
    return this.applyLanguage(language);
  }

  // SAVE / DISCARD
  commitSettings(): void {
    this._draft.commit();
  }

  revertSettings() {
    this._draft.revert();

    return this.applyLanguage(this.currentLanguage);
  }

  // APPLY LANGUAGE
  private applyLanguage(language: Language) {
    this._dateAdapter.setLocale(this.getLocale(language));
    return this._translate.use(language);
  }

  // PERSISTENCE
  private persistLanguage(language: Language): void {
    if (!this.isBrowser) return;
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Storage unavailable: keep settings in memory.
    }
  }

  private readLanguage(): Language {
    if (!this.isBrowser) return 'en';
    try {
      const savedLanguage = localStorage.getItem(STORAGE_KEY);
      const browserLanguage = navigator.language.split('-')[0].toLowerCase();

      return this._languages.find(lang => lang === savedLanguage) ?? this._languages.find(lang => lang === browserLanguage) ?? 'en';
    } catch {
      return 'en';
    }
  }
}
