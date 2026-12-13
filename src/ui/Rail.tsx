import { toNumber } from '../engine/rules';

/** The one calibrated number line every decimal in the app is drawn on. */
export function Rail({
  a,
  b,
  height = 30,
  labels = false,
  showValues = false,
  highlight,
}: {
  a: string;
  b: string;
  height?: number;
  labels?: boolean;
  showValues?: boolean;
  highlight?: 'a' | 'b';
}) {
  const va = toNumber(a);
  const vb = toNumber(b);
  const lo = Math.floor(Math.min(va, vb));
  const hi = Math.max(lo + 1, Math.ceil(Math.max(va, vb)));
  const pct = (v: number) => 1 + ((v - lo) / (hi - lo)) * 98;
  const steps = (hi - lo) * 10;
  const ticks = [];
  const tickLabels = [];
  for (let i = 0; i <= steps; i++) {
    const v = lo + i / 10;
    const major = i % 5 === 0;
    ticks.push(
      <line key={i} className={major ? 'tick tick-major' : 'tick'} x1={pct(v)} x2={pct(v)} y1={50 - (major ? 22 : 12)} y2={50 + (major ? 22 : 12)} vectorEffect="non-scaling-stroke" />,
    );
    if (labels && major)
      tickLabels.push(
        <span key={i} className="rail-tick-label" style={{ left: `${pct(v)}%` }}>
          {Number(v.toFixed(1))}
        </span>,
      );
  }
  const same = va === vb;
  return (
    <div className={`rail-wrap${showValues ? ' with-values' : ''}${labels ? ' with-labels' : ''}`} role="img" aria-label={`Number line from ${lo} to ${hi} showing ${a} and ${b}`}>
      {showValues && (
        <div className="rail-values" aria-hidden="true">
          <span className={`rail-val${highlight === 'a' ? ' hl' : ''}`} style={{ left: `${pct(va)}%` }}>{a}</span>
          {!same && <span className={`rail-val${highlight === 'b' ? ' hl' : ''}`} style={{ left: `${pct(vb)}%` }}>{b}</span>}
        </div>
      )}
      <svg className="rail" viewBox="0 0 100 100" preserveAspectRatio="none" style={{ height }} aria-hidden="true">
        <line className="axis" x1={1} x2={99} y1={50} y2={50} vectorEffect="non-scaling-stroke" />
        {ticks}
        <line className={`mark${highlight === 'a' ? ' hl' : ''}`} x1={pct(va)} x2={pct(va)} y1={8} y2={92} vectorEffect="non-scaling-stroke" />
        {!same && <line className={`mark${highlight === 'b' ? ' hl' : ''}`} x1={pct(vb)} x2={pct(vb)} y1={8} y2={92} vectorEffect="non-scaling-stroke" />}
      </svg>
      {labels && <div className="rail-ticks" aria-hidden="true">{tickLabels}</div>}
    </div>
  );
}
