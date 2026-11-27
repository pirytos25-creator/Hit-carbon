import type { AtlasPlateLayout } from '../facts';

/**
 * Układ planszy „Układ nerwowy” (E1-K2): kotwice, widoki, kolejność, tier, nazwy struktur i strzałki.
 * Treść faktów (opisy ról, statusy, źródła, liczby, podsumowania, zdanie o „sprincie”) jest wyłącznie w
 * src/atlas/data/facts/nerwowy.json; planszę składa src/atlas/facts.ts (buildPlate). Walidator
 * scripts/atlas_check_data.mjs pilnuje, żeby w tym pliku nie było tekstów faktów.
 */
export const NERWOWY: AtlasPlateLayout = {
  id: "nerwowy",
  titlePl: "Układ nerwowy",
  subtitlePl: "Jak rozkaz z mózgu dociera do nóg i jak układ współczulny mobilizuje ciało",
  colorVar: "--sys-nerve",
  changeLinks: [
    { metric: "nerwowy.metric.noradrenalina_w_osoczu", anchors: ["sympathetic_trunk"] },
    { metric: "nerwowy.metric.adrenalina_w_osoczu", anchors: ["adrenal"] },
    { metric: "nerwowy.metric.czestotliwosc_wyladowan_motoneuronu", anchors: ["motor_units","sciatic","deep_fibular","common_fibular"] },
  ],
  heroMetricId: "nerwowy.metric.rekrutacja_jednostek_ruchowych",
  // M6, wyróżnik IMPULS (docs/atlas_rezyser/M6_SPECYFIKACJE_WYROZNIKOW.md W3, kontrakt KONTRAKT_WYROZNIKA.md §1).
  // Odstępstwo od specyfikacji po kontroli M6 Dyrygenta: częstotliwość wyładowań zmierzono w m. piszczelowym przednim,
  // więc salwa biegnie torami do tego mięśnia (n. kulszowy → n. strzałkowy wspólny → głęboki), a nie do łydki
  // (back_motor) ani do czworogłowego (front_femoral). Role nerwu udowego i splotu lędźwiowego nie są nośnikiem tej liczby.
  signature: {
    id: "IMPULS",
    namePl: "Impuls nerwowy",
    variable: {
      kind: "metric", // odstęp pakietów z częstotliwości (fakty .metric); kolejność etapów z ról (anatomia)
      factIds: [
        "nerwowy.metric.czestotliwosc_wyladowan_motoneuronu",
        "nerwowy.metric.czestotliwosc_wyladowan_motoneuronu.rest",
        "nerwowy.role.motor_cortex.sprint",
        "nerwowy.role.spinal_cord.sprint",
        "nerwowy.role.sciatic.sprint",
        "nerwowy.role.common_fibular.sprint",
        "nerwowy.role.deep_fibular.sprint",
      ],
      labelPl: "którędy biegnie rozkaz ruchu i jak często",
    },
    flows: ["back_fibular", "front_fibular"],
    anchors: ["motor_cortex", "spinal_cord", "sciatic", "common_fibular", "deep_fibular"],
    legend: [
      { symbol: "pulse", labelPl: "jasny punkt: rozkaz w drodze (kora, rdzeń, nerw, mięsień)" },
      { symbol: "counter", labelPl: "impulsy na sekundę w nerwie mięśnia piszczelowego przedniego" },
    ],
    chips: ["ruch poglądowy"], // prędkość pakietu nie koduje prędkości przewodzenia (brak faktu), więc bez „zwolnione ×N”
    acts: [2],
  },
  views: [
    "front",
    "back"
  ],
  viewTitlesPl: {
    front: "Widok z przodu",
    back: "Widok z tyłu"
  },
  labels: [
    {
      anchor: "intercostal",
      view: "front",
      namePl: "Nerwy międzyżebrowe",
      nameLat: "nn. intercostales",
      tier: "secondary"
    },
    {
      anchor: "sympathetic_trunk",
      view: "front",
      namePl: "Pień współczulny",
      nameLat: "truncus sympathicus",
      tier: "primary"
    },
    {
      anchor: "adrenal",
      view: "front",
      namePl: "Rdzeń nadnercza",
      nameLat: "medulla glandulae suprarenalis",
      tier: "primary"
    },
    {
      anchor: "lumbar_plexus",
      view: "front",
      namePl: "Splot lędźwiowy",
      nameLat: "plexus lumbalis",
      tier: "secondary"
    },
    {
      anchor: "femoral",
      view: "front",
      namePl: "Nerw udowy",
      nameLat: "n. femoralis",
      tier: "primary"
    },
    {
      anchor: "obturator",
      view: "front",
      namePl: "Nerw zasłonowy",
      nameLat: "n. obturatorius",
      tier: "secondary"
    },
    {
      anchor: "deep_fibular",
      view: "front",
      namePl: "Nerw strzałkowy głęboki",
      nameLat: "n. fibularis profundus",
      tier: "secondary"
    },
    {
      anchor: "motor_cortex",
      view: "back",
      namePl: "Kora ruchowa",
      nameLat: "gyrus precentralis",
      tier: "primary"
    },
    {
      anchor: "spinal_cord",
      view: "back",
      namePl: "Rdzeń kręgowy",
      nameLat: "medulla spinalis",
      tier: "primary"
    },
    {
      anchor: "cauda_equina",
      view: "back",
      namePl: "Ogon koński",
      nameLat: "cauda equina",
      tier: "secondary"
    },
    {
      anchor: "sciatic",
      view: "back",
      namePl: "Nerw kulszowy",
      nameLat: "n. ischiadicus",
      tier: "primary"
    },
    {
      anchor: "common_fibular",
      view: "back",
      namePl: "Nerw strzałkowy wspólny",
      nameLat: "n. fibularis communis",
      tier: "primary"
    },
    {
      anchor: "tibial",
      view: "back",
      namePl: "Nerw piszczelowy",
      nameLat: "n. tibialis",
      tier: "primary"
    },
    {
      anchor: "motor_units",
      view: "back",
      namePl: "Jednostki ruchowe nogi",
      nameLat: "unitates motoriae",
      tier: "primary"
    }
  ],
  creditsPl: "Modele: Z-Anatomy (CC BY-SA 4.0), na bazie BodyParts3D © DBCLS (CC BY-SA 2.1 JP); w Z-Anatomy użyto też modelu „Cranial Nerves and Foramina” (University of Dundee, CAHID, CC BY 4.0). Kora mózgu: Brain for Blender, A. M. Winkler, brainder.org, CC BY-SA 3.0; w utworze zależnym CC BY-SA 4.0. Sylwetka wyliczona z tych samych modeli. Render i opracowanie: BIOGENESIS, CC BY-SA 4.0."
};
