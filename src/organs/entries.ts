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

const BRAIN_RE = /gyr|sulc|lobule|pole|cuneus|insula|cingul|lat_fis|temporal plane|cerebell|vermis|culmen|declive|folium|tuber of|pyramis|uvula|nodule|lingula|tonsil|flocculus|^za:pons|medulla oblongata|midbrain|base of peduncle|colliculus|thalamus|mamillary|corpus callosum|olive|pyramid of medulla/i;

export const ORGAN_ENTRIES: readonly OrganEntry[] = [
  { organ: 'serce', labelPl: 'serce', systems: ['krwionosny'], meshMatch: (id) => id.startsWith('hra:VH_M_Heart.glb/') },
  // nerka: obie nerki HuBMAP w widoku moczowym otwierają gablotę (model gabloty: nerka lewa, ten sam plik HuBMAP)
  { organ: 'nerka', labelPl: 'nerka', systems: ['wydalniczy'], meshMatch: (id) => /^hra:VH_M_Kidney_[LR]\.glb\//.test(id) },
  // wątroba: wątroba i pęcherzyk żółciowy HuBMAP w widoku pokarmowym (ten sam plik HuBMAP co w gablocie)
  { organ: 'watroba', labelPl: 'wątroba', systems: ['pokarmowy'], meshMatch: (id) => /^hra:VH_M_(Liver|Gallbladder)\.glb\//.test(id) },
  {
    organ: 'mozg_gablota', labelPl: 'mózg', systems: ['mozg', 'nerwowy'], diveAz: 90, diveDist: 0.95,
    // mózgowie Z-Anatomy (kora Brainder, móżdżek, pień, międzymózgowie); nerwy i rdzeń kręgowy nie otwierają gabloty
    meshMatch: (id) => id.startsWith('za:') && BRAIN_RE.test(id),
  },
];

export const entriesFor = (system: string) => ORGAN_ENTRIES.filter((e) => e.systems.includes(system));
