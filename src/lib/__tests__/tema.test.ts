import type { BrandTheme } from '@brands/types';
import { theme as temaDemo } from '@marca/theme';

import { escolherModo, paraKebab, variaveisDoTema } from '@/theme/variaveis';

describe('paraKebab', () => {
  it('converte camelCase em kebab-case', () => {
    expect(paraKebab('surfaceAlt')).toBe('surface-alt');
    expect(paraKebab('onPrimary')).toBe('on-primary');
    expect(paraKebab('primary')).toBe('primary');
  });
});

describe('variaveisDoTema', () => {
  const variaveis = variaveisDoTema(temaDemo.dark, temaDemo.tokens);

  it('gera uma variável para cada cor da paleta', () => {
    expect(variaveis['--cor-primary']).toBe(temaDemo.dark.primary);
    expect(variaveis['--cor-text-muted']).toBe(temaDemo.dark.textMuted);
    expect(variaveis['--cor-surface-alt']).toBe(temaDemo.dark.surfaceAlt);
  });

  it('cobre todas as variáveis de cor usadas no index.css', () => {
    const usadas = [
      'primary', 'on-primary', 'secondary', 'background', 'surface', 'surface-alt', 'border',
      'text', 'text-muted', 'success', 'error', 'warning', 'on-status', 'overlay',
    ];
    for (const nome of usadas) expect(variaveis[`--cor-${nome}`]).toBeTruthy();
  });

  it('converte tokens em valores CSS', () => {
    expect(variaveis['--raio-md']).toBe(`${temaDemo.tokens.radius.md}px`);
    expect(variaveis['--fonte-titulo']).toBe(temaDemo.tokens.fonts.heading);
    expect(variaveis['--titulo-caixa']).toBe(temaDemo.tokens.headingUppercase ? 'uppercase' : 'none');
  });
});

describe('escolherModo', () => {
  const base: BrandTheme = { ...temaDemo, defaultMode: 'dark', followSystem: true };

  it('segue o navegador quando a marca permite', () => {
    expect(escolherModo(base, false)).toBe('light');
    expect(escolherModo(base, true)).toBe('dark');
  });

  it('usa o modo padrão quando o navegador não informa', () => {
    expect(escolherModo(base, null)).toBe('dark');
  });

  it('ignora o navegador quando a marca fixa o modo', () => {
    expect(escolherModo({ ...base, followSystem: false }, false)).toBe('dark');
  });
});
