import { RULES } from '../engine/rules';

export function PlanView() {
  return (
    <div className="plan view-enter">
      <section className="plan-top">
        <h1>Seven ways to compare decimals, and only one of them is right.</h1>
        <p>
          A quiz counts right answers. It cannot see the rule that produced them, and several wrong rules produce right answers on most
          ordinary questions. That is how a student can keep a good grade while the misunderstanding underneath survives into the next year.
        </p>
        <p>
          Each card is a wrong rule described in published research on how students compare decimals (sources below). In Same Score each rule is a small, simplified program, so the app can
          ask it any question and know exactly what it will answer. That is what makes the quiz X-ray, the repair and the diagnostic possible
          without guessing.
        </p>
      </section>

      <div className="rule-cards">
        {RULES.map((r) => (
          <article key={r.id} className="panel rule-card" data-callout={`card-${r.id}`}>
            <span className={`chip ${r.id === 'expert' ? 'chip-exposed' : r.family === 'Apparent expert' ? 'chip-masked' : 'chip-blind'}`}>{r.family}</span>
            <h2 className="rule-name">{r.name}</h2>
            <p className="belief">"{r.belief}"</p>
            <p className="ex">{r.example}</p>
            <p className="why">{r.why}</p>
          </article>
        ))}
      </div>

      <section className="panel col-6" data-callout="how">
        <div className="panel-head"><h2>How it works</h2></div>
        <div className="panel-body">
          <ol className="steps">
            <li><div><strong>Rules as programs</strong><span>Each wrong rule answers every comparison the way a student holding it would.</span></div></li>
            <li><div><strong>Quiz X-ray</strong><span>Every rule sits the quiz. A wrong rule that reaches the pass mark is a blind spot of the quiz.</span></div></li>
            <li><div><strong>Repair</strong><span>Swap one question at a time for the one that takes the most right answers away from the passing wrong rules, until all of them fail and no two rules answer alike. The quiz keeps its length.</span></div></li>
            <li><div><strong>Diagnose</strong><span>A probability for each rule, updated after every answer, allowing for careless slips. The next question is the one expected to separate the rules most. It stops at 90% or after 10 questions, and says so when no single rule fits.</span></div></li>
            <li><div><strong>Evaluate</strong><span>Seeded simulated students with a known rule sit the diagnostic, so its accuracy can be measured, not claimed.</span></div></li>
          </ol>
        </div>
      </section>

      <section className="panel col-6" data-callout="pilot">
        <div className="panel-head"><h2>Next: a classroom pilot</h2><span className="meta">Planned, not yet run</span></div>
        <div className="panel-body">
          <ol className="steps">
            <li><div><strong>Before</strong><span>Two or three classes aged 10 to 13 sit their usual decimals quiz and the diagnostic in the same lesson.</span></div></li>
            <li><div><strong>Compare</strong><span>How many students pass the usual quiz while the diagnostic names a wrong rule? That is the real-world size of the blind spot.</span></div></li>
            <li><div><strong>Teach</strong><span>Students grouped by rule get the matching number-line lesson. A second group keeps normal revision.</span></div></li>
            <li><div><strong>After</strong><span>Both groups sit a fresh diagnostic two weeks later. Measure the share now comparing by place value, and what teachers changed in their own quizzes.</span></div></li>
            <li><div><strong>Safeguards</strong><span>Consent from school and parents, no names stored, everything stays in the browser.</span></div></li>
          </ol>
        </div>
      </section>

      <section className="panel col-6" data-callout="roadmap">
        <div className="panel-head"><h2>Roadmap</h2></div>
        <div className="panel-body">
          <ol className="steps">
            <li><div><strong>Two-tier questions</strong><span>After each answer, the student picks a reason. The evaluation measures how much faster and surer that makes the diagnosis.</span></div></li>
            <li><div><strong>Class view</strong><span>Paste a class's answer sheet and see which rules are in the room, with suggested groups.</span></div></li>
            <li><div><strong>More topics on the same engine</strong><span>Fraction comparison, negative numbers, multi-digit subtraction: any topic where wrong rules are well documented.</span></div></li>
          </ol>
        </div>
      </section>

      <section className="panel col-6" data-callout="sources">
        <div className="panel-head"><h2>Sources for the rules</h2></div>
        <div className="panel-body">
          <ul className="sources">
            <li>
              V. Steinle and K. Stacey (1998). The incidence of misconceptions of decimal notation amongst students in Grades 5 to 10. Proceedings of MERGA 21, Gold Coast.
              It describes all six wrong rules used here: whole number thinking (its string length and numerator focussed thinking), zero makes small, reverse,
              denominator focussed, reciprocal (same answers as its negative thinking) and money thinking (its truncation to two places).
            </li>
            <li>
              University of Melbourne, Teaching and Learning about Decimals:{' '}
              <a href="https://extranet.education.unimelb.edu.au/SME/TNMY/Decimals/Decimals/tests/miscon.htm" target="_blank" rel="noreferrer">misconception descriptions</a>, with the same rule names.
            </li>
            <li>The programs here are simplified models of these descriptions, not the original tests.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
