import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nProvider';
import type { CvLayout, CvLayoutState, CvTemplate } from './cvApi';
import { MAX_CASES, moved } from './cvModel';

const TEMPLATES: readonly CvTemplate[] = ['classic', 'professional'];

const CARD = 'flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4';
const ITEM =
  'flex min-h-12 items-center gap-2 rounded-md border border-border bg-background py-1 pr-1 pl-3';
const ARROW = 'h-11 w-11 shrink-0 border border-border p-0';

function Arrows(props: {
  kind: 'section' | 'project';
  id: string;
  name: string;
  index: number;
  count: number;
  onStep: (step: -1 | 1) => void;
}) {
  const { t } = useI18n();
  return (['up', 'down'] as const).map((direction) => (
    <Button
      key={direction}
      type="button"
      variant="ghost"
      className={ARROW}
      aria-label={t(`cv.move.${direction}`, { name: props.name })}
      disabled={direction === 'up' ? props.index === 0 : props.index === props.count - 1}
      data-testid={`cv-${props.kind}-${direction}-${props.id}`}
      onClick={() => props.onStep(direction === 'up' ? -1 : 1)}
    >
      {direction === 'up' ? '↑' : '↓'}
    </Button>
  ));
}

interface Props {
  layout: CvLayout;
  projects: CvLayoutState['projects'];
  /** Says what is wrong with the choice of projects, or nothing. */
  projectError: string | null;
  onTemplate: (template: CvTemplate) => void;
  onChange: (next: CvLayout) => void;
}

/** The left side: the template, the sections with their order, and the projects. */
export function LayoutPanel({ layout, projects, projectError, onTemplate, onChange }: Props) {
  const { t } = useI18n();
  const [announcement, setAnnouncement] = useState('');
  const root = useRef<HTMLDivElement>(null);
  // The button that moved keeps the focus; at an end of the list it is disabled, so the other arrow takes it.
  const focusNext = useRef<[string, string] | null>(null);

  useEffect(() => {
    const wanted = focusNext.current;
    if (!wanted) {
      return;
    }
    focusNext.current = null;
    const find = (id: string) =>
      root.current?.querySelector<HTMLButtonElement>(`[data-testid="${id}"]:not(:disabled)`);
    (find(wanted[0]) ?? find(wanted[1]))?.focus();
  });

  function reorder(kind: 'section' | 'project', id: string, name: string, step: -1 | 1) {
    const [same, other] = step < 0 ? ['up', 'down'] : ['down', 'up'];
    focusNext.current = [`cv-${kind}-${same}-${id}`, `cv-${kind}-${other}-${id}`];
    const index =
      kind === 'section'
        ? layout.sections.findIndex((section) => section.id === id)
        : layout.projectIds.indexOf(id);
    onChange(
      kind === 'section'
        ? { ...layout, sections: moved(layout.sections, index, step) }
        : { ...layout, projectIds: moved(layout.projectIds, index, step) },
    );
    setAnnouncement(t('cv.moved', { name, position: String(index + step + 1) }));
  }

  const manual = layout.projectMode === 'manual';
  const chosen = layout.projectIds;
  const title = (id: string) =>
    projects.find((project) => project.id === id)?.title ?? t('cv.projects.gone');
  const listed = manual
    ? [...chosen, ...projects.map((project) => project.id).filter((id) => !chosen.includes(id))]
    : projects.map((project) => project.id);

  function pick(id: string, checked: boolean) {
    onChange({
      ...layout,
      projectIds: checked ? [...chosen, id] : chosen.filter((other) => other !== id),
    });
  }

  return (
    <div ref={root} className="flex min-w-0 flex-col gap-4">
      <p className="sr-only" aria-live="polite" data-testid="cv-announce">
        {announcement}
      </p>

      <fieldset className={`${CARD} m-0`}>
        <legend className="sr-only">{t('cv.template.legend')}</legend>
        <h2 className="m-0 text-base font-semibold" aria-hidden="true">
          {t('cv.template.legend')}
        </h2>
        <div className="grid grid-cols-2 gap-2">
          {TEMPLATES.map((template) => (
            <label
              key={template}
              className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-border bg-background px-3 text-sm has-checked:border-accent"
            >
              <input
                type="radio"
                name="cv-template"
                checked={layout.template === template}
                data-testid={`cv-template-${template}`}
                onChange={() => onTemplate(template)}
              />
              {t(`cv.template.${template}`)}
            </label>
          ))}
        </div>
        <p className="m-0 text-sm text-muted-foreground">
          {t(`cv.template.${layout.template}Hint`)}
        </p>
      </fieldset>

      <section className={CARD}>
        <h2 className="m-0 text-base font-semibold">{t('cv.sections.title')}</h2>
        <p className="m-0 text-sm text-muted-foreground">{t('cv.sections.hint')}</p>
        <ol className="m-0 flex list-none flex-col gap-1 p-0">
          {layout.sections.map((section, index) => {
            const name = t(`cv.section.${section.id}`);
            return (
              <li key={section.id} className={ITEM}>
                <span
                  className={`min-w-0 flex-1 text-sm ${section.visible ? '' : 'text-muted-foreground line-through'}`}
                >
                  {index + 1}. {name}
                </span>
                {section.id === 'experience' ? (
                  <span className="text-xs text-muted-foreground">{t('cv.sections.always')}</span>
                ) : (
                  <label className="flex min-h-11 items-center gap-1 text-xs">
                    <input
                      type="checkbox"
                      checked={section.visible}
                      aria-label={t('cv.sections.show', { name })}
                      data-testid={`cv-section-visible-${section.id}`}
                      onChange={(event) =>
                        onChange({
                          ...layout,
                          sections: layout.sections.map((other) =>
                            other.id === section.id
                              ? { ...other, visible: event.target.checked }
                              : other,
                          ),
                        })
                      }
                    />
                    {t('cv.sections.visible')}
                  </label>
                )}
                <Arrows
                  kind="section"
                  id={section.id}
                  name={name}
                  index={index}
                  count={layout.sections.length}
                  onStep={(step) => reorder('section', section.id, name, step)}
                />
              </li>
            );
          })}
        </ol>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input
            type="checkbox"
            role="switch"
            checked={layout.includeFreelance}
            data-testid="cv-freelance"
            onChange={(event) => onChange({ ...layout, includeFreelance: event.target.checked })}
          />
          {t('cv.freelance')}
        </label>
      </section>

      <section className={CARD}>
        <h2 className="m-0 text-base font-semibold">{t('cv.projects.title')}</h2>
        <div className="flex gap-2" role="group" aria-label={t('cv.projects.mode')}>
          {(['auto', 'manual'] as const).map((mode) => (
            <Button
              key={mode}
              type="button"
              variant={layout.projectMode === mode ? 'primary' : 'ghost'}
              className="min-h-11 border border-border"
              aria-pressed={layout.projectMode === mode}
              data-testid={`cv-mode-${mode}`}
              onClick={() =>
                onChange({
                  ...layout,
                  projectMode: mode,
                  projectIds: mode === 'auto' ? [] : chosen,
                })
              }
            >
              {t(`cv.projects.${mode}`)}
            </Button>
          ))}
        </div>
        <p className="m-0 text-sm text-muted-foreground">
          {manual
            ? t('cv.projects.manualHint', { count: String(chosen.length) })
            : t('cv.projects.autoHint')}
        </p>
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {listed.map((id, index) => {
            const position = chosen.indexOf(id);
            const isCase = manual ? position >= 0 : index < MAX_CASES;
            const kind = isCase ? t('cv.projects.case') : t('cv.projects.short');
            const text = (
              <span className="min-w-0 flex-1 text-sm break-words">
                {title(id)}
                <span className="block text-xs text-muted-foreground">
                  {manual && isCase ? `${kind} #${position + 1}` : kind}
                </span>
              </span>
            );
            return (
              <li key={id} className={ITEM}>
                {manual ? (
                  <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2">
                    <input
                      type="checkbox"
                      checked={position >= 0}
                      disabled={position < 0 && chosen.length >= MAX_CASES}
                      data-testid={`cv-pick-${id}`}
                      onChange={(event) => pick(id, event.target.checked)}
                    />
                    {text}
                  </label>
                ) : (
                  text
                )}
                {manual && position >= 0 ? (
                  <Arrows
                    kind="project"
                    id={id}
                    name={title(id)}
                    index={position}
                    count={chosen.length}
                    onStep={(step) => reorder('project', id, title(id), step)}
                  />
                ) : null}
              </li>
            );
          })}
        </ul>
        {projectError && (
          <p role="alert" className="m-0 text-sm text-danger" data-testid="cv-error-projects">
            {projectError}
          </p>
        )}
      </section>
    </div>
  );
}
