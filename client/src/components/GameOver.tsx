import type { GameOverView } from "../protocol";

interface Props {
  view: GameOverView;
  onRematch: () => void;
  onLeave: () => void;
  busy: boolean;
}

export function GameOver({ view, onRematch, onLeave, busy }: Props) {
  const tied = view.winnerNames.length > 1;
  const youWon = view.winnerIds.includes(view.you.id);

  return (
    <div className="screen">
      <div className="card card--winner">
        <span className="label label--quiet">
          {tied ? "It is a tie" : "Winner"}
        </span>
        <h2 className="winner">{view.winnerNames.join(" & ") || "Nobody"}</h2>
        <p className="fineprint">
          {youWon ? "You read the room better than anyone." : "Better luck in the rematch."}
        </p>
      </div>

      <div className="card">
        <span className="label">Final leaderboard</span>
        <ul className="scores">
          {view.scores.map((s, i) => (
            <li key={s.id} className={`scores__row ${view.winnerIds.includes(s.id) ? "scores__row--win" : ""}`}>
              <span className="rank">{i + 1}</span>
              <span className="scores__name">
                {s.name}
                {s.id === view.you.id ? <em className="tag tag--you">you</em> : null}
              </span>
              <span className="scores__total">{s.total}</span>
            </li>
          ))}
        </ul>
      </div>

      {view.you.isHost ? (
        <button className="btn btn--go btn--block" disabled={busy} onClick={onRematch}>
          Rematch with the same group
        </button>
      ) : (
        <p className="waiting">Waiting for the host to call a rematch...</p>
      )}

      <button className="btn btn--quiet btn--block" onClick={onLeave}>
        Leave room
      </button>
    </div>
  );
}
