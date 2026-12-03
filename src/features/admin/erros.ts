import { mensagemDeErroAgendamento } from '@/features/agendamentos/erros';
import { t } from '@/strings/pt-BR';

/**
 * Traduz os códigos que as funções do banco usam para recusar ações do admin
 * (ver migrations `..._assinaturas_admin_lgpd.sql` e `..._admin_salvar_barbeiro.sql`).
 */
export function mensagemDeErroAdmin(erro: unknown): string {
  const mensagem = erro instanceof Error ? erro.message : '';

  if (mensagem.includes('SEM_PERMISSAO') || mensagem.includes('row-level security')) return t.admin.erroSemPermissao;
  if (mensagem.includes('ULTIMO_ADMIN')) return t.admin.erroUltimoAdmin;
  if (mensagem.includes('USUARIO_JA_VINCULADO')) return t.admin.erroUsuarioJaVinculado;
  if (mensagem.includes('NOME_OBRIGATORIO')) return t.admin.erroNomeObrigatorio;
  if (mensagem.includes('EXPEDIENTE_SOBREPOSTO')) return t.admin.expedienteSobreposto;
  if (mensagem.includes('EXPEDIENTE_INVALIDO')) return t.admin.expedienteInvalido;
  if (mensagem.includes('AGENDAMENTO_FUTURO')) return t.admin.erroAgendamentoFuturo;
  return mensagemDeErroAgendamento(erro);
}
