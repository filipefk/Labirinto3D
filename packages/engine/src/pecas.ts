// Peças do labirinto e suas aberturas. Cada peça é um quadrado com caminhos saindo por
// alguns lados; as aberturas são guardadas como máscara de bits (Norte, Leste, Sul, Oeste).

export const NORTE = 1;
export const LESTE = 2;
export const SUL = 4;
export const OESTE = 8;

export type Forma = "L" | "I" | "T";
export type Rotacao = 0 | 1 | 2 | 3;

/** Aberturas de cada forma sem rotação. */
export const ABERTURAS_DA_FORMA: Readonly<Record<Forma, number>> = {
  L: NORTE | LESTE,
  I: NORTE | SUL,
  T: LESTE | SUL | OESTE,
};

export interface Peca {
  /** Identificador estável: o front usa para acompanhar a mesma peça entre os estados. */
  readonly id: number;
  readonly forma: Forma;
  /** Quartos de volta no sentido horário. */
  readonly rotacao: Rotacao;
  /** Peça presa ao tabuleiro: nunca é deslocada. */
  readonly fixa: boolean;
}

export const TAMANHO = 7;
/** Linhas e colunas móveis, onde a peça extra pode ser inserida. */
export const ENTRADAS: readonly number[] = [1, 3, 5];

export interface Direcao {
  readonly bit: number;
  readonly dLinha: number;
  readonly dColuna: number;
  readonly oposto: number;
}

export const DIRECOES: readonly Direcao[] = [
  { bit: NORTE, dLinha: -1, dColuna: 0, oposto: SUL },
  { bit: LESTE, dLinha: 0, dColuna: 1, oposto: OESTE },
  { bit: SUL, dLinha: 1, dColuna: 0, oposto: NORTE },
  { bit: OESTE, dLinha: 0, dColuna: -1, oposto: LESTE },
];

export function normalizarRotacao(k: number): Rotacao {
  return (((k % 4) + 4) % 4) as Rotacao;
}

/** Gira a máscara k quartos de volta no sentido horário (N→L→S→O). */
export function girarMascara(mascara: number, k: number): number {
  let m = mascara;
  for (let i = 0; i < normalizarRotacao(k); i++) m = ((m << 1) | (m >> 3)) & 15;
  return m;
}

export function aberturas(peca: Peca): number {
  return girarMascara(ABERTURAS_DA_FORMA[peca.forma], peca.rotacao);
}

/** Peças fixas: [linha, coluna, forma, rotação]. */
export const PECAS_FIXAS: readonly (readonly [number, number, Forma, Rotacao])[] = [
  [0, 0, "L", 1],
  [0, 6, "L", 2],
  [6, 0, "L", 0],
  [6, 6, "L", 3],
  [0, 2, "T", 0],
  [0, 4, "T", 0],
  [6, 2, "T", 2],
  [6, 4, "T", 2],
  [2, 0, "T", 3],
  [4, 0, "T", 3],
  [2, 6, "T", 1],
  [4, 6, "T", 1],
  [2, 2, "T", 0],
  [2, 4, "T", 1],
  [4, 2, "T", 3],
  [4, 4, "T", 2],
];

/** Quantidade de peças móveis de cada forma (33 no tabuleiro + 1 extra). */
export const PECAS_MOVEIS: Readonly<Record<Forma, number>> = { L: 15, I: 13, T: 6 };
