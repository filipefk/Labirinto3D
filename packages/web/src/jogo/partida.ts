// Estado da partida no front. Hoje roda local (todos no mesmo computador); online, o
// `despachar` passa a mandar a ação ao servidor e os lances chegam pelo socket.

import { create } from "zustand";
import {
  type Acao,
  aplicarAcao,
  criarPartida,
  escolherAcaoDoRobo,
  type EstadoPartida,
  jogadorDaVez,
  rngComSemente,
} from "@labirinto/engine";
import type { Lance } from "./cena";
import { descreverEvento } from "./descrever";
import { sortearNomeDeRobo } from "./nomesDosRobos";

const TAMANHO_DO_REGISTRO = 8;
const CHAVE_DO_INICIO = "labirinto:inicio";

export interface Participante {
  /** Também é o id do jogador no engine: precisa ser único na partida. */
  readonly nome: string;
  /** Índice em `NOMES_DOS_PERSONAGENS`. */
  readonly personagem: number;
  readonly robo: boolean;
}

export interface OpcoesDeJogo {
  /** Na ordem dos cantos: o primeiro começa e tem a primeira cor. */
  readonly participantes: readonly Participante[];
  readonly limitarAcoes: boolean;
}

export type Tela = "inicio" | "jogo";

interface EstadoDoJogo {
  readonly tela: Tela;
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
  /** Começa uma partida com estes participantes e vai para o jogo. */
  iniciar: (opcoes: OpcoesDeJogo) => void;
  /** Labirinto novo com os mesmos participantes. */
  novaPartida: () => void;
  abrirInicio: () => void;
  voltarAoJogo: () => void;
  /** Ação de quem está diante do computador; recusada na vez de um robô. */
  despachar: (acao: Acao) => void;
  /** A cena chama ao terminar de animar os lances recebidos. */
  lancesAnimados: (quantos: number) => void;
}

export const OPCOES_PADRAO: OpcoesDeJogo = {
  participantes: [
    { nome: "Jogador 1", personagem: 0, robo: false },
    { nome: sortearNomeDeRobo(), personagem: 1, robo: true },
  ],
  limitarAcoes: true,
};

function lerOpcoesGravadas(): OpcoesDeJogo {
  try {
    const texto = localStorage.getItem(CHAVE_DO_INICIO);
    if (!texto) return OPCOES_PADRAO;
    const o = JSON.parse(texto) as Partial<OpcoesDeJogo>;
    const participantes = (Array.isArray(o.participantes) ? o.participantes : []).filter(
      (p): p is Participante =>
        typeof p?.nome === "string" &&
        Number.isInteger(p.personagem) &&
        typeof p.robo === "boolean",
    );
    if (participantes.length === 0) return OPCOES_PADRAO;
    return {
      participantes: participantes.slice(0, 4),
      limitarAcoes: typeof o.limitarAcoes === "boolean" ? o.limitarAcoes : true,
    };
  } catch {
    return OPCOES_PADRAO;
  }
}

function gravarOpcoes(opcoes: OpcoesDeJogo): void {
  try {
    localStorage.setItem(CHAVE_DO_INICIO, JSON.stringify(opcoes));
  } catch {
    // Sem armazenamento (navegação privada): a tela inicial só não lembra a última escolha.
  }
}

function gerar(opcoes: OpcoesDeJogo): EstadoPartida {
  return criarPartida(
    {
      jogadores: opcoes.participantes.map((p) => p.nome),
      parametros: { limitarAcoes: opcoes.limitarAcoes },
    },
    rngComSemente(Math.floor(Math.random() * 2 ** 32)),
  );
}

export const ehVezDoRobo = (s: Pick<EstadoDoJogo, "partida" | "opcoes">): boolean =>
  s.partida.fase !== "fim" && (s.opcoes.participantes[s.partida.vez]?.robo ?? false);

const OPCOES_INICIAIS = lerOpcoesGravadas();

export const useJogo = create<EstadoDoJogo>()((set, get) => ({
  tela: "inicio",
  idPartida: 1,
  partida: gerar(OPCOES_INICIAIS),
  opcoes: OPCOES_INICIAIS,
  lances: [],
  animando: false,
  erro: null,
  registro: [],

  iniciar(opcoes) {
    // A cena precisa terminar a animação em curso antes de redesenhar.
    if (get().animando) return;
    gravarOpcoes(opcoes);
    set({ ...partidaNova(opcoes), tela: "jogo" });
    agendarRobo();
  },

  novaPartida() {
    if (get().animando) return;
    set(partidaNova(get().opcoes));
    agendarRobo();
  },

  abrirInicio() {
    clearTimeout(temporizador);
    set({ tela: "inicio" });
  },

  voltarAoJogo() {
    set({ tela: "jogo" });
    agendarRobo();
  },

  despachar(acao) {
    if (get().tela !== "jogo" || ehVezDoRobo(get())) return;
    executar(acao);
  },

  lancesAnimados(quantos) {
    const restantes = get().lances.slice(quantos);
    set({ lances: restantes, animando: restantes.length > 0 });
    agendarRobo();
  },
}));

function partidaNova(opcoes: OpcoesDeJogo) {
  clearTimeout(temporizador);
  return {
    idPartida: useJogo.getState().idPartida + 1,
    partida: gerar(opcoes),
    opcoes,
    lances: [],
    animando: false,
    erro: null,
    registro: [],
  };
}

function executar(acao: Acao): boolean {
  const { partida, animando, lances, registro } = useJogo.getState();
  if (animando) return false;
  const r = aplicarAcao(partida, jogadorDaVez(partida).id, acao);
  if (!r.ok) {
    useJogo.setState({ erro: r.erro });
    return false;
  }
  const lance: Lance = { anterior: partida, eventos: r.eventos, estado: r.estado };
  const textos = r.eventos.flatMap((ev) => descreverEvento(ev, r.estado) ?? []);
  useJogo.setState({
    partida: r.estado,
    lances: [...lances, lance],
    animando: true,
    erro: null,
    registro: textos.length ? [...registro, ...textos].slice(-TAMANHO_DO_REGISTRO) : registro,
  });
  return true;
}

// ---------- Robôs ----------

/** Pausa antes de cada ação do robô, para dar tempo de acompanhar o que ele faz. */
const PAUSA_DO_ROBO = { rolarDado: 900, girarPecaExtra: 250, outra: 550 } as const;
/** Trava de segurança: passou disso no mesmo turno, o robô encerra o turno. */
const MAXIMO_DE_ACOES_DO_ROBO = 24;

let temporizador: ReturnType<typeof setTimeout> | undefined;
let acoesNoTurno = { turno: 0, idPartida: 0, quantas: 0 };

/** Se for a vez de um robô e a cena estiver parada, agenda a próxima ação dele. */
function agendarRobo(): void {
  clearTimeout(temporizador);
  const s = useJogo.getState();
  if (s.tela !== "jogo" || s.animando || !ehVezDoRobo(s)) return;
  const acao = escolherAcaoDoRobo(s.partida);
  if (!acao) return;
  const pausa =
    acao.tipo === "rolarDado" || acao.tipo === "girarPecaExtra"
      ? PAUSA_DO_ROBO[acao.tipo]
      : PAUSA_DO_ROBO.outra;
  const { idPartida, partida } = s;
  temporizador = setTimeout(() => {
    const agora = useJogo.getState();
    if (agora.idPartida !== idPartida || agora.partida !== partida || agora.animando) return;
    if (acoesNoTurno.turno !== partida.turno || acoesNoTurno.idPartida !== idPartida) {
      acoesNoTurno = { turno: partida.turno, idPartida, quantas: 0 };
    }
    acoesNoTurno.quantas++;
    const forcarFim = acoesNoTurno.quantas > MAXIMO_DE_ACOES_DO_ROBO && partida.fase === "acoes";
    if (!executar(forcarFim ? { tipo: "encerrarTurno" } : acao) && !forcarFim) {
      executar({ tipo: "encerrarTurno" });
    }
  }, pausa);
}
