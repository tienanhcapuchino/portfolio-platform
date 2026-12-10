import reactHooks from 'eslint-plugin-react-hooks';
import base from '../../eslint.base.mjs';

export default [
  ...base,
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // Every string goes through React; raw HTML is never inserted (NFR1.36, NFR6.21).
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: 'dangerouslySetInnerHTML is not allowed in the admin.',
        },
      ],
    },
  },
  {
    // Dev-time runtime configuration served by Vite; a classic browser script.
    files: ['public/**/*.js'],
    languageOptions: { sourceType: 'script' },
  },
];
