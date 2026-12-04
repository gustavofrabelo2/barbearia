import { createBrowserRouter } from 'react-router';

import { LayoutAdmin } from '@/components/LayoutAdmin';
import { LayoutCliente } from '@/components/LayoutCliente';
import { LayoutPublico } from '@/components/LayoutPublico';
import { SoAdmin, SoLogado, SoVisitante } from '@/components/ProtecaoDeRota';
import Ajustes from '@/pages/admin/Ajustes';
import Barbeiros from '@/pages/admin/Barbeiros';
import Equipe from '@/pages/admin/Equipe';
import Painel from '@/pages/admin/Painel';
import Relatorios from '@/pages/admin/Relatorios';
import ServicosAdmin from '@/pages/admin/Servicos';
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
 *   /admin/...        área do admin (logado + papel admin; o RLS protege os dados)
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
  {
    path: 'admin',
    element: (
      <SoLogado>
        <SoAdmin>
          <LayoutAdmin />
        </SoAdmin>
      </SoLogado>
    ),
    children: [
      { index: true, element: <Painel /> },
      { path: 'relatorios', element: <Relatorios /> },
      { path: 'servicos', element: <ServicosAdmin /> },
      { path: 'barbeiros', element: <Barbeiros /> },
      { path: 'equipe', element: <Equipe /> },
      { path: 'ajustes', element: <Ajustes /> },
    ],
  },
]);
