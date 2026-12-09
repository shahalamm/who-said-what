import { io, type Socket } from "socket.io-client";
import type { Ack, ClientEvents, ServerEvents, Session } from "./protocol";

const SESSION_KEY = "who-said-that.session";

/**
 * In dev the Vite server proxies /socket.io to the game server, so a
 * same-origin connection works in both dev and production.
 */
export const socket: Socket<ServerEvents, ClientEvents> = io({
  autoConnect: true,
  // Socket.IO's default: connect by HTTP long-polling, then upgrade to a
  // websocket once one is known to work. Slower to reach full speed than
  // forcing websockets, but it connects on restrictive networks (corporate
  // proxies, some mobile carriers) where a websocket upgrade is blocked.
  reconnectionDelay: 400,
  reconnectionDelayMax: 3000,
});

/** Emit with an ack, promisified. Events with no payload pass only the ack. */
export function call<T>(event: keyof ClientEvents, payload?: unknown): Promise<Ack<T>> {
  return new Promise((resolve) => {
    const done = (res: Ack<T>) => resolve(res);
    const timeout = setTimeout(
      () => resolve({ ok: false, error: "The server did not respond. Check your connection." }),
      8000
    );
    const wrapped = (res: Ack<T>) => {
      clearTimeout(timeout);
      done(res);
    };
    if (payload === undefined) (socket as never as { emit: Function }).emit(event, wrapped);
    else (socket as never as { emit: Function }).emit(event, payload, wrapped);
  });
}

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Session>;
    if (!parsed.roomCode || !parsed.playerId || !parsed.token) return null;
    return parsed as Session;
  } catch {
    return null;
  }
}

export function saveSession(session: Session): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    /* private browsing: the seat simply will not survive a refresh */
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}
