import { useCallback, useState } from "react";
import { Link } from "react-router";
import Board from "../components/Board.jsx";
import { applyMove, createInitialState, createState, pitIndex } from "../engine/togyz.js";
import { useSettings } from "../hooks/useSettings.js";
import { useSowingAnimation } from "../hooks/useSowingAnimation.js";
import { useTranslation } from "../hooks/useTranslation.js";

const empty = () => Array(18).fill(0);

// Each step: a small position, the hole to try (or none), and what to point at.
// The texts are in the i18n dictionaries: rules.steps.<id>.title / .text / .done
const STEPS = [
  { id: "board", make: () => createInitialState(), highlight: [] },
  { id: "sowing", make: () => createInitialState(), tryHole: 3 },
  {
    id: "single",
    make: () => {
      const pits = empty();
      pits[pitIndex(0, 5)] = 1;
      pits[pitIndex(0, 2)] = 4;
      pits[pitIndex(1, 4)] = 6;
      return createState({ pits, qazans: [70, 75] });
    },
    tryHole: 5,
  },
  { id: "capture", make: () => createInitialState(), tryHole: 9 },
  {
    id: "tuzdyk",
    make: () => {
      const pits = empty();
      pits[pitIndex(0, 9)] = 3;
      pits[pitIndex(1, 2)] = 2;
      pits[pitIndex(1, 6)] = 5;
      pits[pitIndex(0, 3)] = 4;
      return createState({ pits, qazans: [60, 62] });
    },
    tryHole: 9,
  },
  {
    id: "tuzdykRules",
    make: () => {
      const pits = empty();
      pits[pitIndex(0, 1)] = 3;
      pits[pitIndex(1, 1)] = 3;
      pits[pitIndex(1, 7)] = 2;
      return createState({ pits, qazans: [60, 60], tuzdyk: [pitIndex(1, 4), pitIndex(0, 6)] });
    },
    highlight: [pitIndex(1, 4), pitIndex(0, 6), pitIndex(1, 9), pitIndex(0, 9)],
  },
  {
    id: "end",
    make: () => {
      const pits = empty();
      pits[pitIndex(0, 9)] = 2;
      pits[pitIndex(1, 1)] = 1;
      pits[pitIndex(1, 5)] = 3;
      return createState({ pits, qazans: [80, 76] });
    },
    tryHole: 9,
  },
];

export default function RulesPage() {
  const { t } = useTranslation();
  const { boardTheme } = useSettings();
  const [stepIndex, setStepIndex] = useState(0);
  const [lesson, setLesson] = useState(() => ({ position: STEPS[0].make(), animation: null, done: false, lastMove: null }));

  const step = STEPS[stepIndex];
  const finish = useCallback((id) => setLesson((old) => (old.animation?.id === id ? { ...old, animation: null } : old)), []);
  const frame = useSowingAnimation(lesson.animation, finish);
  const shown = frame.display ?? lesson.position;

  function goTo(index) {
    setStepIndex(index);
    setLesson({ position: STEPS[index].make(), animation: null, done: false, lastMove: null });
  }

  function tryMove(hole) {
    if (lesson.done || lesson.animation) return;
    const before = lesson.position;
    const { state, events, move } = applyMove(before, hole);
    setLesson({
      position: state,
      done: true,
      lastMove: move,
      animation: { id: Date.now(), from: { pits: before.pits, qazans: before.qazans, tuzdyk: before.tuzdyk }, events, player: move.player },
    });
  }

  const legal = step.tryHole && !lesson.done ? [step.tryHole] : [];
  const highlight = step.highlight ?? (step.tryHole && !lesson.done ? [pitIndex(0, step.tryHole)] : []);

  return (
    <section className="page rules">
      <header className="rules__header">
        <h1 className="page__title">{t("rules.title")}</h1>
        <p className="page__lead">{t("rules.lead")}</p>
      </header>

      <ol className="rules__steps" aria-label={t("rules.stepsLabel")}>
        {STEPS.map((item, index) => (
          <li key={item.id}>
            <button
              type="button"
              className={`rules__step ${index === stepIndex ? "is-current" : ""} ${index < stepIndex ? "is-done" : ""}`}
              aria-current={index === stepIndex ? "step" : undefined}
              onClick={() => goTo(index)}
            >
              <span>{index + 1}</span>
              {t(`rules.steps.${item.id}.title`)}
            </button>
          </li>
        ))}
      </ol>

      <div className="rules__lesson">
        <div className="rules__text" aria-live="polite">
          <h2>
            {stepIndex + 1}. {t(`rules.steps.${step.id}.title`)}
          </h2>
          <p>{t(`rules.steps.${step.id}.text`)}</p>
          {step.tryHole && !lesson.done && <p className="rules__try">👉 {t("rules.tryHole", { hole: step.tryHole })}</p>}
          {lesson.done && !lesson.animation && <p className="rules__done">✓ {t(`rules.steps.${step.id}.done`)}</p>}
          <div className="rules__nav">
            <button type="button" className="btn btn--ghost" onClick={() => goTo(stepIndex - 1)} disabled={stepIndex === 0}>
              ← {t("rules.back")}
            </button>
            {step.tryHole && lesson.done && (
              <button type="button" className="btn btn--ghost" onClick={() => goTo(stepIndex)}>
                ↺ {t("rules.again")}
              </button>
            )}
            {stepIndex < STEPS.length - 1 ? (
              <button type="button" className="btn" onClick={() => goTo(stepIndex + 1)}>
                {t("rules.next")} →
              </button>
            ) : (
              <Link to="/play/bot" className="btn">
                {t("rules.play")}
              </Link>
            )}
          </div>
        </div>
        <div className="rules__board">
          <Board
            pits={shown.pits}
            qazans={shown.qazans}
            tuzdyk={shown.tuzdyk}
            turn={lesson.animation ? 0 : lesson.position.turn}
            legalMoves={legal}
            onPlay={tryMove}
            active={frame.active}
            hand={frame.hand}
            lastMove={lesson.animation ? null : lesson.lastMove}
            highlight={highlight}
            names={[t("game.you"), t("rules.opponent")]}
            theme={boardTheme}
          />
        </div>
      </div>
    </section>
  );
}
