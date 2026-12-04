import { useQuery } from '@tanstack/react-query';
import {
  AtSign,
  CalendarCheck,
  Clock,
  Crown,
  MapPin,
  MessageCircle,
  type LucideIcon,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router';

import { brand, images } from '@/brand';
import { BotaoAdminDemo } from '@/components/BotaoAdminDemo';
import { BotaoVisitante } from '@/components/BotaoVisitante';
import { classesDoBotao } from '@/components/ui/estilos';
import { SkeletonLista } from '@/components/ui/Skeleton';
import { useSessao } from '@/features/auth/sessao';
import { urlDaFoto } from '@/features/fotos/api';
import { listarServicos } from '@/features/servicos/api';
import { agruparPorCategoria } from '@/lib/calendario';
import { formatarDuracao, formatarPreco } from '@/lib/formato';
import { t } from '@/strings/pt-BR';

// Um ícone para cada destaque da marca (na ordem); se houver mais destaques, repete.
const ICONES_DESTAQUE: LucideIcon[] = [CalendarCheck, Clock, Crown];

/** Página pública da barbearia: apresentação, como funciona e contato. */
export default function PaginaInicial() {
  const sessao = useSessao();
  const navegar = useNavigate();
  const { contato } = brand;
  // Serviços ativos são públicos (RLS libera leitura para visitante sem login).
  const servicos = useQuery({ queryKey: ['servicos'], queryFn: listarServicos });
  const gruposDeServicos = agruparPorCategoria(servicos.data ?? [], t.cliente.semCategoria);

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
        {sessao ? null : (
          <div className="flex w-full max-w-sm flex-col gap-4">
            <BotaoVisitante aoEntrar={() => void navegar('/app')} />
            <BotaoAdminDemo />
          </div>
        )}
      </section>

      {/* Se o banco não responder, a seção some em vez de mostrar erro na vitrine. */}
      {servicos.isError || servicos.data?.length === 0 ? null : (
        <section aria-labelledby="titulo-servicos" className="border-t border-border">
          <div className="mx-auto max-w-3xl px-4 py-14">
            <h2 id="titulo-servicos" className="titulo mb-8 text-center text-4xl">
              {t.publico.tituloServicos}
            </h2>
            {servicos.isPending ? <SkeletonLista itens={4} altura={64} /> : null}
            {gruposDeServicos.map((grupo) => (
              <div key={grupo.categoria} className="mb-6 last:mb-0">
                {gruposDeServicos.length > 1 ? (
                  <h3 className="text-sm font-medium tracking-wide text-muted uppercase">
                    {grupo.categoria}
                  </h3>
                ) : null}
                <ul className="flex flex-col divide-y divide-border">
                  {grupo.itens.map((servico) => (
                    <li key={servico.id} className="flex items-start justify-between gap-4 py-4">
                      {servico.photo_url ? (
                        <img
                          src={urlDaFoto(servico.photo_url) ?? ''}
                          alt=""
                          loading="lazy"
                          className="size-16 shrink-0 rounded-md object-cover"
                        />
                      ) : null}
                      <div className="flex flex-1 flex-col gap-1">
                        <span className="font-medium">{servico.name}</span>
                        {servico.description ? (
                          <span className="text-sm text-muted">{servico.description}</span>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span className="font-medium text-primary">
                          {formatarPreco(servico.price_cents)}
                        </span>
                        <span className="text-sm text-muted">
                          {formatarDuracao(servico.duration_min)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="titulo-destaques" className="border-t border-border bg-surface">
        <div className="mx-auto max-w-5xl px-4 py-14">
          <h2 id="titulo-destaques" className="titulo mb-8 text-center text-4xl">
            {t.publico.tituloDestaques}
          </h2>
          <ul className="grid gap-4 sm:grid-cols-3">
            {brand.boasVindas.onboarding.map((destaque, indice) => {
              const Icone = ICONES_DESTAQUE[indice % ICONES_DESTAQUE.length] ?? CalendarCheck;
              return (
                <li
                  key={destaque.titulo}
                  className="rounded-lg border border-border bg-background p-6"
                >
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
            <a
              href={contato.mapaUrl}
              target="_blank"
              rel="noreferrer"
              className={classesDoBotao('fantasma')}
            >
              {t.publico.verNoMapa}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
