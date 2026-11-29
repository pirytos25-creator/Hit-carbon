/**
 * ML2: check:licencje – sprawdza gotowy build (dist/) pod kątem licencji i prywatności (audyt komercyjny, decyzja (l)).
 * Błąd, gdy w dist/:
 *  1. jest dosłowny cytat z publikacji (pole quote faktu; wyjątek: brzmienie podstawy programowej) albo treść metadanych
 *     kontroli (checkedBy, auto, quoteNote: nazwy raportów, „side-session-notes”);
 *  2. są klucze checkedBy / auto / quoteNote / quoteSource w kodzie aplikacji (poza bibliotekami);
 *  3. strona ładuje coś z zewnętrznego serwera (CDN czcionek, skryptów, dekoderów): adres IP ucznia nie może trafiać
 *     do firm trzecich bez umowy (RODO). Odnośniki <a href> do źródeł są dozwolone – to nie są wczytania.
 *  4. plik public/** albo zasób dist/ spoza kodu nie ma wpisu w docs/ASSET_REGISTRY.json albo ma licencję spoza białej listy
 *     (status „do_wymiany” = ostrzeżenie z numerem decyzji użytkownika);
 * Uruchomienie: npm run build && npm run check:licencje   (dist/ musi być świeży)
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { STRIPPED_KEYS, keepsQuote } from './atlas_public_facts.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, process.env.DIST_DIR || 'dist');
let errors = 0;
const err = (m) => {
  errors++;
  console.log('BŁĄD  ' + m);
};
if (!existsSync(join(dist, 'index.html'))) {
  console.log(`BŁĄD  brak ${relative(root, dist)}/index.html – najpierw npm run build`);
  process.exit(1);
}

const TEXT = new Set(['.js', '.mjs', '.css', '.html', '.json', '.txt', '.svg', '.webmanifest']);
const files = [];
const walk = (d) => {
  for (const e of readdirSync(d)) {
    const p = join(d, e);
    if (statSync(p).isDirectory()) walk(p);
    else if (TEXT.has(extname(e).toLowerCase())) files.push(p);
  }
};
walk(dist);
const text = new Map(files.map((p) => [p, readFileSync(p, 'utf-8')]));
// Biblioteki (three, r3f, react…) mają własne nazwy pól; klucze sprawdzamy tylko w kodzie aplikacji.
const vendor = (p) => /[\\/]assets[\\/](three|r3f|ui)-[\w-]+\.js$/.test(p);
const rel = (p) => relative(root, p).replace(/\\/g, '/');

// ---------------------------------------------------------------- 1. treści usuniętych pól
const readJson = (p) => JSON.parse(readFileSync(p, 'utf-8'));
const dataFiles = ['facts', 'organs'].flatMap((d) => {
  const dir = join(root, 'src/atlas/data', d);
  return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => join(dir, f)) : [];
});
// Najdłuższy fragment cytatu bez znaków, które minifikacja mogłaby zapisać inaczej (cudzysłowy, ukośniki, nowe linie).
const probe = (s) => (String(s).match(/[^"'\\\n\r`]{24,}/g) ?? []).sort((a, b) => b.length - a.length)[0]?.slice(0, 60) ?? null;
const probes = [];
for (const p of dataFiles) {
  for (const f of readJson(p).facts ?? []) {
    if (f.quote && !keepsQuote(f)) {
      for (const part of String(f.quote).split(' + ')) {
        const s = probe(part);
        if (s) probes.push({ what: `cytat faktu ${f.id}`, s });
      }
    }
    for (const k of ['quoteNote']) if (f[k]) probes.push({ what: `${k} faktu ${f.id}`, s: probe(f[k]) });
    const cb = f.checkedBy;
    if (cb?.report && /\.md$/.test(cb.report)) probes.push({ what: `checkedBy.report faktu ${f.id}`, s: cb.report.split('/').pop() });
  }
  // M5: teksty lekcji gablot (pole lesson) też nie niosą do bundla nazw raportów kontroli
  const l = readJson(p).lesson;
  for (const it of l ? [l.goal, ...(l.steps ?? []), ...(l.quiz ?? [])].filter(Boolean) : [])
    if (it.checkedBy?.report) probes.push({ what: `checkedBy.report lekcji ${it.id}`, s: it.checkedBy.report.split('/').pop() });
}
const seen = new Set();
for (const { what, s } of probes) {
  if (!s || seen.has(s)) continue;
  seen.add(s);
  for (const [p, t] of text) if (t.includes(s)) err(`${rel(p)}: ${what} w buildzie („${s.slice(0, 40)}…”)`);
}
for (const [p, t] of text) if (t.includes('side-session-notes')) err(`${rel(p)}: ścieżka notatek zespołu („side-session-notes”) w buildzie`);

// ---------------------------------------------------------------- 2. klucze metadanych w kodzie aplikacji
const KEY = new RegExp(`(?:^|[{,\\s])["']?(${STRIPPED_KEYS.filter((k) => k !== 'quote').join('|')})["']?\\s*:`, 'g');
for (const [p, t] of text) {
  if (vendor(p) || extname(p) !== '.js') continue;
  const hits = [...new Set([...t.matchAll(KEY)].map((m) => m[1]))];
  // `auto:` bywa zwykłą wartością stylu (overflow:auto) – liczymy tylko klucz przed tablicą (pole faktu: "auto":[...])
  const real = hits.filter((k) => k !== 'auto' || /["']?auto["']?\s*:\s*\[/.test(t));
  if (real.length) err(`${rel(p)}: klucze metadanych kontroli w kodzie aplikacji: ${real.join(', ')}`);
}

// ---------------------------------------------------------------- 3. wczytania z zewnętrznych serwerów
const CDN = /https?:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|www\.gstatic\.com|cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com|raw\.githubusercontent\.com|ajax\.googleapis\.com|use\.typekit\.net|kit\.fontawesome\.com)[^\s"'`)]*/g;
for (const [p, t] of text) {
  for (const m of new Set([...t.matchAll(CDN)].map((x) => x[0]))) err(`${rel(p)}: wczytanie z zewnętrznego serwera ${m}`);
  if (extname(p) === '.html') {
    for (const m of t.matchAll(/<(link|script|img|iframe)\b[^>]*\b(?:href|src)=["'](https?:)?\/\/[^"']+["']/gi)) err(`${rel(p)}: zewnętrzny zasób w <${m[1]}>: ${m[0].slice(0, 120)}`);
  }
  if (extname(p) === '.css') {
    for (const m of t.matchAll(/(@import\s+url\(|url\()\s*["']?(https?:)?\/\/[^)"']+/gi)) err(`${rel(p)}: zewnętrzny zasób w CSS: ${m[0].slice(0, 120)}`);
  }
}

// ---------------------------------------------------------------- 4. rejestr zasobów (ML6, docs/ASSET_REGISTRY.json)
// Każdy plik public/** (także budowane modele 3D poza Gitem) i każdy zasób dist/ spoza kodu (czcionki, dekoder Draco,
// obrazy dołączone przez Vite) ma wpis; licencja wyniku z białej listy, a status 'do_wymiany' to ostrzeżenie z decyzją.
const registry = readJson(join(root, 'docs/ASSET_REGISTRY.json'));
const globRe = (g) => new RegExp('^' + g.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*/g, '\u0000').replace(/\*/g, '[^/]*').replace(/\u0000/g, '.*') + '$');
const entries = registry.entries.map((e) => ({ ...e, re: e.paths.map(globRe) }));
const entryOf = (p) => entries.find((e) => e.re.some((r) => r.test(p)));
const allFiles = (d, out = []) => {
  if (!existsSync(d)) return out;
  for (const e of readdirSync(d)) {
    const p = join(d, e);
    if (statSync(p).isDirectory()) allFiles(p, out);
    else out.push(p);
  }
  return out;
};
const CODE = /^dist\/(index\.html|assets\/[^/]+\.(js|css|map))$/;
const publicCopies = new Set(allFiles(join(root, 'public')).map((p) => rel(p).replace(/^public\//, 'dist/')));
const regFiles = [
  ...allFiles(join(root, 'public')).map(rel),
  ...allFiles(dist).map(rel).filter((p) => !CODE.test(p) && !publicCopies.has(p)),
];
const warned = new Set();
let regOk = 0;
for (const p of regFiles) {
  const e = entryOf(p);
  if (!e) {
    err(`${p}: brak wpisu w docs/ASSET_REGISTRY.json`);
    continue;
  }
  if (e.status === 'do_wymiany') {
    if (!warned.has(e)) console.log(`UWAGA ${e.paths.join(', ')}: ${e.what} – licencja „${e.license}”, do wymiany: decyzja ${e.decision ?? '(brak)'}`);
    warned.add(e);
    continue;
  }
  if (!registry.whitelist.includes(e.license)) err(`${p}: licencja „${e.license}” spoza białej listy (wpis: ${e.what})`);
  else regOk++;
}
for (const e of entries) for (const id of e.sources ?? []) if (!registry.sources[id]) err(`ASSET_REGISTRY: wpis „${e.what}” wskazuje nieznane źródło ${id}`);
console.log(`Rejestr zasobów: ${regFiles.length} plików, ${regOk} z licencją z białej listy, ${warned.size} grup do wymiany`);

console.log(`Sprawdzone pliki dist: ${files.length}; próbki usuniętych treści: ${seen.size}`);
console.log(errors ? `WYNIK: check:licencje ${errors} błędów` : 'WYNIK: check:licencje OK');
process.exit(errors ? 1 : 0);
