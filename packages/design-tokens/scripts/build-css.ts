import { mkdirSync, writeFileSync } from 'node:fs';
import { renderTailwindCss, renderTokensCss } from '../src/css.ts';

const directory = new URL('../css/', import.meta.url);
mkdirSync(directory, { recursive: true });
writeFileSync(new URL('tokens.css', directory), renderTokensCss());
writeFileSync(new URL('tailwind.css', directory), renderTailwindCss());
