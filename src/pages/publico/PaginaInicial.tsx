import { AtSign, CalendarCheck, Clock, Crown, MapPin, MessageCircle, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';

import { brand, images } from '@/brand';
import { classesDoBotao } from '@/components/ui/estilos';
import { useSessao } from '@/features/auth/sessao';
import { t } from '@/strings/pt-BR';

// Um ícone para cada destaque da marca (na ordem); se houver mais destaques, repete.
const ICONES_DESTAQUE: LucideIcon[] = [CalendarCheck, Clock, Crown];

/** Página pública da barbearia: apresentação, como funciona e contato. */
export default function PaginaInicial() {
  const sessao = useSessao();
  const { contato } = brand;

  return (
    <>
      <section className="mx-auto flex max-w-5xl flex-col items-center gap-6 px-4 py-16 text-center sm:py-24">
        <img src={images.logo} alt={brand.shopName} className="size-28 object-contain" />
        <h1 className="titulo max-w-3xl text-5xl sm:text-7xl">{brand.boasVindas.titulo}</h1>
        <p className="max-w-xl text-lg text-muted">{brand.boasVindas.subtitulo}</p>
        <div className="flex w-full max-w-sm flex-col gap-3 sm:flex-row sm:justify-center">
          <Link to="/app" className={classesDoBotao('primario')}>
            {t.publico.botaoAgendar}
          </Link>
          {sessao ? null : (
            <Link to="/cadastro" className={classesDoBotao('secundario')}>
              {t.auth.botaoCriarConta}
            </Link>
          )}
        </div>
      </section>

      <section aria-labelledby="titulo-destaques" className="border-t border-border bg-surface">
        <div className="mx-auto max-w-5xl px-4 py-14">
          <h2 id="titulo-destaques" className="titulo mb-8 text-center text-4xl">
            {t.publico.tituloDestaques}
          </h2>
          <ul className="grid gap-4 sm:grid-cols-3">
            {brand.boasVindas.onboarding.map((destaque, indice) => {
              const Icone = ICONES_DESTAQUE[indice % ICONES_DESTAQUE.length] ?? CalendarCheck;
              return (
                <li key={destaque.titulo} className="rounded-lg border border-border bg-background p-6">
                  <Icone className="mb-4 size-8 text-primary" aria-hidden />
                  <h3 className="mb-2 text-lg font-medium">{destaque.titulo}</h3>
                  <p className="text-muted">{destaque.texto}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section aria-labelledby="titulo-contato" className="border-t border-border">
        <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-14 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-2">
            <h2 id="titulo-contato" className="titulo text-4xl">
              {t.publico.tituloContato}
            </h2>
            <p className="flex items-start gap-2 text-muted">
              <MapPin className="mt-0.5 size-5 shrink-0" aria-hidden />
              {contato.endereco}
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:min-w-64">
            <a
              href={`https://wa.me/${contato.whatsapp}`}
              target="_blank"
              rel="noreferrer"
              className={classesDoBotao('secundario')}
            >
              <MessageCircle className="size-5" aria-hidden />
              {t.publico.whatsapp}
            </a>
            <a
              href={`https://instagram.com/${contato.instagram}`}
              target="_blank"
              rel="noreferrer"
              className={classesDoBotao('secundario')}
            >
              <AtSign className="size-5" aria-hidden />
              {t.publico.instagram}
            </a>
            <a href={contato.mapaUrl} target="_blank" rel="noreferrer" className={classesDoBotao('fantasma')}>
              {t.publico.verNoMapa}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
