import { useState } from "react";
import type { Intensity, LobbyView } from "../protocol";
import { MAX_PLAYERS, MIN_PLAYERS } from "../protocol";

interface Props {
  view: LobbyView;
  onConfig: (patch: { rounds?: number; intensity?: Intensity }) => void;
  onStart: () => void;
  onLeave: () => void;
}

export function Lobby({ view, onConfig, onStart, onLeave }: Props) {
  const [copied, setCopied] = useState(false);
  const isHost = view.you.isHost;
  const needed = MIN_PLAYERS - view.roster.length;

  async function copyInvite() {
    const text = view.joinUrl;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement("textarea");
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      el.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="screen">
      <div className="card card--code">
        <span className="label">Room code</span>
        <div className="roomcode">{view.roomCode}</div>
        <button className="btn btn--primary btn--block" onClick={copyInvite}>
          {copied ? "Invite link copied" : "Copy invite link"}
        </button>
        <p className="fineprint fineprint--url">{view.joinUrl}</p>
      </div>

      <div className="card">
        <div className="card__head">
          <span className="label">
            Players {view.roster.length}/{MAX_PLAYERS}
          </span>
        </div>
        <ul className="roster">
          {view.roster.map((p) => (
            <li key={p.id} className="roster__row">
              <span className="avatar">{p.name.slice(0, 1).toUpperCase()}</span>
              <span className="roster__name">
                {p.name}
                {p.id === view.you.id ? <em className="tag tag--you">you</em> : null}
                {p.isHost ? <em className="tag tag--host">host</em> : null}
              </span>
              {!p.connected ? <span className="tag tag--away">away</span> : null}
            </li>
          ))}
        </ul>
      </div>

      <div className="card">
        <span className="label">Game setup</span>

        <div className="setup">
          <span className="setup__label">Rounds</span>
          <div className="segmented">
            {[3, 5, 7, 10].map((n) => (
              <button
                key={n}
                type="button"
                className={`seg ${view.config.rounds === n ? "seg--on" : ""}`}
                disabled={!isHost}
                onClick={() => onConfig({ rounds: n })}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <div className="setup">
          <span className="setup__label">Questions</span>
          <div className="segmented">
            {(["mild", "spicy"] as Intensity[]).map((level) => (
              <button
                key={level}
                type="button"
                className={`seg ${view.config.intensity === level ? "seg--on" : ""}`}
                disabled={!isHost}
                onClick={() => onConfig({ intensity: level })}
              >
                {level === "mild" ? "Mild" : "Spicy"}
              </button>
            ))}
          </div>
        </div>

        {!isHost ? (
          <p className="fineprint">Only the host can change the setup.</p>
        ) : null}
      </div>

      {isHost ? (
        <button className="btn btn--go btn--block" disabled={!view.canStart} onClick={onStart}>
          {view.canStart ? "Start game" : `Need ${needed} more player${needed === 1 ? "" : "s"}`}
        </button>
      ) : (
        <p className="waiting">
          {view.roster.length >= MIN_PLAYERS
            ? "Waiting for the host to start..."
            : `Waiting for ${needed} more player${needed === 1 ? "" : "s"}...`}
        </p>
      )}

      <button className="btn btn--quiet btn--block" onClick={onLeave}>
        Leave room
      </button>
    </div>
  );
}
