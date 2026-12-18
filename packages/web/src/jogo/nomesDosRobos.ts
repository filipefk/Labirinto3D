// Nomes sugeridos para os robôs: a mesma lista do War II (`nomes-robos.txt`, um por linha; vazias e
// repetidas ignoradas). Cada robô novo sorteia um que ninguém da expedição usa.
import texto from "./nomes-robos.txt?raw";

export const NOMES_DOS_ROBOS: readonly string[] = [
  ...new Set(
    texto
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l !== ""),
  ),
];

export function sortearNomeDeRobo(emUso: readonly string[] = []): string {
  const livres = NOMES_DOS_ROBOS.filter((n) => !emUso.includes(n));
  const opcoes = livres.length > 0 ? livres : NOMES_DOS_ROBOS;
  return opcoes[Math.floor(Math.random() * opcoes.length)] ?? "Robô";
}
