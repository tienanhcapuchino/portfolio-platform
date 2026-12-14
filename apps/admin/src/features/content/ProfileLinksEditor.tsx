import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useI18n } from '@/i18n/I18nProvider';
import { LIMITS, LINK_KINDS, linkUrlValid } from './limits';

export interface LinkRow {
  /** Only for React: the order of the rows is the display order. */
  key: string;
  kind: string;
  label: string;
  url: string;
}

let counter = 0;
export const newLinkKey = () => `link-${(counter += 1)}`;

/** True when every row has an address that fits its kind and a label within the limit (BR5.5). */
export function linksValid(links: readonly LinkRow[]): boolean {
  return links.every(
    (row) => linkUrlValid(row.kind, row.url.trim()) && row.label.length <= LIMITS.linkLabel,
  );
}

/**
 * The links of the profile (BR5.5): kind, label, address and the order they have on the site. Up and Down move a row
 * for the keyboard; the order is the display order. An email needs `mailto:`, every other kind an http or https address.
 */
export function ProfileLinksEditor({
  links,
  showErrors,
  onChange,
}: {
  links: readonly LinkRow[];
  showErrors: boolean;
  onChange: (links: LinkRow[]) => void;
}) {
  const { t } = useI18n();

  function update(index: number, patch: Partial<LinkRow>) {
    onChange(links.map((row, at) => (at === index ? { ...row, ...patch } : row)));
  }

  function move(index: number, step: -1 | 1) {
    const target = index + step;
    if (target < 0 || target >= links.length) return;
    const next = [...links];
    [next[index], next[target]] = [next[target]!, next[index]!];
    onChange(next);
  }

  return (
    <fieldset className="flex flex-col gap-3" data-testid="links-editor">
      <legend className="text-sm font-medium">{t('content.links.title')}</legend>
      {links.length === 0 && (
        <p className="text-sm text-muted-foreground" data-testid="links-empty">
          {t('content.links.empty')}
        </p>
      )}
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {links.map((row, index) => {
          const urlBad = showErrors && !linkUrlValid(row.kind, row.url.trim());
          const labelBad = row.label.length > LIMITS.linkLabel;
          const base = `link-${index}`;
          return (
            <li
              key={row.key}
              className="rounded-md border border-border p-3"
              data-testid="link-row"
            >
              <div className="grid gap-2 md:grid-cols-[10rem_1fr_2fr]">
                <div className="flex flex-col gap-1">
                  <Label htmlFor={`${base}-kind`}>{t('content.links.kind')}</Label>
                  <select
                    id={`${base}-kind`}
                    value={row.kind}
                    className="min-h-10 rounded-md border border-input bg-background px-2 text-sm"
                    data-testid="link-kind"
                    onChange={(event) => update(index, { kind: event.target.value })}
                  >
                    {/* A kind this build does not know is listed as it is, so the screen shows what is saved. */}
                    {[
                      ...LINK_KINDS,
                      ...(LINK_KINDS.some((known) => known === row.kind) ? [] : [row.kind]),
                    ].map((kind) => (
                      <option key={kind} value={kind}>
                        {kind}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <Label htmlFor={`${base}-label`}>{t('content.links.label')}</Label>
                  <Input
                    id={`${base}-label`}
                    value={row.label}
                    aria-invalid={labelBad}
                    data-testid="link-label"
                    onChange={(event) => update(index, { label: event.target.value })}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <Label htmlFor={`${base}-url`}>{t('content.links.url')}</Label>
                  <Input
                    id={`${base}-url`}
                    value={row.url}
                    aria-invalid={urlBad}
                    aria-describedby={`${base}-url-error`}
                    data-testid="link-url"
                    onChange={(event) => update(index, { url: event.target.value })}
                  />
                  <p
                    id={`${base}-url-error`}
                    role="status"
                    className="text-sm text-danger"
                    data-testid="link-url-error"
                  >
                    {urlBad
                      ? t(row.kind === 'Email' ? 'content.links.badEmail' : 'content.links.badUrl')
                      : ''}
                  </p>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  variant="ghost"
                  className="min-h-11"
                  disabled={index === 0}
                  aria-label={t('content.links.moveUp', { n: String(index + 1) })}
                  data-testid="link-up"
                  onClick={() => move(index, -1)}
                >
                  {t('content.move.up')}
                </Button>
                <Button
                  variant="ghost"
                  className="min-h-11"
                  disabled={index === links.length - 1}
                  aria-label={t('content.links.moveDown', { n: String(index + 1) })}
                  data-testid="link-down"
                  onClick={() => move(index, 1)}
                >
                  {t('content.move.down')}
                </Button>
                <Button
                  variant="ghost"
                  className="min-h-11 text-danger"
                  aria-label={t('content.links.removeN', { n: String(index + 1) })}
                  data-testid="link-remove"
                  onClick={() => onChange(links.filter((_, at) => at !== index))}
                >
                  {t('content.links.remove')}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      <div>
        <Button
          variant="ghost"
          className="min-h-11"
          data-testid="link-add"
          onClick={() =>
            onChange([...links, { key: newLinkKey(), kind: 'Website', label: '', url: '' }])
          }
        >
          {t('content.links.add')}
        </Button>
      </div>
    </fieldset>
  );
}
