import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useI18n } from '@/i18n/I18nProvider';
import type { Language } from './contentApi';
import { LIMITS } from './limits';
import { TextField } from './TextField';

/** The closed list of icons the site can draw for a hobby (the same ten as the public site). */
export const HOBBY_ICONS = [
  'wrench',
  'headphones',
  'plane',
  'camera',
  'bike',
  'book',
  'music',
  'coffee',
  'gamepad',
  'mountain',
] as const;

export interface HobbyRow {
  key: string;
  icon: string;
  text: { vi: string; en: string };
}

let counter = 0;
export const newHobbyKey = () => `hobby-${(counter += 1)}`;

export const blankHobby = (): HobbyRow => ({
  key: newHobbyKey(),
  icon: HOBBY_ICONS[0],
  text: { vi: '', en: '' },
});

/** The things the owner does off duty: an icon from the list and one sentence in each language, at most six. */
export function HobbiesEditor({
  rows,
  lang,
  onChange,
}: {
  rows: HobbyRow[];
  lang: Language;
  onChange: (rows: HobbyRow[]) => void;
}) {
  const { t } = useI18n();
  const set = (key: string, patch: Partial<HobbyRow>) =>
    onChange(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  return (
    <fieldset
      className="flex flex-col gap-3 rounded-md border border-border p-3"
      data-testid="profile-hobbies"
    >
      <legend className="px-1 text-sm font-medium">{t('content.hobbies.title')}</legend>
      <p className="text-xs text-muted-foreground">{t('content.hobbies.hint')}</p>
      {rows.map((row, index) => (
        <div
          key={row.key}
          className="grid items-end gap-2 sm:grid-cols-[10rem_1fr_auto]"
          data-testid="profile-hobby-row"
        >
          <div className="flex flex-col gap-1">
            <Label htmlFor={`${row.key}-icon`}>{t('content.hobbies.icon')}</Label>
            <select
              id={`${row.key}-icon`}
              className="min-h-11 rounded-md border border-border bg-background px-2"
              value={row.icon}
              data-testid="profile-hobby-icon"
              onChange={(event) => set(row.key, { icon: event.target.value })}
            >
              {HOBBY_ICONS.map((icon) => (
                <option key={icon} value={icon}>
                  {t(`content.hobbies.icon.${icon}`)}
                </option>
              ))}
            </select>
          </div>
          <TextField
            label={t('content.hobbies.text')}
            value={row.text[lang]}
            onChange={(value) => set(row.key, { text: { ...row.text, [lang]: value } })}
            max={LIMITS.hobbyText}
            testId="profile-hobby-text"
            lang={lang}
          />
          <Button
            type="button"
            variant="ghost"
            className="min-h-11"
            aria-label={t('content.hobbies.remove', { n: String(index + 1) })}
            data-testid="profile-hobby-remove"
            onClick={() => onChange(rows.filter((other) => other.key !== row.key))}
          >
            ×
          </Button>
        </div>
      ))}
      {rows.length < LIMITS.hobbyCount && (
        <div>
          <Button
            type="button"
            variant="ghost"
            className="min-h-11"
            data-testid="profile-hobby-add"
            onClick={() => onChange([...rows, blankHobby()])}
          >
            {t('content.hobbies.add')}
          </Button>
        </div>
      )}
    </fieldset>
  );
}
