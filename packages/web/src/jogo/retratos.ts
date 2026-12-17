// Retratos dos personagens para a tela inicial: o mesmo modelo 3D dos peões, desenhado uma vez
// num renderizador fora da tela e guardado como imagem.

import * as THREE from "three";
import { criarPersonagem } from "./personagens";

const TAMANHO = 160;
const cache = new Map<string, string>();
let renderizador: THREE.WebGLRenderer | null = null;

function descartar(obj: THREE.Object3D): void {
  obj.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    const materiais = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of materiais) (m as THREE.Material).dispose();
  });
}

/** Imagem (data URL) do personagem `indice` na cor dada; vazia se não houver WebGL. */
export function retrato(indice: number, cor: string): string {
  const chave = `${indice}:${cor}`;
  const pronto = cache.get(chave);
  if (pronto !== undefined) return pronto;

  let url = "";
  try {
    renderizador ??= new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderizador.setSize(TAMANHO, TAMANHO, false);
    renderizador.setClearColor(0x000000, 0);

    const cena = new THREE.Scene();
    cena.add(new THREE.HemisphereLight(0xfff4e0, 0x30343c, 2.2));
    const sol = new THREE.DirectionalLight(0xffffff, 2.4);
    sol.position.set(0.6, 1.2, 1.4);
    cena.add(sol);

    const { grupo } = criarPersonagem(indice, new THREE.Color(cor).getHex());
    grupo.rotation.y = -0.45;
    cena.add(grupo);

    // Enquadra o personagem inteiro, com o chapéu do mago ou o penacho do guerreiro.
    const caixa = new THREE.Box3().setFromObject(grupo);
    const centro = caixa.getCenter(new THREE.Vector3());
    const altura = caixa.max.y - caixa.min.y;
    const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 10);
    const distancia = (altura * 0.62) / Math.tan(THREE.MathUtils.degToRad(15));
    camera.position.set(centro.x, centro.y + altura * 0.12, centro.z + distancia);
    camera.lookAt(centro);

    renderizador.render(cena, camera);
    url = renderizador.domElement.toDataURL("image/png");
    descartar(grupo);
  } catch {
    url = "";
  }
  cache.set(chave, url);
  return url;
}
