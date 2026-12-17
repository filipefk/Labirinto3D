// Banner no alto da tela com a carta de evento revelada pelo dado. Aparece quando o lance com a
// carta entra na fila da cena (o jogo não aceita ação durante a animação, então é o lance que
// começa a animar) e some no fim do prazo, ou quando o mouse sai de cima se o prazo já acabou.
import { type CartaEvento, EVENTOS, type Evento } from "@labirinto/engine";
import { useEffect, useState } from "react";
import { useJogo } from "../jogo/partida";
import { usePrazo } from "./prazo";
import { DESTINO_DA_CARTA } from "./guia/GuiaDeRegras";
import { EMOJI_DO_EVENTO } from "./guia/pecasDoGuia";

const DURACAO = 8000;

type Revelacao = Extract<Evento, { tipo: "cartaRevelada" }>;

interface Banner {
  readonly chave: number;
  readonly carta: CartaEvento;
  readonly destino: Revelacao["destino"];
}

let proximaChave = 1;

export function BannerDeEvento() {
  const [banner, setBanner] = useState<Banner | null>(null);

  useEffect(
    () =>
      useJogo.subscribe((s, ant) => {
        if (s.idPartida !== ant.idPartida) {
          setBanner(null);
          return;
        }
        if (s.lances.length <= ant.lances.length) return;
        const novos = s.lances.slice(ant.lances.length);
        const revelada = novos
          .flatMap((l) => l.eventos)
          .findLast((e): e is Revelacao => e.tipo === "cartaRevelada");
        if (revelada) {
          setBanner({ chave: proximaChave++, carta: revelada.carta, destino: revelada.destino });
        }
      }),
    [],
  );

  if (!banner) return null;
  return (
    <div className="pointer-events-none absolute inset-x-4 top-[4.5rem] flex justify-center min-[760px]:top-4 min-[760px]:right-[20rem]">
      <Aviso key={banner.chave} banner={banner} aoSumir={() => setBanner(null)} />
    </div>
  );
}

function Aviso({ banner, aoSumir }: { banner: Banner; aoSumir: () => void }) {
  const prazo = usePrazo(DURACAO, aoSumir);
  const def = EVENTOS[banner.carta];
  return (
    <div
      data-sem-ajuda
      className="banner-de-evento pointer-events-auto flex cursor-default select-none max-w-[34rem] items-center gap-3.5 rounded-xl border-2 border-accent bg-[#1e2229]/95 px-4 py-3 text-left shadow-2xl backdrop-blur-sm"
      {...prazo}
    >
      <span className="text-[34px] leading-none">{EMOJI_DO_EVENTO[banner.carta]}</span>
      <span className="flex flex-col gap-0.5">
        <span className="text-[11px] tracking-[.1em] text-muted uppercase">Evento</span>
        <b className="text-[17px] leading-tight text-accent">{def.nome}</b>
        <span className="text-[13.5px] leading-snug">{def.texto}</span>
        <span className="text-[11.5px] text-muted">
          A carta {DESTINO_DA_CARTA[banner.destino]}.
        </span>
      </span>
    </div>
  );
}
