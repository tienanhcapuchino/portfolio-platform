import { Fragment } from 'react';
import { ProtoIcon } from '@/components/ui/ProtoIcon';
import { SiteLink } from '@/components/ui/SiteLink';
import type { Locale } from '@/lib/config';
import { translator } from '@/lib/i18n';
import { localizedPath } from '@/lib/locale-path';

export interface CrumbStep {
  readonly label: string;
  /** A step with an address is a link; the last step has none and is the page itself. */
  readonly href?: string;
  readonly testId?: string;
}

export interface CrumbsProps {
  readonly locale: Locale;
  readonly trail: readonly CrumbStep[];
  readonly testId?: string;
  /** Where the bordered button leads when it is not the home. */
  readonly back?: { readonly label: string; readonly href: string; readonly testId: string };
}

/**
 * The strip under the header of the privacy page, the project pages and the 404 (U15): a bordered button back (to the home, or
 * to the list of projects), then the steps down to the page. The last step is the page itself and is cut with an ellipsis when it is long.
 */
export function Crumbs({ locale, trail, testId = 'crumbs', back }: CrumbsProps) {
  const t = translator(locale);
  const button = back ?? {
    label: t('nav.home'),
    href: localizedPath(locale, '/'),
    testId: 'crumb-home',
  };
  return (
    <nav className="crumbs" aria-label={t('project.crumbs')} data-testid={testId}>
      <div className="crumbs-row">
        <ol>
          <li>
            <SiteLink className="crumb-home" href={button.href} data-testid={button.testId}>
              <ProtoIcon name="back" />
              {button.label}
            </SiteLink>
          </li>
          {trail.map((step, index) => (
            <Fragment key={`${index}-${step.label}`}>
              {index > 0 ? (
                <li className="crumb-sep" aria-hidden="true">
                  /
                </li>
              ) : null}
              {index === trail.length - 1 || !step.href ? (
                <li className="crumb-here" aria-current="page" title={step.label}>
                  {step.label}
                </li>
              ) : (
                <li>
                  <SiteLink href={step.href} data-testid={step.testId}>
                    {step.label}
                  </SiteLink>
                </li>
              )}
            </Fragment>
          ))}
        </ol>
      </div>
    </nav>
  );
}
