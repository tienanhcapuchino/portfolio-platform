import { useState } from 'react';
import type { PublicBranding, PublicImage } from '@portfolio/api-client';
import { ownerYear } from '@/lib/owner-year';
import { useTheme } from '@/theme/ThemeProvider';
import { renderCopyright } from './brandingModel';
import { useBranding } from './BrandingProvider';

/** The image that fits the colour mode: the dark one when it is dark and there is one (BR22.2). */
function imageFor(branding: PublicBranding, dark: boolean): PublicImage | null {
  const logo = branding.admin.logo;
  if (!logo) {
    return null;
  }
  return dark && logo.dark ? logo.dark : logo.light;
}

/**
 * The logo of the admin, or the name of the site as text when there is no logo, when the logo fails to load, and
 * with nothing at all while the look is not known (the defaults, BR27.2). The alternative text is the name: the
 * logo stands in for it (BR22.4).
 */
function Brand({
  className,
  imageClassName,
  testId,
}: {
  className?: string;
  imageClassName: string;
  testId: string;
}) {
  const { branding, imageBase } = useBranding();
  const { theme } = useTheme();
  const [failed, setFailed] = useState<string | null>(null);
  if (!branding) {
    return null;
  }
  const image = imageFor(branding, theme === 'dark');
  const showImage = image !== null && failed !== image.path;
  return (
    <div className={className} data-testid={testId}>
      {showImage ? (
        <img
          src={`${imageBase}${image.path}`}
          alt={branding.siteName}
          width={image.width}
          height={image.height}
          className={imageClassName}
          data-testid={`${testId}-logo`}
          onError={() => setFailed(image.path)}
        />
      ) : (
        <span className="break-words font-semibold" data-testid={`${testId}-name`}>
          {branding.siteName}
        </span>
      )}
    </div>
  );
}

/** The copyright line, plain text (React escapes it, BR25.4), with the year and the name put in (BR25.2). */
function Copyright({ className, testId }: { className: string; testId: string }) {
  const { branding } = useBranding();
  if (!branding) {
    return null;
  }
  return (
    <p className={className} data-testid={testId}>
      {renderCopyright(branding.copyrightText, ownerYear(), branding.siteName)}
    </p>
  );
}

/** The head of the sidebar and of the drawer (S6). */
export function SidebarBrand() {
  return (
    <Brand
      className="px-3 pb-1 pt-1"
      imageClassName="h-8 w-auto max-w-full object-contain"
      testId="sidebar-brand"
    />
  );
}

/** The foot of the sidebar and of the drawer: the copyright, which may take several lines (S6). */
export function SidebarFooter() {
  return (
    <Copyright
      className="whitespace-pre-wrap break-words px-3 pt-2 text-xs text-muted-foreground"
      testId="sidebar-copyright"
    />
  );
}

/** The top of the sign-in page: the logo, or the name (S6, BR27.1). */
export function LoginBrand() {
  return (
    <Brand
      className="flex justify-center text-lg"
      imageClassName="h-12 w-auto max-w-full object-contain"
      testId="login-brand"
    />
  );
}

/** The foot of the sign-in page (S6, BR27.1). */
export function LoginCopyright() {
  return (
    <Copyright
      className="break-words text-center text-xs text-muted-foreground"
      testId="login-copyright"
    />
  );
}
