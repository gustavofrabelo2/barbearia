import type { Session } from '@supabase/supabase-js';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { fonts } from '@/brand';
import { iniciarOuvinteDeSessao, useSessao, useSessaoCarregando } from '@/features/auth/sessao';
import { ThemeProvider, useTheme } from '@/theme';

// Mantém a tela de abertura até as fontes da marca carregarem.
void SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function Navegacao({ sessao }: { sessao: Session | null }) {
  const { colors, mode } = useTheme();
  return (
    <>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        {/* Sem sessão: só o fluxo de entrada. Com sessão: a tela principal. */}
        <Stack.Protected guard={!sessao}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Protected guard={!!sessao}>
          <Stack.Screen name="(cliente)" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontesCarregadas, erroFontes] = useFonts(fonts);
  const sessao = useSessao();
  const carregandoSessao = useSessaoCarregando();
  const prontoParaMostrar = (fontesCarregadas || !!erroFontes) && !carregandoSessao;

  useEffect(() => {
    iniciarOuvinteDeSessao();
  }, []);

  useEffect(() => {
    if (prontoParaMostrar) void SplashScreen.hideAsync();
  }, [prontoParaMostrar]);

  if (!prontoParaMostrar) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <Navegacao sessao={sessao} />
          </ThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
