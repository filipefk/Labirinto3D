// Estado da partida no front. Hoje roda local (todos no mesmo computador); online, o
// `despachar` passa a mandar a ação ao servidor e os lances chegam pelo socket.

import { create } from "zustand";
import {
  type Acao,
  aplicarAcao,
  criarPartida,
  type EstadoPartida,
  jogadorDaVez,
  rngComSemente,
} from "@labirinto/engine";
import type { Lance } from "./cena";
import { descreverEvento } from "./descrever";

const TAMANHO_DO_REGISTRO = 8;

export interface OpcoesDeJogo {
  readonly jogadores: number;
  readonly limitarAcoes: boolean;
}

interface EstadoDoJogo {
  /** Muda a cada partida nova: a cena redesenha tudo em vez de animar. */
  readonly idPartida: number;
  readonly partida: EstadoPartida;
  readonly opcoes: OpcoesDeJogo;
  /** Lances ainda não animados pela cena, em ordem. */
  readonly lances: readonly Lance[];
  readonly animando: boolean;
  readonly erro: string | null;
  /** Últimos acontecimentos da partida, o mais recente por último. */
  readonly registro: readonly string[];
  novaPartida: (opcoes?: Partial<OpcoesDeJogo>) => void;
  despachar: (acao: Acao) => void;
  /** A cena chama ao terminar de animar os lances recebidos. */
  lancesAnimados: (quantos: number) => void;
}

const NOMES = ["Vermelho", "Azul", "Verde", "Amarelo"];

function gerar(opcoes: OpcoesDeJogo): EstadoPartida {
  return criarPartida(
    {
      jogadores: NOMES.slice(0, opcoes.jogadores),
      parametros: { limitarAcoes: opcoes.limitarAcoes },
    },
    rngComSemente(Math.floor(Math.random() * 2 ** 32)),
  );
}

const OPCOES_INICIAIS: OpcoesDeJogo = { jogadores: 4, limitarAcoes: true };

export const useJogo = create<EstadoDoJogo>()((set, get) => ({
  idPartida: 1,
  partida: gerar(OPCOES_INICIAIS),
  opcoes: OPCOES_INICIAIS,
  lances: [],
  animando: false,
  erro: null,
  registro: [],

  novaPartida(mudancas) {
    const { animando, opcoes, idPartida } = get();
    if (animando) return;
    const novas = { ...opcoes, ...mudancas };
    set({
      idPartida: idPartida + 1,
      partida: gerar(novas),
      opcoes: novas,
      lances: [],
      erro: null,
      registro: [],
    });
  },

  despachar(acao) {
    const { partida, animando, lances, registro } = get();
    if (animando) return;
    const r = aplicarAcao(partida, jogadorDaVez(partida).id, acao);
    if (!r.ok) {
      set({ erro: r.erro });
      return;
    }
    const lance: Lance = { anterior: partida, eventos: r.eventos, estado: r.estado };
    const textos = r.eventos.flatMap((ev) => descreverEvento(ev, r.estado) ?? []);
    set({
      partida: r.estado,
      lances: [...lances, lance],
      animando: true,
      erro: null,
      registro: textos.length ? [...registro, ...textos].slice(-TAMANHO_DO_REGISTRO) : registro,
    });
  },

  lancesAnimados(quantos) {
    const restantes = get().lances.slice(quantos);
    set({ lances: restantes, animando: restantes.length > 0 });
  },
}));

export { NOMES };
