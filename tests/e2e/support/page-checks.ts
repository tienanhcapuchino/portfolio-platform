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
      const known = knownFindings.find((finding) =>
        finding.matches(violation.id, node.html, node.target.join(' ')),
      );
      if (known) {
        // Reported in the log, not hidden: the owner decides whether the prototype or the rule gives way.
        const data = JSON.stringify(node.any[0]?.data ?? {});
        console.warn(`[axe, known] ${violation.id} ${node.target.join(' ')}: ${known.why} ${data}`);
        continue;
      }
      serious.push(`${violation.id}: ${node.target.join(' ')}`);
    }
  }
  expect(serious).toEqual([]);
}

/**
 * Findings that come from the markup of the prototype v7 itself (docs/public-site-redesign/v2/prototype.html),
 * which the site copies on purpose (tests/e2e/parity). Each is matched on the rule and on the markup of the node,
 * so a new violation of the same rule elsewhere still fails the test. Fix them in the prototype and the site together.
 */
const knownFindings: {
  matches(rule: string, html: string, target: string): boolean;
  why: string;
}[] = [
  {
    // WCAG 2.5.3: the visible text ("TA Name", "Ctrl K") is not inside the aria-label of these two controls.
    matches: (rule, html) =>
      rule === 'label-content-name-mismatch' &&
      (/^<a[^>]*class="brand\b/.test(html) || /^<button[^>]*class="palette-button"/.test(html)),
    why: 'aria-label of the brand link / palette button does not contain their visible text (prototype v7)',
  },
  {
    // `.pn small` (the "Previous" / "Next" word of the pager) is `opacity: 0.7` in the prototype.
    matches: (rule, html, target) =>
      rule === 'color-contrast' &&
      /^<small>/.test(html) &&
      /^a\[(rel|href\$)=[^\]]*\] > small$/.test(target),
    why: '`.pn small` at opacity 0.7 is under 4.5:1 (prototype v7)',
  },
  {
    // The log of the simulation is `<ol role="log">`, which takes the list role away from its `<li>` lines.
    matches: (rule, html) => rule === 'listitem' && /^<li\b[^>]*data-step=/.test(html),
    why: 'role="log" on the <ol> of the simulation log leaves its <li> without a list (prototype v7)',
  },
];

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
