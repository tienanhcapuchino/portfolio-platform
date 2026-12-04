import reactHooks from 'eslint-plugin-react-hooks';
import base from '../../eslint.base.mjs';

export default [
  ...base,
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    rules: { ...reactHooks.configs.recommended.rules },
  },
  {
    // Dev-time runtime configuration served by Vite; a classic browser script.
    files: ['public/**/*.js'],
    languageOptions: { sourceType: 'script' },
  },
];
