// Regras de qualidade do código (ESLint).
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier');

module.exports = defineConfig([
  expoConfig,
  prettierConfig,
  {
    ignores: [
      'dist/*',
      'node_modules/*',
      '.expo/*',
      'android/*',
      'ios/*',
      // Edge Functions rodam em Deno e têm o próprio verificador (deno lint/check).
      'supabase/functions/*',
      'src/types/database.ts',
    ],
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      // Proíbe "any" solto: obriga a tipar de verdade.
      '@typescript-eslint/no-explicit-any': 'error',
      // Regra de segurança nº 6: nada de console.log (pode vazar dado pessoal).
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
  },
  {
    files: ['scripts/**', 'app.config.ts'],
    rules: { 'no-console': 'off' },
  },
]);
