// Estado da orientação ao jogador: modo "?" (explica o que for clicado) e dicas já vistas.

import { create } from "zustand";
import { type AlvoDeAjuda, DICAS } from "./ajuda";

const CHAVE_DAS_DICAS = "labirinto.dicasVistas";

export interface Balao {
  readonly alvo: AlvoDeAjuda;
  /** Ponto do clique, em pixels da janela. */
  readonly x: number;
  readonly y: number;
}

export type Janela = "regras" | "pecas";

interface EstadoDoGuia {
  /** Janela de regras ou de peças e dados aberta sobre o jogo. */
  readonly janela: Janela | null;
  readonly modoAjuda: boolean;
  readonly balao: Balao | null;
  readonly dicasVistas: ReadonlySet<string>;
  abrir: (janela: Janela | null) => void;
  alternarAjuda: (ativo?: boolean) => void;
  mostrar: (balao: Balao | null) => void;
  marcarDica: (chave: string) => void;
  dispensarDicas: () => void;
  reativarDicas: () => void;
}

function lerVistas(): Set<string> {
  try {
    const salvas: unknown = JSON.parse(localStorage.getItem(CHAVE_DAS_DICAS) ?? "[]");
    return new Set(Array.isArray(salvas) ? salvas.filter((x) => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

function gravar(vistas: ReadonlySet<string>): ReadonlySet<string> {
  try {
    localStorage.setItem(CHAVE_DAS_DICAS, JSON.stringify([...vistas]));
  } catch {
    // Sem armazenamento (modo privado): as dicas valem só nesta visita.
  }
  return vistas;
}

export const useGuia = create<EstadoDoGuia>()((set, get) => ({
  janela: null,
  modoAjuda: false,
  balao: null,
  dicasVistas: lerVistas(),

  abrir(janela) {
    set({ janela, modoAjuda: false, balao: null });
  },

  alternarAjuda(ativo) {
    const modoAjuda = ativo ?? !get().modoAjuda;
    set({ modoAjuda, balao: modoAjuda ? get().balao : null });
  },

  mostrar(balao) {
    set({ balao });
  },

  marcarDica(chave) {
    const atuais = get().dicasVistas;
    if (atuais.has(chave)) return;
    set({ dicasVistas: gravar(new Set([...atuais, chave])) });
  },

  dispensarDicas() {
    set({ dicasVistas: gravar(new Set(Object.keys(DICAS))) });
  },

  reativarDicas() {
    set({ dicasVistas: gravar(new Set()) });
  },
}));
