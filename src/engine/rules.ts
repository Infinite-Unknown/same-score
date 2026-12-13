// Decimal comparison: the expert rule and six documented wrong rules,
// each written as a small function that answers "which is larger?".

export type Answer = 'a' | 'b' | 'equal';

export interface Item {
  id: string;
  a: string; // e.g. "0.35"
  b: string; // e.g. "0.4"
}

export interface Parsed {
  whole: string; // digits before the point, no leading zeros except "0"
  frac: string; // digits after the point, may be ""
}

const DECIMAL_RE = /^\s*(\d{1,3})?\.(\d{1,4})\s*$|^\s*(\d{1,3})\s*$/;

export function parseDecimal(s: string): Parsed | null {
  const m = DECIMAL_RE.exec(s);
  if (!m) return null;
  if (m[3] !== undefined) return { whole: String(Number(m[3])), frac: '' };
  return { whole: String(Number(m[1] ?? '0')), frac: m[2] };
}

export function formatDecimal(p: Parsed): string {
  return p.frac ? `${p.whole}.${p.frac}` : p.whole;
}

/** Normalise user input like ".4" or "0.40 " into "0.4" / "0.40" (trailing zeros kept: they matter). */
export function normalise(s: string): string | null {
  const p = parseDecimal(s);
  return p ? formatDecimal(p) : null;
}

/** Exact numeric value as a number (for drawing on the number line only). */
export function toNumber(s: string): number {
  return Number(s);
}

function cmpInt(x: string, y: string): number {
  // compare non-negative integer strings of any length
  const a = x.replace(/^0+/, '') || '0';
  const b = y.replace(/^0+/, '') || '0';
  if (a.length !== b.length) return a.length > b.length ? 1 : -1;
  return a === b ? 0 : a > b ? 1 : -1;
}

function pick(c: number): Answer {
  return c > 0 ? 'a' : c < 0 ? 'b' : 'equal';
}

export function trueAnswer(item: Item): Answer {
  const A = parseDecimal(item.a)!;
  const B = parseDecimal(item.b)!;
  const w = cmpInt(A.whole, B.whole);
  if (w !== 0) return pick(w);
  const n = Math.max(A.frac.length, B.frac.length);
  return pick(cmpInt(A.frac.padEnd(n, '0'), B.frac.padEnd(n, '0')));
}

export type RuleId = 'expert' | 'whole' | 'zero' | 'reverse' | 'denominator' | 'reciprocal' | 'money';

export interface Rule {
  id: RuleId;
  name: string;
  family: 'Expert' | 'Longer is larger' | 'Shorter is larger' | 'Apparent expert';
  belief: string; // the student's own words
  example: string;
  why: string; // where the rule comes from
  /** compare the fractional parts only; whole parts are equal when this is called */
  compareFrac: (fa: string, fb: string) => number;
}

const len = (s: string) => s.length;
const rev = (s: string) => s.split('').reverse().join('');

export const RULES: Rule[] = [
  {
    id: 'expert',
    name: 'Place value',
    family: 'Expert',
    belief: 'Line the digits up by place value, then compare tenths, then hundredths.',
    example: '0.4 > 0.35, and 0.4 = 0.40',
    why: 'The target understanding.',
    compareFrac: (fa, fb) => {
      const n = Math.max(len(fa), len(fb));
      return cmpInt(fa.padEnd(n, '0'), fb.padEnd(n, '0'));
    },
  },
  {
    id: 'whole',
    name: 'Whole number thinking',
    family: 'Longer is larger',
    belief: 'The digits after the point are a whole number, so 35 beats 4.',
    example: 'says 0.35 > 0.4',
    why: 'Carries whole-number comparison across the decimal point.',
    compareFrac: (fa, fb) => {
      const c = cmpInt(fa, fb);
      if (c !== 0) return c;
      return Math.sign(len(fa) - len(fb));
    },
  },
  {
    id: 'zero',
    name: 'Zero makes small',
    family: 'Longer is larger',
    belief: 'A zero straight after the point makes it small. Otherwise, longer is larger.',
    example: 'says 0.35 > 0.4, but 0.06 < 0.4',
    why: 'Has learned one fact about zero and patched it onto whole number thinking.',
    compareFrac: (fa, fb) => {
      const za = fa[0] === '0';
      const zb = fb[0] === '0';
      if (za !== zb) return za ? -1 : 1;
      const c = cmpInt(fa, fb);
      if (c !== 0) return c;
      return Math.sign(len(fa) - len(fb));
    },
  },
  {
    id: 'reverse',
    name: 'Reverse thinking',
    family: 'Longer is larger',
    belief: 'Place values mirror the whole numbers, so read the digits backwards.',
    example: 'says 0.35 > 0.41 (53 beats 14)',
    why: 'Expects the place-value names to run the same way on both sides of the point.',
    compareFrac: (fa, fb) => {
      const c = cmpInt(rev(fa), rev(fb));
      if (c !== 0) return c;
      return Math.sign(len(fa) - len(fb));
    },
  },
  {
    id: 'denominator',
    name: 'Denominator focused',
    family: 'Shorter is larger',
    belief: 'Tenths are bigger pieces than hundredths, so fewer digits means larger.',
    example: 'says 0.4 > 0.83',
    why: 'Compares the size of the pieces and ignores how many pieces there are.',
    compareFrac: (fa, fb) => {
      if (len(fa) !== len(fb)) return len(fa) < len(fb) ? 1 : -1;
      return cmpInt(fa, fb);
    },
  },
  {
    id: 'reciprocal',
    name: 'Reciprocal thinking',
    family: 'Shorter is larger',
    belief: '0.3 is like one third, and one third is more than one quarter.',
    example: 'says 0.3 > 0.4, and 0.12 > 0.3456',
    why: 'Reads the digits as the bottom of a fraction. (Negative thinking gives the same answers on these items.)',
    compareFrac: (fa, fb) => {
      const za = /^0*$/.test(fa);
      const zb = /^0*$/.test(fb);
      if (za || zb) return za === zb ? 0 : za ? -1 : 1;
      const c = cmpInt(fa, fb);
      if (c !== 0) return -c;
      return Math.sign(len(fb) - len(fa));
    },
  },
  {
    id: 'money',
    name: 'Money thinking',
    family: 'Apparent expert',
    belief: 'Decimals are dollars and cents. Anything past the cents does not count.',
    example: 'says 0.451 = 0.45',
    why: 'Right on almost every school quiz, because most items stop at two places.',
    compareFrac: (fa, fb) => cmpInt(fa.padEnd(2, '0').slice(0, 2), fb.padEnd(2, '0').slice(0, 2)),
  },
];

export const RULE_BY_ID: Record<RuleId, Rule> = Object.fromEntries(RULES.map((r) => [r.id, r])) as Record<RuleId, Rule>;
export const WRONG_RULES = RULES.filter((r) => r.id !== 'expert');

export function ruleAnswer(rule: Rule, item: Item): Answer {
  const A = parseDecimal(item.a)!;
  const B = parseDecimal(item.b)!;
  const w = cmpInt(A.whole, B.whole);
  if (w !== 0) return pick(w); // every rule compares whole parts correctly
  return pick(rule.compareFrac(A.frac, B.frac));
}

export function validItem(a: string, b: string): string | null {
  const A = normalise(a);
  const B = normalise(b);
  if (!A || !B) return 'Use numbers like 0.4 or 2.35 (up to 4 decimal places).';
  if (A === B) return 'The two numbers are written the same way.';
  return null;
}
