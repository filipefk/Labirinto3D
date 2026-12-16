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
}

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
  readonly deslocou: boolean;
  readonly moveu: boolean;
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
  return !estado.parametros.limitarAcoes || !estado.deslocou;
}

export function podeMover(estado: EstadoPartida): boolean {
  return !estado.parametros.limitarAcoes || !estado.moveu;
}
