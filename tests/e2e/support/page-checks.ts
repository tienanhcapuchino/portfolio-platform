import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import { breakpoints } from '../../../packages/design-tokens/src/tokens';

/** 360 px (the narrowest supported screen) and every breakpoint of the design tokens. */
export const widths = [360, ...Object.values(breakpoints).filter((width) => width > 0)];

/** Collects CSP violations of every document the page loads. Call before the first navigation. */
export async function watchPolicyViolations(page: Page): Promise<string[]> {
  const violations: string[] = [];
  await page.exposeFunction('reportPolicyViolation', (violation: string) => {
    violations.push(violation);
  });
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      const report = (window as unknown as { reportPolicyViolation(text: string): void })
        .reportPolicyViolation;
      report(`${event.violatedDirective} ${event.blockedURI}`);
    });
  });
  page.on('console', (message) => {
    if (message.type() === 'error' && message.text().includes('Content Security Policy')) {
      violations.push(message.text());
    }
  });
  return violations;
}

export async function expectNoSeriousAccessibilityViolations(page: Page): Promise<void> {
  // Entry animations (`.reveal`, driven by the scroll position) change opacity and would distort
  // the contrast measurement, and their promise `finished` never settles without scrolling. Asking
  // for reduced motion turns them off, so every block is fully visible when axe reads the page.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const result = await new AxeBuilder({ page }).analyze();
  const serious: string[] = [];
  for (const violation of result.violations) {
    if (violation.impact !== 'serious' && violation.impact !== 'critical') {
      continue;
    }
    for (const node of violation.nodes) {
      serious.push(`${violation.id}: ${node.target.join(' ')}`);
    }
  }
  expect(serious).toEqual([]);
}

export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 800 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    // On a failure, name the elements that stick out, so the message points at the cause.
    const offenders =
      overflow > 0
        ? await page.evaluate(() =>
            Array.from(document.body.querySelectorAll('*'))
              .filter(
                (element) =>
                  element.getBoundingClientRect().right >
                  document.documentElement.clientWidth + 0.5,
              )
              .slice(0, 8)
              .map((element) => `${element.tagName.toLowerCase()}.${String(element.className)}`),
          )
        : [];
    expect(
      overflow,
      `horizontal overflow at ${width} px: ${offenders.join(', ')}`,
    ).toBeLessThanOrEqual(0);
  }
}
