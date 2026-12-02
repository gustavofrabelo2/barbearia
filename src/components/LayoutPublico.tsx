import { Link, Outlet } from 'react-router';

import { brand, images } from '@/brand';
import { classesDoBotao } from '@/components/ui/estilos';
import { useSessao } from '@/features/auth/sessao';
import { t } from '@/strings/pt-BR';

/** Moldura das páginas abertas a qualquer visitante (início, entrar, cadastro). */
export function LayoutPublico() {
  const sessao = useSessao();

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2"
      >
        {t.comum.pularParaConteudo}
      </a>

      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" className="flex items-center gap-3">
            <img src={images.logo} alt="" className="size-10 object-contain" />
            <span className="titulo text-2xl">{brand.appName}</span>
          </Link>
          {sessao ? (
            <Link to="/app" className={classesDoBotao('secundario', false)}>
              {t.publico.botaoMinhaConta}
            </Link>
          ) : (
            <Link to="/entrar" className={classesDoBotao('fantasma', false)}>
              {t.publico.botaoEntrar}
            </Link>
          )}
        </div>
      </header>

      <main id="conteudo" className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {brand.shopName}. {t.publico.direitos}
          </p>
          <nav className="flex gap-4">
            <a href={brand.links.termosUso} target="_blank" rel="noreferrer" className="hover:text-fg">
              {t.publico.termos}
            </a>
            <a href={brand.links.politicaPrivacidade} target="_blank" rel="noreferrer" className="hover:text-fg">
              {t.publico.privacidade}
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
