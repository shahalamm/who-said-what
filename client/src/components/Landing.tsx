import { useState } from "react";
import { MAX_NAME_LENGTH } from "../protocol";

interface Props {
  prefillCode: string;
  busy: boolean;
  onCreate: (name: string) => void;
  onJoin: (code: string, name: string) => void;
}

export function Landing({ prefillCode, busy, onCreate, onJoin }: Props) {
  const [name, setName] = useState("");
  const [code, setCode] = useState(prefillCode);
  const [mode, setMode] = useState<"join" | "create">(prefillCode ? "join" : "create");

  const trimmed = name.trim();
  const canCreate = trimmed.length > 0 && !busy;
  const canJoin = trimmed.length > 0 && code.trim().length >= 4 && !busy;

  return (
    <div className="screen screen--landing">
      <header className="brand">
        <h1 className="brand__title">Who Said That?</h1>
        <p className="brand__tag">
          Answer in secret. Guess who wrote what. Lose faith in your friends.
        </p>
      </header>

      <div className="card">
        <label className="field">
          <span className="field__label">Your name</span>
          <input
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Sam"
            maxLength={MAX_NAME_LENGTH}
            autoComplete="off"
            autoCapitalize="words"
          />
        </label>

        <div className="tabs">
          <button
            type="button"
            className={`tab ${mode === "create" ? "tab--on" : ""}`}
            onClick={() => setMode("create")}
          >
            New room
          </button>
          <button
            type="button"
            className={`tab ${mode === "join" ? "tab--on" : ""}`}
            onClick={() => setMode("join")}
          >
            Join a room
          </button>
        </div>

        {mode === "join" ? (
          <>
            <label className="field">
              <span className="field__label">Room code</span>
              <input
                className="input input--code"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 6))}
                placeholder="ABCD"
                inputMode="text"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
              />
            </label>
            <button
              className="btn btn--primary btn--block"
              disabled={!canJoin}
              onClick={() => onJoin(code.trim(), trimmed)}
            >
              {busy ? "Joining..." : "Join room"}
            </button>
          </>
        ) : (
          <button
            className="btn btn--primary btn--block"
            disabled={!canCreate}
            onClick={() => onCreate(trimmed)}
          >
            {busy ? "Creating..." : "Create a room"}
          </button>
        )}
      </div>

      <p className="fineprint">
        No signup. Rooms are temporary and vanish when everyone leaves. 3 to 12 players.
      </p>
    </div>
  );
}
