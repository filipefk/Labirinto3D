// Gerador de números aleatórios injetado nas regras: no servidor, quem sorteia é ele;
// nos testes, uma semente fixa deixa as partidas reproduzíveis.

/** Devolve um número em [0, 1). */
export type Rng = () => number;

/** Mulberry32: pequeno, rápido e determinístico para a mesma semente. */
export function rngComSemente(semente: number): Rng {
  return sorteadorDe(semente).rng;
}

export function inteiroAte(rng: Rng, limite: number): number {
  return Math.floor(rng() * limite);
}

export function embaralhar<T>(itens: readonly T[], rng: Rng): T[] {
  const a = [...itens];
  for (let i = a.length - 1; i > 0; i--) {
    const j = inteiroAte(rng, i + 1);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export interface Sorteador {
  readonly rng: Rng;
  /** Semente para continuar a sequência depois (guardada no estado da partida). */
  semente(): number;
}

/** Mulberry32 cujo estado interno pode ser salvo e retomado. */
export function sorteadorDe(semente: number): Sorteador {
  let a = semente >>> 0;
  const rng: Rng = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { rng, semente: () => a };
}
