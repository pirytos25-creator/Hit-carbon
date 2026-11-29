/**
 * Gablota narządu (M5 → M8a: wspólna dla wszystkich narządów). Montaż w AtlasApp (integrator): OrganViewProps.
 * Rama wg karty Reżysera i decyzji Dyrygenta: pasek „Atlas › układ › narząd” + cel lekcji, przełącznik momentu pod sceną
 * (rama AtlasApp), „Jak czytać” w lewym dolnym rogu, zakładki panelu Zwiedzaj · Jak to działa · Sprawdź się.
 * Treść WYŁĄCZNIE z danych: organPanel(organ, level) (fakty sprawdzone, „Wiedza podręcznikowa”), metryki plansz z bramką
 * isShown oraz organLesson (cel, tytuły kroków, pytania; pole `lesson` w danych narządu). Brak sprawdzonego wpisu = puste
 * pole, bez zdań roboczych. Wszystko, co narządowe (model, części, kroki, ujęcia, legenda), jest w src/organs/config/<narzad>.ts
 * (KONTRAKT_GABLOTY.md); ten plik nie zna konkretnego narządu.
 */
import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import type { OrganViewProps } from '../atlas/AtlasApp';
import { organPanel, type OrganPanelItem } from '../atlas/organs';
import { ATLAS_SYSTEMS } from '../atlas/plates';
import { isShown, systemOfPlate } from '../atlas/palette';
import type { AtlasMetric, AtlasState, AtlasSystemId } from '../atlas/types';
import { usePrefersReducedMotion } from '../atlas/AtlasPlate';
import { stepDurationSec } from '../biomotion';
import { OrganStage } from './core/OrganStage';
import type { OrganConfig } from './core/types';
import { loadOrganConfig } from './config';
import { filmLinkHref } from '../core/filmLink';
import { organLesson, type LessonQuiz } from './lesson';
import './organs.css';

/** Metryka planszy (ID 'uklad.metric.nazwa'), tylko gdy sprawdzona (bramka jak na planszy). */
function metric(id: string): AtlasMetric | null {
  for (const s of ATLAS_SYSTEMS) {
    const m = s.content?.metrics.find((x) => x.id === id);
    if (m) return isShown(m.status) ? m : null;
  }
  return null;
}
const firstNumber = (s: string | undefined) => { const m = s?.replace(',', '.').match(/(\d+(\.\d+)?)/); return m ? parseFloat(m[1]) : null; };

type Tab = 'zwiedzaj' | 'film' | 'quiz';

export default function OrganView(props: OrganViewProps) {
  const [cfg, setCfg] = useState<OrganConfig | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    setCfg(undefined);
    loadOrganConfig(props.organ).then((c) => { if (alive) setCfg(c); }, () => { if (alive) setCfg(null); });
    return () => { alive = false; };
  }, [props.organ]);
  useEffect(() => { if (cfg === null) props.onReady?.(); }, [cfg]); // eslint-disable-line react-hooks/exhaustive-deps
  if (cfg === undefined) return <div className="organ-root organ-center" role="status">Wczytywanie gabloty…</div>;
  if (cfg === null) {
    return (
      <div className="organ-root organ-center">
        <p>Gablota tego narządu nie jest jeszcze gotowa.</p>
        <button type="button" className="organ-btn" onClick={props.onClose}>Wróć do widoku 3D</button>
      </div>
    );
  }
  return <Cabinet key={cfg.id} cfg={cfg} {...props} />;
}

function Cabinet(props: OrganViewProps & { cfg: OrganConfig }) {
  const { cfg, organ, state, level, onClose, onReady } = props;
  // wyjście ostatniego kroku: rama może przełączyć układ (np. gablota mózgu → widok nerwowy, ORGAN_EXIT_SYSTEM w AtlasApp)
  const onExit = (props as { onExit?: () => void }).onExit ?? onClose;
  // S4: napis kroku w belce ramy pod sceną (AtlasApp); bez tej funkcji napis zostaje w kolumnie panelu
  const onStepCaption = (props as { onStepCaption?: (c: { title?: string; text: string; badge?: string } | null) => void }).onStepCaption;
  const hostRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<OrganStage | null>(null);
  const reduced = usePrefersReducedMotion();
  const STEPS = cfg.steps;
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>('zwiedzaj');
  const [selected, setSelected] = useState<string | null>(null);
  const [hover, setHover] = useState<{ part: string; x: number; y: number } | null>(null);
  const [toggles, setToggles] = useState<Record<string, boolean>>(() => Object.fromEntries(cfg.toggles.map((t) => [t.id, t.initial])));
  const [paused, setPaused] = useState(false);
  const [step, setStep] = useState(0);
  const [stepPlaying, setStepPlaying] = useState(!reduced);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizResult, setQuizResult] = useState<{ ok: boolean; picked: string } | null>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  const panel = useMemo(() => organPanel(organ, level), [organ, level]);
  const lesson = useMemo(() => organLesson(organ), [organ]);
  // pytania: tylko sprawdzone i takie, które da się zadać (część jest w scenie, metryka jest pokazywana)
  const QUIZ = useMemo(() => lesson.quiz.filter((q) => (q.kind === 'pick_part' ? cfg.parts.includes(q.answerPart) : !!metric(q.metricId))), [lesson, cfg]);
  const factById = useMemo(() => new Map<string, OrganPanelItem>([...panel.parts, ...panel.functions].map((f) => [f.id, f])), [panel]);
  const partsByKey = useMemo(() => {
    const m = new Map<string, OrganPanelItem[]>();
    for (const f of panel.parts) {
      const k = f.part ? cfg.sceneKeyOfPanelPart(f.part) : null;
      for (const key of k === null ? [] : typeof k === 'string' ? [k] : k) m.set(key, [...(m.get(key) ?? []), f]);
    }
    return m;
  }, [panel, cfg]);

  // ------------------------------------------------------------------ scena
  useEffect(() => {
    if (!hostRef.current) return;
    const sc = new OrganStage(hostRef.current, cfg, systemOfPlate(cfg.system as AtlasSystemId)?.light ?? '#ffffff');
    sceneRef.current = sc;
    let alive = true;
    sc.load(`${import.meta.env.BASE_URL}atlas3d/_organs/${cfg.id}/`).then(() => {
      if (!alive) return;
      sc.start();
      setStatus('ready');
      // gotowość dla ramy: po narysowaniu pierwszych klatek (AtlasApp odsłania gablotę dopiero wtedy)
      requestAnimationFrame(() => requestAnimationFrame(() => { if (alive) onReady?.(); }));
      (window as unknown as { __organBench?: (n?: number) => unknown }).__organBench = (n = 240) => sc.bench(n);
      (window as unknown as { __organ?: OrganStage }).__organ = sc;
    }).catch((e: unknown) => { if (alive) { setStatus('error'); setError(e instanceof Error ? e.message : String(e)); onReady?.(); } });
    const ro = new ResizeObserver(() => sc.resize());
    ro.observe(hostRef.current);
    return () => { alive = false; ro.disconnect(); sc.dispose(); sceneRef.current = null; delete (window as unknown as { __organBench?: unknown }).__organBench; };
  }, [cfg]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { rootRef.current?.focus(); }, []);
  useEffect(() => { const sc = sceneRef.current; if (sc) sc.reducedMotion = reduced; }, [reduced, status]);
  useEffect(() => { const sc = sceneRef.current; if (sc) sc.paused = paused; }, [paused, status]);
  useEffect(() => { const sc = sceneRef.current; if (sc) sc.setSelected(selected); }, [selected, status]);
  useEffect(() => { const c = sceneRef.current?.content; if (c) for (const [id, on] of Object.entries(toggles)) c.setToggle(id, on); }, [toggles, status]);

  // moment z ramy (przełącznik AtlasApp pod sceną, jedno sterowanie jak S10); krok filmu może wymusić sprint
  const effMoment: AtlasState = tab === 'film' ? (STEPS[step]?.sprint ? 'sprint' : 'rest') : state;
  useEffect(() => { sceneRef.current?.content?.setMoment(effMoment, metric); }, [effMoment, status]);

  // flagi ruchu: zwiedzanie, krok filmu albo quiz (zatrzymany ruch, łatwiej wskazać)
  useEffect(() => {
    const sc = sceneRef.current;
    if (!sc?.content || status !== 'ready') return;
    if (tab === 'film' && STEPS[step]) { sc.content.applyFlags(STEPS[step].flags); sc.goShot(STEPS[step].shot); }
    else sc.content.applyFlags(tab === 'quiz' ? cfg.quizFlags : cfg.exploreFlags);
  }, [tab, step, status, cfg, STEPS]);

  // automatyczne kroki filmu (pauza ręczna; przy reduced-motion bez automatu)
  const captionFacts = useMemo(() => (STEPS[step]?.facts ?? []).map((id) => factById.get(id)).filter((f): f is OrganPanelItem => !!f), [step, factById, STEPS]);
  const caption = captionFacts.map((f) => f.text).join(' ');
  const captionBadge = captionFacts.find((f) => f.badge)?.badge ?? null;
  const stepTitleNow = tab === 'film' && STEPS[step] ? lesson.stepTitle(STEPS[step].id) : null;
  useEffect(() => {
    if (!onStepCaption) return;
    // odznaka pochodzenia jak w panelu; przy kilku faktach: odznaka, gdy ma ją którykolwiek (dziś jedyna to „Wiedza podręcznikowa”)
    onStepCaption(tab === 'film' && (stepTitleNow || caption) ? { title: stepTitleNow ?? undefined, text: caption, badge: captionBadge ?? undefined } : null);
  }, [tab, stepTitleNow, caption, captionBadge]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => onStepCaption?.(null), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (tab !== 'film' || !stepPlaying || reduced || paused || step >= STEPS.length - 1) return;
    const t = setTimeout(() => setStep((s) => Math.min(STEPS.length - 1, s + 1)), stepDurationSec(caption || lesson.stepTitle(STEPS[step].id) || '') * 1000);
    return () => clearTimeout(t);
  }, [tab, step, stepPlaying, reduced, paused, caption, lesson, STEPS]);

  // ------------------------------------------------------------------ wskaźnik
  const pickAt = (e: React.PointerEvent) => {
    const sc = sceneRef.current, host = hostRef.current;
    if (!sc?.content || !host) return null;
    const r = host.getBoundingClientRect();
    return { part: sc.pick(e.clientX - r.left, e.clientY - r.top), x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current, sc = sceneRef.current;
    if (d && sc) {
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (Math.abs(dx) + Math.abs(dy) > 2) d.moved = true;
      sc.orbit(-dx * 0.35, dy * 0.25);
      d.x = e.clientX; d.y = e.clientY;
      return;
    }
    const h = pickAt(e);
    setHover(h?.part ? { part: h.part, x: h.x, y: h.y } : null);
    sc?.setHovered(h?.part ?? null);
  };
  const onClickScene = (e: React.PointerEvent) => {
    const h = pickAt(e);
    if (!h?.part) return;
    const q = QUIZ[quizIdx];
    if (tab === 'quiz' && q?.kind === 'pick_part') {
      if (quizResult) return;
      setQuizResult({ ok: h.part === q.answerPart || !!q.answerPartsAlso?.includes(h.part), picked: h.part });
      setSelected(q.answerPart);
      return;
    }
    setSelected(h.part);
    if (tab !== 'zwiedzaj') setTab('zwiedzaj');
  };

  const onKey = (e: ReactKeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const sc = sceneRef.current;
    const handled = () => { e.preventDefault(); e.stopPropagation(); };
    if (e.key === 'Escape') { handled(); onClose(); return; }
    if (!sc) return;
    if ((e.key === 'Enter' || e.key === ' ') && (e.target as HTMLElement).closest('button')) return;
    const shot = /^[1-9]$/.test(e.key) ? cfg.shotButtons[+e.key - 1] : undefined;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { handled(); sc.orbit(e.key === 'ArrowLeft' ? 45 : -45, 0); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { handled(); sc.orbit(0, e.key === 'ArrowUp' ? 12 : -12); }
    else if (e.key === '+' || e.key === '=') { handled(); sc.zoom(0.85); }
    else if (e.key === '-') { handled(); sc.zoom(1.18); }
    else if (shot) { handled(); sc.goShot(shot.id); }
    else if (e.key === ' ') { handled(); setPaused((p) => !p); }
    else if (e.key === ',' && tab === 'film') { handled(); setStep((s) => Math.max(0, s - 1)); }
    else if (e.key === '.' && tab === 'film') { handled(); setStep((s) => Math.min(STEPS.length - 1, s + 1)); }
    else if (e.key === 'Tab' && tab === 'zwiedzaj' && (e.target as HTMLElement) === rootRef.current) {
      // Tab po częściach (zastępuje najechanie): podświetla i otwiera opis
      handled();
      const list = cfg.parts.filter((p) => partsByKey.has(p) || cfg.schematicParts.has(p));
      if (!list.length) return;
      const i = selected ? list.indexOf(selected) : -1;
      setSelected(list[(i + (e.shiftKey ? -1 : 1) + list.length) % list.length]);
    }
  };

  const st = STEPS[step];
  const shownMetrics = (tab === 'film' ? st?.metrics ?? [] : []).map((id) => metric(id)).filter((m): m is AtlasMetric => !!m);
  const chips = cfg.chips(tab === 'film' && st ? st.flags : null);
  const selTexts = selected ? partsByKey.get(selected) ?? [] : [];
  const quiz: LessonQuiz | undefined = QUIZ[quizIdx];
  // ujęcie pytania (np. kłębuszek → nefron, miedniczka → przekrój): kamera jedzie przy przejściu do pytania
  const quizShot = tab === 'quiz' && quiz ? cfg.quizShots?.[quiz.id] : undefined;
  useEffect(() => { if (quizShot && status === 'ready') sceneRef.current?.goShot(quizShot); }, [quizShot, quizIdx, status]);
  const nextQuiz = () => { setQuizResult(null); setSelected(null); setQuizIdx((i) => (i + 1 < QUIZ.length ? i + 1 : 0)); };
  const name = (p: string) => cfg.partNamePl[p] ?? p;

  return (
    <div ref={rootRef} className={`organ-root${tab === 'film' && onStepCaption ? ' organ-captioned' : ''}`} role="application" tabIndex={0} onKeyDown={onKey}
      aria-label={`Gablota: ${cfg.namePl.toLowerCase()}. Przeciągnij, aby obrócić; strzałki obracają, + i − przybliżają, 1–${cfg.shotButtons.length} ujęcia, Tab wybiera części, Esc wraca do widoku 3D.`}>
      <div className="organ-top">
        <span className="organ-crumb">Atlas › {cfg.systemNamePl} › <b>{cfg.namePl}</b></span>
        {lesson.goal && <span className="organ-goal">{lesson.goal}</span>}
        <span className="organ-chip">{level === 'extended' ? 'Rozszerzony' : 'Podstawowy'}</span>
        {cfg.filmLink && <a className="organ-btn organ-back" href={filmLinkHref(cfg.filmLink.actId, cfg.filmLink.offsetSec)}>{cfg.filmLink.labelPl}</a>}
        <button type="button" className={`organ-btn${cfg.filmLink ? '' : ' organ-back'}`} onClick={onClose}>← Wróć do widoku 3D</button>
      </div>

      <div ref={hostRef} className="organ-stage"
        onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, moved: false }; (e.target as Element).setPointerCapture?.(e.pointerId); }}
        onPointerUp={(e) => { const d = drag.current; drag.current = null; if (d && !d.moved) onClickScene(e); }}
        onPointerMove={onPointerMove}
        onPointerLeave={() => { setHover(null); sceneRef.current?.setHovered(null); }}
        onWheel={(e) => sceneRef.current?.zoom(e.deltaY > 0 ? 1.08 : 0.92)}>
        {hover && !(tab === 'quiz' && !quizResult) && ( // w quizie bez nazw części: etykieta zdradzałaby odpowiedź
          <div className="organ-tip" style={{ left: hover.x + 14, top: hover.y + 10 }}>
            {name(hover.part)}{cfg.schematicParts.has(hover.part) ? ' · schemat' : ''}
          </div>
        )}
        {status === 'loading' && <div className="organ-center" role="status">Wczytywanie: {cfg.namePl.toLowerCase()}…</div>}
        {status === 'error' && (
          <div className="organ-center" role="alert">
            <p>Brakuje modelu narządu do gabloty.</p>
            <p className="organ-small">Modele gablot nie są w repozytorium: zbuduj je skryptem Blendera dla tego narządu ({error}).</p>
          </div>
        )}
        <div className="organ-chips">{chips.map((c) => <span key={c} className="organ-chip">{c}</span>)}</div>
        <div className="organ-legend" aria-label="Jak czytać">
          <b>Jak czytać</b>
          {cfg.legend.map((l, i) => {
            const text = l.uiKey ? panel.ui[l.uiKey] : l.textPl;
            if (!text) return null;
            return (
              <span key={i}>
                {l.swatch === 'dot' ? (l.colors ?? []).map((c) => <i key={c} className="dot" style={{ background: c }} />) : <i className={`dot ${l.swatch}`} />} {text}
              </span>
            );
          })}
        </div>
      </div>

      <div className="organ-under">
        <div className="organ-seg" role="group" aria-label="Ujęcia">
          {cfg.shotButtons.map((s, i) => (
            <button key={s.id} type="button" title={`Klawisz ${i + 1}`} onClick={() => sceneRef.current?.goShot(s.id)}>{s.labelPl}</button>
          ))}
        </div>
        <div className="organ-seg" role="group" aria-label="Widok">
          {cfg.toggles.map((t) => (
            <button key={t.id} type="button" aria-pressed={toggles[t.id]} onClick={() => setToggles((o) => ({ ...o, [t.id]: !o[t.id] }))}>
              {toggles[t.id] ? t.labelOn : t.labelOff}
            </button>
          ))}
          <button type="button" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>{paused ? '▶ Wznów' : '❚❚ Pauza'}</button>
        </div>
      </div>

      <aside className="organ-panel" aria-label="Panel gabloty">
        <div className="organ-tabs" role="tablist">
          {([['zwiedzaj', 'Zwiedzaj'], ['film', 'Jak to działa'], ['quiz', 'Sprawdź się']] as const)
            .filter(([k]) => (k !== 'quiz' || QUIZ.length > 0) && (k !== 'film' || STEPS.length > 0)).map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => { setTab(k); if (k === 'film') { setStep(0); setStepPlaying(!reduced); } }}>{l}</button>
            ))}
        </div>

        {tab === 'zwiedzaj' && (
          <div className="organ-body">
            {selected ? (
              <>
                <h3>{name(selected)}</h3>
                {cfg.schematicParts.has(selected) && <p className="organ-chip">schemat · bez skali</p>}
                {selTexts.map((f) => (
                  <p key={f.id}>{f.text} {f.badge && <span className="organ-badge">{f.badge}</span>}</p>
                ))}
                <button type="button" className="organ-btn" onClick={() => setSelected(null)}>Odznacz</button>
              </>
            ) : <p className="organ-small">Najedź na część narządu albo ją kliknij. Tab przechodzi po częściach.</p>}
            <ul className="organ-list">
              {cfg.parts.filter((p) => partsByKey.has(p)).map((p) => (
                <li key={p}><button type="button" aria-pressed={selected === p} onClick={() => setSelected(p)}>{name(p)}</button></li>
              ))}
            </ul>
          </div>
        )}

        {tab === 'film' && st && (
          <div className="organ-body" aria-live="polite">
            <p className="organ-small">Krok {step + 1} z {STEPS.length}</p>
            {!onStepCaption && lesson.stepTitle(st.id) && <h3>{lesson.stepTitle(st.id)}</h3>}
            {!onStepCaption && caption && <p>{caption} {captionBadge && <span className="organ-badge">{captionBadge}</span>}</p>}
            {shownMetrics.map((m) => (
              <div key={m.id} className="organ-metric">
                <span>{m.labelPl}</span>
                <b>{m.rest} → {m.sprint}{m.unit ? ` ${m.unit}` : ''}</b>
                {m.notePl && <span className="organ-small">{m.notePl}</span>}
                {m.protocolMismatch && <i>W badaniu: {m.protocolMismatch}</i>}
              </div>
            ))}
            <div className="organ-seg">
              <button type="button" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>◀ Wstecz</button>
              <button type="button" onClick={() => setStepPlaying((p) => !p)}>{stepPlaying ? '❚❚' : '▶'}</button>
              {st.exit
                ? <button type="button" onClick={onExit}>{cfg.exitLabelPl}</button>
                : <button type="button" onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}>Dalej ▶</button>}
            </div>
          </div>
        )}

        {tab === 'quiz' && quiz && (
          <div className="organ-body" aria-live="polite">
            <p className="organ-small">Pytanie {quizIdx + 1} z {QUIZ.length}</p>
            <h3>{quiz.questionPl}</h3>
            {quiz.kind === 'pick_part' ? (
              <>
                <p className="organ-small">Kliknij część na modelu.</p>
                {quizResult && (
                  <div className={`organ-answer ${quizResult.ok ? 'ok' : 'bad'}`}>
                    <b>{quizResult.ok ? 'Dobrze.' : `To jest: ${name(quizResult.picked)}.`}</b>
                    {quiz.factId && factById.get(quiz.factId) && <p>{factById.get(quiz.factId)!.text}</p>}
                    <button type="button" className="organ-btn" onClick={nextQuiz}>{quizIdx + 1 < QUIZ.length ? 'Następne pytanie' : 'Od początku'}</button>
                  </div>
                )}
              </>
            ) : (() => {
              const m = metric(quiz.metricId)!;
              const up = (firstNumber(m.sprint) ?? 0) > (firstNumber(m.rest) ?? 0);
              return (
                <>
                  {!quizResult && (
                    <div className="organ-seg">
                      <button type="button" onClick={() => setQuizResult({ ok: up, picked: 'up' })}>↑ rośnie</button>
                      <button type="button" onClick={() => setQuizResult({ ok: !up, picked: 'down' })}>↓ maleje</button>
                    </div>
                  )}
                  {quizResult && (
                    <div className={`organ-answer ${quizResult.ok ? 'ok' : 'bad'}`}>
                      <b>{quizResult.ok ? 'Dobrze.' : 'Nie tym razem.'}</b>
                      <p>{m.labelPl}: {m.rest} → {m.sprint}{m.unit ? ` ${m.unit}` : ''}.</p>
                      {m.notePl && <p className="organ-small">{m.notePl}</p>}
                      {m.protocolMismatch && <i className="organ-small">W badaniu: {m.protocolMismatch}</i>}
                      <button type="button" className="organ-btn" onClick={nextQuiz}>{quizIdx + 1 < QUIZ.length ? 'Następne pytanie' : 'Od początku'}</button>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        )}
        <p className="organ-lic">{cfg.creditsPl}</p>
      </aside>
    </div>
  );
}
