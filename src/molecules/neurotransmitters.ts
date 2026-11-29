/**
 * Neuroprzekaźniki jako macierze Z wpisane ręcznie (zmatrix.ts). Wzory: acetylocholina C7H16NO2+ (kation),
 * noradrenalina C8H11NO3 i adrenalina C9H13NO3 (postać obojętna, pierścień katecholowy w wiązaniach Kekulégo).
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

/** Pierścień katecholowy (3,4-dihydroksyfenyl) z łańcuchem –CH(OH)–CH2–N; indeksy 0–11 jak niżej. */
const CATECHOL_CHAIN: ZRow[] = [
  ['C', -1, 0, -1, 0, -1, 0],         // 0 C1 (przy łańcuchu)
  ['C', 0, 1.39, -1, 0, -1, 0],       // 1 C2
  ['C', 1, 1.39, 0, 120, -1, 0],      // 2 C3
  ['C', 2, 1.39, 1, 120, 0, 0],       // 3 C4
  ['C', 3, 1.39, 2, 120, 1, 0],       // 4 C5
  ['C', 4, 1.39, 3, 120, 2, 0],       // 5 C6
  ['C', 0, 1.51, 1, 120, 2, 180],     // 6 Cβ
  ['O', 2, 1.36, 1, 120, 0, 180],     // 7 O przy C3
  ['O', 3, 1.36, 2, 120, 1, 180],     // 8 O przy C4
  ['C', 6, 1.53, 0, 112, 1, 90],      // 9 Cα
  ['O', 6, 1.43, 0, 109.5, 9, 120],   // 10 O grupy hydroksylowej przy Cβ
  ['N', 9, 1.47, 6, 111, 0, 180],     // 11 N
  ['H', 1, 1.08, 0, 120, 2, 180], ['H', 4, 1.08, 3, 120, 2, 180], ['H', 5, 1.08, 4, 120, 3, 180], // H pierścienia
  ['H', 7, 0.96, 2, 109, 1, 180], ['H', 8, 0.96, 3, 109, 2, 180], // H fenoli
  ['H', 6, 1.09, 0, 109.5, 9, -120], ['H', 10, 0.96, 6, 109, 0, 180], // H przy Cβ, H grupy OH
  ...CH2_H(9, 6, 11),
];
const RING_DOUBLES: [number, number][] = [[0, 1], [2, 3], [4, 5]];

/** Noradrenalina: –NH2 */
const NA: ZRow[] = [...CATECHOL_CHAIN, ['H', 11, 1.01, 9, 109.5, 6, 60], ['H', 11, 1.01, 9, 109.5, 6, -60]];
/** Adrenalina: –NH–CH3 (atom 22 = metyl przy N) */
const A: ZRow[] = [...CATECHOL_CHAIN, ['H', 11, 1.01, 9, 109.5, 6, -60], ['C', 11, 1.47, 9, 112, 6, 60], ...ME_H(22, 11, 9)];

export const NORADRENALINE = buildMolecule('noradrenaline', 'Noradrenalina', NA, RING_DOUBLES);
export const ADRENALINE = buildMolecule('adrenaline', 'Adrenalina', A, RING_DOUBLES);

/** Kolejność w gablocie (cykl przy synapsie). */
export const NEUROTRANSMITTERS = [ACETYLCHOLINE, NORADRENALINE, ADRENALINE];
