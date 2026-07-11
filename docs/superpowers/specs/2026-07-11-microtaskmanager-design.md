# MicroTaskManager — Design (v1)

**Data:** 2026-07-11
**Autor:** Glauber (brainstorming com Claude)
**Status:** Aprovado no brainstorming, pronto para plano de implementação

## 1. Visão geral

Gerenciador de tarefas **pessoal** (um único usuário), **web**, acessível de
qualquer máquina e protegido por um login próprio. Foco em produtividade
individual: criar, organizar e acompanhar tarefas com prioridade, prazo,
categoria e status.

## 2. Escopo

### Dentro da v1
- Criar, editar, concluir/cancelar e apagar tarefas
- Cada tarefa tem: título, prioridade (baixa/média/alta), prazo (opcional),
  status e categoria/lista
- Criar e escolher categorias/listas (ex: Trabalho, Casa)
- Navegação por abas no topo (uma lista única de tarefas por aba)
- Login único para proteger os dados na nuvem
- Filtro simples para ocultar tarefas concluídas/canceladas

### Fora da v1 (YAGNI)
- Múltiplos usuários, compartilhamento, atribuição de tarefas
- Subtarefas, anexos, comentários, notificações/lembretes
- Tarefas recorrentes, tags além de categoria
- App mobile nativo (apenas web responsiva)
- Histórico de mudanças de status, `completed_at`, workflow de transições
  permitidas entre status

## 3. Arquitetura

**Stack:** Next.js (App Router) + Supabase (Postgres + Auth).

```
[Navegador]
    │  UI React
    ▼
[Next.js — App Router]
    │  Server Components leem dados; Server Actions gravam
    ▼
[Supabase]
    ├─ Auth (login único)
    └─ Postgres (tabelas), protegido por RLS
```

- **Server Components** para leitura de dados direto do banco, com segurança.
- **Server Actions** para criar/editar/apagar sem API REST manual.
- **RLS (Row Level Security)** garante que cada linha só é acessível pelo dono
  (`user_id`), mesmo que a UI falhe.

### Ambiente de desenvolvimento (híbrido local → nuvem)

- **Desenvolvimento:** Supabase local via CLI + Docker (`supabase start`).
  Grátis, offline, isolado da nuvem.
- **Schema versionado:** toda mudança de banco vira uma **migração SQL**
  commitada no git (`supabase/migrations/`).
- **Publicação:** `supabase db push` aplica as migrações no projeto Supabase
  Cloud (plano Free). O app publicado aponta para a nuvem, permitindo acesso
  de qualquer máquina.
- **Pré-requisitos:** Docker Desktop e Supabase CLI instalados.

## 4. Modelo de dados

### Tabela `lists` (categorias)
| campo | tipo | nota |
|---|---|---|
| id | uuid | PK |
| user_id | uuid | FK → auth.users |
| name | text | ex: "Trabalho" |
| created_at | timestamptz | default now() |

### Tabela `tasks`
| campo | tipo | nota |
|---|---|---|
| id | uuid | PK |
| user_id | uuid | FK → auth.users |
| list_id | uuid | FK → lists |
| title | text | not null |
| priority | text | CHECK IN ('low','medium','high'), default 'medium' |
| due_date | date | nullable |
| status | text | CHECK IN ('new','working','done','canceled'), default 'new' |
| created_at | timestamptz | default now() |

**Convenção:** valores internos em inglês; rótulos exibidos em português
(ex: `high` → "Alta", `working` → "Trabalhando"). Enums implementados como
`text` + CHECK constraint (não enum nativo do Postgres) para facilitar
evolução do schema.

**Segurança:** RLS ligado em ambas as tabelas, filtrando por `user_id`.

## 5. UX / Fluxo principal

1. Acesso sem sessão → tela de login (conta única).
2. Logado → abas no topo: "Todas" + listas do usuário + botão "＋" (nova lista).
3. Por aba: campo "＋ Adicionar tarefa" no topo + lista de tarefas.
4. Cada tarefa exibe: título, badge de prioridade, prazo (destaque se vence
   hoje/atrasado) e badge de status clicável.
5. Ações por tarefa: editar título, mudar prioridade, mudar prazo, mudar
   status, apagar.
6. Filtro "ocultar concluídas/canceladas".

**Layout escolhido:** abas no topo + lista única (mobile-friendly).

## 6. Tratamento de erros

- Falha de rede/Supabase: mensagem clara e ação não descartada silenciosamente.
- Validação: título obrigatório; prazo opcional.
- Sessão expirada: redireciona ao login.
- RLS como rede de segurança no banco.

## 7. Estratégia de testes (TDD)

- **Unitários:** formatação de prazo (hoje/atrasado), validação, ordenação por
  prioridade/status.
- **Integração:** operações no Supabase (CRUD de tarefa e lista) contra banco
  de teste, confirmando que RLS bloqueia dados de outro usuário.
- **Componentes:** abas, badges de status/prioridade, filtro de concluídas.
- **Ferramentas:** Vitest + Testing Library.
