import { apenasNumeros } from '@/lib/formato';
import { supabase } from '@/lib/supabase';

export interface DadosCadastro {
  nomeCompleto: string;
  telefone: string;
  email: string;
  senha: string;
  aceitouTermos: boolean;
  aceitaMarketing: boolean;
}

/**
 * Cria a conta no Supabase Auth. O papel do usuário (sempre "cliente" ao
 * nascer) e o registro dos consentimentos ficam a cargo do gatilho
 * `_handle_new_user` no banco — o app nunca decide isso.
 *
 * `logadoDeImediato` diz se já veio sessão (projeto sem confirmação de
 * e-mail) ou se a pessoa precisa confirmar o e-mail antes de entrar.
 */
export async function cadastrar(dados: DadosCadastro): Promise<{ logadoDeImediato: boolean }> {
  const { data, error } = await supabase.auth.signUp({
    email: dados.email.trim(),
    password: dados.senha,
    options: {
      // O link de confirmação do e-mail volta para este mesmo site.
      // (O endereço precisa estar liberado em Auth > URL Configuration no Supabase.)
      emailRedirectTo: `${window.location.origin}/entrar`,
      data: {
        full_name: dados.nomeCompleto.trim(),
        phone: apenasNumeros(dados.telefone),
        accepted_terms: dados.aceitouTermos ? 'true' : 'false',
        marketing_opt_in: dados.aceitaMarketing ? 'true' : 'false',
      },
    },
  });
  if (error) throw error;
  return { logadoDeImediato: data.session !== null };
}

export async function entrar(email: string, senha: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password: senha,
  });
  if (error) throw error;
}

/**
 * Entra com uma conta temporária de visitante (login anônimo do Supabase),
 * para testar o site sem cadastro. Cada visitante ganha a própria conta:
 * ninguém vê o agendamento do outro. Contas com mais de 7 dias são apagadas
 * pelo banco (limpar_visitantes_antigos). Só funciona se o login anônimo
 * estiver ligado no painel do Supabase — numa barbearia de verdade, fica desligado.
 */
/**
 * "Continuar com Google": o navegador vai para o Google e volta para /app já logado.
 * O endereço de volta precisa estar na lista "Redirect URLs" do Supabase.
 * Na primeira vez, o banco cria o perfil com o nome que vem do Google.
 */
export async function entrarComGoogle(): Promise<void> {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${window.location.origin}/app` },
  });
  if (error) throw error;
}

export async function entrarComoVisitante(): Promise<void> {
  const { error } = await supabase.auth.signInAnonymously({
    options: {
      data: { full_name: 'Visitante', accepted_terms: 'true', marketing_opt_in: 'false' },
    },
  });
  if (error) throw error;
}

/**
 * "Testar como admin" (demo do portfólio): entra como visitante, se ainda não
 * estiver logado, e pede ao banco para virar admin de demonstração. O banco só
 * aceita se o modo demonstração estiver ligado e a conta for de visitante.
 */
export async function entrarComoAdminDemo(): Promise<void> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) {
    const { error } = await supabase.auth.signInAnonymously({
      options: {
        data: {
          full_name: 'Visitante (admin demo)',
          accepted_terms: 'true',
          marketing_opt_in: 'false',
        },
      },
    });
    if (error) throw error;
  }
  const { error } = await supabase.rpc('entrar_como_admin_demo');
  if (error) throw error;
}

export async function sair(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}
