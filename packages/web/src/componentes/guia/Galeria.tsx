// Galeria das peças do jogo (componentes Modal e Abas): peças do labirinto, marcadores, itens,
// faces do dado e cartas de evento. Tudo sai do engine.
import {
  CARTAS_DE_EVENTO,
  type Conjunto,
  CORES_DOS_PORTAIS,
  EVENTOS,
  FACES_DO_DADO,
  type FaceDado,
  type Forma,
  ITENS,
  PECAS_FIXAS,
  PECAS_MOVEIS,
  type Rotacao,
  TAMANHO,
} from "@labirinto/engine";
import { type ReactNode, useState } from "react";
import { Abas, Modal } from "../Modal";
import { DESTINO_DA_CARTA } from "./GuiaDeRegras";
import {
  COR_DO_CONJUNTO,
  DiscoDoItem,
  Eco,
  FaceDoDado,
  MiniPeca,
  Peao,
  PERSONAGENS,
  Portal,
} from "./pecasDoGuia";

const FORMAS: Record<Forma, { nome: string; dica: string }> = {
  L: { nome: "Curva (L)", dica: "Abre para dois lados vizinhos: o corredor faz uma curva." },
  I: { nome: "Reta (I)", dica: "Abre para dois lados opostos: o corredor segue reto." },
  T: { nome: "Bifurcação (T)", dica: "Abre para três lados: o corredor se divide." },
};
const IDS_FORMAS: readonly Forma[] = ["L", "I", "T"];
const ROTACOES: readonly Rotacao[] = [0, 1, 2, 3];

const CONJUNTOS: Record<Conjunto, string> = {
  gemas: "Gemas",
  reliquias: "Relíquias",
  criaturas: "Criaturas",
  ingredientes: "Ingredientes",
};
const IDS_CONJUNTOS: readonly Conjunto[] = ["gemas", "reliquias", "criaturas", "ingredientes"];

const fixasDa = (f: Forma) => PECAS_FIXAS.filter(([, , forma]) => forma === f).length;
const totalDeMoveis = Object.values(PECAS_MOVEIS).reduce((n, q) => n + q, 0);

function Secao({
  titulo,
  dica,
  children,
}: {
  titulo: string;
  dica: ReactNode;
  children: ReactNode;
}) {
  return (
    <section>
      <h3 className="mt-5 mb-1 text-xs tracking-[.08em] text-muted uppercase">{titulo}</h3>
      <p className="mb-3 text-[12.5px] text-muted">{dica}</p>
      {children}
    </section>
  );
}

function Item({
  desenho,
  rotulo,
  dica,
}: {
  desenho: ReactNode;
  rotulo: ReactNode;
  dica?: ReactNode;
}) {
  return (
    <div className="galeria-item flex w-[112px] flex-col items-center gap-1.5 text-center">
      <div className="flex h-[72px] items-center justify-center">{desenho}</div>
      <b className="text-[13px] leading-tight font-medium">{rotulo}</b>
      {dica && <span className="text-[11.5px] leading-snug text-muted">{dica}</span>}
    </div>
  );
}

const Grade = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-wrap gap-x-4 gap-y-5">{children}</div>
);

function PecasDoLabirinto() {
  const fixas = new Map(
    PECAS_FIXAS.map(([l, c, forma, rotacao]) => [l * TAMANHO + c, { forma, rotacao }]),
  );
  return (
    <>
      {IDS_FORMAS.map((f) => (
        <Secao
          key={f}
          titulo={`${FORMAS[f].nome} · ${PECAS_MOVEIS[f]} móveis${fixasDa(f) ? ` + ${fixasDa(f)} fixas` : ""}`}
          dica={FORMAS[f].dica}
        >
          <Grade>
            {ROTACOES.map((r) => (
              <Item
                key={r}
                desenho={<MiniPeca peca={{ forma: f, rotacao: r, fixa: false }} tamanho={64} />}
                rotulo={r === 0 ? "Móvel" : `girada ${r * 90}°`}
              />
            ))}
            {fixasDa(f) > 0 && (
              <Item
                desenho={<MiniPeca peca={{ forma: f, rotacao: 0, fixa: true }} tamanho={64} />}
                rotulo="Fixa"
                dica="paredes escuras e marca no centro"
              />
            )}
          </Grade>
        </Secao>
      ))}
      <Secao
        titulo={`Tabuleiro · ${PECAS_FIXAS.length} fixas + ${totalDeMoveis - 1} móveis + 1 extra`}
        dica="As fixas ficam sempre no mesmo lugar; as casas vazias recebem as peças móveis sorteadas."
      >
        <div
          className="inline-grid gap-0.5 rounded-lg bg-[#1b1e23] p-1.5"
          style={{ gridTemplateColumns: `repeat(${TAMANHO}, 40px)` }}
        >
          {Array.from({ length: TAMANHO * TAMANHO }, (_, k) => {
            const p = fixas.get(k);
            return p ? (
              <MiniPeca key={k} peca={{ ...p, fixa: true }} tamanho={40} />
            ) : (
              <span
                key={k}
                className="size-10 rounded-[3px] border border-dashed border-[#454c57]"
              />
            );
          })}
        </div>
      </Secao>
    </>
  );
}

function Marcadores() {
  return (
    <>
      <Secao
        titulo={`Portais · ${CORES_DOS_PORTAIS.length}`}
        dica="Cada portal guarda um item. Pare nele para coletar; depois ele pula para o eco do próximo item."
      >
        <Grade>
          {CORES_DOS_PORTAIS.map((c, i) => (
            <Item
              key={c}
              desenho={<Portal cor={c} item={i * 4 + 1} tamanho={60} />}
              rotulo={`Portal ${c}`}
            />
          ))}
        </Grade>
      </Secao>
      <Secao titulo="Ecos e goblins" dica="Os dois andam junto com a peça em que estão.">
        <Grade>
          <Item
            desenho={<Eco item={6} tamanho={56} />}
            rotulo="Eco"
            dica="onde o portal do item vai abrir"
          />
          <Item
            desenho={<Portal cor="roxo" item={11} goblin tamanho={60} />}
            rotulo="Goblin no portal"
            dica="se a cor sair de novo, ele leva o item"
          />
        </Grade>
      </Secao>
      <Secao titulo={`Peões · ${PERSONAGENS.length}`} dica="Um por jogador, começando nos cantos.">
        <Grade>
          {PERSONAGENS.map((p, i) => (
            <Item key={p} desenho={<Peao indice={i} tamanho={48} />} rotulo={p} />
          ))}
        </Grade>
      </Secao>
    </>
  );
}

function Itens() {
  return (
    <>
      {IDS_CONJUNTOS.map((c) => {
        const itens = ITENS.filter((i) => i.conjunto === c);
        return (
          <Secao
            key={c}
            titulo={`${CONJUNTOS[c]} · ${itens.length}`}
            dica={
              <>
                <span
                  className="mr-1.5 inline-block size-2.5 rounded-full align-middle"
                  style={{ background: COR_DO_CONJUNTO[c] }}
                />
                Disco desta cor.
              </>
            }
          >
            <Grade>
              {itens.map((i) => (
                <Item
                  key={i.id}
                  desenho={<DiscoDoItem item={i.id} tamanho={56} />}
                  rotulo={i.nome}
                />
              ))}
            </Grade>
          </Secao>
        );
      })}
    </>
  );
}

function significado(f: FaceDado): string {
  return f === "evento"
    ? "revela uma carta de evento"
    : `goblin no portal ${f}; se já houver, ele leva o item`;
}

function Dado() {
  return (
    <Secao
      titulo={`Dado do labirinto · ${FACES_DO_DADO.length} faces`}
      dica="Rolado no começo de cada turno. Se o portal da cor fechou, vale a próxima cor."
    >
      <Grade>
        {FACES_DO_DADO.map((f, i) => (
          <Item
            key={i}
            desenho={<FaceDoDado face={f} tamanho={60} />}
            rotulo={f === "evento" ? "Evento" : `Goblin ${f}`}
            dica={significado(f)}
          />
        ))}
      </Grade>
    </Secao>
  );
}

function Eventos() {
  return (
    <Secao
      titulo={`Cartas de evento · ${CARTAS_DE_EVENTO.length}`}
      dica="Reveladas quando o dado cai em evento."
    >
      <div className="grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-4">
        {CARTAS_DE_EVENTO.map((c) => (
          <div
            key={c}
            className="galeria-item flex flex-col gap-2 rounded-lg border border-accent/50 bg-[#2a2f37] p-3"
          >
            <b className="text-[14px] text-accent">{EVENTOS[c].nome}</b>
            <span className="flex-1 text-[13px] leading-snug">{EVENTOS[c].texto}</span>
            <span className="text-[11.5px] text-muted">
              Depois: {DESTINO_DA_CARTA[EVENTOS[c].destino]}.
            </span>
          </div>
        ))}
      </div>
    </Secao>
  );
}

type AbaGaleria = "pecas" | "marcadores" | "itens" | "dado" | "eventos";

export function Galeria({ onFechar }: { onFechar: () => void }) {
  const [aba, setAba] = useState<AbaGaleria>("pecas");
  return (
    <Modal
      titulo="🧩 Peças e dados"
      onFechar={onFechar}
      cabecalho={
        <Abas
          abas={[
            { id: "pecas", rotulo: `Labirinto (${PECAS_FIXAS.length + totalDeMoveis})` },
            { id: "marcadores", rotulo: "Portais e peões" },
            { id: "itens", rotulo: `Itens (${ITENS.length})` },
            { id: "dado", rotulo: "Dado" },
            { id: "eventos", rotulo: `Eventos (${CARTAS_DE_EVENTO.length})` },
          ]}
          ativa={aba}
          onEscolher={setAba}
        />
      }
    >
      {aba === "pecas" && <PecasDoLabirinto />}
      {aba === "marcadores" && <Marcadores />}
      {aba === "itens" && <Itens />}
      {aba === "dado" && <Dado />}
      {aba === "eventos" && <Eventos />}
    </Modal>
  );
}
