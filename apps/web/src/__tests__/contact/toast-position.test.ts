import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// jsdom lays nothing out: the place of the notification is a rule of the stylesheet.
const css = readFileSync(path.resolve('src/app/globals.css'), 'utf8');

describe('the place of the notification', () => {
  it('starts below the fixed header, which lies over everything at the top of the window', () => {
    const rule = /\n\.contact-toast \{([^}]*)\}/.exec(css)?.[1] ?? '';

    expect(rule).toContain('position: fixed;');
    expect(rule).toContain('top: calc(var(--header-height) + 0.75rem);');
  });
});
