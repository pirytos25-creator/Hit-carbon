/**
 * ML1: lista bibliotek dla ekranu „Źródła i licencje” (#zrodla).
 * Czyta zależności produkcyjne z package.json i licencję każdej z node_modules/<pakiet>/package.json,
 * zapisuje src/credits/libraries.generated.json (posortowane, stabilne, bez dat – commit tylko przy zmianie).
 * Uruchomienie: node scripts/gen_credits.mjs           (zapis)
 *               node scripts/gen_credits.mjs --check   (błąd, gdy plik jest nieaktualny)
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf-8'));
const out = join(root, 'src/credits/libraries.generated.json');

const libs = Object.keys(pkg.dependencies ?? {})
  .sort()
  .map((name) => {
    const p = join(root, 'node_modules', name, 'package.json');
    const m = existsSync(p) ? JSON.parse(readFileSync(p, 'utf-8')) : {};
    const license = typeof m.license === 'string' ? m.license : (m.license?.type ?? null);
    const repo = typeof m.repository === 'string' ? m.repository : (m.repository?.url ?? null);
    const url = m.homepage ?? (repo ? repo.replace(/^git\+/, '').replace(/\.git$/, '').replace(/^git:\/\//, 'https://') : null);
    return { name, version: m.version ?? pkg.dependencies[name], license, url };
  });

const missing = libs.filter((l) => !l.license).map((l) => l.name);
if (missing.length) {
  console.log(`BŁĄD  brak licencji w node_modules dla: ${missing.join(', ')} (uruchom npm install)`);
  process.exit(1);
}
const text = JSON.stringify({ generatedBy: 'scripts/gen_credits.mjs', libraries: libs }, null, 1) + '\n';
const current = existsSync(out) ? readFileSync(out, 'utf-8').replace(/\r\n/g, '\n') : '';
if (process.argv.includes('--check')) {
  if (current !== text) {
    console.log('BŁĄD  src/credits/libraries.generated.json nieaktualny (uruchom node scripts/gen_credits.mjs)');
    process.exit(1);
  }
  console.log(`OK  lista bibliotek aktualna (${libs.length})`);
} else {
  if (current !== text) writeFileSync(out, text);
  console.log(`lista bibliotek: ${libs.length} (${current === text ? 'bez zmian' : 'zapisano'})`);
}
