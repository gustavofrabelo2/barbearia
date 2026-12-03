import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarOff, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { brand } from '@/brand';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { SkeletonLista } from '@/components/ui/Skeleton';
import {
  apagarBloqueio,
  criarBloqueio,
  listarBarbeiros,
  listarBloqueios,
  salvarConfiguracoes,
  type Configuracoes,
} from '@/features/admin/api';
import { mensagemDeErroAdmin } from '@/features/admin/erros';
import { ajustesSchema, bloqueioSchema, type AjustesForm, type BloqueioForm } from '@/features/admin/validacao';
import { buscarConfiguracoes } from '@/features/config/api';
import { dataHoraNoFusoParaIso } from '@/lib/admin';
import { dataLocal, formatarDataCurta, formatarHora } from '@/lib/formato';
import { t } from '@/strings/pt-BR';

const classeCampo = 'min-h-12 w-full rounded-md border border-border bg-surface-alt px-3 text-base text-fg';

function FormularioAjustes({ config }: { config: Configuracoes }) {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    reset,
  } = useForm<AjustesForm>({
    resolver: zodResolver(ajustesSchema),
    defaultValues: {
      nome: config.shop_name,
      intervalo: String(config.slot_interval_min),
      antecedenciaAgendar: String(config.min_booking_notice_min),
      antecedenciaCancelar: String(config.min_cancel_notice_min),
      diasAFrente: String(config.max_booking_days_ahead),
      politicaFaltas: config.no_show_policy,
    },
  });

  const mutacao = useMutation({
    mutationFn: (d: AjustesForm) =>
      salvarConfiguracoes({
        shop_name: d.nome,
        slot_interval_min: Number(d.intervalo),
        min_booking_notice_min: Number(d.antecedenciaAgendar),
        min_cancel_notice_min: Number(d.antecedenciaCancelar),
        max_booking_days_ahead: Number(d.diasAFrente),
        no_show_policy: d.politicaFaltas,
      }),
    onSuccess: (_, dados) => {
      reset(dados);
      void queryClient.invalidateQueries({ queryKey: ['configuracoes'] });
    },
  });

  return (
    <form noValidate onSubmit={handleSubmit((d) => mutacao.mutate(d))} className="flex flex-col gap-4">
      <Input rotulo={t.admin.rotuloNomeBarbearia} erro={errors.nome?.message} {...register('nome')} />
      <div className="grid gap-4 md:grid-cols-2">
        <Input rotulo={t.admin.rotuloIntervalo} inputMode="numeric" erro={errors.intervalo?.message} {...register('intervalo')} />
        <Input
          rotulo={t.admin.rotuloDiasAFrente}
          inputMode="numeric"
          erro={errors.diasAFrente?.message}
          {...register('diasAFrente')}
        />
        <Input
          rotulo={t.admin.rotuloAntecedenciaAgendar}
          inputMode="numeric"
          erro={errors.antecedenciaAgendar?.message}
          {...register('antecedenciaAgendar')}
        />
        <Input
          rotulo={t.admin.rotuloAntecedenciaCancelar}
          inputMode="numeric"
          erro={errors.antecedenciaCancelar?.message}
          {...register('antecedenciaCancelar')}
        />
      </div>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t.admin.rotuloPoliticaFaltas}
        <textarea rows={3} className={`${classeCampo} py-3`} {...register('politicaFaltas')} />
      </label>

      {mutacao.isError ? (
        <p role="alert" className="text-sm text-error">
          {mensagemDeErroAdmin(mutacao.error)}
        </p>
      ) : null}
      {mutacao.isSuccess && !isDirty ? (
        <p role="status" className="text-sm text-success">
          {t.admin.salvo}
        </p>
      ) : null}
      <Button type="submit" carregando={mutacao.isPending} disabled={!isDirty}>
        {t.admin.salvar}
      </Button>
    </form>
  );
}

function Bloqueios() {
  const queryClient = useQueryClient();
  const hoje = dataLocal();
  const bloqueios = useQuery({ queryKey: ['admin', 'bloqueios'], queryFn: listarBloqueios });
  const barbeiros = useQuery({ queryKey: ['admin', 'barbeiros'], queryFn: listarBarbeiros });
  const nomeDoBarbeiro = new Map((barbeiros.data ?? []).map((b) => [b.id, b.nome]));

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BloqueioForm>({
    resolver: zodResolver(bloqueioSchema),
    defaultValues: { barbeiro: '', inicio: `${hoje}T09:00`, fim: `${hoje}T19:00`, motivo: '' },
  });

  function atualizar() {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'bloqueios'] });
  }

  const criar = useMutation({
    mutationFn: (d: BloqueioForm) =>
      criarBloqueio({
        barberId: d.barbeiro || null,
        inicio: dataHoraNoFusoParaIso(d.inicio, brand.timezone),
        fim: dataHoraNoFusoParaIso(d.fim, brand.timezone),
        motivo: d.motivo,
      }),
    onSuccess: () => {
      reset();
      atualizar();
    },
  });
  const apagar = useMutation({ mutationFn: apagarBloqueio, onSuccess: atualizar });

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="titulo text-3xl">{t.admin.bloqueiosTitulo}</h2>
        <p className="text-muted">{t.admin.bloqueiosSubtitulo}</p>
      </div>

      <Card>
        <form noValidate onSubmit={handleSubmit((d) => criar.mutate(d))} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            {t.admin.rotuloQuem}
            <select className={classeCampo} {...register('barbeiro')}>
              <option value="">{t.admin.barbeariaToda}</option>
              {barbeiros.data?.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.nome}
                </option>
              ))}
            </select>
          </label>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              {t.admin.rotuloInicio}
              <input type="datetime-local" className={classeCampo} {...register('inicio')} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              {t.admin.rotuloFim}
              <input
                type="datetime-local"
                aria-invalid={errors.fim ? true : undefined}
                className={classeCampo}
                {...register('fim')}
              />
              {errors.fim ? <span className="text-sm font-normal text-error">{errors.fim.message}</span> : null}
            </label>
          </div>
          <Input rotulo={t.admin.rotuloMotivo} {...register('motivo')} />
          {criar.isError ? (
            <p role="alert" className="text-sm text-error">
              {mensagemDeErroAdmin(criar.error)}
            </p>
          ) : null}
          <Button type="submit" carregando={criar.isPending}>
            {t.admin.bloqueioNovo}
          </Button>
        </form>
      </Card>

      {bloqueios.isPending ? <SkeletonLista itens={2} altura={72} /> : null}
      {bloqueios.isError ? (
        <ErrorState mensagem={t.admin.erroCarregar} aoTentarDeNovo={() => void bloqueios.refetch()} />
      ) : null}
      {bloqueios.data && bloqueios.data.length === 0 ? (
        <EmptyState icone={CalendarOff} titulo={t.admin.bloqueiosVazio} texto="" />
      ) : null}
      {apagar.isError ? (
        <p role="alert" className="text-sm text-error">
          {mensagemDeErroAdmin(apagar.error)}
        </p>
      ) : null}

      <ul className="flex flex-col gap-3">
        {bloqueios.data?.map((b) => (
          <li key={b.id}>
            <Card>
              <div className="flex items-center justify-between gap-3">
                <div className="flex flex-col">
                  <span className="font-medium">
                    {b.barber_id ? nomeDoBarbeiro.get(b.barber_id) : t.admin.barbeariaToda}
                  </span>
                  <span className="text-sm text-muted">
                    {formatarDataCurta(b.starts_at)} {formatarHora(b.starts_at)} – {formatarDataCurta(b.ends_at)}{' '}
                    {formatarHora(b.ends_at)}
                  </span>
                  {b.reason ? <span className="text-sm text-muted">{b.reason}</span> : null}
                </div>
                <Button
                  variante="fantasma"
                  larguraTotal={false}
                  aria-label={t.admin.apagar}
                  disabled={apagar.isPending}
                  onClick={() => apagar.mutate(b.id)}
                >
                  <Trash2 className="size-5" aria-hidden />
                </Button>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Ajustes() {
  const config = useQuery({ queryKey: ['configuracoes'], queryFn: buscarConfiguracoes });

  return (
    <div className="flex flex-col gap-10">
      <section className="flex flex-col gap-4">
        <div>
          <h1 className="titulo text-4xl">{t.admin.ajustesTitulo}</h1>
          <p className="text-muted">{t.admin.ajustesSubtitulo}</p>
        </div>
        {config.isPending ? <SkeletonLista itens={1} altura={320} /> : null}
        {config.isError ? (
          <ErrorState mensagem={t.admin.erroCarregar} aoTentarDeNovo={() => void config.refetch()} />
        ) : null}
        {config.data ? <FormularioAjustes config={config.data} /> : null}
      </section>

      <Bloqueios />
    </div>
  );
}
