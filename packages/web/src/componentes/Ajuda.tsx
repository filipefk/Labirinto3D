import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { explicar, PARTES_DO_PAINEL, type ParteDoPainel } from "../jogo/ajuda";
import { useGuia } from "../jogo/guia";
import { useJogo } from "../jogo/partida";

const LARGURA = 288;
const MARGEM = 12;

/** Botão "?": liga o modo em que clicar numa peça (ou parte do painel) explica o que ela é. */
export function BotaoAjuda() {
  const { modoAjuda, alternarAjuda } = useGuia();
  return (
    <button
      data-sem-ajuda
      className={`cursor-pointer rounded-md border px-2 py-0.5 text-sm font-bold ${
        modoAjuda
          ? "border-transparent bg-accent text-[#2a1f0a]"
          : "border-[#454c57] bg-[#343a44] hover:bg-[#3e4550]"
      }`}
      title="Ajuda: clique aqui e depois em qualquer peça (tecla H)"
      aria-pressed={modoAjuda}
      onClick={() => alternarAjuda()}
    >
      ?
    </button>
  );
}

const ehParteDoPainel = (v: string | undefined): v is ParteDoPainel =>
  PARTES_DO_PAINEL.some((p) => p === v);

/** Aviso do modo ajuda, balão com a explicação e os cliques/teclas do modo. */
export function Ajuda() {
  const { modoAjuda, balao, alternarAjuda, mostrar } = useGuia();
  const partida = useJogo((s) => s.partida);

  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.key === "h" || e.key === "H" || e.key === "?") alternarAjuda();
      else if (e.key === "Escape") alternarAjuda(false);
    };
    addEventListener("keydown", aoTeclar);
    return () => removeEventListener("keydown", aoTeclar);
  }, [alternarAjuda]);

  useEffect(() => {
    if (!modoAjuda) return undefined;
    // Captura antes do React: no modo ajuda, clicar no painel explica em vez de agir.
    const aoClicar = (e: MouseEvent) => {
      const alvo = e.target;
      if (!(alvo instanceof Element)) return;
      if (alvo.closest("[data-sem-ajuda]") || alvo.closest("[data-balao]")) return;
      if (alvo instanceof HTMLCanvasElement) return; // A cena trata os próprios cliques.
      const parte = alvo.closest<HTMLElement>("[data-ajuda]")?.dataset.ajuda;
      if (ehParteDoPainel(parte)) {
        e.preventDefault();
        e.stopPropagation();
        mostrar({ alvo: { tipo: parte }, x: e.clientX, y: e.clientY });
      } else {
        mostrar(null);
      }
    };
    document.addEventListener("click", aoClicar, true);
    return () => document.removeEventListener("click", aoClicar, true);
  }, [modoAjuda, mostrar]);

  return (
    <>
      {modoAjuda && (
        <div
          data-sem-ajuda
          className="absolute bottom-4 left-[6.75rem] flex max-w-[max(16rem,calc(100%-27rem))] items-center gap-3 rounded-2xl bg-accent px-4 py-1.5 text-[13px] font-medium text-[#2a1f0a] shadow-xl"
        >
          Modo ajuda: clique numa peça, seta, portal ou peão para saber o que é.
          <button
            className="cursor-pointer rounded-full bg-black/15 px-2 text-xs hover:bg-black/25"
            onClick={() => alternarAjuda(false)}
          >
            Sair (Esc)
          </button>
        </div>
      )}
      {balao && (
        <BalaoDeAjuda
          x={balao.x}
          y={balao.y}
          {...explicar(balao.alvo, partida)}
          aoFechar={() => mostrar(null)}
        />
      )}
    </>
  );
}

function BalaoDeAjuda(props: {
  x: number;
  y: number;
  titulo: string;
  paragrafos: readonly string[];
  aoFechar: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [altura, setAltura] = useState(0);
  // Mede depois de cada render: o texto muda com o estado e o balão vira para cima se faltar espaço.
  useLayoutEffect(() => {
    const h = ref.current?.offsetHeight ?? 0;
    if (h !== altura) setAltura(h);
  });

  const left = Math.max(MARGEM, Math.min(props.x + MARGEM, innerWidth - LARGURA - MARGEM));
  const abaixo = props.y + MARGEM + altura <= innerHeight - MARGEM;
  const top = abaixo ? props.y + MARGEM : Math.max(MARGEM, props.y - MARGEM - altura);

  return (
    <div
      ref={ref}
      data-balao
      role="dialog"
      aria-label={props.titulo}
      className="fixed z-10 rounded-lg border border-accent/40 bg-[#1e2229]/95 p-3 text-[13px] leading-snug shadow-2xl backdrop-blur-sm"
      style={{ left, top, width: LARGURA }}
    >
      <div className="mb-1.5 flex items-start justify-between gap-2">
        <b className="text-[14px] text-accent">{props.titulo}</b>
        <button
          className="cursor-pointer px-1 text-muted hover:text-txt"
          title="Fechar"
          onClick={props.aoFechar}
        >
          ✕
        </button>
      </div>
      <div className="space-y-1.5 text-txt/90">
        {props.paragrafos.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    </div>
  );
}
