# 🎮 StudyQuest

Planner de estudos gamificado para estudantes. Cada sessão de estudo gera **XP**, o aluno **sobe de nível**, desbloqueia **conquistas** e **libera tempo de videogame**.

Feito com **Next.js (App Router) + TypeScript + Tailwind CSS**. Nesta versão os dados ficam no navegador (`localStorage`), com a camada de dados pronta para trocar pelo **Supabase**.

---

## ✨ Funcionalidades

| Área | O que faz |
| --- | --- |
| **Login / Cadastro** | Autenticação simulada (localStorage), com a mesma forma do Supabase Auth. Conta demo pronta. |
| **Dashboard** | Nível, barra de XP, sequência de dias, meta diária, horas da semana por matéria (gráfico), últimos 7 dias, próximas tarefas e **tempo de game liberado**. |
| **Matérias** | Criar, editar, excluir e buscar. Nome, cor e meta semanal de horas. |
| **Sessões** | Registrar, editar, excluir, filtrar por matéria e período. **Cronômetro "Iniciar estudo"** que continua contando ao trocar de tela/recarregar e registra a sessão ao parar. |
| **Tarefas e provas** | Criar, editar, excluir, concluir/reabrir, filtrar (pendente, atrasada, concluída), filtrar por matéria e ordenar por prazo. |
| **Conquistas** | 8 medalhas bloqueadas/desbloqueadas com barra de progresso. |
| **Perfil** | Nome, série, meta diária, carregar dados de exemplo, apagar dados, sair. |

### Regras de gamificação

- **10 minutos de estudo = 10 XP** (blocos completos de 10 min)
- **Tarefa concluída = 25 XP · Trabalho = 40 XP · Prova = 50 XP**
- **A cada 500 XP você sobe 1 nível**
- **1 hora de estudo = 30 minutos de game**
- O XP é recalculado a cada alteração (editar/excluir uma sessão ou reabrir uma tarefa ajusta o XP).

### Conquistas

Primeira sessão · 7 dias seguidos · 10 horas de Matemática · Nível 5 · Missão cumprida · Maratonista (sessão de 2h) · Caçador de tarefas (10 concluídas) · Lenda dos estudos (nível 10).

### Design

Tema escuro com detalhes neon, responsivo (barra lateral no computador, menu inferior no celular), toasts de sucesso/erro, estados vazios ilustrados, skeletons de carregamento, confirmação antes de excluir, animação de **+XP** e tela de **LEVEL UP**.

---

## 🚀 Como rodar no seu computador

### Pré-requisitos

- **Node.js 20 ou superior** (recomendado: versão LTS mais recente) — baixe em https://nodejs.org
- Confira no terminal:

```bash
node -v
npm -v
```

### Passo a passo

1. **Entre na pasta do projeto** (onde está o `package.json`):

   ```bash
   cd studyquest
   ```

2. **Instale as dependências** (só na primeira vez):

   ```bash
   npm install
   ```

3. **(Opcional) Crie o arquivo de ambiente** — só será necessário quando conectar o Supabase:

   ```bash
   cp .env.example .env.local
   ```

   No Windows (PowerShell): `Copy-Item .env.example .env.local`

4. **Rode em modo desenvolvimento**:

   ```bash
   npm run dev
   ```

5. **Abra no navegador**: http://localhost:3000

6. **Entre com a conta demo** (botão "Entrar com a conta demo"):
   - E-mail: `demo@studyquest.app`
   - Senha: `demo123`

   Ou crie sua própria conta em **/cadastro** (com ou sem dados de exemplo).

### Outros comandos

| Comando | Para quê |
| --- | --- |
| `npm run build` | Gera a versão de produção (o mesmo que a Vercel executa) |
| `npm run start` | Roda a versão de produção localmente (depois do build) |
| `npm run typecheck` | Verifica os tipos TypeScript |

> 💡 Os dados ficam no `localStorage` do navegador. Para zerar tudo, use **Perfil → Apagar meus dados de estudo**, ou limpe os dados do site no navegador.

---

## 📁 Estrutura

```
src/
├── app/
│   ├── (auth)/login, (auth)/cadastro     # telas públicas
│   ├── (app)/dashboard, materias, sessoes, tarefas, conquistas, perfil
│   ├── layout.tsx, globals.css            # tema neon (Tailwind v4)
│   └── not-found.tsx
├── components/
│   ├── layout/      # AppShell (barra lateral + menu inferior), Logo
│   ├── providers/   # Auth, Toast, Game (XP/level up), Timer (cronômetro)
│   ├── study/       # formulários, gráficos, cronômetro, linha de tarefa
│   └── ui/          # Button, Modal, ConfirmDialog, EmptyState, Skeleton…
└── lib/
    ├── data/        # ⭐ camada de dados (trocar por Supabase aqui)
    ├── gamification.ts   # regras de XP, nível, sequência e conquistas
    ├── types.ts          # tipos = tabelas do banco
    └── supabase/config.ts
supabase/schema.sql       # tabelas + Row Level Security prontos
```

---

## 🗄️ Migrando para o Supabase

Toda a aplicação acessa dados **apenas** por `src/lib/data` (`getSubjects`, `createSession`, `toggleTaskStatus`, `getDashboardData`…). As telas não sabem de onde vêm os dados.

1. Crie um projeto em https://supabase.com e rode o arquivo **`supabase/schema.sql`** no SQL Editor (cria as tabelas `profiles`, `subjects`, `study_sessions`, `tasks`, `achievements` com **RLS** — cada usuário só vê os próprios dados).
2. Instale o cliente:

   ```bash
   npm install @supabase/supabase-js @supabase/ssr
   ```

3. Preencha `.env.local` com `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Project Settings → API).
4. Crie `src/lib/supabase/client.ts` com `createBrowserClient(...)`.
5. Reescreva os módulos de `src/lib/data/` mantendo as mesmas assinaturas:
   - `auth.ts` → `supabase.auth.signInWithPassword`, `signUp`, `signOut`, `getUser`
   - `subjects.ts`, `sessions.ts`, `tasks.ts`… → `supabase.from("tabela").select/insert/update/delete`
   - `progress.ts` (recalcular XP/nível e conquistas) → pode virar uma função no banco ou continuar no cliente.

Os tipos em `src/lib/types.ts` já seguem exatamente as colunas das tabelas.

---

## ▲ Publicando na Vercel

1. Suba o projeto para um repositório no GitHub.
2. Em https://vercel.com → **Add New → Project** → importe o repositório.
3. A Vercel detecta Next.js automaticamente (build: `npm run build`). Não precisa configurar nada.
4. Quando usar Supabase, adicione as variáveis `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` em **Settings → Environment Variables**.
