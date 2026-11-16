# Base white-label de app para barbearias

App móvel nativo (Android e iOS) revendido para várias barbearias. **Um código só, um app por barbearia.** Para cada cliente troca-se apenas a pasta da marca (`brands/<slug>/`) e as configurações; a lógica nunca muda.

O dono do projeto é desenvolvedor iniciante: **fale sempre em português do Brasil**, explique decisões importantes em linguagem simples e nunca esconda um risco para entregar mais rápido. Antes de qualquer comando que peça aprovação, explique em português o que ele faz.

## Stack (não trocar sem perguntar)

- **App:** Expo SDK 58 + React Native + TypeScript estrito + Expo Router (rotas em `src/app/`).
- **Backend:** Supabase (Postgres, Auth, RLS, Edge Functions em Deno, Storage, pg_cron).
- **Pagamentos:** Asaas (assinaturas e cobranças via checkout do próprio Asaas + webhooks).
- **Push:** expo-notifications + Expo Push Service, disparado por Edge Function.
- **Build/publicação:** EAS Build, EAS Submit, EAS Update.
- **Dados:** TanStack Query (servidor); Zustand só para estado global local.
- **Formulários:** react-hook-form + zod.
- **UI:** componentes próprios em `src/components/ui/` sobre o sistema de tema. Reanimated para animações, lucide-react-native para ícones.

O Expo muda a cada SDK. Antes de usar uma API do Expo/EAS, confira a documentação da versão instalada (`https://docs.expo.dev/versions/v58.0.0/`) em vez de confiar na memória. Instale pacotes nativos com `npx expo install <pacote>`.

## Regras inegociáveis de segurança

1. **Nunca** coletar, trafegar ou guardar dados de cartão no app ou no banco. Cartão só no checkout do Asaas.
2. A chave da API do Asaas e a `service_role` do Supabase vivem **só** em secrets das Edge Functions. No app, só a `anon` key. Nenhum segredo em `EXPO_PUBLIC_*`, `app.config.ts`, `brands/` ou Git.
3. Assinatura **nunca** é ativada porque o app voltou da URL de sucesso. Só o webhook (`asaas-webhook`) muda status de pagamento/assinatura.
4. Sandbox do Asaas em desenvolvimento; produção só no ambiente de produção (secret `ASAAS_ENV`).
5. `.env*` no `.gitignore` (exceto `.env.example`).
6. Login só pelo Supabase Auth. Nada de `console.log` com senha, token ou dado pessoal.
7. Regras de negócio críticas (horários, status de assinante, limite de serviços do plano) ficam no banco/Edge Functions, nunca só no app.
8. **RLS ativo em todas as tabelas**, com políticas explícitas. Toda tabela nova precisa de política e de teste em `supabase/tests/`.
9. O papel do usuário fica em `user_roles`, que só admin/service_role altera.
10. Conflito de horário é impedido no banco (exclusion constraint), não só no app.

## White-label

- `brands/<slug>/brand.config.ts`: nome, IDs das lojas, scheme, Supabase (URL + anon key), links, contatos, textos de boas-vindas, flags de funcionalidades.
- `brands/<slug>/theme.ts`: tokens de design (claro e escuro). `fonts.ts`: arquivos de fonte. `images.ts`: logo.
- `brands/<slug>/assets/`: ícone, ícone adaptativo, splash, logo.
- `app.config.ts` lê `BRAND=<slug>` (padrão `demo`) e monta a config nativa. Ele também gera `src/brand/active.generated.ts`, que aponta o app para a marca ativa.
- **Proibido** cor, texto de marca ou URL fixos no código. Cores vêm de `useTheme()`, dados da marca de `brand` (`@/brand`), textos de `src/strings/pt-BR.ts`.
- Nova marca: `npm run brand:new <slug>`.

## LGPD

Coletar só nome, telefone, e-mail, histórico de agendamentos e status de assinatura. Sem CPF, nascimento ou endereço no app. Consentimento de marketing opcional, desmarcado por padrão e registrado em `consents`. Exclusão de conta e exportação de dados dentro do app.

## Estrutura de pastas

```
app.config.ts          config dinâmica do Expo (lê BRAND)
eas.json               perfis de build por marca
brands/
  types.ts             tipos de BrandConfig e Theme
  demo/                marca de exemplo
src/
  app/                 rotas (Expo Router): (auth), (cliente), (barbeiro), (admin)
  brand/               acesso à marca ativa
  components/ui/       componentes base (Button, Input, Card...)
  components/          componentes de funcionalidade
  features/            hooks de dados (TanStack Query) por domínio
  lib/                 supabase, datas, validação, lógica pura
  strings/pt-BR.ts     todos os textos do app
  theme/               ThemeProvider e useTheme
  types/database.ts    tipos gerados do banco (supabase gen types)
supabase/
  migrations/          todo o schema (nada criado pelo painel)
  seed.sql             dados da marca demo
  functions/           Edge Functions (Deno)
  tests/               testes de RLS (pgTAP)
scripts/               brand:new, geração de assets, criação de admin
docs/                  LOJAS.md, NOVA-BARBEARIA.md, legal/
```

## Comandos

```bash
npm start                    # Expo (marca demo)
BRAND=<slug> npm start       # outra marca
npm run typecheck            # TypeScript
npm run lint                 # ESLint
npm test                     # Jest (lógica do app e do webhook)
npm run db:start             # Supabase local (precisa do Docker aberto)
npm run db:reset             # recria o banco local com migrations + seed
npm run db:test              # testes de RLS (pgTAP)
npm run db:types             # regenera src/types/database.ts
npm run brand:new <slug>     # cria nova marca a partir da demo
```

Rode `typecheck`, `lint` e `test` antes de dar qualquer tarefa como concluída. Um commit por fase/tarefa.
