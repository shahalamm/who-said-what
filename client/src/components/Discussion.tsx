import type { DiscussionView } from "../protocol";

interface Props {
  view: DiscussionView;
  onReveal: () => void;
  busy: boolean;
}

/**
 * Guesses are in and frozen, authors still secret. This is the arguing phase:
 * it has no timer, and only the host can end it.
 */
export function Discussion({ view, onReveal, busy }: Props) {
  const nameOf = (id: string) => view.candidates.find((c) => c.id === id)?.name ?? "?";

  return (
    <div className="screen">
      <div className="phasebar">
        <span className="label">Round {view.roundNumber} &mdash; discuss</span>
        <span className="label label--score">Guesses locked</span>
      </div>

      <div className="card card--question card--compact">
        <p className="question question--small">{view.question}</p>
      </div>

      <p className="waiting">
        Make your case. Nobody can change their guess now.
      </p>

      {view.answers.map((answer) => (
        <div key={answer.id} className={`card card--answer ${answer.mine ? "card--own" : ""}`}>
          <p className="answertext">&ldquo;{answer.text}&rdquo;</p>
          {answer.mine ? (
            <span className="tag tag--own">Your answer</span>
          ) : view.yourGuesses[answer.id] ? (
            <p className="verdict verdict--none">
              You guessed {nameOf(view.yourGuesses[answer.id])}
            </p>
          ) : (
            <p className="verdict verdict--none">You did not guess this one</p>
          )}
        </div>
      ))}

      {view.you.isHost ? (
        <button className="btn btn--go btn--block btn--sticky" disabled={busy} onClick={onReveal}>
          Reveal the authors
        </button>
      ) : (
        <p className="waiting">Waiting for the host to reveal...</p>
      )}
    </div>
  );
}
