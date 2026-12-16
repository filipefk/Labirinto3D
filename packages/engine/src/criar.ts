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
import { CARTAS_DE_EVENTO, CASAS_DOS_ECOS, CORES_DOS_PORTAIS, ITENS } from "./itens.js";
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

  // Um eco por item, em casas sorteadas; os 4 primeiros itens do baralho abrem os portais
  // no lugar dos seus ecos.
  const casas = embaralhar(CASAS_DOS_ECOS, rng);
  const ecos = ITENS.map((item, i) => ({ item: item.id, posicao: casas[i]! }));
  const baralho = embaralhar(
    ITENS.map((i) => i.id),
    rng,
  );
  const abertos = baralho.splice(0, CORES_DOS_PORTAIS.length);
  const portais = CORES_DOS_PORTAIS.map((cor, i) => ({
    cor,
    item: abertos[i]!,
    posicao: ecos.find((e) => e.item === abertos[i])!.posicao,
    goblin: false,
  }));

  return {
    tabuleiro: grade as Peca[][],
    pecaExtra: saco.pop()!,
    jogadores: jogadores.map((id, i) => ({ id, posicao: CANTOS[i]!, itens: [] })),
    vez: 0,
    turno: 1,
    fase: "rolar",
    deslocou: false,
    moveu: false,
    deslocamentosExtras: 0,
    movimentosExtras: 0,
    dado: null,
    ecos: ecos.filter((e) => !abertos.includes(e.item)),
    portais,
    baralhoDeItens: baralho,
    baralhoDeEventos: embaralhar(CARTAS_DE_EVENTO, rng),
    itensDosGoblins: [],
    semente: Math.floor(rng() * 2 ** 32),
    parametros: { ...PARAMETROS_PADRAO, ...opcoes.parametros },
  };
}
