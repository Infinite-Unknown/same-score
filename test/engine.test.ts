import { describe, expect, it } from 'vitest';
import { RULE_BY_ID, ruleAnswer, trueAnswer, validItem, normalise } from '../src/engine/rules';
import { SAMPLE_QUIZ, xray, repair, itemPool, itemKind } from '../src/engine/quiz';
import { buildTable, startSession, answerSession, sessionNext } from '../src/engine/diagnose';
import { evaluateSync, learnerAnswer } from '../src/engine/simulate';
import { mulberry32 } from '../src/engine/rng';

const it2 = (a: string, b: string) => ({ id: 'x', a, b });

describe('rules', () => {
  it('expert compares by place value', () => {
    expect(trueAnswer(it2('0.4', '0.35'))).toBe('a');
    expect(trueAnswer(it2('0.4', '0.40'))).toBe('equal');
    expect(trueAnswer(it2('1.2', '0.95'))).toBe('a');
  });
  it('documented examples from the decimal misconception literature', () => {
    expect(ruleAnswer(RULE_BY_ID.whole, it2('0.4', '0.35'))).toBe('b');
    expect(ruleAnswer(RULE_BY_ID.whole, it2('0.021', '0.21'))).toBe('a');
    expect(ruleAnswer(RULE_BY_ID.zero, it2('0.21', '0.0021'))).toBe('a');
    expect(ruleAnswer(RULE_BY_ID.zero, it2('0.43', '0.5'))).toBe('a');
    expect(ruleAnswer(RULE_BY_ID.reverse, it2('0.35', '0.41'))).toBe('a');
    expect(ruleAnswer(RULE_BY_ID.denominator, it2('0.4', '0.83'))).toBe('a');
    expect(ruleAnswer(RULE_BY_ID.reciprocal, it2('0.3', '0.4'))).toBe('a');
    expect(ruleAnswer(RULE_BY_ID.reciprocal, it2('0.12', '0.3456'))).toBe('a');
    expect(ruleAnswer(RULE_BY_ID.money, it2('4.45', '4.4502'))).toBe('equal');
  });
  it('validates input', () => {
    expect(validItem('0.4', 'abc')).not.toBeNull();
    expect(validItem('.4', '0.4')).not.toBeNull();
    expect(normalise('.40')).toBe('0.40');
  });
});

describe('quiz x-ray and repair', () => {
  it('the sample quiz is blind to some wrong rules', () => {
    const x = xray(SAMPLE_QUIZ);
    expect(x.results[0].score).toBe(10);
    expect(x.blindSpots.length).toBeGreaterThan(0);
  });
  it('repair removes every blind spot without changing the length', () => {
    const r = repair(SAMPLE_QUIZ);
    expect(r.items.length).toBe(SAMPLE_QUIZ.length);
    expect(r.after.blindSpots.length).toBe(0);
    expect(r.after.results[0].score).toBe(SAMPLE_QUIZ.length);
  });
  it('pool items are valid and classified', () => {
    for (const p of itemPool()) {
      expect(validItem(p.a, p.b)).toBeNull();
      expect(itemKind(p)).toBeTypeOf('string');
    }
  });
});

describe('diagnostic', () => {
  it('names a noiseless whole-number thinker', () => {
    const t = buildTable(itemPool(11, 120));
    let s = startSession();
    while (!s.done) {
      const i = sessionNext(s, t);
      s = answerSession(s, i, ruleAnswer(RULE_BY_ID.whole, t.items[i]), t);
    }
    expect(s.verdict).toBe('whole');
  });
  it('evaluation is reproducible for a seed', () => {
    const t = buildTable(itemPool(11, 120));
    const cfg = { seed: 42, perRule: 20, slip: 0.1, quiz: SAMPLE_QUIZ, repaired: repair(SAMPLE_QUIZ).items, pass: 0.7 };
    const a = evaluateSync(cfg, t);
    const b = evaluateSync(cfg, t);
    expect(a.accuracy).toBe(b.accuracy);
    expect(a.accuracy).toBeGreaterThan(0.7);
  });
  it('slips happen at roughly the set rate', () => {
    const rnd = mulberry32(1);
    let wrong = 0;
    for (let i = 0; i < 2000; i++) if (learnerAnswer({ rules: ['expert'], slip: 0.2 }, it2('0.4', '0.35'), rnd) !== 'a') wrong++;
    expect(wrong / 2000).toBeGreaterThan(0.15);
    expect(wrong / 2000).toBeLessThan(0.25);
  });
});
