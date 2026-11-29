/**
 * Części gabloty mózgu: klucze zgodne z polem `part` faktów mozg_gablota.role.* (src/atlas/data/organs, partia 3b),
 * polskie nazwy anatomiczne (etykiety, nie fakty). Model: blender/biomotion/export_brain.py (węzły „part:<klucz>”).
 */
export const BRAIN_PARTS = [
  'frontal_lobe', 'precentral_gyrus', 'parietal_lobe', 'postcentral_gyrus', 'temporal_lobe', 'occipital_lobe',
  'cerebellum', 'thalamus', 'hypothalamus', 'midbrain', 'pons', 'medulla', 'corpus_callosum', 'spinal_cord', 'motor_pathway',
  'synapse', 'neurotransmitter',
] as const;
export type BrainPart = (typeof BRAIN_PARTS)[number];

export const BRAIN_NAME_PL: Record<BrainPart, string> = {
  frontal_lobe: 'Płat czołowy',
  precentral_gyrus: 'Zakręt przedśrodkowy (kora ruchowa)',
  parietal_lobe: 'Płat ciemieniowy',
  postcentral_gyrus: 'Zakręt zaśrodkowy (kora czuciowa)',
  temporal_lobe: 'Płat skroniowy',
  occipital_lobe: 'Płat potyliczny',
  cerebellum: 'Móżdżek',
  thalamus: 'Wzgórze',
  hypothalamus: 'Podwzgórze',
  midbrain: 'Śródmózgowie',
  pons: 'Most',
  medulla: 'Rdzeń przedłużony',
  corpus_callosum: 'Ciało modzelowate',
  spinal_cord: 'Rdzeń kręgowy',
  motor_pathway: 'Droga ruchowa (korowo-rdzeniowa)',
  synapse: 'Synapsa (schemat)',
  neurotransmitter: 'Cząsteczka neuroprzekaźnika',
};

export const BRAIN_SCHEMATIC: ReadonlySet<string> = new Set(['motor_pathway', 'synapse', 'neurotransmitter']);

const LOBES: readonly BrainPart[] = ['frontal_lobe', 'precentral_gyrus', 'parietal_lobe', 'postcentral_gyrus', 'temporal_lobe', 'occipital_lobe'];
const GROUPS: Record<string, readonly BrainPart[]> = {
  cerebrum: LOBES,
  hemispheres: LOBES,
  brainstem: ['midbrain', 'pons', 'medulla'],
  diencephalon: ['thalamus', 'hypothalamus'],
};

/** Klucz `part` faktu → część sceny albo grupa części (fakty o całości, np. pień mózgu). */
export function brainSceneKey(part: string): string | readonly string[] | null {
  if (GROUPS[part]) return GROUPS[part];
  return (BRAIN_PARTS as readonly string[]).includes(part) ? part : null;
}
