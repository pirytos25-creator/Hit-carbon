/**
 * F5 akt 4 (M7_WPIECIE_DO_FILMU §2, typ T3): PRACA w ujęciu `act04-s1-muscle-belly` (u 0–0,30).
 * Pęczki modelu muscle_sarcomere (siatki Fascicles_TypeI_Oxidative i Fascicles_TypeII_Glycolytic) dzielą się na
 * pojedyncze pęczki (spójne składowe siatki). Typ II dzieli się na IIa i IIx w proporcji 35 : 23 (fakt
 * miesniowy.metric.sklad_wlokien_m_obszernego_bocznego_i_iia_iix). Barwy to odcienie układu mięśniowego.
 * Moment 1 (sprint): migoczą I + IIa + połowa IIx (fakt rekrutowane_wlokna_miesniowe; „część” bez liczby = połowa,
 * ilustracja); tempo migotania stopień 3 (ilustracja). Licznik HUD z faktu rekrutacji.
 */
import * as THREE from 'three';
import { compensateHexForAgX } from '../biomotion/look/agx';
import { createFactHudSwitch } from './filmFactHud';

const SHOT: [number, number] = [0.0, 0.30];
const FIBER_HEX = { I: '#9E3F2C', IIa: '#C8553D', IIx: '#EE8A6E' } as const;
type FiberType = keyof typeof FIBER_HEX;

/**
 * Pęczki jako osobne geometrie: spójne składowe siatki (po indeksach trójkątów) złączone w pęczki (patrz niżej).
 */
function splitComponents(g: THREE.BufferGeometry): THREE.BufferGeometry[] {
  const geo = g.index ? g : g.toNonIndexed();
  const pos = geo.attributes.position;
  const n = pos.count;
  const idx = geo.index ? Array.from(geo.index.array) : Array.from({ length: n }, (_, i) => i);
  const par = Int32Array.from({ length: n }, (_, i) => i);
  const find = (a: number): number => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
  for (let t = 0; t < idx.length; t += 3) { const a = find(idx[t]), b = find(idx[t + 1]), c = find(idx[t + 2]); par[b] = a; par[c] = a; }
  const comps = new Map<number, number[]>();
  for (let t = 0; t < idx.length; t += 3) { const r = find(idx[t]); (comps.get(r) ?? comps.set(r, []).get(r)!).push(idx[t], idx[t + 1], idx[t + 2]); }
  // pęczek = walec z 4 pasów bocznych i 2 denek (osobne wierzchołki). Denka z lewego końca (krótkie w osi x) są
  // ziarnami; każdą składową przypisujemy do najbliższego ziarna po środku ramki przekroju (y, z).
  const items = [...comps.values()].map((tri) => {
    const b = new THREE.Box3();
    for (const v of tri) b.expandByPoint(new THREE.Vector3(pos.getX(v), pos.getY(v), pos.getZ(v)));
    return { tri, b, y: (b.min.y + b.max.y) / 2, z: (b.min.z + b.max.z) / 2, dx: b.max.x - b.min.x, cx: (b.min.x + b.max.x) / 2 };
  });
  const maxDx = Math.max(...items.map((i) => i.dx)), midX = (Math.min(...items.map((i) => i.b.min.x)) + Math.max(...items.map((i) => i.b.max.x))) / 2;
  const seeds = items.filter((i) => i.dx < 0.2 * maxDx && i.cx < midX);
  const groups: { y: number; z: number; tri: number[] }[] = seeds.length ? seeds.map((q) => ({ y: q.y, z: q.z, tri: [] as number[] })) : [];
  for (const it of items) {
    if (!groups.length) { groups.push({ y: it.y, z: it.z, tri: [...it.tri] }); continue; }
    let best = groups[0], bd = Infinity;
    for (const q of groups) { const d = Math.hypot(q.y - it.y, q.z - it.z); if (d < bd) { bd = d; best = q; } }
    best.tri.push(...it.tri);
  }
  return groups.map((q) => { const sub = geo.clone(); sub.setIndex(q.tri); return sub; });
}

/** Dzieli pęczki na osobne siatki PRZED nadaniem materiałów sceny (każdy pęczek ma własny materiał). */
export function splitFascicles(root: THREE.Object3D) {
  const items: { mesh: THREE.Mesh; type: FiberType; idx: number }[] = [];
  const count: Record<FiberType, number> = { I: 0, IIa: 0, IIx: 0 };
  for (const name of ['Fascicles_TypeI_Oxidative', 'Fascicles_TypeII_Glycolytic']) {
    const src = root.getObjectByName(name) as THREE.Mesh | null;
    if (!src?.isMesh) continue;
    const parts = splitComponents(src.geometry);
    if (parts.length < 2) { items.push({ mesh: src, type: name.includes('TypeI_') ? 'I' : 'IIa', idx: 0 }); continue; }
    parts.forEach((geom, k) => {
      const mesh = new THREE.Mesh(geom, src.material);
      mesh.name = `${name}_${k}`;
      mesh.position.copy(src.position); mesh.quaternion.copy(src.quaternion); mesh.scale.copy(src.scale);
      src.parent!.add(mesh);
      // typ II: 35 : 23 (IIa : IIx) przemiennie, zaokrąglone do liczby pęczków
      const nx = Math.round((parts.length * 23) / 58); // ile pęczków IIx wśród typu II
      const type: FiberType = name.includes('TypeI_') ? 'I' : Math.floor(((k + 1) * nx) / parts.length) > Math.floor((k * nx) / parts.length) ? 'IIx' : 'IIa';
      items.push({ mesh, type, idx: count[type]++ });
    });
    src.removeFromParent();
  }
  return items;
}

export function createAct4Signatures(items: { mesh: THREE.Mesh; type: FiberType; idx: number }[]) {
  const hud = createFactHudSwitch('miesniowy.metric.rekrutowane_wlokna_miesniowe');
  const st = items.map((it, n) => {
    const mat = it.mesh.material as THREE.MeshStandardMaterial;
    const hex = compensateHexForAgX(FIBER_HEX[it.type]);
    return { ...it, mat, phase: (n * 0.618) % 1, emissive0: mat.emissive.clone(), ei0: mat.emissiveIntensity, color0: mat.color.clone(), tint: new THREE.Color(hex), glow: new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), 0.3), dim: new THREE.Color(hex).lerp(new THREE.Color('#2b2d33'), 0.75) };
  });
  if (import.meta.env.DEV) (window as unknown as { __act4Sig?: unknown }).__act4Sig = st; // pomiar i zrzuty
  let t = 0, wasOn = false;
  return {
    update(u: number, dt: number) {
      t += dt;
      const on = u >= SHOT[0] && u <= SHOT[1];
      hud.set(on && u > 0.01);
      if (!on) {
        if (wasOn) for (const s of st) { s.mat.emissive.copy(s.emissive0); s.mat.emissiveIntensity = s.ei0; s.mat.color.copy(s.color0); }
        wasOn = false;
        return;
      }
      wasOn = true;
      const fade = 1 - THREE.MathUtils.smoothstep(u, SHOT[1] - 0.02, SHOT[1]);
      for (const s of st) {
        const active = s.type !== 'IIx' || s.idx % 2 === 0;
        const f = Math.max(0, Math.sin((t * 3.2 + s.phase) * Math.PI * 2)) ** 6;
        // kontrast (przegląd filmu): rekrutowany = pełna barwa i mocny błysk; przygaszony = szarawy, bez emisji
        s.mat.color.copy(active ? s.tint : s.dim);
        s.mat.emissive.copy(s.glow);
        s.mat.emissiveIntensity = active ? (0.12 + 3.4 * f) * fade : 0;
      }
    },
    dispose() { hud.dispose(); },
  };
}
