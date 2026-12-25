import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useI18n } from '@/i18n/I18nProvider';
import type { Language } from './contentApi';
import { LIMITS } from './limits';
import { FACT_LIMITS, SYSTEM_PARTS } from './projectFacts';
import type { Facts, SystemPart } from './projectFacts';
import { TextField } from './TextField';

/**
 * The facts of a case study that do not depend on a language: whether it is featured on the home page, the two links, the
 * topics and the figures (each with a label in both languages). The running-system block is per language and has its own part.
 */
export function ProjectFactsFields({
  facts,
  onChange,
  disabled,
  errors,
}: {
  facts: Facts;
  onChange: (next: Partial<Facts>) => void;
  disabled: boolean;
  /** The texts of the errors the API gave for these fields. */
  errors: { repositoryUrl: string[]; demoUrl: string[]; other: string[] };
}) {
  const { t } = useI18n();

  function setMetric(index: number, patch: Partial<Facts['metrics'][number]>) {
    onChange({
      metrics: facts.metrics.map((row, at) => (at === index ? { ...row, ...patch } : row)),
    });
  }

  return (
    <fieldset
      className="flex flex-col gap-4 rounded-md border border-border p-3"
      disabled={disabled}
      data-testid="project-facts"
    >
      <legend className="px-1 text-sm font-medium">{t('content.facts.title')}</legend>

      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={facts.featured}
          data-testid="project-featured"
          onChange={(event) => onChange({ featured: event.target.checked })}
        />
        {t('content.facts.featured')}
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label={t('content.facts.repositoryUrl')}
          value={facts.repositoryUrl}
          onChange={(value) => onChange({ repositoryUrl: value })}
          errors={errors.repositoryUrl}
          hint={t('content.facts.urlHint')}
          testId="project-repository-input"
          disabled={disabled}
        />
        <TextField
          label={t('content.facts.demoUrl')}
          value={facts.demoUrl}
          onChange={(value) => onChange({ demoUrl: value })}
          errors={errors.demoUrl}
          hint={t('content.facts.urlHint')}
          testId="project-demo-input"
          disabled={disabled}
        />
      </div>

      <TextField
        label={t('content.facts.tags')}
        value={facts.tags}
        onChange={(value) => onChange({ tags: value })}
        testId="project-tags-input"
        disabled={disabled}
      />

      <div className="flex flex-col gap-2" data-testid="project-metrics">
        <span className="text-sm font-medium">{t('content.facts.metrics')}</span>
        <p className="text-xs text-muted-foreground">{t('content.facts.metricsHint')}</p>
        {facts.metrics.map((row, index) => (
          <div
            // The rows have no id of their own; they are only added at the end and removed by position.
            key={index}
            className="grid items-end gap-2 sm:grid-cols-[1fr_1fr_8rem_auto]"
            data-testid="project-metric-row"
          >
            <div className="flex flex-col gap-1">
              <Label htmlFor={`metric-vi-${index}`}>{t('content.facts.metricLabelVi')}</Label>
              <Input
                id={`metric-vi-${index}`}
                lang="vi"
                maxLength={FACT_LIMITS.metricLabel}
                value={row.label.vi}
                onChange={(event) =>
                  setMetric(index, { label: { ...row.label, vi: event.target.value } })
                }
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor={`metric-en-${index}`}>{t('content.facts.metricLabelEn')}</Label>
              <Input
                id={`metric-en-${index}`}
                lang="en"
                maxLength={FACT_LIMITS.metricLabel}
                value={row.label.en}
                onChange={(event) =>
                  setMetric(index, { label: { ...row.label, en: event.target.value } })
                }
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor={`metric-value-${index}`}>{t('content.facts.metricValue')}</Label>
              <Input
                id={`metric-value-${index}`}
                maxLength={FACT_LIMITS.metricValue}
                value={row.value}
                data-testid="project-metric-value"
                onChange={(event) => setMetric(index, { value: event.target.value })}
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              className="min-h-11"
              aria-label={t('content.facts.metricRemove', { n: String(index + 1) })}
              data-testid="project-metric-remove"
              onClick={() => onChange({ metrics: facts.metrics.filter((_, at) => at !== index) })}
            >
              ×
            </Button>
          </div>
        ))}
        <div>
          <Button
            type="button"
            variant="ghost"
            className="min-h-11"
            data-testid="project-metric-add"
            onClick={() =>
              onChange({
                metrics: [...facts.metrics, { label: { vi: '', en: '' }, value: '' }],
              })
            }
          >
            {t('content.facts.metricAdd')}
          </Button>
        </div>
      </div>

      {errors.other.length > 0 && (
        <p role="alert" className="text-sm text-danger" data-testid="project-facts-error">
          {t('content.facts.invalid')}
        </p>
      )}
    </fieldset>
  );
}

/** The four parts of the running-system block of a case study, in the language of the open tab. */
export function ProductionSystemFields({
  facts,
  lang,
  onChange,
  disabled,
}: {
  facts: Facts;
  lang: Language;
  onChange: (next: Partial<Facts>) => void;
  disabled: boolean;
}) {
  const { t } = useI18n();
  return (
    <fieldset
      className="flex flex-col gap-4 rounded-md border border-border p-3"
      disabled={disabled}
      data-testid="project-system"
    >
      <legend className="px-1 text-sm font-medium">{t('content.facts.system')}</legend>
      {SYSTEM_PARTS.map((part: SystemPart) => (
        <TextField
          key={part}
          label={t(`content.facts.system.${part}`)}
          value={facts.system[part][lang]}
          onChange={(value) =>
            onChange({
              system: { ...facts.system, [part]: { ...facts.system[part], [lang]: value } },
            })
          }
          max={FACT_LIMITS.systemPart}
          multiline
          rows={4}
          testId={`project-system-${part}`}
          disabled={disabled}
          lang={lang}
        />
      ))}
    </fieldset>
  );
}

/**
 * How a project is told on the home page and in the list (U15): the problem as a title and two sentences, where it was done,
 * and the months it ran. The texts follow the open language tab; the months do not depend on a language.
 */
export function CaseFields({
  facts,
  lang,
  onChange,
  disabled,
}: {
  facts: Facts;
  lang: Language;
  onChange: (next: Partial<Facts>) => void;
  disabled: boolean;
}) {
  const { t } = useI18n();
  return (
    <fieldset
      className="flex flex-col gap-4 rounded-md border border-border p-3"
      disabled={disabled}
      data-testid="project-case"
    >
      <legend className="px-1 text-sm font-medium">{t('content.case.title')}</legend>
      <p className="text-xs text-muted-foreground">{t('content.case.hint')}</p>
      <TextField
        label={t('content.case.caseTitle')}
        value={facts.caseTitle[lang]}
        onChange={(value) => onChange({ caseTitle: { ...facts.caseTitle, [lang]: value } })}
        max={LIMITS.caseTitle}
        testId="project-case-title-input"
        disabled={disabled}
        lang={lang}
      />
      <TextField
        label={t('content.case.caseLead')}
        value={facts.caseLead[lang]}
        onChange={(value) => onChange({ caseLead: { ...facts.caseLead, [lang]: value } })}
        max={LIMITS.caseLead}
        multiline
        rows={3}
        testId="project-case-lead-input"
        disabled={disabled}
        lang={lang}
      />
      <TextField
        label={t('content.case.place')}
        value={facts.place[lang]}
        onChange={(value) => onChange({ place: { ...facts.place, [lang]: value } })}
        max={LIMITS.place}
        hint={t('content.case.placeHint')}
        testId="project-place-input"
        disabled={disabled}
        lang={lang}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <Label htmlFor="project-period-start">{t('content.case.periodStart')}</Label>
          <Input
            id="project-period-start"
            type="month"
            value={facts.periodStart}
            data-testid="project-period-start"
            onChange={(event) => onChange({ periodStart: event.target.value })}
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="project-period-end">{t('content.case.periodEnd')}</Label>
          <Input
            id="project-period-end"
            type="month"
            value={facts.periodEnd}
            data-testid="project-period-end"
            onChange={(event) => onChange({ periodEnd: event.target.value })}
          />
          <p className="text-xs text-muted-foreground">{t('content.case.periodHint')}</p>
        </div>
      </div>
    </fieldset>
  );
}
