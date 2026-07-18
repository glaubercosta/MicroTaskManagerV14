# MicroTaskManager — Redesign de UI/UX (shell + workspace)

**Data:** 2026-07-18
**Status:** Aprovado no brainstorming; aguardando revisão do spec antes do plano de implementação.

## Contexto e objetivo

O app é funcional (Next.js 16 + Supabase, listas, tarefas com prioridade e data,
RLS por usuário), mas a UI é o esqueleto do template Next.js: estilos inline em
`page.tsx`, sobras não usadas em `page.module.css` e apenas variáveis básicas em
`globals.css`. Este spec define a **primeira identidade visual real** do produto.

**Objetivo:** um daily driver desktop rápido e silencioso, com estética Notion-like
escura por padrão — tipografia como protagonista, superfícies sutis, cor mínima.

### Escopo

Dentro: o **workspace** (seletor de listas, cabeçalho, quick-add, lista de tarefas,
concluídas) e a **casca reutilizável** (barra de topo, tema/tokens, estados vazios).
A tela de **login** recebe tratamento simples mas coerente com a casca.

### Fora de escopo (YAGNI)

- Painel de detalhe de tarefa / notas / subtarefas.
- Drag-and-drop, atalhos de teclado avançados, paleta de comandos.
- Responsividade mobile refinada — o layout é fluido e usável em telas estreitas,
  mas o alvo de design é desktop.

## Direção visual

- **Layout:** coluna única centralizada (largura máx. do conteúdo ~600 px), com uma
  barra de topo full-width acima. Sem sidebar.
- **Listas:** seletor em pílulas no topo do conteúdo, incluindo a aba **"Todas"**
  (já existente) e **"+ Nova lista"**.
- **Tarefas:** blocos com borda neutra e igual; prioridade como **pontinho
  monocromático** discreto; data de vencimento como texto pequeno; concluídas
  esmaecidas e **agrupadas** numa seção "Concluídas" ao final.
- **Cor:** monocromático. Um único accent violeta usado com parcimônia (marca e
  estados de foco/interativos). Sinais semânticos (vencimento) usam âmbar/vermelho
  dessaturados.

## Design tokens (CSS custom properties em `globals.css`)

Escuro é o **padrão** (base `:root`); o tema claro espelha os mesmos nomes de token
via `:root[data-theme="light"]`. O toggle alterna o atributo `data-theme` no `<html>`.

```css
:root {
  /* superfícies */
  --bg-page:      #141414;  /* fundo da página */
  --bg-surface:   #191919;  /* painéis/casca */
  --bg-block:     #1d1d1d;  /* bloco de tarefa */
  --bg-block-hov: #222222;  /* bloco em hover */
  --border:       #2a2a2a;  /* bordas de bloco/casca */
  --divider:      #232323;  /* divisórias sutis */

  /* texto */
  --text-1: #f2f2f2;  /* títulos */
  --text-2: #e8e8e8;  /* corpo */
  --text-3: #8a8a8a;  /* secundário */
  --text-4: #6f6f6f;  /* terciário/placeholder */

  /* accent + semânticos */
  --accent:      #8b7cf6;  /* violeta, uso parcimonioso */
  --accent-weak: #3a3550;  /* fundo/realce sutil do accent */
  --due-today:   #e0a24a;  /* âmbar */
  --due-overdue: #c96565;  /* vermelho dessaturado */

  /* prioridade (pontinho) */
  --prio-high: #c96565;
  --prio-med:  #9a9a9a;
  --prio-low:  #3d3d3d;

  /* controles */
  --cb-border: #4a4a4a;   /* borda do checkbox */
  --cb-done:   #5b5b5b;   /* checkbox concluído */

  /* forma */
  --radius-sm: 5px;   /* checkbox */
  --radius:    9px;   /* blocos */
  --radius-lg: 12px;  /* painéis */
  --radius-pill: 999px;
}

/* tema claro — mesmos nomes de token, valores espelhados */
:root[data-theme="light"] {
  --bg-page:      #ffffff;
  --bg-surface:   #f7f7f5;
  --bg-block:     #ffffff;
  --bg-block-hov: #f2f2f0;
  --border:       #e6e6e2;
  --divider:      #eeeeec;

  --text-1: #1f1f1f;
  --text-2: #37352f;
  --text-3: #6b6b6b;
  --text-4: #9a9a97;

  --accent:      #6d55e0;  /* mais escuro que no dark p/ contraste sobre branco */
  --accent-weak: #ece8fb;
  --due-today:   #b8791f;
  --due-overdue: #c0392b;

  --prio-high: #c0392b;
  --prio-med:  #8a8a8a;
  --prio-low:  #cfcfcf;

  --cb-border: #c8c8c4;
  --cb-done:   #37352f;
}
```

- **Tipografia:** Geist Sans (já carregada via `next/font`, variável `--font-geist-sans`);
  Geist Mono reservada para eventuais números/datas. Escala: título de lista 24px/600
  (`letter-spacing:-.02em`), corpo 14px, secundário 12–13px, label de seção 11px
  uppercase (`letter-spacing:.08em`).
- **Espaçamento:** grid base de 4px. Gap entre blocos 9px; padding de bloco 12×14px;
  padding do conteúdo 30px topo / 24px laterais.
- **Tema:** escuro é o padrão (tokens no `:root` base); o claro é ativado por
  `:root[data-theme="light"]`. Um `ThemeToggle` no menu da conta alterna `data-theme`
  no `<html>` e **persiste a escolha em cookie** (para o server render aplicar o tema
  correto sem flash; com fallback em localStorage). Remover o `@media
  (prefers-color-scheme)` do template — a escolha é explícita, não automática — e
  aplicar `color-scheme` conforme o tema ativo. `<html lang>` muda de `"en"` para
  `"pt-BR"` (o conteúdo é pt-BR).

## Estrutura e componentes

### AppShell / TopBar (novo)

Barra full-width no topo (`--bg-surface`, borda inferior `--divider`):
marca à esquerda (rótulo "MicroTaskManager" + quadradinho `--accent` de 16px), espaço
flexível, e à direita um **avatar da conta**, cujo menu contém o **toggle de tema
(claro/escuro)** e sair (reusa a action de logout existente). Abaixo dela, o conteúdo
centralizado.

### Seletor de listas — refatora `TabBar`

Vira pílulas em vez de links sublinhados. Mantém a semântica atual (links com
`?list=<id>`, aba "Todas" apontando para `/`). Pílula ativa: `--bg-surface`, texto
`--text-1`, borda `--border`; inativas: texto `--text-3`, sem fundo. Item final
"+ Nova lista" (`--text-4`) que aciona o fluxo de criação de lista (`NewListForm`),
idealmente inline/popover em vez de um formulário sempre visível.

### Cabeçalho da lista — ListHeader (novo)

Nome da lista ativa (24px/600) + contagem de tarefas **abertas** ("3 abertas") +
espaço flexível + toggle "Ocultar concluídas" (switch, à direita). O toggle preserva
o comportamento atual via `?hide=1`.

### Quick-add — refatora `TaskForm`

Campo inline no topo da lista, com aparência tracejada em repouso ("Adicionar
tarefa…", `--text-4`). Ao focar, expande para revelar seletor de prioridade e data
(as capacidades já existem na action de criação). Enter cria a tarefa e mantém o foco
para adição rápida em sequência.

### Lista de tarefas — refatora `TaskItem`

Cada tarefa é um bloco (`--bg-block`, borda `--border`, `--radius`), em `flex`:
1. **Checkbox** (16px, `--radius-sm`, borda `--cb-border`); concluído preenche `--cb-done`.
2. **Pontinho de prioridade** (7px): high `--prio-high`, medium `--prio-med`, low `--prio-low`.
   O texto de prioridade some da UI, mas o `aria-label` do pontinho mantém "Prioridade alta/média/baixa".
3. **Título** (14px, flex:1).
4. **Data de vencimento** (texto 12px, à direita): "Hoje" em `--due-today`,
   "Atrasada" em `--due-overdue`, futuras em `--text-3` (data curta), sem data → nada.
5. **Ações** (`TaskActions`) reveladas em hover do bloco.
Concluída/cancelada: título com `line-through` e `--text-4`, bloco esmaecido.

### Agrupamento e ordenação

`sortTasks` continua ordenando as abertas. As concluídas/canceladas são separadas
sob um label de seção "Concluídas". Com "Ocultar concluídas" ativo, a seção some.

### Estados vazios — EmptyState (novo)

- Lista sem tarefas: mensagem curta e centralizada ("Nada por aqui. Adicione a
  primeira tarefa.") com o quick-add em destaque acima.
- Usuário sem listas: convida a criar a primeira lista.

### Login — coerência

Mesma superfície escura e tokens: card centralizado (`--bg-surface`, `--radius-lg`),
marca no topo, campos com estilo consistente, botão primário usando `--accent`.
Sem redesenhar o fluxo — apenas aplicar a linguagem visual.

## Acessibilidade e teclado

- Contraste: pares texto/fundo verificados para AA em tamanho de corpo (os tons de
  texto sobre `--bg-block`/`--bg-page` atendem; revisar `--text-4` apenas para
  placeholder/decorativo, nunca para informação essencial).
- Prioridade **não** depende só de cor: `aria-label` textual no pontinho.
- Foco visível em todos os interativos usando `--accent` (outline 2px, offset 2px).
- Checkbox e toggle operáveis por teclado; quick-add cria com Enter.
- `prefers-reduced-motion`: desativar transições não essenciais.

## Inventário de componentes

**Novos:** `AppShell`/`TopBar`, `ListHeader`, `EmptyState`, `Switch` (toggle),
`PriorityDot`, `DueBadge`, `ThemeToggle`.
**Refatorados:** `TabBar` (pílulas + "Todas"), `TaskForm` (quick-add inline),
`TaskItem` (bloco + pontinho + due), `TaskActions` (revelar em hover),
`NewListForm` (inline/popover a partir de "+ Nova lista").
**Base:** `globals.css` (tokens claro+escuro, escuro por padrão, `lang="pt-BR"`),
remover sobras de `page.module.css`.

## Critérios de sucesso

- A tela principal usa exclusivamente os tokens definidos (zero estilo inline solto
  de layout em `page.tsx`).
- Prioridade e vencimento legíveis num relance, sem poluição de cor.
- Concluídas agrupadas e o toggle de ocultar funcionando.
- Login visualmente coerente com o workspace.
- Nada quebra os testes de integração/RLS existentes (mudança é de apresentação).
