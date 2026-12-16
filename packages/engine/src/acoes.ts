import type { JogadorId, Lado, Posicao } from "./estado.js";
import type { CartaEvento, CorPortal, DestinoDaCarta, FaceDado } from "./itens.js";
import type { Rotacao } from "./pecas.js";

export type Acao =
  | { readonly tipo: "rolarDado" }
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

/** Eco ou portal levado junto com a peça num deslocamento. */
export interface MarcadorDeslocado {
  readonly marcador:
    | { readonly tipo: "eco"; readonly item: number }
    | { readonly tipo: "portal"; readonly cor: CorPortal };
  readonly para: Posicao;
  readonly deuVolta: boolean;
}

export type Coletor =
  { readonly tipo: "jogador"; readonly id: JogadorId } | { readonly tipo: "goblin" };

export type Evento =
  | { readonly tipo: "dadoRolado"; readonly face: FaceDado }
  | {
      readonly tipo: "cartaRevelada";
      readonly carta: CartaEvento;
      readonly destino: DestinoDaCarta;
    }
  | { readonly tipo: "goblinApareceu"; readonly cor: CorPortal; readonly posicao: Posicao }
  | {
      readonly tipo: "itemColetado";
      readonly item: number;
      readonly cor: CorPortal;
      readonly por: Coletor;
      /** Havia um goblin no portal e um jogador o espantou ao coletar. */
      readonly goblinNocauteado: boolean;
    }
  | {
      readonly tipo: "portalAbriu";
      readonly cor: CorPortal;
      readonly item: number;
      readonly posicao: Posicao;
    }
  | { readonly tipo: "portalFechou"; readonly cor: CorPortal }
  | { readonly tipo: "acaoExtra"; readonly acao: "deslocar" | "mover" }
  | { readonly tipo: "pecaExtraGirada"; readonly rotacao: Rotacao }
  | {
      readonly tipo: "deslocado";
      readonly lado: Lado;
      readonly indice: number;
      readonly pecaInserida: number;
      readonly pecaQueSaiu: number;
      readonly peoes: readonly PeaoDeslocado[];
      readonly marcadores: readonly MarcadorDeslocado[];
      /** Deslocamento feito por um evento, sem gastar a ação do jogador. */
      readonly porEvento: boolean;
    }
  | { readonly tipo: "movido"; readonly jogador: JogadorId; readonly caminho: readonly Posicao[] }
  | { readonly tipo: "turnoEncerrado"; readonly vez: number; readonly turno: number }
  | {
      readonly tipo: "partidaEncerrada";
      readonly itensDoGrupo: number;
      readonly itensDosGoblins: number;
    };
