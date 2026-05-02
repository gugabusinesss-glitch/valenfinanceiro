# Valen Financeiro

Sistema de gestão financeira para a agência Valen e frentes pessoais. Desenvolvido com React 18, TypeScript, Tailwind CSS e Supabase.

## Stack

- **Frontend**: React 18 + TypeScript + Vite
- **Estilo**: Tailwind CSS + shadcn/ui (componentes customizados)
- **Banco de dados**: Supabase (PostgreSQL + Auth)
- **Estado**: TanStack Query
- **Formulários**: React Hook Form + Zod v4
- **Gráficos**: Recharts
- **Notificações**: Sonner

---

## Como rodar localmente

### 1. Instalar dependências

```bash
npm install
```

### 2. Configurar variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto (baseado no `.env.example`):

```env
VITE_SUPABASE_URL=https://xxxxxxxxxxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 3. Iniciar o servidor de desenvolvimento

```bash
npm run dev
```

Acesse: http://localhost:5173

---

## Configurar o Supabase

### 1. Criar um projeto no Supabase

1. Acesse https://supabase.com e faça login
2. Crie um novo projeto
3. Aguarde a inicialização do banco de dados

### 2. Rodar a migration

1. No painel do Supabase, vá em **SQL Editor**
2. Cole o conteúdo do arquivo `supabase/migrations/0001_init.sql`
3. Clique em **Run**

Isso cria todas as 7 tabelas, as políticas de segurança (RLS) e os triggers automáticos.

### 3. Criar usuários

1. No painel do Supabase, vá em **Authentication > Users**
2. Clique em **Add user**
3. Crie os usuários com email e senha (você e sua mãe)

### 4. Pegar as credenciais

1. No painel do Supabase, vá em **Settings > API**
2. Copie a **Project URL** e a **anon public key**
3. Cole no arquivo `.env`

---

## Deploy na Vercel

### 1. Conectar o repositório

1. Acesse https://vercel.com
2. Clique em **New Project**
3. Importe o repositório `valen-financeiro` do GitHub
4. Clique em **Deploy**

### 2. Configurar variáveis de ambiente na Vercel

1. No projeto, vá em **Settings > Environment Variables**
2. Adicione:
   - `VITE_SUPABASE_URL` = sua URL do Supabase
   - `VITE_SUPABASE_ANON_KEY` = sua chave anon do Supabase

### 3. Novo deploy

Após configurar as variáveis, faça um novo deploy (ou vá em **Deployments > Redeploy**).

---

## Modelo financeiro

O sistema segue este modelo de cálculo (definido pela dona):

```
Lucro Bruto = Receitas − Despesas diretas
Lucro Líquido = Lucro Bruto − Manutenção (custos fixos acumulados)
Reserva sugerida = Lucro Líquido × 20%
Disponível para retirar = Lucro Líquido × 80%
Caixa Atual = Aportes + Receitas − Despesas − Manutenção − Saques
```

**Regra de reembolso**: Despesas marcadas como "reembolsável mas ainda não reembolsada" continuam contando como gasto. Ao marcar como reembolsada, saem do total automaticamente.

**Dívidas**: O `valor_pago` é atualizado automaticamente via trigger no banco quando um pagamento é registrado. A dívida é marcada como quitada automaticamente quando `valor_pago >= valor_total`.

---

## Estrutura do projeto

```
src/
  components/
    ui/          → componentes base (Button, Card, Dialog, etc.)
    layout/      → Sidebar, AppLayout, ProtectedRoute
    finance/     → CurrencyInput, InfoTooltip, DeleteConfirmDialog
  pages/         → Dashboard, Aportes, Despesas, Recorrentes, Receitas, Dívidas, Saques, Relatório, Ajuda, Login
  hooks/         → useFinanceCalc, useAportes, useDespesas, useRecorrentes, useReceitas, useDividas, useSaques
  lib/           → supabase.ts, utils.ts, formatters.ts
  types/         → database.ts (tipagens de todas as tabelas)
  contexts/      → AuthContext.tsx
supabase/
  migrations/    → 0001_init.sql
```
