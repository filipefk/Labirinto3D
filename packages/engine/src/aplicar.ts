import type { Acao } from "./acoes.js";
import { caminhoAte } from "./alcance.js";
import {
  type EstadoPartida,
  type JogadorId,
  jogadorDaVez,
  type Lado,
  podeDeslocar,
  podeMover,
  type Posicao,
} from "./estado.js";
import { coletarAoParar, deslocarFileira, LADOS, type Rascunho, rolarDado } from "./expedicao.js";
import { ENTRADAS, normalizarRotacao, TAMANHO } from "./pecas.js";
import { sorteadorDe } from "./rng.js";

export type Resultado =
  | { readonly ok: true; readonly estado: EstadoPartida; readonly eventos: Rascunho["eventos"] }
  | { readonly ok: false; readonly erro: string };

const ULTIMA = TAMANHO - 1;

/**
 * Aplica a ação do jogador ao estado. Não altera o estado recebido. A ação chega da rede
 * sem garantia de formato, por isso cada campo é conferido aqui.
 */
export function aplicarAcao(estado: EstadoPartida, jogador: JogadorId, acao: Acao): Resultado {
  if (estado.fase === "fim") return falha("A partida acabou.");
  if (jogadorDaVez(estado).id !== jogador) return falha("Não é a sua vez.");
  const sorteador = sorteadorDe(estado.semente);
  const r: Rascunho = { estado, eventos: [], rng: sorteador.rng };
  const erro = executar(r, acao);
  if (erro) return falha(erro);
  return { ok: true, estado: { ...r.estado, semente: sorteador.semente() }, eventos: r.eventos };
}

const falha = (erro: string): Resultado => ({ ok: false, erro });

/** Executa a ação no rascunho; devolve a mensagem de erro quando ela não vale. */
function executar(r: Rascunho, acao: Acao): string | null {
  switch (acao?.tipo) {
    case "rolarDado":
      if (r.estado.fase !== "rolar") return "O dado já foi lançado neste turno.";
      rolarDado(r);
      return null;
    case "girarPecaExtra":
      return girar(r, acao.sentido);
    case "deslocar":
      return deslocar(r, acao.lado, acao.indice);
    case "mover":
      return mover(r, acao.destino);
    case "encerrarTurno":
      return encerrarTurno(r);
    default:
      return "Ação desconhecida.";
  }
}

function girar(r: Rascunho, sentido: unknown): string | null {
  if (sentido !== 1 && sentido !== -1) return "Sentido inválido.";
  const e = r.estado;
  const rotacao = normalizarRotacao(e.pecaExtra.rotacao + sentido);
  r.estado = { ...e, pecaExtra: { ...e.pecaExtra, rotacao } };
  r.eventos.push({ tipo: "pecaExtraGirada", rotacao });
  return null;
}

function deslocar(r: Rascunho, lado: unknown, indice: unknown): string | null {
  if (!LADOS.includes(lado as Lado)) return "Lado inválido.";
  if (typeof indice !== "number" || !ENTRADAS.includes(indice)) return "Fileira fixa.";
  if (r.estado.fase === "rolar") return "Role o dado do labirinto primeiro.";
  if (!podeDeslocar(r.estado)) return "O deslocamento deste turno já foi feito.";
  const e = r.estado;
  const gastaExtra = e.parametros.limitarAcoes && e.deslocou;
  deslocarFileira(r, lado as Lado, indice, false);
  r.estado = {
    ...r.estado,
    deslocou: true,
    deslocamentosExtras: e.deslocamentosExtras - (gastaExtra ? 1 : 0),
  };
  return null;
}

function mover(r: Rascunho, destino: unknown): string | null {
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
    return "Destino inválido.";
  }
  if (r.estado.fase === "rolar") return "Role o dado do labirinto primeiro.";
  if (!podeMover(r.estado)) return "O movimento deste turno já foi feito.";
  const e = r.estado;
  const alvo: Posicao = { linha: d.linha!, coluna: d.coluna! };
  const quem = jogadorDaVez(e);
  const caminho = caminhoAte(e, quem.posicao, alvo);
  if (!caminho || caminho.length === 0) return "Não há caminho até essa casa.";
  const gastaExtra = e.parametros.limitarAcoes && e.moveu;
  r.estado = {
    ...e,
    jogadores: e.jogadores.map((j) => (j.id === quem.id ? { ...j, posicao: alvo } : j)),
    moveu: true,
    movimentosExtras: e.movimentosExtras - (gastaExtra ? 1 : 0),
  };
  r.eventos.push({ tipo: "movido", jogador: quem.id, caminho });
  coletarAoParar(r, quem.id, alvo);
  return null;
}

function encerrarTurno(r: Rascunho): string | null {
  const e = r.estado;
  if (e.fase === "rolar") return "Role o dado do labirinto antes de encerrar o turno.";
  const vez = (e.vez + 1) % e.jogadores.length;
  const turno = e.turno + 1;
  r.estado = {
    ...e,
    vez,
    turno,
    fase: "rolar",
    dado: null,
    deslocou: false,
    moveu: false,
    deslocamentosExtras: 0,
    movimentosExtras: 0,
  };
  r.eventos.push({ tipo: "turnoEncerrado", vez, turno });
  return null;
}
