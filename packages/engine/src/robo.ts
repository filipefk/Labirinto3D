// Robô: escolhe a próxima ação do jogador da vez. A expedição é cooperativa, então ele joga a
// favor do grupo: procura o deslocamento que abre caminho até um portal (de preferência um com
// goblin) e anda até ele, ou o mais perto que conseguir. Não reescreve regra nenhuma: simula
// cada opção com `aplicarAcao` e fica com a melhor. Uma ação por chamada; quem o usa chama de
// novo até o turno passar.

import type { Acao } from "./acoes.js";
import { casasAlcancaveis } from "./alcance.js";
import { aplicarAcao } from "./aplicar.js";
import {
  type EstadoPartida,
  jogadorDaVez,
  type Lado,
  mesmaPosicao,
  podeDeslocar,
  podeMover,
  type Posicao,
} from "./estado.js";
import { LADOS } from "./expedicao.js";
import { ENTRADAS, type Rotacao } from "./pecas.js";

const ROTACOES: readonly Rotacao[] = [0, 1, 2, 3];
const CHEGOU_AO_PORTAL = 1000;
const BONUS_DO_GOBLIN = 30;
const POR_CASA_DE_DISTANCIA = 10;

const distancia = (a: Posicao, b: Posicao) =>
  Math.abs(a.linha - b.linha) + Math.abs(a.coluna - b.coluna);

/** Quanto vale parar nesta casa: chegar a um portal vale muito; senão, ficar perto de um. */
function valorDaCasa(estado: EstadoPartida, casa: Posicao): number {
  let melhor = -Infinity;
  for (const p of estado.portais) {
    const v =
      (p.goblin ? BONUS_DO_GOBLIN : 0) +
      (mesmaPosicao(casa, p.posicao)
        ? CHEGOU_AO_PORTAL
        : -POR_CASA_DE_DISTANCIA * distancia(casa, p.posicao));
    melhor = Math.max(melhor, v);
  }
  return estado.portais.length > 0 ? melhor : 0;
}

/** Melhor casa ao alcance do jogador da vez (a própria, se nenhuma for melhor). */
function melhorCasa(estado: EstadoPartida): { casa: Posicao; valor: number } {
  const origem = jogadorDaVez(estado).posicao;
  let melhor = { casa: origem, valor: valorDaCasa(estado, origem) };
  if (!podeMover(estado)) return melhor;
  for (const casa of casasAlcancaveis(estado, origem)) {
    const valor = valorDaCasa(estado, casa);
    if (valor > melhor.valor) melhor = { casa, valor };
  }
  return melhor;
}

// Sem limite de ações por turno, o robô ainda faz um deslocamento e um movimento (mais os extras).
const querDeslocar = (e: EstadoPartida) =>
  podeDeslocar(e) && (!e.deslocou || e.deslocamentosExtras > 0);
const querMover = (e: EstadoPartida) => podeMover(e) && (!e.moveu || e.movimentosExtras > 0);

interface Deslocamento {
  readonly rotacao: Rotacao;
  readonly lado: Lado;
  readonly indice: number;
}

/** Passos de giro entre duas rotações, pelo caminho mais curto. */
const passosDeGiro = (de: Rotacao, para: Rotacao) => {
  const d = (para - de + 4) % 4;
  return Math.min(d, 4 - d);
};

/** Deslocamento que mais melhora a melhor casa ao alcance; `null` se nenhum ajuda. */
function melhorDeslocamento(estado: EstadoPartida): Deslocamento | null {
  const id = jogadorDaVez(estado).id;
  const atual = estado.pecaExtra.rotacao;
  let melhor: { d: Deslocamento | null; valor: number; giros: number } = {
    d: null,
    valor: melhorCasa(estado).valor,
    giros: 0,
  };
  for (const rotacao of ROTACOES) {
    const girado = { ...estado, pecaExtra: { ...estado.pecaExtra, rotacao } };
    const giros = passosDeGiro(atual, rotacao);
    for (const lado of LADOS) {
      for (const indice of ENTRADAS) {
        const r = aplicarAcao(girado, id, { tipo: "deslocar", lado, indice });
        if (!r.ok) continue;
        const valor = melhorCasa(r.estado).valor;
        if (valor > melhor.valor || (valor === melhor.valor && melhor.d && giros < melhor.giros)) {
          melhor = { d: { rotacao, lado, indice }, valor, giros };
        }
      }
    }
  }
  return melhor.d;
}

/** Próxima ação do robô que está na vez. Na fase `fim` não há o que fazer: devolve `null`. */
export function escolherAcaoDoRobo(estado: EstadoPartida): Acao | null {
  if (estado.fase === "fim") return null;
  if (estado.fase === "rolar") return { tipo: "rolarDado" };

  if (querDeslocar(estado)) {
    const d = melhorDeslocamento(estado);
    if (d) {
      const atual = estado.pecaExtra.rotacao;
      if (d.rotacao !== atual) {
        return { tipo: "girarPecaExtra", sentido: (d.rotacao - atual + 4) % 4 === 3 ? -1 : 1 };
      }
      return { tipo: "deslocar", lado: d.lado, indice: d.indice };
    }
  }

  if (querMover(estado)) {
    const { casa } = melhorCasa(estado);
    if (!mesmaPosicao(casa, jogadorDaVez(estado).posicao)) return { tipo: "mover", destino: casa };
  }

  return { tipo: "encerrarTurno" };
}
