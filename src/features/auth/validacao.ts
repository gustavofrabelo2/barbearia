import { z } from 'zod';

import { apenasNumeros } from '@/lib/formato';
import { t } from '@/strings/pt-BR';

export const loginSchema = z.object({
  email: z.string().trim().min(1, t.auth.erroEmailObrigatorio).email(t.auth.erroEmailInvalido),
  senha: z.string().min(1, t.auth.erroSenhaObrigatoria),
});
export type LoginForm = z.infer<typeof loginSchema>;

export const cadastroSchema = z
  .object({
    nomeCompleto: z.string().trim().min(2, t.auth.erroNomeObrigatorio),
    telefone: z.string().refine((valor) => apenasNumeros(valor).length === 11, t.auth.erroTelefoneInvalido),
    email: z.string().trim().min(1, t.auth.erroEmailObrigatorio).email(t.auth.erroEmailInvalido),
    // Igual ao mínimo configurado no Supabase (Auth > Providers > Email).
    senha: z.string().min(8, t.auth.erroSenhaCurta),
    confirmarSenha: z.string().min(1, t.auth.erroConfirmarSenha),
    aceitouTermos: z.boolean().refine((valor) => valor === true, t.auth.erroTermosObrigatorios),
    aceitaMarketing: z.boolean(),
  })
  .refine((dados) => dados.senha === dados.confirmarSenha, {
    message: t.auth.erroSenhasDiferentes,
    path: ['confirmarSenha'],
  });
export type CadastroForm = z.infer<typeof cadastroSchema>;
