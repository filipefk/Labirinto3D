import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  aplicarAcao,
  casasAlcancaveis,
  criarPartida,
  escolherAcaoDoRobo,
  type EstadoPartida,
  jogadorDaVez,
  rngComSemente,
} from "../src/index.js";

const partida = (jogadores = ["a"], semente = 1, limitarAcoes = true): EstadoPartida =>
  criarPartida({ jogadores, parametros: { limitarAcoes } }, rngComSemente(semente));

/** Joga só com robôs até o fim; devolve o estado final e quantas ações foram feitas. */
function jogarAteOFim(estado: EstadoPartida, limite = 20_000) {
  let acoes = 0;
  for (; acoes < limite; acoes++) {
    const acao = escolherAcaoDoRobo(estado);
    if (!acao) break;
    const r = aplicarAcao(estado, jogadorDaVez(estado).id, acao);
    if (!r.ok) assert.fail(`${JSON.stringify(acao)}: ${r.erro}`);
    estado = r.estado;
  }
  return { estado, acoes };
}

describe("robô", () => {
  it("rola o dado no começo do turno", () => {
    assert.deepEqual(escolherAcaoDoRobo(partida()), { tipo: "rolarDado" });
  });

  it("não faz nada com a partida encerrada", () => {
    assert.equal(escolherAcaoDoRobo({ ...partida(), fase: "fim" }), null);
  });

  it("anda até um portal ao alcance", () => {
    const e0: EstadoPartida = { ...partida(), fase: "acoes", deslocou: true };
    const alcance = casasAlcancaveis(e0, e0.jogadores[0]!.posicao);
    assert.ok(alcance.length > 0, "a semente precisa deixar alguma casa ao alcance");
    const destino = alcance[alcance.length - 1]!;
    const e: EstadoPartida = {
      ...e0,
      portais: [{ ...e0.portais[0]!, posicao: destino }],
    };
    assert.deepEqual(escolherAcaoDoRobo(e), { tipo: "mover", destino });
  });

  it("encerra o turno depois de deslocar e mover", () => {
    const e: EstadoPartida = { ...partida(), fase: "acoes", deslocou: true, moveu: true };
    assert.deepEqual(escolherAcaoDoRobo(e), { tipo: "encerrarTurno" });
  });

  for (const [jogadores, semente, limitar] of [
    [["a"], 3, true],
    [["a", "b", "c", "d"], 11, true],
    [["a", "b"], 5, false],
  ] as const) {
    it(`leva a partida até o fim (${jogadores.length} jogador(es), limitar = ${limitar})`, () => {
      const { estado } = jogarAteOFim(partida([...jogadores], semente, limitar));
      assert.equal(estado.fase, "fim");
    });
  }

  it("coleta itens para o grupo", () => {
    let total = 0;
    for (let s = 1; s <= 5; s++) {
      const { estado } = jogarAteOFim(partida(["a", "b"], s));
      total += estado.jogadores.reduce((n, j) => n + j.itens.length, 0);
    }
    assert.ok(total >= 20, `o robô coletou só ${total} itens em 5 partidas`);
  });
});
