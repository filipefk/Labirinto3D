// Peças do guia de regras e da galeria: caixas de destaque, fluxo de passos, índice lateral e
// desenhos 2D das peças do jogo (labirinto visto de cima, dado, portal, eco e goblin). Classes
// em index.css (.caixa, .fluxo, .ilustracao, .guia, .guia-nav).
import {
  aberturas,
  type CartaEvento,
  type Conjunto,
  type CorPortal,
  type FaceDado,
  ITENS,
  LESTE,
  NORTE,
  OESTE,
  type Peca,
  SUL,
} from "@labirinto/engine";
import type { ReactNode } from "react";
import imagemGoblin from "../../assets/goblin.png";

/** Rosto do goblin; por padrão do tamanho do texto em volta, como um emoji. */
export function RostoGoblin({ tamanho = "1.15em" }: { tamanho?: number | string }) {
  return (
    <img
      src={imagemGoblin}
      alt="goblin"
      draggable={false}
      className="inline-block shrink-0 align-[-0.2em] select-none"
      style={{ width: tamanho, height: tamanho }}
    />
  );
}

export const CORES_DOS_PEOES = ["#c0392b", "#2e6fd1", "#2f9e5b", "#e0b021"];
export const PERSONAGENS = ["Guerreiro", "Mago", "Elfo", "Anão"];

export const COR_DO_PORTAL: Record<CorPortal, string> = {
  amarelo: "#f2c230",
  vermelho: "#d9443a",
  roxo: "#9b59d0",
  azul: "#3c8de0",
};

export const EMOJI_DO_EVENTO: Record<CartaEvento, ReactNode> = {
  tremor: "💥",
  bando: <RostoGoblin />,
  ventania: "🌬️",
  passagem: "🚪",
  calmaria: "🍃",
};

export const NOME_DO_CONJUNTO: Record<Conjunto, string> = {
  gemas: "Gemas",
  reliquias: "Relíquias",
  criaturas: "Criaturas",
  ingredientes: "Ingredientes",
};

export const COR_DO_CONJUNTO = {
  gemas: "#3d7fb8",
  reliquias: "#b8892f",
  criaturas: "#4f9a4a",
  ingredientes: "#9a5a3a",
} as const;

// Caixa de destaque: exemplo resolvido, dica de uso ou regra que não pode ser esquecida.
export function Caixa({
  tipo,
  titulo,
  children,
}: {
  tipo: "ex" | "note" | "warn";
  titulo: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={`caixa ${tipo}`}>
      <b>{titulo}</b>
      {children}
    </div>
  );
}

export interface Passo {
  simbolo: ReactNode;
  titulo: ReactNode;
  dica?: ReactNode;
}

// Passos lado a lado; com `setas`, a ordem importa e vai uma "→" entre eles.
export function Fluxo({ passos, setas = false }: { passos: readonly Passo[]; setas?: boolean }) {
  return (
    <div className="fluxo">
      {passos.map((p, i) => (
        <div key={i} className="contents">
          {setas && i > 0 && <span className="seta">→</span>}
          <div className="passo">
            <b>{p.simbolo}</b>
            {p.titulo}
            {p.dica && (
              <>
                <br />
                <span className="dica">{p.dica}</span>
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export interface SecaoDoGuia {
  id: string;
  titulo: string;
}

export function NavegacaoGuia({
  secoes,
  ativa,
  onIr,
}: {
  secoes: readonly SecaoDoGuia[];
  ativa: string | null;
  onIr: (id: string) => void;
}) {
  return (
    <nav
      aria-label="Seções do guia"
      className="guia-nav flex max-h-[110px] shrink-0 flex-wrap overflow-y-auto border-b border-[#454c57] px-2 py-3 min-[761px]:block min-[761px]:max-h-none min-[761px]:w-[220px] min-[761px]:border-r min-[761px]:border-b-0"
    >
      {secoes.map((s) => (
        <a
          key={s.id}
          href={`#guia-${s.id}`}
          className={s.id === ativa ? "ativo" : ""}
          aria-current={s.id === ativa ? "true" : undefined}
          onClick={(e) => {
            e.preventDefault();
            onIr(s.id);
          }}
        >
          {s.titulo}
        </a>
      ))}
    </nav>
  );
}

// ---------- Desenhos ----------

/** Peça do labirinto vista de cima: o corredor de piso sobre as paredes (norte para cima). */
export function MiniPeca({
  peca,
  tamanho = 56,
  destaque = false,
}: {
  peca: Pick<Peca, "forma" | "rotacao" | "fixa">;
  tamanho?: number;
  destaque?: boolean;
}) {
  const m = aberturas({ ...peca, id: 0 });
  const piso = peca.fixa ? "#cfae80" : "#e2c597";
  // Corredor de 24/60 no meio; cada lado aberto o estende até a borda.
  const a = 18;
  const b = 42;
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 60 60" className="shrink-0">
      <rect width="60" height="60" rx="3" fill={peca.fixa ? "#4b5058" : "#8a9098"} />
      <rect x={a} y={a} width={b - a} height={b - a} fill={piso} />
      {Boolean(m & NORTE) && <rect x={a} y="0" width={b - a} height={b} fill={piso} />}
      {Boolean(m & SUL) && <rect x={a} y={a} width={b - a} height={60 - a} fill={piso} />}
      {Boolean(m & OESTE) && <rect x="0" y={a} width={b} height={b - a} fill={piso} />}
      {Boolean(m & LESTE) && <rect x={a} y={a} width={60 - a} height={b - a} fill={piso} />}
      {peca.fixa && (
        <rect x="26.5" y="26.5" width="7" height="7" fill="#7a5530" transform="rotate(45 30 30)" />
      )}
      <rect
        x="0.5"
        y="0.5"
        width="59"
        height="59"
        rx="3"
        fill="none"
        stroke={destaque ? "#e9b24c" : "#00000060"}
        strokeWidth={destaque ? 3 : 1}
      />
    </svg>
  );
}

export function FaceDoDado({ face, tamanho = 28 }: { face: FaceDado | null; tamanho?: number }) {
  const evento = face === "evento";
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-md border border-white/25 font-bold text-[#1e2229] shadow"
      style={{
        width: tamanho,
        height: tamanho,
        fontSize: tamanho * 0.55,
        background: face && !evento ? COR_DO_PORTAL[face] : "#e8e4da",
      }}
      title={face ? (evento ? "Evento" : `Goblin ${face}`) : "Ainda não rolado"}
    >
      {face === null ? "·" : evento ? "?" : <RostoGoblin tamanho="1.3em" />}
    </span>
  );
}

/** Disco do item, colorido pelo conjunto, como flutua sobre o portal. */
export function DiscoDoItem({
  item,
  tamanho = 36,
  apagado = false,
  comNome = true,
}: {
  item: number;
  tamanho?: number;
  apagado?: boolean;
  /** Mostra o nome do item como dica do navegador ao parar o mouse. */
  comNome?: boolean;
}) {
  const def = ITENS[item]!;
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full border-2 border-white/85"
      style={{
        width: tamanho,
        height: tamanho,
        fontSize: tamanho * 0.52,
        background: COR_DO_CONJUNTO[def.conjunto],
        opacity: apagado ? 0.55 : 1,
      }}
      title={comNome ? def.nome : undefined}
    >
      {def.icone}
    </span>
  );
}

export function Portal({
  cor,
  item,
  goblin = false,
  tamanho = 56,
}: {
  cor: CorPortal;
  item?: number;
  goblin?: boolean;
  tamanho?: number;
}) {
  const c = COR_DO_PORTAL[cor];
  return (
    <span
      className="relative inline-flex shrink-0 flex-col items-center"
      style={{ width: tamanho }}
    >
      {item !== undefined && <DiscoDoItem item={item} tamanho={tamanho * 0.45} />}
      <svg width={tamanho} height={tamanho * 0.75} viewBox="0 0 60 45">
        <ellipse cx="30" cy="41" rx="24" ry="4" fill={c} opacity="0.85" />
        <path d="M14 40 V20 A16 16 0 0 1 46 20 V40 Z" fill={c} opacity="0.8" />
        <path d="M14 40 V20 A16 16 0 0 1 46 20 V40" fill="none" stroke="#8b8f96" strokeWidth="5" />
      </svg>
      {goblin && (
        <span className="absolute right-[-6px] bottom-0" style={{ fontSize: tamanho * 0.38 }}>
          <RostoGoblin />
        </span>
      )}
    </span>
  );
}

export function Eco({ item, tamanho = 44 }: { item: number; tamanho?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full border-[3px] border-[#bfe7ff]/60"
      style={{ width: tamanho, height: tamanho }}
    >
      <DiscoDoItem item={item} tamanho={tamanho * 0.62} apagado />
    </span>
  );
}

export function Peao({ indice, tamanho = 30 }: { indice: number; tamanho?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full border-2 border-white/70 shadow"
      style={{
        width: tamanho,
        height: tamanho,
        fontSize: tamanho * 0.5,
        background: CORES_DOS_PEOES[indice],
      }}
      title={PERSONAGENS[indice]}
    >
      {["⚔️", "🪄", "🏹", "⛏️"][indice]}
    </span>
  );
}
