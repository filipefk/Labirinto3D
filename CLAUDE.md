# CLAUDE.md — Labirinto 3D

Jogo de labirinto deslizante 3D no navegador, a caminho de virar jogo online. Visão geral, scripts e arquitetura no [README.md](README.md).

## Estrutura

- `packages/engine` — regras puras. Entrada única: `aplicarAcao(estado, jogadorId, acao)` → `Resultado` (`{ ok, estado, eventos }` ou `{ ok: false, erro }`). Nunca muta o estado recebido.
  - `pecas.ts` — formas (L, I, T), máscara de aberturas (`NORTE=1, LESTE=2, SUL=4, OESTE=8`), rotação horária, peças fixas.
  - `aplicar.ts` — ações `rolarDado`, `girarPecaExtra`, `deslocar`, `mover`, `encerrarTurno`. Confere cada campo: a ação vai chegar da rede. Turno: fase `rolar` → `acoes` → (próximo jogador); `fim` quando o último item sai.
  - `itens.ts` — dados da expedição: 16 itens (um eco cada), 4 portais coloridos, faces do dado e cartas de evento.
  - `expedicao.ts` — dado, eventos, goblins saqueadores, portais e coleta. Funções trabalham num `Rascunho` (`estado` + `eventos` + `rng`); a semente do sorteio fica no estado.
  - `alcance.ts` — busca em largura (`casasAlcancaveis`, `caminhoAte`).
  - `criar.ts` — `criarPartida({ jogadores, parametros }, rng)`; jogadores começam nos cantos.
  - `robo.ts` — `escolherAcaoDoRobo(estado)`: uma ação por chamada para o jogador da vez; simula os deslocamentos com `aplicarAcao` e anda rumo ao portal (cooperativo).
- `packages/web` — React + Three.js.
  - `jogo/cena.ts` — `CenaTabuleiro`: só desenha e anima; recebe `Lance`s e avisa cliques por callbacks. Não importa o store.
  - `jogo/partida.ts` — store Zustand: participantes (nome, personagem, robô), tela (`inicio`/`jogo`); `despachar` aplica a ação do humano no engine e enfileira o lance; na vez de um robô, ele joga sozinho depois de cada animação.
  - `componentes/TelaInicial.tsx` — monta a expedição: humanos (todos neste computador) e robôs, personagem de cada um, regras. Retratos em `jogo/retratos.ts`; nomes dos robôs sorteados de `jogo/nomes-robos.txt` (cópia da lista do War II) por `jogo/nomesDosRobos.ts`.
  - `componentes/Tabuleiro3D.tsx` — liga store e cena (redesenha em partida nova, anima a fila).
- `prototipo/` — protótipo original de um arquivo; referência visual, fora do lint e do Prettier.

## Convenções

- Código, nomes e textos em português (como no War II: `D:\Fontes\WARII`, mesma stack e configurações).
- Regra nova ou parâmetro de partida: no engine, com teste em `packages/engine/test`. O front só reage a eventos.
- Novo tipo de evento: tratar em `CenaTabuleiro.animarEvento`.
- Mecânicas inspiradas num manual comercial, mas com nomes, itens e eventos próprios: não usar nomes, personagens ou história do jogo original.
- Coordenadas sempre `{ linha, coluna }`, `tabuleiro[linha][coluna]`, 7 × 7; fileiras móveis 1, 3 e 5.
