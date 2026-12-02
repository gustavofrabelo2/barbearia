# Base white-label de site para barbearias

Site responsivo de agendamento revendido para várias barbearias. **Um código só, um site por barbearia.** Para cada cliente troca-se apenas a pasta da marca (`brands/<slug>/`) e as configurações; a lógica nunca muda.

O projeto começou como app nativo (Expo). Em dez/2026 virou site — o motivo e as fases estão em `docs/PLANO-SITE.md`. A versão app está na tag `app-nativo-v1`.

O dono do projeto é desenvolvedor iniciante: **fale sempre em português do Brasil**, explique decisões importantes em linguagem simples e nunca esconda um risco para entregar mais rápido. Antes de qualquer comando que peça aprovação, explique em português o que ele faz.

## Stack (não trocar sem perguntar)

- **Site:** Vite + React + TypeScript estrito + React Router (páginas em `src/pages/`).
- **Estilo:** Tailwind CSS. Cores da marca viram variáveis CSS geradas do `theme.ts` (ver `src/theme/`).
- **Backend:** Supabase (Postgres, Auth, RLS, Edge Functions em Deno, Storage, pg_cron).
- **Pagamentos:** Asaas (assinaturas e cobranças via checkout do próprio Asaas + webhooks).
- **Lembretes:** e-mail disparado por Edge Function (no lugar do push do app).
- **Hospedagem:** site estático. Demo do portfólio na Vercel Hobby; clientes pagantes em Vercel Pro ou Cloudflare Pages. Um projeto Supabase por barbearia. Passo a passo em `docs/PASSO-A-PASSO.md`.
- **Dados:** TanStack Query (servidor); Zustand só para estado global local.
- **Formulários:** react-hook-form + zod.
- **UI:** componentes próprios em `src/components/ui/` sobre as variáveis do tema. lucide-react para ícones.
- **Testes:** Vitest (lógica pura) e pgTAP (banco).

Antes de usar a API de uma biblioteca, confira a documentação da versão instalada em vez de confiar na memória.

## Regras inegociáveis de segurança

1. **Nunca** coletar, trafegar ou guardar dados de cartão no site ou no banco. Cartão só no checkout do Asaas.
2. A chave da API do Asaas e a `service_role` do Supabase vivem **só** em secrets das Edge Functions. No site, só a `anon` key. Nenhum segredo em `VITE_*`, `brands/` ou Git (tudo que vai para o navegador é público).
3. Assinatura **nunca** é ativada porque o site voltou da URL de sucesso. Só o webhook (`asaas-webhook`) muda status de pagamento/assinatura.
4. Sandbox do Asaas em desenvolvimento; produção só no ambiente de produção (secret `ASAAS_ENV`).
5. `.env*` no `.gitignore` (exceto `.env.example`).
6. Login só pelo Supabase Auth. Nada de `console.log` com senha, token ou dado pessoal.
7. Regras de negócio críticas (horários, status de assinante, limite de serviços do plano) ficam no banco/Edge Functions, nunca só no site.
8. **RLS ativo em todas as tabelas**, com políticas explícitas. Toda tabela nova precisa de política e de teste em `supabase/tests/`.
9. O papel do usuário fica em `user_roles`, que só admin/service_role altera. Esconder menu no site não é segurança: quem protege é o RLS.
10. Conflito de horário é impedido no banco (exclusion constraint), não só no site.

## White-label

- `brands/<slug>/brand.config.ts`: nome, URL do site, Supabase (URL + anon key), links, contatos, textos de boas-vindas, flags de funcionalidades.
- `brands/<slug>/theme.ts`: tokens de design (claro e escuro). `fonts.ts`: importa as fontes (`@fontsource/*`). `images.ts`: logo.
- `brands/<slug>/assets/`: logo e ícone (favicon).
- O Vite lê `BRAND=<slug>` (padrão `demo`) e aponta o atalho `@marca` para `brands/<slug>/`.
- **Proibido** cor, texto de marca ou URL fixos no código. Cores vêm das classes do tema (`bg-primary`, `text-muted`...), dados da marca de `brand` (`@/brand`), textos de `src/strings/pt-BR.ts`.
- Nova marca: `npm run brand:new <slug>`.

## LGPD

Coletar só nome, telefone, e-mail, histórico de agendamentos e status de assinatura. Sem CPF, nascimento ou endereço. Consentimento de marketing opcional, desmarcado por padrão e registrado em `consents`. Exclusão de conta e exportação de dados dentro do site.

## Estrutura de pastas

```
vite.config.ts         build do site (lê BRAND)
index.html             página base
brands/
  types.ts             tipos de BrandConfig e Theme
  demo/                marca de exemplo
src/
  main.tsx             ponto de entrada (provedores + rotas)
  rotas.tsx            mapa de rotas e proteção por login
  pages/               páginas: publico/, auth/, cliente/ (depois barbeiro/, admin/)
  brand/               acesso à marca ativa
  components/ui/       componentes base (Button, Input, Card...)
  components/          componentes de funcionalidade (layouts)
  features/            chamadas ao Supabase por domínio
  lib/                 supabase, datas, validação, lógica pura
  strings/pt-BR.ts     todos os textos do site
  theme/               tema da marca -> variáveis CSS
  types/database.ts    tipos gerados do banco
supabase/
  migrations/          todo o schema (nada criado pelo painel)
  seed/vitrine.sql     dados da demo SEM contas (pode ir para a nuvem da demo)
  seed/contas-locais.sql  contas com senha conhecida: SÓ local, nunca na nuvem
  functions/           Edge Functions (Deno)
  tests/               testes de RLS (pgTAP)
scripts/               brand:new, testes do banco, geração de tipos
docs/                  PLANO-SITE.md, NOVA-BARBEARIA.md, legal/
```

## Comandos

```bash
npm run dev                  # site em http://localhost:5173 (marca demo)
BRAND=<slug> npm run dev     # outra marca
npm run build                # gera o site em dist/
npm run typecheck            # TypeScript
npm run lint                 # ESLint
npm test                     # Vitest (lógica do site e do webhook)
npm run db:start             # Supabase local (precisa do Docker aberto)
npm run db:reset             # recria o banco local com migrations + seed
npm run db:test              # testes de RLS (pgTAP, sem Docker)
npm run db:types             # regenera src/types/database.ts
npm run brand:new <slug>     # cria nova marca a partir da demo
```

Rode `typecheck`, `lint` e `test` antes de dar qualquer tarefa como concluída. Um commit por fase/tarefa. Atualize a tabela de fases em `docs/PLANO-SITE.md` ao fechar cada fase.
