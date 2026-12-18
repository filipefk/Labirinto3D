# Labirinto 3D

Jogo de tabuleiro de labirinto deslizante em 3D, no navegador. A cada turno o jogador insere a peça extra por uma das bordas, empurrando uma fileira inteira, e depois anda com o peão pelos caminhos abertos.

> **Status:** jogo local e cooperativo (até 4 jogadores no mesmo computador) com o tabuleiro 3D, o deslocamento animado e o movimento do peão. O motor de regras tem testes. Ainda não há servidor.

![Partida do Labirinto 3D com o tabuleiro em perspectiva e o painel do turno à direita](docs/partida.png)

![Tabuleiro do Labirinto 3D visto de cima, com os portais coloridos e os peões](docs/tabuleiro.png)

## Como se joga

Expedição cooperativa: o grupo tenta coletar os 16 itens antes dos goblins.

1. **Dado do labirinto** (início do turno): numa cor, um goblin aparece no portal dessa cor; se já houver um goblin lá, ele leva o item. Se o portal da cor fechou, vale a próxima cor (amarelo → vermelho → roxo → azul). Na face de evento, sai uma carta (tremor, bando de goblins, ventania, passagem secreta ou calmaria).
2. **Ações**, em qualquer ordem: até 1 deslocamento e até 1 movimento. Parar num portal coleta o item e espanta o goblin. Ecos, portais e goblins andam junto com as peças deslocadas.
3. Coletado um item, o próximo sai do baralho e o portal pula para o eco dele; se abrir na casa de um peão, ele coleta na hora. Com o baralho vazio, o portal fecha. A partida acaba quando sai o último item.

## Conteúdo do repositório

| Caminho | O que é |
|---|---|
| [`prototipo/tabuleiro3d.html`](prototipo/tabuleiro3d.html) | Protótipo original, num arquivo só (Three.js em `prototipo/vendor`). Abra por um servidor local: configuração `prototipo` do `.claude/launch.json` ou `python -m http.server` dentro da pasta |
| [`packages/`](packages) | Código do jogo (monorepo, ver abaixo) |
| [`docs/`](docs) | Prints do jogo usados neste README |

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
