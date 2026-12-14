import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import type { FieldIssue } from '@/features/content/contentApi';
import { failureText, issueText } from '@/features/content/issueText';
import {
  experienceKindOf,
  isBlank,
  isPublishedState,
  linkKindOf,
  linkUrlValid,
  localizedBody,
  localizedOf,
  slugify,
} from '@/features/content/limits';
import { InUseDialog } from '@/features/media/InUseDialog';
import { I18nProvider, LANGUAGE_STORAGE_KEY } from '@/i18n/I18nProvider';
import { dictionaries } from '@/i18n/messages';
import type { MessageKey } from '@/i18n/messages';
import { contentEn, contentVi } from '@/i18n/contentMessages';
import { renderApp } from '../support/render';
import { problem, server } from '../support/server';
import { BASE, fakeContent, project } from './fakeContent';

const t =
  (lang: 'vi' | 'en') =>
  (key: MessageKey, values: Record<string, string> = {}) =>
    Object.entries(values).reduce(
      (text, [name, value]) => text.replaceAll(`{${name}}`, value),
      dictionaries[lang][key],
    );

const issue = (over: Partial<FieldIssue>): FieldIssue => ({
  field: 'title',
  code: 'too_long',
  lang: null,
  line: null,
  column: null,
  component: null,
  ...over,
});

describe('slug, limits and links', () => {
  it('makes a slug without accents, with single hyphens, at most 100 characters', () => {
    expect(slugify('  Đường đến Sài Gòn!! ')).toBe('duong-den-sai-gon');
    expect(slugify('A -- B __ C')).toBe('a-b-c');
    expect(slugify('***')).toBe('');
    expect(slugify('a'.repeat(150))).toHaveLength(100);
    expect(slugify(`${'a'.repeat(99)} b`)).toBe('a'.repeat(99));
  });

  it('treats a text of spaces as blank', () => {
    expect(isBlank('  \n ')).toBe(true);
    expect(isBlank(null)).toBe(true);
    expect(isBlank(' x ')).toBe(false);
  });

  it('turns a blank text into null for the API and null into an empty text for the form', () => {
    expect(localizedBody({ vi: ' ', en: 'x' })).toEqual({ vi: null, en: 'x' });
    expect(localizedOf({ vi: null, en: 'x' })).toEqual({ vi: '', en: 'x' });
    expect(localizedOf(null)).toEqual({ vi: '', en: '' });
  });

  it.each([
    ['Email', 'mailto:me@example.test', true],
    ['Email', 'me@example.test', false],
    ['Email', 'https://example.test', false],
    ['Github', 'https://github.com/x', true],
    ['Github', 'http://github.com/x', true],
    ['Github', 'ftp://github.com/x', false],
    ['Website', 'javascript:alert(1)', false],
    ['Website', 'https://exa mple.test', false],
    ['Website', '', false],
    ['Website', `https://example.test/${'a'.repeat(500)}`, false],
  ])('judges %s %s as %s', (kind, url, valid) => {
    expect(linkUrlValid(kind, url)).toBe(valid);
  });
});

describe('the kind of a link', () => {
  it('takes the lower case names of the API to the names of the form, and any other name to Other', () => {
    expect(linkKindOf('email')).toBe('Email');
    expect(linkKindOf('github')).toBe('Github');
    expect(linkKindOf('Linkedin')).toBe('Linkedin');
    expect(linkKindOf('something-new')).toBe('something-new');
    expect(linkUrlValid(linkKindOf('email'), 'mailto:me@example.test')).toBe(true);
  });
});

describe('the names the API sends in lower case', () => {
  it('reads a publication state without regard to the case', () => {
    expect(isPublishedState('published')).toBe(true);
    expect(isPublishedState('Published')).toBe(true);
    expect(isPublishedState('draft')).toBe(false);
    expect(isPublishedState('scheduled')).toBe(false);
    expect(isPublishedState(undefined)).toBe(false);
  });

  it('takes the kind of an experience to the names of the form', () => {
    expect(experienceKindOf('education')).toBe('Education');
    expect(experienceKindOf('work')).toBe('Work');
    expect(experienceKindOf('something-new')).toBe('something-new');
  });
});

describe('the texts of the screens', () => {
  it('has every key in both languages with the same placeholders', () => {
    const keys = Object.keys(contentVi) as (keyof typeof contentVi)[];
    const placeholders = (text: string) =>
      [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
    for (const key of keys) {
      expect(contentEn[key], key).toBeTruthy();
      expect(placeholders(contentEn[key]), key).toEqual(placeholders(contentVi[key]));
    }
    expect(Object.keys(contentEn).sort()).toEqual([...keys].sort());
  });

  it('says an error in the language of the admin, with its place for a Markdown error', () => {
    const tooLong = issue({});
    const place = issue({
      code: 'component_not_allowed',
      field: 'body',
      line: 3,
      column: 1,
      component: 'danger',
    });

    expect(issueText(t('en'), tooLong)).toBe('At most 120 characters.');
    expect(issueText(t('vi'), tooLong)).toBe('Tối đa 120 ký tự.');
    expect(issueText(t('en'), issue({ field: 'summary' }))).toBe('At most 300 characters.');
    expect(issueText(t('en'), issue({ field: 'summary' }), 5000)).toBe('At most 5,000 characters.');
    expect(issueText(t('en'), place)).toContain('Line 3, column 1:');
    expect(issueText(t('vi'), place)).toContain('Dòng 3, cột 1:');
    expect(issueText(t('en'), issue({ code: 'unknown_thing' }))).toBe('The value is not valid.');
  });

  it('says every other kind of failure in one text of its own', () => {
    const say = t('en');
    expect(failureText(say, { kind: 'conflict', current: null })).toContain('changed elsewhere');
    expect(failureText(say, { kind: 'state', code: 'project_not_deleted' })).toContain(
      'no longer in the trash',
    );
    expect(failureText(say, { kind: 'too-large' })).toContain('too large');
    expect(failureText(say, { kind: 'rate-limited' })).toContain('Too many requests');
    expect(failureText(say, { kind: 'failed' })).toContain('Something went wrong');
  });
});

describe('the screens in Vietnamese', () => {
  it('shows the list, the states and the buttons in Vietnamese when the owner chose it', async () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'vi');
    fakeContent({ projects: [project(1)] });
    renderApp('/projects');

    expect(await screen.findByRole('heading', { level: 1, name: 'Dự án' })).toBeInTheDocument();
    expect(await screen.findByTestId('project-en')).toHaveTextContent('Nháp');
    expect(screen.getByTestId('project-new')).toHaveTextContent('Dự án mới');
    expect(screen.getByTestId('projects-pager-status')).toHaveTextContent('Trang 1 / 1 · 1 mục');
  });

  it('says a failed save in Vietnamese and never shows the text of the API', async () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'vi');
    fakeContent({ projects: [project(1)] });
    server.use(http.put(`${BASE}/projects/:id`, () => problem(413, 'request_too_large')));
    const user = userEvent.setup();
    renderApp(`/projects/${project(1).id}`);

    await user.type(await screen.findByTestId('project-title-input'), '!');
    await user.click(screen.getByTestId('project-save'));

    expect(await screen.findByTestId('editor-banner')).toHaveTextContent('Nội dung quá lớn');
    expect(document.body).not.toHaveTextContent('request_too_large');
  });
});

describe('what keeps an image from being deleted (BR10.4)', () => {
  it('names a policy page and the profile as such, and a project in the trash', async () => {
    const item = { id: 'i', fileName: 'x.png' } as never;
    render(
      <I18nProvider>
        <InUseDialog
          item={item}
          usages={[
            { kind: 'project', id: '1', title: 'Project A', deleted: true },
            { kind: 'sitepage', id: '2', title: 'Privacy', deleted: false },
            { kind: 'profile', id: '3', title: 'Profile', deleted: false },
          ]}
          onClose={() => undefined}
        />
      </I18nProvider>,
    );

    const items = await screen.findAllByTestId('media-inuse-item');
    await waitFor(() => expect(items).toHaveLength(3));
    expect(items[0]).toHaveTextContent('Project A');
    expect(items[1]).toHaveTextContent('Privacy (policy page)');
    expect(items[2]).toHaveTextContent('Profile (profile)');
  });
});
