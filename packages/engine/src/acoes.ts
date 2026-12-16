import type { JogadorId, Lado, Posicao } from "./estado.js";
import type { Rotacao } from "./pecas.js";

export type Acao =
  | { readonly tipo: "girarPecaExtra"; readonly sentido: 1 | -1 }
  | { readonly tipo: "deslocar"; readonly lado: Lado; readonly indice: number }
  | { readonly tipo: "mover"; readonly destino: Posicao }
  | { readonly tipo: "encerrarTurno" };

export type TipoAcao = Acao["tipo"];

export interface PeaoDeslocado {
  readonly jogador: JogadorId;
  readonly para: Posicao;
  /** Saiu pela borda junto com a peça e voltou pelo lado oposto. */
  readonly deuVolta: boolean;
}

export type Evento =
  | { readonly tipo: "pecaExtraGirada"; readonly rotacao: Rotacao }
  | {
      readonly tipo: "deslocado";
      readonly lado: Lado;
      readonly indice: number;
      readonly pecaInserida: number;
      readonly pecaQueSaiu: number;
      readonly peoes: readonly PeaoDeslocado[];
    }
  | { readonly tipo: "movido"; readonly jogador: JogadorId; readonly caminho: readonly Posicao[] }
  | { readonly tipo: "turnoEncerrado"; readonly vez: number; readonly turno: number };
