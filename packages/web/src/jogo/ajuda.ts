// Textos de orientação: o que é cada coisa do jogo (modo "?") e as dicas de cada fase do turno.
// Funções puras sobre o estado: nomes e regras vêm do engine, para o texto não desatualizar.

import {
  type CorPortal,
  casasAlcancaveis,
  EVENTOS,
  type EstadoPartida,
  type Forma,
  ITENS,
  jogadorDaVez,
  type Lado,
  mesmaPosicao,
  podeDeslocar,
  podeMover,
  type Posicao,
} from "@labirinto/engine";

/** O que pode ser clicado na cena no modo "?". */
export type AlvoNaCena =
  | { readonly tipo: "peca"; readonly id: number }
  | { readonly tipo: "seta"; readonly lado: Lado; readonly indice: number }
  | { readonly tipo: "portal"; readonly cor: CorPortal }
  | { readonly tipo: "goblin"; readonly cor: CorPortal }
  | { readonly tipo: "eco"; readonly item: number }
  | { readonly tipo: "peao"; readonly jogador: string };

/** Partes do painel com explicação (atributo `data-ajuda`). */
export const PARTES_DO_PAINEL = [
  "girar",
  "dado",
  "acoes",
  "turno",
  "portais",
  "itens",
  "baralho",
] as const;
export type ParteDoPainel = (typeof PARTES_DO_PAINEL)[number];

export type AlvoDeAjuda = AlvoNaCena | { readonly tipo: ParteDoPainel };

export interface Explicacao {
  readonly titulo: string;
  readonly paragrafos: readonly string[];
}

const NOME_DA_FORMA: Record<Forma, string> = {
  L: "Curva (L)",
  I: "Reta (I)",
  T: "Bifurcação (T)",
};

const NOME_DO_LADO: Record<Lado, string> = {
  cima: "de cima",
  baixo: "de baixo",
  esquerda: "da esquerda",
  direita: "da direita",
};

const nomeDoItem = (item: number) => `${ITENS[item]!.icone} ${ITENS[item]!.nome}`;

function posicaoDaPeca(e: EstadoPartida, id: number): Posicao | null {
  for (let linha = 0; linha < e.tabuleiro.length; linha++) {
    const coluna = e.tabuleiro[linha]!.findIndex((p) => p.id === id);
    if (coluna >= 0) return { linha, coluna };
  }
  return null;
}

/** Por que o deslocamento não está disponível agora; `null` quando está. */
function bloqueioDoDeslocamento(e: EstadoPartida): string | null {
  if (e.fase === "fim") return "A partida acabou.";
  if (e.fase === "rolar") return "Agora não: role o dado primeiro.";
  if (!podeDeslocar(e)) return "O deslocamento deste turno já foi feito.";
  return null;
}

function explicarPeca(e: EstadoPartida, id: number): Explicacao {
  if (id === e.pecaExtra.id) {
    return {
      titulo: `Peça extra · ${NOME_DA_FORMA[e.pecaExtra.forma]}`,
      paragrafos: [
        "Fica fora do tabuleiro. Passe o mouse numa seta dourada para levá-la até ali, gire com Q/E (ou botão direito sobre ela) e clique nela para empurrar a fileira.",
        "A peça que sai do outro lado vira a nova peça extra.",
        bloqueioDoDeslocamento(e) ?? "Você pode deslocar neste turno.",
      ],
    };
  }
  const pos = posicaoDaPeca(e, id);
  const peca = pos && e.tabuleiro[pos.linha]![pos.coluna]!;
  if (!pos || !peca) return { titulo: "Peça", paragrafos: [] };

  const paragrafos: string[] = [];
  if (peca.fixa) {
    paragrafos.push(
      "Peça fixa: paredes escuras e uma marca no centro. Nunca sai do lugar; as fileiras móveis passam ao lado dela.",
    );
  } else {
    const fileiras = [
      pos.linha % 2 === 1 ? `a linha ${pos.linha + 1}` : null,
      pos.coluna % 2 === 1 ? `a coluna ${pos.coluna + 1}` : null,
    ].filter(Boolean);
    paragrafos.push(
      `Peça móvel: anda quando a peça extra empurra ${fileiras.join(" ou ")}. Se for empurrada para fora, vira a peça extra.`,
    );
  }

  if (podeMover(e)) {
    const daVez = jogadorDaVez(e);
    if (mesmaPosicao(daVez.posicao, pos)) {
      paragrafos.push(`${daVez.id} está nesta casa.`);
    } else if (casasAlcancaveis(e, daVez.posicao).some((c) => mesmaPosicao(c, pos))) {
      paragrafos.push(
        `${daVez.id} alcança esta casa: clique nela (fora do modo ajuda) para andar.`,
      );
    } else {
      paragrafos.push(
        `${daVez.id} não tem caminho até aqui agora. Desloque o labirinto para abrir um.`,
      );
    }
  }

  const portal = e.portais.find((p) => mesmaPosicao(p.posicao, pos));
  if (portal) paragrafos.push(`Aqui está o portal ${portal.cor}, com ${nomeDoItem(portal.item)}.`);
  const eco = e.ecos.find((x) => mesmaPosicao(x.posicao, pos));
  if (eco) paragrafos.push(`Aqui está o eco de ${nomeDoItem(eco.item)}.`);

  return { titulo: NOME_DA_FORMA[peca.forma], paragrafos };
}

function explicarPortal(e: EstadoPartida, cor: CorPortal): Explicacao {
  const p = e.portais.find((x) => x.cor === cor);
  if (!p) {
    return {
      titulo: `Portal ${cor}`,
      paragrafos: ["Fechado: acabaram os itens do baralho para este portal."],
    };
  }
  return {
    titulo: `Portal ${cor} · ${nomeDoItem(p.item)}`,
    paragrafos: [
      "Termine o movimento de um peão nesta casa para coletar o item. O portal então pula para o eco do próximo item do baralho.",
      p.goblin
        ? `Há um goblin aqui. Se o dado sortear ${cor} de novo, ele leva o item. Chegue antes e espante o goblin.`
        : `Quando o dado sortear ${cor}, um goblin aparece aqui. Na vez seguinte em que a cor sair, ele leva o item.`,
    ],
  };
}

function explicarAcoes(e: EstadoPartida): Explicacao {
  const limitado = e.parametros.limitarAcoes;
  const paragrafos = [
    limitado
      ? "Depois do dado, cada turno tem um deslocamento (empurrar uma fileira com a peça extra) e um movimento (andar com o peão), em qualquer ordem. Os dois são opcionais."
      : "Depois do dado, você pode deslocar e mover quantas vezes quiser neste turno.",
  ];
  if (e.deslocamentosExtras > 0)
    paragrafos.push("Um evento deu um deslocamento extra neste turno.");
  if (e.movimentosExtras > 0) paragrafos.push("Um evento deu um movimento extra neste turno.");
  return { titulo: "Ações do turno", paragrafos };
}

export function explicar(alvo: AlvoDeAjuda, e: EstadoPartida): Explicacao {
  switch (alvo.tipo) {
    case "peca":
      return explicarPeca(e, alvo.id);
    case "seta":
      return {
        titulo: `Seta ${NOME_DO_LADO[alvo.lado]} · ${alvo.lado === "cima" || alvo.lado === "baixo" ? "coluna" : "linha"} ${alvo.indice + 1}`,
        paragrafos: [
          "Entrada de uma fileira móvel. A peça extra entra por aqui, empurra a fileira inteira e a peça da outra ponta sai.",
          "Peões, portais e ecos que saem pela ponta dão a volta e reaparecem na peça que acabou de entrar.",
          bloqueioDoDeslocamento(e) ?? "Disponível: aponte a seta e clique na peça extra.",
        ],
      };
    case "portal":
      return explicarPortal(e, alvo.cor);
    case "goblin":
      return {
        titulo: `Goblin saqueador · portal ${alvo.cor}`,
        paragrafos: [
          `Se o dado sortear ${alvo.cor} outra vez, ele foge com o item do portal e o item conta para os goblins.`,
          "Para espantá-lo, termine o movimento de um peão neste portal: você fica com o item.",
        ],
      };
    case "eco": {
      const fila = e.baralhoDeItens.indexOf(alvo.item);
      return {
        titulo: `Eco · ${nomeDoItem(alvo.item)}`,
        paragrafos: [
          "Marca onde o portal deste item vai se abrir quando ele sair do baralho. O eco anda junto com a peça em que está.",
          fila === 0
            ? "É o próximo item do baralho: o próximo portal a ser coletado reaparece aqui."
            : fila > 0
              ? `Faltam ${fila} itens antes dele no baralho.`
              : "",
        ].filter(Boolean),
      };
    }
    case "peao": {
      const j = e.jogadores.find((x) => x.id === alvo.jogador);
      const daVez = jogadorDaVez(e).id === alvo.jogador;
      return {
        titulo: `Peão ${alvo.jogador}`,
        paragrafos: [
          `${j?.itens.length ?? 0} itens coletados${j && j.itens.length ? `: ${j.itens.map((i) => ITENS[i]!.icone).join(" ")}` : ""}.`,
          daVez
            ? "É a vez deste peão. Casas iluminadas mostram até onde ele anda neste turno."
            : "Espera a vez. Se a fileira dele for empurrada, ele vai junto com a peça.",
          "A expedição é cooperativa: todos juntos contra os goblins.",
        ],
      };
    }
    case "girar":
      return {
        titulo: "Girar a peça extra",
        paragrafos: [
          "Gira a peça extra um quarto de volta antes de empurrá-la. Atalhos: Q (anti-horário), E (horário) ou botão direito sobre a peça.",
        ],
      };
    case "dado":
      return {
        titulo: "Dado do labirinto",
        paragrafos: [
          "Lançado no começo de cada turno. Tem uma face de cada cor de portal e duas de evento.",
          "Cor: um goblin aparece no portal daquela cor; se já houver um, ele leva o item.",
          `Evento: revela uma carta (${Object.values(EVENTOS)
            .map((x) => x.nome)
            .join(", ")}).`,
        ],
      };
    case "acoes":
      return explicarAcoes(e);
    case "turno":
      return {
        titulo: "Rolar o dado / encerrar o turno",
        paragrafos: [
          "Todo turno começa com o dado. Depois das ações, encerre para passar a vez. Atalho: Espaço.",
        ],
      };
    case "portais":
      return {
        titulo: "Portais",
        paragrafos: [
          "Cada portal guarda um item. Colete-os antes dos goblins. Quando acabam os itens do baralho, os portais vão fechando; a partida termina quando o último fecha.",
        ],
      };
    case "baralho": {
      const n = e.baralhoDeItens.length;
      return {
        titulo: `Baralho de itens · ${n} ${n === 1 ? "carta" : "cartas"}`,
        paragrafos: [
          "Itens que ainda vão aparecer. Sempre que um portal é coletado (por um peão ou por um goblin), a carta de cima sai e o portal pula para o eco desse item.",
          n === 0
            ? "O baralho acabou: cada portal coletado agora fecha. A partida termina quando o último fechar."
            : `Quando ele acabar, os portais coletados passam a fechar.`,
        ],
      };
    }
    case "itens":
      return {
        titulo: "Itens coletados",
        paragrafos: [
          "Quanto cada peão já coletou e quanto os goblins levaram. No fim da expedição, conta-se o total do grupo contra o dos goblins.",
        ],
      };
  }
}

// ---------- Dicas por fase ----------

export interface Dica {
  readonly chave: string;
  readonly texto: string;
}

export const DICAS: Readonly<Record<string, string>> = {
  rolar:
    "Comece o turno rolando o dado (botão ou Espaço). Ele chama um goblin para um portal ou revela um evento.",
  evento:
    "Saiu evento: a carta revelada aparece no alto da tela e fica registrada em Acontecimentos, no painel.",
  goblin:
    "Um goblin chegou a um portal. Se a cor dele sair de novo no dado, ele leva o item. Corra para lá!",
  deslocar:
    "Passe o mouse numa seta dourada: a peça extra vai até ela. Gire com Q/E e clique na peça para empurrar a fileira e abrir caminhos.",
  mover:
    "Casas iluminadas são as que o peão alcança. Clique numa para andar; terminar num portal coleta o item.",
  encerrar: "Ações do turno feitas. Encerre o turno para passar a vez (Espaço).",
};

/** A dica que vale para o estado atual, ignorando as já vistas. */
export function dicaDoMomento(e: EstadoPartida, vistas: ReadonlySet<string>): Dica | null {
  if (e.fase === "fim") return null;
  const candidatas: string[] = [];
  if (e.fase === "rolar") candidatas.push("rolar");
  else {
    if (e.dado === "evento") candidatas.push("evento");
    if (e.portais.some((p) => p.goblin)) candidatas.push("goblin");
    if (podeDeslocar(e) && !e.deslocou) candidatas.push("deslocar");
    if (podeMover(e) && !e.moveu) candidatas.push("mover");
    if (!podeDeslocar(e) && !podeMover(e)) candidatas.push("encerrar");
  }
  const chave = candidatas.find((c) => !vistas.has(c));
  return chave ? { chave, texto: DICAS[chave]! } : null;
}
