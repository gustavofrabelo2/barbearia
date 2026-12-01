import { t } from '@/strings/pt-BR';

/**
 * Traduz as mensagens mais comuns que o Supabase Auth devolve (vêm em
 * inglês). O que não reconhece cai numa mensagem genérica — nunca mostra
 * o erro técnico cru para quem está usando o app.
 */
export function mensagemDeErroAuth(erro: unknown): string {
  const mensagem = erro instanceof Error ? erro.message.toLowerCase() : '';

  if (mensagem.includes('invalid login credentials')) return t.auth.erroCredenciaisInvalidas;
  if (mensagem.includes('email not confirmed')) return t.auth.erroEmailNaoConfirmado;
  if (mensagem.includes('already registered') || mensagem.includes('already exists')) {
    return t.auth.erroEmailJaCadastrado;
  }
  if (mensagem.includes('network')) return t.auth.erroSemConexao;
  if (mensagem.includes('password')) return t.auth.erroSenhaCurta;
  return t.erros.generico;
}
