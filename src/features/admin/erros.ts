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

/** Erros ao enviar foto (Storage do Supabase ou leitura da imagem no navegador). */
export function mensagemDeErroFoto(erro: unknown): string {
  const mensagem = erro instanceof Error ? erro.message : '';

  if (mensagem.includes('IMAGEM_INVALIDA') || mensagem.toLowerCase().includes('mime type')) {
    return t.admin.erroFotoInvalida;
  }
  if (mensagem.includes('maximum allowed size')) return t.admin.erroFotoGrande;
  if (mensagem.includes('row-level security') || mensagem.includes('Unauthorized')) return t.admin.erroFotoSemPermissao;
  // createImageBitmap recusa arquivos que não são imagem com um erro do próprio navegador.
  if (erro instanceof DOMException) return t.admin.erroFotoInvalida;
  return mensagemDeErroAdmin(erro);
}
