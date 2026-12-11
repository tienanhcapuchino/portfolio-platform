import { render, screen } from '@testing-library/react';
import ContactPage, { generateMetadata } from '@/app/[locale]/contact/page';
import CvPage from '@/app/[locale]/cv/page';
import { translator } from '@/lib/i18n';
import { ApiUnavailableError } from '@/lib/api/api-fetch';
import { SITE_KEY, params } from './support';

const content = vi.hoisted(() => ({
  getPage: vi.fn(),
  getProfilePage: vi.fn(),
  getCvAvailability: vi.fn(),
}));
vi.mock('@/lib/api/content', () => content);
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

const ok = <T,>(data: T) => ({ kind: 'ok' as const, data, stale: false });

const on = () => {
  vi.stubEnv('FEATURE_CONTACT', 'true');
  vi.stubEnv('TURNSTILE_SITE_KEY', SITE_KEY);
};

beforeEach(() => {
  vi.clearAllMocks();
  content.getPage.mockResolvedValue(ok({}));
  content.getProfilePage.mockResolvedValue(ok({ profile: null, experiences: [], skills: [] }));
  content.getCvAvailability.mockResolvedValue(ok({ en: true, vi: true }));
});
afterEach(() => vi.unstubAllEnvs());

describe('the contact page', () => {
  it.each([
    ['off', 'false', SITE_KEY],
    ['without a site key', 'true', ''],
  ])('does not exist when it is %s', async (_name, flag, key) => {
    vi.stubEnv('FEATURE_CONTACT', flag);
    vi.stubEnv('TURNSTILE_SITE_KEY', key);

    await expect(ContactPage(params('en'))).rejects.toThrow('NEXT_NOT_FOUND');
    await expect(generateMetadata(params('en'))).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('may be indexed and names both languages', async () => {
    on();

    const metadata = await generateMetadata(params('vi'));

    expect(metadata.title).toEqual({ absolute: 'Liên hệ' });
    expect(metadata.robots).toBeUndefined();
    expect(metadata.alternates).toMatchObject({
      canonical: 'http://localhost:3000/vi/contact',
      languages: { en: 'http://localhost:3000/contact' },
    });
  });

  it('shows the note with a link to the privacy page', async () => {
    on();

    render(await ContactPage(params('vi')));

    expect(screen.getByTestId('contact-privacy-note')).toHaveTextContent('6 tháng');
    expect(screen.getByTestId('contact-privacy-link')).toHaveAttribute('href', '/vi/privacy');
  });

  it.each([
    ['there is none', () => content.getPage.mockResolvedValue({ kind: 'not-found' })],
    ['the API fails', () => content.getPage.mockRejectedValue(new ApiUnavailableError('down'))],
  ])('keeps the note and the form, without the link, when %s', async (_name, arrange) => {
    on();
    arrange();

    render(await ContactPage(params('en')));

    expect(screen.getByTestId('contact-privacy-note')).toHaveTextContent('after 6 months');
    expect(screen.queryByTestId('contact-privacy-link')).toBeNull();
    expect(screen.getByTestId('contact-form')).toBeInTheDocument();
  });
});

describe('the way in from the other pages (US1.1)', () => {
  it('is on the CV page only while contact is on', async () => {
    const closed = render(await CvPage(params('en')));
    expect(screen.queryByTestId('cv-contact')).toBeNull();
    closed.unmount();
    on();

    render(await CvPage(params('vi')));

    expect(screen.getByTestId('cv-contact')).toHaveAttribute('href', '/vi/contact');
    expect(screen.getByTestId('cv-contact')).toHaveTextContent('Liên hệ với tôi');
  });

  it('has the same words in both languages', () => {
    expect(translator('en')('home.hero.contact')).toBe('Contact me');
    expect(translator('vi')('home.hero.contact')).toBe('Liên hệ với tôi');
  });
});
