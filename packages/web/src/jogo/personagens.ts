// Peões em forma de personagem (guerreiro, mago, elfo e anão), de frente para +Z e com os pés
// em y = 0. Pernas e braços giram em torno dos quadris e ombros para a animação de caminhada.

import * as THREE from "three";

export interface Membros {
  readonly pernaEsquerda: THREE.Object3D;
  readonly pernaDireita: THREE.Object3D;
  readonly bracoEsquerdo: THREE.Object3D;
  readonly bracoDireito: THREE.Object3D;
  /** Balanço atual entre 0 (parado) e 1 (passo completo). */
  intensidade: number;
}

export interface Personagem {
  readonly grupo: THREE.Group;
  readonly membros: Membros;
}

const AMPLITUDE = 0.65;

const material = (color: number, roughness: number, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

function peca(
  pai: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  pai.add(m);
  return m;
}

function junta(pai: THREE.Object3D, x: number, y: number, z = 0): THREE.Group {
  const j = new THREE.Group();
  j.position.set(x, y, z);
  pai.add(j);
  return j;
}

/** Perna pendurada no quadril: coxa e bota, que chega ao chão. */
function perna(
  grupo: THREE.Group,
  x: number,
  quadril: number,
  largura: number,
  calca: THREE.Material,
  bota: THREE.Material,
): THREE.Group {
  const j = junta(grupo, x, quadril);
  const coxa = quadril * 0.65;
  const cano = quadril * 0.4;
  peca(j, new THREE.BoxGeometry(largura, coxa, largura + 0.01), calca, 0, -coxa / 2, 0);
  peca(
    j,
    new THREE.BoxGeometry(largura + 0.01, cano, largura + 0.03),
    bota,
    0,
    -quadril + cano / 2,
    0.01,
  );
  return j;
}

/** Braço pendurado no ombro: manga e mão. A mão termina em y = -comprimento. */
function braco(
  grupo: THREE.Group,
  x: number,
  ombro: number,
  comprimento: number,
  grossura: number,
  manga: THREE.Material,
  pele: THREE.Material,
): THREE.Group {
  const j = junta(grupo, x, ombro);
  const alto = comprimento * 0.6;
  const mao = comprimento * 0.5;
  peca(j, new THREE.BoxGeometry(grossura, alto, grossura + 0.005), manga, 0, -alto / 2 + 0.01, 0);
  peca(
    j,
    new THREE.BoxGeometry(grossura - 0.005, mao, grossura),
    pele,
    0,
    -comprimento + mao / 2,
    0,
  );
  return j;
}

function olhos(pai: THREE.Object3D, y: number, z: number, afastamento = 0.028): void {
  const geo = new THREE.SphereGeometry(0.011, 8, 6);
  const preto = material(0x1a1410, 0.5);
  peca(pai, geo, preto, afastamento, y, z);
  peca(pai, geo, preto, -afastamento, y, z);
}

const peleClara = () => material(0xe9bf98, 0.7);
const metalClaro = () => material(0xd4d9e1, 0.3, 0.4);
const ouro = () => material(0xd8a637, 0.35, 0.8);
const couro = () => material(0x4a2f1c, 0.8);
const madeira = () => material(0x7a4f2a, 0.75);

function guerreiro(cor: number): Personagem {
  const grupo = new THREE.Group();
  const tunica = material(cor, 0.55);
  const pele = peleClara();
  const metal = metalClaro();
  const dourado = ouro();
  const marrom = couro();

  const pernaEsquerda = perna(grupo, 0.048, 0.2, 0.07, marrom, metal);
  const pernaDireita = perna(grupo, -0.048, 0.2, 0.07, marrom, metal);

  // Tronco: túnica, cinto e peitoral.
  peca(grupo, new THREE.BoxGeometry(0.21, 0.2, 0.13), tunica, 0, 0.3, 0);
  peca(grupo, new THREE.BoxGeometry(0.22, 0.035, 0.14), marrom, 0, 0.215, 0);
  peca(grupo, new THREE.BoxGeometry(0.035, 0.035, 0.02), dourado, 0, 0.215, 0.075);
  peca(grupo, new THREE.BoxGeometry(0.17, 0.11, 0.03), metal, 0, 0.34, 0.07);

  // Cabeça com elmo, nasal e penacho.
  peca(grupo, new THREE.SphereGeometry(0.075, 20, 14), pele, 0, 0.475, 0);
  peca(
    grupo,
    new THREE.SphereGeometry(0.085, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    metal,
    0,
    0.48,
    0,
  );
  peca(grupo, new THREE.CylinderGeometry(0.088, 0.088, 0.02, 20), metal, 0, 0.48, 0);
  peca(grupo, new THREE.BoxGeometry(0.018, 0.06, 0.02), metal, 0, 0.46, 0.078);
  olhos(grupo, 0.462, 0.066);
  const penacho = peca(grupo, new THREE.BoxGeometry(0.03, 0.06, 0.13), tunica, 0, 0.58, -0.01);
  penacho.rotation.x = 0.15;

  const bracoEsquerdo = braco(grupo, 0.135, 0.38, 0.17, 0.055, tunica, pele);
  const bracoDireito = braco(grupo, -0.135, 0.38, 0.17, 0.055, tunica, pele);

  // Espada na mão direita, apontando para a frente e um pouco para cima.
  const espada = junta(bracoDireito, 0, -0.17, 0.01);
  espada.rotation.x = 0.7;
  peca(espada, new THREE.CylinderGeometry(0.012, 0.012, 0.07, 8), marrom, 0, 0, 0);
  peca(espada, new THREE.SphereGeometry(0.017, 10, 8), dourado, 0, -0.04, 0);
  peca(espada, new THREE.BoxGeometry(0.09, 0.018, 0.022), dourado, 0, 0.042, 0);
  peca(espada, new THREE.BoxGeometry(0.04, 0.19, 0.012), metal, 0, 0.145, 0);
  const ponta = peca(espada, new THREE.ConeGeometry(0.028, 0.05, 4), metal, 0, 0.265, 0);
  ponta.rotation.y = Math.PI / 4;
  ponta.scale.z = 0.3;

  // Escudo redondo no braço esquerdo.
  const escudo = peca(
    bracoEsquerdo,
    new THREE.CylinderGeometry(0.085, 0.085, 0.02, 24),
    tunica,
    0.04,
    -0.1,
    0.02,
  );
  escudo.rotation.z = Math.PI / 2;
  const aro = peca(escudo, new THREE.TorusGeometry(0.085, 0.008, 8, 24), metal, 0, 0, 0);
  aro.rotation.x = Math.PI / 2;
  peca(escudo, new THREE.SphereGeometry(0.025, 12, 8), metal, 0, 0.012, 0);

  return {
    grupo,
    membros: { pernaEsquerda, pernaDireita, bracoEsquerdo, bracoDireito, intensidade: 0 },
  };
}

function mago(cor: number): Personagem {
  const grupo = new THREE.Group();
  const manto = material(cor, 0.6);
  const escuro = material(new THREE.Color(cor).multiplyScalar(0.55).getHex(), 0.6);
  const pele = peleClara();
  const barba = material(0xeeeeee, 0.9);
  const dourado = ouro();
  const marrom = couro();

  // Pernas curtas: só os pés aparecem por baixo do manto.
  const pernaEsquerda = perna(grupo, 0.045, 0.16, 0.06, escuro, marrom);
  const pernaDireita = perna(grupo, -0.045, 0.16, 0.06, escuro, marrom);

  // Manto longo, que alarga até perto do chão, com faixa dourada.
  peca(grupo, new THREE.CylinderGeometry(0.095, 0.15, 0.34, 20), manto, 0, 0.23, 0);
  peca(grupo, new THREE.CylinderGeometry(0.107, 0.107, 0.025, 20), dourado, 0, 0.27, 0);

  // Cabeça com barba longa e chapéu pontudo de aba larga.
  peca(grupo, new THREE.SphereGeometry(0.07, 20, 14), pele, 0, 0.46, 0);
  olhos(grupo, 0.465, 0.061, 0.025);
  const barbaLonga = peca(grupo, new THREE.ConeGeometry(0.058, 0.17, 12), barba, 0, 0.375, 0.045);
  barbaLonga.rotation.x = Math.PI + 0.25;
  peca(grupo, new THREE.CylinderGeometry(0.135, 0.135, 0.014, 24), escuro, 0, 0.505, 0);
  const chapeu = peca(grupo, new THREE.ConeGeometry(0.075, 0.24, 20), escuro, 0, 0.625, -0.01);
  chapeu.rotation.x = -0.18;
  peca(grupo, new THREE.CylinderGeometry(0.073, 0.077, 0.025, 20), dourado, 0, 0.523, 0);

  const bracoEsquerdo = braco(grupo, 0.12, 0.38, 0.16, 0.06, manto, pele);
  const bracoDireito = braco(grupo, -0.12, 0.38, 0.16, 0.06, manto, pele);

  // Cajado em pé na mão direita, com uma esfera luminosa no alto.
  const cajado = junta(bracoDireito, 0, -0.15, 0.03);
  peca(cajado, new THREE.CylinderGeometry(0.012, 0.014, 0.5, 8), madeira(), 0, 0.08, 0);
  peca(cajado, new THREE.TorusGeometry(0.028, 0.006, 6, 16), dourado, 0, 0.36, 0);
  const brilho = new THREE.MeshStandardMaterial({
    color: 0x9fe3ff,
    emissive: 0x3fb6ff,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  peca(cajado, new THREE.SphereGeometry(0.03, 16, 12), brilho, 0, 0.36, 0);

  return {
    grupo,
    membros: { pernaEsquerda, pernaDireita, bracoEsquerdo, bracoDireito, intensidade: 0 },
  };
}

function elfo(cor: number): Personagem {
  const grupo = new THREE.Group();
  const tunica = material(cor, 0.55);
  const escuro = material(new THREE.Color(cor).multiplyScalar(0.5).getHex(), 0.65);
  const pele = peleClara();
  const cabelo = material(0xf1d27a, 0.6);
  const marrom = couro();
  const arco = material(0xa8743f, 0.7);
  const corda = material(0xf4efe0, 0.9);

  const pernaEsquerda = perna(grupo, 0.042, 0.22, 0.055, escuro, marrom);
  const pernaDireita = perna(grupo, -0.042, 0.22, 0.055, escuro, marrom);

  // Tronco esguio com cinto e capa curta.
  peca(grupo, new THREE.BoxGeometry(0.17, 0.2, 0.11), tunica, 0, 0.32, 0);
  peca(grupo, new THREE.BoxGeometry(0.18, 0.03, 0.12), marrom, 0, 0.235, 0);
  peca(grupo, new THREE.BoxGeometry(0.19, 0.2, 0.015), escuro, 0, 0.32, -0.065);

  // Cabeça com cabelo loiro e orelhas pontudas.
  peca(grupo, new THREE.SphereGeometry(0.068, 20, 14), pele, 0, 0.49, 0);
  olhos(grupo, 0.49, 0.058, 0.024);
  const topo = peca(
    grupo,
    new THREE.SphereGeometry(0.074, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    cabelo,
    0,
    0.495,
    -0.006,
  );
  topo.rotation.x = -0.25;
  peca(grupo, new THREE.BoxGeometry(0.12, 0.14, 0.03), cabelo, 0, 0.44, -0.055);
  for (const lado of [1, -1]) {
    const orelha = peca(grupo, new THREE.ConeGeometry(0.016, 0.075, 8), pele, lado * 0.075, 0.5, 0);
    orelha.rotation.z = -lado * (Math.PI / 2 - 0.45);
  }

  const bracoEsquerdo = braco(grupo, 0.112, 0.4, 0.17, 0.05, tunica, pele);
  const bracoDireito = braco(grupo, -0.112, 0.4, 0.17, 0.05, tunica, pele);

  // Arco em pé na mão esquerda, curvado para a frente, com a corda atrás.
  const raio = 0.15;
  const abertura = 2.2;
  const suporte = junta(bracoEsquerdo, 0.035, -0.15, 0.05);
  const madeiraDoArco = new THREE.TorusGeometry(raio, 0.012, 6, 24, abertura)
    .rotateZ(-abertura / 2)
    .rotateY(-Math.PI / 2);
  peca(suporte, madeiraDoArco, arco, 0, 0, -raio + 0.02);
  const pontaY = raio * Math.sin(abertura / 2);
  const pontaZ = raio * Math.cos(abertura / 2) - raio + 0.02;
  peca(suporte, new THREE.CylinderGeometry(0.0025, 0.0025, pontaY * 2, 4), corda, 0, 0, pontaZ);

  // Aljava nas costas com flechas.
  const aljava = junta(grupo, 0.03, 0.34, -0.09);
  aljava.rotation.z = -0.45;
  peca(aljava, new THREE.CylinderGeometry(0.03, 0.026, 0.19, 12), marrom, 0, 0, 0);
  const haste = new THREE.CylinderGeometry(0.004, 0.004, 0.07, 4);
  const pena = new THREE.BoxGeometry(0.018, 0.03, 0.003);
  const branco = material(0xf4f1ea, 0.8);
  for (const [dx, dz] of [
    [-0.012, 0],
    [0.012, 0.006],
    [0, -0.012],
  ] as const) {
    peca(aljava, haste, arco, dx, 0.12, dz);
    peca(aljava, pena, branco, dx, 0.15, dz);
  }

  return {
    grupo,
    membros: { pernaEsquerda, pernaDireita, bracoEsquerdo, bracoDireito, intensidade: 0 },
  };
}

function anao(cor: number): Personagem {
  const grupo = new THREE.Group();
  const tunica = material(cor, 0.55);
  const pele = peleClara();
  const metal = metalClaro();
  const dourado = ouro();
  const marrom = couro();
  const barba = material(0xa0522d, 0.85);
  const chifre = material(0xefe6d2, 0.6);

  // Baixinho e largo: pernas curtas e grossas.
  const pernaEsquerda = perna(grupo, 0.06, 0.13, 0.08, marrom, metal);
  const pernaDireita = perna(grupo, -0.06, 0.13, 0.08, marrom, metal);

  peca(grupo, new THREE.BoxGeometry(0.26, 0.19, 0.16), tunica, 0, 0.225, 0);
  peca(grupo, new THREE.BoxGeometry(0.27, 0.045, 0.17), marrom, 0, 0.15, 0);
  peca(grupo, new THREE.BoxGeometry(0.05, 0.045, 0.02), dourado, 0, 0.15, 0.088);

  // Cabeça com barba volumosa, bigode e elmo com chifres.
  peca(grupo, new THREE.SphereGeometry(0.075, 20, 14), pele, 0, 0.39, 0);
  olhos(grupo, 0.4, 0.066, 0.026);
  peca(grupo, new THREE.SphereGeometry(0.02, 10, 8), pele, 0, 0.385, 0.075);
  const barbaGrande = peca(grupo, new THREE.ConeGeometry(0.075, 0.18, 14), barba, 0, 0.3, 0.06);
  barbaGrande.rotation.x = Math.PI + 0.2;
  peca(grupo, new THREE.BoxGeometry(0.1, 0.022, 0.03), barba, 0, 0.365, 0.075);
  peca(
    grupo,
    new THREE.SphereGeometry(0.083, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    metal,
    0,
    0.405,
    0,
  );
  peca(grupo, new THREE.CylinderGeometry(0.086, 0.086, 0.02, 20), dourado, 0, 0.405, 0);
  for (const lado of [1, -1]) {
    const c = peca(grupo, new THREE.ConeGeometry(0.02, 0.09, 10), chifre, lado * 0.095, 0.47, 0);
    c.rotation.z = -lado * 0.9;
  }

  const bracoEsquerdo = braco(grupo, 0.16, 0.3, 0.15, 0.065, tunica, pele);
  const bracoDireito = braco(grupo, -0.16, 0.3, 0.15, 0.065, tunica, pele);

  // Machado na mão direita, quase em pé, com o gume para a frente.
  const machado = junta(bracoDireito, 0, -0.15, 0.01);
  machado.rotation.x = 0.4;
  peca(machado, new THREE.CylinderGeometry(0.012, 0.013, 0.32, 8), madeira(), 0, 0.09, 0);
  const lamina = new THREE.CylinderGeometry(
    0.075,
    0.075,
    0.014,
    20,
    1,
    false,
    -Math.PI / 2,
    Math.PI,
  );
  const gume = peca(machado, lamina, metal, 0, 0.2, 0.015);
  gume.rotation.z = Math.PI / 2;
  gume.scale.set(1, 1, 0.9);
  peca(machado, new THREE.BoxGeometry(0.03, 0.06, 0.04), metal, 0, 0.2, -0.005);

  return {
    grupo,
    membros: { pernaEsquerda, pernaDireita, bracoEsquerdo, bracoDireito, intensidade: 0 },
  };
}

const PERSONAGENS = [guerreiro, mago, elfo, anao];

/** Nomes dos personagens, na ordem dos índices aceitos por `criarPersonagem`. */
export const NOMES_DOS_PERSONAGENS = ["Guerreiro", "Mago", "Elfo", "Anão"] as const;

/** Personagem `indice`: guerreiro, mago, elfo e anão, nessa ordem. */
export function criarPersonagem(indice: number, cor: number): Personagem {
  return PERSONAGENS[indice % PERSONAGENS.length]!(cor);
}

/** Aplica a pose do passo; `andando` faz o balanço crescer, senão ele volta ao repouso. */
export function posarPersonagem(m: Membros, agora: number, andando: boolean): void {
  m.intensidade += ((andando ? 1 : 0) - m.intensidade) * 0.2;
  const s = Math.sin((agora / 260) * Math.PI) * AMPLITUDE * m.intensidade;
  m.pernaEsquerda.rotation.x = s;
  m.pernaDireita.rotation.x = -s;
  m.bracoEsquerdo.rotation.x = -s * 0.6;
  m.bracoDireito.rotation.x = s * 0.35;
}
