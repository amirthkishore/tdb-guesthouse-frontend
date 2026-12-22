import { useI18n } from '../i18n/I18nContext';

export function LanguageSwitch() {
  const { language, setLanguage, t } = useI18n();

  return (
    <div
      role="group"
      aria-label={t.languageSwitchLabel}
      className="inline-flex rounded-lg border border-sandal-200 bg-sandal-50 p-0.5"
    >
      <button
        type="button"
        aria-pressed={language === 'en'}
        onClick={() => setLanguage('en')}
        className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
          language === 'en'
            ? 'bg-maroon-700 text-white'
            : 'text-stone-800 hover:bg-sandal-100'
        }`}
      >
        English
      </button>
      <button
        type="button"
        aria-pressed={language === 'ml'}
        onClick={() => setLanguage('ml')}
        lang="ml"
        className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
          language === 'ml'
            ? 'bg-maroon-700 text-white'
            : 'text-stone-800 hover:bg-sandal-100'
        }`}
      >
        മലയാളം
      </button>
    </div>
  );
}
