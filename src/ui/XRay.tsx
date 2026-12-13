import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Plus, RotateCcw, Trash2, Wrench } from 'lucide-react';
import { type Item, normalise, validItem, trueAnswer } from '../engine/rules';
import { SAMPLE_QUIZ, itemKind, repair, xray, type RuleResult } from '../engine/quiz';
import { Rail } from './Rail';
import { reducedMotion, useCountUp } from './motion';

interface Props {
  items: Item[];
  setItems: (i: Item[]) => void;
  pass: number;
  setPass: (p: number) => void;
  repaired: Item[] | null;
  setRepaired: (i: Item[] | null) => void;
}

let uid = 0;

export function XRayView({ items, setItems, pass, setPass, repaired, setRepaired }: Props) {
  const x = useMemo(() => xray(items, pass), [items, pass]);
  const [newIds, setNewIds] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const wrongCount = x.results.length - 1;
  const expertScore = x.results[0].score;
  const sameAsExpert = x.blindSpots.filter((r) => r.score === expertScore).length;
  const clean = x.blindSpots.length === 0;

  const doRepair = () => {
    const r = repair(items, pass);
    if (!r.swaps.length) {
      setNote('No single swap helps this quiz. Try adding a question with a zero in the tenths, or one that differs past the hundredths.');
      return;
    }
    setBusy(true);
    setNote(null);
    const step = reducedMotion() ? 0 : 520;
    let cur = items.slice();
    const ids = new Set<string>();
    r.swaps.forEach((s, k) => {
      const t = window.setTimeout(() => {
        cur = cur.slice();
        cur[s.index] = s.added;
        ids.add(s.added.id);
        setNewIds(new Set(ids));
        setItems(cur);
        if (k === r.swaps.length - 1) {
          setBusy(false);
          setRepaired(cur);
          setNote(
            r.done
              ? `${r.swaps.length} questions swapped. Same length, every wrong rule now fails, and no two rules give identical answers.`
              : `${r.swaps.length} questions swapped. ${r.after.blindSpots.length} wrong rule${r.after.blindSpots.length === 1 ? '' : 's'} still pass; add more questions of the kinds shown in green.`,
          );
        }
      }, step * k);
      timers.current.push(t);
    });
  };

  const reset = () => {
    setItems(SAMPLE_QUIZ);
    setRepaired(null);
    setNewIds(new Set());
    setNote(null);
  };

  const remove = (id: string) => {
    setItems(items.filter((i) => i.id !== id));
    setNote(null);
  };
  const add = (a: string, b: string) => {
    setItems([...items, { id: `u${++uid}`, a: normalise(a)!, b: normalise(b)! }]);
    setNote(null);
  };

  return (
    <div className="xray view-enter">
      <section className="verdict" aria-live="polite">
        <div className="verdict-num">
          <span className={`big${clean ? ' clean' : ''}`} data-callout="blind-count">
            {x.blindSpots.length} of {wrongCount}
          </span>
          <div>
            <h1>wrong rules pass this quiz.</h1>
            <p>
              {clean
                ? 'Every simulated student who holds a wrong rule now fails, and only place value scores full marks.'
                : sameAsExpert > 0
                  ? `Each row is a simulated student who holds one documented wrong rule about decimals. ${sameAsExpert === 1 ? 'One of them scores' : `${numberWord(sameAsExpert)} of them score`} ${expertScore} out of ${items.length}, the same as a student who understands place value.`
                  : 'Each row is a simulated student who holds one documented wrong rule about decimals. The red grades pass anyway.'}
            </p>
          </div>
        </div>
        <div className="verdict-actions">
          {repaired && (
            <button className="btn btn-quiet" onClick={reset} disabled={busy}>
              <RotateCcw size={16} aria-hidden="true" /> Original quiz
            </button>
          )}
          <button className="btn" onClick={doRepair} disabled={busy || (clean && x.twins.length === 0) || items.length === 0} data-callout="repair">
            <Wrench size={16} aria-hidden="true" /> {busy ? 'Repairing' : 'Repair quiz'}
          </button>
        </div>
      </section>

      <section className="panel" aria-labelledby="quiz-h" data-callout="quiz">
        <div className="panel-head">
          <h2 id="quiz-h">The quiz</h2>
          <label className="meta">
            {items.length} questions · pass mark{' '}
            <select className="pass-select" value={pass} onChange={(e) => setPass(Number(e.target.value))} aria-label="Pass mark">
              {[0.5, 0.6, 0.7, 0.8].map((p) => (
                <option key={p} value={p}>{Math.round(p * 100)}%</option>
              ))}
            </select>
          </label>
        </div>
        {items.length === 0 ? (
          <div className="empty">
            <strong>No questions yet.</strong>
            <p>Add a pair below, or go back to the sample quiz.</p>
            <button className="btn btn-quiet btn-sm" onClick={reset}>Load sample quiz</button>
          </div>
        ) : (
          <ol className="quiz-list">
            {items.map((it, i) => {
              const t = trueAnswer(it);
              const fooled = x.masks[i].length;
              return (
                <li key={it.id} className={`quiz-item${newIds.has(it.id) ? ' is-new' : ''}`} data-callout={`item-${i}`}>
                  <span className="qn">{i + 1}</span>
                  <div className="q-main">
                    <div className="pair">
                      <span className={t === 'a' ? 'win' : ''}>{it.a}</span>
                      <span className="vs">{t === 'equal' ? 'equals' : 'or'}</span>
                      <span className={t === 'b' ? 'win' : ''}>{it.b}</span>
                    </div>
                    <div className="sub">
                      <span className={`chip${newIds.has(it.id) ? ' chip-exposed' : ''}`}>{itemKind(it)}</span>
                    </div>
                  </div>
                  <div className="q-side">
                    <div className="mini-rail"><Rail a={it.a} b={it.b} height={16} /></div>
                    <span className={`masks${fooled >= 4 ? ' masks-high' : ''}`}>
                      {fooled === 0 ? 'no wrong rule gets this right' : `${fooled} wrong rule${fooled === 1 ? '' : 's'} get this right`}
                    </span>
                  </div>
                  <div className="actions">
                    <button className="icon-btn" onClick={() => remove(it.id)} aria-label={`Remove question ${i + 1}`} disabled={busy}>
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        <AddForm onAdd={add} disabled={busy} />
      </section>

      <ReportCard x={x} note={note} />
    </div>
  );
}

function numberWord(n: number) {
  return ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'][n] ?? String(n);
}

function AddForm({ onAdd, disabled }: { onAdd: (a: string, b: string) => void; disabled: boolean }) {
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = validItem(a, b);
    if (v) return setErr(v);
    onAdd(a, b);
    setA('');
    setB('');
    setErr(null);
  };
  return (
    <form className="add-form" onSubmit={submit} data-callout="add-form">
      <input className="input" value={a} onChange={(e) => setA(e.target.value)} placeholder="0.4" aria-label="First decimal" inputMode="decimal" aria-invalid={!!err} />
      <span className="vs">or</span>
      <input className="input" value={b} onChange={(e) => setB(e.target.value)} placeholder="0.35" aria-label="Second decimal" inputMode="decimal" aria-invalid={!!err} />
      <button className="btn btn-sm" type="submit" disabled={disabled}>
        <Plus size={16} aria-hidden="true" /> Add
      </button>
      {err && <span className="error" role="alert">{err}</span>}
    </form>
  );
}

function ReportCard({ x, note }: { x: ReturnType<typeof xray>; note: string | null }) {
  // first mark the grades in rule order, then rerank by score in place
  const [sorted, setSorted] = useState(reducedMotion());
  useEffect(() => {
    if (sorted) return;
    const t = window.setTimeout(() => setSorted(true), 7 * 140 + 700);
    return () => clearTimeout(t);
  }, [sorted]);

  const order = useMemo(() => {
    const rows = x.results.map((r, i) => ({ r, i }));
    if (sorted) rows.sort((p, q) => (p.r.rule.id === 'expert' ? -1 : q.r.rule.id === 'expert' ? 1 : q.r.score - p.r.score || p.i - q.i));
    return rows;
  }, [x, sorted]);

  const refs = useRef(new Map<string, HTMLDivElement>());
  const prev = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const next = new Map<string, number>();
    refs.current.forEach((el, id) => next.set(id, el.offsetTop));
    if (!reducedMotion()) {
      refs.current.forEach((el, id) => {
        const before = prev.current.get(id);
        const after = next.get(id)!;
        if (before !== undefined && before !== after) {
          // rows that climb travel over the rows they pass, lifted like a card slid up the stack
          const climbs = after < before;
          el.style.zIndex = climbs ? '3' : '2';
          const lift = climbs ? '0 10px 24px rgba(19,35,58,.16), 0 2px 6px rgba(19,35,58,.10)' : '0 0 0 rgba(19,35,58,0)';
          const anim = el.animate(
            [
              { transform: `translateY(${before - after}px)`, boxShadow: '0 0 0 rgba(19,35,58,0)' },
              { transform: `translateY(${(before - after) / 2}px)`, boxShadow: lift, offset: 0.5 },
              { transform: 'translateY(0)', boxShadow: '0 0 0 rgba(19,35,58,0)' },
            ],
            { duration: 460, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' },
          );
          anim.onfinish = anim.oncancel = () => {
            el.style.zIndex = '';
          };
        }
      });
    }
    prev.current = next;
  });

  return (
    <section className="panel card-sheet" aria-labelledby="card-h" data-callout="report-card">
      <div className="panel-head">
        <h2 id="card-h">Report card</h2>
        <span className="meta">Simulated students, one wrong rule each</span>
      </div>
      <div className="card-cols" aria-hidden="true">
        <span>STUDENT'S RULE</span>
        <span>GRADE</span>
        <span>RESULT</span>
        <span>ANSWERS, QUESTION BY QUESTION</span>
      </div>
      <div className="rows">
        {order.map(({ r, i }) => (
          <div
            key={r.rule.id}
            className={`row${r.rule.id === 'expert' ? ' is-expert' : ''}`}
            ref={(el) => {
              if (el) refs.current.set(r.rule.id, el);
              else refs.current.delete(r.rule.id);
            }}
            data-callout={`row-${r.rule.id}`}
          >
            <div className="who">
              <strong>{r.rule.name}</strong>
              <span className="remark">"{r.rule.belief}"</span>
            </div>
            <Grade r={r} total={x.items.length} delay={i * 140} />
            <span className={`status ${r.rule.id === 'expert' ? 'expert' : r.passes ? 'pass' : 'fail'}`}>
              {r.rule.id === 'expert' ? 'TARGET' : r.passes ? 'PASSES' : 'CAUGHT'}
            </span>
            <div className="strip" aria-label={`${r.score} of ${x.items.length} right`}>
              {r.correct.map((c, k) => (
                <span key={k} className={`cell ${c ? 'ok' : 'miss'}`} title={`Question ${k + 1}: ${c ? 'right' : 'wrong'}`} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="strip-legend">
        <span><i />right answer</span>
        <span><i className="m" />wrong answer</span>
        <span>Red grade: a wrong rule that still passes</span>
      </div>
      {note && (
        <div className="repair-note" role="status" data-callout="repair-note">
          <Wrench size={18} aria-hidden="true" />
          <span>{note}</span>
        </div>
      )}
    </section>
  );
}

function Grade({ r, total, delay }: { r: RuleResult; total: number; delay: number }) {
  const shown = useCountUp(r.score, delay);
  const [stampKey, setStampKey] = useState(0);
  const last = useRef(r.score);
  useEffect(() => {
    if (last.current !== r.score) {
      last.current = r.score;
      setStampKey((k) => k + 1);
    }
  }, [r.score]);
  const cls = r.rule.id === 'expert' ? '' : r.passes ? ' blind' : ' exposed';
  return (
    <div key={stampKey} className={`grade${cls}${stampKey ? ' stamp' : ''}`} data-callout={`grade-${r.rule.id}`}>
      <span>
        {shown}
        <small>/{total}</small>
      </span>
    </div>
  );
}
