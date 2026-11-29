/**
 * Cząsteczki wpisane ręcznie jako macierz Z (długość wiązania, kąt, kąt dwuścienny), bez plików z zewnątrz.
 * Geometria z typowych wartości podręcznikowych (np. C–C 1,53 Å, C–N 1,50 Å, C–O 1,43 Å, C=O 1,21 Å, C–H 1,09 Å,
 * kąt czworościenny 109,5°, w pierścieniu aromatycznym 120° i C–C 1,39 Å). To model poglądowy (kulki i wiązania),
 * nie wynik obliczeń kwantowych.
 */
import * as THREE from 'three';

export type Element = 'H' | 'C' | 'N' | 'O';
/** [pierwiastek, i (wiązanie z), długość Å, j (kąt z), kąt °, k (dwuścienny z), dwuścienny °]; indeksy od 0, -1 = brak */
export type ZRow = [Element, number, number, number, number, number, number];

export interface Molecule {
  id: string;
  namePl: string;
  atoms: { el: Element; p: THREE.Vector3 }[];
  bonds: { a: number; b: number; order: 1 | 2 }[];
}

const COV: Record<Element, number> = { H: 0.31, C: 0.76, N: 0.71, O: 0.66 };

/** Macierz Z → współrzędne kartezjańskie (metoda NeRF). */
export function fromZMatrix(rows: ZRow[]): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  const deg = Math.PI / 180;
  rows.forEach(([, i, r, j, ang, k, dih], n) => {
    if (n === 0) { out.push(new THREE.Vector3()); return; }
    if (n === 1) { out.push(new THREE.Vector3(r, 0, 0).add(out[i])); return; }
    const a = out[i], b = out[j];
    const c = k >= 0 ? out[k] : a.clone().add(new THREE.Vector3(0, 1, 0)).add(b.clone().sub(a).multiplyScalar(0.001)).add(new THREE.Vector3(0, 0, 0));
    // układ lokalny: bc = b - c, n = (b - c) × (a - b)
    const bc = new THREE.Vector3().subVectors(a, b).normalize();
    let nrm = new THREE.Vector3().subVectors(b, c).cross(bc);
    if (nrm.lengthSq() < 1e-10) nrm = new THREE.Vector3(0, 0, 1).cross(bc);
    if (nrm.lengthSq() < 1e-10) nrm = new THREE.Vector3(0, 1, 0).cross(bc);
    nrm.normalize();
    const m = new THREE.Vector3().crossVectors(nrm, bc);
    const th = ang * deg, ph = dih * deg;
    const d2 = new THREE.Vector3(-r * Math.cos(th), r * Math.sin(th) * Math.cos(ph), r * Math.sin(th) * Math.sin(ph));
    out.push(new THREE.Vector3().addScaledVector(bc, d2.x).addScaledVector(m, d2.y).addScaledVector(nrm, d2.z).add(a));
  });
  return out;
}

/** Cząsteczka z macierzy Z; wiązania z odległości (≤ 1,2 × suma promieni kowalencyjnych), podwójne z listy. */
export function buildMolecule(id: string, namePl: string, rows: ZRow[], doubles: [number, number][] = []): Molecule {
  const pts = fromZMatrix(rows);
  const atoms = rows.map(([el], n) => ({ el, p: pts[n] }));
  const center = pts.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / pts.length);
  for (const a of atoms) a.p.sub(center);
  const isDouble = (a: number, b: number) => doubles.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  const bonds: Molecule['bonds'] = [];
  for (let a = 0; a < atoms.length; a++) for (let b = a + 1; b < atoms.length; b++) {
    if (atoms[a].el === 'H' && atoms[b].el === 'H') continue;
    if (atoms[a].p.distanceTo(atoms[b].p) <= 1.2 * (COV[atoms[a].el] + COV[atoms[b].el])) bonds.push({ a, b, order: isDouble(a, b) ? 2 : 1 });
  }
  return { id, namePl, atoms, bonds };
}
