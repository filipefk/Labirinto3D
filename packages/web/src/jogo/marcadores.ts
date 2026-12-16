// Modelos dos marcadores da expedição: portais coloridos com o item flutuando, ecos
// (promessas de item) e goblins saqueadores. Todos com a base em y = 0.

import * as THREE from "three";
import { type CorPortal, ITENS } from "@labirinto/engine";

export const COR_DO_PORTAL: Readonly<Record<CorPortal, number>> = {
  amarelo: 0xf2c230,
  vermelho: 0xd9443a,
  roxo: 0x9b59d0,
  azul: 0x3c8de0,
};

const COR_DO_CONJUNTO = {
  gemas: "#3d7fb8",
  reliquias: "#b8892f",
  criaturas: "#4f9a4a",
  ingredientes: "#9a5a3a",
} as const;

const texturas = new Map<string, THREE.CanvasTexture>();

/** Ícone do item num disco colorido pelo conjunto (texturas reaproveitadas entre partidas). */
function texturaDoItem(item: number): THREE.CanvasTexture {
  const def = ITENS[item]!;
  const chave = `item:${item}`;
  const pronta = texturas.get(chave);
  if (pronta) return pronta;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const g = cv.getContext("2d")!;
  g.fillStyle = COR_DO_CONJUNTO[def.conjunto];
  g.beginPath();
  g.arc(64, 64, 58, 0, Math.PI * 2);
  g.fill();
  g.lineWidth = 6;
  g.strokeStyle = "rgba(255,255,255,.85)";
  g.stroke();
  g.font = "70px 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(def.icone, 64, 70);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  texturas.set(chave, t);
  return t;
}

export function criarIconeDoItem(item: number, tamanho: number, opacidade = 1): THREE.Sprite {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texturaDoItem(item),
      transparent: true,
      opacity: opacidade,
      depthWrite: false,
    }),
  );
  s.scale.setScalar(tamanho);
  return s;
}

export function trocarIconeDoItem(sprite: THREE.Sprite, item: number): void {
  sprite.material.map = texturaDoItem(item);
  sprite.material.needsUpdate = true;
}

export interface ModeloDoPortal {
  readonly grupo: THREE.Group;
  readonly icone: THREE.Sprite;
  readonly goblin: THREE.Group;
}

export function criarPortal(cor: CorPortal, item: number): ModeloDoPortal {
  const grupo = new THREE.Group();
  const pedra = new THREE.MeshStandardMaterial({ color: 0x8b8f96, roughness: 0.8 });
  const brilho = new THREE.MeshStandardMaterial({
    color: COR_DO_PORTAL[cor],
    emissive: COR_DO_PORTAL[cor],
    emissiveIntensity: 0.6,
    roughness: 0.4,
    transparent: true,
    opacity: 0.85,
  });
  const arco = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 24, Math.PI), pedra);
  arco.position.y = 0.34;
  const veu = new THREE.Mesh(new THREE.CircleGeometry(0.18, 24, 0, Math.PI), brilho);
  veu.position.y = 0.34;
  grupo.add(arco, veu);
  for (const x of [-0.2, 0.2]) {
    const coluna = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.09), pedra);
    coluna.position.set(x, 0.17, 0);
    grupo.add(coluna);
  }
  const fundo = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.02), brilho);
  fundo.position.set(0, 0.17, 0);
  grupo.add(fundo);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.03, 24), brilho);
  base.position.y = 0.015;
  grupo.add(base);
  grupo.traverse((o) => (o.castShadow = true));

  const icone = criarIconeDoItem(item, 0.34);
  icone.position.y = 0.8;
  grupo.add(icone);

  const goblin = criarGoblin();
  goblin.position.set(0, 0, 0.2);
  goblin.visible = false;
  grupo.add(goblin);
  return { grupo, icone, goblin };
}

export function criarEco(item: number): THREE.Group {
  const grupo = new THREE.Group();
  const anel = new THREE.Mesh(
    new THREE.RingGeometry(0.16, 0.22, 24),
    new THREE.MeshBasicMaterial({
      color: 0xbfe7ff,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
  );
  anel.rotation.x = -Math.PI / 2;
  anel.position.y = 0.01;
  const icone = criarIconeDoItem(item, 0.26, 0.6);
  icone.position.y = 0.3;
  grupo.add(anel, icone);
  return grupo;
}

/** Goblin pequeno e corcunda, de frente para +Z. */
export function criarGoblin(): THREE.Group {
  const g = new THREE.Group();
  const pele = new THREE.MeshStandardMaterial({ color: 0x5f9e3a, roughness: 0.7 });
  const roupa = new THREE.MeshStandardMaterial({ color: 0x6b4a2b, roughness: 0.9 });
  const olho = new THREE.MeshStandardMaterial({
    color: 0xffe066,
    emissive: 0xffc800,
    emissiveIntensity: 0.8,
  });
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    g.add(m);
    return m;
  };
  for (const x of [-0.04, 0.04]) add(new THREE.BoxGeometry(0.04, 0.08, 0.05), pele, x, 0.04, 0);
  add(new THREE.CylinderGeometry(0.06, 0.08, 0.13, 10), roupa, 0, 0.14, 0);
  add(new THREE.SphereGeometry(0.075, 12, 10), pele, 0, 0.26, 0.01);
  for (const lado of [-1, 1]) {
    const orelha = add(new THREE.ConeGeometry(0.025, 0.11, 6), pele, lado * 0.09, 0.28, 0);
    orelha.rotation.z = -lado * 1.2;
    add(new THREE.SphereGeometry(0.014, 6, 6), olho, lado * 0.028, 0.27, 0.075);
  }
  // Saco de pilhagem nas costas.
  add(
    new THREE.SphereGeometry(0.06, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xc9b07a, roughness: 1 }),
    0,
    0.17,
    -0.08,
  );
  return g;
}
