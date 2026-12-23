import { FlowPlayer, parseFlow } from '@portfolio/flow-sim';
import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useI18n } from '@/i18n/I18nProvider';
import type { Language } from './contentApi';
import {
  FLOW_LIMITS,
  LOG_STATUSES,
  RENDERER_IDS,
  actorsOf,
  blankBeforeAfter,
  blankLog,
  blankStep,
  flowRequest,
  newFlowDraft,
  togglesOf,
  withRenderer,
} from './flowDraft';
import type { FlowDraft, LogStatusDraft, StepDraft } from './flowDraft';
import { TextField } from './TextField';

const TOGGLE_NAMES: Readonly<
  Record<
    string,
    | 'content.flow.toggle.db-down'
    | 'content.flow.toggle.server-down'
    | 'content.flow.toggle.queue-down'
    | 'content.flow.toggle.api-down'
  >
> = {
  'db-down': 'content.flow.toggle.db-down',
  'server-down': 'content.flow.toggle.server-down',
  'queue-down': 'content.flow.toggle.queue-down',
  'api-down': 'content.flow.toggle.api-down',
};

const selectClass = 'min-h-11 rounded-md border border-border bg-background px-2';

/**
 * The flow simulation of a project (U15, ADR-0045): a renderer from the closed list, the steps in order, the fault switches,
 * the before and after rows, a caption for when the stage cannot be drawn, and a live preview with the player of the site.
 * The texts follow the open language tab. A step moves with the Up and Down buttons, which work with the keyboard.
 */
export function ProjectFlowEditor({
  flow,
  lang,
  onChange,
  disabled,
  invalid,
}: {
  flow: FlowDraft | null;
  lang: Language;
  onChange: (next: FlowDraft | null) => void;
  disabled: boolean;
  /** True when the API refused the scenario on the last save. */
  invalid: boolean;
}) {
  const { t } = useI18n();
  const preview = useMemo(() => (flow ? parseFlow(flowRequest(flow), lang) : null), [flow, lang]);
  const previewKey = useMemo(() => (flow ? JSON.stringify(flowRequest(flow)) : ''), [flow]);

  return (
    <fieldset
      className="flex flex-col gap-4 rounded-md border border-border p-3"
      disabled={disabled}
      data-testid="project-flow"
    >
      <legend className="px-1 text-sm font-medium">{t('content.flow.title')}</legend>
      <p className="text-xs text-muted-foreground">{t('content.flow.hint')}</p>
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={flow !== null}
          data-testid="flow-enabled"
          onChange={(event) => onChange(event.target.checked ? newFlowDraft() : null)}
        />
        {t('content.flow.enabled')}
      </label>
      {invalid && (
        <p role="alert" className="text-sm text-danger" data-testid="flow-error">
          {t('content.flow.serverError')}
        </p>
      )}
      {flow && <FlowFields flow={flow} lang={lang} onChange={onChange} />}
      {flow && (
        <div className="flex flex-col gap-2" data-testid="flow-preview">
          <span className="text-sm font-medium">{t('content.flow.preview')}</span>
          {preview ? (
            <FlowPlayer key={`${previewKey}|${lang}`} model={preview} locale={lang} />
          ) : (
            <p className="text-sm text-muted-foreground" data-testid="flow-preview-none">
              {t('content.flow.previewNone', { lang: t(`content.lang.${lang}`) })}
            </p>
          )}
        </div>
      )}
    </fieldset>
  );
}

function FlowFields({
  flow,
  lang,
  onChange,
}: {
  flow: FlowDraft;
  lang: Language;
  onChange: (next: FlowDraft) => void;
}) {
  const { t } = useI18n();
  const actors = actorsOf(flow.renderer);
  const patch = (next: Partial<FlowDraft>) => onChange({ ...flow, ...next });
  const setStep = (id: string, next: Partial<StepDraft>) =>
    patch({ steps: flow.steps.map((step) => (step.id === id ? { ...step, ...next } : step)) });
  const move = (index: number, by: -1 | 1) => {
    const steps = [...flow.steps];
    const to = index + by;
    if (to < 0 || to >= steps.length) return;
    [steps[index], steps[to]] = [steps[to]!, steps[index]!];
    patch({ steps });
  };

  return (
    <>
      <div className="flex flex-col gap-1">
        <Label htmlFor="flow-renderer">{t('content.flow.renderer')}</Label>
        <select
          id="flow-renderer"
          className={selectClass}
          value={flow.renderer}
          data-testid="flow-renderer"
          onChange={(event) =>
            onChange(withRenderer(flow, event.target.value as (typeof RENDERER_IDS)[number]))
          }
        >
          {RENDERER_IDS.map((id) => (
            <option key={id} value={id}>
              {t(`content.flow.renderer.${id}`)}
            </option>
          ))}
        </select>
      </div>

      <TextField
        label={t('content.flow.stageTitle')}
        value={flow.title[lang]}
        onChange={(value) => patch({ title: { ...flow.title, [lang]: value } })}
        max={FLOW_LIMITS.titleMaxLength}
        testId="flow-title-input"
        lang={lang}
      />

      <div className="flex flex-col gap-2" data-testid="flow-actors">
        <span className="text-sm font-medium">{t('content.flow.actors')}</span>
        <p className="text-xs text-muted-foreground">{t('content.flow.actorsHint')}</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {actors.map((key) => (
            <TextField
              key={key}
              label={key}
              value={flow.actorLabels[key]?.[lang] ?? ''}
              onChange={(value) =>
                patch({
                  actorLabels: {
                    ...flow.actorLabels,
                    [key]: { ...(flow.actorLabels[key] ?? { vi: '', en: '' }), [lang]: value },
                  },
                })
              }
              max={FLOW_LIMITS.actorLabelMaxLength}
              testId={`flow-actor-${key}`}
              lang={lang}
            />
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3" data-testid="flow-steps">
        <span className="text-sm font-medium">{t('content.flow.steps')}</span>
        {flow.steps.map((step, index) => (
          <div
            key={step.id}
            className="flex flex-col gap-3 rounded-md border border-border p-3"
            data-testid="flow-step"
          >
            <div className="flex flex-wrap items-end gap-2">
              <span className="text-sm font-medium">
                {t('content.flow.stepN', { n: String(index + 1) })}
              </span>
              <div className="flex flex-col gap-1">
                <Label htmlFor={`${step.id}-actor`}>{t('content.flow.stepActor')}</Label>
                <select
                  id={`${step.id}-actor`}
                  className={selectClass}
                  value={step.actor}
                  data-testid="flow-step-actor"
                  onChange={(event) => setStep(step.id, { actor: event.target.value })}
                >
                  {actors.map((key) => (
                    <option key={key} value={key}>
                      {flow.actorLabels[key]?.[lang] || key}
                    </option>
                  ))}
                </select>
              </div>
              <Button
                type="button"
                variant="ghost"
                className="min-h-11"
                disabled={index === 0}
                aria-label={t('content.flow.stepUp', { n: String(index + 1) })}
                data-testid="flow-step-up"
                onClick={() => move(index, -1)}
              >
                ↑
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="min-h-11"
                disabled={index === flow.steps.length - 1}
                aria-label={t('content.flow.stepDown', { n: String(index + 1) })}
                data-testid="flow-step-down"
                onClick={() => move(index, 1)}
              >
                ↓
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="min-h-11"
                disabled={flow.steps.length === 1}
                aria-label={t('content.flow.stepRemove', { n: String(index + 1) })}
                data-testid="flow-step-remove"
                onClick={() => patch({ steps: flow.steps.filter((other) => other.id !== step.id) })}
              >
                ×
              </Button>
            </div>
            <TextField
              label={t('content.flow.stepTitle')}
              value={step.title[lang]}
              onChange={(value) => setStep(step.id, { title: { ...step.title, [lang]: value } })}
              max={FLOW_LIMITS.stepTitleMaxLength}
              testId="flow-step-title"
              lang={lang}
            />
            <TextField
              label={t('content.flow.stepText')}
              value={step.text[lang]}
              onChange={(value) => setStep(step.id, { text: { ...step.text, [lang]: value } })}
              max={FLOW_LIMITS.stepTextMaxLength}
              multiline
              rows={2}
              testId="flow-step-text"
              lang={lang}
            />
            {step.log.map((line, at) => (
              <div
                key={at}
                className="grid items-end gap-2 sm:grid-cols-[8rem_1fr_6rem_5rem_auto]"
                data-testid="flow-log-line"
              >
                <div className="flex flex-col gap-1">
                  <Label htmlFor={`${step.id}-source-${at}`}>{t('content.flow.logSource')}</Label>
                  <select
                    id={`${step.id}-source-${at}`}
                    className={selectClass}
                    value={line.source}
                    data-testid="flow-log-source"
                    onChange={(event) =>
                      setStep(step.id, {
                        log: step.log.map((l, i) =>
                          i === at ? { ...l, source: event.target.value } : l,
                        ),
                      })
                    }
                  >
                    <option value="">{t('content.flow.logSource.choose')}</option>
                    {actors.map((key) => (
                      <option key={key} value={key}>
                        {flow.actorLabels[key]?.[lang] || key}
                      </option>
                    ))}
                  </select>
                </div>
                <TextField
                  label={t('content.flow.logMessage')}
                  value={line.message}
                  onChange={(value) =>
                    setStep(step.id, {
                      log: step.log.map((l, i) => (i === at ? { ...l, message: value } : l)),
                    })
                  }
                  max={FLOW_LIMITS.logMessageMaxLength}
                  testId="flow-log-message"
                />
                <div className="flex flex-col gap-1">
                  <Label htmlFor={`${step.id}-status-${at}`}>{t('content.flow.logStatus')}</Label>
                  <select
                    id={`${step.id}-status-${at}`}
                    className={selectClass}
                    value={line.status}
                    data-testid="flow-log-status"
                    onChange={(event) =>
                      setStep(step.id, {
                        log: step.log.map((l, i) =>
                          i === at ? { ...l, status: event.target.value as LogStatusDraft } : l,
                        ),
                      })
                    }
                  >
                    {LOG_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status === '' ? t('content.flow.logStatus.none') : status}
                      </option>
                    ))}
                  </select>
                </div>
                <TextField
                  label="ms"
                  value={line.ms}
                  onChange={(value) =>
                    setStep(step.id, {
                      log: step.log.map((l, i) =>
                        i === at ? { ...l, ms: value.replace(/\D/g, '') } : l,
                      ),
                    })
                  }
                  max={6}
                  testId="flow-log-ms"
                />
                <Button
                  type="button"
                  variant="ghost"
                  className="min-h-11"
                  aria-label={t('content.flow.logRemove', { n: String(at + 1) })}
                  data-testid="flow-log-remove"
                  onClick={() => setStep(step.id, { log: step.log.filter((_, i) => i !== at) })}
                >
                  ×
                </Button>
              </div>
            ))}
            {step.log.length < FLOW_LIMITS.maxLogLinesPerStep && (
              <div>
                <Button
                  type="button"
                  variant="ghost"
                  className="min-h-11"
                  data-testid="flow-log-add"
                  onClick={() => setStep(step.id, { log: [...step.log, blankLog(step.actor)] })}
                >
                  {t('content.flow.logAdd')}
                </Button>
              </div>
            )}
          </div>
        ))}
        {flow.steps.length < FLOW_LIMITS.maxSteps && (
          <div>
            <Button
              type="button"
              variant="ghost"
              className="min-h-11"
              data-testid="flow-step-add"
              onClick={() => patch({ steps: [...flow.steps, blankStep(actors[0]!)] })}
            >
              {t('content.flow.stepAdd')}
            </Button>
          </div>
        )}
      </div>

      {togglesOf(flow.renderer).length > 0 && (
        <div className="flex flex-col gap-3" data-testid="flow-toggles">
          <span className="text-sm font-medium">{t('content.flow.toggles')}</span>
          {togglesOf(flow.renderer).map((key) => {
            const toggle = flow.toggles.find((item) => item.key === key);
            return (
              <div key={key} className="flex flex-col gap-2 rounded-md border border-border p-3">
                <label className="flex min-h-11 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={toggle !== undefined}
                    data-testid={`flow-use-toggle-${key}`}
                    onChange={(event) =>
                      patch({
                        toggles: event.target.checked
                          ? [
                              ...flow.toggles,
                              {
                                key,
                                label: { vi: '', en: '' },
                                affects: [actors[2] ?? actors[0]!],
                              },
                            ]
                          : flow.toggles.filter((item) => item.key !== key),
                      })
                    }
                  />
                  {t(TOGGLE_NAMES[key] ?? 'content.flow.toggle.api-down')}
                </label>
                {toggle && (
                  <>
                    <TextField
                      label={t('content.flow.toggleLabel')}
                      value={toggle.label[lang]}
                      onChange={(value) =>
                        patch({
                          toggles: flow.toggles.map((item) =>
                            item.key === key
                              ? { ...item, label: { ...item.label, [lang]: value } }
                              : item,
                          ),
                        })
                      }
                      max={FLOW_LIMITS.toggleLabelMaxLength}
                      testId={`flow-toggle-label-${key}`}
                      lang={lang}
                    />
                    <fieldset className="flex flex-wrap gap-x-4 gap-y-1">
                      <legend className="text-sm">{t('content.flow.toggleAffects')}</legend>
                      {actors.map((actor) => (
                        <label key={actor} className="flex min-h-11 items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={toggle.affects.includes(actor)}
                            data-testid={`flow-affects-${key}-${actor}`}
                            onChange={(event) =>
                              patch({
                                toggles: flow.toggles.map((item) =>
                                  item.key === key
                                    ? {
                                        ...item,
                                        affects: event.target.checked
                                          ? [...item.affects, actor]
                                          : item.affects.filter((name) => name !== actor),
                                      }
                                    : item,
                                ),
                              })
                            }
                          />
                          {flow.actorLabels[actor]?.[lang] || actor}
                        </label>
                      ))}
                    </fieldset>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="flex flex-col gap-3" data-testid="flow-before-after">
        <span className="text-sm font-medium">{t('content.flow.beforeAfter')}</span>
        <p className="text-xs text-muted-foreground">{t('content.flow.beforeAfterHint')}</p>
        {flow.beforeAfter.map((row, index) => (
          <div
            key={row.id}
            className="grid items-end gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]"
            data-testid="flow-ba-row"
          >
            {(['label', 'before', 'after'] as const).map((field) => (
              <TextField
                key={field}
                label={t(`content.flow.ba.${field}`)}
                value={row[field][lang]}
                onChange={(value) =>
                  patch({
                    beforeAfter: flow.beforeAfter.map((item) =>
                      item.id === row.id
                        ? { ...item, [field]: { ...item[field], [lang]: value } }
                        : item,
                    ),
                  })
                }
                max={
                  field === 'label'
                    ? FLOW_LIMITS.beforeAfterLabelMaxLength
                    : FLOW_LIMITS.beforeAfterValueMaxLength
                }
                testId={`flow-ba-${field}`}
                lang={lang}
              />
            ))}
            <Button
              type="button"
              variant="ghost"
              className="min-h-11"
              aria-label={t('content.flow.baRemove', { n: String(index + 1) })}
              data-testid="flow-ba-remove"
              onClick={() =>
                patch({ beforeAfter: flow.beforeAfter.filter((item) => item.id !== row.id) })
              }
            >
              ×
            </Button>
          </div>
        ))}
        {flow.beforeAfter.length < FLOW_LIMITS.maxBeforeAfter && (
          <div>
            <Button
              type="button"
              variant="ghost"
              className="min-h-11"
              data-testid="flow-ba-add"
              onClick={() => patch({ beforeAfter: [...flow.beforeAfter, blankBeforeAfter()] })}
            >
              {t('content.flow.baAdd')}
            </Button>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <Label htmlFor="flow-cover-step">{t('content.flow.coverStep')}</Label>
        <select
          id="flow-cover-step"
          className={selectClass}
          value={Number(flow.coverStep) < flow.steps.length ? flow.coverStep : ''}
          data-testid="flow-cover-step"
          onChange={(event) => patch({ coverStep: event.target.value })}
        >
          <option value="">{t('content.flow.coverStepLast')}</option>
          {flow.steps.map((step, index) => (
            <option key={step.id} value={String(index)}>
              {`${index + 1}. ${step.title[lang].trim() || step.actor}`}
            </option>
          ))}
        </select>
        <p className="text-sm text-muted-foreground">{t('content.flow.coverStepHint')}</p>
      </div>

      <TextField
        label={t('content.flow.staticCaption')}
        value={flow.staticCaption[lang]}
        onChange={(value) => patch({ staticCaption: { ...flow.staticCaption, [lang]: value } })}
        max={FLOW_LIMITS.staticCaptionMaxLength}
        multiline
        rows={2}
        hint={t('content.flow.staticCaptionHint')}
        testId="flow-static-caption"
        lang={lang}
      />
    </>
  );
}
