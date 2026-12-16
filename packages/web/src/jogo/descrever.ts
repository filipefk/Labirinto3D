// Textos do registro da partida, a partir dos eventos do engine.

import { type EstadoPartida, type Evento, EVENTOS, ITENS } from "@labirinto/engine";

const nomeDoItem = (item: number) => `${ITENS[item]!.icone} ${ITENS[item]!.nome}`;

export function descreverEvento(ev: Evento, estado: EstadoPartida): string | null {
  switch (ev.tipo) {
    case "dadoRolado":
      return ev.face === "evento" ? "Dado: evento!" : `Dado: goblin ${ev.face}.`;
    case "cartaRevelada":
      return `Evento “${EVENTOS[ev.carta].nome}”: ${EVENTOS[ev.carta].texto}`;
    case "goblinApareceu":
      return `Um goblin chegou ao portal ${ev.cor}.`;
    case "itemColetado":
      if (ev.por.tipo === "goblin")
        return `O goblin levou ${nomeDoItem(ev.item)} do portal ${ev.cor}!`;
      return `${ev.por.id} coletou ${nomeDoItem(ev.item)}${ev.goblinNocauteado ? " e espantou o goblin" : ""}.`;
    case "portalAbriu":
      return `O portal ${ev.cor} reapareceu com ${nomeDoItem(ev.item)}.`;
    case "portalFechou":
      return `O portal ${ev.cor} se fechou: acabaram os itens do baralho.`;
    case "acaoExtra":
      return ev.acao === "deslocar"
        ? "Deslocamento extra neste turno."
        : "Movimento extra neste turno.";
    case "deslocado":
      return ev.porEvento ? "O labirinto se deslocou sozinho." : null;
    case "turnoEncerrado":
      return estado.jogadores.length > 1 ? `Vez de ${estado.jogadores[ev.vez]!.id}.` : null;
    case "partidaEncerrada":
      return `Fim da expedição: o grupo coletou ${ev.itensDoGrupo} itens e os goblins, ${ev.itensDosGoblins}.`;
    case "pecaExtraGirada":
    case "movido":
      return null;
  }
}
