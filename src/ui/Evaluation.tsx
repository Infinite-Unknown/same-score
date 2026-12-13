import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Play, Shuffle } from 'lucide-react';
import type { Item } from '../engine/rules';
import { RULES } from '../engine/rules';
import { repair } from '../engine/quiz';
import { HYPOTHESES, buildTable } from '../engine/diagnose';
import { type EvalResult, evaluate } from '../engine/simulate';
import { DIAG_POOL, hypName } from './Diagnose';

const PER_RULE = 120;
const pct = (v: number) => `${Math.round(v * 100)}%`;

export function EvaluationView({ quiz, pass }: { quiz: Item[]; pass: number }) {
  const table = useMemo(() => buildTable(DIAG_POOL), []);
  const repaired = useMemo(() => repair(quiz, pass).items, [quiz, pass]);
  const [seed, setSeed] = useState(2026);
  const [slip, setSlip] = useState(0.1);
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState<EvalResult | null>(null);
  const job = useRef(0);

  const run = useCallback(
    (s: number, sl: number) => {
      const id = ++job.current;
      const gen = evaluate({ seed: s, perRule: PER_RULE, slip: sl, quiz, repaired, pass }, table);
      setProgress(0);
      const pump = () => {
        if (id !== job.current) return;
        const t0 = performance.now();
        while (performance.now() - t0 < 24) {
          const r = gen.next();
          if (r.done) {
            setResult(r.value);
            setProgress(null);
            return;
          }
          setProgress(r.value);
        }
        window.setTimeout(pump, 0);
      };
      window.setTimeout(pump, 30);
    },
    [quiz, repaired, pass, table],
  );

  useEffect(() => {
    run(seed, slip);
    return () => {
      job.current++;
    };
    // run once on open; later runs come from the buttons
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const running = progress !== null;
  const learners = RULES.length * PER_RULE + PER_RULE;

  return (
    <div className="eval view-enter">
      <section className="eval-top">
        <div>
          <h1>Does the diagnostic name the right rule?</h1>
          <p>
            <span data-callout="eval-count">{learners.toLocaleString()} simulated students</span> sit the diagnostic: {PER_RULE} for each rule, plus{' '}
            {PER_RULE} who switch between two wrong rules. Each one makes careless slips at the rate you set. Same seed, same numbers, every time.
          </p>
        </div>
        <div className="controls">
          <div className="control">
            <label className="label" htmlFor="slip">Careless slips</label>
            <input id="slip" className="slider" type="range" min={0} max={0.4} step={0.05} value={slip} onChange={(e) => setSlip(Number(e.target.value))} data-callout="slip" />
            <output htmlFor="slip">{pct(slip)} of answers</output>
          </div>
          <div className="control">
            <span className="label">Seed</span>
            <span className="seed" data-callout="seed"><b>{seed}</b></span>
          </div>
          <button className="btn btn-quiet" onClick={() => { const s = Math.floor(Math.random() * 9000) + 1000; setSeed(s); run(s, slip); }} disabled={running}>
            <Shuffle size={16} aria-hidden="true" /> New seed
          </button>
          <button className="btn" onClick={() => run(seed, slip)} disabled={running} data-callout="run">
            <Play size={16} aria-hidden="true" /> {running ? 'Running' : 'Run'}
          </button>
        </div>
      </section>

      <div className={`runbar${running ? '' : ' done'}`} aria-hidden="true">
        <span style={{ width: `${running ? Math.round((progress ?? 0) * 100) : result ? 100 : 0}%` }} />
      </div>

      {!result ? (
        <LoadingStats learners={learners} progress={progress ?? 0} />
      ) : (
        <Results r={result} stale={running} />
      )}
    </div>
  );
}

function LoadingStats({ learners, progress }: { learners: number; progress: number }) {
  // same frames as the result, so nothing moves when the numbers land
  const labels = ['Named the right rule', 'Questions needed', 'Mixed students flagged as "no single rule"'];
  return (
    <>
      {labels.map((l) => (
        <section key={l} className="panel hero-stat is-loading" aria-hidden="true">
          <span className="label">{l}</span>
          <span className="n-skel" />
          <span className="p-skel" />
          <span className="p-skel short" />
        </section>
      ))}
      <section className="panel eval-loading" aria-busy="true" role="status">
        <p>
          Running {learners.toLocaleString()} simulated students… <b>{Math.round(progress * 100)}%</b>
        </p>
      </section>
    </>
  );
}

function Results({ r, stale }: { r: EvalResult; stale: boolean }) {
  const cfg = r.config;
  return (
    <>
      <section className={`panel hero-stat${stale ? ' stale' : ''}`} data-callout="accuracy">
        <span className="label">Named the right rule</span>
        <span className={`n ${r.accuracy >= 0.85 ? 'good' : 'warn'}`}>{pct(r.accuracy)}</span>
        <p>of {(RULES.length * cfg.perRule).toLocaleString()} single-rule students, at {pct(cfg.slip)} careless slips.</p>
      </section>
      <section className={`panel hero-stat${stale ? ' stale' : ''}`} data-callout="mean-items">
        <span className="label">Questions needed</span>
        <span className="n">{r.meanItems.toFixed(1)}</span>
        <p>on average, out of a maximum of 10.</p>
      </section>
      <section className={`panel hero-stat${stale ? ' stale' : ''}`} data-callout="mixed">
        <span className="label">Mixed students flagged as "no single rule"</span>
        <span className={`n ${r.mixedUnclassified >= 0.5 ? 'good' : 'warn'}`}>{pct(r.mixedUnclassified)}</span>
        <p>The rest were given one of their two rules. This is the weakest number here.</p>
      </section>

      <section className={`panel matrix-panel${stale ? ' stale' : ''}`} data-callout="matrix">
        <div className="panel-head">
          <h2>Who was diagnosed as what</h2>
          <span className="meta">Rows: the rule the student really holds</span>
        </div>
        <div className="panel-body matrix-scroll" onScroll={(e) => { const el = e.currentTarget; el.classList.toggle('at-end', el.scrollLeft + el.clientWidth >= el.scrollWidth - 2); }}>
          <table className="matrix">
            <thead>
              <tr>
                <th />
                {HYPOTHESES.map((h) => (
                  <th key={h} scope="col" title={hypName(h)}>{shortName(h)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {RULES.map((rule, ri) => (
                <tr key={rule.id}>
                  <th scope="row" className="rowh">{rule.name}</th>
                  {HYPOTHESES.map((h) => {
                    const v = r.confusion[rule.id][h];
                    const share = v / cfg.perRule;
                    const diag = h === rule.id;
                    return (
                      <td
                        key={h}
                        style={{
                          background: v === 0 ? 'var(--sheet-2)' : diag ? `rgba(30,115,86,${0.18 + share * 0.82})` : `rgba(200,67,43,${0.15 + share * 2})`,
                          color: diag && share > 0.5 ? '#fff' : v === 0 ? 'var(--ink-3)' : 'var(--ink)', fontWeight: v === 0 ? 500 : 700,
                          animationDelay: `${ri * 30}ms`,
                        }}
                        title={`${rule.name} diagnosed as ${hypName(h)}: ${v}`}
                      >
                        {v}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={`panel curve-panel${stale ? ' stale' : ''}`} data-callout="curve">
        <div className="panel-head">
          <h2>Accuracy by number of questions</h2>
          <span className="meta">Fixed length, no early stop</span>
        </div>
        <div className="panel-body"><Curve points={r.curve} /></div>
      </section>

      <section className={`panel baseline-panel${stale ? ' stale' : ''}`} data-callout="baseline">
        <div className="panel-head">
          <h2>Who notices a student with a wrong rule?</h2>
          <span className="meta">Share of wrong-rule students flagged</span>
        </div>
        <div className="panel-body bars">
          <HBar name="The original 10 question quiz (fails them)" v={r.baseline.quizFlags} color="var(--blind)" callout="bar-quiz" />
          <HBar name="The repaired quiz, same length (fails them)" v={r.baseline.repairedFlags} color="var(--ink-3)" callout="bar-repaired" />
          <HBar name={`The diagnostic (does not call them place value), ${r.meanItems.toFixed(1)} questions on average`} v={r.baseline.diagnosticFlags} color="var(--exposed)" callout="bar-diag" />
          <p className="small-note">The original quiz also fails {pct(r.baseline.quizExpertFalse)} of students who understand place value, through careless slips alone.</p>
        </div>
      </section>

      <section className="panel limits-panel" data-callout="limits">
        <div className="panel-head">
          <h2>What this does not show</h2>
        </div>
        <div className="panel-body">
          <ul className="limits">
            <li>Simulated students are programs, not children. Real students hesitate, learn mid-test and hold rules we have not written down.</li>
            <li>One topic only: comparing decimals. The rules come from published research on this topic.</li>
            <li>Mixed students are hard: only {pct(r.mixedUnclassified)} were flagged as "no single rule".</li>
            <li>Nothing here has been tried in a classroom yet. That is the next step, on the Rules and plan tab.</li>
          </ul>
        </div>
      </section>
    </>
  );
}

function shortName(h: string) {
  const m: Record<string, string> = {
    expert: 'Place value',
    whole: 'Whole num.',
    zero: 'Zero small',
    reverse: 'Reverse',
    denominator: 'Denom.',
    reciprocal: 'Recipr.',
    money: 'Money',
    unclassified: 'None fits',
  };
  return m[h] ?? h;
}

function HBar({ name, v, color, callout }: { name: string; v: number; color: string; callout: string }) {
  const [w, setW] = useState(0);
  useEffect(() => {
    const t = requestAnimationFrame(() => setW(v));
    return () => cancelAnimationFrame(t);
  }, [v]);
  return (
    <div className="hbar" data-callout={callout}>
      <span className="nm">{name}</span>
      <span className="v">{pct(v)}</span>
      <div className="track"><span style={{ width: `${w * 100}%`, background: color }} /></div>
    </div>
  );
}

function Curve({ points }: { points: { items: number; accuracy: number }[] }) {
  const W = 420;
  const H = 220;
  const L = 40;
  const B = 30;
  const x = (n: number) => L + ((n - 1) / 9) * (W - L - 12);
  const y = (a: number) => 10 + (1 - a) * (H - B - 10);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(p.items).toFixed(1)},${y(p.accuracy).toFixed(1)}`).join(' ');
  return (
    <svg className="curve" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Accuracy rises with the number of questions">
      {[0, 0.25, 0.5, 0.75, 1].map((g) => (
        <g key={g}>
          <line x1={L} x2={W - 12} y1={y(g)} y2={y(g)} className="grid" />
          <text x={L - 8} y={y(g) + 4} textAnchor="end" className="axis-label">{Math.round(g * 100)}%</text>
        </g>
      ))}
      {points.map((p) => (
        <text key={p.items} x={x(p.items)} y={H - 8} textAnchor="middle" className="axis-label">{p.items}</text>
      ))}
      <path d={d} className="line" pathLength={1} />
      {points.map((p) => (
        <circle key={p.items} cx={x(p.items)} cy={y(p.accuracy)} r={3.5} className="pt">
          <title>{`${p.items} questions: ${Math.round(p.accuracy * 100)}%`}</title>
        </circle>
      ))}
    </svg>
  );
}
