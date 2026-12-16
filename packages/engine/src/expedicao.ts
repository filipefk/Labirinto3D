// Regras da expedição: dado do labirinto, eventos, goblins saqueadores, portais e coleta de
// itens. Cada função recebe um rascunho, troca `r.estado` por um novo estado (sem mutar o
// anterior) e acrescenta os eventos para a cena animar.

import type { Coletor, Evento, MarcadorDeslocado, PeaoDeslocado } from "./acoes.js";
import {
  type EstadoPartida,
  itensDoGrupo,
  jogadorDaVez,
  type Lado,
  mesmaPosicao,
  type Portal,
  type Posicao,
} from "./estado.js";
import {
  type CartaEvento,
  CORES_DOS_PORTAIS,
  type CorPortal,
  EVENTOS,
  FACES_DO_DADO,
} from "./itens.js";
import { ENTRADAS, type Peca, TAMANHO } from "./pecas.js";
import { embaralhar, inteiroAte, type Rng } from "./rng.js";

export interface Rascunho {
  estado: EstadoPartida;
  readonly eventos: Evento[];
  readonly rng: Rng;
}

const ULTIMA = TAMANHO - 1;
export const LADOS: readonly Lado[] = ["cima", "baixo", "esquerda", "direita"];

// ---------- Deslocamento ----------

/**
 * Insere a peça extra pela borda e empurra a fileira. Peões, ecos e portais vão junto com a
 * peça; os da peça que sai passam para a peça inserida, do outro lado.
 */
export function deslocarFileira(r: Rascunho, lado: Lado, indice: number, porEvento: boolean): void {
  const estado = r.estado;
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

  /** Novo lugar de quem estava na fileira; `null` para quem está fora dela. */
  const empurrar = (p: Posicao): { para: Posicao; deuVolta: boolean } | null => {
    const i = casas.findIndex((c) => mesmaPosicao(c, p));
    if (i < 0) return null;
    const deuVolta = i === ULTIMA;
    return { para: casas[deuVolta ? 0 : i + 1]!, deuVolta };
  };

  const peoes: PeaoDeslocado[] = [];
  const jogadores = estado.jogadores.map((j) => {
    const e = empurrar(j.posicao);
    if (!e) return j;
    peoes.push({ jogador: j.id, ...e });
    return { ...j, posicao: e.para };
  });
  const marcadores: MarcadorDeslocado[] = [];
  const ecos = estado.ecos.map((eco) => {
    const e = empurrar(eco.posicao);
    if (!e) return eco;
    marcadores.push({ marcador: { tipo: "eco", item: eco.item }, ...e });
    return { ...eco, posicao: e.para };
  });
  const portais = estado.portais.map((p) => {
    const e = empurrar(p.posicao);
    if (!e) return p;
    marcadores.push({ marcador: { tipo: "portal", cor: p.cor }, ...e });
    return { ...p, posicao: e.para };
  });

  r.estado = { ...estado, tabuleiro: grade, pecaExtra: saiu, jogadores, ecos, portais };
  r.eventos.push({
    tipo: "deslocado",
    lado,
    indice,
    pecaInserida: inserida.id,
    pecaQueSaiu: saiu.id,
    peoes,
    marcadores,
    porEvento,
  });
}

// ---------- Itens e portais ----------

/** O coletor leva o item do portal; um novo item sai do baralho e o portal pula para o eco dele. */
export function coletar(r: Rascunho, cor: CorPortal, por: Coletor): void {
  let coletor: Coletor | null = por;
  let corAtual: CorPortal | null = cor;
  // Um portal que se abre na casa de um jogador é coletado na hora, o que pode encadear.
  while (coletor && corAtual) {
    const portal = r.estado.portais.find((p) => p.cor === corAtual);
    if (!portal) return;
    entregarItem(r, portal, coletor);
    const aberto = reabrirPortal(r, portal.cor);
    if (r.estado.fase === "fim" || !aberto) return;
    const quem = jogadorNaCasa(r.estado, aberto.posicao);
    coletor = quem ? { tipo: "jogador", id: quem } : null;
    corAtual = aberto.cor;
  }
}

function entregarItem(r: Rascunho, portal: Portal, por: Coletor): void {
  const e = r.estado;
  const jogadores =
    por.tipo === "jogador"
      ? e.jogadores.map((j) => (j.id === por.id ? { ...j, itens: [...j.itens, portal.item] } : j))
      : e.jogadores;
  const itensDosGoblins =
    por.tipo === "goblin" ? [...e.itensDosGoblins, portal.item] : e.itensDosGoblins;
  r.estado = {
    ...e,
    jogadores,
    itensDosGoblins,
    portais: e.portais.map((p) => (p.cor === portal.cor ? { ...p, goblin: false } : p)),
  };
  r.eventos.push({
    tipo: "itemColetado",
    item: portal.item,
    cor: portal.cor,
    por,
    goblinNocauteado: por.tipo === "jogador" && portal.goblin,
  });
}

/** Tira o próximo item do baralho e leva o portal ao eco dele. Devolve o portal aberto. */
function reabrirPortal(r: Rascunho, cor: CorPortal): Portal | null {
  const e = r.estado;
  const [proximo, ...resto] = e.baralhoDeItens;
  const eco = proximo === undefined ? undefined : e.ecos.find((x) => x.item === proximo);
  if (proximo === undefined || !eco) {
    const portais = e.portais.filter((p) => p.cor !== cor);
    r.estado = { ...e, portais, baralhoDeItens: resto };
    r.eventos.push({ tipo: "portalFechou", cor });
    if (portais.length === 0) encerrarPartida(r);
    return null;
  }
  const aberto: Portal = { cor, item: proximo, posicao: eco.posicao, goblin: false };
  r.estado = {
    ...e,
    baralhoDeItens: resto,
    ecos: e.ecos.filter((x) => x !== eco),
    portais: e.portais.map((p) => (p.cor === cor ? aberto : p)),
  };
  r.eventos.push({ tipo: "portalAbriu", cor, item: proximo, posicao: eco.posicao });
  return aberto;
}

/** Jogador na casa, dando preferência a quem está jogando. */
function jogadorNaCasa(estado: EstadoPartida, casa: Posicao): string | null {
  const daVez = jogadorDaVez(estado);
  if (mesmaPosicao(daVez.posicao, casa)) return daVez.id;
  return estado.jogadores.find((j) => mesmaPosicao(j.posicao, casa))?.id ?? null;
}

/** Depois de um movimento: terminar num portal coleta o item (e espanta o goblin que estiver lá). */
export function coletarAoParar(r: Rascunho, jogador: string, casa: Posicao): void {
  const portal = r.estado.portais.find((p) => mesmaPosicao(p.posicao, casa));
  if (portal) coletar(r, portal.cor, { tipo: "jogador", id: jogador });
}

function encerrarPartida(r: Rascunho): void {
  r.estado = { ...r.estado, fase: "fim" };
  r.eventos.push({
    tipo: "partidaEncerrada",
    itensDoGrupo: itensDoGrupo(r.estado),
    itensDosGoblins: r.estado.itensDosGoblins.length,
  });
}

// ---------- Goblins ----------

/**
 * Ativa o goblin da cor: sem goblin no portal, um aparece lá; com goblin, ele leva o item.
 * Se o portal da cor já fechou, vale a próxima cor da ordem do quadro de portais.
 */
export function ativarGoblin(r: Rascunho, cor: CorPortal): void {
  const inicio = CORES_DOS_PORTAIS.indexOf(cor);
  for (let i = 0; i < CORES_DOS_PORTAIS.length; i++) {
    const c = CORES_DOS_PORTAIS[(inicio + i) % CORES_DOS_PORTAIS.length]!;
    const portal = r.estado.portais.find((p) => p.cor === c);
    if (!portal) continue;
    if (portal.goblin) {
      coletar(r, c, { tipo: "goblin" });
    } else {
      r.estado = {
        ...r.estado,
        portais: r.estado.portais.map((p) => (p.cor === c ? { ...p, goblin: true } : p)),
      };
      r.eventos.push({ tipo: "goblinApareceu", cor: c, posicao: portal.posicao });
    }
    return;
  }
}

// ---------- Dado e eventos ----------

export function rolarDado(r: Rascunho): void {
  const face = FACES_DO_DADO[inteiroAte(r.rng, FACES_DO_DADO.length)]!;
  r.estado = { ...r.estado, dado: face, fase: "acoes" };
  r.eventos.push({ tipo: "dadoRolado", face });
  if (face === "evento") revelarEvento(r);
  else ativarGoblin(r, face);
}

function revelarEvento(r: Rascunho): void {
  const [carta, ...resto] = r.estado.baralhoDeEventos;
  if (!carta) return;
  const { destino } = EVENTOS[carta];
  const baralho =
    destino === "fundo"
      ? [...resto, carta]
      : destino === "embaralhar"
        ? embaralhar([...resto, carta], r.rng)
        : resto;
  r.estado = { ...r.estado, baralhoDeEventos: baralho };
  r.eventos.push({ tipo: "cartaRevelada", carta, destino });
  resolverEvento(r, carta);
}

function resolverEvento(r: Rascunho, carta: CartaEvento): void {
  switch (carta) {
    case "tremor": {
      const lado = LADOS[inteiroAte(r.rng, LADOS.length)]!;
      const indice = ENTRADAS[inteiroAte(r.rng, ENTRADAS.length)]!;
      deslocarFileira(r, lado, indice, true);
      break;
    }
    case "bando": {
      const cores = embaralhar(CORES_DOS_PORTAIS, r.rng).slice(0, 2);
      for (const c of cores) {
        if (r.estado.fase === "fim") break;
        ativarGoblin(r, c);
      }
      break;
    }
    case "ventania":
      r.estado = { ...r.estado, deslocamentosExtras: r.estado.deslocamentosExtras + 1 };
      r.eventos.push({ tipo: "acaoExtra", acao: "deslocar" });
      break;
    case "passagem":
      r.estado = { ...r.estado, movimentosExtras: r.estado.movimentosExtras + 1 };
      r.eventos.push({ tipo: "acaoExtra", acao: "mover" });
      break;
    case "calmaria":
      break;
  }
}
