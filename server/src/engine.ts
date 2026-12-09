import { randomBytes, randomUUID } from "node:crypto";
import { pickQuestion, type Question } from "./questions.js";
import * as P from "./protocol.js";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no I, O, 0, 1
const HOST_GRACE_MS = 20_000;
const ROOM_IDLE_MS = 30 * 60_000;
const REAP_INTERVAL_MS = 60_000;

interface Player {
  id: string;
  token: string;
  name: string;
  socketId: string | null;
  connected: boolean;
  score: number;
  joinedAt: number;
}

interface Submission {
  text: string;
}

interface PoolEntry {
  id: string;
  authorId: string;
  text: string;
}

interface RoundState {
  number: number;
  question: Question;
  /** playerId -> submission. Presence here means "already submitted". */
  answers: Map<string, Submission>;
  /** Shuffled, author-free order. Empty until the guessing phase. */
  pool: PoolEntry[];
  /** guesserId -> (answerId -> playerId) */
  guesses: Map<string, Map<string, string>>;
  locked: Set<string>;
  deadline: number;
  roundPoints: Map<string, number>;
  scored: boolean;
}

export interface Room {
  code: string;
  hostId: string;
  players: Map<string, Player>;
  order: string[];
  phase: P.Phase;
  config: P.RoomConfig;
  round: RoundState | null;
  usedQuestionIds: Set<string>;
  notice: string | null;
  timer: NodeJS.Timeout | null;
  hostGrace: NodeJS.Timeout | null;
  winnerIds: string[];
  lastActivity: number;
}

export interface EngineDefaults {
  answerSeconds: number;
  guessSeconds: number;
}

export class GameEngine {
  private rooms = new Map<string, Room>();
  private bySocket = new Map<string, { code: string; playerId: string }>();

  constructor(
    private readonly send: (socketId: string, view: P.View) => void,
    private readonly baseUrl: () => string,
    private readonly defaults: EngineDefaults = {
      answerSeconds: P.DEFAULT_ANSWER_SECONDS,
      guessSeconds: P.DEFAULT_GUESS_SECONDS,
    }
  ) {
    setInterval(() => this.reapIdleRooms(), REAP_INTERVAL_MS).unref?.();
  }

  // ------------------------------------------------------------ lifecycle --

  createRoom(socketId: string, rawName: string): P.Ack<P.Session> {
    const name = sanitizeName(rawName);
    if (!name) return fail("Enter a display name.");

    const code = this.freshCode();
    const player = this.newPlayer(name, socketId);
    const room: Room = {
      code,
      hostId: player.id,
      players: new Map([[player.id, player]]),
      order: [player.id],
      phase: "lobby",
      config: {
        rounds: P.DEFAULT_ROUNDS,
        intensity: "spicy",
        answerSeconds: this.defaults.answerSeconds,
        guessSeconds: this.defaults.guessSeconds,
      },
      round: null,
      usedQuestionIds: new Set(),
      notice: null,
      timer: null,
      hostGrace: null,
      winnerIds: [],
      lastActivity: Date.now(),
    };
    this.rooms.set(code, room);
    this.bySocket.set(socketId, { code, playerId: player.id });
    this.publish(room);
    return ok({ roomCode: code, playerId: player.id, token: player.token });
  }

  joinRoom(socketId: string, rawCode: string, rawName: string): P.Ack<P.Session> {
    const room = this.rooms.get(normalizeCode(rawCode));
    if (!room) return fail("No room with that code.");
    const name = sanitizeName(rawName);
    if (!name) return fail("Enter a display name.");
    if (room.phase !== "lobby") {
      return fail("That game has already started. Ask the host for a rematch invite.");
    }
    if (room.players.size >= P.MAX_PLAYERS) {
      return fail(`That room is full (${P.MAX_PLAYERS} players).`);
    }
    if ([...room.players.values()].some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      return fail("Someone in the room already has that name.");
    }

    const player = this.newPlayer(name, socketId);
    room.players.set(player.id, player);
    room.order.push(player.id);
    this.bySocket.set(socketId, { code: room.code, playerId: player.id });
    this.touch(room);
    this.publish(room);
    return ok({ roomCode: room.code, playerId: player.id, token: player.token });
  }

  /** Reconnect with a stored session: restores seat, answer, guesses and score. */
  resume(socketId: string, session: P.Session): P.Ack<P.Session> {
    const room = this.rooms.get(normalizeCode(session.roomCode ?? ""));
    if (!room) return fail("That room has ended.");
    const player = room.players.get(session.playerId);
    if (!player || player.token !== session.token) return fail("That seat is no longer available.");

    // Drop any stale socket mapping for this player.
    if (player.socketId && player.socketId !== socketId) {
      this.bySocket.delete(player.socketId);
    }
    player.socketId = socketId;
    player.connected = true;
    this.bySocket.set(socketId, { code: room.code, playerId: player.id });

    if (room.hostId === player.id && room.hostGrace) {
      clearTimeout(room.hostGrace);
      room.hostGrace = null;
    }
    this.touch(room);
    this.publish(room);
    return ok({ roomCode: room.code, playerId: player.id, token: player.token });
  }

  disconnect(socketId: string): void {
    const ref = this.bySocket.get(socketId);
    this.bySocket.delete(socketId);
    if (!ref) return;
    const room = this.rooms.get(ref.code);
    if (!room) return;
    const player = room.players.get(ref.playerId);
    if (!player || player.socketId !== socketId) return;

    player.connected = false;
    player.socketId = null;

    if (room.phase === "lobby") {
      // Nothing invested yet: free the seat and the name.
      room.players.delete(player.id);
      room.order = room.order.filter((id) => id !== player.id);
      if (room.players.size === 0) {
        this.destroy(room);
        return;
      }
      if (room.hostId === player.id) this.transferHost(room);
      this.publish(room);
      return;
    }

    if (room.hostId === player.id && !room.hostGrace) {
      room.hostGrace = setTimeout(() => {
        room.hostGrace = null;
        const stillGone = !room.players.get(room.hostId)?.connected;
        if (stillGone) {
          this.transferHost(room);
          this.publish(room);
        }
      }, HOST_GRACE_MS);
    }

    // A disconnect can be the last thing a phase was waiting on.
    this.publish(room);
    if (room.phase === "answering") this.maybeEndAnswering(room);
    else if (room.phase === "guessing") this.maybeEndGuessing(room);
  }

  leaveRoom(socketId: string): P.Ack<null> {
    const ref = this.bySocket.get(socketId);
    if (!ref) return ok(null);
    this.disconnect(socketId);
    const room = this.rooms.get(ref.code);
    const player = room?.players.get(ref.playerId);
    if (room && player) {
      // An explicit leave gives up the seat for good.
      room.players.delete(player.id);
      room.order = room.order.filter((id) => id !== player.id);
      if (room.players.size === 0) this.destroy(room);
      else {
        if (room.hostId === player.id) this.transferHost(room);
        this.publish(room);
      }
    }
    return ok(null);
  }

  // ----------------------------------------------------------- host setup --

  updateConfig(socketId: string, patch: { rounds?: number; intensity?: P.Intensity }): P.Ack<null> {
    const ctx = this.context(socketId);
    if ("error" in ctx) return fail(ctx.error);
    const { room, player } = ctx;
    if (room.hostId !== player.id) return fail("Only the host can change the setup.");
    if (room.phase !== "lobby") return fail("The setup is locked once the game starts.");

    if (patch.rounds !== undefined) {
      const rounds = Math.round(patch.rounds);
      if (!Number.isFinite(rounds) || rounds < 1 || rounds > 15) {
        return fail("Pick between 1 and 15 rounds.");
      }
      room.config.rounds = rounds;
    }
    if (patch.intensity !== undefined) {
      if (patch.intensity !== "mild" && patch.intensity !== "spicy") {
        return fail("Intensity must be mild or spicy.");
      }
      room.config.intensity = patch.intensity;
    }
    this.touch(room);
    this.publish(room);
    return ok(null);
  }

  startGame(socketId: string): P.Ack<null> {
    const ctx = this.context(socketId);
    if ("error" in ctx) return fail(ctx.error);
    const { room, player } = ctx;
    if (room.hostId !== player.id) return fail("Only the host can start the game.");
    if (room.phase !== "lobby") return fail("The game is already running.");
    if (room.players.size < P.MIN_PLAYERS) {
      return fail(`You need at least ${P.MIN_PLAYERS} players.`);
    }
    for (const p of room.players.values()) p.score = 0;
    room.usedQuestionIds.clear();
    room.winnerIds = [];
    this.startAnswering(room, 1, null);
    return ok(null);
  }

  // ------------------------------------------------------------- answering --

  submitAnswer(socketId: string, payload: { text: string }): P.Ack<null> {
    const ctx = this.context(socketId);
    if ("error" in ctx) return fail(ctx.error);
    const { room, player } = ctx;
    if (room.phase !== "answering" || !room.round) return fail("That round has moved on.");
    // Duplicate submissions, including two taps racing the deadline, are refused.
    if (room.round.answers.has(player.id)) return fail("You have already submitted.");

    const text = String(payload.text ?? "").trim().slice(0, P.MAX_ANSWER_LENGTH);
    if (text.length === 0) return fail("Write something to submit.");

    room.round.answers.set(player.id, { text });
    this.touch(room);
    this.publish(room);
    this.maybeEndAnswering(room);
    return ok(null);
  }

  skipQuestion(socketId: string): P.Ack<null> {
    const ctx = this.context(socketId);
    if ("error" in ctx) return fail(ctx.error);
    const { room, player } = ctx;
    if (room.hostId !== player.id) return fail("Only the host can skip the question.");
    if (room.phase !== "answering" || !room.round) return fail("Nothing to skip right now.");
    if (room.round.answers.size > 0) return fail("Too late to skip -- someone has already answered.");

    this.startAnswering(room, room.round.number, "The host skipped that question.");
    return ok(null);
  }

  private maybeEndAnswering(room: Room): void {
    if (room.phase !== "answering" || !room.round) return;
    const pending = [...room.players.values()].filter(
      (p) => p.connected && !room.round!.answers.has(p.id)
    );
    if (pending.length === 0) this.endAnswering(room);
  }

  private endAnswering(room: Room): void {
    if (room.phase !== "answering" || !room.round) return;
    this.clearTimer(room);
    const round = room.round;

    const real = [...round.answers.entries()].filter(([, a]) => a.text.trim().length > 0);

    if (real.length < 2) {
      if (this.connectedCount(room) < 2) {
        // Nobody to play with yet. Hold the phase instead of burning questions.
        room.notice = "Waiting for at least two players to be connected.";
        round.deadline = Date.now() + 15_000;
        this.arm(room, round.deadline, () => this.endAnswering(room));
        this.publish(room);
        return;
      }
      this.startAnswering(
        room,
        round.number,
        "Fewer than two answers came in, so that question was dropped. Here is a fresh one."
      );
      return;
    }

    round.pool = shuffle(
      real.map(([authorId, a]) => ({ id: randomUUID(), authorId, text: a.text.trim() }))
    );
    room.phase = "guessing";
    room.notice = null;
    round.deadline = Date.now() + room.config.guessSeconds * 1000;
    this.arm(room, round.deadline, () => this.endGuessing(room));
    this.publish(room);
  }

  // -------------------------------------------------------------- guessing --

  setGuess(socketId: string, payload: { answerId: string; playerId: string | null }): P.Ack<null> {
    const ctx = this.context(socketId);
    if ("error" in ctx) return fail(ctx.error);
    const { room, player } = ctx;
    if (room.phase !== "guessing" || !room.round) return fail("Guessing is closed.");
    if (room.round.locked.has(player.id)) return fail("Your guesses are locked in.");

    const entry = room.round.pool.find((a) => a.id === payload.answerId);
    if (!entry) return fail("Unknown answer.");
    if (entry.authorId === player.id) return fail("You cannot guess your own answer.");
    if (payload.playerId !== null && !room.players.has(payload.playerId)) {
      return fail("Unknown player.");
    }

    let mine = room.round.guesses.get(player.id);
    if (!mine) {
      mine = new Map();
      room.round.guesses.set(player.id, mine);
    }
    if (payload.playerId === null) mine.delete(entry.id);
    else mine.set(entry.id, payload.playerId);

    this.touch(room);
    this.publish(room);
    return ok(null);
  }

  lockGuesses(socketId: string): P.Ack<null> {
    const ctx = this.context(socketId);
    if ("error" in ctx) return fail(ctx.error);
    const { room, player } = ctx;
    if (room.phase !== "guessing" || !room.round) return fail("Guessing is closed.");
    if (room.round.locked.has(player.id)) return fail("Already locked in.");

    room.round.locked.add(player.id);
    this.touch(room);
    this.publish(room);
    this.maybeEndGuessing(room);
    return ok(null);
  }

  private maybeEndGuessing(room: Room): void {
    if (room.phase !== "guessing" || !room.round) return;
    const pending = [...room.players.values()].filter(
      (p) => p.connected && !room.round!.locked.has(p.id)
    );
    if (pending.length === 0) this.endGuessing(room);
  }

  /**
   * Guesses are frozen and the answers stay anonymous: the group talks it out
   * until the host reveals. No timer -- discussion takes as long as it takes.
   */
  private endGuessing(room: Room): void {
    if (room.phase !== "guessing" || !room.round) return;
    this.clearTimer(room);
    room.phase = "discussion";
    room.notice = null;
    this.publish(room);
  }

  revealAnswers(socketId: string): P.Ack<null> {
    const ctx = this.context(socketId);
    if ("error" in ctx) return fail(ctx.error);
    const { room, player } = ctx;
    if (room.hostId !== player.id) return fail("Only the host can reveal the answers.");
    if (room.phase !== "discussion" || !room.round) return fail("Nothing to reveal right now.");

    this.score(room);
    room.phase = "reveal";
    room.notice = null;
    this.touch(room);
    this.publish(room);
    return ok(null);
  }

  /** One point per correct guess. Idempotent: never awards twice. */
  private score(room: Room): void {
    const round = room.round;
    if (!round || round.scored) return;
    round.scored = true;

    for (const player of room.players.values()) {
      let points = 0;
      const mine = round.guesses.get(player.id);
      if (mine) {
        for (const answer of round.pool) {
          if (answer.authorId === player.id) continue;
          if (mine.get(answer.id) === answer.authorId) points += 1;
        }
      }
      round.roundPoints.set(player.id, points);
      player.score += points;
    }
  }

  // ----------------------------------------------------------- round flow --

  nextRound(socketId: string): P.Ack<null> {
    const ctx = this.context(socketId);
    if ("error" in ctx) return fail(ctx.error);
    const { room, player } = ctx;
    if (room.hostId !== player.id) return fail("Only the host can advance the round.");
    if (room.phase !== "reveal" || !room.round) return fail("Nothing to advance.");

    if (room.round.number >= room.config.rounds) this.finish(room);
    else this.startAnswering(room, room.round.number + 1, null);
    return ok(null);
  }

  rematch(socketId: string): P.Ack<null> {
    const ctx = this.context(socketId);
    if ("error" in ctx) return fail(ctx.error);
    const { room, player } = ctx;
    if (room.hostId !== player.id) return fail("Only the host can start a rematch.");
    if (room.phase !== "gameover") return fail("Finish this game first.");

    this.clearTimer(room);
    for (const p of room.players.values()) p.score = 0;
    room.usedQuestionIds.clear();
    room.round = null;
    room.winnerIds = [];
    room.phase = "lobby";
    room.notice = "Rematch! Same group, fresh questions.";
    this.touch(room);
    this.publish(room);
    return ok(null);
  }

  private startAnswering(room: Room, roundNumber: number, notice: string | null): void {
    const question = pickQuestion(room.config.intensity, room.usedQuestionIds);
    room.usedQuestionIds.add(question.id);
    room.phase = "answering";
    room.round = {
      number: roundNumber,
      question,
      answers: new Map(),
      pool: [],
      guesses: new Map(),
      locked: new Set(),
      deadline: Date.now() + room.config.answerSeconds * 1000,
      roundPoints: new Map(),
      scored: false,
    };
    room.notice = notice;
    this.touch(room);
    this.arm(room, room.round.deadline, () => this.endAnswering(room));
    this.publish(room);
  }

  private finish(room: Room): void {
    this.clearTimer(room);
    const best = Math.max(0, ...[...room.players.values()].map((p) => p.score));
    room.winnerIds = [...room.players.values()].filter((p) => p.score === best).map((p) => p.id);
    room.phase = "gameover";
    room.notice = null;
    this.touch(room);
    this.publish(room);
  }

  // --------------------------------------------------------------- views ----

  publish(room: Room): void {
    for (const player of room.players.values()) {
      if (player.socketId) this.send(player.socketId, this.buildView(room, player.id));
    }
  }

  viewFor(socketId: string): P.View | null {
    const ctx = this.context(socketId);
    if ("error" in ctx) return null;
    return this.buildView(ctx.room, ctx.player.id);
  }

  /**
   * Builds the slice of room state that this one player is allowed to see in
   * the current phase. Author mappings only ever appear in the reveal view.
   */
  private buildView(room: Room, playerId: string): P.View {
    const me = room.players.get(playerId)!;
    const base: P.BaseView = {
      roomCode: room.code,
      joinUrl: `${this.baseUrl()}/?room=${room.code}`,
      you: { id: me.id, name: me.name, isHost: room.hostId === me.id },
      roster: room.order
        .map((id) => room.players.get(id))
        .filter((p): p is Player => Boolean(p))
        .map((p) => ({
          id: p.id,
          name: p.name,
          connected: p.connected,
          isHost: room.hostId === p.id,
          score: p.score,
        })),
      config: { ...room.config },
      roundNumber: room.round?.number ?? 0,
      totalRounds: room.config.rounds,
      notice: room.notice,
    };

    if (room.phase === "lobby" || !room.round) {
      return {
        ...base,
        phase: "lobby",
        canStart: room.hostId === me.id && room.players.size >= P.MIN_PLAYERS,
      };
    }

    const round = room.round;

    if (room.phase === "answering") {
      const mine = round.answers.get(me.id);
      return {
        ...base,
        phase: "answering",
        question: round.question.text,
        deadline: round.deadline,
        submittedCount: round.answers.size,
        expectedCount: room.players.size,
        youSubmitted: Boolean(mine),
        yourAnswer: mine ? mine.text : null,
        canSkipQuestion: room.hostId === me.id && round.answers.size === 0,
      };
    }

    if (room.phase === "guessing") {
      const mine = round.guesses.get(me.id) ?? new Map<string, string>();
      return {
        ...base,
        phase: "guessing",
        question: round.question.text,
        deadline: round.deadline,
        answers: round.pool.map((a) => ({
          id: a.id,
          text: a.text,
          mine: a.authorId === me.id,
        })),
        candidates: base.roster.map((r) => ({ id: r.id, name: r.name })),
        yourGuesses: Object.fromEntries(mine),
        youLocked: round.locked.has(me.id),
        lockedCount: round.locked.size,
        expectedCount: room.players.size,
      };
    }

    if (room.phase === "discussion") {
      const mine = round.guesses.get(me.id) ?? new Map<string, string>();
      return {
        ...base,
        phase: "discussion",
        question: round.question.text,
        answers: round.pool.map((a) => ({
          id: a.id,
          text: a.text,
          mine: a.authorId === me.id,
        })),
        candidates: base.roster.map((r) => ({ id: r.id, name: r.name })),
        yourGuesses: Object.fromEntries(mine),
      };
    }

    const scores: P.ScoreRow[] = base.roster
      .map((r) => ({
        id: r.id,
        name: r.name,
        connected: r.connected,
        roundPoints: round.roundPoints.get(r.id) ?? 0,
        total: r.score,
      }))
      .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));

    if (room.phase === "reveal") {
      const myGuesses = round.guesses.get(me.id) ?? new Map<string, string>();
      return {
        ...base,
        phase: "reveal",
        question: round.question.text,
        answers: round.pool.map((a) => {
          let correctGuessCount = 0;
          let guesserCount = 0;
          for (const p of room.players.values()) {
            if (p.id === a.authorId) continue;
            guesserCount += 1;
            if (round.guesses.get(p.id)?.get(a.id) === a.authorId) correctGuessCount += 1;
          }
          const guessedId = a.authorId === me.id ? null : myGuesses.get(a.id) ?? null;
          return {
            id: a.id,
            text: a.text,
            authorId: a.authorId,
            authorName: room.players.get(a.authorId)?.name ?? "(left)",
            mine: a.authorId === me.id,
            correctGuessCount,
            guesserCount,
            yourGuessPlayerId: guessedId,
            yourGuessName: guessedId ? room.players.get(guessedId)?.name ?? "(left)" : null,
            yourGuessCorrect: guessedId === null ? null : guessedId === a.authorId,
          };
        }),
        scores,
        isFinalRound: round.number >= room.config.rounds,
      };
    }

    return {
      ...base,
      phase: "gameover",
      scores,
      winnerIds: room.winnerIds,
      winnerNames: room.winnerIds.map((id) => room.players.get(id)?.name ?? "(left)"),
    };
  }

  // -------------------------------------------------------------- helpers --

  private context(
    socketId: string
  ): { room: Room; player: Player } | { error: string } {
    const ref = this.bySocket.get(socketId);
    if (!ref) return { error: "You are not in a room." };
    const room = this.rooms.get(ref.code);
    if (!room) return { error: "That room has ended." };
    const player = room.players.get(ref.playerId);
    if (!player) return { error: "You are no longer in that room." };
    return { room, player };
  }

  private newPlayer(name: string, socketId: string): Player {
    return {
      id: randomUUID(),
      token: randomBytes(24).toString("base64url"),
      name,
      socketId,
      connected: true,
      score: 0,
      joinedAt: Date.now(),
    };
  }

  private transferHost(room: Room): void {
    const next =
      room.order.map((id) => room.players.get(id)).find((p) => p?.connected) ??
      room.order.map((id) => room.players.get(id)).find(Boolean);
    if (next) {
      room.hostId = next.id;
      room.notice = `${next.name} is the host now.`;
    }
  }

  private connectedCount(room: Room): number {
    return [...room.players.values()].filter((p) => p.connected).length;
  }

  private arm(room: Room, at: number, fn: () => void): void {
    this.clearTimer(room);
    room.timer = setTimeout(fn, Math.max(0, at - Date.now()));
  }

  private clearTimer(room: Room): void {
    if (room.timer) {
      clearTimeout(room.timer);
      room.timer = null;
    }
  }

  private destroy(room: Room): void {
    this.clearTimer(room);
    if (room.hostGrace) clearTimeout(room.hostGrace);
    this.rooms.delete(room.code);
  }

  private touch(room: Room): void {
    room.lastActivity = Date.now();
  }

  private reapIdleRooms(): void {
    const now = Date.now();
    for (const room of [...this.rooms.values()]) {
      const idle = now - room.lastActivity > ROOM_IDLE_MS;
      const empty = this.connectedCount(room) === 0;
      if (idle && empty) this.destroy(room);
    }
  }

  private freshCode(): string {
    for (let attempt = 0; attempt < 500; attempt += 1) {
      let code = "";
      for (let i = 0; i < 4; i += 1) {
        code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    return randomBytes(4).toString("hex").toUpperCase();
  }

  get roomCount(): number {
    return this.rooms.size;
  }
}

function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function sanitizeName(raw: string): string {
  return String(raw ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, P.MAX_NAME_LENGTH);
}

function normalizeCode(raw: string): string {
  return String(raw ?? "").trim().toUpperCase();
}

function ok<T>(data: T): P.Ack<T> {
  return { ok: true, data };
}

function fail(error: string): P.Ack<never> {
  return { ok: false, error };
}
