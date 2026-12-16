import { type ButtonHTMLAttributes, type ReactNode, useEffect, useState } from "react";
import { jogadorDaVez, podeDeslocar, podeMover } from "@labirinto/engine";
import { NOMES, useJogo } from "../jogo/partida";

const CORES = ["#c0392b", "#2e6fd1", "#2f9e5b", "#e0b021"];

function Botao(props: ButtonHTMLAttributes<HTMLButtonElement> & { primario?: boolean }) {
  const { primario, className = "", ...resto } = props;
  return (
    <button
      {...resto}
      className={`flex-1 cursor-pointer rounded-md border px-2.5 py-1.5 text-[13px] disabled:cursor-default disabled:opacity-50 ${
        primario
          ? "border-transparent bg-accent font-semibold text-[#2a1f0a]"
          : "border-[#454c57] bg-[#343a44] hover:bg-[#3e4550]"
      } ${className}`}
    />
  );
}

const Tecla = ({ children }: { children: string }) => (
  <kbd className="rounded border border-current/30 bg-black/15 px-1 text-[11px]">{children}</kbd>
);

function Situacao({ feito, limitado }: { feito: boolean; limitado: boolean }) {
  return feito && limitado ? (
    <span className="text-[#7fd18b]">feito ✓</span>
  ) : (
    <span className="text-accent">disponível</span>
  );
}

export function Painel() {
  const { partida, opcoes, animando, erro, despachar, novaPartida } = useJogo();
  const [recolhido, setRecolhido] = useState(() => innerWidth < 760);
  const vez = jogadorDaVez(partida);
  const limitado = partida.parametros.limitarAcoes;

  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      const { despachar: d } = useJogo.getState();
      if (e.key === "q" || e.key === "Q") d({ tipo: "girarPecaExtra", sentido: -1 });
      else if ("eErR".includes(e.key)) d({ tipo: "girarPecaExtra", sentido: 1 });
      else if (e.code === "Space") {
        e.preventDefault();
        d({ tipo: "encerrarTurno" });
      }
    };
    addEventListener("keydown", aoTeclar);
    return () => removeEventListener("keydown", aoTeclar);
  }, []);

  return (
    <aside
      className="absolute top-4 right-4 w-65 rounded-xl bg-[#1e2229]/90 p-4 shadow-2xl backdrop-blur-sm data-[recolhido=true]:w-auto data-[recolhido=true]:px-3 data-[recolhido=true]:py-2.5"
      data-recolhido={recolhido}
    >
      <h1 className="flex items-center justify-between gap-2 text-[17px] font-semibold">
        Labirinto 3D
        <button
          className="cursor-pointer rounded-md border border-[#454c57] bg-[#343a44] px-2 py-0.5 text-sm"
          title="Mostrar/ocultar painel"
          onClick={() => setRecolhido((r) => !r)}
        >
          ☰
        </button>
      </h1>
      {!recolhido && (
        <div className="mt-2.5">
          <Titulo>Peça extra</Titulo>
          <div className="flex gap-2">
            <Botao onClick={() => despachar({ tipo: "girarPecaExtra", sentido: -1 })}>
              ⟲ Girar <Tecla>Q</Tecla>
            </Botao>
            <Botao onClick={() => despachar({ tipo: "girarPecaExtra", sentido: 1 })}>
              ⟳ Girar <Tecla>E</Tecla>
            </Botao>
          </div>

          <Titulo>Turno {partida.turno}</Titulo>
          <div className="text-sm leading-7">
            {partida.jogadores.length > 1 && (
              <div>
                <b className="inline-block min-w-23 font-medium text-muted">Vez de</b>
                <span
                  className="mr-1.5 inline-block size-2.5 rounded-full"
                  style={{ background: CORES[partida.vez] }}
                />
                {vez.id}
              </div>
            )}
            <div>
              <b className="inline-block min-w-23 font-medium text-muted">Deslocar</b>
              <Situacao feito={!podeDeslocar(partida) || partida.deslocou} limitado={limitado} />
            </div>
            <div>
              <b className="inline-block min-w-23 font-medium text-muted">Mover</b>
              <Situacao feito={!podeMover(partida) || partida.moveu} limitado={limitado} />
            </div>
          </div>
          <div className="mt-2.5 flex">
            <Botao
              primario
              disabled={animando}
              onClick={() => despachar({ tipo: "encerrarTurno" })}
            >
              Encerrar turno <Tecla>Espaço</Tecla>
            </Botao>
          </div>
          {erro && <p className="mt-2 text-[12.5px] text-[#e57a6e]">{erro}</p>}

          <Titulo>Nova partida</Titulo>
          <label className="flex items-center gap-2 text-[13px] text-muted">
            Jogadores
            <select
              className="rounded border border-[#454c57] bg-[#1b1f25] px-1 text-txt"
              value={opcoes.jogadores}
              onChange={(e) => novaPartida({ jogadores: Number(e.target.value) })}
            >
              {NOMES.map((_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1}
                </option>
              ))}
            </select>
          </label>
          <label className="mt-2.5 flex items-center gap-2 text-[13px] text-muted">
            <input
              type="checkbox"
              checked={opcoes.limitarAcoes}
              onChange={(e) => novaPartida({ limitarAcoes: e.target.checked })}
            />
            Limitar a 1 deslocamento + 1 movimento por turno
          </label>
          <div className="mt-2.5 flex">
            <Botao disabled={animando} onClick={() => novaPartida()}>
              Novo labirinto
            </Botao>
          </div>

          <Titulo>Como usar</Titulo>
          <ul className="list-disc pl-4 text-[12.5px] leading-normal text-muted">
            <li>Arraste para girar a câmera; roda do mouse para zoom.</li>
            <li>
              Passe o mouse numa seta dourada: a peça extra vai até ali e fica. Clique na peça para
              deslocar; botão direito na peça a gira; clique fora do labirinto para recolhê-la.
            </li>
            <li>Casas destacadas são alcançáveis; clique para mover o peão.</li>
            <li>Peças com paredes escuras são fixas.</li>
          </ul>
        </div>
      )}
    </aside>
  );
}

const Titulo = ({ children }: { children: ReactNode }) => (
  <h2 className="mt-4 mb-2 text-xs tracking-[.08em] text-muted uppercase first:mt-0">{children}</h2>
);
