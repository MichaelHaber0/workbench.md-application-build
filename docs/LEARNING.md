# Learning with Workbench

Press “Start learning” on the first screen. The next lesson always starts from the same button.

## How a lesson works

Every lesson has seven steps: understand one idea, watch it, guess, try it, solve a problem, put a typical mistake right, and solve a different problem alone. You always work with real parts on the bench. The simulation decides whether something works, so every wiring that works is accepted.

- **Stuck?** “Hint” gets stronger each time you press it. After the last hint, “Show me one step” helps on. “Why doesn’t it work?” explains the mistake from the readings of the model.
- **Mastered** means that you solved the last problem without hints and with at most one wrong check. With help it counts as practice, and the next problem is another one.
- **I know this already** skips to the last problem. Solving a later lesson alone also counts for the ideas it builds on.
- **Reviews** come after 1, 3, 7 and 30 days. Problems get harder when you solve them alone, and easier when you do not. A mistake that keeps coming back is named, with practice for it.
- **Without a mouse or 3D view**, open “Choose from a list instead”.

You can leave at any time. Your projects stay as they are. “Play freely with this bench” keeps the bench and closes the lesson. Progress stays on this computer.

## Repairs

One hidden thing is broken in the model. Measure, name a suspect, replace it and check. “I suspect” says whether your measurements would allow that cause, never whether it is right. Learn → “Practise with …” hides a fault in a copy of any project that has working parts, also in your own inventions and in imported products you gave working parts.

## What is simplified

The lessons use the same models as the rest of the program. Where a lesson simplifies more than that, its first step says how. [LIMITATIONS.md](LIMITATIONS.md) lists what the models leave out. Lessons with heat, batteries or mains devices are for the screen only.

## Adding a lesson

A lesson is one entry in `COURSES` in `src/content/course.ts`. It holds a bench, a demonstration, a question and three kinds of tasks. A task says what must be true (`want`), gives three hints and one worked solution. The rest follows from that: checking, explaining mistakes, step-by-step help, mastery and reviews. `tests/unit/course.test.ts` then checks by itself that the task fails at the start, that the solution works on every level, that the mistake is explained and can be repaired, and that the question has one right answer.

A repair is one entry in `MYSTERIES` in `src/content/learn.ts`: a device, a story, possible faults and what must work again.
