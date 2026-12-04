import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'dev-dist', 'node_modules'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.strict],
    files: ['**/*.{ts,tsx,js}'],
    languageOptions: {
      ecmaVersion: 2023,
      globals: { ...globals.browser, ...globals.node },
    },
  },
  // Type-aware rules for the app code: promises must be awaited or voided,
  // and a void call is not returned from a shorthand arrow.
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreVoidReturningFunctions: true }],
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
    },
  },
  {
    files: ['src/**/*.tsx', 'src/ui/**/*.ts'],
    extends: [reactHooks.configs.flat['recommended-latest']],
    rules: {
      // An effect may only return a cleanup function. A shorthand arrow
      // returns whatever its expression gives: `useEffect(() =>
      // window.scrollTo(...))` type-checks (the DOM types say void) but
      // Chrome returns a Promise, which React then calls as the cleanup and
      // the screen crashes. This blanked the result screen once.
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'CallExpression[callee.name=/^use(Layout|Insertion)?Effect$/] > ArrowFunctionExpression[expression=true]',
          message: 'Wrap the effect body in braces: an effect may only return a cleanup function.',
        },
      ],
    },
  },
  // Architecture boundaries (the npm counterpart of go-arch-lint): the game
  // rules must stay plain TypeScript, usable and testable without React or
  // the browser, and persistence must not know about the interface.
  {
    files: ['src/domain/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['react', 'react-*', 'react/*'], message: 'src/domain must not depend on React.' },
            { group: ['**/ui/**', '**/storage/**', '**/styles/**'], message: 'src/domain depends on nothing else in src.' },
          ],
        },
      ],
      'no-restricted-globals': ['error', 'window', 'document', 'localStorage', 'navigator'],
    },
  },
  {
    files: ['src/storage/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['react', 'react-*', 'react/*'], message: 'src/storage must not depend on React.' },
            { group: ['**/ui/**'], message: 'src/storage must not depend on the interface.' },
          ],
        },
      ],
    },
  },
);
