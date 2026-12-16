// Janela sobre o jogo para conteúdo longo (regras, peças e dados): camada em tela cheia que barra
// os cliques (clicar fora fecha), painel centralizado com cabeçalho (título, abas, fechar) e corpo
// com rolagem própria. O cabeçalho arrasta a janela.
import { type ReactNode, useEffect } from "react";
import { createPortal } from "react-dom";
import { useArrastavel } from "./arrastavel";

export interface Aba<T extends string> {
  id: T;
  rotulo: string;
}

export function Abas<T extends string>({
  abas,
  ativa,
  onEscolher,
}: {
  abas: readonly Aba<T>[];
  ativa: T;
  onEscolher: (id: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5" role="tablist">
      {abas.map((a) => (
        <button
          key={a.id}
          type="button"
          role="tab"
          aria-selected={a.id === ativa}
          className={`cursor-pointer rounded-md border px-2.5 py-1 text-[13px] ${
            a.id === ativa
              ? "border-transparent bg-accent font-semibold text-[#2a1f0a]"
              : "border-[#454c57] bg-[#343a44] hover:bg-[#3e4550]"
          }`}
          onClick={() => onEscolher(a.id)}
        >
          {a.rotulo}
        </button>
      ))}
    </div>
  );
}

interface Props {
  titulo: string;
  onFechar: () => void;
  // Abas ou outros controles ao lado do título.
  cabecalho?: ReactNode;
  // O consumidor monta o corpo (com a própria rolagem), como o guia com o índice ao lado.
  corpoLivre?: boolean;
  children: ReactNode;
}

export function Modal({ titulo, onFechar, cabecalho, corpoLivre = false, children }: Props) {
  const { janela, estilo, alca } = useArrastavel<HTMLDivElement>();

  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFechar();
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [onFechar]);

  return createPortal(
    <div
      data-sem-ajuda
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/35 p-4 sm:p-8"
      onClick={(e) => {
        if (e.target === e.currentTarget) onFechar();
      }}
    >
      <div
        ref={janela}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className="flex h-full w-full max-w-[1100px] flex-col overflow-hidden rounded-xl border border-accent/60 bg-[#1e2229]/95 shadow-2xl backdrop-blur-sm"
        style={estilo}
      >
        <div
          className="flex cursor-move touch-none flex-wrap items-center gap-3 border-b border-[#454c57] px-5 pt-4 pb-3 select-none"
          {...alca}
        >
          <h2 className="flex-1 text-[18px] font-semibold">{titulo}</h2>
          {cabecalho}
          <button
            type="button"
            className="cursor-pointer rounded-md border border-[#454c57] bg-[#343a44] px-2 py-0.5 text-sm hover:bg-[#3e4550]"
            aria-label="Fechar"
            onClick={onFechar}
          >
            ✕
          </button>
        </div>
        {corpoLivre ? (
          children
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-1 pb-6">{children}</div>
        )}
      </div>
    </div>,
    document.body,
  );
}
