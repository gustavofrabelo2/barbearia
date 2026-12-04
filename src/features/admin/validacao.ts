import { z } from 'zod';

import { reaisParaCentavos } from '@/lib/admin';
import { t } from '@/strings/pt-BR';

/**
 * Regras dos formulários do admin. Os limites repetem os do banco (checks nas
 * tabelas), só para mostrar o erro no campo antes de enviar.
 */

const inteiroEntre = (min: number, max: number, mensagem: string) =>
  z.string().refine((v) => /^\d+$/.test(v.trim()) && Number(v) >= min && Number(v) <= max, mensagem);

export const servicoSchema = z.object({
  nome: z.string().trim().min(1, t.admin.erroNomeObrigatorio),
  descricao: z.string().trim(),
  categoria: z.string().trim().max(40),
  duracao: inteiroEntre(5, 480, t.admin.erroDuracao),
  preco: z.string().refine((v) => reaisParaCentavos(v) !== null, t.admin.erroPreco),
  ordem: inteiroEntre(0, 9999, t.admin.erroOrdem),
  ativo: z.boolean(),
});
export type ServicoForm = z.infer<typeof servicoSchema>;

export const ajustesSchema = z.object({
  nome: z.string().trim().min(1, t.admin.erroNomeObrigatorio),
  intervalo: inteiroEntre(5, 240, t.admin.erroIntervalo),
  antecedenciaAgendar: inteiroEntre(0, 100000, t.admin.erroNumero),
  antecedenciaCancelar: inteiroEntre(0, 100000, t.admin.erroNumero),
  diasAFrente: inteiroEntre(1, 365, t.admin.erroDiasAFrente),
  politicaFaltas: z.string().trim(),
});
export type AjustesForm = z.infer<typeof ajustesSchema>;

export const bloqueioSchema = z
  .object({
    barbeiro: z.string(), // '' = barbearia toda
    inicio: z.string().min(1, t.admin.erroPeriodo),
    fim: z.string().min(1, t.admin.erroPeriodo),
    motivo: z.string().trim().max(200),
  })
  .refine((d) => d.inicio < d.fim, { message: t.admin.erroPeriodo, path: ['fim'] });
export type BloqueioForm = z.infer<typeof bloqueioSchema>;

export const encaixeSchema = z.object({
  nome: z.string().trim().min(1, t.admin.erroNomeCliente).max(120),
  barbeiro: z.string().min(1, t.admin.erroBarbeiro),
  servicos: z.array(z.string()).min(1, t.admin.erroServicos),
  inicio: z.string().min(1, t.admin.erroDataHora),
  observacao: z.string().trim().max(500),
});
export type EncaixeForm = z.infer<typeof encaixeSchema>;
