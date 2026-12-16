# Labirinto 3D

Jogo de tabuleiro de labirinto deslizante em 3D, no navegador. A cada turno o jogador insere a peça extra por uma das bordas, empurrando uma fileira inteira, e depois anda com o peão pelos caminhos abertos.

> **Status:** jogo local (até 4 jogadores no mesmo computador) com o tabuleiro 3D, o deslocamento animado e o movimento do peão. O motor de regras tem testes. Ainda não há servidor nem objetivos de vitória.

## Conteúdo do repositório

| Caminho | O que é |
|---|---|
| [`prototipo/tabuleiro3d.html`](prototipo/tabuleiro3d.html) | Protótipo original, num arquivo só (Three.js em `prototipo/vendor`). Abra por um servidor local: configuração `prototipo` do `.claude/launch.json` ou `python -m http.server` dentro da pasta |
| [`packages/`](packages) | Código do jogo (monorepo, ver abaixo) |

## Arquitetura

Monorepo **TypeScript** com **pnpm workspaces**, na mesma stack do War II Online:

| Pacote | Papel | Principais libs |
|---|---|---|
| `packages/engine` (`@labirinto/engine`) | Motor de regras com funções puras `aplicarAcao(estado, jogador, ação) → novo estado + eventos`. Sem rede, banco nem UI | — |
| `packages/web` (`@labirinto/web`) | Front SPA: cena 3D, painel e a partida local | Vite, React, Tailwind 4, Three.js, Zustand |

Princípios, já pensando no jogo online:

- **Regras só no engine.** O front nunca decide se uma jogada vale: chama o engine e anima os **eventos** que ele devolve.
- **Estado imutável e serializável.** Peças têm `id` estável, para a cena acompanhar a mesma peça entre estados; o estado pode ir por JSON sem adaptação.
- **Aleatoriedade injetada** (`Rng`). O sorteio do labirinto usa uma semente; no servidor, quem sorteia será ele.
- **Fila de lances na cena.** `despachar(ação)` gera um lance `{ anterior, eventos, estado }` e a cena anima em ordem. Online, os lances virão pelo socket e a cena não muda.

Próximos pacotes, quando o jogo for online: `packages/shared` (contrato do Socket.IO com Zod) e `packages/server` (Fastify + Socket.IO + Drizzle/PostgreSQL, autoritativo), como no War II.

## Requisitos

- Node.js **24+**
- pnpm **11** (`corepack enable` ativa a versão definida no `package.json`)

## Como rodar

```powershell
pnpm install
```

```powershell
pnpm dev
```

O front abre em `http://localhost:5173`.

## Scripts

| Comando (na raiz) | O que faz |
|---|---|
| `pnpm dev` | Front em modo watch |
| `pnpm test` | Testes do engine (`node:test`) |
| `pnpm lint` | Lint com Oxlint, incluindo regras com tipos (`pnpm lint:fix` corrige o que der) |
| `pnpm format` | Formata com Prettier (`pnpm format:check` só confere) |
| `pnpm typecheck` | Checagem de tipos em todos os pacotes |
| `pnpm build` | Build de produção |
