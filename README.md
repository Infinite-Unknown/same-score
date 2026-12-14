# Same Score

**See the rule behind the score.**

Live: https://infinite-unknown.github.io/same-score/

Demo video: https://youtu.be/Pi3Oto06bFQ

![Quiz X-ray: 4 of 6 wrong rules pass this quiz](assets/xray.png)

Two students both score 10 out of 10 on a decimals quiz. One understands place value. The other believes "the digits after the point are a whole number, so 0.35 beats 0.4", and the quiz never noticed. A grade measures how many answers were right. It does not say which rule produced them.

Same Score is a browser tool for teachers that works on that gap, for one topic: comparing decimals. Six wrong rules, adapted from a published classification of decimal misconceptions (Steinle and Stacey, 1998), are written as small programs. The programs are simplified models of those descriptions. The tool runs a quiz past a simulated student for each rule, shows which wrong rules still pass, repairs the quiz, and runs a short adaptive diagnostic that names the rule a student is using.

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

The six wrong rules are adapted from the descriptions in Steinle and Stacey (1998). Rule by rule:

| Rule in the app | Where it comes from |
|---|---|
| Whole number thinking | "String length" and "Numerator focussed" thinking (longer is larger) in Steinle and Stacey (1998); "Whole number thinking" on the Melbourne pages |
| Zero makes small | "Zero makes small thinking" in Steinle and Stacey (1998) |
| Reverse thinking | "Reverse thinking" in Steinle and Stacey (1998) |
| Denominator focused | "Denominator focussed thinking" in Steinle and Stacey (1998) |
| Reciprocal thinking | "Reciprocal thinking" in Steinle and Stacey (1998), which notes that "Negative thinking" gives the same answers on comparison tests |
| Money thinking | "Truncation thinking (2dp)", from money and length contexts, in Steinle and Stacey (1998); "Money thinking" on the Melbourne pages |

The programs are simplified models of these descriptions, not the original tests.

- V. Steinle and K. Stacey (1998). The incidence of misconceptions of decimal notation amongst students in Grades 5 to 10. In Teaching Mathematics in New Times, Proceedings of the 21st annual conference of the Mathematics Education Research Group of Australasia (MERGA), Gold Coast. [PDF](https://extranet.education.unimelb.edu.au/SME/TNMY/Decimals/Decimals/backinfo/refs/merga98stst.pdf)
- University of Melbourne, Teaching and Learning about Decimals: [misconception descriptions](https://extranet.education.unimelb.edu.au/SME/TNMY/Decimals/Decimals/tests/miscon.htm).

## Licence

MIT, see [LICENSE](LICENSE).
