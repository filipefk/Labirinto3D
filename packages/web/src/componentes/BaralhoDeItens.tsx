// Baralho de itens no canto inferior esquerdo: pilha de cartas com quantas faltam sair. Quando
// um item sai do baralho (um portal reabre), a carta dele aparece acima por alguns segundos. A contagem e as
// cartas acompanham a animação: só mudam quando a cena termina de mostrar o lance.
import { type Evento, ITENS } from "@labirinto/engine";
import { useEffect, useRef, useState } from "react";
import type { Lance } from "../jogo/cena";
import { useJogo } from "../jogo/partida";
import { usePrazo } from "./prazo";
import { COR_DO_CONJUNTO, COR_DO_PORTAL, DiscoDoItem, NOME_DO_CONJUNTO } from "./guia/pecasDoGuia";

const DURACAO_DA_CARTA = 5000;
const CAMADAS = 6;

type Abertura = Extract<Evento, { tipo: "portalAbriu" }>;

const aberturasDe = (lances: readonly Lance[]): Abertura[] =>
  lances.flatMap((l) => l.eventos.filter((e): e is Abertura => e.tipo === "portalAbriu"));

interface CartaVisivel {
  readonly chave: number;
  readonly abertura: Abertura;
  /** O prazo acabou com o mouse sobre as cartas: sai quando o mouse deixar o grupo. */
  readonly venceu: boolean;
}

let proximaChave = 1;

export function BaralhoDeItens() {
  const baralho = useJogo((s) => s.partida.baralhoDeItens.length);
  // Itens que já saíram no estado mas cuja animação ainda não terminou continuam na pilha.
  const pendentes = useJogo((s) => aberturasDe(s.lances).length);
  const restantes = baralho + pendentes;
  const [cartas, setCartas] = useState<readonly CartaVisivel[]>([]);
  // Mouse sobre qualquer carta segura todas: tirar uma faria as outras escorregarem para fora
  // do cursor.
  const sobre = useRef(false);

  useEffect(
    () =>
      useJogo.subscribe((s, ant) => {
        if (s.idPartida !== ant.idPartida) {
          sobre.current = false;
          setCartas([]);
          return;
        }
        const animados = ant.lances.length - s.lances.length;
        if (animados <= 0) return;
        const novas = aberturasDe(ant.lances.slice(0, animados)).map((abertura) => ({
          chave: proximaChave++,
          abertura,
          venceu: false,
        }));
        if (novas.length) setCartas((atuais) => [...atuais, ...novas]);
      }),
    [],
  );

  const vencer = (chave: number) =>
    setCartas((atuais) =>
      sobre.current
        ? atuais.map((c) => (c.chave === chave ? { ...c, venceu: true } : c))
        : atuais.filter((c) => c.chave !== chave),
    );
  const segurar = {
    onMouseEnter: () => {
      sobre.current = true;
    },
    onMouseLeave: () => {
      sobre.current = false;
      setCartas((atuais) => atuais.filter((c) => !c.venceu));
    },
  };

  return (
    <div className="pointer-events-none absolute bottom-4 left-4 flex flex-col items-start gap-3 select-none">
      {cartas.length > 0 && (
        <div className="pointer-events-auto flex items-end gap-3" {...segurar}>
          {cartas.map((c) => (
            <CartaDoItem key={c.chave} abertura={c.abertura} aoVencer={() => vencer(c.chave)} />
          ))}
        </div>
      )}
      <div
        data-ajuda="baralho"
        className="pointer-events-auto flex flex-col items-center gap-1"
        title={`Baralho de itens: ${restantes} ${restantes === 1 ? "carta" : "cartas"}`}
      >
        <div className="relative h-[94px] w-[70px]">
          {restantes === 0 ? (
            <div className="absolute inset-0 rounded-lg border-2 border-dashed border-[#454c57]" />
          ) : (
            Array.from({ length: Math.min(restantes, CAMADAS) }, (_, i) => {
              // A camada de baixo fica mais deslocada; a de cima, no lugar.
              const k = Math.min(restantes, CAMADAS) - 1 - i;
              return (
                <div
                  key={i}
                  className="verso-da-carta absolute inset-0"
                  style={{ transform: `translate(${-k * 1.5}px, ${-k * 1.5}px)` }}
                />
              );
            })
          )}
          <span className="absolute -right-2 -bottom-2 flex min-w-7 items-center justify-center rounded-full bg-accent px-1.5 text-[14px] leading-7 font-bold text-[#2a1f0a] shadow-lg">
            {restantes}
          </span>
        </div>
        <span className="text-[11px] tracking-[.06em] text-muted uppercase drop-shadow">
          {restantes === 0 ? "Baralho vazio" : "Baralho de itens"}
        </span>
      </div>
    </div>
  );
}

function CartaDoItem({ abertura, aoVencer }: { abertura: Abertura; aoVencer: () => void }) {
  // Só o relógio: quem segura a carta com o mouse é o grupo (handlers do prazo não usados).
  usePrazo(DURACAO_DA_CARTA, aoVencer);
  const item = ITENS[abertura.item]!;
  return (
    <div
      data-sem-ajuda
      className="carta-do-item flex cursor-default h-[176px] w-[128px] flex-col items-center rounded-xl border-2 bg-[#262b33] p-2.5 text-center shadow-2xl"
      style={{
        borderColor: COR_DO_CONJUNTO[item.conjunto],
      }}
    >
      <span className="text-[10.5px] tracking-[.08em] text-muted uppercase">
        {NOME_DO_CONJUNTO[item.conjunto]}
      </span>
      <span className="my-auto">
        <DiscoDoItem item={item.id} tamanho={64} comNome={false} />
      </span>
      <b className="text-[15px] leading-tight">{item.nome}</b>
      <span className="mt-1 flex items-center gap-1 text-[11px] text-muted">
        <span
          className="inline-block size-2 rounded-full"
          style={{ background: COR_DO_PORTAL[abertura.cor] }}
        />
        portal {abertura.cor}
      </span>
    </div>
  );
}
