// Componentes da expedição: itens (um eco por item), portais coloridos, o dado do labirinto
// e as cartas de evento. Só dados; as regras que os usam ficam em `expedicao.ts`.

import type { Posicao } from "./estado.js";

export type CorPortal = "amarelo" | "vermelho" | "roxo" | "azul";

/** Ordem do quadro de portais: quando a cor sorteada não está mais no labirinto, vale a seguinte. */
export const CORES_DOS_PORTAIS: readonly CorPortal[] = ["amarelo", "vermelho", "roxo", "azul"];

export type Conjunto = "gemas" | "reliquias" | "criaturas" | "ingredientes";

export interface Item {
  readonly id: number;
  readonly nome: string;
  readonly conjunto: Conjunto;
  readonly icone: string;
}

export const ITENS: readonly Item[] = [
  { id: 0, nome: "Rubi", conjunto: "gemas", icone: "♦️" },
  { id: 1, nome: "Safira", conjunto: "gemas", icone: "💎" },
  { id: 2, nome: "Esmeralda", conjunto: "gemas", icone: "💚" },
  { id: 3, nome: "Âmbar", conjunto: "gemas", icone: "🟠" },
  { id: 4, nome: "Coroa", conjunto: "reliquias", icone: "👑" },
  { id: 5, nome: "Cálice", conjunto: "reliquias", icone: "🏆" },
  { id: 6, nome: "Chave antiga", conjunto: "reliquias", icone: "🗝️" },
  { id: 7, nome: "Ampulheta", conjunto: "reliquias", icone: "⏳" },
  { id: 8, nome: "Sapo", conjunto: "criaturas", icone: "🐸" },
  { id: 9, nome: "Besouro", conjunto: "criaturas", icone: "🪲" },
  { id: 10, nome: "Coruja", conjunto: "criaturas", icone: "🦉" },
  { id: 11, nome: "Lagarto", conjunto: "criaturas", icone: "🦎" },
  { id: 12, nome: "Cogumelo", conjunto: "ingredientes", icone: "🍄" },
  { id: 13, nome: "Pena", conjunto: "ingredientes", icone: "🪶" },
  { id: 14, nome: "Mel", conjunto: "ingredientes", icone: "🍯" },
  { id: 15, nome: "Raiz", conjunto: "ingredientes", icone: "🌿" },
];

/** Casas que recebem um eco na preparação: as ímpares do miolo e o meio de cada borda. */
export const CASAS_DOS_ECOS: readonly Posicao[] = [
  { linha: 0, coluna: 3 },
  { linha: 3, coluna: 0 },
  { linha: 3, coluna: 6 },
  { linha: 6, coluna: 3 },
  ...[1, 2, 3, 4, 5].flatMap((linha) =>
    [1, 2, 3, 4, 5]
      .filter((coluna) => (linha + coluna) % 2 === 1)
      .map((coluna) => ({ linha, coluna })),
  ),
];

export type FaceDado = CorPortal | "evento";

/** Seis faces: um goblin de cada cor e duas de evento. */
export const FACES_DO_DADO: readonly FaceDado[] = [
  "amarelo",
  "vermelho",
  "roxo",
  "azul",
  "evento",
  "evento",
];

export type CartaEvento = "tremor" | "bando" | "ventania" | "passagem" | "calmaria";

/** Para onde a carta vai depois de resolvida. */
export type DestinoDaCarta = "fundo" | "embaralhar" | "descartar";

export interface DefinicaoDeEvento {
  readonly nome: string;
  readonly texto: string;
  readonly destino: DestinoDaCarta;
}

export const EVENTOS: Readonly<Record<CartaEvento, DefinicaoDeEvento>> = {
  tremor: {
    nome: "Tremor",
    texto: "O labirinto se mexe sozinho: a peça extra entra por uma seta sorteada.",
    destino: "fundo",
  },
  bando: {
    nome: "Bando de goblins",
    texto: "Ativa os goblins de duas cores sorteadas.",
    destino: "embaralhar",
  },
  ventania: {
    nome: "Ventania",
    texto: "Quem joga pode deslocar o labirinto mais uma vez neste turno.",
    destino: "fundo",
  },
  passagem: {
    nome: "Passagem secreta",
    texto: "Quem joga pode mover o peão mais uma vez neste turno.",
    destino: "embaralhar",
  },
  calmaria: {
    nome: "Calmaria",
    texto: "Nada acontece. A carta sai do jogo nesta partida.",
    destino: "descartar",
  },
};

export const CARTAS_DE_EVENTO: readonly CartaEvento[] = [
  "tremor",
  "bando",
  "ventania",
  "passagem",
  "calmaria",
];
