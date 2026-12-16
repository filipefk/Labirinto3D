import {
  type EstadoPartida,
  type JogadorId,
  PARAMETROS_PADRAO,
  type Parametros,
} from "./estado.js";
import {
  type Forma,
  normalizarRotacao,
  type Peca,
  PECAS_FIXAS,
  PECAS_MOVEIS,
  TAMANHO,
} from "./pecas.js";
import { embaralhar, inteiroAte, type Rng } from "./rng.js";

/** Cantos de partida, na ordem dos jogadores. */
export const CANTOS = [
  { linha: 0, coluna: 0 },
  { linha: 0, coluna: TAMANHO - 1 },
  { linha: TAMANHO - 1, coluna: TAMANHO - 1 },
  { linha: TAMANHO - 1, coluna: 0 },
] as const;

export const MAX_JOGADORES = CANTOS.length;

export interface OpcoesDaPartida {
  readonly jogadores: readonly JogadorId[];
  readonly parametros?: Partial<Parametros>;
}

export function criarPartida(opcoes: OpcoesDaPartida, rng: Rng): EstadoPartida {
  const { jogadores } = opcoes;
  if (jogadores.length < 1 || jogadores.length > MAX_JOGADORES) {
    throw new Error(`A partida precisa de 1 a ${MAX_JOGADORES} jogadores.`);
  }
  if (new Set(jogadores).size !== jogadores.length) throw new Error("Jogadores repetidos.");

  let proximoId = 1;
  const grade: (Peca | undefined)[][] = Array.from({ length: TAMANHO }, () =>
    Array<Peca | undefined>(TAMANHO).fill(undefined),
  );
  for (const [linha, coluna, forma, rotacao] of PECAS_FIXAS) {
    grade[linha]![coluna] = { id: proximoId++, forma, rotacao, fixa: true };
  }

  const formas = (Object.entries(PECAS_MOVEIS) as [Forma, number][]).flatMap(([f, n]) =>
    Array<Forma>(n).fill(f),
  );
  const saco: Peca[] = embaralhar(formas, rng).map((forma) => ({
    id: proximoId++,
    forma,
    rotacao: normalizarRotacao(inteiroAte(rng, 4)),
    fixa: false,
  }));
  for (const linha of grade) {
    for (let c = 0; c < TAMANHO; c++) linha[c] ??= saco.pop()!;
  }

  return {
    tabuleiro: grade as Peca[][],
    pecaExtra: saco.pop()!,
    jogadores: jogadores.map((id, i) => ({ id, posicao: CANTOS[i]! })),
    vez: 0,
    turno: 1,
    deslocou: false,
    moveu: false,
    parametros: { ...PARAMETROS_PADRAO, ...opcoes.parametros },
  };
}
