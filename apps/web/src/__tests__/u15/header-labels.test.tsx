// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SiteHeader } from '@/components/layout/SiteHeader';

vi.mock('next/navigation', () => ({ usePathname: () => '/' }));

const image = { path: '/logo.png', width: 160, height: 48 };

describe('the labels of the header hold the text the visitor sees (WCAG 2.5.3)', () => {
  it('the brand: the mark and the name', () => {
    render(<SiteHeader locale="en" siteName="Tien Anh" />);
    const brand = screen.getByTestId('brand');
    expect(brand).toHaveTextContent('TA Tien Anh');
    expect(brand).toHaveAttribute('aria-label', 'TA Tien Anh, home page');
  });

  it('the brand with a logo: the name, since no mark is drawn', () => {
    render(
      <SiteHeader
        locale="en"
        siteName="Tien Anh"
        logo={{ light: image, dark: null, mode: 'besideName' }}
      />,
    );
    expect(screen.getByTestId('brand')).toHaveAttribute('aria-label', 'Tien Anh, home page');
  });

  it.each(['en', 'vi'] as const)(
    'the palette button names its shortcut outside brackets (%s)',
    (locale) => {
      render(<SiteHeader locale={locale} siteName="A" />);
      // axe leaves out what is in brackets when it compares.
      const label = screen.getByTestId('palette-button').getAttribute('aria-label') ?? '';
      expect(label.replace(/\([^)]*\)/g, '')).toContain('Ctrl K');
    },
  );
});
