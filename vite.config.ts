import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

/**
 * Build do site.
 *
 * Lê a variável BRAND (padrão: demo) e aponta o atalho `@marca` para
 * brands/<BRAND>/. É assim que o mesmo código vira o site de cada barbearia.
 *
 * Nada de segredo aqui: tudo que o site importa vai para o navegador.
 */
const SLUG_VALIDO = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function pastaDaMarca(): string {
  const slug = (process.env.BRAND ?? 'demo').trim() || 'demo';
  if (!SLUG_VALIDO.test(slug)) {
    throw new Error(`BRAND inválida: "${slug}". Use só letras minúsculas, números e hífen.`);
  }
  const pasta = fileURLToPath(new URL(`./brands/${slug}`, import.meta.url));
  if (!existsSync(`${pasta}/brand.config.ts`)) {
    throw new Error(`Marca "${slug}" não encontrada em brands/${slug}/. Crie com: npm run brand:new ${slug}`);
  }
  return pasta;
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@marca': pastaDaMarca(),
      '@brands': fileURLToPath(new URL('./brands', import.meta.url)),
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    globals: true,
    include: ['src/**/__tests__/**/*.test.ts'],
  },
});
