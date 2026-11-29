/**
 * Teksty lekcji gabloty (M5, uwaga Dyrygenta): cel lekcji, tytuły kroków „Jak to działa” i pytania „Sprawdź się”
 * są DANYMI w src/atlas/data/organs/<narzad>.json, pole `lesson` (wpisuje integrator, status jak w faktach).
 * Na ekran trafiają tylko wpisy sprawdzone (isShown); brak wpisu = puste pole, bez zastępczego tekstu w kodzie.
 * Kod gabloty zna tylko mechanikę: ID kroku (ujęcie, ruchy, fakty) i rodzaj pytania.
 */
import { isShown } from '../atlas/palette';
import type { AtlasFactStatus } from '../atlas/types';

interface LessonText { id: string; status?: AtlasFactStatus }
export interface LessonStep extends LessonText { titlePl: string }
export type LessonQuiz =
  /** wskaż część na modelu; po odpowiedzi tekst faktu factId (rola części) */
  | (LessonText & { kind: 'pick_part'; questionPl: string; answerPart: string; /** inne poprawne części (np. zakręt przedśrodkowy należy do płata czołowego) */ answerPartsAlso?: string[]; factId?: string })
  /** kierunek zmiany metryki planszy (↑/↓) przy przejściu spoczynek → moment; odpowiedź z danych metryki */
  | (LessonText & { kind: 'metric_direction'; questionPl: string; metricId: string });

interface LessonFile {
  organ: string;
  lesson?: { goal?: LessonText & { textPl: string }; steps?: LessonStep[]; quiz?: LessonQuiz[] };
}

const FILES = import.meta.glob<LessonFile>('../atlas/data/organs/*.json', { eager: true, import: 'default' });
const BY_ORGAN: Record<string, LessonFile> = Object.fromEntries(Object.values(FILES).map((f) => [f.organ, f]));

export interface OrganLesson {
  goal: string | null;
  /** tytuł kroku po ID kroku (tylko sprawdzone) */
  stepTitle: (stepId: string) => string | null;
  quiz: LessonQuiz[];
}

export function organLesson(organ: string): OrganLesson {
  const l = BY_ORGAN[organ]?.lesson;
  const titles = new Map((l?.steps ?? []).filter((s) => isShown(s.status) && s.titlePl).map((s) => [s.id, s.titlePl]));
  return {
    goal: l?.goal && isShown(l.goal.status) ? l.goal.textPl : null,
    stepTitle: (id) => titles.get(id) ?? null,
    quiz: (l?.quiz ?? []).filter((q) => isShown(q.status) && q.questionPl),
  };
}
