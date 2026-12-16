import { type Acao, type Evento, type PeaoDeslocado } from "./acoes.js";
import { caminhoAte } from "./alcance.js";
import {
  type EstadoPartida,
  type Jogador,
  type JogadorId,
  jogadorDaVez,
  type Lado,
  podeDeslocar,
  podeMover,
  type Posicao,
} from "./estado.js";
import { ENTRADAS, normalizarRotacao, type Peca, TAMANHO } from "./pecas.js";

export type Resultado =
  | { readonly ok: true; readonly estado: EstadoPartida; readonly eventos: readonly Evento[] }
  | { readonly ok: false; readonly erro: string };

const falha = (erro: string): Resultado => ({ ok: false, erro });
const LADOS: readonly Lado[] = ["cima", "baixo", "esquerda", "direita"];
const ULTIMA = TAMANHO - 1;

/**
 * Aplica a ação do jogador ao estado. Não altera o estado recebido. A ação chega da rede
 * sem garantia de formato, por isso cada campo é conferido aqui.
 */
export function aplicarAcao(estado: EstadoPartida, jogador: JogadorId, acao: Acao): Resultado {
  if (jogadorDaVez(estado).id !== jogador) return falha("Não é a sua vez.");
  switch (acao.tipo) {
    case "girarPecaExtra":
      return girar(estado, acao.sentido);
    case "deslocar":
      return deslocar(estado, acao.lado, acao.indice);
    case "mover":
      return mover(estado, acao.destino);
    case "encerrarTurno":
      return encerrarTurno(estado);
    default:
      return falha("Ação desconhecida.");
  }
}

function girar(estado: EstadoPartida, sentido: unknown): Resultado {
  if (sentido !== 1 && sentido !== -1) return falha("Sentido inválido.");
  const rotacao = normalizarRotacao(estado.pecaExtra.rotacao + sentido);
  return {
    ok: true,
    estado: { ...estado, pecaExtra: { ...estado.pecaExtra, rotacao } },
    eventos: [{ tipo: "pecaExtraGirada", rotacao }],
  };
}

function deslocar(estado: EstadoPartida, lado: unknown, indice: unknown): Resultado {
  if (!LADOS.includes(lado as Lado)) return falha("Lado inválido.");
  if (typeof indice !== "number" || !ENTRADAS.includes(indice)) return falha("Fileira fixa.");
  if (!podeDeslocar(estado)) return falha("O deslocamento deste turno já foi feito.");

  const grade = estado.tabuleiro.map((l) => [...l]);
  const inserida = estado.pecaExtra;
  const vertical = lado === "cima" || lado === "baixo";
  // Casas da fileira na ordem em que a peça empurra: a primeira recebe a peça extra.
  const casas: Posicao[] = Array.from({ length: TAMANHO }, (_, i) => {
    const passo = lado === "cima" || lado === "esquerda" ? i : ULTIMA - i;
    return vertical ? { linha: passo, coluna: indice } : { linha: indice, coluna: passo };
  });
  const pecaDe = (p: Posicao) => grade[p.linha]![p.coluna]!;
  const fila: Peca[] = casas.map(pecaDe);
  const saiu = fila.pop()!;
  fila.unshift(inserida);
  casas.forEach((p, i) => (grade[p.linha]![p.coluna] = fila[i]!));

  const peoes: PeaoDeslocado[] = [];
  const jogadores: Jogador[] = estado.jogadores.map((j) => {
    const i = casas.findIndex((p) => p.linha === j.posicao.linha && p.coluna === j.posicao.coluna);
    if (i < 0) return j;
    const deuVolta = i === ULTIMA;
    const para = casas[deuVolta ? 0 : i + 1]!;
    peoes.push({ jogador: j.id, para, deuVolta });
    return { ...j, posicao: para };
  });

  return {
    ok: true,
    estado: { ...estado, tabuleiro: grade, pecaExtra: saiu, jogadores, deslocou: true },
    eventos: [
      {
        tipo: "deslocado",
        lado: lado as Lado,
        indice,
        pecaInserida: inserida.id,
        pecaQueSaiu: saiu.id,
        peoes,
      },
    ],
  };
}

function mover(estado: EstadoPartida, destino: unknown): Resultado {
  const d = destino as Partial<Posicao> | null;
  if (
    !d ||
    !Number.isInteger(d.linha) ||
    !Number.isInteger(d.coluna) ||
    d.linha! < 0 ||
    d.linha! > ULTIMA ||
    d.coluna! < 0 ||
    d.coluna! > ULTIMA
  ) {
    return falha("Destino inválido.");
  }
  if (!podeMover(estado)) return falha("O movimento deste turno já foi feito.");
  const alvo: Posicao = { linha: d.linha!, coluna: d.coluna! };
  const quem = jogadorDaVez(estado);
  const caminho = caminhoAte(estado, quem.posicao, alvo);
  if (!caminho || caminho.length === 0) return falha("Não há caminho até essa casa.");
  const jogadores = estado.jogadores.map((j) => (j.id === quem.id ? { ...j, posicao: alvo } : j));
  return {
    ok: true,
    estado: { ...estado, jogadores, moveu: true },
    eventos: [{ tipo: "movido", jogador: quem.id, caminho }],
  };
}

function encerrarTurno(estado: EstadoPartida): Resultado {
  const vez = (estado.vez + 1) % estado.jogadores.length;
  const turno = estado.turno + 1;
  return {
    ok: true,
    estado: { ...estado, vez, turno, deslocou: false, moveu: false },
    eventos: [{ tipo: "turnoEncerrado", vez, turno }],
  };
}
