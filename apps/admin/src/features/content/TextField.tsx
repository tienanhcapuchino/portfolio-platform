import { useId } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useI18n } from '@/i18n/I18nProvider';
import { cn } from '@/lib/cn';

/**
 * A labelled text field with its counter and the errors that came back for it (BR1.2). The errors sit in a live region
 * tied to the field, so a screen reader says them without the focus moving (BR14.5).
 */
export function TextField({
  label,
  value,
  onChange,
  max,
  multiline = false,
  rows = 4,
  errors = [],
  hint,
  placeholder,
  testId,
  disabled = false,
  type = 'text',
  lang,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  max?: number;
  multiline?: boolean;
  rows?: number;
  errors?: readonly string[];
  hint?: string;
  placeholder?: string;
  testId: string;
  disabled?: boolean;
  type?: 'text' | 'month';
  /** The language of the text, so a screen reader pronounces it right when the admin is in the other language. */
  lang?: 'vi' | 'en';
}) {
  const { t } = useI18n();
  const id = useId();
  const over = max !== undefined && value.length > max;
  const invalid = errors.length > 0 || over;
  const describedBy = [
    hint ? `${id}-hint` : '',
    max !== undefined ? `${id}-count` : '',
    `${id}-errors`,
  ]
    .filter(Boolean)
    .join(' ');
  const shared = {
    id,
    value,
    disabled,
    lang,
    placeholder,
    'aria-invalid': invalid,
    'aria-describedby': describedBy,
    'data-testid': testId,
    onChange: (event: { target: { value: string } }) => onChange(event.target.value),
  };
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id}>{label}</Label>
      {multiline ? (
        <textarea
          {...shared}
          rows={rows}
          className={cn(
            'w-full rounded-md border border-input bg-background p-3 text-sm text-foreground',
            'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring',
            'aria-[invalid=true]:border-danger',
          )}
        />
      ) : (
        <Input {...shared} type={type} />
      )}
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {max !== undefined && (
        <p
          id={`${id}-count`}
          className={cn('text-xs', over ? 'text-danger' : 'text-muted-foreground')}
          data-testid={`${testId}-count`}
        >
          {t('content.editor.count', {
            count: value.length.toLocaleString('en-US'),
            max: max.toLocaleString('en-US'),
          })}
        </p>
      )}
      <div id={`${id}-errors`} role="status" aria-live="polite">
        {errors.map((text) => (
          <p key={text} className="text-sm text-danger" data-testid={`${testId}-error`}>
            {text}
          </p>
        ))}
      </div>
    </div>
  );
}
