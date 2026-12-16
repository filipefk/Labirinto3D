import * as THREE from "three";

export interface OpcoesDeTextura {
  readonly pontos?: number;
  readonly tamanho?: number;
  readonly rachaduras?: string;
  readonly tijolos?: boolean;
}

/** Textura procedural (pintada num canvas): pedra salpicada, com rachaduras ou tijolos. */
export function criarTextura(
  base: string,
  salpicos: readonly string[],
  opcoes: OpcoesDeTextura = {},
) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 256;
  const g = cv.getContext("2d")!;
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  const n = opcoes.pontos ?? 1600;
  for (let i = 0; i < n; i++) {
    g.fillStyle = salpicos[i % salpicos.length]!;
    g.globalAlpha = Math.random() * 0.5;
    const s = Math.random() * (opcoes.tamanho ?? 3) + 0.5;
    g.fillRect(Math.random() * 256, Math.random() * 256, s, s);
  }
  if (opcoes.rachaduras) {
    g.strokeStyle = opcoes.rachaduras;
    g.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      g.globalAlpha = 0.25 + Math.random() * 0.25;
      g.beginPath();
      let x = Math.random() * 256;
      let y = Math.random() * 256;
      g.moveTo(x, y);
      for (let j = 0; j < 6; j++) {
        x += (Math.random() - 0.5) * 60;
        y += (Math.random() - 0.5) * 60;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  }
  g.globalAlpha = 1;
  if (opcoes.tijolos) {
    g.strokeStyle = "rgba(0,0,0,.35)";
    g.lineWidth = 4;
    for (let y = 0; y <= 256; y += 64) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(256, y);
      g.stroke();
      for (let x = ((y / 64) % 2) * 48; x < 256; x += 96) {
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x, y + 64);
        g.stroke();
      }
    }
  }
  const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 4;
  return tx;
}
