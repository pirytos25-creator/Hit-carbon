/**
 * Gospodarz wtyczki 3D wyróżnika w widoku 3D atlasu (KONTRAKT_WYROZNIKA.md §4, M6).
 * Ładuje src/biomotion/signatures/<uklad>.ts przez loadSignature3D, buduje kontekst (tory z flows3d, siatki struktur,
 * poziom jakości, profil 'atlas') i co klatkę podaje Signature3DFrame. Brak wtyczki albo brak `signature` planszy = nic.
 *
 * - `meshes(meshId)`: trójkąty TEJ struktury wycięte ze scalonych plików po atrybucie `_id` (pamięć podręczna),
 *   `matrixWorld` = układ świata sceny; siatki nie są w scenie.
 * - Tory: tylko `signature.flows` obecne w flows3d.json i w bieżącym widoku (w układzie sceny, `za`).
 * - Poziom jakości: atlas nie ma wyboru jakości, więc 'Low' (budżet sprzętu szkolnego); `?jakosc3d=High` do pomiarów.
 * - beatPhase: zegar BioClock z tętnem umownym 60 → 150/min według state01 (atlas nie ma osi czasu filmu).
 */
import * as THREE from 'three';
import type { AtlasPlateContent } from '../atlas/types';
import { systemOfPlate } from '../atlas/palette';
import { BioClock } from '../biomotion/clock/BioClock';
import { tierParams } from '../biomotion/quality/tiers';
import { loadSignature3D, signaturePathFromPoints, type Signature3DHandle, type SignaturePath } from '../biomotion/signatures';
import type { QualityTier } from '../types/biogenesis';
import { za, type Flow3, type LoadedFile } from './engine';

const QUALITIES: readonly QualityTier[] = ['Low', 'Medium', 'High', 'Ultra', 'Cinematic'];

function qualityFromUrl(): QualityTier {
  const sp = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  if (sp?.has('pokaz')) return 'High'; // S9: jakość „Pokaz” na mocnym komputerze
  const q = sp?.get('jakosc3d') ?? null;
  return (QUALITIES as readonly string[]).includes(q ?? '') ? (q as QualityTier) : 'Low';
}

/**
 * M9 (uwagi z M7): struktury przesłaniające ruch wyróżnika na ujęciu całego ciała. Przy aktywnym wyróżniku host
 * przyciemnia je ditheringiem (setStructureAlpha); przy zamknięciu widoku przywraca. Klucz = plansza.
 */
const OCCLUDERS: Record<string, { re: RegExp; alpha: number }> = {
  // żebra, chrząstki i mięśnie międzyżebrowe zasłaniają chmurę powietrza w płucach (OBJĘTOŚĆ)
  oddechowy: { re: /^za:.* rib\.[lr]$|^za:Costal cartilage|^za:Sternum|^za:Manubrium|^za:Xiphoid|^za:External intercostal|^za:Internal intercostal/i, alpha: 0.18 },
  // żyły wrotne i glukoza biegną ZA wątrobą (MAGAZYN): wątroba, żebra i chrząstki półprzezroczyste
  pokarmowy: { re: /^za:.* rib\.[lr]$|^za:Costal cartilage|^za:Sternum|^za:Liver$|VH_M_liver_capsule$/i, alpha: 0.3 },
};

export class SignatureHost {
  readonly group = new THREE.Group();
  private handle: Signature3DHandle | null = null;
  private clock = new BioClock();
  private cache = new Map<string, THREE.Mesh[] | null>();
  private disposed = false;
  private lastKey = '';
  /** wyróżnik działa: rama ukrywa wtedy strzałki torów (decyzja UX §1: strzałki tylko w legendzie) */
  get active() { return this.handle !== null; }

  constructor(private files: LoadedFile[], private flows: Flow3[], private content: AtlasPlateContent) {
    this.group.name = 'atlas3d:signature';
  }

  async start(scene: THREE.Scene, camera: THREE.Camera, reduced: boolean, inView: (f: Flow3) => boolean) {
    const sig = this.content.signature;
    if (!sig) return;
    if (import.meta.env.DEV) (window as unknown as { __atlas3dSig?: SignatureHost }).__atlas3dSig = this; // pomiar i zrzuty
    const create = await loadSignature3D(this.content.id);
    if (!create || this.disposed) return;
    scene.add(this.group);
    const sys = systemOfPlate(this.content.id);
    const quality = qualityFromUrl();
    try {
      this.handle = create({
        signature: sig,
        scene: this.group,
        camera,
        paths: this.paths(inView),
        meshes: (id) => this.meshes(id),
        setStructureAlpha: (ids, alpha) => this.setStructureAlpha(ids, alpha),
        setStructureScale: (ids, scale) => this.setStructureScale(ids, scale),
        quality,
        tier: tierParams(quality),
        look: 'atlas',
        color: (hex) => hex, // profil 'atlas' bez mapowania tonów: token bez kompensacji
        colors: { system: sys?.color ?? '#e2e8f0', light: sys?.light ?? '#e2e8f0' },
        reducedMotion: reduced,
      });
    } catch (e) {
      // błąd wtyczki nie może zatrzymać widoku 3D: widok działa jak bez wyróżnika
      console.error(`[atlas3d] wyróżnik ${this.content.id}:`, e);
      this.handle = null;
      scene.remove(this.group);
      return;
    }
    const occ = OCCLUDERS[this.content.id];
    if (occ) {
      const ids = [...new Set(this.files.flatMap((f) => f.ids.filter((id) => occ.re.test(id))))];
      this.setStructureAlpha(ids, occ.alpha);
    }
  }

  /** Tory wyróżnika w bieżącym widoku (setPaths przy zmianie widoku). */
  paths(inView: (f: Flow3) => boolean): SignaturePath[] {
    const ids = this.content.signature?.flows ?? [];
    return ids.map((id) => this.flows.find((f) => f.id === id)).filter((f): f is Flow3 => !!f && inView(f) && f.points.length > 1)
      .map((f) => signaturePathFromPoints(f.id, f.kind, f.points.map(za)));
  }

  setView(key: string, inView: (f: Flow3) => boolean) {
    if (key === this.lastKey) return;
    this.lastKey = key;
    this.handle?.setPaths?.(this.paths(inView));
  }

  meshes(meshId: string): THREE.Mesh[] | null {
    if (this.cache.has(meshId)) return this.cache.get(meshId)!;
    const out: THREE.Mesh[] = [];
    const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), fn = new THREE.Vector3(), vn = new THREE.Vector3();
    for (const f of this.files) {
      const id = f.byMesh.get(meshId);
      if (!id) continue;
      for (const src of f.meshes) {
        const idAttr = src.geometry.getAttribute('_id');
        if (!idAttr) continue;
        const P = src.geometry.getAttribute('position'), N = src.geometry.getAttribute('normal'), I = src.geometry.getIndex();
        const count = I ? I.count : P.count;
        const pos: number[] = [], nor: number[] = [];
        for (let k = 0; k + 2 < count; k += 3) {
          const a = I ? I.getX(k) : k;
          if (Math.round(idAttr.getX(a)) !== id) continue;
          const tri = [a, I ? I.getX(k + 1) : k + 1, I ? I.getX(k + 2) : k + 2];
          // M9/A6: lewa połowa Z-Anatomy (lustrzane kopie) ma trójkąty nawinięte do środka; ujednolicamy nawinięcie
          // z normalnymi wierzchołków, żeby wtyczki z własnym materiałem FrontSide widziały obie połowy tak samo
          if (N) {
            e1.set(P.getX(tri[1]) - P.getX(tri[0]), P.getY(tri[1]) - P.getY(tri[0]), P.getZ(tri[1]) - P.getZ(tri[0]));
            e2.set(P.getX(tri[2]) - P.getX(tri[0]), P.getY(tri[2]) - P.getY(tri[0]), P.getZ(tri[2]) - P.getZ(tri[0]));
            fn.crossVectors(e1, e2);
            vn.set(N.getX(tri[0]) + N.getX(tri[1]) + N.getX(tri[2]), N.getY(tri[0]) + N.getY(tri[1]) + N.getY(tri[2]), N.getZ(tri[0]) + N.getZ(tri[1]) + N.getZ(tri[2]));
            if (fn.dot(vn) < 0) { const t = tri[1]; tri[1] = tri[2]; tri[2] = t; }
          }
          for (const i of tri) {
            pos.push(P.getX(i), P.getY(i), P.getZ(i));
            if (N) nor.push(N.getX(i), N.getY(i), N.getZ(i));
          }
        }
        if (!pos.length) continue;
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        if (nor.length) geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); else geo.computeVertexNormals();
        const m = new THREE.Mesh(geo);
        m.name = meshId;
        src.updateWorldMatrix(true, false);
        m.matrixAutoUpdate = false;
        m.matrix.copy(src.matrixWorld);
        m.matrixWorld.copy(src.matrixWorld);
        out.push(m);
      }
    }
    const res = out.length ? out : null;
    this.cache.set(meshId, res);
    return res;
  }

  /** stan krycia sprzed zmian wtyczki: (plik, id) → alfa odbiorcy */
  private alphaBase = new Map<LoadedFile, Map<number, number>>();

  setStructureAlpha(meshIds: readonly string[], alpha: number | null) {
    for (const f of this.files) {
      let touched = false;
      for (const meshId of meshIds) {
        const id = f.byMesh.get(meshId);
        if (!id) continue;
        const base = this.alphaBase.get(f) ?? new Map<number, number>();
        this.alphaBase.set(f, base);
        if (!base.has(id)) base.set(id, f.state.getAlpha(id));
        const a0 = base.get(id)!;
        f.state.setAlpha(id, alpha === null ? a0 : Math.min(a0, Math.max(0, alpha)));
        if (alpha === null) base.delete(id);
        touched = true;
      }
      if (touched) f.state.commit();
    }
  }

  /** pierwotne pozycje wierzchołków skalowanych struktur: atrybut pozycji → (meshId → indeksy, pozycje, środek) */
  private scaleBase = new Map<THREE.BufferAttribute, Map<string, { idx: number[]; orig: Float32Array; c: THREE.Vector3 }>>();

  setStructureScale(meshIds: readonly string[], scale: number | null) {
    for (const f of this.files) {
      for (const meshId of meshIds) {
        const id = f.byMesh.get(meshId);
        if (!id) continue;
        for (const m of f.meshes) {
          const idAttr = m.geometry.getAttribute('_id'), P = m.geometry.getAttribute('position') as THREE.BufferAttribute;
          if (!idAttr) continue;
          const per = this.scaleBase.get(P) ?? new Map<string, { idx: number[]; orig: Float32Array; c: THREE.Vector3 }>();
          this.scaleBase.set(P, per);
          let b = per.get(meshId);
          if (!b) {
            const idx: number[] = [];
            for (let i = 0; i < P.count; i++) if (Math.round(idAttr.getX(i)) === id) idx.push(i);
            if (!idx.length) continue;
            const orig = new Float32Array(idx.length * 3), c = new THREE.Vector3();
            idx.forEach((i, k) => { orig[k * 3] = P.getX(i); orig[k * 3 + 1] = P.getY(i); orig[k * 3 + 2] = P.getZ(i); c.x += orig[k * 3]; c.y += orig[k * 3 + 1]; c.z += orig[k * 3 + 2]; });
            c.divideScalar(idx.length);
            b = { idx, orig, c };
            per.set(meshId, b);
          }
          const s = scale ?? 1;
          b.idx.forEach((i, k) => P.setXYZ(i, b!.c.x + (b!.orig[k * 3] - b!.c.x) * s, b!.c.y + (b!.orig[k * 3 + 1] - b!.c.y) * s, b!.c.z + (b!.orig[k * 3 + 2] - b!.c.z) * s));
          P.needsUpdate = true;
          if (scale === null) per.delete(meshId);
        }
      }
    }
  }

  private restoreAlpha() {
    for (const [P, per] of this.scaleBase) { for (const b of per.values()) b.idx.forEach((i, k) => P.setXYZ(i, b.orig[k * 3], b.orig[k * 3 + 1], b.orig[k * 3 + 2])); P.needsUpdate = true; }
    this.scaleBase.clear();
    for (const [f, base] of this.alphaBase) { for (const [id, a] of base) f.state.setAlpha(id, a); f.state.commit(); }
    this.alphaBase.clear();
  }

  update(timeSec: number, state01: number, changeView: boolean, paused: boolean, hidden: boolean) {
    if (!this.handle) return;
    this.group.visible = !hidden;
    const hr = 60 + 90 * state01;
    const { dt, seeked } = this.clock.update(timeSec, hr, 12 + 28 * state01);
    try {
      this.handle.update({ timeSec, dtSec: paused ? 0 : dt, seeked, state01, changeView, paused, beatPhase: this.clock.beatPhase });
    } catch (e) {
      console.error(`[atlas3d] wyróżnik ${this.content.id}:`, e);
      this.dispose();
    }
  }

  dispose() {
    this.disposed = true;
    this.restoreAlpha();
    try { this.handle?.dispose(); } catch (e) { console.error(e); }
    this.handle = null;
    this.group.removeFromParent();
    for (const arr of this.cache.values()) for (const m of arr ?? []) m.geometry.dispose();
    this.cache.clear();
  }
}
