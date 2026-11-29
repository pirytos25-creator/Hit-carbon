/**
 * Części gabloty NERKI (M8b): klucze zgodne z polem `part` faktów nerka.role.* (partia 3b), polskie nazwy anatomiczne
 * (etykiety, nie fakty). Model: blender/biomotion/export_kidney.py (węzły „part_<klucz>”, nerka.glb + nefron.glb).
 */
export const KIDNEY_PARTS = [
  'cortex', 'renal_pyramids', 'renal_papillae', 'renal_pelvis', 'ureter', 'renal_artery', 'renal_vein',
  'glomerulus', 'bowman_capsule', 'tubules', 'collecting_duct', 'nephron_vessels', 'nephron_venule',
] as const;
export type KidneyPart = (typeof KIDNEY_PARTS)[number];

export const KIDNEY_NAME_PL: Record<KidneyPart, string> = {
  cortex: 'Kora nerki (z kolumnami nerkowymi)',
  renal_pyramids: 'Piramidy nerkowe (rdzeń)',
  renal_papillae: 'Brodawki nerkowe',
  renal_pelvis: 'Miedniczka i kielichy nerkowe',
  ureter: 'Moczowód',
  renal_artery: 'Tętnica nerkowa',
  renal_vein: 'Żyła nerkowa',
  glomerulus: 'Kłębuszek nerkowy',
  bowman_capsule: 'Torebka kłębuszka',
  tubules: 'Kanaliki nerkowe (z pętlą)',
  collecting_duct: 'Kanalik zbiorczy',
  nephron_vessels: 'Naczynia nefronu',
  nephron_venule: 'Żyłka odprowadzająca krew',
};

export const KIDNEY_SCHEMATIC: ReadonlySet<string> = new Set(['glomerulus', 'bowman_capsule', 'tubules', 'collecting_duct', 'nephron_vessels', 'nephron_venule']);

const MACRO: readonly KidneyPart[] = ['cortex', 'renal_pyramids', 'renal_papillae', 'renal_pelvis', 'ureter', 'renal_artery', 'renal_vein'];
const GROUPS: Record<string, readonly KidneyPart[]> = {
  kidney: MACRO,
  medulla: ['renal_pyramids', 'renal_papillae'],
  nephron: ['glomerulus', 'bowman_capsule', 'tubules', 'collecting_duct'],
};

/** Klucz `part` faktu → część sceny albo grupa części (np. rdzeń = piramidy z brodawkami). */
export function kidneySceneKey(part: string): string | readonly string[] | null {
  if (GROUPS[part]) return GROUPS[part];
  return (KIDNEY_PARTS as readonly string[]).includes(part) ? part : null;
}
