import { type EstadoPartida, mesmaPosicao, pecaEm, type Posicao } from "./estado.js";
import { aberturas, DIRECOES, TAMANHO } from "./pecas.js";

const chave = (p: Posicao) => p.linha * TAMANHO + p.coluna;
const daChave = (k: number): Posicao => ({ linha: Math.floor(k / TAMANHO), coluna: k % TAMANHO });

/** Busca em largura pelos caminhos abertos. Devolve, para cada casa alcançada, a casa anterior. */
function explorar(estado: EstadoPartida, origem: Posicao): Map<number, number> {
  const anterior = new Map<number, number>([[chave(origem), -1]]);
  const fila: Posicao[] = [origem];
  for (let i = 0; i < fila.length; i++) {
    const atual = fila[i]!;
    const m = aberturas(pecaEm(estado, atual));
    for (const d of DIRECOES) {
      const viz = { linha: atual.linha + d.dLinha, coluna: atual.coluna + d.dColuna };
      if (viz.linha < 0 || viz.linha >= TAMANHO || viz.coluna < 0 || viz.coluna >= TAMANHO) {
        continue;
      }
      if (!(m & d.bit) || !(aberturas(pecaEm(estado, viz)) & d.oposto)) continue;
      const k = chave(viz);
      if (anterior.has(k)) continue;
      anterior.set(k, chave(atual));
      fila.push(viz);
    }
  }
  return anterior;
}

/** Casas alcançáveis a partir da origem, sem incluir a própria origem. */
export function casasAlcancaveis(estado: EstadoPartida, origem: Posicao): Posicao[] {
  return [...explorar(estado, origem).keys()].filter((k) => k !== chave(origem)).map(daChave);
}

/** Caminho mais curto (sem a origem, com o destino) ou `null` se não houver passagem. */
export function caminhoAte(
  estado: EstadoPartida,
  origem: Posicao,
  destino: Posicao,
): Posicao[] | null {
  if (mesmaPosicao(origem, destino)) return [];
  const anterior = explorar(estado, origem);
  if (!anterior.has(chave(destino))) return null;
  const caminho: Posicao[] = [];
  for (let k = chave(destino); k !== chave(origem); k = anterior.get(k)!) {
    caminho.unshift(daChave(k));
  }
  return caminho;
}
