# Passo a passo: colocar o site no ar (demo do portfólio)

Guia para quem nunca fez isso. Siga na ordem. Onde estiver **[você]**, é algo que só
você pode fazer (criar conta, senha, pagar, domínio). Onde estiver **[Claude]**, peça
para o Claude fazer no código.

> Regra de ouro: as chaves **anon / publishable** são públicas e podem ir para a Vercel.
> As chaves **service_role / secret** e a senha do banco **nunca** saem do painel do
> Supabase nem vão para o Git, a Vercel ou conversa nenhuma.

---

## Parte 1 — Supabase (banco, login e regras)

### 1.1 Criar o projeto [você]
1. Entre em https://supabase.com e crie uma conta (pode ser com o GitHub).
2. **New project**:
   - Nome: `barbearia-demo`
   - Região: **South America (São Paulo)** — fica mais rápido para o Brasil.
   - Senha do banco: gere uma forte e guarde num gerenciador de senhas. Você vai usar no passo 1.3.
3. Espere o projeto ficar pronto (1–2 minutos).

### 1.2 Pegar o endereço e a chave pública [você]
Em **Project Settings → API Keys** (ou **Data API**):
- **Project URL** (algo como `https://abcdefgh.supabase.co`)
- **Publishable key** (ou a antiga **anon public**)
- O **Project ref** é o pedaço `abcdefgh` do endereço.

Não copie a **secret / service_role**. O site nunca usa essa chave.

### 1.3 Criar as tabelas e regras no banco [você, no terminal do projeto]
Use uma janela própria do **PowerShell** (tecla Windows → "PowerShell"), não o `!` do Claude Code:
o login precisa de um terminal onde você consiga apertar Enter. No Windows, escreva `npx.cmd`
em vez de `npx` (o PowerShell bloqueia o `npx` comum por segurança; o `.cmd` é o mesmo programa).
```bash
cd "C:\caminho\da\pasta\do\projeto"
npx.cmd supabase login                         # abre o navegador para autorizar
npx.cmd supabase link --project-ref abcdefgh   # pede a senha do banco do passo 1.1
npx.cmd supabase db push --remote              # aplica todas as migrations NA NUVEM
```
- Sem o `--remote`, a versão nova do Supabase tenta o banco do seu computador e dá erro de conexão.
- O `db push` mostra a lista de migrations e pergunta `[Y/n]`: digite `y` e Enter.
- Para conferir depois: `npx.cmd supabase migration list --remote` (a coluna "remote" deve estar preenchida).
- **NUNCA use `--include-seed`.** Isso rodaria `contas-locais.sql`, que cria um admin com
  senha escrita no código: qualquer pessoa entraria como dono.

### 1.4 Colocar os serviços, barbeiros e horários da demo [você]
1. No painel: **SQL Editor → New query**.
2. Abra o arquivo `supabase/seed/vitrine.sql`, copie tudo, cole e clique em **Run**.
3. Ele não cria nenhuma conta, só os dados da vitrine (serviços, preços, barbeiros, expediente).

### 1.5 Configurar o login [você]
Em **Authentication**:
1. **Sign In / Providers → Email**: deixe ligado, com **Confirm email** ligado.
   Ajuste o **tamanho mínimo da senha para 8** (o site já exige 8).
2. Na mesma tela, ligue **Allow anonymous sign-ins** — é o que faz o botão
   "Testar como visitante" funcionar. (Numa barbearia de verdade isso fica **desligado**.)
3. **URL Configuration**:
   - **Site URL**: o endereço final do site (ex.: `https://barbearia.seudominio.com.br`).
     Se ainda não tiver o domínio, use o endereço da Vercel do passo 3 e troque depois.
   - **Redirect URLs** (adicione as três):
     - `https://barbearia.seudominio.com.br/**`
     - `https://*.vercel.app/**` (páginas de teste da Vercel)
     - `http://localhost:5173/**` (seu computador)

### 1.6 E-mail de confirmação (importante) [você]
O e-mail que vem pronto no Supabase **só envia para membros da sua equipe no Supabase**
e tem limite baixíssimo. Ou seja: um visitante que tentar "Criar conta" não recebe o
e-mail de confirmação. Para a demo isso não é grave (existe o botão de visitante), mas
para cadastro de verdade você precisa de um serviço de e-mail:
1. Crie conta no https://resend.com (grátis até 3.000 e-mails/mês).
2. Em **Domains**, adicione seu domínio e crie os registros DNS que ele mostrar.
3. Crie uma **API key**.
4. No Supabase: **Authentication → Emails → SMTP Settings** → ligue o SMTP próprio:
   - Host `smtp.resend.com`, porta `465`, usuário `resend`, senha = a API key do Resend.
   - Remetente: `nao-responda@seudominio.com.br`.
5. (Opcional) Em **Emails → Templates**, traduza os textos para português.

### 1.7 Limites do plano grátis (sem esconder)
- Projeto grátis **pausa depois de 7 dias sem uso**. Se alguém abrir o portfólio com o projeto
  pausado, o site carrega mas não mostra serviços. Você reativa em 1 clique no painel.
  Para não pausar nunca: plano Pro (~US$ 25/mês). Para portfólio, dá para conviver com isso.
- Plano grátis: até **2 projetos ativos**.
- Contas de visitante são apagadas sozinhas depois de 7 dias (tarefa diária no banco).

---

## Parte 2 — GitHub (guardar o código e publicar)

### 2.1 Decidir qual versão vai para o ar [você + Claude]
O site está na branch `site`. O `main` ainda tem o app antigo. Recomendo juntar:
```bash
git checkout main
git merge site
```
(Peça ao Claude se preferir. O app antigo continua guardado na tag `app-nativo-v1`.)

### 2.2 Subir para o GitHub [você]
1. Em https://github.com/new crie um repositório (ex.: `barbearia-agendamento`).
   - **Público** se quiser mostrar o código no portfólio. Pode: não há segredo no código.
   - **Privado** se quiser vender o código sem mostrar.
2. No terminal:
```bash
git remote add origin https://github.com/SEU-USUARIO/barbearia-agendamento.git
git push -u origin main --tags
```
3. Na aba **Actions** do repositório aparece a verificação automática (`.github/workflows/verificar.yml`).
   Verde = tudo certo. Vermelho = peça ao Claude para olhar o erro.

---

## Parte 3 — Vercel (colocar o site no ar)

### 3.1 Criar o projeto [você]
1. Entre em https://vercel.com com a conta do GitHub (plano **Hobby**, grátis).
2. **Add New → Project** → escolha o repositório.
3. A Vercel reconhece o Vite sozinha (as configurações estão no `vercel.json`).
4. Em **Environment Variables**, adicione:
   | Nome | Valor |
   |---|---|
   | `BRAND` | `demo` |
   | `VITE_SUPABASE_URL` | Project URL do passo 1.2 |
   | `VITE_SUPABASE_ANON_KEY` | Publishable/anon key do passo 1.2 |
5. **Deploy**. Em ~1 minuto você recebe um endereço `https://algo.vercel.app`.

### 3.2 Seu domínio [você]
1. No projeto da Vercel: **Settings → Domains → Add** → `barbearia.seudominio.com.br`.
2. A Vercel mostra um registro DNS (normalmente um **CNAME**). Crie esse registro no lugar
   onde você comprou o domínio (Registro.br, Hostinger, GoDaddy...).
3. O HTTPS (cadeado) é automático. Pode levar de minutos a algumas horas.
4. Volte ao Supabase (passo 1.5) e coloque esse endereço como **Site URL**.

### 3.3 Atenção à regra da Vercel grátis
O plano Hobby é **só para uso não comercial**. Para o portfólio, tudo certo.
Quando vender para uma barbearia, use **Vercel Pro** (~US$ 20/mês por usuário) ou
**Cloudflare Pages** (grátis e permite uso comercial). O código funciona igual nos dois.

---

## Parte 4 — Testar no ar (lista de conferência) [você]
Abra o site no celular e no computador e confira:
- [ ] A página inicial mostra a seção **Serviços e preços** com os 5 serviços.
- [ ] **Testar como visitante** → entra na área do cliente.
- [ ] Escolher Corte + Barba → Continuar → escolher dia → aparecem horários.
- [ ] Confirmar um horário → aparece "Agendamento confirmado!" na lista.
- [ ] Cancelar esse agendamento → fica como "Cancelado".
- [ ] **Perfil** mostra o aviso de conta de visitante → **Sair** volta para o login.
- [ ] Abrir `seudominio/app/perfil` direto numa aba nova → manda para o login (sem erro 404).
- [ ] (Depois do passo 1.6) **Criar conta** → chega o e-mail → o link volta para o site.

Se algo falhar, mande ao Claude o print da tela e o que aparece em **F12 → Console**.

---

## Parte 5 — Próximas fases (o que falta para vender)

| Fase | O que é | Claude faz | Você faz |
|---|---|---|---|
| W4 | Esqueci a senha | Telas e fluxo | Nada além do SMTP (1.6) |
| W5 | LGPD: editar dados, baixar meus dados, excluir conta | Telas + Edge Function de exclusão | `npx supabase functions deploy` (ele te passa o comando) |
| W6 | Área do barbeiro (agenda do dia, concluído/falta, bloqueios) | Tudo | Testar com uma conta promovida a barbeiro |
| W7 | Área do admin (painel, serviços, preços, barbeiros, horários) | Tudo | Promover sua conta a admin (SQL abaixo) |
| W8 | Lembrete por e-mail antes do horário | Edge Function + agendamento | Guardar a chave do Resend como segredo no Supabase |
| W9 | Assinaturas (clube) com Asaas | Checkout + webhook | Conta no Asaas, sandbox, chave como segredo |
| W11 | Kit de revenda (`brand:new`, guia por cliente) | Scripts e docs | — |
| W12 | Opcional: instalar como app (PWA) e SEO | Tudo | — |

**Virar admin da demo** (depois de criar sua conta pelo site, com seu e-mail), no SQL Editor:
```sql
update public.user_roles set role = 'admin'
where user_id = (select id from auth.users where email = 'seu-email@exemplo.com');
```

## Parte 6 — Quando vender para uma barbearia (resumo)
Para cada cliente: um projeto Supabase novo (passos 1.1 a 1.6, **sem** o `vitrine.sql` e
**com o login anônimo desligado**), `npm run brand:new <slug>` com logo/cores/textos dele,
um projeto na Vercel Pro ou Cloudflare Pages com `BRAND=<slug>`, e o domínio dele.
Custo aproximado por cliente: Supabase Pro + ~US$ 10/mês por projeto extra e a hospedagem.
Confira os preços atuais nos sites antes de fechar o valor que você vai cobrar.
