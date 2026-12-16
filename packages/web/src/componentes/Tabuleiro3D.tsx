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
import { useJogo } from "../jogo/partida";

function interacaoDe(e: EstadoPartida): Interacao {
  return {
    podeDeslocar: podeDeslocar(e),
    alcancaveis: podeMover(e) ? casasAlcancaveis(e, jogadorDaVez(e).posicao) : [],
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

    const montar = () => {
      const { partida } = jogo();
      cena.montar(partida);
      cena.definirInterativo(interacaoDe(partida));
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
      if (ativo) cena.definirInterativo(interacaoDe(jogo().partida));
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
