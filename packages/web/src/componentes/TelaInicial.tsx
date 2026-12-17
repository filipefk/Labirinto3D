// Tela inicial: monta a expedição (jogadores humanos e robôs, personagem de cada um e regras) e
// começa a partida. Por enquanto todos os humanos jogam neste computador, passando a vez.
import { type ButtonHTMLAttributes, type ReactNode, useState } from "react";
import { MAX_JOGADORES } from "@labirinto/engine";
import { NOMES_DOS_PERSONAGENS } from "../jogo/personagens";
import { type OpcoesDeJogo, type Participante, useJogo } from "../jogo/partida";
import { retrato } from "../jogo/retratos";
import { CORES_DOS_PEOES } from "./guia/pecasDoGuia";

const NOMES_DE_ROBO = [
  "Robô Faísca",
  "Robô Parafuso",
  "Robô Engrenagem",
  "Robô Bússola",
  "Robô Lanterna",
  "Robô Ferrugem",
];

const PERSONAGENS = NOMES_DOS_PERSONAGENS.map((nome, i) => ({ nome, indice: i }));

function primeiroLivre<T>(opcoes: readonly T[], usados: readonly T[]): T {
  return opcoes.find((o) => !usados.includes(o)) ?? opcoes[0]!;
}

function nomeNovo(participantes: readonly Participante[], robo: boolean): string {
  const usados = participantes.map((p) => p.nome);
  if (robo) return primeiroLivre(NOMES_DE_ROBO, usados);
  for (let i = 1; ; i++) if (!usados.includes(`Jogador ${i}`)) return `Jogador ${i}`;
}

/** O que impede o início, para a tela avisar e travar o botão. */
function pendencias(participantes: readonly Participante[]): string[] {
  const lista: string[] = [];
  const nomes = participantes.map((p) => p.nome.trim());
  if (nomes.some((n) => n === "")) lista.push("todo jogador precisa de um nome");
  const repetidos = [...new Set(nomes.filter((n, i) => n !== "" && nomes.indexOf(n) !== i))];
  if (repetidos.length) lista.push(`nomes repetidos: ${repetidos.join(", ")}`);
  return lista;
}

function Botao(props: ButtonHTMLAttributes<HTMLButtonElement> & { primario?: boolean }) {
  const { primario, className = "", ...resto } = props;
  return (
    <button
      type="button"
      {...resto}
      className={`cursor-pointer rounded-md border px-3.5 py-2 text-sm disabled:cursor-default disabled:opacity-50 ${
        primario
          ? "border-transparent bg-accent font-semibold text-[#2a1f0a] hover:brightness-110"
          : "border-[#454c57] bg-[#343a44] hover:bg-[#3e4550]"
      } ${className}`}
    />
  );
}

const Titulo = ({ children }: { children: ReactNode }) => (
  <h2 className="mb-3 text-xs tracking-[.08em] text-muted uppercase">{children}</h2>
);

function Retrato({
  personagem,
  cor,
  tamanho,
}: {
  personagem: number;
  cor: string;
  tamanho: number;
}) {
  const url = retrato(personagem, cor);
  return url ? (
    <img src={url} alt="" width={tamanho} height={tamanho} draggable={false} />
  ) : (
    <span style={{ width: tamanho, height: tamanho }} />
  );
}

function LinhaDoJogador(props: {
  participante: Participante;
  indice: number;
  todos: readonly Participante[];
  podeRemover: boolean;
  alterar: (mudanca: Partial<Participante>) => void;
  remover: () => void;
}) {
  const { participante: p, indice, todos, podeRemover, alterar, remover } = props;
  const cor = CORES_DOS_PEOES[indice]!;
  const donoDe = (personagem: number) =>
    todos.find((o, i) => i !== indice && o.personagem === personagem);

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-[#3a404a] bg-[#252a32] p-2.5 pr-3.5">
      <div
        className="relative grid size-18 shrink-0 place-items-center rounded-lg"
        style={{ background: `radial-gradient(circle at 50% 40%, ${cor}55, transparent 70%)` }}
      >
        <Retrato personagem={p.personagem} cor={cor} tamanho={72} />
        <span
          className="absolute top-1 left-1 size-3 rounded-full ring-2 ring-[#252a32]"
          style={{ background: cor }}
          title={indice === 0 ? "Começa a partida" : `${indice + 1}º a jogar`}
        />
      </div>

      <div className="min-w-44 flex-1">
        <div className="flex items-center gap-2">
          <input
            className="w-full min-w-0 rounded-md border border-[#454c57] bg-[#1b1f25] px-2 py-1 text-[15px] text-txt outline-none focus:border-accent"
            value={p.nome}
            maxLength={20}
            aria-label={`Nome do jogador ${indice + 1}`}
            onChange={(e) => alterar({ nome: e.target.value })}
          />
          <span
            className={`shrink-0 rounded px-1.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase ${
              p.robo ? "bg-[#2c3a4f] text-[#9cc3ff]" : "bg-[#3b3322] text-accent"
            }`}
          >
            {p.robo ? "🤖 robô" : "humano"}
          </span>
        </div>
        <div className="mt-1.5 text-[12px] text-muted">
          {NOMES_DOS_PERSONAGENS[p.personagem]}
          {indice === 0 && " · começa a partida"}
        </div>
      </div>

      <div className="flex gap-1.5" role="radiogroup" aria-label={`Personagem de ${p.nome}`}>
        {PERSONAGENS.map(({ nome, indice: i }) => {
          const dono = donoDe(i);
          const escolhido = p.personagem === i;
          return (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={escolhido}
              aria-label={nome}
              title={dono ? `${nome} (com ${dono.nome})` : nome}
              disabled={dono !== undefined}
              onClick={() => alterar({ personagem: i })}
              className={`grid size-11 place-items-center rounded-md border-2 bg-[#1b1f25] ${
                escolhido
                  ? "border-accent"
                  : "cursor-pointer border-[#3a404a] hover:border-[#6b7380]"
              } disabled:cursor-default disabled:opacity-30`}
            >
              <Retrato personagem={i} cor={cor} tamanho={38} />
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className="cursor-pointer px-1 text-[13px] text-muted hover:text-[#e57a6e] disabled:invisible"
        disabled={!podeRemover}
        onClick={remover}
        aria-label={`Remover ${p.nome}`}
        title="Remover"
      >
        ✕
      </button>
    </li>
  );
}

export function TelaInicial() {
  const { tela, opcoes, partida, idPartida, animando, iniciar, voltarAoJogo } = useJogo();
  const [rascunho, setRascunho] = useState<OpcoesDeJogo>(opcoes);
  if (tela !== "inicio") return null;

  const { participantes } = rascunho;
  // Na primeira abertura não há partida em andamento; depois, dá para voltar a ela.
  const emAndamento = idPartida > 1 && partida.fase !== "fim";
  const problemas = pendencias(participantes);
  const cheio = participantes.length >= MAX_JOGADORES;

  const mudarParticipantes = (lista: readonly Participante[]) =>
    setRascunho((r) => ({ ...r, participantes: lista }));
  const adicionar = (robo: boolean) =>
    mudarParticipantes([
      ...participantes,
      {
        nome: nomeNovo(participantes, robo),
        personagem: primeiroLivre(
          PERSONAGENS.map((p) => p.indice),
          participantes.map((p) => p.personagem),
        ),
        robo,
      },
    ]);
  const humanos = participantes.filter((p) => !p.robo).length;

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-[#14171c]/75 backdrop-blur-[3px]">
      <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-center px-4 py-8">
        <header className="mb-6 flex items-center gap-4">
          <img src="/logo.svg" alt="" className="size-16 drop-shadow-lg" />
          <div>
            <h1 className="text-[30px] leading-tight font-bold tracking-wide">Labirinto 3D</h1>
            <p className="text-[14px] text-muted">
              Expedição cooperativa: juntos, coletem os itens dos portais antes dos goblins.
            </p>
          </div>
        </header>

        <section className="rounded-xl border border-[#3a404a] bg-[#1e2229]/95 p-5 shadow-2xl">
          <Titulo>
            Jogadores ({participantes.length} de {MAX_JOGADORES})
          </Titulo>
          <ul className="space-y-2">
            {participantes.map((p, i) => (
              <LinhaDoJogador
                key={i}
                participante={p}
                indice={i}
                todos={participantes}
                podeRemover={participantes.length > 1}
                alterar={(mudanca) =>
                  mudarParticipantes(
                    participantes.map((o, j) => (j === i ? { ...o, ...mudanca } : o)),
                  )
                }
                remover={() => mudarParticipantes(participantes.filter((_, j) => j !== i))}
              />
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Botao disabled={cheio} onClick={() => adicionar(false)}>
              + Jogador humano
            </Botao>
            <Botao disabled={cheio} onClick={() => adicionar(true)}>
              + Robô
            </Botao>
            <span className="text-[12.5px] text-muted">
              {humanos > 1
                ? "Os humanos jogam neste computador, passando a vez."
                : humanos === 0
                  ? "Só robôs: você assiste à expedição."
                  : "Os robôs jogam sozinhos, a favor do grupo."}
            </span>
          </div>

          <h2 className="mt-6 mb-3 text-xs tracking-[.08em] text-muted uppercase">Regras</h2>
          <label className="flex items-start gap-2.5 text-[14px]">
            <input
              type="checkbox"
              className="mt-1"
              checked={rascunho.limitarAcoes}
              onChange={(e) => setRascunho((r) => ({ ...r, limitarAcoes: e.target.checked }))}
            />
            <span>
              Limitar a 1 deslocamento + 1 movimento por turno
              <span className="block text-[12.5px] text-muted">
                Sem o limite, cada jogador desloca e anda quantas vezes quiser no seu turno.
              </span>
            </span>
          </label>

          {problemas.length > 0 && (
            <ul className="mt-5 list-inside list-disc text-[13px] text-[#e57a6e]">
              {problemas.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}

          <div className="mt-6 flex flex-wrap justify-end gap-2">
            {emAndamento && <Botao onClick={voltarAoJogo}>Voltar à partida</Botao>}
            <Botao
              primario
              disabled={problemas.length > 0 || animando}
              onClick={() =>
                iniciar({
                  ...rascunho,
                  participantes: participantes.map((p) => ({ ...p, nome: p.nome.trim() })),
                })
              }
            >
              {emAndamento ? "Começar nova expedição" : "Começar expedição"}
            </Botao>
          </div>
        </section>
      </div>
    </div>
  );
}
