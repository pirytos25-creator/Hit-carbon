/**
 * Wejścia diegetyczne do gablot z widoku 3D atlasu (lekki rejestr, bez kodu scen): z których układów wchodzi się do
 * narządu i które struktury widoku 3D są tym narządem (meshId z bindings.json). Dopisuje go autor gabloty
 * (KONTRAKT_GABLOTY.md §2). Kod gabloty ładuje się dopiero po wejściu (src/organs/config/<narzad>.ts).
 */
export interface OrganEntry {
  organ: string;
  /** dopełniacz/biernik do przycisku „Gablota: serce ›” */
  labelPl: string;
  systems: readonly string[];
  /** czy struktura widoku 3D (meshId, np. 'hra:VH_M_Heart.glb/VH_M_left_ventricle') należy do narządu */
  meshMatch(meshId: string): boolean;
  /** ujęcie końca wjazdu (stopnie, metry); domyślnie z przodu, 0,62 m */
  diveAz?: number;
  diveDist?: number;
}

export const ORGAN_ENTRIES: readonly OrganEntry[] = [
  { organ: 'serce', labelPl: 'serce', systems: ['krwionosny'], meshMatch: (id) => id.startsWith('hra:VH_M_Heart.glb/') },
];

export const entriesFor = (system: string) => ORGAN_ENTRIES.filter((e) => e.systems.includes(system));
