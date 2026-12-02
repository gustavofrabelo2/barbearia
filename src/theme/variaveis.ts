import type { BrandTheme, ThemeColors, ThemeTokens } from '@brands/types';

/**
 * Converte o tema da marca em variáveis CSS (lógica pura, sem navegador).
 * O src/index.css liga essas variáveis às classes do Tailwind
 * (ex.: --cor-primary -> bg-primary, text-primary, border-primary).
 */

/** "surfaceAlt" -> "surface-alt" */
export function paraKebab(nome: string): string {
  return nome.replace(/[A-Z]/g, (letra) => `-${letra.toLowerCase()}`);
}

export function variaveisDoTema(cores: ThemeColors, tokens: ThemeTokens): Record<string, string> {
  const variaveis: Record<string, string> = {};
  for (const [nome, valor] of Object.entries(cores)) {
    variaveis[`--cor-${paraKebab(nome)}`] = valor;
  }
  variaveis['--raio-sm'] = `${tokens.radius.sm}px`;
  variaveis['--raio-md'] = `${tokens.radius.md}px`;
  variaveis['--raio-lg'] = `${tokens.radius.lg}px`;
  variaveis['--fonte-titulo'] = tokens.fonts.heading;
  variaveis['--fonte-corpo'] = tokens.fonts.body;
  variaveis['--titulo-espacamento'] = `${tokens.headingLetterSpacing}px`;
  variaveis['--titulo-caixa'] = tokens.headingUppercase ? 'uppercase' : 'none';
  return variaveis;
}

/**
 * Qual modo usar. `prefereEscuro` é a preferência do navegador
 * (null = navegador não informa).
 */
export function escolherModo(tema: BrandTheme, prefereEscuro: boolean | null): 'light' | 'dark' {
  if (!tema.followSystem || prefereEscuro === null) return tema.defaultMode;
  return prefereEscuro ? 'dark' : 'light';
}
