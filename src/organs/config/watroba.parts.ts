/**
 * Części gabloty WĄTROBY (M8b-K3): klucze zgodne z polem `part` faktów watroba.role.* (partia 3b), polskie nazwy
 * anatomiczne (etykiety, nie fakty). Model: blender/biomotion/export_liver.py (węzły „part_<klucz>”); zrazik: schemat w kodzie.
 */
export const LIVER_PARTS = [
  'right_lobe', 'left_lobe', 'gallbladder', 'bile_ducts', 'portal_vein', 'hepatic_artery', 'hepatic_veins',
  'lobule', 'hepatocytes', 'central_vein', 'portal_triad',
] as const;
export type LiverPart = (typeof LIVER_PARTS)[number];

export const LIVER_NAME_PL: Record<LiverPart, string> = {
  right_lobe: 'Płat prawy wątroby',
  left_lobe: 'Płat lewy wątroby',
  gallbladder: 'Pęcherzyk żółciowy',
  bile_ducts: 'Drogi żółciowe',
  portal_vein: 'Żyła wrotna',
  hepatic_artery: 'Tętnica wątrobowa',
  hepatic_veins: 'Żyły wątrobowe',
  lobule: 'Zrazik wątroby',
  hepatocytes: 'Komórki wątrobowe (beleczki)',
  central_vein: 'Żyła środkowa',
  portal_triad: 'Triada wątrobowa',
};

export const LIVER_SCHEMATIC: ReadonlySet<string> = new Set(['lobule', 'hepatocytes', 'central_vein', 'portal_triad']);

const GROUPS: Record<string, readonly LiverPart[]> = {
  liver: ['right_lobe', 'left_lobe'],
  lobes: ['right_lobe', 'left_lobe'],
};

/** Klucz `part` faktu → część sceny albo grupa części (np. płaty). */
export function liverSceneKey(part: string): string | readonly string[] | null {
  if (GROUPS[part]) return GROUPS[part];
  return (LIVER_PARTS as readonly string[]).includes(part) ? part : null;
}
