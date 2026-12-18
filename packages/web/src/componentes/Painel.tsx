import { type ButtonHTMLAttributes, type ReactNode, useEffect, useState } from "react";
import {
  CORES_DOS_PORTAIS,
  type EstadoPartida,
  ITENS,
  itensDoGrupo,
  jogadorDaVez,
  podeDeslocar,
  podeMover,
} from "@labirinto/engine";
import { useGuia } from "../jogo/guia";
import { ehVezDoRobo, useJogo } from "../jogo/partida";
import { BotaoAjuda } from "./Ajuda";
import { Galeria } from "./guia/Galeria";
import { GuiaDeRegras } from "./guia/GuiaDeRegras";
import {
  COR_DO_PORTAL,
  CORES_DOS_PEOES as CORES,
  FaceDoDado,
  RostoGoblin,
} from "./guia/pecasDoGuia";

function Portais({ partida }: { partida: EstadoPartida }) {
  return (
    <ul className="text-[13px] leading-6">
      {CORES_DOS_PORTAIS.map((cor) => {
        const p = partida.portais.find((x) => x.cor === cor);
        return (
          <li key={cor} className="flex items-center gap-2">
            <span
              className="inline-block size-2.5 rounded-full"
              style={{ background: COR_DO_PORTAL[cor] }}
            />
            {p ? (
              <>
                <span>
                  {ITENS[p.item]!.icone} {ITENS[p.item]!.nome}
                </span>
                {p.goblin && (
                  <span className="ml-auto text-[12px] text-[#7fd18b]" title="Goblin no portal">
                    <RostoGoblin /> goblin
                  </span>
                )}
              </>
            ) : (
              <span className="text-muted">fechado</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

const icones = (itens: readonly number[]) => itens.map((i) => ITENS[i]!.icone).join(" ");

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
  const { partida, opcoes, animando, erro, registro, despachar, novaPartida, abrirInicio } =
    useJogo();
  const vezDoRobo = ehVezDoRobo({ partida, opcoes });
  const ehRobo = (i: number) => opcoes.participantes[i]?.robo ?? false;
  const { janela, abrir, reativarDicas } = useGuia();
  const [recolhido, setRecolhido] = useState(() => innerWidth < 760);
  const vez = jogadorDaVez(partida);
  const limitado = partida.parametros.limitarAcoes;

  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (useGuia.getState().janela) return; // Com regras ou peças abertas, o jogo não recebe teclas.
      const { despachar: d, partida: atual } = useJogo.getState();
      if (e.key === "q" || e.key === "Q") d({ tipo: "girarPecaExtra", sentido: -1 });
      else if ("eErR".includes(e.key)) d({ tipo: "girarPecaExtra", sentido: 1 });
      else if (e.key === "d" || e.key === "D") d({ tipo: "rolarDado" });
      else if (e.code === "Space") {
        e.preventDefault();
        d({ tipo: atual.fase === "rolar" ? "rolarDado" : "encerrarTurno" });
      }
    };
    addEventListener("keydown", aoTeclar);
    return () => removeEventListener("keydown", aoTeclar);
  }, []);

  return (
    <aside
      className="absolute top-4 right-4 max-h-[calc(100%-2rem)] w-72 overflow-y-auto rounded-xl bg-[#1e2229]/90 p-4 shadow-2xl backdrop-blur-sm data-[recolhido=true]:w-auto data-[recolhido=true]:px-3 data-[recolhido=true]:py-2.5"
      data-recolhido={recolhido}
    >
      <h1 className="flex items-center justify-between gap-2 text-[17px] font-semibold">
        Labirinto 3D
        <span className="flex gap-1.5">
          <BotaoDoCabecalho dica="Regras" onClick={() => abrir("regras")}>
            📖
          </BotaoDoCabecalho>
          <BotaoDoCabecalho dica="Peças e dados" onClick={() => abrir("pecas")}>
            🧩
          </BotaoDoCabecalho>
          <BotaoAjuda />
          <button
            data-sem-ajuda
            className="cursor-pointer rounded-md border border-[#454c57] bg-[#343a44] px-2 py-0.5 text-sm"
            title="Mostrar/ocultar painel"
            onClick={() => setRecolhido((r) => !r)}
          >
            ☰
          </button>
        </span>
      </h1>
      {!recolhido && (
        <div className="mt-2.5">
          <Titulo>Peça extra</Titulo>
          <div className="flex gap-2" data-ajuda="girar">
            <Botao
              disabled={vezDoRobo}
              onClick={() => despachar({ tipo: "girarPecaExtra", sentido: -1 })}
            >
              ⟲ Girar <Tecla>Q</Tecla>
            </Botao>
            <Botao
              disabled={vezDoRobo}
              onClick={() => despachar({ tipo: "girarPecaExtra", sentido: 1 })}
            >
              ⟳ Girar <Tecla>E</Tecla>
            </Botao>
          </div>

          {partida.fase === "fim" ? (
            <div className="mt-4 rounded-lg bg-[#2b3a2e] p-3 text-sm">
              <b className="block text-[15px]">Fim da expedição!</b>O grupo coletou{" "}
              <b>{itensDoGrupo(partida)}</b> de {ITENS.length} itens; os goblins levaram{" "}
              <b>{partida.itensDosGoblins.length}</b>.
            </div>
          ) : (
            <>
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
                    {vezDoRobo && <span className="ml-1.5 text-[12px] text-[#9cc3ff]">🤖</span>}
                  </div>
                )}
                <div className="flex items-center" data-ajuda="dado">
                  <b className="inline-block min-w-23 font-medium text-muted">Dado</b>
                  <FaceDoDado face={partida.dado} />
                </div>
                {partida.fase === "acoes" && (
                  <div data-ajuda="acoes">
                    <div>
                      <b className="inline-block min-w-23 font-medium text-muted">Deslocar</b>
                      <Situacao feito={!podeDeslocar(partida)} limitado={limitado} />
                    </div>
                    <div>
                      <b className="inline-block min-w-23 font-medium text-muted">Mover</b>
                      <Situacao feito={!podeMover(partida)} limitado={limitado} />
                    </div>
                  </div>
                )}
              </div>
              <div className="mt-2.5 flex" data-ajuda="turno">
                {vezDoRobo ? (
                  <p className="flex-1 rounded-md bg-[#2c3a4f] px-2.5 py-1.5 text-center text-[13px] text-[#9cc3ff]">
                    🤖 {vez.id} está jogando…
                  </p>
                ) : partida.fase === "rolar" ? (
                  <Botao
                    primario
                    disabled={animando}
                    onClick={() => despachar({ tipo: "rolarDado" })}
                  >
                    Rolar o dado <Tecla>Espaço</Tecla>
                  </Botao>
                ) : (
                  <Botao
                    primario
                    disabled={animando}
                    onClick={() => despachar({ tipo: "encerrarTurno" })}
                  >
                    Encerrar turno <Tecla>Espaço</Tecla>
                  </Botao>
                )}
              </div>
            </>
          )}
          {erro && <p className="mt-2 text-[12.5px] text-[#e57a6e]">{erro}</p>}

          <Titulo>Portais</Titulo>
          <div data-ajuda="portais">
            <Portais partida={partida} />
          </div>
          <p className="mt-1.5 text-[12px] text-muted">
            {partida.baralhoDeItens.length} itens ainda por aparecer · {partida.ecos.length} ecos
          </p>

          <Titulo>Itens</Titulo>
          <ul className="text-[13px] leading-6" data-ajuda="itens">
            {partida.jogadores.map((j, i) => (
              <li key={j.id} className="flex items-center gap-2">
                <span
                  className="inline-block size-2.5 rounded-full"
                  style={{ background: CORES[i] }}
                />
                <span className="min-w-16">
                  {j.id}
                  {ehRobo(i) && " 🤖"}
                </span>
                <span className="text-muted">{j.itens.length}</span>
                <span className="truncate">{icones(j.itens)}</span>
              </li>
            ))}
            <li className="flex items-center gap-2">
              <RostoGoblin />
              <span className="min-w-16">Goblins</span>
              <span className="text-muted">{partida.itensDosGoblins.length}</span>
              <span className="truncate">{icones(partida.itensDosGoblins)}</span>
            </li>
          </ul>

          {registro.length > 0 && (
            <>
              <Titulo>Acontecimentos</Titulo>
              <ul className="space-y-1 text-[12px] leading-snug text-muted">
                {registro.map((t, i) => (
                  <li key={i} className={i === registro.length - 1 ? "text-txt" : ""}>
                    {t}
                  </li>
                ))}
              </ul>
            </>
          )}

          <Titulo>Nova partida</Titulo>
          <div className="flex gap-2">
            <Botao data-sem-ajuda onClick={abrirInicio}>
              Jogadores e regras…
            </Botao>
            <Botao
              disabled={animando}
              title="Mesmos jogadores, labirinto novo"
              onClick={novaPartida}
            >
              Novo labirinto
            </Botao>
          </div>

          <Titulo>Como usar</Titulo>
          <ul className="list-disc pl-4 text-[12.5px] leading-normal text-muted">
            <li>
              Expedição cooperativa: juntos, colete os itens dos portais antes dos goblins. Cada
              turno começa com o dado: um goblin aparece no portal da cor (se já houver um, ele leva
              o item) ou sai uma carta de evento.
            </li>
            <li>
              Pare num portal para pegar o item e espantar o goblin. Os ecos mostram onde os
              próximos portais vão se abrir.
            </li>
            <li>Arraste para girar a câmera; roda do mouse para zoom.</li>
            <li>
              Passe o mouse numa seta dourada: a peça extra vai até ali e fica. Clique na peça para
              deslocar; botão direito na peça a gira; clique fora do labirinto para recolhê-la.
            </li>
            <li>Casas destacadas são alcançáveis; clique para mover o peão.</li>
            <li>Peças com paredes escuras são fixas.</li>
            <li>
              Em dúvida? Clique em <b>?</b> (ou tecla H) e depois em qualquer peça, seta, portal,
              peão ou parte deste painel.
            </li>
          </ul>
          <div className="mt-2.5 flex gap-2">
            <Botao data-sem-ajuda onClick={() => abrir("regras")}>
              📖 Regras
            </Botao>
            <Botao data-sem-ajuda onClick={() => abrir("pecas")}>
              🧩 Peças e dados
            </Botao>
          </div>
          <div className="mt-2 flex">
            <Botao data-sem-ajuda onClick={reativarDicas}>
              Mostrar as dicas de novo
            </Botao>
          </div>
        </div>
      )}
      {janela === "regras" && (
        <GuiaDeRegras parametros={partida.parametros} onFechar={() => abrir(null)} />
      )}
      {janela === "pecas" && <Galeria onFechar={() => abrir(null)} />}
    </aside>
  );
}

function BotaoDoCabecalho(props: { dica: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      data-sem-ajuda
      className="cursor-pointer rounded-md border border-[#454c57] bg-[#343a44] px-1.5 py-0.5 text-sm hover:bg-[#3e4550]"
      title={props.dica}
      aria-label={props.dica}
      onClick={props.onClick}
    >
      {props.children}
    </button>
  );
}

const Titulo = ({ children }: { children: ReactNode }) => (
  <h2 className="mt-4 mb-2 text-xs tracking-[.08em] text-muted uppercase first:mt-0">{children}</h2>
);
