import { useId } from 'react';
import { Label } from '@/components/ui/label';
import { useI18n } from '@/i18n/I18nProvider';
import type { Language } from './contentApi';
import {
  CASE_FIGURES,
  PICTURES,
  SHOWCASE_LIMITS,
  STATUSES,
  type ShowcaseDraft,
} from './projectShowcase';
import { TextField } from './TextField';

const ORDERS_OF_THREE = ['1', '2', '3'] as const;
const ORDERS_OF_FOUR = ['1', '2', '3', '4'] as const;

function Choice({
  label,
  value,
  options,
  none,
  onChange,
  testId,
}: {
  label: string;
  value: string;
  options: readonly { value: string; text: string }[];
  /** The text of the empty choice; without it there is none. */
  none?: string;
  onChange: (value: string) => void;
  testId: string;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id}>{label}</Label>
      <select
        id={id}
        className="min-h-11 rounded-md border border-input bg-background px-3 text-sm text-foreground"
        value={value}
        data-testid={testId}
        onChange={(event) => onChange(event.target.value)}
      >
        {none !== undefined && <option value="">{none}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.text}
          </option>
        ))}
      </select>
    </div>
  );
}

const plain = (values: readonly string[]) => values.map((value) => ({ value, text: value }));

/**
 * How the home page and the list show a project (`showcase` of the api): the short name, the line of the cards, the status,
 * the drawing, the places among the featured, the departure board and the figure of the band under the hero. The texts follow
 * the open language tab.
 */
export function ProjectShowcaseFields({
  showcase,
  lang,
  onChange,
  disabled,
  errorsOf,
  invalid,
}: {
  showcase: ShowcaseDraft;
  lang: Language;
  onChange: (next: ShowcaseDraft) => void;
  disabled: boolean;
  /** The texts of the errors the API gave for a field, such as `showcase.shortName`. */
  errorsOf: (field: string) => string[];
  /** Whether the API refused anything in here. */
  invalid: boolean;
}) {
  const { t } = useI18n();
  const set = (patch: Partial<ShowcaseDraft>) => onChange({ ...showcase, ...patch });
  const setBoard = (patch: Partial<ShowcaseDraft['board']>) =>
    set({ board: { ...showcase.board, ...patch } });
  const setProof = (patch: Partial<ShowcaseDraft['proof']>) =>
    set({ proof: { ...showcase.proof, ...patch } });
  const none = t('content.showcase.none');

  return (
    <fieldset
      className="flex flex-col gap-4 rounded-md border border-border p-3"
      disabled={disabled}
      data-testid="project-showcase"
    >
      <legend className="px-1 text-sm font-medium">{t('content.showcase.title')}</legend>

      <TextField
        label={t('content.showcase.shortName')}
        value={showcase.shortName[lang]}
        onChange={(value) => set({ shortName: { ...showcase.shortName, [lang]: value } })}
        max={SHOWCASE_LIMITS.shortName}
        hint={t('content.showcase.shortNameHint')}
        errors={errorsOf('showcase.shortName')}
        testId="project-short-name-input"
        disabled={disabled}
        lang={lang}
      />
      <TextField
        label={t('content.showcase.oneLiner')}
        value={showcase.oneLiner[lang]}
        onChange={(value) => set({ oneLiner: { ...showcase.oneLiner, [lang]: value } })}
        max={SHOWCASE_LIMITS.oneLiner}
        multiline
        rows={2}
        errors={errorsOf('showcase.oneLiner')}
        testId="project-one-liner-input"
        disabled={disabled}
        lang={lang}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Choice
          label={t('content.showcase.status')}
          value={showcase.status}
          options={STATUSES.map((value) => ({
            value,
            text: t(`content.showcase.status.${value}`),
          }))}
          onChange={(status) => set({ status })}
          testId="project-status-select"
        />
        <Choice
          label={t('content.showcase.picture')}
          value={showcase.picture}
          options={plain(PICTURES)}
          none={none}
          onChange={(picture) => set({ picture })}
          testId="project-picture-select"
        />
        <Choice
          label={t('content.showcase.featuredOrder')}
          value={showcase.featuredOrder}
          options={plain(ORDERS_OF_THREE)}
          none={none}
          onChange={(featuredOrder) => set({ featuredOrder })}
          testId="project-featured-order-select"
        />
        <Choice
          label={t('content.showcase.homeCaseOrder')}
          value={showcase.homeCaseOrder}
          options={plain(ORDERS_OF_THREE)}
          none={none}
          onChange={(homeCaseOrder) => set({ homeCaseOrder })}
          testId="project-case-order-select"
        />
        <Choice
          label={t('content.showcase.caseFigure')}
          value={showcase.caseFigure}
          options={plain(CASE_FIGURES)}
          none={none}
          onChange={(caseFigure) => set({ caseFigure })}
          testId="project-case-figure-select"
        />
      </div>

      <span className="text-sm font-medium">{t('content.showcase.board')}</span>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label={t('content.showcase.boardTitle')}
          value={showcase.board.title}
          onChange={(title) => setBoard({ title })}
          max={SHOWCASE_LIMITS.board}
          errors={errorsOf('showcase.board.title')}
          testId="project-board-title-input"
          disabled={disabled}
        />
        <TextField
          label={t('content.showcase.boardWhere')}
          value={showcase.board.where}
          onChange={(where) => setBoard({ where })}
          max={SHOWCASE_LIMITS.board}
          errors={errorsOf('showcase.board.where')}
          testId="project-board-where-input"
          disabled={disabled}
        />
      </div>

      <span className="text-sm font-medium">{t('content.showcase.proof')}</span>
      <div className="grid gap-4 sm:grid-cols-2">
        <Choice
          label={t('content.showcase.proofOrder')}
          value={showcase.proof.order}
          options={plain(ORDERS_OF_FOUR)}
          none={none}
          onChange={(order) => setProof({ order })}
          testId="project-proof-order-select"
        />
        <TextField
          label={t('content.showcase.proofValue')}
          value={showcase.proof.value}
          onChange={(value) => setProof({ value })}
          max={SHOWCASE_LIMITS.proofValue}
          errors={errorsOf('showcase.proof.value')}
          testId="project-proof-value-input"
          disabled={disabled}
        />
      </div>
      <TextField
        label={t('content.showcase.proofLabel')}
        value={showcase.proof.label[lang]}
        onChange={(value) => setProof({ label: { ...showcase.proof.label, [lang]: value } })}
        max={SHOWCASE_LIMITS.proofText}
        errors={errorsOf('showcase.proof.label')}
        testId="project-proof-label-input"
        disabled={disabled}
        lang={lang}
      />
      <TextField
        label={t('content.showcase.proofName')}
        value={showcase.proof.name[lang]}
        onChange={(value) => setProof({ name: { ...showcase.proof.name, [lang]: value } })}
        max={SHOWCASE_LIMITS.proofText}
        errors={errorsOf('showcase.proof.name')}
        testId="project-proof-name-input"
        disabled={disabled}
        lang={lang}
      />

      {invalid && (
        <p role="alert" className="text-sm text-danger" data-testid="project-showcase-error">
          {t('content.showcase.invalid')}
        </p>
      )}
    </fieldset>
  );
}
