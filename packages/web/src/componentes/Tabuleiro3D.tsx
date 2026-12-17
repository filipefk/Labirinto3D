import { useEffect, useRef } from "react";
import {
  casasAlcancaveis,
  type EstadoPartida,
  jogadorDaVez,
  podeDeslocar,
  podeMover,
} from "@labirinto/engine";
import { CenaTabuleiro, type Interacao } from "../jogo/cena";
import { useGuia } from "../jogo/guia";
import { ehVezDoRobo, useJogo } from "../jogo/partida";

/** Na vez de um robô, ninguém mexe no tabuleiro: só se assiste. */
function interacaoDe(e: EstadoPartida, robo: boolean): Interacao {
  return {
    podeDeslocar: !robo && podeDeslocar(e),
    alcancaveis: !robo && podeMover(e) ? casasAlcancaveis(e, jogadorDaVez(e).posicao) : [],
  };
}

/** Liga a cena Three.js ao estado: redesenha em partida nova e anima os lances em fila. */
export function Tabuleiro3D() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const jogo = useJogo.getState;
    const cena = new CenaTabuleiro(host.current!, {
      aoDeslocar: (lado, indice) => jogo().despachar({ tipo: "deslocar", lado, indice }),
      aoMover: (destino) => jogo().despachar({ tipo: "mover", destino }),
      aoGirar: () => jogo().despachar({ tipo: "girarPecaExtra", sentido: 1 }),
      aoInspecionar: (alvo, x, y) => useGuia.getState().mostrar(alvo && { alvo, x, y }),
    });
    cena.definirModoAjuda(useGuia.getState().modoAjuda);
    let ativo = true;
    let tocando = false;

    const interacao = () => interacaoDe(jogo().partida, ehVezDoRobo(jogo()));
    const montar = () => {
      const { partida, opcoes } = jogo();
      cena.montar(
        partida,
        opcoes.participantes.map((p) => p.personagem),
      );
      cena.definirInterativo(interacao());
    };
    const tocar = async () => {
      if (tocando) return;
      tocando = true;
      while (ativo && jogo().lances.length > 0) {
        const idPartida = jogo().idPartida;
        const lances = jogo().lances;
        for (const l of lances) await cena.animar(l);
        if (!ativo || jogo().idPartida !== idPartida) break;
        jogo().lancesAnimados(lances.length);
      }
      tocando = false;
      if (ativo) cena.definirInterativo(interacao());
    };

    montar();
    const parar = useJogo.subscribe((s, ant) => {
      if (s.idPartida !== ant.idPartida) montar();
      else if (s.lances !== ant.lances && s.lances.length > 0) void tocar();
    });
    const pararGuia = useGuia.subscribe((s, ant) => {
      if (s.modoAjuda !== ant.modoAjuda) cena.definirModoAjuda(s.modoAjuda);
    });
    return () => {
      ativo = false;
      parar();
      pararGuia();
      cena.destruir();
    };
  }, []);

  return <div ref={host} className="absolute inset-0" />;
}
