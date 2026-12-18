// Guia de regras do jogo: seções com índice lateral (NavegacaoGuia), desenhos das peças e
// exemplos. Números e nomes vêm do engine (itens, eventos, peças, cores) e o limite de ações
// vem dos parâmetros da partida, para o texto acompanhar as regras.
import {
  CARTAS_DE_EVENTO,
  CORES_DOS_PORTAIS,
  type DestinoDaCarta,
  ENTRADAS,
  EVENTOS,
  FACES_DO_DADO,
  ITENS,
  MAX_JOGADORES,
  type Parametros,
  PECAS_FIXAS,
  PECAS_MOVEIS,
  TAMANHO,
} from "@labirinto/engine";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Modal } from "../Modal";
import {
  Caixa,
  CORES_DOS_PEOES,
  RostoGoblin,
  DiscoDoItem,
  Eco,
  FaceDoDado,
  Fluxo,
  MiniPeca,
  NavegacaoGuia,
  Peao,
  PERSONAGENS,
  Portal,
  type SecaoDoGuia,
} from "./pecasDoGuia";

const MOVEIS = Object.values(PECAS_MOVEIS).reduce((n, q) => n + q, 0);
const FILEIRAS = ENTRADAS.map((i) => i + 1).join(", ");
const FACES_DE_EVENTO = FACES_DO_DADO.filter((f) => f === "evento").length;

export const DESTINO_DA_CARTA: Record<DestinoDaCarta, string> = {
  fundo: "volta para o fundo do baralho",
  embaralhar: "é embaralhada de volta",
  descartar: "sai do jogo",
};

// --- Seções --------------------------------------------------------------------------------------

function Resumo() {
  return (
    <>
      <p>
        Labirinto 3D é uma <b>expedição cooperativa</b> para <b>1 a {MAX_JOGADORES} jogadores</b>.
        Juntos, vocês andam por um labirinto que se mexe para coletar os <b>{ITENS.length} itens</b>{" "}
        que aparecem nos portais, antes que os <b>goblins</b> os levem.
      </p>
      <Fluxo
        passos={[
          { simbolo: "🎲", titulo: "Dado", dica: "chama goblins ou revela eventos" },
          { simbolo: "🧱", titulo: "Deslocar", dica: "empurre uma fileira do labirinto" },
          { simbolo: "🚶", titulo: "Mover", dica: "ande pelos corredores abertos" },
          { simbolo: "💎", titulo: "Coletar", dica: "pare num portal e pegue o item" },
        ]}
        setas
      />
      <p>
        A partida acaba quando sai o último item. No fim, compara-se o que o grupo coletou com o que
        os goblins levaram.
      </p>
    </>
  );
}

function Componentes() {
  return (
    <>
      <div className="ilustracao">
        <MiniPeca peca={{ forma: "L", rotacao: 0, fixa: false }} />
        <MiniPeca peca={{ forma: "I", rotacao: 0, fixa: false }} />
        <MiniPeca peca={{ forma: "T", rotacao: 0, fixa: false }} />
        <MiniPeca peca={{ forma: "T", rotacao: 0, fixa: true }} />
        <span>
          <b>{PECAS_FIXAS.length + MOVEIS} peças de labirinto</b>: {PECAS_FIXAS.length} fixas
          (escuras) e {MOVEIS} móveis, uma delas a <b>peça extra</b>.
        </span>
      </div>
      <div className="ilustracao">
        {CORES_DOS_PORTAIS.map((c, i) => (
          <Portal key={c} cor={c} item={i * 4} />
        ))}
        <span>
          <b>{CORES_DOS_PORTAIS.length} portais</b>, um de cada cor, cada um com um item.
        </span>
      </div>
      <div className="ilustracao">
        <Eco item={9} />
        <Eco item={14} />
        <span>
          <b>Ecos</b>: marcam onde o portal de cada item vai se abrir.
        </span>
        <span className="text-[30px]">
          <RostoGoblin />
        </span>
        <span>
          <b>Goblins</b> saqueadores.
        </span>
      </div>
      <div className="ilustracao">
        {PERSONAGENS.map((p, i) => (
          <Peao key={p} indice={i} />
        ))}
        <span>
          <b>{MAX_JOGADORES} peões</b>: {PERSONAGENS.join(", ").toLowerCase()}.
        </span>
        {FACES_DO_DADO.slice(0, 5).map((f, i) => (
          <FaceDoDado key={i} face={f} tamanho={34} />
        ))}
        <span>
          <b>Dado do labirinto</b> e {CARTAS_DE_EVENTO.length} <b>cartas de evento</b>.
        </span>
      </div>
      <p className="dica">Veja todas as peças, itens e faces no botão 🧩 do painel.</p>
    </>
  );
}

function Labirinto() {
  return (
    <>
      <p>
        O tabuleiro tem {TAMANHO} × {TAMANHO} casas. As peças fixas ficam nas linhas e colunas pares
        e nunca saem do lugar. As <b>linhas e colunas {FILEIRAS}</b> são móveis: a peça extra entra
        por elas e as empurra.
      </p>
      <div className="ilustracao">
        <MiniPeca peca={{ forma: "L", rotacao: 0, fixa: false }} />
        <span>
          <b>Curva</b>: abre para dois lados vizinhos.
        </span>
        <MiniPeca peca={{ forma: "I", rotacao: 0, fixa: false }} />
        <span>
          <b>Reta</b>: abre para lados opostos.
        </span>
        <MiniPeca peca={{ forma: "T", rotacao: 0, fixa: false }} />
        <span>
          <b>Bifurcação</b>: abre para três lados.
        </span>
      </div>
      <p>
        Dá para passar de uma casa para a vizinha quando <b>as duas</b> estão abertas uma para a
        outra.
      </p>
      <div className="ilustracao">
        <MiniPeca peca={{ forma: "I", rotacao: 1, fixa: false }} />
        <MiniPeca peca={{ forma: "T", rotacao: 0, fixa: false }} />
        <span className="text-[#7fd18b]">✓ passa</span>
        <span className="w-6" />
        <MiniPeca peca={{ forma: "I", rotacao: 1, fixa: false }} />
        <MiniPeca peca={{ forma: "L", rotacao: 0, fixa: false }} />
        <span className="text-[#e57a6e]">✗ parede</span>
      </div>
    </>
  );
}

function Preparacao() {
  return (
    <>
      <ul>
        <li>As peças móveis são sorteadas e giradas ao acaso; uma sobra como peça extra.</li>
        <li>Cada peão começa num canto do tabuleiro.</li>
        <li>
          Cada item ganha um <b>eco</b> numa casa sorteada. Os {CORES_DOS_PORTAIS.length} primeiros
          itens do baralho abrem os portais nas casas dos seus ecos.
        </li>
        <li>O baralho de eventos é embaralhado.</li>
      </ul>
      <div className="ilustracao">
        {CORES_DOS_PEOES.map((_, i) => (
          <Peao key={i} indice={i} tamanho={26} />
        ))}
        <span className="dica">Vermelho, azul, verde e amarelo, nos cantos, nessa ordem.</span>
      </div>
    </>
  );
}

function Turno({ parametros }: { parametros: Parametros }) {
  return (
    <>
      <Fluxo
        passos={[
          { simbolo: "1", titulo: "Rolar o dado", dica: "obrigatório" },
          {
            simbolo: "2",
            titulo: "Ações",
            dica: parametros.limitarAcoes
              ? "até 1 deslocamento e 1 movimento, em qualquer ordem"
              : "deslocar e mover à vontade",
          },
          { simbolo: "3", titulo: "Encerrar", dica: "a vez passa ao próximo" },
        ]}
        setas
      />
      <p>
        As ações são opcionais: dá para só deslocar, só mover ou nenhum dos dois.
        {parametros.limitarAcoes
          ? " Eventos podem dar um deslocamento ou movimento a mais."
          : " Nesta partida as ações não têm limite (opção do painel)."}
      </p>
    </>
  );
}

function DadoEGoblins() {
  return (
    <>
      <div className="ilustracao">
        {FACES_DO_DADO.map((f, i) => (
          <FaceDoDado key={i} face={f} tamanho={40} />
        ))}
        <span>Uma face de cada cor e {FACES_DE_EVENTO} de evento.</span>
      </div>
      <ul>
        <li>
          <b>Cor sem goblin</b>: um goblin aparece no portal dessa cor.
        </li>
        <li>
          <b>Cor com goblin</b>: o goblin foge com o item, que conta para os goblins. O portal pula
          para o próximo item.
        </li>
        <li>
          <b>Portal fechado</b>: vale a próxima cor da ordem {CORES_DOS_PORTAIS.join(" → ")}.
        </li>
        <li>
          <b>Evento</b>: revela a carta de cima do baralho de eventos.
        </li>
      </ul>
      <Caixa tipo="ex" titulo="Exemplo">
        <div className="ilustracao my-1">
          <FaceDoDado face="vermelho" tamanho={34} />
          <span>→</span>
          <Portal cor="vermelho" item={5} goblin tamanho={48} />
          <span>
            Saiu vermelho e o goblin chega ao portal. Se vermelho sair de novo antes de alguém
            chegar lá, ele leva o {ITENS[5]!.icone} {ITENS[5]!.nome}.
          </span>
        </div>
      </Caixa>
    </>
  );
}

function Deslocar() {
  return (
    <>
      <p>
        Gire a peça extra como quiser e empurre-a por uma das <b>setas douradas</b>, na ponta de uma
        fileira móvel. A fileira inteira anda uma casa e a peça da outra ponta sai: ela é a nova
        peça extra.
      </p>
      <div className="ilustracao">
        <MiniPeca peca={{ forma: "T", rotacao: 1, fixa: false }} destaque />
        <span className="text-[20px] text-accent">⇨</span>
        <MiniPeca peca={{ forma: "L", rotacao: 2, fixa: false }} />
        <MiniPeca peca={{ forma: "I", rotacao: 1, fixa: false }} />
        <MiniPeca peca={{ forma: "L", rotacao: 1, fixa: false }} />
        <span className="text-[20px] text-muted">⇨</span>
        <span className="dica">sai e vira a peça extra</span>
      </div>
      <Caixa tipo="note" titulo="Quem está na fileira vai junto">
        Peões, portais (com seus goblins) e ecos andam com a peça em que estão. Quem sai pela ponta
        dá a volta e reaparece na peça que acabou de entrar.
      </Caixa>
    </>
  );
}

function Mover() {
  return (
    <>
      <p>
        O peão anda quantas casas quiser, por corredores ligados. As casas iluminadas mostram até
        onde ele chega. Peões não se bloqueiam: dois podem dividir a mesma casa.
      </p>
      <div className="ilustracao">
        <Peao indice={1} />
        <span>→</span>
        <Portal cor="azul" item={10} goblin tamanho={48} />
        <span>
          Terminou o movimento num portal: coleta o item e <b>espanta o goblin</b>.
        </span>
      </div>
      <p>
        Coletado o item, o próximo sai do baralho e o portal pula para o eco dele. Se o portal abrir
        na casa de um peão, ele coleta na hora.
      </p>
      <div className="ilustracao">
        <Portal cor="amarelo" item={0} tamanho={48} />
        <span>→</span>
        <Eco item={13} />
        <span>→</span>
        <Portal cor="amarelo" item={13} tamanho={48} />
      </div>
    </>
  );
}

function Eventos() {
  return (
    <table>
      <thead>
        <tr>
          <th>Carta</th>
          <th>Efeito</th>
          <th>Depois</th>
        </tr>
      </thead>
      <tbody>
        {CARTAS_DE_EVENTO.map((c) => (
          <tr key={c}>
            <td className="font-medium whitespace-nowrap">{EVENTOS[c].nome}</td>
            <td>{EVENTOS[c].texto}</td>
            <td className="text-muted">{DESTINO_DA_CARTA[EVENTOS[c].destino]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Fim() {
  return (
    <>
      <p>
        Quando o baralho de itens acaba, cada portal coletado (pelo grupo ou pelos goblins){" "}
        <b>fecha</b> em vez de pular. A partida termina quando o último portal fecha.
      </p>
      <div className="ilustracao">
        {[0, 4, 8, 12].map((i) => (
          <DiscoDoItem key={i} item={i} />
        ))}
        <span>Placar: itens do grupo × itens dos goblins, de {ITENS.length}.</span>
      </div>
    </>
  );
}

function Comandos() {
  return (
    <table>
      <tbody>
        {[
          ["Rolar o dado / encerrar o turno", "Espaço (ou o botão do painel)"],
          ["Girar a peça extra", "Q / E, ou botão direito sobre ela"],
          ["Levar a peça extra a uma seta", "passar o mouse na seta"],
          ["Deslocar", "clicar na peça extra pousada na seta"],
          ["Recolher a peça extra", "clicar fora do labirinto"],
          ["Mover o peão", "clicar numa casa iluminada"],
          ["Câmera", "arrastar para girar, roda do mouse para zoom"],
          ["O que é isto?", "? (ou H) e clicar na peça"],
        ].map(([o, c]) => (
          <tr key={o}>
            <td>{o}</td>
            <td className="text-muted">{c}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const SECOES: readonly (SecaoDoGuia & { conteudo: (p: Parametros) => ReactNode })[] = [
  { id: "resumo", titulo: "1. A expedição em resumo", conteudo: () => <Resumo /> },
  { id: "componentes", titulo: "2. Componentes", conteudo: () => <Componentes /> },
  { id: "labirinto", titulo: "3. O labirinto", conteudo: () => <Labirinto /> },
  { id: "preparacao", titulo: "4. Preparação", conteudo: () => <Preparacao /> },
  { id: "turno", titulo: "5. O turno", conteudo: (p) => <Turno parametros={p} /> },
  { id: "dado", titulo: "6. O dado e os goblins", conteudo: () => <DadoEGoblins /> },
  { id: "deslocar", titulo: "7. Deslocar o labirinto", conteudo: () => <Deslocar /> },
  { id: "mover", titulo: "8. Mover e coletar", conteudo: () => <Mover /> },
  { id: "eventos", titulo: "9. Cartas de evento", conteudo: () => <Eventos /> },
  { id: "fim", titulo: "10. Fim da expedição", conteudo: () => <Fim /> },
  { id: "comandos", titulo: "11. Comandos", conteudo: () => <Comandos /> },
];

interface Props {
  parametros: Parametros;
  onFechar: () => void;
}

export function GuiaDeRegras({ parametros, onFechar }: Props) {
  const corpo = useRef<HTMLDivElement>(null);
  const [ativa, setAtiva] = useState<string | null>(SECOES[0]?.id ?? null);

  // A seção ativa é a última cujo topo já passou do alto do corpo (com 40px de folga).
  const atualizarAtiva = useCallback(() => {
    const el = corpo.current;
    if (!el) return;
    let atual: string | null = null;
    for (const s of el.querySelectorAll<HTMLElement>("section[data-secao]")) {
      if (s.offsetTop <= el.scrollTop + 40) atual = s.dataset.secao ?? null;
    }
    setAtiva(atual);
  }, []);
  useEffect(atualizarAtiva, [atualizarAtiva]);

  const ir = (id: string) => {
    corpo.current?.querySelector(`[data-secao="${id}"]`)?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };

  return (
    <Modal titulo="📖 Como jogar" onFechar={onFechar} corpoLivre>
      <div className="flex min-h-0 flex-1 flex-col min-[761px]:flex-row">
        <NavegacaoGuia secoes={SECOES} ativa={ativa} onIr={ir} />
        <div
          ref={corpo}
          onScroll={atualizarAtiva}
          className="guia relative min-h-0 flex-1 overflow-y-auto px-5 pt-1 pb-10 min-[761px]:px-8"
        >
          {SECOES.map((s) => (
            <section key={s.id} id={`guia-${s.id}`} data-secao={s.id}>
              <h3>{s.titulo}</h3>
              {s.conteudo(parametros)}
            </section>
          ))}
        </div>
      </div>
    </Modal>
  );
}
