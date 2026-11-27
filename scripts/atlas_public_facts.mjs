/**
 * ML2: publiczna wersja faktów atlasu (to, co trafia do bundla). Wtyczka Vite (vite.config.ts) przepuszcza przez
 * publicFactsFile() każdy import src/atlas/data/facts/*.json i src/atlas/data/organs/*.json, więc pliki źródłowe
 * zostają pełne (dla zespołu faktów i walidatorów), a aplikacja dostaje wersję bez:
 *  - quote: dosłowne cytaty z publikacji (decyzja (l)); WYJĄTEK: curriculum_ref – brzmienie podstawy programowej
 *    (rozporządzenie MEN, akt normatywny: art. 4 pkt 2 ustawy o prawie autorskim, nie jest utworem);
 *  - quoteNote, quoteSource: wskazania cytatu dowodowego w notatkach zespołu;
 *  - checkedBy, auto: metadane kontroli (nazwy raportów, wiersze, pola uzupełnione automatycznie).
 * scripts/check_licencje.mjs sprawdza gotowy dist/, że tych treści tam nie ma.
 */
export const STRIPPED_KEYS = ['quote', 'quoteNote', 'quoteSource', 'checkedBy', 'auto'];

/** Czy pole `quote` tego faktu zostaje w wersji publicznej. */
export const keepsQuote = (f) => f.kind === 'curriculum_ref';

export function publicFact(f) {
  const out = {};
  for (const [k, v] of Object.entries(f)) {
    if (k === 'quote' && keepsQuote(f)) out[k] = v;
    else if (!STRIPPED_KEYS.includes(k)) out[k] = v;
  }
  return out;
}

/** M5: teksty lekcji gablot (pole lesson) bez metadanych kontroli (checkedBy, auto). */
const publicLessonItem = (x) => {
  const { checkedBy: _c, auto: _a, ...rest } = x;
  return rest;
};

export function publicFactsFile(data) {
  if (!data || !Array.isArray(data.facts)) return data;
  const out = { ...data, facts: data.facts.map(publicFact) };
  if (data.lesson) {
    const l = data.lesson;
    out.lesson = {
      ...l,
      ...(l.goal ? { goal: publicLessonItem(l.goal) } : {}),
      ...(l.steps ? { steps: l.steps.map(publicLessonItem) } : {}),
      ...(l.quiz ? { quiz: l.quiz.map(publicLessonItem) } : {}),
    };
  }
  return out;
}

/** Ścieżka pliku faktów (id modułu Vite, ukośniki dowolne, bez zapytania ?import). */
export const isFactsModule = (id) => /[\\/]src[\\/]atlas[\\/]data[\\/](facts|organs)[\\/][^\\/?]+\.json(\?.*)?$/.test(id);
