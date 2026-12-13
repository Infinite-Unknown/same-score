import { type Answer, type Item, type RuleId, RULES, RULE_BY_ID, ruleAnswer, trueAnswer } from './rules';
import { mulberry32 } from './rng';
import { type DiagnoseConfig, type Hypothesis, type Table, DEFAULT_CONFIG, HYPOTHESES, answerSession, sessionNext, startSession } from './diagnose';
import { xray } from './quiz';

const OPTIONS: Answer[] = ['a', 'b', 'equal'];

/** A simulated learner: follows one rule (or switches between two), with careless slips. */
export interface Learner {
  rules: RuleId[]; // one rule, or two for a mixed learner
  slip: number;
}

export function learnerAnswer(l: Learner, item: Item, rnd: () => number): Answer {
  const rule = RULE_BY_ID[l.rules.length === 1 ? l.rules[0] : l.rules[rnd() < 0.5 ? 0 : 1]];
  const intended = ruleAnswer(rule, item);
  if (rnd() >= l.slip) return intended;
  const others = OPTIONS.filter((o) => o !== intended);
  return others[rnd() < 0.5 ? 0 : 1];
}

export interface RunResult {
  verdict: Hypothesis;
  items: number;
}

export function runDiagnostic(l: Learner, t: Table, rnd: () => number, cfg: DiagnoseConfig = DEFAULT_CONFIG): RunResult {
  let s = startSession();
  while (!s.done) {
    const idx = sessionNext(s, t, cfg);
    if (idx < 0) break;
    s = answerSession(s, idx, learnerAnswer(l, t.items[idx], rnd), t, cfg);
  }
  return { verdict: s.verdict ?? 'unclassified', items: s.asked.length };
}

export interface EvalConfig {
  seed: number;
  perRule: number;
  slip: number; // learners' real slip rate (the noise slider)
  quiz: Item[]; // the teacher's quiz, for the baseline
  repaired: Item[]; // the repaired quiz
  pass: number;
}

export interface EvalResult {
  config: EvalConfig;
  confusion: Record<RuleId, Record<Hypothesis, number>>;
  accuracy: number; // single-rule learners named correctly
  meanItems: number;
  mixedUnclassified: number; // share of mixed learners reported as unclassified
  mixedCount: number;
  baseline: { quizFlags: number; repairedFlags: number; diagnosticFlags: number; quizExpertFalse: number };
  curve: { items: number; accuracy: number }[];
  learners: number;
}

function quizScore(items: Item[], l: Learner, rnd: () => number): number {
  let c = 0;
  for (const it of items) if (learnerAnswer(l, it, rnd) === trueAnswer(it)) c++;
  return c / items.length;
}

/** Runs the whole evaluation; yields progress so the UI can animate. */
export function* evaluate(cfg: EvalConfig, t: Table): Generator<number, EvalResult> {
  const rnd = mulberry32(cfg.seed);
  const confusion = {} as Record<RuleId, Record<Hypothesis, number>>;
  for (const r of RULES) {
    confusion[r.id] = {} as Record<Hypothesis, number>;
    for (const h of HYPOTHESES) confusion[r.id][h] = 0;
  }
  let correct = 0;
  let total = 0;
  let items = 0;
  let wrongN = 0;
  let qFlag = 0;
  let rFlag = 0;
  let dFlag = 0;
  let expertN = 0;
  let expertFalse = 0;
  const steps = RULES.length * cfg.perRule;
  let done = 0;
  for (const r of RULES) {
    for (let i = 0; i < cfg.perRule; i++) {
      const l: Learner = { rules: [r.id], slip: cfg.slip };
      const res = runDiagnostic(l, t, rnd);
      confusion[r.id][res.verdict]++;
      if (res.verdict === r.id) correct++;
      total++;
      items += res.items;
      const qs = quizScore(cfg.quiz, l, rnd);
      if (r.id === 'expert') {
        expertN++;
        if (qs < cfg.pass - 1e-9) expertFalse++;
      } else {
        wrongN++;
        if (qs < cfg.pass - 1e-9) qFlag++;
        if (quizScore(cfg.repaired, l, rnd) < cfg.pass - 1e-9) rFlag++;
        if (res.verdict !== 'expert') dFlag++;
      }
      done++;
      if (done % 10 === 0) yield done / (steps * 1.6);
    }
  }
  // mixed learners: switch between two wrong rules item by item
  const wrong = RULES.filter((r) => r.id !== 'expert').map((r) => r.id);
  let mixedU = 0;
  const mixedCount = cfg.perRule;
  for (let i = 0; i < mixedCount; i++) {
    const a = wrong[Math.floor(rnd() * wrong.length)];
    let b = wrong[Math.floor(rnd() * wrong.length)];
    if (b === a) b = wrong[(wrong.indexOf(a) + 1) % wrong.length];
    const res = runDiagnostic({ rules: [a, b], slip: cfg.slip }, t, rnd);
    if (res.verdict === 'unclassified') mixedU++;
  }
  yield 0.7;
  // accuracy against a fixed number of questions (no early stop)
  const curve: { items: number; accuracy: number }[] = [];
  const per = Math.max(10, Math.round(cfg.perRule / 3));
  for (let n = 1; n <= 10; n++) {
    const c: DiagnoseConfig = { ...DEFAULT_CONFIG, threshold: 2, minItems: n, maxItems: n };
    let ok = 0;
    let tot = 0;
    for (const r of RULES) {
      for (let i = 0; i < per; i++) {
        let s = startSession();
        while (!s.done) {
          const idx = sessionNext(s, t, c);
          s = answerSession(s, idx, learnerAnswer({ rules: [r.id], slip: cfg.slip }, t.items[idx], rnd), t, c);
        }
        // at a fixed length, take the leading hypothesis
        let best: Hypothesis = 'unclassified';
        let v = -1;
        for (const h of HYPOTHESES) if (s.posterior[h] > v) { v = s.posterior[h]; best = h; }
        if (best === r.id) ok++;
        tot++;
      }
    }
    curve.push({ items: n, accuracy: ok / tot });
    yield 0.7 + (0.3 * n) / 10;
  }
  return {
    config: cfg,
    confusion,
    accuracy: correct / total,
    meanItems: items / total,
    mixedUnclassified: mixedU / mixedCount,
    mixedCount,
    baseline: {
      quizFlags: qFlag / wrongN,
      repairedFlags: rFlag / wrongN,
      diagnosticFlags: dFlag / wrongN,
      quizExpertFalse: expertFalse / expertN,
    },
    curve,
    learners: total + mixedCount,
  };
}

export function evaluateSync(cfg: EvalConfig, t: Table): EvalResult {
  const g = evaluate(cfg, t);
  for (;;) {
    const r = g.next();
    if (r.done) return r.value;
  }
}

export { xray };
