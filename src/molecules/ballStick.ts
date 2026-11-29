/**
 * Model „kulki i wiązania” cząsteczki: barwy pierwiastków CPK (konwencja Jmol: H biały, C szary, N niebieski,
 * O czerwony), kulki ok. 0,3 promienia van der Waalsa, wiązanie podwójne jako dwa cieńsze pręty.
 * Matowe (MeshLambert, bez przezroczystości), instancje: 1 wywołanie rysowania na pierwiastek + 1 na wiązania.
 * Poziom szczegółu: `detail` (podział kulek) i `segments` (ścianki wiązań) dobiera wołający według jakości.
 */
import * as THREE from 'three';
import type { Element, Molecule } from './zmatrix';

export const CPK: Record<Element, string> = { H: '#FFFFFF', C: '#909090', N: '#3050F8', O: '#FF0D0D' };
const BALL_A: Record<Element, number> = { H: 0.26, C: 0.4, N: 0.39, O: 0.38 }; // Å (ok. 0,3 × vdW)
const BOND_R = 0.1; // Å

export function createBallStick(mol: Molecule, scale: number, opts: { detail?: number; segments?: number } = {}) {
  const g = new THREE.Group();
  g.name = `molecule_${mol.id}`;
  const detail = opts.detail ?? 1, seg = opts.segments ?? 8;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const geoms: THREE.BufferGeometry[] = [], mats: THREE.Material[] = [];
  for (const el of Object.keys(CPK) as Element[]) {
    const list = mol.atoms.filter((a) => a.el === el);
    if (!list.length) continue;
    const geo = new THREE.IcosahedronGeometry(BALL_A[el] * scale, detail), mat = new THREE.MeshLambertMaterial({ color: CPK[el] });
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((a, n) => im.setMatrixAt(n, m4.makeTranslation(a.p.x * scale, a.p.y * scale, a.p.z * scale)));
    im.frustumCulled = false; g.add(im); geoms.push(geo); mats.push(mat);
  }
  const rods: { a: THREE.Vector3; b: THREE.Vector3; r: number }[] = [];
  for (const b of mol.bonds) {
    const pa = mol.atoms[b.a].p.clone().multiplyScalar(scale), pb = mol.atoms[b.b].p.clone().multiplyScalar(scale);
    if (b.order === 1) { rods.push({ a: pa, b: pb, r: BOND_R * scale }); continue; }
    const dir = pb.clone().sub(pa).normalize();
    const side = new THREE.Vector3().crossVectors(dir, Math.abs(dir.y) < 0.9 ? up : new THREE.Vector3(1, 0, 0)).normalize().multiplyScalar(0.13 * scale);
    for (const k of [1, -1]) rods.push({ a: pa.clone().addScaledVector(side, k), b: pb.clone().addScaledVector(side, k), r: BOND_R * 0.7 * scale });
  }
  const bgeo = new THREE.CylinderGeometry(1, 1, 1, seg, 1, true), bmat = new THREE.MeshLambertMaterial({ color: '#c9ccd2' });
  const bim = new THREE.InstancedMesh(bgeo, bmat, rods.length);
  rods.forEach((r, n) => {
    const d = r.b.clone().sub(r.a), len = d.length();
    q.setFromUnitVectors(up, d.normalize());
    bim.setMatrixAt(n, m4.compose(r.a.clone().lerp(r.b, 0.5), q, s.set(r.r, len, r.r)));
  });
  bim.frustumCulled = false; g.add(bim); geoms.push(bgeo); mats.push(bmat);
  return { group: g, dispose: () => { geoms.forEach((x) => x.dispose()); mats.forEach((x) => x.dispose()); } };
}
