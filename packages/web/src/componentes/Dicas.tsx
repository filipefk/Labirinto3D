import { useEffect, useRef } from "react";
import { dicaDoMomento } from "../jogo/ajuda";
import { useGuia } from "../jogo/guia";
import { ehVezDoRobo, useJogo } from "../jogo/partida";

/**
 * Dica da fase do turno, uma vez cada. Some quando o jogador a dispensa ou quando a situação
 * passa (fez a ação, o turno virou); as vistas ficam gravadas no navegador.
 */
export function Dicas() {
  const partida = useJogo((s) => s.partida);
  const animando = useJogo((s) => s.animando);
  const escondida = useJogo((s) => s.tela !== "jogo" || ehVezDoRobo(s));
  const { dicasVistas, modoAjuda, marcarDica, dispensarDicas } = useGuia();
  const dica = dicaDoMomento(partida, dicasVistas);
  const anterior = useRef<string | null>(null);

  useEffect(() => {
    const antes = anterior.current;
    if (antes && antes !== dica?.chave) marcarDica(antes);
    anterior.current = dica?.chave ?? null;
  }, [dica?.chave, marcarDica]);

  if (!dica || animando || modoAjuda || escondida) return null;
  return (
    <div
      data-sem-ajuda
      className="absolute bottom-4 left-[6.75rem] w-[min(28rem,calc(100%-27rem))] min-w-64 rounded-xl border border-accent/40 bg-[#1e2229]/92 p-3 text-[13.5px] leading-snug shadow-2xl backdrop-blur-sm"
    >
      <div className="flex items-start gap-2.5">
        <span className="text-lg leading-none">💡</span>
        <p className="flex-1">{dica.texto}</p>
      </div>
      <div className="mt-2 flex items-center justify-between gap-2 text-[12px] text-muted">
        <span>
          Dúvida sobre algo? Clique em <b className="text-accent">?</b> e depois na peça.
        </span>
        <span className="flex shrink-0 gap-1.5">
          <button className="cursor-pointer px-1.5 hover:text-txt" onClick={dispensarDicas}>
            Sem dicas
          </button>
          <button
            className="cursor-pointer rounded-md bg-accent px-2 py-0.5 font-semibold text-[#2a1f0a]"
            onClick={() => marcarDica(dica.chave)}
          >
            Entendi
          </button>
        </span>
      </div>
    </div>
  );
}
