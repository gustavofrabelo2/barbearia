import { CalendarDays, CircleUser, House, type LucideIcon } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router';

import { brand, images } from '@/brand';
import { juntarClasses } from '@/lib/classes';
import { t } from '@/strings/pt-BR';

interface ItemDoMenu {
  para: string;
  rotulo: string;
  icone: LucideIcon;
  /** true = só fica ativo no endereço exato (senão "/app" ficaria ativo em todas). */
  exato?: boolean;
}

const MENU: ItemDoMenu[] = [
  { para: '/app', rotulo: t.cliente.abaInicio, icone: House, exato: true },
  { para: '/app/agendamentos', rotulo: t.cliente.abaAgendamentos, icone: CalendarDays },
  { para: '/app/perfil', rotulo: t.cliente.abaPerfil, icone: CircleUser },
];

/**
 * Moldura da área do cliente. No computador o menu fica no topo;
 * no celular vira uma barra de abas fixa embaixo (como no app).
 */
export function LayoutCliente() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" className="flex items-center gap-3">
            <img src={images.logo} alt="" className="size-9 object-contain" />
            <span className="titulo text-2xl">{brand.appName}</span>
          </Link>
          <nav aria-label={t.comum.menuPrincipal} className="hidden gap-1 sm:flex">
            {MENU.map((item) => (
              <NavLink
                key={item.para}
                to={item.para}
                end={item.exato}
                className={({ isActive }) =>
                  juntarClasses(
                    'rounded-md px-3 py-2 text-sm font-medium transition-colors',
                    isActive ? 'bg-surface-alt text-primary' : 'text-muted hover:text-fg',
                  )
                }
              >
                {item.rotulo}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      {/* pb-24 no celular: espaço para a barra de abas fixa não cobrir o conteúdo. */}
      <main id="conteudo" className="mx-auto w-full max-w-3xl flex-1 px-4 pt-6 pb-24 sm:pb-10">
        <Outlet />
      </main>

      <nav
        aria-label={t.comum.menuPrincipal}
        className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] sm:hidden"
      >
        <ul className="grid grid-cols-3">
          {MENU.map(({ para, rotulo, icone: Icone, exato }) => (
            <li key={para}>
              <NavLink
                to={para}
                end={exato}
                className={({ isActive }) =>
                  juntarClasses(
                    'flex flex-col items-center gap-1 py-2.5 text-xs font-medium',
                    isActive ? 'text-primary' : 'text-muted',
                  )
                }
              >
                <Icone className="size-6" aria-hidden />
                {rotulo}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
