import { useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/features/content/ConfirmDialog';
import type { ApiResult } from '@/features/content/contentApi';
import { useLoaded } from '@/features/content/useLoaded';
import { useI18n } from '@/i18n/I18nProvider';
import type { RuntimeConfig } from '@/lib/config';
import type { CvColors, CvPalette, CvPaletteList } from './cvApi';
import { COLOURS, colourIssue, contrast, isHex, sameColours } from './cvModel';
import type { ColourName } from './cvModel';
import { useCvApi } from './useCvApi';
import { usePaletteName } from './usePaletteName';

const CARD = 'flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4';
const FIELD = 'min-h-11 rounded-md border border-border bg-background px-3 text-sm';
const SMALL = 'min-h-11 border border-border text-sm';

/** The colour picker of a browser takes `#rrggbb` only; what is typed half way shows as black there. */
const pickerValue = (colour: string) => (isHex(colour) ? colour.toLowerCase() : '#000000');

interface Props {
  config: RuntimeConfig;
  colors: CvColors;
  /** The names of the colours that are wrong, here or by the server. */
  wrong: ReadonlySet<ColourName>;
  palettes: CvPalette[] | null;
  /** The sets could not be read. */
  failed: boolean;
  onReload: () => void;
  onColours: (colors: CvColors) => void;
}

export function usePalettes(config: RuntimeConfig) {
  const api = useCvApi(config);
  const loaded = useLoaded<CvPaletteList>(() => api.listPalettes(), 'cv-palettes');
  return {
    palettes: loaded.result?.kind === 'ok' ? (loaded.result.data.items ?? null) : null,
    failed: loaded.result !== null && loaded.result.kind !== 'ok',
    reload: loaded.reload,
  };
}

/** The right side: the colour sets and the five colours. */
export function ColourPanel({
  config,
  colors,
  wrong,
  palettes,
  failed,
  onReload,
  onColours,
}: Props) {
  const { t } = useI18n();
  const api = useCvApi(config);
  const paletteName = usePaletteName();
  const [selected, setSelected] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState<CvPalette | null>(null);
  const [newName, setNewName] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const matches = palettes?.filter((item) => sameColours(item.colors, colors)) ?? [];
  const active = matches.find((item) => item.id === selected)?.id ?? matches[0]?.id;

  /** Runs one change of the sets; the list is read again whatever came of it. */
  async function change<T>(call: () => Promise<ApiResult<T>>): Promise<T | null | undefined> {
    setBusy(true);
    setProblem(null);
    const result = await call();
    setBusy(false);
    onReload();
    if (result.kind === 'ok') {
      return result.data;
    }
    if (result.kind === 'invalid') {
      const taken = result.errors.some((error) => error.code === 'taken');
      const name = result.errors.some((error) => error.field === 'name');
      setProblem(t(taken ? 'cv.palette.taken' : name ? 'cv.palette.badName' : 'cv.status.invalid'));
    } else {
      setProblem(t(result.kind === 'conflict' ? 'cv.palette.conflict' : 'cv.status.failed'));
    }
    return undefined;
  }

  async function add(event: FormEvent) {
    event.preventDefault();
    const made = await change(() => api.createPalette({ name: newName, colors }));
    if (made) {
      setSelected(made.id);
      setNewName('');
    }
  }

  async function rename(event: FormEvent, item: CvPalette) {
    event.preventDefault();
    const name = renaming?.name ?? item.name;
    const done = await change(() =>
      api.updatePalette(item.id, item.version, { name, colors: item.colors }),
    );
    if (done !== undefined) {
      setRenaming(null);
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section className={CARD}>
        <h2 className="m-0 text-base font-semibold">{t('cv.palette.title')}</h2>
        {failed && (
          <div className="flex flex-col items-start gap-2">
            <p role="alert" className="m-0 text-sm text-danger">
              {t('cv.palette.loadFailed')}
            </p>
            <Button
              type="button"
              variant="ghost"
              className={SMALL}
              data-testid="cv-palette-retry"
              onClick={onReload}
            >
              {t('common.retry')}
            </Button>
          </div>
        )}
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {palettes?.map((item) => (
            <li key={item.id} className="flex flex-col gap-1">
              {renaming?.id === item.id ? (
                <form
                  className="flex flex-wrap gap-2"
                  onSubmit={(event) => void rename(event, item)}
                >
                  <input
                    className={`${FIELD} min-w-0 flex-1`}
                    aria-label={t('cv.palette.name')}
                    maxLength={40}
                    autoFocus
                    value={renaming.name}
                    data-testid={`cv-palette-name-${item.id}`}
                    onChange={(event) => setRenaming({ id: item.id, name: event.target.value })}
                  />
                  <Button
                    type="submit"
                    variant="ghost"
                    className={SMALL}
                    disabled={busy}
                    data-testid={`cv-palette-rename-ok-${item.id}`}
                  >
                    {t('cv.palette.saveName')}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className={SMALL}
                    onClick={() => setRenaming(null)}
                  >
                    {t('common.cancel')}
                  </Button>
                </form>
              ) : (
                <button
                  type="button"
                  className="flex min-h-11 w-full items-center gap-3 rounded-md border border-border bg-background px-3 py-1 text-left text-sm aria-pressed:border-accent aria-pressed:font-semibold"
                  aria-pressed={active === item.id}
                  data-testid={`cv-palette-use-${item.id}`}
                  onClick={() => {
                    setSelected(item.id);
                    onColours({ ...item.colors });
                  }}
                >
                  <span className="flex gap-0.5" aria-hidden="true">
                    {COLOURS.map((name) => (
                      <span
                        key={name}
                        className="h-5 w-3 rounded-sm border border-border"
                        style={{ background: item.colors[name] }}
                      />
                    ))}
                  </span>
                  <span className="min-w-0 flex-1 break-words">
                    {paletteName(item)}
                    {item.builtin && (
                      <span className="block text-xs font-normal text-muted-foreground">
                        {t('cv.palette.builtin')}
                      </span>
                    )}
                  </span>
                </button>
              )}
              {!item.builtin && renaming?.id !== item.id && (
                <div className="flex flex-wrap gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    className={SMALL}
                    data-testid={`cv-palette-rename-${item.id}`}
                    onClick={() => setRenaming({ id: item.id, name: item.name })}
                  >
                    {t('cv.palette.rename')}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className={SMALL}
                    disabled={
                      busy ||
                      selected !== item.id ||
                      sameColours(item.colors, colors) ||
                      wrong.size > 0
                    }
                    data-testid={`cv-palette-write-${item.id}`}
                    onClick={() =>
                      void change(() =>
                        api.updatePalette(item.id, item.version, { name: item.name, colors }),
                      )
                    }
                  >
                    {t('cv.palette.write')}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className={SMALL}
                    data-testid={`cv-palette-delete-${item.id}`}
                    onClick={() => setDeleting(item)}
                  >
                    {t('cv.palette.delete')}
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
        <form className="flex flex-col gap-1" onSubmit={(event) => void add(event)}>
          <label htmlFor="cv-palette-new" className="text-sm font-medium">
            {t('cv.palette.new')}
          </label>
          <div className="flex gap-2">
            <input
              id="cv-palette-new"
              className={`${FIELD} min-w-0 flex-1`}
              maxLength={40}
              value={newName}
              data-testid="cv-palette-new"
              onChange={(event) => setNewName(event.target.value)}
            />
            <Button
              type="submit"
              variant="ghost"
              className={SMALL}
              disabled={busy || wrong.size > 0 || newName.trim() === ''}
              data-testid="cv-palette-add"
            >
              {t('cv.palette.add')}
            </Button>
          </div>
        </form>
        {problem && (
          <p role="alert" className="m-0 text-sm text-danger" data-testid="cv-palette-problem">
            {problem}
          </p>
        )}
      </section>

      <fieldset className={`${CARD} m-0`}>
        <legend className="sr-only">{t('cv.colour.legend')}</legend>
        <h2 className="m-0 text-base font-semibold" aria-hidden="true">
          {t('cv.colour.legend')}
        </h2>
        {COLOURS.map((name) => {
          const bad = wrong.has(name);
          const ratio = contrast(colors[name]);
          const set = (value: string) => onColours({ ...colors, [name]: value });
          return (
            <div key={name} className="flex flex-col gap-1">
              <label htmlFor={`cv-colour-${name}`} className="text-sm">
                {t(`cv.colour.${name}`)}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label={t('cv.colour.pick', { name: t(`cv.colour.${name}`) })}
                  className="h-11 w-12 shrink-0 rounded-md border border-border bg-transparent"
                  value={pickerValue(colors[name])}
                  data-testid={`cv-picker-${name}`}
                  onChange={(event) => set(event.target.value.toUpperCase())}
                />
                <input
                  id={`cv-colour-${name}`}
                  type="text"
                  maxLength={7}
                  spellCheck={false}
                  className={`${FIELD} w-full min-w-0 font-mono`}
                  value={colors[name]}
                  aria-invalid={bad}
                  aria-describedby={bad ? `cv-error-${name}` : undefined}
                  data-testid={`cv-colour-${name}`}
                  onChange={(event) => set(event.target.value)}
                />
                <span
                  className={`shrink-0 rounded border px-1 font-mono text-xs ${
                    name !== 'divider' && colourIssue(name, colors[name])
                      ? 'text-danger'
                      : 'text-muted-foreground'
                  }`}
                  title={t('cv.colour.contrast')}
                >
                  {name === 'divider'
                    ? t('cv.colour.exempt')
                    : ratio === null
                      ? '–'
                      : `${ratio.toFixed(1)}:1`}
                </span>
              </div>
              {bad && (
                <p
                  id={`cv-error-${name}`}
                  className="m-0 text-sm text-danger"
                  data-testid={`cv-error-${name}`}
                >
                  {t(name === 'divider' ? 'cv.issue.colour' : 'cv.issue.textColour')}
                </p>
              )}
            </div>
          );
        })}
        <p className="m-0 text-xs text-muted-foreground">{t('cv.colour.hint')}</p>
      </fieldset>

      {deleting && (
        <ConfirmDialog
          testId="cv-delete-dialog"
          title={t('cv.palette.deleteTitle')}
          body={t('cv.palette.deleteBody', { name: deleting.name })}
          confirmLabel={t('cv.palette.delete')}
          busy={busy}
          onConfirm={() => {
            void change(() => api.deletePalette(deleting.id, deleting.version)).then(() =>
              setDeleting(null),
            );
          }}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
