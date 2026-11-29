/**
 * M9 S12: wczytywanie bez pustego ekranu. Zanim AtlasApp zamontuje widok 3D, pobiera pliki z manifestu
 * (public/atlas3d/<plansza>/manifest.json) z paskiem postępu „x / y MB”; Atlas3DView bierze je potem z pamięci
 * podręcznej przeglądarki. warmAll() to „rozgrzewka” przed pokazem (S7 #pokaz): ten sam przebieg dla wielu plansz.
 */
interface ManifestLite {
  files: { path: string; bytes: number; shared?: boolean }[];
}

export interface Preload3DProgress {
  loaded: number;
  total: number;
}

const warmed = new Set<string>();
export const isWarm3d = (plate: string): boolean => warmed.has(plate);

async function readAll(url: string, onChunk: (n: number) => void): Promise<boolean> {
  const r = await fetch(url);
  if (!r.ok) return false;
  if (!r.body) {
    onChunk((await r.arrayBuffer()).byteLength);
    return true;
  }
  const reader = r.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    onChunk(value.byteLength);
  }
  return true;
}

/** Pobiera pliki widoku 3D planszy. false = brak modeli (manifest 404) albo błąd pobierania. */
export async function preload3d(base: string, plate: string, onProgress?: (p: Preload3DProgress) => void): Promise<boolean> {
  if (warmed.has(plate)) return true;
  try {
    const mr = await fetch(`${base}atlas3d/${plate}/manifest.json`);
    if (!mr.ok || !(mr.headers.get('content-type') ?? '').includes('json')) return false;
    const m = (await mr.json()) as ManifestLite;
    const d = `${base}atlas3d/${plate}/`;
    const small = ['bindings.json', 'anchors3d.json', 'flows3d.json'].map((f) => d + f).concat(`${base}atlas3d/_shared/ids.json`);
    const files = m.files.map((f) => ({ url: f.shared ? `${base}atlas3d/${f.path}` : d + f.path, bytes: f.bytes }));
    const total = files.reduce((a, f) => a + (f.bytes || 0), 0);
    let loaded = 0;
    onProgress?.({ loaded, total });
    const results = await Promise.all([
      ...small.map((u) => fetch(u).then((r) => r.ok)),
      ...files.map((f) =>
        readAll(f.url, (n) => {
          loaded += n;
          onProgress?.({ loaded: Math.min(loaded, total), total });
        }),
      ),
    ]);
    if (results.some((ok) => !ok)) return false;
    warmed.add(plate);
    return true;
  } catch {
    return false;
  }
}

/** Rozgrzewka przed pokazem: plansze po kolei (nie obciąża łącza naraz). */
export async function warmAll(base: string, plates: string[], onPlate?: (plate: string, i: number, ok: boolean) => void): Promise<void> {
  for (let i = 0; i < plates.length; i++) onPlate?.(plates[i], i, await preload3d(base, plates[i]));
}
