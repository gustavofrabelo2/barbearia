import { t } from '@/strings/pt-BR';

/**
 * As funções do banco (create_appointment, cancel_appointment...) recusam com
 * códigos em texto (ex.: "HORARIO_INDISPONIVEL") — ver comentário no topo de
 * supabase/migrations/20261116000400_agendamento.sql. Aqui a gente traduz.
 */
export function mensagemDeErroAgendamento(erro: unknown): string {
  const mensagem = erro instanceof Error ? erro.message : '';

  if (mensagem.includes('SERVICO_OBRIGATORIO')) return t.cliente.erroServicoObrigatorio;
  if (mensagem.includes('SERVICO_INVALIDO')) return t.cliente.erroServicoInvalido;
  if (mensagem.includes('BARBEIRO_INVALIDO') || mensagem.includes('BARBEIRO_OBRIGATORIO')) {
    return t.cliente.erroBarbeiroInvalido;
  }
  if (mensagem.includes('HORARIO_INDISPONIVEL')) return t.cliente.erroHorarioIndisponivel;
  if (mensagem.includes('ANTECEDENCIA_INSUFICIENTE')) return t.cliente.erroAntecedenciaInsuficiente;
  if (mensagem.includes('AGENDAMENTO_NAO_ENCONTRADO')) return t.cliente.erroAgendamentoNaoEncontrado;
  if (mensagem.includes('AGENDAMENTO_NAO_PODE_SER_ALTERADO')) {
    return t.cliente.erroAgendamentoNaoPodeSerAlterado;
  }
  return t.erros.generico;
}
