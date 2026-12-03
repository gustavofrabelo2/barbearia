import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Users } from 'lucide-react';
import { useState } from 'react';

import { Badge, type TomDoBadge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { SkeletonLista } from '@/components/ui/Skeleton';
import {
  alterarPapel,
  listarBarbeiros,
  listarPessoas,
  vincularBarbeiro,
  type BarbeiroCompleto,
  type Papel,
  type Pessoa,
} from '@/features/admin/api';
import { mensagemDeErroAdmin } from '@/features/admin/erros';
import { useSessao } from '@/features/auth/sessao';
import { formatarTelefone } from '@/lib/formato';
import { t } from '@/strings/pt-BR';

const NOME_DO_PAPEL: Record<Papel, string> = {
  cliente: t.admin.papelCliente,
  barbeiro: t.admin.papelBarbeiro,
  admin: t.admin.papelAdmin,
};
const TOM_DO_PAPEL: Record<Papel, TomDoBadge> = { cliente: 'neutro', barbeiro: 'sucesso', admin: 'destaque' };

const classeSelect = 'min-h-12 w-full rounded-md border border-border bg-surface-alt px-3 text-base text-fg';

function LinhaPessoa({
  pessoa,
  barbeiros,
  souEu,
  aoMudar,
}: {
  pessoa: Pessoa;
  barbeiros: BarbeiroCompleto[];
  souEu: boolean;
  aoMudar: () => void;
}) {
  const vinculado = barbeiros.find((b) => b.userId === pessoa.id);
  // "barbeiro" escolhido no seletor mas ainda sem dizer qual: só grava ao escolher o barbeiro.
  const [papelEscolhido, setPapelEscolhido] = useState<Papel>(pessoa.papel);

  const mutacao = useMutation({
    mutationFn: async (acao: { papel: Papel } | { barbeiroId: string }) => {
      if ('barbeiroId' in acao) return vincularBarbeiro(acao.barbeiroId, pessoa.id);
      return alterarPapel(pessoa.id, acao.papel);
    },
    onSuccess: aoMudar,
    onError: () => setPapelEscolhido(pessoa.papel),
  });

  return (
    <Card>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col">
          <span className="flex items-center gap-2 font-medium">
            {pessoa.nome || t.admin.semNome}
            {souEu ? <span className="text-sm text-muted">({t.admin.voce})</span> : null}
            <Badge texto={NOME_DO_PAPEL[pessoa.papel]} tom={TOM_DO_PAPEL[pessoa.papel]} />
          </span>
          <span className="text-sm text-muted">{pessoa.email}</span>
          {pessoa.telefone ? <span className="text-sm text-muted">{formatarTelefone(pessoa.telefone)}</span> : null}
        </div>

        <div className="flex flex-col gap-2 md:w-72">
          <label className="flex flex-col gap-1 text-sm font-medium">
            {t.admin.rotuloPapel}
            <select
              className={classeSelect}
              value={papelEscolhido}
              disabled={mutacao.isPending}
              onChange={(e) => {
                const novo = e.target.value as Papel;
                setPapelEscolhido(novo);
                if (novo !== 'barbeiro') mutacao.mutate({ papel: novo });
              }}
            >
              {(Object.keys(NOME_DO_PAPEL) as Papel[]).map((p) => (
                <option key={p} value={p}>
                  {NOME_DO_PAPEL[p]}
                </option>
              ))}
            </select>
          </label>

          {papelEscolhido === 'barbeiro' ? (
            <label className="flex flex-col gap-1 text-sm font-medium">
              {t.admin.rotuloVincular}
              <select
                className={classeSelect}
                value={vinculado?.id ?? ''}
                disabled={mutacao.isPending}
                onChange={(e) => {
                  if (e.target.value) mutacao.mutate({ barbeiroId: e.target.value });
                }}
              >
                <option value="">{t.admin.nenhumBarbeiro}</option>
                {barbeiros.map((b) => (
                  <option key={b.id} value={b.id} disabled={!!b.userId && b.userId !== pessoa.id}>
                    {b.nome}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {mutacao.isError ? (
            <p role="alert" className="text-sm text-error">
              {mensagemDeErroAdmin(mutacao.error)}
            </p>
          ) : null}
        </div>
      </div>
    </Card>
  );
}

export default function Equipe() {
  const queryClient = useQueryClient();
  const meuId = useSessao()?.user.id;
  const [busca, setBusca] = useState('');
  const pessoas = useQuery({ queryKey: ['admin', 'pessoas'], queryFn: listarPessoas });
  const barbeiros = useQuery({ queryKey: ['admin', 'barbeiros'], queryFn: listarBarbeiros });

  function aoMudar() {
    void queryClient.invalidateQueries({ queryKey: ['admin'] });
    void queryClient.invalidateQueries({ queryKey: ['papel'] });
  }

  const termo = busca.trim().toLowerCase();
  // Contas de visitante (demonstração) não têm e-mail: ficam fora da lista.
  const lista = (pessoas.data ?? []).filter(
    (p) => p.email && (!termo || p.nome.toLowerCase().includes(termo) || p.email.toLowerCase().includes(termo)),
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="titulo text-4xl">{t.admin.equipeTitulo}</h1>
        <p className="text-muted">{t.admin.equipeSubtitulo}</p>
      </div>

      <Input rotulo={t.admin.equipeBusca} type="search" value={busca} onChange={(e) => setBusca(e.target.value)} />

      {pessoas.isPending || barbeiros.isPending ? <SkeletonLista itens={4} altura={96} /> : null}
      {pessoas.isError || barbeiros.isError ? (
        <ErrorState
          mensagem={t.admin.erroCarregar}
          aoTentarDeNovo={() => {
            void pessoas.refetch();
            void barbeiros.refetch();
          }}
        />
      ) : null}
      {pessoas.data && barbeiros.data && lista.length === 0 ? (
        <EmptyState icone={Users} titulo={t.admin.equipeVazia} texto="" />
      ) : null}

      {barbeiros.data ? (
        <ul className="flex flex-col gap-3">
          {lista.map((p) => (
            <li key={`${p.id}-${p.papel}`}>
              <LinhaPessoa pessoa={p} barbeiros={barbeiros.data} souEu={p.id === meuId} aoMudar={aoMudar} />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
