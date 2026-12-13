import { type Answer, type Item, type Rule, type RuleId, RULES, WRONG_RULES, ruleAnswer, trueAnswer, parseDecimal } from './rules';
import { mulberry32 } from './rng';

export const DEFAULT_PASS = 0.7;

/** An ordinary-looking 10 item quiz, the kind found in many worksheets. */
export const SAMPLE_QUIZ: Item[] = [
  { id: 'q1', a: '0.6', b: '0.65' },
  { id: 'q2', a: '0.32', b: '0.37' },
  { id: 'q3', a: '0.8', b: '0.85' },
  { id: 'q4', a: '0.5', b: '0.3' },
  { id: 'q5', a: '0.48', b: '0.4' },
  { id: 'q6', a: '0.71', b: '0.79' },
  { id: 'q7', a: '1.2', b: '0.9' },
  { id: 'q8', a: '0.25', b: '0.2' },
  { id: 'q9', a: '0.13', b: '0.31' },
  { id: 'q10', a: '0.9', b: '0.95' },
];

export interface RuleResult {
  rule: Rule;
  answers: Answer[];
  correct: boolean[];
  score: number; // count correct
  pct: number;
  passes: boolean;
}

export interface XRay {
  items: Item[];
  truth: Answer[];
  results: RuleResult[];
  blindSpots: RuleResult[]; // wrong rules that pass
  /** for each item, the wrong rules that get it right (the item "masks" them) */
  masks: RuleId[][];
  /** pairs of wrong rules that no item tells apart */
  twins: [RuleId, RuleId][];
  pass: number;
}

export function xray(items: Item[], pass = DEFAULT_PASS): XRay {
  const truth = items.map(trueAnswer);
  const results = RULES.map((rule) => {
    const answers = items.map((it) => ruleAnswer(rule, it));
    const correct = answers.map((a, i) => a === truth[i]);
    const score = correct.filter(Boolean).length;
    const pct = items.length ? score / items.length : 0;
    return { rule, answers, correct, score, pct, passes: items.length > 0 && pct >= pass - 1e-9 };
  });
  const blindSpots = results.filter((r) => r.rule.id !== 'expert' && r.passes);
  const masks = items.map((_, i) => results.filter((r) => r.rule.id !== 'expert' && r.correct[i]).map((r) => r.rule.id));
  const twins: [RuleId, RuleId][] = [];
  const wrong = results.filter((r) => r.rule.id !== 'expert');
  for (let i = 0; i < wrong.length; i++)
    for (let j = i + 1; j < wrong.length; j++)
      if (wrong[i].answers.every((a, k) => a === wrong[j].answers[k])) twins.push([wrong[i].rule.id, wrong[j].rule.id]);
  return { items, truth, results, blindSpots, masks, twins, pass };
}

/** What kind of comparison an item is, in teacher words. */
export function itemKind(item: Item): string {
  const A = parseDecimal(item.a)!;
  const B = parseDecimal(item.b)!;
  if (A.whole !== B.whole) return 'Different whole numbers';
  const t = trueAnswer(item);
  if (t === 'equal') return 'Equal values, different lengths';
  const la = A.frac.length;
  const lb = B.frac.length;
  const n = Math.max(la, lb);
  const pa = A.frac.padEnd(n, '0');
  const pb = B.frac.padEnd(n, '0');
  if (pa.slice(0, 2) === pb.slice(0, 2)) return 'Differs past the hundredths';
  if ((A.frac[0] === '0') !== (B.frac[0] === '0')) return 'Zero in the tenths';
  if (la === lb) return 'Same length';
  const longerIsLarger = (la > lb) === (t === 'a');
  return longerIsLarger ? 'Longer one is larger' : 'Shorter one is larger';
}

/** A pool of candidate items built from a small grammar, deterministic. */
export function itemPool(seed = 7, size = 360): Item[] {
  const rnd = mulberry32(seed);
  const digit = (min = 0) => String(min + Math.floor(rnd() * (10 - min)));
  const frac = (n: number, noLeadingZero = true) => {
    let s = digit(noLeadingZero ? 1 : 0);
    for (let i = 1; i < n; i++) s += digit(i === n - 1 ? 1 : 0);
    return s;
  };
  const out: Item[] = [];
  const seen = new Set<string>();
  const add = (a: string, b: string) => {
    if (a === b) return;
    const key = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push(rnd() < 0.5 ? { id: `p${out.length}`, a, b } : { id: `p${out.length}`, a: b, b: a });
  };
  let guard = 0;
  while (out.length < size && guard++ < size * 20) {
    const kind = Math.floor(rnd() * 7);
    if (kind === 0) {
      // shorter one is larger: 0.4 vs 0.35
      const s = frac(1);
      const t = String(Math.max(1, Number(s) - 1)) + digit(1);
      add(`0.${s}`, `0.${t}`);
    } else if (kind === 1) {
      // same length
      const n = 1 + Math.floor(rnd() * 2);
      add(`0.${frac(n)}`, `0.${frac(n)}`);
    } else if (kind === 2) {
      // zero in the tenths
      add(`0.0${digit(1)}`, `0.${frac(1 + Math.floor(rnd() * 2))}`);
    } else if (kind === 3) {
      // differs past the hundredths
      const h = frac(2);
      add(`0.${h}`, `0.${h}${digit(1)}`);
    } else if (kind === 4) {
      // equal values, different lengths
      const s = frac(1);
      add(`0.${s}`, `0.${s}0`);
    } else if (kind === 5) {
      // differs past the hundredths, shorter one is larger: 0.457 vs 0.4508
      const h = frac(2);
      const d = 2 + Math.floor(rnd() * 8);
      add(`0.${h}${d}`, `0.${h}${Math.floor(rnd() * d)}${digit(1)}`);
    } else {
      // longer one is larger
      const s = frac(1);
      add(`0.${s}`, `0.${s}${digit(1)}`);
    }
  }
  return out;
}

export interface Swap {
  index: number;
  removed: Item;
  added: Item;
}

export interface Repair {
  before: XRay;
  after: XRay;
  items: Item[];
  swaps: Swap[];
  done: boolean; // every wrong rule fails and every pair is told apart
}

/** How many right answers each passing wrong rule must lose before it fails, summed. */
function excess(x: XRay): number {
  const n = x.items.length;
  const maxFail = Math.ceil(x.pass * n - 1e-9) - 1;
  return x.results.reduce((s, r) => (r.rule.id === 'expert' ? s : s + Math.max(0, r.score - maxFail)), 0);
}

function objective(x: XRay): [number, number] {
  return [-excess(x), -x.twins.length];
}

function better(a: [number, number], b: [number, number]) {
  return a[0] !== b[0] ? a[0] > b[0] : a[1] > b[1];
}

/**
 * Greedy repair at the same quiz length: swap one item at a time for the
 * candidate that makes the most wrong rules fail, then tells the most rule
 * pairs apart. Stops when every wrong rule fails and no two rules are twins.
 */
export function repair(items: Item[], pass = DEFAULT_PASS, pool = itemPool(), maxSwaps = 8): Repair {
  const before = xray(items, pass);
  let current = items.slice();
  let cur = before;
  const swaps: Swap[] = [];
  const used = new Set(current.map((i) => `${i.a}|${i.b}`));
  const goal = () => cur.blindSpots.length === 0 && cur.twins.length === 0;
  while (!goal() && swaps.length < maxSwaps) {
    let best: { idx: number; cand: Item; x: XRay; obj: [number, number]; masked: number; size: number } | null = null;
    const touched = new Set(swaps.map((s) => s.index));
    for (let idx = 0; idx < current.length; idx++) {
      if (touched.has(idx)) continue;
      const masked = cur.masks[idx].length;
      for (const cand of pool) {
        if (used.has(`${cand.a}|${cand.b}`)) continue;
        const trial = current.slice();
        trial[idx] = cand;
        const x = xray(trial, pass);
        const obj = objective(x);
        const size = cand.a.length + cand.b.length;
        const same = best && obj[0] === best.obj[0] && obj[1] === best.obj[1];
        if (
          !best ||
          better(obj, best.obj) ||
          (same && masked > best.masked) ||
          (same && masked === best.masked && size < best.size)
        ) {
          best = { idx, cand, x, obj, masked, size };
        }
      }
    }
    if (!best || !better(best.obj, objective(cur))) break;
    const added = { ...best.cand, id: `r${swaps.length + 1}` };
    swaps.push({ index: best.idx, removed: current[best.idx], added });
    current[best.idx] = added;
    used.add(`${added.a}|${added.b}`);
    cur = xray(current, pass);
  }
  return { before, after: cur, items: current, swaps, done: goal() };
}

export const WRONG_IDS = WRONG_RULES.map((r) => r.id);
