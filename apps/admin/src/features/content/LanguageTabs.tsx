import { useRef } from 'react';
import type { KeyboardEvent } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { cn } from '@/lib/cn';
import type { Language } from './contentApi';
import { LANGUAGES } from './limits';

/**
 * The two language tabs of an editor (BR1.3): English and Tiếng Việt. A tab whose text is not complete, or has an error,
 * carries a warning sign and a hidden text, so the mark is not the colour only (BR2.1). Arrow keys move between tabs.
 */
export function LanguageTabs({
  testId,
  selected,
  warnings,
  onSelect,
}: {
  testId: string;
  selected: Language;
  /** The languages that are not complete or have an error. */
  warnings: readonly Language[];
  onSelect: (lang: Language) => void;
}) {
  const { t } = useI18n();
  const refs = useRef<Record<Language, HTMLButtonElement | null>>({ en: null, vi: null });

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (
      event.key !== 'ArrowLeft' &&
      event.key !== 'ArrowRight' &&
      event.key !== 'Home' &&
      event.key !== 'End'
    ) {
      return;
    }
    event.preventDefault();
    const index = LANGUAGES.indexOf(selected);
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? LANGUAGES.length - 1
          : (index + (event.key === 'ArrowRight' ? 1 : -1) + LANGUAGES.length) % LANGUAGES.length;
    const lang = LANGUAGES[next]!;
    onSelect(lang);
    refs.current[lang]?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label={t('content.tabs.label')}
      className="flex gap-1 border-b border-border"
      data-testid={testId}
      onKeyDown={onKeyDown}
    >
      {LANGUAGES.map((lang) => {
        const active = lang === selected;
        const warn = warnings.includes(lang);
        return (
          <button
            key={lang}
            ref={(element) => {
              refs.current[lang] = element;
            }}
            type="button"
            role="tab"
            id={`${testId}-tab-${lang}`}
            aria-selected={active}
            aria-controls={`${testId}-panel`}
            tabIndex={active ? 0 : -1}
            data-testid={`${testId}-${lang}`}
            className={cn(
              'min-h-11 border-b-2 px-4 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
              active ? 'border-primary font-semibold' : 'border-transparent hover:bg-muted',
            )}
            onClick={() => onSelect(lang)}
          >
            {t(lang === 'en' ? 'content.lang.en' : 'content.lang.vi')}
            {warn && (
              <>
                <span aria-hidden="true"> ⚠</span>
                <span className="sr-only"> ({t('content.tabs.incomplete')})</span>
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** The id of the panel a `LanguageTabs` controls, to put on the element that holds the fields. */
export const tabPanelId = (testId: string) => `${testId}-panel`;
export const tabLabelId = (testId: string, lang: Language) => `${testId}-tab-${lang}`;
