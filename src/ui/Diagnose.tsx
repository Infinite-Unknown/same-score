import { useMemo, useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { type Answer, type Item, RULE_BY_ID, RULES, ruleAnswer, trueAnswer, parseDecimal } from '../engine/rules';
import { itemPool } from '../engine/quiz';
import { type Hypothesis, type Session, DEFAULT_CONFIG, HYPOTHESES, answerSession, buildTable, sessionNext, startSession, top } from '../engine/diagnose';
import { Rail } from './Rail';

export const DIAG_POOL = itemPool(11, 120);

export function hypName(h: Hypothesis) {
  return h === 'unclassified' ? 'No single rule fits' : RULE_BY_ID[h].name;
}

export function DiagnoseView() {
  const table = useMemo(() => buildTable(DIAG_POOL), []);
  const [session, setSession] = useState<Session | null>(null);
  const [current, setCurrent] = useState<number>(-1);
  const [chosen, setChosen] = useState<Answer | null>(null);

  const start = () => {
    const s = startSession();
    setSession(s);
    setCurrent(sessionNext(s, table));
    setChosen(null);
  };

  const answer = (a: Answer) => {
    if (!session || chosen) return;
    setChosen(a);
    window.setTimeout(() => {
      const s = answerSession(session, current, a, table);
      setSession(s);
      setChosen(null);
      if (!s.done) setCurrent(sessionNext(s, table));
    }, 260);
  };

  if (!session) {
    return (
      <div className="diag view-enter">
        <section className="panel intro" data-callout="diag-intro">
          <h2>Which rule is this student using?</h2>
          <p>
            Hand the screen to a student. They answer one comparison at a time. Every answer, right or wrong, is evidence: the next question is
            the one that best separates the rules still in the running. Most students are placed in four to six questions.
          </p>
          <p>The student never sees a score.</p>
          <button className="btn" onClick={start} data-callout="diag-start">
            Start the diagnostic <ArrowRight size={16} aria-hidden="true" />
          </button>
        </section>
        <PosteriorPanel posterior={startSession().posterior} />
      </div>
    );
  }

  if (session.done) return <Result session={session} items={table.items} onRestart={start} />;

  const item = table.items[current];
  const n = session.asked.length;
  return (
    <div className="diag view-enter">
      <section className="panel question" aria-live="polite" data-callout="question">
        <div className="progress">
          <span>Question {n + 1}</span>
          <span className="pips" aria-hidden="true">
            {Array.from({ length: DEFAULT_CONFIG.maxItems }, (_, i) => (
              <span key={i} className={`pip${i < n ? ' on' : ''}`} />
            ))}
          </span>
        </div>
        <div key={current} className="q-swap q-body">
          <h2>Which is larger?</h2>
          <div className="choices">
            <button className={`choice${chosen === 'a' ? ' chosen' : ''}`} onClick={() => answer('a')} data-callout="choice-a">
              {item.a}
            </button>
            <button className={`choice${chosen === 'b' ? ' chosen' : ''}`} onClick={() => answer('b')} data-callout="choice-b">
              {item.b}
            </button>
          </div>
          <button className={`btn btn-quiet equal-btn${chosen === 'equal' ? ' chosen' : ''}`} onClick={() => answer('equal')} data-callout="choice-equal">
            They are the same size
          </button>
        </div>
        <p className="q-foot">Up to {DEFAULT_CONFIG.maxItems} questions. It stops as soon as one rule explains the answers.</p>
      </section>
      <PosteriorPanel posterior={session.posterior} />
    </div>
  );
}

function PosteriorPanel({ posterior }: { posterior: Record<Hypothesis, number> }) {
  const lead = top(posterior);
  return (
    <aside className="panel" aria-label="Live estimate" data-callout="posterior">
      <div className="panel-head">
        <h2>Live estimate</h2>
        <span className="meta">Updated after every answer</span>
      </div>
      <div className="posterior">
        {HYPOTHESES.map((h) => {
          const isLead = h === lead.h && lead.p > 0.3;
          return (
            <div key={h} className={`post-row${isLead ? ' lead' : ''}${h === 'expert' ? ' expert' : ''}`} data-callout={`post-${h}`}>
              <span className="nm">{hypName(h)}</span>
              <span className="pct">{Math.round(posterior[h] * 100)}%</span>
              <div className="bar">
                <span style={{ width: `${Math.max(1, posterior[h] * 100)}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}

function sayAnswer(item: Item, a: Answer) {
  return a === 'equal' ? 'same size' : a === 'a' ? item.a : item.b;
}

function Result({ session, items, onRestart }: { session: Session; items: Item[]; onRestart: () => void }) {
  const verdict = session.verdict!;
  const asked = session.asked.map((idx, k) => ({ item: items[idx], said: session.answers[k] }));
  const rule = verdict !== 'unclassified' ? RULE_BY_ID[verdict] : null;
  const wrongOnes = asked.filter((q) => q.said !== trueAnswer(q.item));
  // the clearest conflict: a wrong answer the named rule predicts, with the biggest gap on the number line
  const conflict = [...wrongOnes]
    .filter((q) => !rule || ruleAnswer(rule, q.item) === q.said)
    .sort((p, q) => Math.abs(Number(q.item.a) - Number(q.item.b)) - Math.abs(Number(p.item.a) - Number(p.item.b)))[0];

  return (
    <div className="diag view-enter">
      <section className="panel result" data-callout="result">
        <div className="result-head">
          <span className="label">After {asked.length} questions · {Math.round(session.confidence * 100)}% sure</span>
          {verdict === 'expert' && <h2 className="right">This student compares by place value.</h2>}
          {rule && verdict !== 'expert' && <h2 className="wrong" data-callout="verdict">This student is using: {rule.name}</h2>}
          {!rule && <h2>No single rule fits these answers.</h2>}
          <p>
            {rule && verdict !== 'expert' && <>"{rule.belief}" {rule.why}</>}
            {verdict === 'expert' && 'Every answer matched place value. Try a harder set next: three and four decimal places.'}
            {!rule && 'The student may be switching between rules, or guessing. That is worth a conversation, not a label.'}
          </p>
        </div>
        <div className="panel-body">
          <table className="evidence" data-callout="evidence">
            <thead>
              <tr>
                <th>Question</th>
                <th>Student said</th>
                {rule && verdict !== 'expert' && <th>{rule.name} predicts</th>}
                <th>Correct</th>
              </tr>
            </thead>
            <tbody>
              {asked.map((q, k) => {
                const ok = q.said === trueAnswer(q.item);
                return (
                  <tr key={k}>
                    <td className="num">{q.item.a} or {q.item.b}</td>
                    <td className={ok ? 'mark-ok' : 'mark-no'}>{sayAnswer(q.item, q.said)}</td>
                    {rule && verdict !== 'expert' && <td>{sayAnswer(q.item, ruleAnswer(rule, q.item))}</td>}
                    <td>{sayAnswer(q.item, trueAnswer(q.item))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {conflict && <Lesson item={conflict.item} said={conflict.said} />}
        <div className="panel-body result-actions">
          <button className="btn btn-quiet" onClick={onRestart}>
            <RotateCcw size={16} aria-hidden="true" /> Diagnose another student
          </button>
        </div>
      </section>
      <PosteriorPanel posterior={session.posterior} />
    </div>
  );
}

function Lesson({ item, said }: { item: Item; said: Answer }) {
  const t = trueAnswer(item);
  const A = parseDecimal(item.a)!;
  const B = parseDecimal(item.b)!;
  const n = Math.max(A.frac.length, B.frac.length, 2);
  const cols = ['ones', 'tenths', 'hundredths', 'thousandths', 'ten-thous.'].slice(0, n + 1);
  const row = (p: { whole: string; frac: string }) =>
    [p.whole, ...Array.from({ length: n }, (_, i) => p.frac[i] ?? '0')].map((d, i) => ({ d, pad: i > 0 && p.frac[i - 1] === undefined }));
  const said1 = said === 'equal' ? null : said;
  return (
    <div className="lesson" data-callout="lesson">
      <h3>Show it, do not tell it</h3>
      <p>
        The student said {said === 'equal' ? `${item.a} and ${item.b} are the same size` : `${sayAnswer(item, said)} is larger`}. Put both on the
        number line, then write them in the same columns. The orange zeros change nothing about the value, and they make the comparison visible.
      </p>
      <div className="lesson-rail" data-callout="lesson-rail">
        <Rail a={item.a} b={item.b} height={44} labels showValues highlight={said1 ?? undefined} />
      </div>
      <div className="pv-grid" style={{ gridTemplateColumns: `repeat(${cols.length}, minmax(64px, auto))` }} data-callout="pv-grid">
        {cols.map((c) => (
          <div key={c} className="h">{c}</div>
        ))}
        {row(A).map((c, i) => (
          <div key={`a${i}`} className={c.pad ? 'pad' : ''}>{c.d}{i === 0 ? '.' : ''}</div>
        ))}
        {row(B).map((c, i) => (
          <div key={`b${i}`} className={c.pad ? 'pad' : ''}>{c.d}{i === 0 ? '.' : ''}</div>
        ))}
      </div>
      <p className="lesson-answer">
        {t === 'equal' ? `${item.a} and ${item.b} are the same size.` : `${sayAnswer(item, t)} is larger.`}
      </p>
    </div>
  );
}

export { RULES };
