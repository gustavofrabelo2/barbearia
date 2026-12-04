# Plano: de app nativo para site

Decisão (dez/2026): trocar o app nativo (Expo/React Native) por um **site** responsivo.
Mesma ideia e mesmos requisitos, com menos custo e menos complexidade.
Objetivos: publicar no domínio próprio como peça de portfólio e, depois, revender
para barbearias trocando só a identidade visual.

A versão app ficou guardada na tag `app-nativo-v1` (e no `main` até o site substituí-lo).
O trabalho do site acontece na branch `site`.

## O que muda e o que fica

| Parte | Destino |
|---|---|
| `supabase/` (tabelas, RLS, funções de agendamento, testes pgTAP) | **Fica igual.** É o coração do sistema. |
| `src/lib/` (formato, horários, agendamentos) | Fica igual (só `supabase.ts` muda: sessão no navegador). |
| `src/features/*` (api, erros, validação, sessão) | Fica igual. |
| `src/strings/pt-BR.ts` | Fica, com textos novos do site. |
| `brands/<slug>/` | Fica, sem os campos de loja (bundle ID, scheme, EAS, splash). Fontes viram pacotes `@fontsource`. |
| `src/components/ui/` | **Reescrito** em HTML + Tailwind (mesmos nomes e props parecidas). |
| `src/app/` (telas do Expo Router) | **Reescrito** como páginas do React Router em `src/pages/`. |
| `app.config.ts`, `eas.json`, haptics, push nativo | Removidos. |

## Stack do site

- **Vite + React + TypeScript estrito** — site estático (só HTML/JS/CSS), hospedagem grátis ou quase.
- **React Router** — páginas e rotas protegidas.
- **Tailwind CSS** — as cores da marca viram variáveis CSS (`--color-primary` etc.) geradas do `theme.ts`. Trocar de marca = trocar a pasta da marca.
- **TanStack Query, Zustand, react-hook-form + zod, supabase-js** — os mesmos do app.
- **Vitest** no lugar do Jest (mesma sintaxe `describe/it/expect`).
- **lucide-react** para ícones.
- **Marca ativa** escolhida no build por `BRAND=<slug>` (atalho `@marca` no Vite). Acaba o arquivo gerado `active.generated.ts`.

## Perdas e compensações (sem esconder risco)

- **Push nativo**: o site não tem. Compensação: lembrete por **e-mail** (Edge Function + pg_cron, que já existe no banco). WhatsApp fica para depois (custa por mensagem).
- **Ícone na tela do celular**: dá para "instalar" o site como PWA mais tarde (fase opcional).
- **SEO**: páginas internas não precisam de SEO; a página pública da barbearia sim. Começa como SPA; se o Google importar, gera-se HTML estático só dela.

## Hospedagem (recomendação)

- **Cloudflare Pages** (grátis, permite uso comercial, domínio próprio, HTTPS automático).
  Vercel Hobby é grátis mas proíbe uso comercial — serve para o portfólio, não para revender.
- Um projeto Supabase por barbearia (como já era o plano do app).
- Cada cliente: subdomínio seu (`navalha.seudominio.com.br`) ou domínio dele.

## Fases

Cada fase termina com `typecheck`, `lint` e `test` verdes e um commit.

| # | Fase | Status |
|---|---|---|
| W0 | Plano + CLAUDE.md atualizado | feito |
| W1 | Fundação: Vite, Tailwind, tema da marca em CSS, cliente Supabase, lógica migrada, componentes base, testes | feito |
| W2 | Página pública da barbearia + Entrar + Criar conta + rotas protegidas | feito |
| W3 | Área do cliente: escolher serviços, agendar, meus agendamentos (cancelar), perfil | feito (testado no Supabase da nuvem em 03/12/2026) |
| W3b | Serviços e preços na página pública + botão "Testar como visitante" (login anônimo) | feito |
| W4 | Esqueci a senha / redefinir senha (link por e-mail volta para o site) | a fazer |
| W5 | LGPD no perfil: editar dados, exportar dados (`export_my_data`), excluir conta (Edge Function) | a fazer |
| W6 | Área do barbeiro: agenda do dia, concluir/falta, bloqueios de horário | a fazer |
| W7 | Área do admin: painel, serviços, barbeiros, expediente, folgas, papéis | feito (testado no site publicado em 03/12/2026) |
| W8 | Lembretes por e-mail no lugar do push (Edge Function `send-reminders` + Resend) | a fazer |
| W9 | Assinaturas com Asaas (checkout do Asaas + webhook), atrás da flag `assinaturas` | a fazer |
| W10 | Publicação: Supabase na nuvem, Cloudflare Pages, domínio, URLs de redirecionamento do Auth | a fazer |
| W11 | Kit de revenda: `brand:new` para site, `docs/NOVA-BARBEARIA.md`, conta demo para o portfólio | a fazer |
| W12 | Opcional: PWA (instalar na tela inicial), SEO da página pública | a fazer |

## Pendências técnicas conhecidas

- **Banco da demo no ar** (03/12/2026): projeto Supabase "Barbearia" (São Paulo) com as 7 migrations,
  `vitrine.sql` e o login configurado (visitante ligado, senha mínima 8, endereços locais).
  Testado de ponta a ponta no site local: preços, visitante, agendar, cancelar, perfil, sair.
  Falta: incluir o endereço da Vercel no Site URL / Redirect URLs depois do deploy.
- **Testes pgTAP ainda não rodaram** (Windows bloqueia o Postgres embutido). Vão rodar no GitHub Actions.
- **Tamanho do JavaScript** (~220 KB compactado): aceitável, mas dá para dividir por página (carregar a área do cliente só depois do login).
- **Cache por usuário**: ao sair, os dados em memória são apagados (`src/main.tsx`) para a próxima pessoa no mesmo navegador não ver nada de quem saiu.

## Decisões

1. **Preços públicos** (dez/2026, aprovado): serviços ativos legíveis sem login (migration `20261202000100`).
2. **Demo do portfólio** (dez/2026): botão "Testar como visitante" com login anônimo — cada visitante
   tem a própria conta temporária (apagada em 7 dias). Escolhido no lugar de uma conta com senha
   compartilhada, porque qualquer visitante poderia trocar essa senha e travar a demo.
3. **Hospedagem da demo**: Vercel Hobby (grátis, não comercial). Para clientes pagantes: Vercel Pro ou Cloudflare Pages.
4. **Feito**: branch `site` juntada no `main` (dez/2026).
5. **Esta versão é só demo de portfólio** (dez/2026). Banco único para várias barbearias x um banco por
   barbearia fica para quando houver cliente (depende de vender o uso ou o site completo).
6. **Asaas opcional** por barbearia (há quem prefira pagamento presencial). CPF só se o Asaas for ligado.
7. **Sem filiais** por enquanto. **Sem "Esqueci a senha"** na demo (troca de senha pelo painel do Supabase).
8. **Admin aberto para recrutadores**: botão "Testar como administrador" (admin de demonstração, migration
   `20261204000100`). Só funciona com `demo_mode` ligado; não mexe em acessos nem vê dados de pessoas reais;
   os dados da vitrine voltam ao original todo dia às 4h.

## Próximas fases (decididas em 04/12/2026)

| # | Fase | Status |
|---|---|---|
| D1 | Domínio `barbearia.gustavorabelo.dev.br` (Vercel + Registro.br) | aguardando o Gustavo |
| D2 | Admin com mais liberdade: agendar manualmente (encaixe), subir fotos de serviços e barbeiros | feito (migration `20261205000100_fotos`) |
| D3 | Agendamento melhor: categorias, fotos, escolher o barbeiro, calendário com mês, remarcar | feito (migration `20261206000100_agendamento_melhor`) |
| D4 | Relatórios no admin: atendimentos, comparecimento x faltas, faturamento por barbeiro, quem mais atendeu | feito (migration `20261206000200_relatorios`, aba Relatórios) |
| D5 | Login com Google (grátis) | código pronto (migration `20261206000300_login_google`); liga com `features.loginGoogle` depois de configurar o Google no Supabase |
| D6 | Asaas opcional (liga/desliga por barbearia) | depois |

Como publicar: veja `docs/PASSO-A-PASSO.md`.
