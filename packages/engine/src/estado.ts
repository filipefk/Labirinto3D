import type { CartaEvento, CorPortal, FaceDado } from "./itens.js";
import type { Peca } from "./pecas.js";

export type JogadorId = string;
export type Lado = "cima" | "baixo" | "esquerda" | "direita";

export interface Posicao {
  readonly linha: number;
  readonly coluna: number;
}

export interface Jogador {
  readonly id: JogadorId;
  readonly posicao: Posicao;
  /** Itens que este jogador coletou, na ordem. */
  readonly itens: readonly number[];
}

/** Promessa de item: mostra onde o portal do item vai se abrir. */
export interface Eco {
  readonly item: number;
  readonly posicao: Posicao;
}

export interface Portal {
  readonly cor: CorPortal;
  readonly item: number;
  readonly posicao: Posicao;
  /** Um goblin saqueador está no portal: na próxima ativação da cor, leva o item. */
  readonly goblin: boolean;
}

/** `rolar`: o dado do labirinto ainda não foi lançado; `acoes`: deslocar e mover; `fim`: acabou. */
export type Fase = "rolar" | "acoes" | "fim";

export interface Parametros {
  /** Cada turno permite um deslocamento e um movimento; sem isso, ambos são livres. */
  readonly limitarAcoes: boolean;
}

export const PARAMETROS_PADRAO: Parametros = { limitarAcoes: true };

export interface EstadoPartida {
  /** tabuleiro[linha][coluna], 7 × 7. */
  readonly tabuleiro: readonly (readonly Peca[])[];
  readonly pecaExtra: Peca;
  readonly jogadores: readonly Jogador[];
  /** Índice em `jogadores` de quem joga agora. */
  readonly vez: number;
  readonly turno: number;
  readonly fase: Fase;
  readonly deslocou: boolean;
  readonly moveu: boolean;
  /** Ações a mais concedidas por eventos neste turno. */
  readonly deslocamentosExtras: number;
  readonly movimentosExtras: number;
  /** Última face lançada no turno; `null` antes de rolar. */
  readonly dado: FaceDado | null;
  readonly ecos: readonly Eco[];
  /** Portais abertos no labirinto (some quando o baralho de itens acaba). */
  readonly portais: readonly Portal[];
  /** Baralho de itens, topo no índice 0. */
  readonly baralhoDeItens: readonly number[];
  /** Baralho de eventos, topo no índice 0. */
  readonly baralhoDeEventos: readonly CartaEvento[];
  readonly itensDosGoblins: readonly number[];
  /** Estado do sorteador: as regras são puras e o próximo sorteio sai daqui. */
  readonly semente: number;
  readonly parametros: Parametros;
}

export function mesmaPosicao(a: Posicao, b: Posicao): boolean {
  return a.linha === b.linha && a.coluna === b.coluna;
}

export function jogadorDaVez(estado: EstadoPartida): Jogador {
  return estado.jogadores[estado.vez]!;
}

export function pecaEm(estado: EstadoPartida, p: Posicao): Peca {
  return estado.tabuleiro[p.linha]![p.coluna]!;
}

export function podeDeslocar(estado: EstadoPartida): boolean {
  if (estado.fase !== "acoes") return false;
  return !estado.parametros.limitarAcoes || !estado.deslocou || estado.deslocamentosExtras > 0;
}

export function podeMover(estado: EstadoPartida): boolean {
  if (estado.fase !== "acoes") return false;
  return !estado.parametros.limitarAcoes || !estado.moveu || estado.movimentosExtras > 0;
}

export function itensDoGrupo(estado: EstadoPartida): number {
  return estado.jogadores.reduce((n, j) => n + j.itens.length, 0);
}
