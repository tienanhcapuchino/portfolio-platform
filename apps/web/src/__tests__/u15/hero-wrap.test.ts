import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(path.resolve('src/app/globals.css'), 'utf8').replace(/\r\n/g, '\n');

describe('no lonely word in the hero (12d)', () => {
  // 14a: "pretty" still left "wrench." alone on a real Chrome at 320, so the line of the wall is balanced.
  it('balances the line under the tool wall and wraps its note prettily', () => {
    expect(css).toMatch(/\n#w-cap \{\n\s+text-wrap: balance;\n\}/);
    expect(css).toMatch(/\n\.hz-cap small \{\n\s+text-wrap: pretty;\n\}/);
  });

  it('balances the question of the run', () => {
    expect(css).toMatch(/\.hz \.hz-run h2 \{\n\s+text-wrap: balance;\n\}/);
  });
});
