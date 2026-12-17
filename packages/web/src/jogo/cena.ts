// Cena 3D do tabuleiro (Three.js). Só desenha e anima: as regras ficam no engine.
// Recebe o estado e os eventos de cada lance e avisa os cliques por callbacks.

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  ABERTURAS_DA_FORMA,
  type CorPortal,
  ENTRADAS,
  type EstadoPartida,
  type Evento,
  LESTE,
  type Lado,
  NORTE,
  OESTE,
  type Peca,
  type Posicao,
  SUL,
  TAMANHO,
} from "@labirinto/engine";
import {
  criarEco,
  criarIconeDoItem,
  criarPortal,
  type ModeloDoPortal,
  trocarIconeDoItem,
} from "./marcadores";
import type { AlvoNaCena } from "./ajuda";
import { criarPersonagem, type Membros, posarPersonagem } from "./personagens";
import { criarTextura } from "./texturas";

export interface Lance {
  readonly anterior: EstadoPartida;
  readonly eventos: readonly Evento[];
  readonly estado: EstadoPartida;
}

export interface Interacao {
  readonly podeDeslocar: boolean;
  /** Casas alcançáveis pelo peão da vez; vazio quando não pode mover. */
  readonly alcancaveis: readonly Posicao[];
}

export interface AoInteragir {
  aoDeslocar(lado: Lado, indice: number): void;
  aoMover(destino: Posicao): void;
  /** Gira a peça extra no sentido horário. */
  aoGirar(): void;
  /** Clique no modo ajuda: o que foi clicado (`null` fora de tudo) e onde, na janela. */
  aoInspecionar(alvo: AlvoNaCena | null, x: number, y: number): void;
}

const PASSO = 1.04;
const PISO = 0.1;
const ALTURA = 0.36;
const ESPESSURA = 0.12;
const MEIO = (TAMANHO - 1) / 2;
const LUGAR_DA_EXTRA = new THREE.Vector3(5.5, 0, 4.4);
const ALTURA_DA_SETA = 0.06;
// A seta sob a peça extra desce para não atravessar o piso dela.
const ALTURA_DA_SETA_SOB_A_EXTRA = -0.08;
const CORES_DOS_PEOES = [0xc0392b, 0x2e6fd1, 0x2f9e5b, 0xe0b021];
const DESLOCAMENTO_DO_PEAO = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;

const posDaCasa = (linha: number, coluna: number, y = 0) =>
  new THREE.Vector3((coluna - MEIO) * PASSO, y, (linha - MEIO) * PASSO);
const anguloDa = (p: Peca) => (-p.rotacao * Math.PI) / 2;

/** Ângulo equivalente a `alvo` mais próximo de `atual`, para a peça não dar a volta inteira. */
function anguloProximo(atual: number, alvo: number): number {
  const volta = Math.PI * 2;
  let d = (alvo - atual) % volta;
  if (d > Math.PI) d -= volta;
  if (d < -Math.PI) d += volta;
  return atual + d;
}

/** Casa de fora do tabuleiro por onde a peça entra e por onde a outra sai. */
function pontas(lado: Lado, indice: number): { entrada: Posicao; saida: Posicao } {
  const fora = TAMANHO;
  switch (lado) {
    case "cima":
      return { entrada: { linha: -1, coluna: indice }, saida: { linha: fora, coluna: indice } };
    case "baixo":
      return { entrada: { linha: fora, coluna: indice }, saida: { linha: -1, coluna: indice } };
    case "esquerda":
      return { entrada: { linha: indice, coluna: -1 }, saida: { linha: indice, coluna: fora } };
    case "direita":
      return { entrada: { linha: indice, coluna: fora }, saida: { linha: indice, coluna: -1 } };
  }
}

interface Seta {
  readonly lado: Lado;
  readonly indice: number;
  readonly casa: Posicao;
  readonly obj: THREE.Group;
  readonly mat: THREE.MeshStandardMaterial;
}

interface Tween {
  de: THREE.Vector3;
  para: THREE.Vector3;
  r0: number;
  r1: number;
  t0: number;
  dur: number;
  arco: number;
  /** Passo de caminhada: velocidade constante e giro rápido para a direção do passo. */
  andar: boolean;
  fim: () => void;
}

/** Marca o objeto e os filhos com o que ele é, para o modo ajuda (o filho mais fundo vence). */
function marcarAjuda(obj: THREE.Object3D, alvo: AlvoNaCena): void {
  obj.traverse((o) => (o.userData.ajuda = alvo));
}

/** O raio acerta objetos ocultos: só conta o que está visível com todos os pais. */
function visivel(obj: THREE.Object3D): boolean {
  for (let o: THREE.Object3D | null = obj; o; o = o.parent) if (!o.visible) return false;
  return true;
}

const esperar = (ms: number) => new Promise<void>((fim) => setTimeout(fim, ms));

const facilitar = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

export class CenaTabuleiro {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly cena = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controles: OrbitControls;
  private readonly mat;
  private readonly geo;
  private readonly pecas = new Map<number, THREE.Group>();
  private readonly peoes = new Map<string, THREE.Group>();
  private readonly personagens = new Map<THREE.Object3D, Membros>();
  private readonly portais = new Map<CorPortal, ModeloDoPortal>();
  private readonly ecos = new Map<number, THREE.Group>();
  private readonly setas: Seta[] = [];
  private readonly tweens = new Map<THREE.Object3D, Tween>();
  private readonly raio = new THREE.Raycaster();
  private readonly ponteiro = new THREE.Vector2();
  private readonly observador: ResizeObserver;

  private estado: EstadoPartida | null = null;
  private interacao: Interacao = { podeDeslocar: false, alcancaveis: [] };
  private alcancaveis = new Set<number>();
  private setaSobre: Seta | null = null;
  private pecaSobre: number | null = null;
  private animando = false;
  private modoAjuda = false;
  private apertou: [number, number] | null = null;

  constructor(
    private readonly host: HTMLElement,
    private readonly aoInteragir: AoInteragir,
  ) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    host.appendChild(this.renderer.domElement);

    this.cena.background = new THREE.Color(0x14171c);
    this.cena.fog = new THREE.Fog(0x14171c, 18, 34);

    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    this.camera.position.set(1.5, 10, 10.5);
    this.controles = new OrbitControls(this.camera, this.renderer.domElement);
    this.controles.target.set(0.6, 0, 0.4);
    this.controles.enableDamping = true;
    this.controles.enablePan = false;
    this.controles.minDistance = 6;
    this.controles.maxDistance = 22;
    this.controles.maxPolarAngle = 1.3;
    this.controles.update();

    this.cena.add(new THREE.HemisphereLight(0xfff1dc, 0x2a2e36, 0.7));
    const sol = new THREE.DirectionalLight(0xffe2b8, 2.4);
    sol.position.set(6, 12, 5);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
    sol.shadow.bias = -0.0004;
    this.cena.add(sol);

    const padrao = (mapa: THREE.Texture, rugosidade: number) =>
      new THREE.MeshStandardMaterial({ map: mapa, roughness: rugosidade });
    this.mat = {
      piso: padrao(
        criarTextura("#e2c597", ["#c98f5a", "#a8693d", "#f5e2bd"], { rachaduras: "#a5532f" }),
        0.95,
      ),
      pisoFixo: padrao(
        criarTextura("#cfae80", ["#b07a49", "#8e5a33", "#e7cfa5"], { rachaduras: "#8d4527" }),
        0.95,
      ),
      parede: padrao(
        criarTextura("#a3a8b0", ["#6d727a", "#c8ccd2", "#868b93"], { tijolos: true }),
        0.85,
      ),
      paredeFixa: padrao(
        criarTextura("#5c626b", ["#3c4047", "#7b818a", "#4b5058"], { tijolos: true }),
        0.85,
      ),
      pilar: padrao(criarTextura("#7d838c", ["#4f545b", "#9da2a9"]), 0.8),
      pilarFixo: padrao(criarTextura("#43484f", ["#2c3035", "#5e646c"]), 0.8),
      marca: new THREE.MeshStandardMaterial({ color: 0x7a5530, roughness: 0.7 }),
    };
    this.geo = {
      piso: new THREE.BoxGeometry(1, PISO, 1),
      parede: new THREE.BoxGeometry(1, ALTURA, ESPESSURA),
      pilar: new THREE.BoxGeometry(ESPESSURA * 1.3, ALTURA * 1.18, ESPESSURA * 1.3),
      marca: new THREE.BoxGeometry(0.14, 0.02, 0.14),
      destaque: new THREE.PlaneGeometry(0.9, 0.9),
    };

    const mesa = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60),
      new THREE.MeshStandardMaterial({ color: 0x2a2119, roughness: 1 }),
    );
    mesa.rotation.x = -Math.PI / 2;
    mesa.position.y = -0.3;
    mesa.receiveShadow = true;
    this.cena.add(mesa);
    const lado = TAMANHO * PASSO + 0.5;
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(lado, 0.3, lado),
      new THREE.MeshStandardMaterial({ color: 0x1b1e23, roughness: 0.9 }),
    );
    base.position.y = -0.15;
    base.receiveShadow = true;
    base.castShadow = true;
    this.cena.add(base);

    this.criarSetas();

    const el = this.renderer.domElement;
    el.addEventListener("pointermove", this.aoMoverPonteiro);
    el.addEventListener("pointerdown", this.aoApertar);
    el.addEventListener("pointerup", this.aoSoltar);
    el.addEventListener("contextmenu", (e) => e.preventDefault());
    this.observador = new ResizeObserver(() => this.ajustarVista());
    this.observador.observe(host);
    this.ajustarVista();
    this.renderer.setAnimationLoop((agora) => {
      this.passoDasAnimacoes(agora);
      this.controles.update();
      this.renderer.render(this.cena, this.camera);
    });
  }

  destruir(): void {
    this.renderer.setAnimationLoop(null);
    this.observador.disconnect();
    this.controles.dispose();
    this.cena.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats as THREE.Material[]) {
          (m as THREE.MeshStandardMaterial).map?.dispose();
          m.dispose();
        }
      }
    });
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  /** Redesenha tudo sem animação (partida nova ou reconexão). */
  /** Redesenha tudo; `personagens[i]` é o personagem do jogador `i` (padrão: o próprio `i`). */
  montar(estado: EstadoPartida, personagens: readonly number[] = []): void {
    for (const g of this.pecas.values()) this.cena.remove(g);
    for (const g of this.peoes.values()) this.cena.remove(g);
    for (const p of this.portais.values()) this.cena.remove(p.grupo);
    for (const g of this.ecos.values()) this.cena.remove(g);
    this.pecas.clear();
    this.peoes.clear();
    this.portais.clear();
    this.ecos.clear();
    this.personagens.clear();
    this.tweens.clear();
    this.estado = estado;
    estado.tabuleiro.forEach((linha, l) =>
      linha.forEach((p, c) => this.criarPeca(p).position.copy(posDaCasa(l, c))),
    );
    this.criarPeca(estado.pecaExtra).position.copy(LUGAR_DA_EXTRA);
    estado.jogadores.forEach((j, i) => {
      const g = this.criarPeao(i, personagens[i] ?? i, j.id, estado.jogadores.length > 1);
      this.peoes.set(j.id, g);
      g.position.copy(this.posDoPeao(estado, j.id, j.posicao));
    });
    for (const eco of estado.ecos) {
      const g = criarEco(eco.item);
      marcarAjuda(g, { tipo: "eco", item: eco.item });
      g.position.copy(posDaCasa(eco.posicao.linha, eco.posicao.coluna, PISO));
      this.ecos.set(eco.item, g);
      this.cena.add(g);
    }
    for (const p of estado.portais) {
      const modelo = criarPortal(p.cor, p.item);
      modelo.grupo.position.copy(posDaCasa(p.posicao.linha, p.posicao.coluna, PISO));
      modelo.goblin.visible = p.goblin;
      marcarAjuda(modelo.grupo, { tipo: "portal", cor: p.cor });
      marcarAjuda(modelo.goblin, { tipo: "goblin", cor: p.cor });
      this.portais.set(p.cor, modelo);
      this.cena.add(modelo.grupo);
    }
    this.atualizarDestaques();
  }

  /** No modo ajuda os cliques só explicam o que foi apontado, sem jogar. */
  definirModoAjuda(ativo: boolean): void {
    this.modoAjuda = ativo;
    this.renderer.domElement.style.cursor = "";
    if (ativo) {
      this.pecaSobre = null;
      this.atualizarDestaques();
    }
  }

  definirInterativo(interacao: Interacao): void {
    this.interacao = interacao;
    this.atualizarDestaques();
  }

  /** Anima um lance já validado pelo engine. */
  async animar(lance: Lance): Promise<void> {
    this.animando = true;
    // Girar a peça extra não interrompe a mira: ela continua flutuando sobre a seta.
    if (!lance.eventos.every((e) => e.tipo === "pecaExtraGirada")) {
      this.setaSobre = null;
      this.pecaSobre = null;
      this.definirInterativo({ podeDeslocar: false, alcancaveis: [] });
    }
    try {
      for (const ev of lance.eventos) await this.animarEvento(lance, ev);
    } finally {
      this.estado = lance.estado;
      this.animando = false;
    }
  }

  private async animarEvento(lance: Lance, ev: Evento): Promise<void> {
    const novo = lance.estado;
    switch (ev.tipo) {
      case "pecaExtraGirada": {
        const obj = this.pecas.get(novo.pecaExtra.id)!;
        await this.mover(
          obj,
          this.alvoDaExtra(),
          anguloProximo(obj.rotation.y, anguloDa(novo.pecaExtra)),
          220,
        );
        break;
      }
      case "deslocado": {
        const { entrada, saida } = pontas(ev.lado, ev.indice);
        const inserida = this.pecas.get(ev.pecaInserida)!;
        const saiu = this.pecas.get(ev.pecaQueSaiu)!;
        await this.mover(
          inserida,
          posDaCasa(entrada.linha, entrada.coluna),
          inserida.rotation.y,
          220,
        );

        const passos: Promise<void>[] = [];
        novo.tabuleiro.forEach((linha, l) =>
          linha.forEach((p, c) => {
            const obj = this.pecas.get(p.id)!;
            const alvo = posDaCasa(l, c);
            if (!obj.position.equals(alvo)) passos.push(this.mover(obj, alvo, obj.rotation.y, 380));
          }),
        );
        passos.push(this.mover(saiu, posDaCasa(saida.linha, saida.coluna), saiu.rotation.y, 380));
        for (const p of ev.peoes) {
          const obj = this.peoes.get(p.jogador)!;
          const alvo = p.deuVolta
            ? this.posDoPeao(novo, p.jogador, saida)
            : this.posDoPeao(novo, p.jogador, p.para);
          passos.push(this.mover(obj, alvo, obj.rotation.y, 380));
        }
        const objDoMarcador = (m: (typeof ev.marcadores)[number]["marcador"]) =>
          m.tipo === "eco" ? this.ecos.get(m.item) : this.portais.get(m.cor)?.grupo;
        for (const m of ev.marcadores) {
          const obj = objDoMarcador(m.marcador);
          if (!obj) continue;
          const casa = m.deuVolta ? saida : m.para;
          passos.push(this.mover(obj, posDaCasa(casa.linha, casa.coluna, PISO), 0, 380));
        }
        await Promise.all(passos);

        const finais = [
          this.mover(
            saiu,
            LUGAR_DA_EXTRA,
            anguloProximo(saiu.rotation.y, anguloDa(novo.pecaExtra)),
            500,
            0.8,
          ),
        ];
        for (const p of ev.peoes.filter((x) => x.deuVolta)) {
          const obj = this.peoes.get(p.jogador)!;
          finais.push(
            this.mover(obj, this.posDoPeao(novo, p.jogador, p.para), obj.rotation.y, 600, 1.6),
          );
        }
        for (const m of ev.marcadores.filter((x) => x.deuVolta)) {
          const obj = objDoMarcador(m.marcador);
          if (obj)
            finais.push(this.mover(obj, posDaCasa(m.para.linha, m.para.coluna, PISO), 0, 600, 1.6));
        }
        await Promise.all(finais);
        break;
      }
      case "movido": {
        const obj = this.peoes.get(ev.jogador)!;
        for (const casa of ev.caminho) {
          const alvo = this.posDoPeao(novo, ev.jogador, casa);
          const rumo = Math.atan2(alvo.x - obj.position.x, alvo.z - obj.position.z);
          await this.mover(obj, alvo, anguloProximo(obj.rotation.y, rumo), 260, 0.02, true);
        }
        break;
      }
      case "dadoRolado":
        await esperar(450);
        break;
      case "cartaRevelada":
      case "acaoExtra":
        await esperar(500);
        break;
      case "goblinApareceu": {
        const goblin = this.portais.get(ev.cor)?.goblin;
        if (!goblin) break;
        goblin.visible = true;
        goblin.position.y = 0.9;
        await this.mover(goblin, new THREE.Vector3(0, 0, 0.2), 0, 420);
        break;
      }
      case "itemColetado": {
        const modelo = this.portais.get(ev.cor);
        if (!modelo) break;
        // O ícone sobe e some; quem levou: o peão (para cima) ou o goblin (que sai pulando).
        const voando = criarIconeDoItem(ev.item, 0.34);
        modelo.icone.getWorldPosition(voando.position);
        modelo.icone.visible = false;
        this.cena.add(voando);
        const passos = [this.mover(voando, voando.position.clone().setY(2.4), 0, 650)];
        if (modelo.goblin.visible) {
          const g = modelo.goblin;
          passos.push(
            this.mover(
              g,
              new THREE.Vector3(0, 0, ev.por.tipo === "goblin" ? 1.2 : -1.2),
              Math.PI,
              550,
              0.7,
            ),
          );
        }
        await Promise.all(passos);
        this.cena.remove(voando);
        modelo.goblin.visible = false;
        modelo.goblin.position.set(0, 0, 0.2);
        modelo.goblin.rotation.y = 0;
        break;
      }
      case "portalAbriu": {
        const modelo = this.portais.get(ev.cor);
        if (!modelo) break;
        trocarIconeDoItem(modelo.icone, ev.item);
        const eco = this.ecos.get(ev.item);
        await this.mover(
          modelo.grupo,
          posDaCasa(ev.posicao.linha, ev.posicao.coluna, PISO),
          0,
          650,
          1.2,
        );
        if (eco) {
          this.cena.remove(eco);
          this.ecos.delete(ev.item);
        }
        modelo.icone.visible = true;
        break;
      }
      case "portalFechou": {
        const modelo = this.portais.get(ev.cor);
        if (!modelo) break;
        await this.mover(modelo.grupo, modelo.grupo.position.clone().setY(-0.6), 0, 500);
        this.cena.remove(modelo.grupo);
        this.portais.delete(ev.cor);
        break;
      }
      case "turnoEncerrado":
      case "partidaEncerrada":
        break;
    }
  }

  // ---------- Construção ----------

  private criarPeca(p: Peca): THREE.Group {
    const g = new THREE.Group();
    const add = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      ry = 0,
    ) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.y = ry;
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    };
    const { mat, geo } = this;
    const fixa = p.fixa;
    add(geo.piso, fixa ? mat.pisoFixo : mat.piso, 0, PISO / 2, 0);
    const m = ABERTURAS_DA_FORMA[p.forma];
    const o = 0.5 - ESPESSURA / 2;
    const wy = PISO + ALTURA / 2;
    const parede = fixa ? mat.paredeFixa : mat.parede;
    if (!(m & NORTE)) add(geo.parede, parede, 0, wy, -o);
    if (!(m & SUL)) add(geo.parede, parede, 0, wy, o);
    if (!(m & LESTE)) add(geo.parede, parede, o, wy, 0, Math.PI / 2);
    if (!(m & OESTE)) add(geo.parede, parede, -o, wy, 0, Math.PI / 2);
    const py = PISO + (ALTURA * 1.18) / 2;
    for (const [x, z] of [
      [-o, -o],
      [o, -o],
      [-o, o],
      [o, o],
    ] as const) {
      add(geo.pilar, fixa ? mat.pilarFixo : mat.pilar, x, py, z);
    }
    if (fixa) add(geo.marca, mat.marca, 0, PISO + 0.01, 0, Math.PI / 4);

    const destaque = new THREE.Mesh(
      geo.destaque,
      new THREE.MeshBasicMaterial({
        color: 0xe9b24c,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
      }),
    );
    destaque.rotation.x = -Math.PI / 2;
    destaque.position.y = PISO + 0.006;
    destaque.visible = false;
    g.add(destaque);

    g.rotation.y = anguloDa(p);
    g.userData = { destaque };
    g.traverse((filho) => (filho.userData.pecaId = p.id));
    this.pecas.set(p.id, g);
    this.cena.add(g);
    return g;
  }

  private criarPeao(
    indice: number,
    personagem: number,
    jogador: string,
    varios: boolean,
  ): THREE.Group {
    const cor = CORES_DOS_PEOES[indice % CORES_DOS_PEOES.length]!;
    const { grupo, membros } = criarPersonagem(personagem, cor);
    marcarAjuda(grupo, { tipo: "peao", jogador });
    this.personagens.set(grupo, membros);
    if (varios) grupo.scale.setScalar(0.85);
    this.cena.add(grupo);
    return grupo;
  }

  private criarSetas(): void {
    // Pirâmide de base triangular deitada, face chata para baixo, apontando para -Z.
    const cone = new THREE.ConeGeometry(0.2, 0.38, 3).rotateX(-Math.PI / 2).scale(1, 0.35, 1);
    const alvo = new THREE.BoxGeometry(0.9, 0.2, 0.9);
    const invisivel = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const fora = TAMANHO;
    for (const i of ENTRADAS) {
      const defs: [Lado, Posicao, number][] = [
        ["cima", { linha: -1, coluna: i }, Math.PI],
        ["baixo", { linha: fora, coluna: i }, 0],
        ["esquerda", { linha: i, coluna: -1 }, -Math.PI / 2],
        ["direita", { linha: i, coluna: fora }, Math.PI / 2],
      ];
      for (const [lado, casa, ry] of defs) {
        const g = new THREE.Group();
        g.position.copy(posDaCasa(casa.linha, casa.coluna, ALTURA_DA_SETA));
        const mat = new THREE.MeshStandardMaterial({
          color: 0xe9b24c,
          emissive: 0x6b4a10,
          roughness: 0.4,
          metalness: 0.3,
          transparent: true,
        });
        const seta = new THREE.Mesh(cone, mat);
        seta.rotation.y = ry;
        seta.castShadow = true;
        g.add(seta, new THREE.Mesh(alvo, invisivel));
        const s: Seta = { lado, indice: i, casa, obj: g, mat };
        g.traverse((o) => (o.userData.seta = s));
        this.setas.push(s);
        this.cena.add(g);
      }
    }
  }

  // ---------- Posições e destaques ----------

  private posDoPeao(estado: EstadoPartida, jogador: string, casa: Posicao): THREE.Vector3 {
    const p = posDaCasa(casa.linha, casa.coluna, PISO);
    if (estado.jogadores.length > 1) {
      const i = estado.jogadores.findIndex((j) => j.id === jogador);
      const [dx, dz] = DESLOCAMENTO_DO_PEAO[i % DESLOCAMENTO_DO_PEAO.length]!;
      p.x += dx * 0.2;
      p.z += dz * 0.2;
    }
    return p;
  }

  private alvoDaExtra(): THREE.Vector3 {
    const s = this.setaSobre;
    return s && this.interacao.podeDeslocar
      ? posDaCasa(s.casa.linha, s.casa.coluna)
      : LUGAR_DA_EXTRA;
  }

  private atualizarDestaques(): void {
    const e = this.estado;
    this.alcancaveis = new Set(
      e ? this.interacao.alcancaveis.map((p) => e.tabuleiro[p.linha]![p.coluna]!.id) : [],
    );
    for (const [id, g] of this.pecas) {
      const d = g.userData.destaque as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
      d.visible = this.alcancaveis.has(id);
      d.material.opacity = id === this.pecaSobre ? 0.7 : 0.35;
    }
    for (const s of this.setas) {
      const sob = s === this.setaSobre && this.interacao.podeDeslocar;
      s.mat.opacity = this.interacao.podeDeslocar ? (sob ? 1 : 0.8) : 0.15;
      const y = sob ? ALTURA_DA_SETA_SOB_A_EXTRA : ALTURA_DA_SETA;
      if (s.obj.userData.y !== y) {
        s.obj.userData.y = y;
        const alvo = s.obj.position.clone().setY(y);
        void this.mover(s.obj, alvo, s.obj.rotation.y, 200);
      }
    }
  }

  // ---------- Ponteiro ----------

  private apontado(e: PointerEvent): { seta?: Seta; pecaId?: number } {
    const r = this.renderer.domElement.getBoundingClientRect();
    this.ponteiro.set(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -((e.clientY - r.top) / r.height) * 2 + 1,
    );
    this.raio.setFromCamera(this.ponteiro, this.camera);
    const alvos = [...this.setas.map((s) => s.obj), ...this.pecas.values()];
    const hits = this.raio.intersectObjects(alvos, true);
    // A peça extra pousada sobre uma seta tem prioridade sobre a caixa de clique da seta.
    const idExtra = this.estado?.pecaExtra.id;
    const hit = hits.find((h) => h.object.userData.pecaId === idExtra) ?? hits[0];
    return (hit?.object.userData ?? {}) as { seta?: Seta; pecaId?: number };
  }

  /** O que está sob o ponteiro no modo ajuda: o objeto visível mais próximo. */
  private inspecionado(e: PointerEvent): AlvoNaCena | null {
    this.apontado(e);
    const alvos = [
      ...this.setas.map((s) => s.obj),
      ...this.pecas.values(),
      ...this.peoes.values(),
      ...this.ecos.values(),
      ...[...this.portais.values()].map((p) => p.grupo),
    ];
    const hit = this.raio.intersectObjects(alvos, true).find((h) => visivel(h.object));
    if (!hit) return null;
    const u = hit.object.userData as { ajuda?: AlvoNaCena; seta?: Seta; pecaId?: number };
    if (u.ajuda) return u.ajuda;
    if (u.seta) return { tipo: "seta", lado: u.seta.lado, indice: u.seta.indice };
    if (u.pecaId !== undefined) return { tipo: "peca", id: u.pecaId };
    return null;
  }

  private mirar(seta: Seta | null): void {
    if (seta === this.setaSobre || !this.estado) return;
    this.setaSobre = seta;
    const extra = this.pecas.get(this.estado.pecaExtra.id)!;
    // Arco para passar por cima das paredes ao trocar de seta.
    void this.mover(extra, this.alvoDaExtra(), extra.rotation.y, 300, 0.5);
    this.atualizarDestaques();
  }

  private extraNaSeta(pecaId: number | undefined): boolean {
    return (
      pecaId !== undefined &&
      pecaId === this.estado?.pecaExtra.id &&
      this.setaSobre !== null &&
      this.interacao.podeDeslocar
    );
  }

  private readonly aoMoverPonteiro = (e: PointerEvent) => {
    if (!this.estado) return;
    if (this.modoAjuda) {
      this.renderer.domElement.style.cursor = this.inspecionado(e) ? "help" : "";
      return;
    }
    if (this.animando) return;
    const u = this.apontado(e);
    // A peça extra fica na última seta apontada; só muda ao apontar outra seta.
    if (u.seta && this.interacao.podeDeslocar) this.mirar(u.seta);
    const peca = u.pecaId !== undefined && this.alcancaveis.has(u.pecaId) ? u.pecaId : null;
    this.pecaSobre = peca;
    this.atualizarDestaques();
    this.renderer.domElement.style.cursor =
      peca !== null || this.extraNaSeta(u.pecaId) ? "pointer" : "";
  };

  private readonly aoApertar = (e: PointerEvent) => {
    this.apertou = [e.clientX, e.clientY];
  };

  private readonly aoSoltar = (e: PointerEvent) => {
    const a = this.apertou;
    this.apertou = null;
    if (!a || Math.hypot(e.clientX - a[0], e.clientY - a[1]) > 5) return;
    if (this.modoAjuda && this.estado) {
      if (e.button === 0)
        this.aoInteragir.aoInspecionar(this.inspecionado(e), e.clientX, e.clientY);
      return;
    }
    if (this.animando || !this.estado) return;
    const u = this.apontado(e);
    if (e.button === 2) {
      // Botão direito sobre a peça extra: gira no sentido horário.
      if (u.pecaId === this.estado.pecaExtra.id && this.interacao.podeDeslocar) {
        this.aoInteragir.aoGirar();
      }
      return;
    }
    if (e.button !== 0) return;
    if (this.extraNaSeta(u.pecaId)) {
      const s = this.setaSobre!;
      this.aoInteragir.aoDeslocar(s.lado, s.indice);
    } else if (u.pecaId !== undefined && this.alcancaveis.has(u.pecaId)) {
      const pos = this.posicaoDaPeca(u.pecaId);
      if (pos) this.aoInteragir.aoMover(pos);
    } else if (!u.seta && u.pecaId === undefined) {
      // Clique fora do labirinto: a peça extra volta ao seu lugar.
      this.mirar(null);
    }
  };

  private posicaoDaPeca(id: number): Posicao | null {
    const t = this.estado?.tabuleiro ?? [];
    for (let l = 0; l < t.length; l++) {
      const c = t[l]!.findIndex((p) => p.id === id);
      if (c >= 0) return { linha: l, coluna: c };
    }
    return null;
  }

  // ---------- Animação ----------

  private mover(
    obj: THREE.Object3D,
    para: THREE.Vector3,
    rotY: number,
    dur: number,
    arco = 0,
    andar = false,
  ): Promise<void> {
    return new Promise((fim) => {
      this.tweens.get(obj)?.fim();
      this.tweens.set(obj, {
        de: obj.position.clone(),
        para: para.clone(),
        r0: obj.rotation.y,
        r1: rotY,
        t0: performance.now(),
        dur,
        arco,
        andar,
        fim,
      });
    });
  }

  private passoDasAnimacoes(agora: number): void {
    for (const [obj, tw] of this.tweens) {
      const k = Math.min(1, (agora - tw.t0) / tw.dur);
      const f = tw.andar ? k : facilitar(k);
      const fGiro = tw.andar ? facilitar(Math.min(1, k * 3)) : f;
      obj.position.lerpVectors(tw.de, tw.para, f);
      obj.position.y += tw.arco * Math.sin(Math.PI * k);
      obj.rotation.y = tw.r0 + (tw.r1 - tw.r0) * fGiro;
      if (k >= 1) {
        this.tweens.delete(obj);
        tw.fim();
      }
    }
    for (const [cor, m] of this.portais) {
      m.icone.position.y = 0.8 + Math.sin(agora / 420 + cor.length) * 0.05;
    }
    for (const [obj, membros] of this.personagens) {
      posarPersonagem(membros, agora, this.tweens.get(obj)?.andar === true);
    }
  }

  private ajustarVista(): void {
    const w = this.host.clientWidth || 1;
    const h = this.host.clientHeight || 1;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    const dist = 14.5 * Math.max(1, 1.35 / this.camera.aspect);
    const dir = this.camera.position.clone().sub(this.controles.target).normalize();
    this.camera.position.copy(this.controles.target).addScaledVector(dir, dist);
    this.controles.maxDistance = Math.max(22, dist * 1.4);
  }
}
