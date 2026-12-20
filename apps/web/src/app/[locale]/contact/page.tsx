import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ContactForm, type ContactTexts } from '@/components/contact/ContactForm';
import { getPage, getProfilePage } from '@/lib/api/content';
import { safeUrl } from '@/components/markdown/safe-url';
import { LOCALES, features, turnstileSiteKey, type Locale } from '@/lib/config';
import { linkOfKind } from '@/lib/content/localized';
import { translator } from '@/lib/i18n';
import { localizedPath } from '@/lib/locale-path';
import { avatarShareImage, profileOrNull, resolveLocale, type LocaleParams } from '@/lib/page-data';
import { buildMetadata } from '@/lib/seo';

/** The site key while the contact page exists; otherwise the address does not exist (US1.1). */
async function load(props: LocaleParams) {
  const locale = await resolveLocale(props);
  const siteKey = turnstileSiteKey();
  if (!features().contact || siteKey === null) {
    notFound();
  }
  return { locale, siteKey };
}

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  const { locale } = await load(props);
  const t = translator(locale);
  return buildMetadata({
    locale,
    path: '/contact',
    title: t('contact.title'),
    description: t('seo.contact.description'),
    available: LOCALES,
    image: avatarShareImage(await profileOrNull('/contact'), locale),
  });
}

/** The link of the note exists only when the privacy page does; a failing API hides it. */
async function hasPrivacyPage(): Promise<boolean> {
  try {
    return (await getPage('privacy', '/contact')).kind === 'ok';
  } catch {
    return false;
  }
}

/** The address of the owner (a profile link of the kind email), without the mailto prefix; none when the API fails or there is none. */
async function ownerEmail(): Promise<{ readonly href: string; readonly address: string } | null> {
  try {
    const result = await getProfilePage('/contact');
    const link =
      result.kind === 'ok' ? linkOfKind(result.data.profile?.links ?? [], 'email') : undefined;
    const href = link ? safeUrl(link.url, 'href') : '';
    return href.startsWith('mailto:')
      ? { href, address: href.slice('mailto:'.length).split('?')[0] ?? '' }
      : null;
  } catch {
    return null;
  }
}

function formTexts(locale: Locale): ContactTexts {
  const t = translator(locale);
  return {
    labels: { name: t('contact.name'), email: t('contact.email'), body: t('contact.body') },
    required: t('contact.required'),
    errors: {
      required: t('contact.error.required'),
      too_short: t('contact.error.tooShort'),
      too_long: t('contact.error.tooLong'),
      invalid_format: t('contact.error.invalidFormat'),
    },
    emailFormat: t('contact.error.email'),
    send: t('contact.send'),
    sending: t('contact.sending'),
    counterRemaining: t('contact.counter.remaining'),
    counterOver: t('contact.counter.over'),
    verification: t('contact.verification'),
    sent: t('contact.toast.sent'),
    notVerified: t('contact.toast.notVerified'),
    verificationBroken: t('contact.toast.verificationBroken'),
    rateLimited: t('contact.toast.rateLimited'),
    rateLimitedMinutes: t('contact.toast.rateLimitedMinutes'),
    failed: t('contact.toast.failed'),
    close: t('contact.toast.close'),
  };
}

export default async function ContactPage(props: LocaleParams) {
  const { locale, siteKey } = await load(props);
  const t = translator(locale);
  const [privacy, email] = await Promise.all([hasPrivacyPage(), ownerEmail()]);
  return (
    <div className="page contact" data-testid="contact-page">
      <h1>{t('contact.title')}</h1>
      <p className="lead">{t('contact.intro')}</p>
      <noscript>
        <p data-testid="contact-noscript">{t('contact.noScript')}</p>
      </noscript>
      <ContactForm language={locale} siteKey={siteKey} texts={formTexts(locale)} />
      {email ? (
        <p className="contact-email" data-testid="contact-owner-email">
          {t('contact.orEmail')} <a href={email.href}>{email.address}</a>
        </p>
      ) : null}
      <p className="muted contact-note" data-testid="contact-privacy-note">
        {t('contact.privacy')}
        {privacy ? (
          <>
            {' '}
            <a href={localizedPath(locale, '/privacy')} data-testid="contact-privacy-link">
              {t('footer.privacy')}
            </a>
          </>
        ) : null}
      </p>
    </div>
  );
}
