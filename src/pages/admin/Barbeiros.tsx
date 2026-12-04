import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, UserRound } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { CampoDeFoto } from '@/components/CampoDeFoto';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Checkbox } from '@/components/ui/Checkbox';
import { Dialogo } from '@/components/ui/Dialogo';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { SkeletonLista } from '@/components/ui/Skeleton';
import {
  listarBarbeiros,
  listarTodosServicos,
  salvarBarbeiro,
  type BarbeiroCompleto,
  type Servico,
} from '@/features/admin/api';
import { mensagemDeErroAdmin } from '@/features/admin/erros';
import { urlDaFoto } from '@/features/fotos/api';
import { conferirSemana, montarSemana, semanaVazia, type SemanaDeTrabalho } from '@/lib/admin';
import { nomeDoDiaDaSemana } from '@/lib/formato';
import { t } from '@/strings/pt-BR';

/** Segunda primeiro, domingo por último (como a barbearia pensa a semana). */
const ORDEM_DOS_DIAS = [1, 2, 3, 4, 5, 6, 0];

const dadosSchema = z.object({
  nome: z.string().trim().min(1, t.admin.erroNomeObrigatorio),
  bio: z.string().trim().max(300),
  ativo: z.boolean(),
});
type DadosForm = z.infer<typeof dadosSchema>;

type Edicao = BarbeiroCompleto | 'novo' | null;

function EditorDeExpediente({
  semana,
  aoMudar,
  diaComProblema,
  mensagemProblema,
}: {
  semana: SemanaDeTrabalho;
  aoMudar: (semana: SemanaDeTrabalho) => void;
  diaComProblema: number | null;
  mensagemProblema: string;
}) {
  function alterarDia(dia: number, intervalos: SemanaDeTrabalho[number]) {
    aoMudar(semana.map((atual, i) => (i === dia ? intervalos : atual)));
  }

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-2 text-sm font-medium">{t.admin.expedienteTitulo}</legend>
      {ORDEM_DOS_DIAS.map((dia) => {
        const intervalos = semana[dia] ?? [];
        return (
          <div key={dia} className="flex flex-col gap-2 rounded-md border border-border p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium first-letter:uppercase">{nomeDoDiaDaSemana(dia)}</span>
              {intervalos.length === 0 ? <span className="text-sm text-muted">{t.admin.expedienteFolga}</span> : null}
            </div>
            {intervalos.map((intervalo, k) => (
              <div key={k} className="flex items-center gap-2 text-sm">
                <span className="text-muted">{t.admin.expedienteDe}</span>
                <input
                  type="time"
                  aria-label={`${nomeDoDiaDaSemana(dia)} ${t.admin.rotuloInicio}`}
                  value={intervalo.inicio}
                  onChange={(e) =>
                    alterarDia(
                      dia,
                      intervalos.map((x, j) => (j === k ? { ...x, inicio: e.target.value } : x)),
                    )
                  }
                  className="min-h-10 rounded-md border border-border bg-surface-alt px-2 text-fg"
                />
                <span className="text-muted">{t.admin.expedienteAte}</span>
                <input
                  type="time"
                  aria-label={`${nomeDoDiaDaSemana(dia)} ${t.admin.rotuloFim}`}
                  value={intervalo.fim}
                  onChange={(e) =>
                    alterarDia(
                      dia,
                      intervalos.map((x, j) => (j === k ? { ...x, fim: e.target.value } : x)),
                    )
                  }
                  className="min-h-10 rounded-md border border-border bg-surface-alt px-2 text-fg"
                />
                <button
                  type="button"
                  aria-label={t.admin.expedienteRemover}
                  onClick={() => alterarDia(dia, intervalos.filter((_, j) => j !== k))}
                  className="ml-auto rounded-md p-2 text-muted hover:text-error"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => {
                const ultimo = intervalos[intervalos.length - 1];
                const novo = ultimo ? { inicio: ultimo.fim, fim: '19:00' } : { inicio: '09:00', fim: '18:00' };
                alterarDia(dia, [...intervalos, novo]);
              }}
              className="self-start text-sm font-medium text-primary"
            >
              + {t.admin.expedienteAdicionar}
            </button>
            {diaComProblema === dia ? (
              <p role="alert" className="text-sm text-error">
                {mensagemProblema}
              </p>
            ) : null}
          </div>
        );
      })}
    </fieldset>
  );
}

function FormularioBarbeiro({
  barbeiro,
  servicos,
  aoSalvar,
  aoMudarFoto,
}: {
  barbeiro: BarbeiroCompleto | 'novo';
  servicos: Servico[];
  aoSalvar: () => void;
  aoMudarFoto: () => void;
}) {
  const novo = barbeiro === 'novo';
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DadosForm>({
    resolver: zodResolver(dadosSchema),
    defaultValues: novo ? { nome: '', bio: '', ativo: true } : { nome: barbeiro.nome, bio: barbeiro.bio, ativo: barbeiro.ativo },
  });
  const [escolhidos, setEscolhidos] = useState<string[]>(novo ? servicos.map((s) => s.id) : barbeiro.servicos);
  const [semana, setSemana] = useState<SemanaDeTrabalho>(novo ? semanaVazia() : montarSemana(barbeiro.expediente));
  const [problema, setProblema] = useState<ReturnType<typeof conferirSemana>>(null);

  const mutacao = useMutation({
    mutationFn: (dados: DadosForm) =>
      salvarBarbeiro(novo ? null : barbeiro.id, { ...dados, servicos: escolhidos, semana }),
    onSuccess: aoSalvar,
  });

  function enviar(dados: DadosForm) {
    const encontrado = conferirSemana(semana);
    setProblema(encontrado);
    if (!encontrado) mutacao.mutate(dados);
  }

  return (
    <form noValidate onSubmit={handleSubmit(enviar)} className="flex flex-col gap-5">
      {novo ? (
        <p className="text-sm text-muted">{t.admin.fotoSalvarAntes}</p>
      ) : (
        <CampoDeFoto tipo="barbeiros" id={barbeiro.id} caminhoAtual={barbeiro.foto} aoMudar={aoMudarFoto} />
      )}
      <Input rotulo={t.admin.rotuloNomeBarbeiro} erro={errors.nome?.message} {...register('nome')} />
      <Input rotulo={t.admin.rotuloBio} erro={errors.bio?.message} {...register('bio')} />
      <Checkbox {...register('ativo')}>{t.admin.rotuloAtivoBarbeiro}</Checkbox>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">{t.admin.servicosQueFaz}</legend>
        {servicos.map((s) => (
          <Checkbox
            key={s.id}
            checked={escolhidos.includes(s.id)}
            onChange={(e) =>
              setEscolhidos((atual) => (e.target.checked ? [...atual, s.id] : atual.filter((id) => id !== s.id)))
            }
          >
            {s.name}
            {s.active ? '' : ` (${t.admin.inativo.toLowerCase()})`}
          </Checkbox>
        ))}
      </fieldset>

      <EditorDeExpediente
        semana={semana}
        aoMudar={(nova) => {
          setSemana(nova);
          setProblema(null);
        }}
        diaComProblema={problema?.dia ?? null}
        mensagemProblema={problema?.tipo === 'sobreposto' ? t.admin.expedienteSobreposto : t.admin.expedienteInvalido}
      />

      {mutacao.isError ? (
        <p role="alert" className="text-sm text-error">
          {mensagemDeErroAdmin(mutacao.error)}
        </p>
      ) : null}
      <Button type="submit" carregando={mutacao.isPending}>
        {t.admin.salvar}
      </Button>
    </form>
  );
}

export default function Barbeiros() {
  const queryClient = useQueryClient();
  const [edicao, setEdicao] = useState<Edicao>(null);
  const barbeiros = useQuery({ queryKey: ['admin', 'barbeiros'], queryFn: listarBarbeiros });
  const servicos = useQuery({ queryKey: ['admin', 'servicos'], queryFn: listarTodosServicos });

  function recarregar() {
    void queryClient.invalidateQueries({ queryKey: ['admin'] });
  }

  function aoSalvar() {
    setEdicao(null);
    recarregar();
  }

  const erro = barbeiros.isError || servicos.isError;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="titulo text-4xl">{t.admin.barbeirosTitulo}</h1>
          <p className="text-muted">{t.admin.barbeirosSubtitulo}</p>
        </div>
        <Button larguraTotal={false} disabled={!servicos.data} onClick={() => setEdicao('novo')}>
          <Plus className="size-5" aria-hidden />
          {t.admin.barbeiroNovo}
        </Button>
      </div>

      {barbeiros.isPending ? <SkeletonLista itens={3} altura={88} /> : null}
      {erro ? (
        <ErrorState
          mensagem={t.admin.erroCarregar}
          aoTentarDeNovo={() => {
            void barbeiros.refetch();
            void servicos.refetch();
          }}
        />
      ) : null}
      {barbeiros.data && barbeiros.data.length === 0 ? (
        <EmptyState icone={UserRound} titulo={t.admin.barbeirosVazio} texto="" />
      ) : null}

      <ul className="grid gap-3 md:grid-cols-2">
        {barbeiros.data?.map((b) => {
          const dias = new Set(b.expediente.map((e) => e.weekday)).size;
          return (
            <li key={b.id}>
              <Card
                aoClicar={servicos.data ? () => setEdicao(b) : undefined}
                rotuloAcessivel={`${t.admin.editar}: ${b.nome}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <Avatar nome={b.nome} url={urlDaFoto(b.foto)} tamanho={56} />
                  <div className="flex flex-1 flex-col gap-1">
                    <span className="font-medium">{b.nome}</span>
                    {b.bio ? <span className="text-sm text-muted">{b.bio}</span> : null}
                    <span className="text-sm text-muted">
                      {b.servicos.length} {t.admin.resumoServicos} · {dias} {t.admin.resumoDias}
                    </span>
                  </div>
                  <Badge texto={b.ativo ? t.admin.ativo : t.admin.inativo} tom={b.ativo ? 'sucesso' : 'neutro'} />
                </div>
              </Card>
            </li>
          );
        })}
      </ul>

      <Dialogo
        aberto={edicao !== null}
        aoFechar={() => setEdicao(null)}
        titulo={edicao === 'novo' ? t.admin.barbeiroNovo : t.admin.barbeiroEditar}
      >
        {edicao && servicos.data ? (
          <FormularioBarbeiro
            key={edicao === 'novo' ? 'novo' : edicao.id}
            barbeiro={edicao}
            servicos={servicos.data}
            aoSalvar={aoSalvar}
            aoMudarFoto={recarregar}
          />
        ) : null}
      </Dialogo>
    </div>
  );
}
