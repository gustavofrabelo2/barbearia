import '@marca/fonts';
import './index.css';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';

import { brand, images } from '@/brand';
import { iniciarOuvinteDeSessao } from '@/features/auth/sessao';
import { supabase } from '@/lib/supabase';
import { roteador } from '@/rotas';
import { aplicarTema } from '@/theme';

// Identidade da página (título da aba, descrição e ícone) vinda da marca.
document.title = brand.appName;
document.querySelector('meta[name="description"]')?.setAttribute('content', brand.boasVindas.subtitulo);
document.querySelector('link[rel="icon"]')?.setAttribute('href', images.icone);

aplicarTema();
iniciarOuvinteDeSessao();

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

// Ao sair da conta, apaga os dados guardados em memória — assim a próxima
// pessoa que usar o mesmo navegador não vê agendamentos de quem saiu.
supabase.auth.onAuthStateChange((evento) => {
  if (evento === 'SIGNED_OUT') queryClient.clear();
});

const raiz = document.getElementById('root');
if (raiz) {
  createRoot(raiz).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={roteador} />
      </QueryClientProvider>
    </StrictMode>,
  );
}
