import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nProvider';
import type { Lang } from '@/i18n/messages';
import { cn } from '@/lib/cn';

const LANGUAGES: readonly Lang[] = ['vi', 'en'];

/** The `[VI|EN]` switch (BR7.2): applies at once and is remembered by the provider. */
export function LanguageSwitch() {
  const { lang, setLang, t } = useI18n();

  return (
    <div role="group" aria-label={t('lang.label')} className="flex gap-1" data-testid="lang-switch">
      {LANGUAGES.map((code) => (
        <Button
          key={code}
          variant="ghost"
          aria-pressed={lang === code}
          data-testid={`lang-${code}`}
          className={cn('min-h-8 px-2 text-xs', lang === code && 'bg-muted font-semibold')}
          onClick={() => setLang(code)}
        >
          {code.toUpperCase()}
        </Button>
      ))}
    </div>
  );
}
