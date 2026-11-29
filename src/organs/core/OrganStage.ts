/**
 * Wspólna scena gabloty narządu (M8a): render (profil `atlas`, bez mapowania tonów), światła, kamera po torze (Rail)
 * z obrotem, pochyleniem ±35° i zoomem 0,6–2,5×, przekrój z zalaniem (stencil), wybór części przez GPU (ID w wierzchołku),
 * wyróżnienie wybranej części (reszta 35%) i najechanej, pętla klatek i pomiar. NIE zna narządu: treść buduje moduł
 * z src/organs/config/<narzad>.ts (OrganConfig.load), korzystając z pomocników poniżej. Kontrakt: KONTRAKT_GABLOTY.md.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { Rail, tierParams } from '../../biomotion';
import type { OrganConfig, OrganContent } from './types';

export function attrToFloat(attr: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) {
  const n = attr.count, s = attr.itemSize, out = new Float32Array(n * s);
  for (let i = 0; i < n; i++) for (let k = 0; k < s; k++) out[i * s + k] = attr.getComponent(i, k);
  return out;
}

/** Rozszerzenie shadera tkanki przez moduł (np. fala impulsu w sercu): uniformy + GLSL wstawiany po emissivemap.
 *  W GLSL dostępne: `pid` (ID części, float), `vObj` (pozycja w układzie sceny), `diffuseColor`, `totalEmissiveRadiance`. */
export interface TissueShaderExt { key: string; uniforms: Record<string, THREE.IUniform>; declarations: string; emissive: string }

/** Część do scalenia w grupę: siatka z glTF + klucz części (albo null = bez wyboru) + barwa tokenu. */
export interface GroupPart { mesh: THREE.Mesh; part: string | null; color: string }

/** S9 pokazu: jakość „Pokaz” (adres z ?pokaz) na mocnym komputerze; domyślnie Low (sprzęt szkolny, Intel UHD). */
export const SHOW_QUALITY = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('pokaz');

export class OrganStage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(16, 1, 0.01, 10);
  readonly rail: Rail;
  readonly loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  /** płaszczyzna przekroju (moduł ustawia normalną i położenie przez setCut) */
  readonly plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 10);
  content: OrganContent | null = null;
  /** jakość „Pokaz”: MSAA, płótno w rozdzielczości ekranu (do 2×), moduły mogą zagęścić cząstki */
  readonly high = SHOW_QUALITY;
  paused = false;
  reducedMotion = false;
  onFrame?: () => void;

  private cutConstant = 10;
  private caps: THREE.Object3D[] = [];
  private pickScene = new THREE.Scene();
  private pickTarget = new THREE.WebGLRenderTarget(1, 1);
  private uniforms = { uSel: { value: 0 }, uHover: { value: 0 }, uLight: { value: new THREE.Color('#ffffff') } };
  private raf = 0;
  private last = 0;
  private mainDist = 0.6;

  constructor(private host: HTMLElement, readonly config: OrganConfig, highlightLight: string) {
    const t = tierParams(SHOW_QUALITY ? 'High' : 'Low');
    this.renderer = new THREE.WebGLRenderer({ antialias: t.msaa, alpha: true, stencil: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(SHOW_QUALITY ? Math.min(2, window.devicePixelRatio || 1) : 1);
    this.renderer.localClippingEnabled = true;
    this.renderer.toneMapping = THREE.NoToneMapping; // profil `atlas` (zgodność barw z planszami)
    host.appendChild(this.renderer.domElement);
    this.uniforms.uLight.value.set(highlightLight);
    this.scene.add(new THREE.HemisphereLight('#dfe8ff', '#1a2238', 0.7));
    const key = new THREE.DirectionalLight('#fff4e8', 2.6); key.position.set(-0.6, 0.8, 1.0); this.scene.add(key);
    const fill = new THREE.DirectionalLight('#dde6ff', 0.9); fill.position.set(0.9, 0.1, 0.6); this.scene.add(fill);
    const rim = new THREE.DirectionalLight('#cfe0ff', 1.6); rim.position.set(0.2, 0.7, -1.0); this.scene.add(rim);
    this.rail = new Rail(this.camera, { az: 0, el: 4, dist: 0.62, target: new THREE.Vector3() });
    this.resize();
  }

  async load(base: string) {
    this.content = await this.config.load(this, base);
    const first = Object.keys(this.content.shots)[0];
    if (first) { this.mainDist = this.content.shots[first].dist; this.goShot(first, 0); }
  }

  // ------------------------------------------------------------------ pomocnicy dla modułów narządów
  /** ID części w wierzchołku (1..n) albo 0. */
  partIndex(part: string | null): number { return part ? this.config.parts.indexOf(part) + 1 : 0; }
  get clippingPlanes() { return [this.plane]; }

  /** Przekrój: normalna i położenie płaszczyzny (plane: n·x + c = 0); `on` = czy przecinać. */
  setCut(on: boolean, normal?: THREE.Vector3, constant?: number) {
    if (normal) this.plane.normal.copy(normal).normalize();
    if (constant !== undefined) this.cutConstant = constant;
    this.plane.constant = on ? this.cutConstant : 1e3;
    for (const o of this.caps) o.visible = on;
    for (const o of this.caps) if ((o as THREE.Mesh).userData.isCap) this.placeCap(o as THREE.Mesh);
  }

  /** Materiał tkanki: mat, AO i barwa z wierzchołków, wyróżnienie wybranej części (reszta 35%) i najechanej. */
  tissueMaterial(doubleSide: boolean, ext?: TissueShaderExt) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0, side: doubleSide ? THREE.DoubleSide : THREE.FrontSide, clippingPlanes: [this.plane] });
    const u = this.uniforms;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u, ext?.uniforms ?? {});
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float partId;\nvarying float vPart;\nvarying vec3 vObj;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPart = partId;\nvObj = position;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          uniform float uSel, uHover; uniform vec3 uLight;
          varying float vPart; varying vec3 vObj;
          ${ext?.declarations ?? ''}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float pid = floor(vPart + .5);
          if (uSel > .5) diffuseColor.rgb *= (abs(pid - uSel) < .5) ? 1.15 : .35;   // reszta 35% (karta Reżysera)
          if (uHover > .5 && abs(pid - uHover) < .5) diffuseColor.rgb = mix(diffuseColor.rgb, uLight, .22);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          ${ext?.emissive ?? ''}`);
    };
    m.customProgramCacheKey = () => `organ-tissue-${doubleSide ? 'd' : 's'}-${ext?.key ?? ''}`;
    return m;
  }

  pickMaterial(doubleSide: boolean) {
    const m = new THREE.MeshBasicMaterial({ side: doubleSide ? THREE.DoubleSide : THREE.FrontSide, clippingPlanes: [this.plane] });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float partId;\nvarying float vPart;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPart = partId;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPart;')
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor = vec4(floor(vPart + .5) / 255., 0., 0., 1.);');
    };
    m.customProgramCacheKey = () => `organ-pick-${doubleSide ? 'd' : 's'}`;
    return m;
  }

  /**
   * Scala części w jedną siatkę (układ sceny) z atrybutami: barwa (token × AO z COLOR_0), partId, kształty ruchu
   * (morph targets: `morphSlot(nazwaKształtu, k)` → numer gniazda < nMorph albo -1). Dodaje ją do sceny i do wyboru.
   */
  addGroup(parts: GroupPart[], opts: { nMorph?: number; morphSlot?: (name: string, k: number) => number; doubleSide?: boolean; shader?: TissueShaderExt; renderOrder?: number } = {}) {
    if (!parts.length) return undefined;
    const nMorph = opts.nMorph ?? 0;
    let nv = 0, ni = 0;
    for (const { mesh } of parts) { nv += mesh.geometry.attributes.position.count; ni += mesh.geometry.index ? mesh.geometry.index.count : mesh.geometry.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), pid = new Float32Array(nv), idx = new Uint32Array(ni);
    const aoOut = new Float32Array(nv);
    const morphs = Array.from({ length: nMorph }, () => new Float32Array(nv * 3));
    const v = new THREE.Vector3(), nm = new THREE.Matrix3(), lin = new THREE.Matrix3();
    let vo = 0, io = 0;
    for (const { mesh: p, part, color } of parts) {
      p.updateWorldMatrix(true, false);
      const M = p.matrixWorld; nm.getNormalMatrix(M); lin.setFromMatrix4(M);
      const g = p.geometry, P = attrToFloat(g.attributes.position);
      if (!g.attributes.normal) g.computeVertexNormals();
      const N = attrToFloat(g.attributes.normal);
      const aoAttr = g.attributes.color, ao = aoAttr ? attrToFloat(aoAttr) : null, aoS = aoAttr ? aoAttr.itemSize : 0;
      const c = new THREE.Color(color);
      const id = this.partIndex(part);
      const n = g.attributes.position.count;
      for (let i = 0; i < n; i++) {
        v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(M); pos.set([v.x, v.y, v.z], (vo + i) * 3);
        v.set(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]).applyMatrix3(nm).normalize(); nor.set([v.x, v.y, v.z], (vo + i) * 3);
        const a = ao ? 0.35 + 0.65 * ao[i * aoS] : 1;
        aoOut[vo + i] = a;
        col.set([c.r * a, c.g * a, c.b * a], (vo + i) * 3);
        pid[vo + i] = id;
      }
      const names: string[] = (p.userData.targetNames ?? p.parent?.userData?.targetNames ?? []) as string[];
      (g.morphAttributes.position ?? []).forEach((ma, k) => {
        const slot = opts.morphSlot ? opts.morphSlot(names[k] ?? '', k) : k;
        if (slot < 0 || slot >= nMorph) return;
        const D = attrToFloat(ma);
        for (let i = 0; i < n; i++) { v.set(D[i * 3], D[i * 3 + 1], D[i * 3 + 2]).applyMatrix3(lin); morphs[slot].set([v.x, v.y, v.z], (vo + i) * 3); }
      });
      if (g.index) { const I = g.index.array; for (let i = 0; i < I.length; i++) idx[io + i] = I[i] + vo; io += I.length; }
      else { for (let i = 0; i < n; i++) idx[io + i] = vo + i; io += n; }
      vo += n;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('partId', new THREE.BufferAttribute(pid, 1));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    if (nMorph) { geo.morphAttributes.position = morphs.map((m) => new THREE.BufferAttribute(m, 3)); geo.morphTargetsRelative = true; }
    geo.computeBoundingSphere();
    geo.userData.ao = aoOut;
    const mesh = new THREE.Mesh(geo, this.tissueMaterial(!!opts.doubleSide, opts.shader));
    mesh.renderOrder = opts.renderOrder ?? 6;
    this.scene.add(mesh);
    const pm = new THREE.Mesh(geo, this.pickMaterial(!!opts.doubleSide));
    pm.morphTargetInfluences = mesh.morphTargetInfluences;
    this.pickScene.add(pm);
    return mesh;
  }

  /**
   * Kadr z marginesem (S2 pokazu): cel = środek ramki obiektów, odległość taka, by bryła zajęła najwyżej `fill`
   * wysokości i szerokości kadru (FOV pionowe 16°, proporcje płótna). Ramka liczona z wierzchołków (bez cząstek).
   */
  frameObjects(objs: THREE.Object3D[], fill = 0.8): { target: [number, number, number]; dist: number } {
    const box = new THREE.Box3();
    for (const o of objs) box.expandByObject(o, true);
    const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
    const t = Math.tan((this.camera.fov * Math.PI) / 360);
    const aspect = Math.max(0.5, this.camera.aspect || 1);
    const half = Math.max(size.y / 2 / fill, size.x / 2 / fill / aspect, size.z / 2 / fill / aspect);
    return { target: [c.x, c.y, c.z], dist: half / t + Math.max(size.x, size.z) / 2 };
  }

  /** Nowa barwa całej grupy (token × AO), np. „ściany w barwie krwi”. */
  recolor(mesh: THREE.Mesh, color: string) {
    const col = mesh.geometry.attributes.color as THREE.BufferAttribute;
    const ao = mesh.geometry.userData.ao as Float32Array;
    const to = new THREE.Color(color);
    for (let i = 0; i < col.count; i++) col.setXYZ(i, to.r * ao[i], to.g * ao[i], to.b * ao[i]);
    col.needsUpdate = true;
  }

  /** Zalanie przekroju szczelnej grupy (stencil): tył +1, przód −1, płaszczyzna rysuje tam, gdzie licznik ≠ 0. */
  capGroup(mesh: THREE.Mesh, order: number, color: string, size = 0.4) {
    const mk = (side: THREE.Side, op: THREE.StencilOp) => {
      const mat = new THREE.MeshBasicMaterial({ side, clippingPlanes: [this.plane], depthWrite: false, depthTest: false, colorWrite: false,
        stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilFail: op, stencilZFail: op, stencilZPass: op });
      const s = new THREE.Mesh(mesh.geometry, mat);
      s.morphTargetInfluences = mesh.morphTargetInfluences; s.renderOrder = order; s.frustumCulled = false;
      return s;
    };
    const capMat = new THREE.MeshStandardMaterial({ color, roughness: 0.75, stencilWrite: true, stencilRef: 0, stencilFunc: THREE.NotEqualStencilFunc,
      stencilFail: THREE.ReplaceStencilOp, stencilZFail: THREE.ReplaceStencilOp, stencilZPass: THREE.ReplaceStencilOp });
    const cap = new THREE.Mesh(new THREE.PlaneGeometry(size, size), capMat);
    cap.userData.isCap = true;
    cap.renderOrder = order + 0.1;
    cap.onAfterRender = (r) => r.clearStencil();
    this.placeCap(cap);
    for (const o of [mk(THREE.BackSide, THREE.IncrementWrapStencilOp), mk(THREE.FrontSide, THREE.DecrementWrapStencilOp), cap]) { this.scene.add(o); this.caps.push(o); }
  }

  private placeCap(cap: THREE.Mesh) {
    // płaszczyzna n·x + c = 0: punkt −c·n, orientacja wzdłuż −n (widać ją od strony usuniętej części)
    cap.position.copy(this.plane.normal).multiplyScalar(-this.cutConstant);
    cap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), this.plane.normal.clone().negate());
  }

  /** Bryła schematu (np. węzeł, jądro): wybieralna jak część, materiał podany przez moduł. */
  addSchematic(geometry: THREE.BufferGeometry, part: string, material: THREE.Material, parent: THREE.Object3D = this.scene, position?: THREE.Vector3) {
    geometry.setAttribute('partId', new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count).fill(this.partIndex(part)), 1));
    const m = new THREE.Mesh(geometry, material); if (position) m.position.copy(position); m.renderOrder = 7; parent.add(m);
    const pm = new THREE.Mesh(geometry, this.pickMaterial(false)); if (position) pm.position.copy(position); this.pickScene.add(pm);
    return m;
  }

  // ------------------------------------------------------------------ sterowanie
  goShot(name: string, dur = 1.2) {
    const s = this.content?.shots[name];
    if (!s) return;
    this.rail.go({ az: s.az, el: s.el, dist: s.dist, target: new THREE.Vector3(...s.target) }, this.reducedMotion ? 0 : dur);
  }

  /** Obrót (przeciąganie): poziomo bez ograniczeń, pionowo ±35° (wyjątek gablot, decyzja Dyrygenta). */
  orbit(dAz: number, dEl: number) {
    const c = this.rail.cur;
    this.rail.go({ az: c.az + dAz, el: Math.max(-35, Math.min(35, c.el + dEl)) }, 0);
  }

  /** Zoom 0,6–2,5× kadru głównego. */
  zoom(factor: number) {
    const d = Math.max(this.mainDist / 2.5, Math.min(this.mainDist / 0.6, this.rail.cur.dist * factor));
    this.rail.go({ dist: d }, 0);
  }

  /** Wybór przez GPU: klucz części pod pikselem (x, y w px płótna CSS). */
  pick(x: number, y: number): string | null {
    const r = this.renderer, el = r.domElement;
    this.camera.setViewOffset(el.clientWidth, el.clientHeight, Math.round(x), Math.round(y), 1, 1);
    r.setRenderTarget(this.pickTarget);
    r.setClearColor(0x000000, 0);
    r.clear();
    r.render(this.pickScene, this.camera);
    const px = new Uint8Array(4);
    r.readRenderTargetPixels(this.pickTarget, 0, 0, 1, 1, px);
    r.setRenderTarget(null);
    this.camera.clearViewOffset();
    const id = px[0];
    return id > 0 && id <= this.config.parts.length ? this.config.parts[id - 1] : null;
  }

  setSelected(p: string | null) { this.uniforms.uSel.value = this.partIndex(p); }
  setHovered(p: string | null) { this.uniforms.uHover.value = this.partIndex(p); }

  resize() {
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1;
    this.renderer.setSize(w, h, true);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  // ------------------------------------------------------------------ pętla
  start() {
    this.last = performance.now();
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.step(dt);
      this.renderer.render(this.scene, this.camera);
      this.onFrame?.();
    };
    this.raf = requestAnimationFrame(loop);
  }

  step(dt: number) {
    const run = !this.paused && !this.reducedMotion;
    this.content?.step(run ? dt : 0, run, this.camera);
    this.rail.update(dt);
  }

  /** Pomiar jak __atlas3dBench: n klatek render + readPixels (ANGLE nie czeka na finish). */
  bench(n = 240) {
    const gl = this.renderer.getContext(), px = new Uint8Array(4), t0 = performance.now();
    for (let i = 0; i < n; i++) { this.step(1 / 60); this.renderer.render(this.scene, this.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
    const ms = (performance.now() - t0) / n;
    return { msPerFrame: +ms.toFixed(2), fps: +(1000 / ms).toFixed(1), calls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles };
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.content?.dispose?.();
    for (const s of [this.scene, this.pickScene]) s.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose()); else mat?.dispose();
    });
    this.pickTarget.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss(); // kontekst WebGL zwolniony od razu (Intel UHD: współdzielona pamięć z widokiem 3D atlasu)
    this.renderer.domElement.remove();
  }
}
