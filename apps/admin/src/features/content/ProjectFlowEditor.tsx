import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import type { Language } from './contentApi';
import {
  flowFromJson,
  flowJson,
  lineAt,
  newFlowDraft,
  pairAt,
  textEntries,
  withText,
} from './flowDraft';
import type { FlowDraft, TextEntry } from './flowDraft';
import { TextField } from './TextField';

/**
 * The flow simulation of a project (U15, ADR-0045, owner decision: the admin edits the words of a script only). The texts follow
 * the open language tab; "Advanced" holds the whole scenario as JSON for the structure. The picture is the one of the site and is
 * seen there: its markup and style belong to the web app.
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
        <p className="text-sm text-muted-foreground" data-testid="flow-preview-none">
          {t('content.flow.previewNone')}
        </p>
      )}
    </fieldset>
  );
}

function groupTitle(
  t: ReturnType<typeof useI18n>['t'],
  entry: TextEntry,
): string {
  switch (entry.group) {
    case 'scenario':
      return t('content.flow.group.scenario');
    case 'step':
      return t('content.flow.group.step', { n: String(entry.n ?? 0) });
    case 'hold':
      return t('content.flow.group.hold');
    default:
      return t('content.flow.group.beforeAfter', { n: String(entry.n ?? 0) });
  }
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
  const entries = textEntries(flow.scenario);
  const groups: { title: string; items: TextEntry[] }[] = [];
  for (const entry of entries) {
    const title = groupTitle(t, entry);
    const last = groups[groups.length - 1];
    if (last && last.title === title) last.items.push(entry);
    else groups.push({ title, items: [entry] });
  }

  return (
    <>
      <p className="text-sm" data-testid="flow-kind">
        {t('content.flow.kind', { renderer: String(flow.scenario.renderer) })}
      </p>
      {groups.map((group) => (
        <div
          key={group.title}
          className="flex flex-col gap-3 rounded-md border border-border p-3"
          data-testid="flow-group"
        >
          <span className="text-sm font-medium">{group.title}</span>
          {group.items.map((entry) => {
            const key = entry.path.join('.');
            const label = t(`content.flow.field.${entry.field}` as never, {
              n: String(entry.n ?? 0),
            });
            return entry.kind === 'pair' ? (
              <TextField
                key={key}
                label={label}
                value={pairAt(flow.scenario, entry.path)[lang] ?? ''}
                onChange={(value) =>
                  onChange({ scenario: withText(flow.scenario, entry.path, value, lang) })
                }
                multiline={entry.field.endsWith('Text') || entry.field === 'staticCaption'}
                rows={3}
                testId={`flow-text-${key}`}
                lang={lang}
              />
            ) : (
              <TextField
                key={key}
                label={label}
                value={lineAt(flow.scenario, entry.path)}
                onChange={(value) =>
                  onChange({ scenario: withText(flow.scenario, entry.path, value) })
                }
                testId={`flow-text-${key}`}
                lang="en"
              />
            );
          })}
        </div>
      ))}
      <Advanced flow={flow} onChange={onChange} />
    </>
  );
}

function Advanced({ flow, onChange }: { flow: FlowDraft; onChange: (next: FlowDraft) => void }) {
  const { t } = useI18n();
  const [text, setText] = useState(() => flowJson(flow.scenario));
  const [bad, setBad] = useState(false);
  // A text edit above changes the scenario: the box follows it, unless the person is in the middle of a JSON that does not parse.
  useEffect(() => {
    if (!bad) setText(flowJson(flow.scenario));
  }, [flow.scenario, bad]);
  return (
    <details data-testid="flow-advanced">
      <summary className="min-h-11 cursor-pointer text-sm font-medium">
        {t('content.flow.advanced')}
      </summary>
      <p className="text-xs text-muted-foreground">{t('content.flow.advancedHint')}</p>
      <textarea
        className="mt-2 min-h-64 w-full rounded-md border border-border bg-background p-2 font-mono text-xs"
        value={text}
        spellCheck={false}
        data-testid="flow-json"
        aria-invalid={bad}
        onChange={(event) => {
          setText(event.target.value);
          const scenario = flowFromJson(event.target.value);
          setBad(scenario === null);
          if (scenario) onChange({ scenario });
        }}
      />
      {bad && (
        <p role="alert" className="text-sm text-danger" data-testid="flow-json-error">
          {t('content.flow.advancedInvalid')}
        </p>
      )}
    </details>
  );
}
