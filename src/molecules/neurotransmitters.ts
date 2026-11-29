/**
 * Neuroprzekaźniki jako macierze Z wpisane ręcznie (zmatrix.ts). Wzory: acetylocholina C7H16NO2+ (kation).
 * Konformacja N–C–C–O gauche (ok. 80°), typowa dla acetylocholiny; grupa estrowa płaska (trans).
 */
import { buildMolecule, type ZRow } from './zmatrix';

const ME_H = (c: number, from: number, ref: number): ZRow[] =>
  [60, 180, 300].map((d) => ['H', c, 1.09, from, 109.5, ref, d] as ZRow);
const CH2_H = (c: number, from: number, ref: number): ZRow[] =>
  [120, -120].map((d) => ['H', c, 1.09, from, 109.5, ref, d] as ZRow);

/** (CH3)3N+–CH2–CH2–O–C(=O)–CH3 */
const ACH: ZRow[] = [
  ['N', -1, 0, -1, 0, -1, 0],      // 0 N+
  ['C', 0, 1.50, -1, 0, -1, 0],    // 1 metyl
  ['C', 0, 1.50, 1, 109.5, -1, 0], // 2 metyl
  ['C', 0, 1.50, 1, 109.5, 2, 120],  // 3 metyl
  ['C', 0, 1.50, 1, 109.5, 2, -120], // 4 Cα
  ['C', 4, 1.53, 0, 115, 1, 180],    // 5 Cβ
  ['O', 5, 1.43, 4, 109, 0, 80],     // 6 O estrowy (N–C–C–O gauche)
  ['C', 6, 1.34, 5, 117, 4, 180],    // 7 C karbonylowy
  ['O', 7, 1.21, 6, 123, 5, 0],      // 8 O karbonylowy (C=O)
  ['C', 7, 1.50, 6, 111, 5, 180],    // 9 metyl acetylu
  ...ME_H(1, 0, 2), ...ME_H(2, 0, 1), ...ME_H(3, 0, 1),
  ...CH2_H(4, 0, 5), ...CH2_H(5, 4, 6),
  ...ME_H(9, 7, 6),
];

export const ACETYLCHOLINE = buildMolecule('acetylcholine', 'Acetylocholina', ACH, [[7, 8]]);
