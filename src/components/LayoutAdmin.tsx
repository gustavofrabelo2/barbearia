import { CalendarDays, ChartColumn, Scissors, Settings, Users, UserRound, type LucideIcon } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router';

import { brand, images } from '@/brand';
import { useMeuPapel } from '@/features/admin/papel';
import { juntarClasses } from '@/lib/classes';
import { t } from '@/strings/pt-BR';

interface ItemDoMenu {
  para: string;
  rotulo: string;
  icone: LucideIcon;
  exato?: boolean;
}

const MENU: ItemDoMenu[] = [
  { para: '/admin', rotulo: t.admin.abaPainel, icone: CalendarDays, exato: true },
  { para: '/admin/relatorios', rotulo: t.admin.abaRelatorios, icone: ChartColumn },
  { para: '/admin/servicos', rotulo: t.admin.abaServicos, icone: Scissors },
  { para: '/admin/barbeiros', rotulo: t.admin.abaBarbeiros, icone: UserRound },
  { para: '/admin/equipe', rotulo: t.admin.abaEquipe, icone: Users },
  { para: '/admin/ajustes', rotulo: t.admin.abaAjustes, icone: Settings },
];

/** Moldura da área do admin: menu no topo (computador) ou abas embaixo (celular). */
export function LayoutAdmin() {
  // Admin de demonstração não mexe em acessos: a aba Equipe some (o banco também recusa).
  const ehDemo = useMeuPapel().data === 'admin_demo';
  const menu = ehDemo ? MENU.filter((item) => item.para !== '/admin/equipe') : MENU;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/admin" className="flex items-center gap-3">
            <img src={images.logo} alt="" className="size-9 object-contain" />
            <span className="flex flex-col leading-tight">
              <span className="titulo text-2xl">{brand.appName}</span>
              <span className="text-xs text-muted">{t.admin.titulo}</span>
            </span>
          </Link>
          <nav aria-label={t.comum.menuPrincipal} className="hidden items-center gap-1 md:flex">
            {menu.map((item) => (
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
            <Link to="/app" className="ml-2 rounded-md px-3 py-2 text-sm text-muted hover:text-fg">
              {t.admin.voltarAoSite}
            </Link>
          </nav>
          <Link to="/app" className="text-sm text-muted hover:text-fg md:hidden">
            {t.admin.voltarAoSite}
          </Link>
        </div>
      </header>

      {ehDemo ? (
        <p role="note" className="border-b border-border bg-surface-alt px-4 py-2 text-center text-sm text-muted">
          {t.admin.bannerDemo}
        </p>
      ) : null}

      <main id="conteudo" className="mx-auto w-full max-w-5xl flex-1 px-4 pt-6 pb-24 md:pb-10">
        <Outlet />
      </main>

      <nav
        aria-label={t.comum.menuPrincipal}
        className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className={juntarClasses('grid', ehDemo ? 'grid-cols-5' : 'grid-cols-6')}>
          {menu.map(({ para, rotulo, icone: Icone, exato }) => (
            <li key={para}>
              <NavLink
                to={para}
                end={exato}
                className={({ isActive }) =>
                  juntarClasses(
                    'flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium',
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
