import type { AtlasPlateLayout } from '../facts';

/**
 * Układ planszy „Układ moczowy (wydalniczy)” (E1-K2): kotwice, widoki, kolejność, tier, nazwy struktur i strzałki.
 * Treść faktów (opisy ról, statusy, źródła, liczby, podsumowania, zdanie o „sprincie”) jest wyłącznie w
 * src/atlas/data/facts/wydalniczy.json; planszę składa src/atlas/facts.ts (buildPlate). Walidator
 * scripts/atlas_check_data.mjs pilnuje, żeby w tym pliku nie było tekstów faktów.
 */
export const WYDALNICZY: AtlasPlateLayout = {
  id: "wydalniczy",
  titlePl: "Układ moczowy",
  subtitlePl: "Dlaczego w sprincie nerki pracują ciszej i oszczędzają wodę",
  colorVar: "--sys-urinary",
  changeLinks: [
    { metric: "wydalniczy.metric.frakcja_filtracyjna_czesc_osocza_przesaczona_w_klebuszku", anchors: ["glomerulus","afferent"] },
    { metric: "wydalniczy.metric.przeplyw_krwi_przez_nerki", anchors: ["kidney","renal_artery"] },
  ],
  heroMetricId: "wydalniczy.metric.przeplyw_krwi_przez_nerki",
  // M7, wyróżnik FILTR (docs/atlas_rezyser/M7_SPECYFIKACJE_WYROZNIKOW.md W7 i §13). Gęstość krwinek z faktu przepływu
  // (−30%), proporcja powrotu przesączu z opisu roli kanalika (prawie cała woda wraca); reguła wspólna 2D/3D:
  // src/biomotion/signatures/wydalniczy_rules.ts; 2D: src/atlas/signatures/wydalniczy.tsx; 3D: src/biomotion/signatures/wydalniczy.ts.
  signature: {
    id: "FILTR",
    namePl: "Filtr krwi",
    variable: {
      kind: "metric",
      factIds: [
        "wydalniczy.metric.przeplyw_krwi_przez_nerki",
        "wydalniczy.metric.przeplyw_krwi_przez_nerki.rest",
        "wydalniczy.role.tubule.rest",
      ],
      labelPl: "ile krwi wpływa do nerek",
    },
    flows: ["artery_kidney_R", "artery_kidney_L", "d_blood_in", "d_filtrate", "d_water_back", "d_urine_down"],
    anchors: ["renal_artery", "kidney", "ureter", "glomerulus", "bowman", "tubule"],
    legend: [
      { symbol: "particle", labelPl: "krwinka: krew płynąca do nerki (powiększona)" },
      { symbol: "particle", labelPl: "drobna cząstka: przesącz wracający do krwi" },
      { symbol: "flow", labelPl: "kierunek przepływu" },
    ],
    // prędkość cząstek nie ma faktu (stała, poglądowa): chip „ruch poglądowy”; nefron to schemat
    chips: ["powiększone", "schemat · bez skali", "ruch poglądowy"],
    acts: [6, 11],
  },
  scaleFreeViews: ["detail"],
  views: [
    "front",
    "detail"
  ],
  viewTitlesPl: {
    front: "Jama brzuszna i miednica z przodu",
    detail: "Nefron (schemat)"
  },
  labels: [
    {
      anchor: "kidney",
      view: "front",
      side: "left",
      namePl: "Nerka",
      nameLat: "ren",
      tier: "primary"
    },
    {
      anchor: "renal_pelvis",
      view: "front",
      side: "left",
      namePl: "Miedniczka nerkowa",
      nameLat: "pelvis renalis",
      tier: "primary"
    },
    {
      anchor: "renal_artery",
      view: "front",
      side: "left",
      namePl: "Tętnica nerkowa",
      nameLat: "arteria renalis",
      tier: "primary"
    },
    {
      anchor: "renal_vein",
      view: "front",
      side: "left",
      namePl: "Żyła nerkowa",
      nameLat: "vena renalis",
      tier: "secondary"
    },
    {
      anchor: "ureter",
      view: "front",
      side: "left",
      namePl: "Moczowód",
      nameLat: "ureter",
      tier: "primary"
    },
    {
      anchor: "bladder",
      view: "front",
      side: "left",
      namePl: "Pęcherz moczowy",
      nameLat: "vesica urinaria",
      tier: "primary"
    },
    {
      anchor: "urethra",
      view: "front",
      side: "left",
      namePl: "Cewka moczowa",
      nameLat: "urethra",
      tier: "primary"
    },
    {
      anchor: "adrenal",
      view: "front",
      side: "left",
      namePl: "Nadnercze",
      nameLat: "glandula suprarenalis",
      tier: "primary"
    },
    {
      anchor: "aorta",
      view: "front",
      side: "left",
      namePl: "Aorta brzuszna",
      nameLat: "pars abdominalis aortae",
      tier: "secondary"
    },
    {
      anchor: "ivc",
      view: "front",
      side: "left",
      namePl: "Żyła główna dolna",
      nameLat: "vena cava inferior",
      tier: "secondary"
    },
    {
      anchor: "glomerulus",
      view: "detail",
      side: "left",
      namePl: "Kłębuszek nerkowy",
      nameLat: "glomerulus renalis",
      tier: "primary"
    },
    {
      anchor: "bowman",
      view: "detail",
      side: "left",
      namePl: "Torebka kłębuszka",
      nameLat: "capsula glomeruli",
      tier: "secondary"
    },
    {
      anchor: "afferent",
      view: "detail",
      side: "left",
      namePl: "Tętniczka doprowadzająca",
      nameLat: "arteriola glomerularis afferens",
      tier: "secondary"
    },
    {
      anchor: "tubule",
      view: "detail",
      side: "left",
      namePl: "Kanalik nerkowy",
      nameLat: "tubulus renalis",
      tier: "primary"
    },
    {
      anchor: "loop",
      view: "detail",
      side: "left",
      namePl: "Pętla nefronu (Henlego)",
      nameLat: "ansa nephroni",
      tier: "secondary"
    },
    {
      anchor: "collecting_duct",
      view: "detail",
      side: "left",
      namePl: "Kanalik zbiorczy (cewka zbiorcza)",
      nameLat: "tubulus renalis colligens",
      tier: "primary"
    }
  ],
  creditsPl: "Modele: HuBMAP Human Reference Atlas, VH Male (nerki, miedniczki, kielichy, moczowody, naczynia nerkowe; CC BY 4.0) oraz Z-Anatomy (pęcherz, cewka moczowa, nadnercza, aorta, żyła główna dolna, szkielet, mięśnie; CC BY-SA 4.0), na bazie BodyParts3D © DBCLS (CC BY-SA 2.1 JP). Schemat nefronu: BIOGENESIS. Render i opracowanie: BIOGENESIS, CC BY-SA 4.0."
};
