import js from '@eslint/js';
import tseslint from 'typescript-eslint';

const nodeGlobals = Object.fromEntries(
  ['console', 'process', 'require', 'module', 'setTimeout', 'fetch'].map((name) => [
    name,
    'readonly',
  ])
);

export default tseslint.config(
  { ignores: ['**/dist/', '**/.next/', '**/out/', '**/next-env.d.ts'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.js', '**/*.mjs'],
    languageOptions: { globals: nodeGlobals },
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
  {
    // sanitizeUrl() has to match control characters in order to reject them.
    files: ['packages/rendermw/src/escape.ts'],
    rules: { 'no-control-regex': 'off' },
  }
);
