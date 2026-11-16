import type { ThemeColors, ThemeTokens } from '@brands/types';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { theme as temaDaMarca } from '@/brand';

/** Tema pronto para uso nos componentes: cores do modo atual + tokens. */
export interface Theme extends ThemeTokens {
  mode: 'light' | 'dark';
  colors: ThemeColors;
}

function montarTema(mode: 'light' | 'dark'): Theme {
  return { mode, colors: temaDaMarca[mode], ...temaDaMarca.tokens };
}

const ThemeContext = createContext<Theme>(montarTema(temaDaMarca.defaultMode));

export function ThemeProvider({ children }: { children: ReactNode }) {
  const modoDoAparelho = useColorScheme();
  const mode =
    temaDaMarca.followSystem && (modoDoAparelho === 'light' || modoDoAparelho === 'dark')
      ? modoDoAparelho
      : temaDaMarca.defaultMode;
  const valor = useMemo(() => montarTema(mode), [mode]);
  return <ThemeContext.Provider value={valor}>{children}</ThemeContext.Provider>;
}

/** Cores e tokens da marca ativa. Nunca escreva cores fixas nos componentes: use isto. */
export function useTheme(): Theme {
  return useContext(ThemeContext);
}
