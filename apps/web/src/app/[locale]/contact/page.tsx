import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ContactForm, type ContactTexts } from '@/components/contact/ContactForm';
import { SiteLink } from '@/components/ui/SiteLink';
import { getPage, getProfilePage } from '@/lib/api/content';
import { safeUrl } from '@/components/markdown/safe-url';
import { LOCALES, features, turnstileSiteKey, type Locale } from '@/lib/config';
import { linkOfKind } from '@/lib/content/localized';
import { translator } from '@/lib/i18n';
import { localizedPath } from '@/lib/locale-path';
import {
  avatarShareImage,
  profileOrNull,
  resolveLocale,
  siteNameOf,
  type LocaleParams,
} from '@/lib/page-data';
import { Crumbs } from '@/components/layout/Crumbs';
import { buildMetadata, tabTitle } from '@/lib/seo';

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
  const profile = await profileOrNull('/contact');
  return buildMetadata({
    locale,
    path: '/contact',
    title: tabTitle(t('contact.title'), siteNameOf(profile, locale)),
    description: t('seo.contact.description'),
    available: LOCALES,
    image: avatarShareImage(profile, locale),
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

interface OwnerLink {
  readonly href: string;
  /** What the link says: the address of the mail, or the last part of the path of a profile ("tienanh2709"). */
  readonly text: string;
}

interface OwnerLinks {
  readonly email: OwnerLink | null;
  readonly github: OwnerLink | null;
  readonly linkedin: OwnerLink | null;
}

/** The last non-empty part of the path of an address, or the host when there is none. */
function handleOf(href: string): string {
  try {
    const url = new URL(href);
    return url.pathname.split('/').filter(Boolean).pop() ?? url.host;
  } catch {
    return href;
  }
}

/** The ways to reach the owner other than the form: the profile links of the kind email, github and linkedin (https or mailto only). */
async function ownerLinks(): Promise<OwnerLinks> {
  const none: OwnerLinks = { email: null, github: null, linkedin: null };
  try {
    const result = await getProfilePage('/contact');
    if (result.kind !== 'ok') {
      return none;
    }
    const links = result.data.profile?.links ?? [];
    const emailLink = linkOfKind(links, 'email');
    const mailto = emailLink ? safeUrl(emailLink.url, 'href') : '';
    const web = (kind: string): OwnerLink | null => {
      const link = linkOfKind(links, kind);
      const href = link ? safeUrl(link.url, 'href') : '';
      return href.startsWith('https://') || href.startsWith('http://')
        ? { href, text: handleOf(href) }
        : null;
    };
    return {
      email: mailto.startsWith('mailto:')
        ? {
            href: mailto,
            text: mailto.slice('mailto:'.length).split('?')[0] ?? '',
          }
        : null,
      github: web('github'),
      linkedin: web('linkedin'),
    };
  } catch {
    return none;
  }
}

/** A number for the slip that is the same all day (a page that is rendered once must not change between server and browser). */
function slipNumber(now: Date): string {
  const day = Math.floor(now.getTime() / 86_400_000);
  return String(1000 + ((day * 7919) % 9000));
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
  const [privacy, links] = await Promise.all([hasPrivacyPage(), ownerLinks()]);
  const hasOther = links.email !== null || links.github !== null || links.linkedin !== null;
  return (
    <div className="page contact" data-testid="contact-page">
      <Crumbs locale={locale} trail={[{ label: t('nav.contact') }]} />
      <div className="wrap ct-g" data-parity="app">
        <header className="head" data-parity="page-head">
          <span className="eyebrow">{t('contact.title')}</span>
          <h1>
            <ClosingTitle title={t('contact.heading')} />
          </h1>
          <p>{t('contact.intro')}</p>
        </header>
        <noscript>
          <p data-testid="contact-noscript">{t('contact.noScript')}</p>
        </noscript>
        <div className="slip" id="slip" data-parity="slip">
          <header>
            <span id="contact-slip-title">{t('contact.slip')}</span>
            <span>
              {t('contact.slipNumber')} <span id="slipno">{slipNumber(new Date())}</span>
            </span>
          </header>
          <ContactForm
            language={locale}
            siteKey={siteKey}
            texts={formTexts(locale)}
            footer={
              <p className="fine" data-testid="contact-privacy-note">
                {t('contact.privacy')}
                {privacy ? (
                  <>
                    {' '}
                    <SiteLink
                      href={localizedPath(locale, '/privacy')}
                      data-testid="contact-privacy-link"
                    >
                      {t('privacy.title')}
                    </SiteLink>
                  </>
                ) : null}
              </p>
            }
          />
        </div>
        {hasOther ? (
          <aside
            className="ct-side"
            data-parity="contact-side"
            aria-labelledby="contact-other-title"
          >
            <h2 id="contact-other-title">{t('contact.other')}</h2>
            <ul>
              {links.email ? (
                <li data-testid="contact-owner-email">
                  <span>Email</span>
                  <a href={links.email.href}>{links.email.text}</a>
                </li>
              ) : null}
              {links.github ? (
                <li>
                  <span>GitHub</span>
                  <a
                    href={links.github.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="contact-github"
                  >
                    {links.github.text}
                  </a>
                </li>
              ) : null}
              {links.linkedin ? (
                <li>
                  <span>LinkedIn</span>
                  <a
                    href={links.linkedin.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="contact-linkedin"
                  >
                    {links.linkedin.text}
                  </a>
                </li>
              ) : null}
            </ul>
          </aside>
        ) : null}
      </div>
    </div>
  );
}

/** "Borrow an engineer." on two lines: the first words, a break, the rest. */
function ClosingTitle({ title }: { readonly title: string }) {
  const words = title.trim().split(/\s+/);
  if (words.length < 2) {
    return <>{title}</>;
  }
  const cut = Math.ceil(words.length / 2);
  return (
    <>
      {words.slice(0, cut).join(' ')}
      <br />
      {words.slice(cut).join(' ')}
    </>
  );
}
