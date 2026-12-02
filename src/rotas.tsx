import { createBrowserRouter } from 'react-router';

import { LayoutCliente } from '@/components/LayoutCliente';
import { LayoutPublico } from '@/components/LayoutPublico';
import { SoLogado, SoVisitante } from '@/components/ProtecaoDeRota';
import Cadastro from '@/pages/auth/Cadastro';
import Entrar from '@/pages/auth/Entrar';
import Agendamentos from '@/pages/cliente/Agendamentos';
import Agendar from '@/pages/cliente/Agendar';
import InicioCliente from '@/pages/cliente/Inicio';
import Perfil from '@/pages/cliente/Perfil';
import NaoEncontrada from '@/pages/publico/NaoEncontrada';
import PaginaInicial from '@/pages/publico/PaginaInicial';

/**
 * Mapa do site:
 *   /                 página pública da barbearia
 *   /entrar, /cadastro  só para quem NÃO está logado
 *   /app/...          área do cliente, só para quem está logado
 */
export const roteador = createBrowserRouter([
  {
    element: <LayoutPublico />,
    children: [
      { index: true, element: <PaginaInicial /> },
      { path: 'entrar', element: <SoVisitante><Entrar /></SoVisitante> },
      { path: 'cadastro', element: <SoVisitante><Cadastro /></SoVisitante> },
      { path: '*', element: <NaoEncontrada /> },
    ],
  },
  {
    path: 'app',
    element: <SoLogado><LayoutCliente /></SoLogado>,
    children: [
      { index: true, element: <InicioCliente /> },
      { path: 'agendar', element: <Agendar /> },
      { path: 'agendamentos', element: <Agendamentos /> },
      { path: 'perfil', element: <Perfil /> },
    ],
  },
]);
