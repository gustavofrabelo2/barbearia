import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Scissors } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { CampoDeFoto } from '@/components/CampoDeFoto';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Checkbox } from '@/components/ui/Checkbox';
import { Dialogo } from '@/components/ui/Dialogo';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { SkeletonLista } from '@/components/ui/Skeleton';
import { listarTodosServicos, salvarServico, type Servico } from '@/features/admin/api';
import { mensagemDeErroAdmin } from '@/features/admin/erros';
import { servicoSchema, type ServicoForm } from '@/features/admin/validacao';
import { urlDaFoto } from '@/features/fotos/api';
import { centavosParaTexto, reaisParaCentavos } from '@/lib/admin';
import { formatarDuracao, formatarPreco } from '@/lib/formato';
import { t } from '@/strings/pt-BR';

/** "novo" = cadastrando; Servico = editando; null = janela fechada. */
type Edicao = Servico | 'novo' | null;

function valoresIniciais(servico: Servico | 'novo', proximaOrdem: number): ServicoForm {
  if (servico === 'novo') {
    return {
      nome: '',
      descricao: '',
      categoria: '',
      duracao: '30',
      preco: '',
      ordem: String(proximaOrdem),
      ativo: true,
    };
  }
  return {
    nome: servico.name,
    descricao: servico.description,
    categoria: servico.category,
    duracao: String(servico.duration_min),
    preco: centavosParaTexto(servico.price_cents),
    ordem: String(servico.sort_order),
    ativo: servico.active,
  };
}

function FormularioServico({
  servico,
  proximaOrdem,
  categorias,
  aoSalvar,
  aoMudarFoto,
}: {
  servico: Servico | 'novo';
  proximaOrdem: number;
  categorias: string[];
  aoSalvar: () => void;
  aoMudarFoto: () => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ServicoForm>({
    resolver: zodResolver(servicoSchema),
    defaultValues: valoresIniciais(servico, proximaOrdem),
  });

  const mutacao = useMutation({
    mutationFn: (dados: ServicoForm) =>
      salvarServico(servico === 'novo' ? null : servico.id, {
        name: dados.nome,
        description: dados.descricao,
        category: dados.categoria,
        duration_min: Number(dados.duracao),
        price_cents: reaisParaCentavos(dados.preco) ?? 0,
        sort_order: Number(dados.ordem),
        active: dados.ativo,
      }),
    onSuccess: aoSalvar,
  });

  return (
    <form
      noValidate
      onSubmit={handleSubmit((dados) => mutacao.mutate(dados))}
      className="flex flex-col gap-4"
    >
      {servico === 'novo' ? (
        <p className="text-sm text-muted">{t.admin.fotoSalvarAntes}</p>
      ) : (
        <CampoDeFoto
          tipo="servicos"
          id={servico.id}
          caminhoAtual={servico.photo_url}
          aoMudar={aoMudarFoto}
        />
      )}
      <Input rotulo={t.admin.rotuloNomeServico} erro={errors.nome?.message} {...register('nome')} />
      <Input
        rotulo={t.admin.rotuloDescricao}
        erro={errors.descricao?.message}
        {...register('descricao')}
      />
      <Input
        rotulo={t.admin.rotuloCategoria}
        placeholder={t.admin.placeholderCategoria}
        list="categorias-existentes"
        maxLength={40}
        erro={errors.categoria?.message}
        {...register('categoria')}
      />
      {/* Sugere as categorias já usadas, para não criar "Barba" e "Barbas" por engano. */}
      <datalist id="categorias-existentes">
        {categorias.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <div className="grid grid-cols-2 gap-3">
        <Input
          rotulo={t.admin.rotuloPreco}
          inputMode="decimal"
          placeholder="45,00"
          erro={errors.preco?.message}
          {...register('preco')}
        />
        <Input
          rotulo={t.admin.rotuloDuracao}
          inputMode="numeric"
          erro={errors.duracao?.message}
          {...register('duracao')}
        />
      </div>
      <Input
        rotulo={t.admin.rotuloOrdem}
        inputMode="numeric"
        erro={errors.ordem?.message}
        {...register('ordem')}
      />
      <Checkbox {...register('ativo')}>{t.admin.rotuloAtivoServico}</Checkbox>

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

export default function Servicos() {
  const queryClient = useQueryClient();
  const [edicao, setEdicao] = useState<Edicao>(null);
  const consulta = useQuery({ queryKey: ['admin', 'servicos'], queryFn: listarTodosServicos });

  const categorias = [
    ...new Set((consulta.data ?? []).map((s) => s.category.trim()).filter(Boolean)),
  ];
  const proximaOrdem = Math.max(0, ...(consulta.data ?? []).map((s) => s.sort_order)) + 1;

  function recarregar() {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'servicos'] });
    // A vitrine pública e a área do cliente usam outra chave de cache.
    void queryClient.invalidateQueries({ queryKey: ['servicos'] });
  }

  function aoSalvar() {
    setEdicao(null);
    recarregar();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="titulo text-4xl">{t.admin.servicosTitulo}</h1>
          <p className="text-muted">{t.admin.servicosSubtitulo}</p>
        </div>
        <Button larguraTotal={false} onClick={() => setEdicao('novo')}>
          <Plus className="size-5" aria-hidden />
          {t.admin.servicoNovo}
        </Button>
      </div>

      {consulta.isPending ? <SkeletonLista itens={4} altura={88} /> : null}
      {consulta.isError ? (
        <ErrorState
          mensagem={t.admin.erroCarregar}
          aoTentarDeNovo={() => void consulta.refetch()}
        />
      ) : null}
      {consulta.data && consulta.data.length === 0 ? (
        <EmptyState icone={Scissors} titulo={t.admin.servicosVazio} texto="" />
      ) : null}

      <ul className="grid gap-3 md:grid-cols-2">
        {consulta.data?.map((s) => (
          <li key={s.id}>
            <Card aoClicar={() => setEdicao(s)} rotuloAcessivel={`${t.admin.editar}: ${s.name}`}>
              <div className="flex items-start justify-between gap-3">
                {s.photo_url ? (
                  <img
                    src={urlDaFoto(s.photo_url) ?? ''}
                    alt=""
                    className="size-16 shrink-0 rounded-md object-cover"
                  />
                ) : null}
                <div className="flex flex-1 flex-col gap-1">
                  <span className="font-medium">{s.name}</span>
                  {s.category ? (
                    <span className="text-xs tracking-wide text-muted uppercase">{s.category}</span>
                  ) : null}
                  {s.description ? (
                    <span className="text-sm text-muted">{s.description}</span>
                  ) : null}
                  <span className="text-sm text-muted">{formatarDuracao(s.duration_min)}</span>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className="font-medium text-primary">{formatarPreco(s.price_cents)}</span>
                  <Badge
                    texto={s.active ? t.admin.ativo : t.admin.inativo}
                    tom={s.active ? 'sucesso' : 'neutro'}
                  />
                </div>
              </div>
            </Card>
          </li>
        ))}
      </ul>

      <Dialogo
        aberto={edicao !== null}
        aoFechar={() => setEdicao(null)}
        titulo={edicao === 'novo' ? t.admin.servicoNovo : t.admin.servicoEditar}
      >
        {edicao ? (
          <FormularioServico
            key={edicao === 'novo' ? 'novo' : edicao.id}
            servico={edicao}
            proximaOrdem={proximaOrdem}
            categorias={categorias}
            aoSalvar={aoSalvar}
            aoMudarFoto={recarregar}
          />
        ) : null}
      </Dialogo>
    </div>
  );
}
