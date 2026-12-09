import { useCallback, useEffect, useRef, useState } from "react";
import type { Intensity, Session, View } from "./protocol";
import { call, clearSession, loadSession, saveSession, socket } from "./socket";
import { Landing } from "./components/Landing";
import { Lobby } from "./components/Lobby";
import { Answering } from "./components/Answering";
import { Guessing } from "./components/Guessing";
import { Discussion } from "./components/Discussion";
import { Reveal } from "./components/Reveal";
import { GameOver } from "./components/GameOver";

function codeFromUrl(): string {
  const params = new URLSearchParams(window.location.search);
  return (params.get("room") ?? "").toUpperCase().slice(0, 6);
}

export default function App() {
  const [view, setView] = useState<View | null>(null);
  const [online, setOnline] = useState(socket.connected);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resuming, setResuming] = useState<boolean>(() => loadSession() !== null);
  const prefill = useRef(codeFromUrl());

  // ------------------------------------------------------------- transport --
  useEffect(() => {
    const onView = (next: View) => {
      setView(next);
      setResuming(false);
    };
    const onConnect = async () => {
      setOnline(true);
      const session = loadSession();
      if (!session) {
        setResuming(false);
        return;
      }
      const res = await call<Session>("resume", session);
      if (!res.ok) {
        clearSession();
        setView(null);
        setResuming(false);
      }
    };
    const onDisconnect = () => setOnline(false);

    socket.on("view", onView);
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    if (socket.connected) void onConnect();

    return () => {
      socket.off("view", onView);
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
    };
  }, []);

  useEffect(() => {
    if (!error) return;
    const id = setTimeout(() => setError(null), 4000);
    return () => clearTimeout(id);
  }, [error]);

  // --------------------------------------------------------------- actions --
  const act = useCallback(
    async <T,>(event: Parameters<typeof call>[0], payload?: unknown): Promise<T | null> => {
      setBusy(true);
      try {
        const res = await call<T>(event, payload);
        if (!res.ok) {
          setError(res.error);
          return null;
        }
        return res.data;
      } finally {
        setBusy(false);
      }
    },
    []
  );

  const onCreate = async (name: string) => {
    const session = await act<Session>("createRoom", { name });
    if (session) saveSession(session);
  };

  const onJoin = async (roomCode: string, name: string) => {
    const session = await act<Session>("joinRoom", { roomCode, name });
    if (session) saveSession(session);
  };

  const onLeave = async () => {
    await act<null>("leaveRoom");
    clearSession();
    setView(null);
    prefill.current = "";
    window.history.replaceState({}, "", window.location.pathname);
  };

  // ----------------------------------------------------------------- render --
  const banner = !online ? (
    <div className="banner banner--warn">Reconnecting... your seat and score are kept.</div>
  ) : null;

  const toast = error ? <div className="toast">{error}</div> : null;

  let body: JSX.Element;

  if (!view) {
    body = resuming ? (
      <div className="screen screen--center">
        <div className="spinner" />
        <p className="waiting">Getting you back into your room...</p>
      </div>
    ) : (
      <Landing prefillCode={prefill.current} busy={busy} onCreate={onCreate} onJoin={onJoin} />
    );
  } else {
    switch (view.phase) {
      case "lobby":
        body = (
          <Lobby
            view={view}
            onConfig={(patch: { rounds?: number; intensity?: Intensity }) =>
              void act<null>("updateConfig", patch)
            }
            onStart={() => void act<null>("startGame")}
            onLeave={onLeave}
          />
        );
        break;
      case "answering":
        body = (
          <Answering
            view={view}
            busy={busy}
            onSubmit={(text) => void act<null>("submitAnswer", { text })}
            onSkip={() => void act<null>("skipQuestion")}
          />
        );
        break;
      case "guessing":
        body = (
          <Guessing
            view={view}
            busy={busy}
            onGuess={(answerId, playerId) => void act<null>("setGuess", { answerId, playerId })}
            onLock={() => void act<null>("lockGuesses")}
          />
        );
        break;
      case "discussion":
        body = (
          <Discussion view={view} busy={busy} onReveal={() => void act<null>("revealAnswers")} />
        );
        break;
      case "reveal":
        body = <Reveal view={view} busy={busy} onNext={() => void act<null>("nextRound")} />;
        break;
      case "gameover":
        body = (
          <GameOver
            view={view}
            busy={busy}
            onRematch={() => void act<null>("rematch")}
            onLeave={onLeave}
          />
        );
        break;
    }
  }

  return (
    <div className="app">
      {banner}
      {view && view.notice ? <div className="banner banner--note">{view.notice}</div> : null}
      {body}
      {toast}
    </div>
  );
}
