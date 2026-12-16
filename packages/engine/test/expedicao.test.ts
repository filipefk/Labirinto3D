import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  type Acao,
  aplicarAcao,
  ativarGoblin,
  criarPartida,
  type EstadoPartida,
  type Evento,
  type Peca,
  type Rascunho,
  rngComSemente,
  rolarDado,
  TAMANHO,
} from "../src/index.js";

const criar = (jogadores = ["a"], semente = 1) =>
  criarPartida({ jogadores }, rngComSemente(semente));

/** Tabuleiro só de corredores horizontais: da casa (0,0) dá para andar a linha 0 inteira. */
function corredores(): Peca[][] {
  let id = 1;
  return Array.from({ length: TAMANHO }, () =>
    Array.from({ length: TAMANHO }, () => ({
      id: id++,
      forma: "I" as const,
      rotacao: 1 as const,
      fixa: false,
    })),
  );
}

/**
 * Cenário controlado: um portal amarelo na casa (0,3) com o item 0, ecos dos itens 1 e 2 em
 * (0,5) e (2,2), baralho [1, 2] e fase de ações.
 */
function cenario(mudancas: Partial<EstadoPartida> = {}): EstadoPartida {
  return {
    ...criar(),
    tabuleiro: corredores(),
    fase: "acoes",
    portais: [{ cor: "amarelo", item: 0, posicao: { linha: 0, coluna: 3 }, goblin: false }],
    ecos: [
      { item: 1, posicao: { linha: 0, coluna: 5 } },
      { item: 2, posicao: { linha: 2, coluna: 2 } },
    ],
    baralhoDeItens: [1, 2],
    ...mudancas,
  };
}

function aplicar(estado: EstadoPartida, acao: Acao, jogador = "a") {
  const r = aplicarAcao(estado, jogador, acao);
  if (!r.ok) assert.fail(r.erro);
  return r;
}

const rascunho = (estado: EstadoPartida, valor = 0): Rascunho => ({
  estado,
  eventos: [],
  rng: () => valor,
});

const tipos = (eventos: readonly Evento[]) => eventos.map((e) => e.tipo);

describe("preparação da expedição", () => {
  it("abre 4 portais de cores diferentes e deixa 12 ecos e 12 itens no baralho", () => {
    const e = criar();
    assert.deepEqual(
      e.portais.map((p) => p.cor),
      ["amarelo", "vermelho", "roxo", "azul"],
    );
    assert.equal(e.ecos.length, 12);
    assert.equal(e.baralhoDeItens.length, 12);
    const itens = [...e.portais.map((p) => p.item), ...e.ecos.map((x) => x.item)];
    assert.equal(new Set(itens).size, 16);
    const casas = [...e.portais, ...e.ecos].map((m) => `${m.posicao.linha},${m.posicao.coluna}`);
    assert.equal(new Set(casas).size, 16, "uma casa nunca tem dois marcadores");
    assert.equal(e.fase, "rolar");
  });
});

describe("dado do labirinto", () => {
  it("é obrigatório antes das ações e só vale uma vez por turno", () => {
    const e = criar();
    assert.equal(aplicarAcao(e, "a", { tipo: "deslocar", lado: "cima", indice: 1 }).ok, false);
    assert.equal(aplicarAcao(e, "a", { tipo: "encerrarTurno" }).ok, false);
    const r = aplicar(e, { tipo: "rolarDado" });
    assert.equal(r.estado.fase, "acoes");
    assert.equal(r.eventos[0]?.tipo, "dadoRolado");
    assert.equal(aplicarAcao(r.estado, "a", { tipo: "rolarDado" }).ok, false);
  });

  it("é reproduzível: a semente segue no estado", () => {
    const a = aplicar(criar(["a"], 9), { tipo: "rolarDado" });
    const b = aplicar(criar(["a"], 9), { tipo: "rolarDado" });
    assert.deepEqual(a.eventos, b.eventos);
    assert.notEqual(a.estado.semente, criar(["a"], 9).semente);
  });

  it("face de evento revela a carta do topo e a manda ao destino dela", () => {
    const e = cenario({ fase: "rolar", baralhoDeEventos: ["calmaria", "ventania"] });
    // 0.9 cai na última face (evento).
    const r = rascunho(e, 0.9);
    rolarDado(r);
    assert.deepEqual(tipos(r.eventos), ["dadoRolado", "cartaRevelada"]);
    assert.deepEqual(r.estado.baralhoDeEventos, ["ventania"], "calmaria sai do jogo");
  });

  it("ventania dá um deslocamento a mais no turno", () => {
    const r = rascunho(cenario({ fase: "rolar", baralhoDeEventos: ["ventania"] }), 0.9);
    rolarDado(r);
    let e = r.estado;
    assert.equal(e.deslocamentosExtras, 1);
    e = aplicar(e, { tipo: "deslocar", lado: "cima", indice: 1 }).estado;
    e = aplicar(e, { tipo: "deslocar", lado: "cima", indice: 1 }).estado;
    assert.equal(e.deslocamentosExtras, 0);
    assert.equal(aplicarAcao(e, "a", { tipo: "deslocar", lado: "cima", indice: 1 }).ok, false);
  });
});

describe("goblins saqueadores", () => {
  it("aparecem no portal da cor e, ativados de novo, levam o item", () => {
    const r = rascunho(cenario());
    ativarGoblin(r, "amarelo");
    assert.equal(r.estado.portais[0]!.goblin, true);
    ativarGoblin(r, "amarelo");
    assert.deepEqual(r.estado.itensDosGoblins, [0]);
    assert.deepEqual(tipos(r.eventos), ["goblinApareceu", "itemColetado", "portalAbriu"]);
    const portal = r.estado.portais[0]!;
    assert.deepEqual(portal, {
      cor: "amarelo",
      item: 1,
      posicao: { linha: 0, coluna: 5 },
      goblin: false,
    });
    assert.ok(!r.estado.ecos.some((x) => x.item === 1), "o eco do item vira portal");
  });

  it("sem o portal da cor, vale a próxima cor do quadro", () => {
    const r = rascunho(cenario());
    ativarGoblin(r, "vermelho");
    assert.deepEqual(r.eventos[0], {
      tipo: "goblinApareceu",
      cor: "amarelo",
      posicao: { linha: 0, coluna: 3 },
    });
  });
});

describe("coleta de itens", () => {
  it("terminar o movimento num portal coleta o item e espanta o goblin", () => {
    const e = cenario({
      portais: [{ cor: "amarelo", item: 0, posicao: { linha: 0, coluna: 3 }, goblin: true }],
    });
    const r = aplicar(e, { tipo: "mover", destino: { linha: 0, coluna: 3 } });
    assert.deepEqual(r.estado.jogadores[0]!.itens, [0]);
    const coleta = r.eventos.find((x) => x.tipo === "itemColetado");
    assert.ok(coleta?.tipo === "itemColetado" && coleta.goblinNocauteado);
    assert.deepEqual(r.estado.portais[0]!.posicao, { linha: 0, coluna: 5 });
  });

  it("passar pelo portal sem parar não coleta", () => {
    const r = aplicar(cenario(), { tipo: "mover", destino: { linha: 0, coluna: 4 } });
    assert.deepEqual(r.estado.jogadores[0]!.itens, []);
  });

  it("portal que se abre na casa de um jogador é coletado na hora", () => {
    const base = cenario();
    const e: EstadoPartida = {
      ...base,
      jogadores: [...base.jogadores, { id: "b", posicao: { linha: 0, coluna: 5 }, itens: [] }],
    };
    const r = aplicar(e, { tipo: "mover", destino: { linha: 0, coluna: 3 } });
    assert.deepEqual(r.estado.jogadores[0]!.itens, [0]);
    assert.deepEqual(r.estado.jogadores[1]!.itens, [1]);
    assert.equal(r.estado.portais[0]!.item, 2);
  });

  it("com o baralho vazio o portal fecha; o último item encerra a partida", () => {
    const e = cenario({ baralhoDeItens: [], ecos: [] });
    const r = aplicar(e, { tipo: "mover", destino: { linha: 0, coluna: 3 } });
    assert.deepEqual(tipos(r.eventos), [
      "movido",
      "itemColetado",
      "portalFechou",
      "partidaEncerrada",
    ]);
    assert.equal(r.estado.fase, "fim");
    assert.equal(aplicarAcao(r.estado, "a", { tipo: "encerrarTurno" }).ok, false);
  });
});

describe("deslocamento com marcadores", () => {
  it("leva ecos e portais junto, e os da peça que sai voltam pelo outro lado", () => {
    const e = cenario({
      portais: [{ cor: "azul", item: 0, posicao: { linha: 3, coluna: 6 }, goblin: true }],
      ecos: [{ item: 1, posicao: { linha: 3, coluna: 2 } }],
    });
    const r = aplicar(e, { tipo: "deslocar", lado: "esquerda", indice: 3 });
    assert.deepEqual(r.estado.portais[0]!.posicao, { linha: 3, coluna: 0 });
    assert.equal(r.estado.portais[0]!.goblin, true);
    assert.deepEqual(r.estado.ecos[0]!.posicao, { linha: 3, coluna: 3 });
    const ev = r.eventos[0];
    assert.ok(ev?.tipo === "deslocado");
    assert.equal(ev.marcadores.length, 2);
  });
});
