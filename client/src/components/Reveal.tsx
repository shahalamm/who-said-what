import type { RevealView } from "../protocol";

interface Props {
  view: RevealView;
  onNext: () => void;
  busy: boolean;
}

export function Reveal({ view, onNext, busy }: Props) {
  const myPoints = view.scores.find((s) => s.id === view.you.id)?.roundPoints ?? 0;

  return (
    <div className="screen">
      <div className="phasebar">
        <span className="label">
          Round {view.roundNumber} reveal
        </span>
        <span className="label label--score">
          +{myPoints} {myPoints === 1 ? "point" : "points"}
        </span>
      </div>

      <div className="card card--question card--compact">
        <p className="question question--small">{view.question}</p>
      </div>

      {view.answers.map((a) => (
        <div key={a.id} className="card card--reveal">
          <p className="answertext">&ldquo;{a.text}&rdquo;</p>
          <div className="revealrow">
            <span className="author">
              <span className="avatar avatar--sm">{a.authorName.slice(0, 1).toUpperCase()}</span>
              {a.authorName}
              {a.mine ? <em className="tag tag--you">you</em> : null}
            </span>
            <span className="crowd">
              {a.correctGuessCount}/{a.guesserCount} guessed right
            </span>
          </div>

          {a.mine ? null : a.yourGuessPlayerId ? (
            <p className={`verdict ${a.yourGuessCorrect ? "verdict--good" : "verdict--bad"}`}>
              {a.yourGuessCorrect ? "✓ You said " : "✗ You said "}
              {a.yourGuessName}
            </p>
          ) : (
            <p className="verdict verdict--none">You did not guess this one</p>
          )}
        </div>
      ))}

      <div className="card">
        <span className="label">Scores</span>
        <ul className="scores">
          {view.scores.map((s, i) => (
            <li key={s.id} className="scores__row">
              <span className="rank">{i + 1}</span>
              <span className="scores__name">
                {s.name}
                {s.id === view.you.id ? <em className="tag tag--you">you</em> : null}
                {!s.connected ? <em className="tag tag--away">away</em> : null}
              </span>
              <span className="scores__round">+{s.roundPoints}</span>
              <span className="scores__total">{s.total}</span>
            </li>
          ))}
        </ul>
      </div>

      {view.you.isHost ? (
        <button className="btn btn--go btn--block" disabled={busy} onClick={onNext}>
          {view.isFinalRound ? "See the final results" : `Start round ${view.roundNumber + 1}`}
        </button>
      ) : (
        <p className="waiting">Waiting for the host to continue...</p>
      )}
    </div>
  );
}
