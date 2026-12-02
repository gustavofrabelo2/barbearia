import { theme } from '@/brand';

import { escolherModo, variaveisDoTema } from './variaveis';

/**
 * Aplica o tema da marca na página: grava as variáveis CSS no <html> e
 * acompanha a troca de modo claro/escuro do aparelho.
 * Chamado uma vez em src/main.tsx, antes de desenhar a página (evita "piscar").
 */
export function aplicarTema(): void {
  const consulta = window.matchMedia?.('(prefers-color-scheme: dark)');

  function aplicar() {
    const modo = escolherModo(theme, consulta ? consulta.matches : null);
    const raiz = document.documentElement;
    for (const [nome, valor] of Object.entries(variaveisDoTema(theme[modo], theme.tokens))) {
      raiz.style.setProperty(nome, valor);
    }
    // Faz barras de rolagem e campos nativos do navegador seguirem o modo.
    raiz.style.colorScheme = modo;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme[modo].background);
  }

  aplicar();
  if (theme.followSystem) consulta?.addEventListener('change', aplicar);
}
