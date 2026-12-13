import { type Answer, type Item, type RuleId, RULES, ruleAnswer } from './rules';

export type Hypothesis = RuleId | 'unclassified';
export const HYPOTHESES: Hypothesis[] = [...RULES.map((r) => r.id), 'unclassified'];
const OPTIONS: Answer[] = ['a', 'b', 'equal'];

export interface DiagnoseConfig {
  slip: number; // model's assumed chance of a careless answer
  threshold: number; // stop when one hypothesis reaches this
  minItems: number;
  maxItems: number;
}

export const DEFAULT_CONFIG: DiagnoseConfig = { slip: 0.1, threshold: 0.9, minItems: 3, maxItems: 10 };

export type Posterior = Record<Hypothesis, number>;

export function prior(): Posterior {
  const p = {} as Posterior;
  const n = RULES.length;
  for (const r of RULES) p[r.id] = 0.9 / n;
  p.unclassified = 0.1;
  return p;
}

/** Precomputed answers for every rule on every pool item. */
export interface Table {
  items: Item[];
  answers: Record<RuleId, Answer[]>;
}

export function buildTable(items: Item[]): Table {
  const answers = {} as Record<RuleId, Answer[]>;
  for (const r of RULES) answers[r.id] = items.map((it) => ruleAnswer(r, it));
  return { items, answers };
}

function likelihood(h: Hypothesis, itemIdx: number, ans: Answer, t: Table, slip: number): number {
  if (h === 'unclassified') return 1 / 3;
  return t.answers[h][itemIdx] === ans ? 1 - slip : slip / 2;
}

export function update(p: Posterior, itemIdx: number, ans: Answer, t: Table, slip: number): Posterior {
  const out = {} as Posterior;
  let z = 0;
  for (const h of HYPOTHESES) {
    out[h] = p[h] * likelihood(h, itemIdx, ans, t, slip);
    z += out[h];
  }
  for (const h of HYPOTHESES) out[h] /= z;
  return out;
}

function entropy(p: Posterior): number {
  let e = 0;
  for (const h of HYPOTHESES) if (p[h] > 0) e -= p[h] * Math.log2(p[h]);
  return e;
}

/** Pick the unasked item with the highest expected information gain. */
export function nextItem(p: Posterior, asked: Set<number>, t: Table, slip: number): number {
  const h0 = entropy(p);
  let best = -1;
  let bestGain = -Infinity;
  let bestLen = Infinity;
  for (let i = 0; i < t.items.length; i++) {
    if (asked.has(i)) continue;
    let expected = 0;
    for (const ans of OPTIONS) {
      let pa = 0;
      for (const h of HYPOTHESES) pa += p[h] * likelihood(h, i, ans, t, slip);
      if (pa <= 0) continue;
      expected += pa * entropy(update(p, i, ans, t, slip));
    }
    const gain = h0 - expected;
    const l = t.items[i].a.length + t.items[i].b.length;
    if (gain > bestGain + 1e-9 || (Math.abs(gain - bestGain) <= 1e-9 && l < bestLen)) {
      best = i;
      bestGain = gain;
      bestLen = l;
    }
  }
  return best;
}

export function top(p: Posterior): { h: Hypothesis; p: number } {
  let h: Hypothesis = 'unclassified';
  let v = -1;
  for (const k of HYPOTHESES) if (p[k] > v) { v = p[k]; h = k; }
  return { h, p: v };
}

export interface Session {
  posterior: Posterior;
  asked: number[];
  answers: Answer[];
  history: Posterior[];
  done: boolean;
  verdict: Hypothesis | null; // null while running; 'unclassified' when nothing fits well
  confidence: number;
}

export function startSession(): Session {
  const p = prior();
  return { posterior: p, asked: [], answers: [], history: [p], done: false, verdict: null, confidence: 0 };
}

export function answerSession(s: Session, itemIdx: number, ans: Answer, t: Table, cfg = DEFAULT_CONFIG): Session {
  const posterior = update(s.posterior, itemIdx, ans, t, cfg.slip);
  const asked = [...s.asked, itemIdx];
  const answers = [...s.answers, ans];
  const tp = top(posterior);
  const enough = asked.length >= cfg.minItems && tp.p >= cfg.threshold;
  const done = enough || asked.length >= cfg.maxItems;
  const verdict = done ? (enough ? tp.h : 'unclassified') : null;
  return { posterior, asked, answers, history: [...s.history, posterior], done, verdict, confidence: tp.p };
}

export function sessionNext(s: Session, t: Table, cfg = DEFAULT_CONFIG): number {
  return nextItem(s.posterior, new Set(s.asked), t, cfg.slip);
}
