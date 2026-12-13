# Same Score

**See the rule behind the score.**

![Quiz X-ray: 4 of 6 wrong rules pass this quiz](assets/xray.png)

Two students both score 10 out of 10 on a decimals quiz. One understands place value. The other believes "the digits after the point are a whole number, so 0.35 beats 0.4", and the quiz never noticed. A grade measures how many answers were right. It does not say which rule produced them.

Same Score is a browser tool for teachers that works on that gap, for one topic: comparing decimals. Wrong rules students really hold (documented in maths education research) are written as small programs. The tool runs a quiz past a simulated student for each rule, shows which wrong rules still pass, repairs the quiz, and runs a short adaptive diagnostic that names the rule a real student is using.

## What it does

- **Quiz X-ray.** Shows the grade each simulated student earns on your quiz. On the sample quiz, 4 of the 6 wrong rules pass, three of them with full marks. You can add or delete questions and the report card updates.
- **Repair.** Swaps questions one at a time, each time picking the swap that takes the most right answers away from passing wrong rules. The sample quiz takes 5 swaps to reach "0 of 6": same length, every wrong rule fails, and no two rules give identical answers.
- **Diagnose a student.** One comparison at a time. Each next question is the one expected to separate the remaining rules the most (expected information gain over a Bayesian estimate that allows for careless slips). It stops when one rule passes 90%, or after 10 questions, and it can answer "no single rule fits". The result shows the evidence question by question and a number-line and place-value lesson for that rule.
- **Evaluation.** A seeded experiment inside the app: 960 simulated students (120 per rule, plus 120 who switch between two wrong rules) sit the diagnostic. It shows a confusion matrix, accuracy against number of questions, and a comparison with the original and repaired quiz. A slider sets the careless-slip rate. The same seed gives the same numbers every time.
- **Rules and plan.** Each rule with its belief, an example and why students hold it, how the tool works, a planned classroom pilot and the sources.

Results at the default settings (seed 2026, 10% careless slips): the diagnostic names the right rule for 94% of single-rule students in 4.1 questions on average. The original 10-question quiz fails 34% of wrong-rule students; the repaired quiz 94%; the diagnostic flags 99%. At 25% slips, accuracy falls to 72%. Students who mix two rules are the weak spot: only 29% are flagged as "no single rule".

| Diagnose a student | Evaluation |
|---|---|
| ![Diagnostic result](assets/diagnose-result.png) | ![Evaluation tab](assets/evaluation.png) |

## Limits

- Simulated students are programs, not children. Nothing here has been tried in a classroom yet; a pilot is planned on the Rules and plan tab.
- One topic only: comparing decimals, with seven rules (expert plus six wrong rules).
- Students who switch between rules are classified poorly (29% flagged at 10% slips).

## Run it

Needs Node 22.12 or newer.

```bash
npm install
npm run dev      # http://localhost:4210
npm test         # engine tests (vitest)
npm run build    # static build in dist/
```

Everything runs in the browser. No server, no account, no network calls, no data leaves the page.

## How it is built

- `src/engine/rules.ts` - the rules as functions that answer "which is larger?".
- `src/engine/quiz.ts` - the X-ray (score per rule, blind spots, masked questions), the question pool and the greedy repair.
- `src/engine/diagnose.ts` - the Bayesian estimate and next-question choice.
- `src/engine/simulate.ts` - simulated learners and the evaluation.
- `src/ui/` - React interface.

React 19, TypeScript, Vite, Vitest, lucide icons, Archivo and Public Sans fonts (SIL Open Font License).

## Sources

- K. Stacey and V. Steinle (1998). Refining the classification of students' interpretations of decimal notation. Hiroshima Journal of Mathematics Education, 6, 49-69.
- L. B. Resnick, P. Nesher, F. Leonard, M. Magone, S. Omanson and I. Peled (1989). Conceptual bases of arithmetic errors: the case of decimal fractions. Journal for Research in Mathematics Education, 20(1), 8-27.

## Licence

MIT, see [LICENSE](LICENSE).
