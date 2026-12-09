import type { GuessingView } from "../protocol";
import { Timer } from "./Timer";

interface Props {
  view: GuessingView;
  onGuess: (answerId: string, playerId: string | null) => void;
  onLock: () => void;
  busy: boolean;
}

export function Guessing({ view, onGuess, onLock, busy }: Props) {
  const guessable = view.answers.filter((a) => !a.mine);
  const assigned = guessable.filter((a) => view.yourGuesses[a.id]).length;

  return (
    <div className="screen">
      <div className="phasebar">
        <span className="label">Who said that?</span>
        <Timer deadline={view.deadline} total={view.config.guessSeconds} />
      </div>

      <div className="card card--question card--compact">
        <p className="question question--small">{view.question}</p>
      </div>

      {view.answers.map((answer) => (
        <div key={answer.id} className={`card card--answer ${answer.mine ? "card--own" : ""}`}>
          <p className="answertext">&ldquo;{answer.text}&rdquo;</p>

          {answer.mine ? (
            <span className="tag tag--own">Your answer</span>
          ) : (
            <div className="chips">
              {view.candidates
                .filter((c) => c.id !== view.you.id)
                .map((c) => {
                  const picked = view.yourGuesses[answer.id] === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      className={`chip ${picked ? "chip--on" : ""}`}
                      disabled={view.youLocked || busy}
                      onClick={() => onGuess(answer.id, picked ? null : c.id)}
                    >
                      {c.name}
                    </button>
                  );
                })}
            </div>
          )}
        </div>
      ))}

      {view.youLocked ? (
        <div className="card card--locked">
          <span className="tick">&#10003;</span>
          <div>
            <strong>Guesses locked in.</strong>
            <p className="fineprint">
              {view.lockedCount} of {view.expectedCount} locked in. Waiting for the rest.
            </p>
          </div>
        </div>
      ) : (
        <>
          <button className="btn btn--primary btn--block btn--sticky" disabled={busy} onClick={onLock}>
            Lock in {assigned}/{guessable.length} guesses
          </button>
          <p className="fineprint">
            Unanswered guesses score nothing. Guesses stay private until the reveal.
          </p>
        </>
      )}
    </div>
  );
}
