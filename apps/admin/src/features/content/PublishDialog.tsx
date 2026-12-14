import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ModalDialog } from '@/features/media/ModalDialog';
import { useI18n } from '@/i18n/I18nProvider';
import type { Language, Localized, PublicationDto } from './contentApi';
import { isBlank, isPublishedState, LANGUAGES } from './limits';

export interface Publishable {
  title: Localized;
  /** Only a project has a summary; a policy page does not need one (BR2.1). */
  summary?: Localized;
  body: Localized;
  publication: PublicationDto;
}

const stateOf = (publication: PublicationDto, lang: Language) =>
  isPublishedState(lang === 'vi' ? publication.vi : publication.en);

/** The fields that stop a language from being published: title, summary (a project) and body, each not blank (BR2.1). */
export function missingFields(item: Publishable, lang: Language): ('title' | 'summary' | 'body')[] {
  const missing: ('title' | 'summary' | 'body')[] = [];
  if (isBlank(item.title[lang])) missing.push('title');
  if (item.summary !== undefined && isBlank(item.summary[lang])) missing.push('summary');
  if (isBlank(item.body[lang])) missing.push('body');
  return missing;
}

/**
 * Publishes or takes down languages one by one (BR2.2, BR2.3). Each language shows whether it can be published, with the
 * fields it still lacks, as text and not only a colour. The check here is for the owner's comfort; the server decides.
 */
export function PublishDialog({
  mode,
  item,
  busy,
  failed,
  onConfirm,
  onClose,
}: {
  mode: 'publish' | 'unpublish';
  item: Publishable;
  busy: boolean;
  failed: string | null;
  onConfirm: (languages: Language[]) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const publishing = mode === 'publish';
  const eligible = (lang: Language) =>
    publishing
      ? missingFields(item, lang).length === 0 && !stateOf(item.publication, lang)
      : stateOf(item.publication, lang);
  const [chosen, setChosen] = useState<Language[]>(() => LANGUAGES.filter(eligible));

  function toggle(lang: Language) {
    setChosen((current) =>
      current.includes(lang) ? current.filter((value) => value !== lang) : [...current, lang],
    );
  }

  return (
    <ModalDialog
      titleId="publish-title"
      title={t(publishing ? 'content.publish.title' : 'content.unpublish.title')}
      testId="publish-dialog"
      busy={busy}
      onClose={onClose}
    >
      <p className="mt-2 text-sm">
        {t(publishing ? 'content.publish.body' : 'content.unpublish.body')}
      </p>
      <fieldset className="mt-3 flex flex-col gap-2">
        <legend className="sr-only">{t('content.publish.languages')}</legend>
        {LANGUAGES.map((lang) => {
          const missing = missingFields(item, lang);
          const live = stateOf(item.publication, lang);
          const can = eligible(lang);
          const id = `publish-${lang}`;
          return (
            <div key={lang} className="flex items-start gap-3 rounded-md border border-border p-2">
              <input
                id={id}
                type="checkbox"
                className="mt-1 size-5"
                checked={chosen.includes(lang)}
                disabled={!can || busy}
                data-testid={`publish-lang-${lang}`}
                onChange={() => toggle(lang)}
              />
              <label htmlFor={id} className="flex min-w-0 flex-col text-sm">
                <span className="font-medium">
                  {t(lang === 'en' ? 'content.lang.en' : 'content.lang.vi')}
                </span>
                <span className="text-muted-foreground" data-testid={`publish-status-${lang}`}>
                  {publishing
                    ? live
                      ? t('content.publish.already')
                      : missing.length === 0
                        ? t('content.publish.ready')
                        : t('content.publish.missing', {
                            fields: missing.map((field) => t(`content.field.${field}`)).join(', '),
                          })
                    : live
                      ? t('content.publish.live')
                      : t('content.publish.draft')}
                </span>
              </label>
            </div>
          );
        })}
      </fieldset>
      {failed && (
        <p role="alert" className="mt-2 text-sm text-danger" data-testid="publish-error">
          {failed}
        </p>
      )}
      <div className="mt-4 flex justify-end gap-2">
        <Button
          variant="ghost"
          className="min-h-11"
          disabled={busy}
          data-testid="publish-cancel"
          onClick={onClose}
        >
          {t('common.cancel')}
        </Button>
        <Button
          className="min-h-11"
          disabled={busy || chosen.length === 0}
          data-testid="publish-confirm"
          onClick={() => onConfirm(chosen)}
        >
          {busy
            ? t('common.working')
            : t(publishing ? 'content.publish.confirm' : 'content.unpublish.confirm')}
        </Button>
      </div>
    </ModalDialog>
  );
}
