import { useQuery } from '@tanstack/react-query';
import { Check, Scissors } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { SkeletonLista } from '@/components/ui/Skeleton';
import { listarServicos } from '@/features/servicos/api';
import { juntarClasses } from '@/lib/classes';
import { urlDaFoto } from '@/features/fotos/api';
import { agruparPorCategoria } from '@/lib/calendario';
import { formatarDuracao, formatarPreco } from '@/lib/formato';
import { t } from '@/strings/pt-BR';

/** Escolha dos serviços (um ou mais) antes de ver os horários. */
export default function InicioCliente() {
  const navegar = useNavigate();
  const [selecionados, setSelecionados] = useState<string[]>([]);
  const consulta = useQuery({ queryKey: ['servicos'], queryFn: listarServicos });

  function alternar(id: string) {
    setSelecionados((atual) =>
      atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id],
    );
  }

  const servicosEscolhidos = (consulta.data ?? []).filter((s) => selecionados.includes(s.id));
  const duracaoTotal = servicosEscolhidos.reduce((soma, s) => soma + s.duration_min, 0);
  const precoTotal = servicosEscolhidos.reduce((soma, s) => soma + s.price_cents, 0);
  const grupos = agruparPorCategoria(consulta.data ?? [], t.cliente.semCategoria);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="titulo text-4xl">{t.cliente.inicioTitulo}</h1>
        <p className="text-muted">{t.cliente.inicioSubtitulo}</p>
      </div>

      {consulta.isPending ? <SkeletonLista itens={4} altura={76} /> : null}

      {consulta.isError ? (
        <ErrorState
          mensagem={t.cliente.inicioErroServicos}
          aoTentarDeNovo={() => void consulta.refetch()}
        />
      ) : null}

      {consulta.data && consulta.data.length === 0 ? (
        <EmptyState
          icone={Scissors}
          titulo={t.cliente.inicioSemServicosTitulo}
          texto={t.cliente.inicioSemServicosTexto}
        />
      ) : null}

      {grupos.map((grupo) => (
        <section key={grupo.categoria} className="flex flex-col gap-3">
          {/* Com uma categoria só, o título não ajuda em nada. */}
          {grupos.length > 1 ? (
            <h2 className="text-sm font-medium tracking-wide text-muted uppercase">
              {grupo.categoria}
            </h2>
          ) : null}
          <ul className="flex flex-col gap-3">
            {grupo.itens.map((servico) => {
              const escolhido = selecionados.includes(servico.id);
              return (
                <li key={servico.id}>
                  <Card aoClicar={() => alternar(servico.id)} selecionado={escolhido}>
                    <div className="flex items-center gap-4">
                      <span
                        aria-hidden
                        className={juntarClasses(
                          'flex size-6 shrink-0 items-center justify-center rounded-full border',
                          escolhido ? 'border-primary bg-primary text-on-primary' : 'border-border',
                        )}
                      >
                        {escolhido ? <Check className="size-4" /> : null}
                      </span>
                      {servico.photo_url ? (
                        <img
                          src={urlDaFoto(servico.photo_url) ?? ''}
                          alt=""
                          loading="lazy"
                          className="size-14 shrink-0 rounded-md object-cover"
                        />
                      ) : null}
                      <div className="flex flex-1 flex-col gap-1">
                        <span className="font-medium">{servico.name}</span>
                        {servico.description ? (
                          <span className="text-sm text-muted">{servico.description}</span>
                        ) : null}
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className="font-medium text-primary">
                          {formatarPreco(servico.price_cents)}
                        </span>
                        <span className="text-sm text-muted">
                          {formatarDuracao(servico.duration_min)}
                        </span>
                      </div>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {selecionados.length > 0 ? (
        // Resumo grudado embaixo; no celular fica acima da barra de abas.
        <div className="sticky bottom-24 flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-lg sm:bottom-4">
          <div className="flex justify-between">
            <span className="text-muted">{t.cliente.resumoDuracao}</span>
            <span className="font-medium">{formatarDuracao(duracaoTotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">{t.cliente.resumoTotal}</span>
            <span className="font-medium text-primary">{formatarPreco(precoTotal)}</span>
          </div>
          <Button
            onClick={() =>
              void navegar({
                pathname: '/app/agendar',
                search: `?servicos=${selecionados.join(',')}`,
              })
            }
          >
            {t.cliente.botaoContinuar}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
