import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  aberturas,
  aplicarAcao,
  type Acao,
  caminhoAte,
  casasAlcancaveis,
  criarPartida,
  type EstadoPartida,
  type Peca,
  rngComSemente,
  TAMANHO,
} from "../src/index.js";

/** Partida já na fase de ações, para testar deslocamento e movimento sem o dado. */
const partida = (jogadores = ["a"], semente = 1): EstadoPartida => ({
  ...criarPartida({ jogadores }, rngComSemente(semente)),
  fase: "acoes",
});

function aplicar(estado: EstadoPartida, acao: Acao, jogador = "a"): EstadoPartida {
  const r = aplicarAcao(estado, jogador, acao);
  if (!r.ok) assert.fail(r.erro);
  return r.estado;
}

/** Monta um tabuleiro só de peças "I" na rotação dada, para testar caminhos à mão. */
function tabuleiroDe(rotacao: 0 | 1): Peca[][] {
  let id = 1;
  return Array.from({ length: TAMANHO }, () =>
    Array.from({ length: TAMANHO }, () => ({
      id: id++,
      forma: "I" as const,
      rotacao,
      fixa: false,
    })),
  );
}

describe("criação", () => {
  it("monta 49 peças no tabuleiro e uma extra, com ids únicos", () => {
    const e = partida();
    const ids = [...e.tabuleiro.flat(), e.pecaExtra].map((p) => p.id);
    assert.equal(ids.length, 50);
    assert.equal(new Set(ids).size, 50);
    assert.equal(e.tabuleiro.flat().filter((p) => p.fixa).length, 16);
  });

  it("é reproduzível com a mesma semente", () => {
    assert.deepEqual(partida(["a"], 7), partida(["a"], 7));
  });

  it("põe cada jogador num canto", () => {
    const e = partida(["a", "b", "c", "d"]);
    assert.deepEqual(
      e.jogadores.map((j) => j.posicao),
      [
        { linha: 0, coluna: 0 },
        { linha: 0, coluna: 6 },
        { linha: 6, coluna: 6 },
        { linha: 6, coluna: 0 },
      ],
    );
  });
});

describe("peça extra", () => {
  it("gira e mantém a forma", () => {
    const e = partida();
    const g = aplicar(e, { tipo: "girarPecaExtra", sentido: 1 });
    assert.equal(g.pecaExtra.rotacao, (e.pecaExtra.rotacao + 1) % 4);
    assert.equal(aberturas({ id: 0, forma: "L", rotacao: 1, fixa: false }), 2 | 4);
  });
});

describe("deslocamento", () => {
  it("insere a extra e a peça da outra ponta vira a nova extra", () => {
    const e = partida();
    const extra = e.pecaExtra;
    const ultima = e.tabuleiro[6]![1]!;
    const d = aplicar(e, { tipo: "deslocar", lado: "cima", indice: 1 });
    assert.equal(d.tabuleiro[0]![1]!.id, extra.id);
    assert.equal(d.tabuleiro[1]![1]!.id, e.tabuleiro[0]![1]!.id);
    assert.equal(d.pecaExtra.id, ultima.id);
  });

  it("recusa fileira fixa e um segundo deslocamento no turno", () => {
    const e = partida();
    assert.equal(aplicarAcao(e, "a", { tipo: "deslocar", lado: "cima", indice: 2 }).ok, false);
    const d = aplicar(e, { tipo: "deslocar", lado: "esquerda", indice: 3 });
    assert.equal(aplicarAcao(d, "a", { tipo: "deslocar", lado: "esquerda", indice: 3 }).ok, false);
  });

  it("leva o peão junto e dá a volta quando ele sai pela borda", () => {
    let e = partida();
    e = { ...e, jogadores: [{ id: "a", posicao: { linha: 3, coluna: 6 }, itens: [] }] };
    const d = aplicarAcao(e, "a", { tipo: "deslocar", lado: "esquerda", indice: 3 });
    assert.ok(d.ok);
    assert.deepEqual(d.estado.jogadores[0]!.posicao, { linha: 3, coluna: 0 });
    const ev = d.eventos[0];
    assert.ok(ev?.tipo === "deslocado");
    assert.deepEqual(ev.peoes, [{ jogador: "a", para: { linha: 3, coluna: 0 }, deuVolta: true }]);
  });
});

describe("movimento", () => {
  it("segue só por caminhos abertos dos dois lados", () => {
    const base = partida();
    const vertical = { ...base, tabuleiro: tabuleiroDe(0) };
    assert.equal(casasAlcancaveis(vertical, { linha: 0, coluna: 0 }).length, 6);
    assert.equal(caminhoAte(vertical, { linha: 0, coluna: 0 }, { linha: 0, coluna: 1 }), null);
    const caminho = caminhoAte(vertical, { linha: 0, coluna: 0 }, { linha: 3, coluna: 0 });
    assert.equal(caminho?.length, 3);
  });

  it("move o peão da vez e recusa jogador fora da vez", () => {
    const base = partida(["a", "b"]);
    const e = { ...base, tabuleiro: tabuleiroDe(1) };
    assert.equal(aplicarAcao(e, "b", { tipo: "encerrarTurno" }).ok, false);
    const m = aplicar(e, { tipo: "mover", destino: { linha: 0, coluna: 4 } });
    assert.deepEqual(m.jogadores[0]!.posicao, { linha: 0, coluna: 4 });
    assert.equal(
      aplicarAcao(m, "a", { tipo: "mover", destino: { linha: 0, coluna: 3 } }).ok,
      false,
    );
  });

  it("sem o limite de ações, permite mais de um movimento", () => {
    const base = criarPartida(
      { jogadores: ["a"], parametros: { limitarAcoes: false } },
      rngComSemente(1),
    );
    const e: EstadoPartida = { ...base, fase: "acoes", tabuleiro: tabuleiroDe(1) };
    const m = aplicar(aplicar(e, { tipo: "mover", destino: { linha: 0, coluna: 4 } }), {
      tipo: "mover",
      destino: { linha: 0, coluna: 2 },
    });
    assert.deepEqual(m.jogadores[0]!.posicao, { linha: 0, coluna: 2 });
  });
});

describe("turno", () => {
  it("passa a vez e libera as ações", () => {
    let e = partida(["a", "b"]);
    e = aplicar(e, { tipo: "deslocar", lado: "baixo", indice: 5 });
    e = aplicar(e, { tipo: "encerrarTurno" });
    assert.equal(e.vez, 1);
    assert.equal(e.turno, 2);
    assert.equal(e.deslocou, false);
    assert.equal(e.fase, "rolar");
  });
});
