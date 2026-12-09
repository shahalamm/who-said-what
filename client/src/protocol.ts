// Mirror of server/src/protocol.ts. Types and constants only -- keep the two in step.
/**
 * Wire protocol shared with the client.
 *
 * Nothing in the views below carries an author mapping before the reveal
 * phase. `AnsweringView` and `GuessingView` deliberately have no field that
 * could identify who wrote an answer (beyond `mine`, which only tells a
 * player which answer is their own).
 */

export type Intensity = "mild" | "spicy";
export type Phase = "lobby" | "answering" | "guessing" | "discussion" | "reveal" | "gameover";

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 12;
export const MAX_ANSWER_LENGTH = 180;
export const MAX_NAME_LENGTH = 16;
export const DEFAULT_ROUNDS = 5;
export const DEFAULT_ANSWER_SECONDS = 60;
export const DEFAULT_GUESS_SECONDS = 45;

export interface RosterEntry {
  id: string;
  name: string;
  connected: boolean;
  isHost: boolean;
  score: number;
}

export interface RoomConfig {
  rounds: number;
  intensity: Intensity;
  answerSeconds: number;
  guessSeconds: number;
}

export interface BaseView {
  roomCode: string;
  joinUrl: string;
  you: { id: string; name: string; isHost: boolean };
  roster: RosterEntry[];
  config: RoomConfig;
  roundNumber: number;
  totalRounds: number;
  notice: string | null;
}

export interface LobbyView extends BaseView {
  phase: "lobby";
  canStart: boolean;
}

export interface AnsweringView extends BaseView {
  phase: "answering";
  question: string;
  deadline: number;
  submittedCount: number;
  expectedCount: number;
  /** True once you have submitted. */
  youSubmitted: boolean;
  /** Your own answer text, echoed back so a refresh restores it. */
  yourAnswer: string | null;
  /** Host may skip only while nobody has submitted. */
  canSkipQuestion: boolean;
}

export interface GuessableAnswer {
  /** Opaque per-round id. Carries no information about the author. */
  id: string;
  text: string;
  /** True only for the reader's own answer. */
  mine: boolean;
}

export interface GuessingView extends BaseView {
  phase: "guessing";
  question: string;
  deadline: number;
  answers: GuessableAnswer[];
  /** Players who may be named as an author this round. */
  candidates: { id: string; name: string }[];
  /** answerId -> playerId, your own working guesses. */
  yourGuesses: Record<string, string>;
  youLocked: boolean;
  lockedCount: number;
  expectedCount: number;
}

/**
 * Guessing is over and everyone's guesses are frozen, but the authors are
 * still secret. The group argues it out here until the host reveals.
 */
export interface DiscussionView extends BaseView {
  phase: "discussion";
  question: string;
  answers: GuessableAnswer[];
  candidates: { id: string; name: string }[];
  /** Your own locked guesses, so you can argue your case. */
  yourGuesses: Record<string, string>;
}

export interface RevealedAnswer {
  id: string;
  text: string;
  authorId: string;
  authorName: string;
  mine: boolean;
  /** How many guessers got this one right. */
  correctGuessCount: number;
  /** How many guessers were eligible to guess this one. */
  guesserCount: number;
  /** Who you said wrote it, and whether you were right. */
  yourGuessPlayerId: string | null;
  yourGuessName: string | null;
  yourGuessCorrect: boolean | null;
}

export interface ScoreRow {
  id: string;
  name: string;
  connected: boolean;
  roundPoints: number;
  total: number;
}

export interface RevealView extends BaseView {
  phase: "reveal";
  question: string;
  answers: RevealedAnswer[];
  scores: ScoreRow[];
  isFinalRound: boolean;
}

export interface GameOverView extends BaseView {
  phase: "gameover";
  scores: ScoreRow[];
  winnerIds: string[];
  winnerNames: string[];
}

export type View =
  | LobbyView
  | AnsweringView
  | GuessingView
  | DiscussionView
  | RevealView
  | GameOverView;

export interface Session {
  roomCode: string;
  playerId: string;
  token: string;
}

/** Client -> server events. */
export interface ClientEvents {
  createRoom: (
    payload: { name: string },
    ack: (res: Ack<Session>) => void
  ) => void;
  joinRoom: (
    payload: { roomCode: string; name: string },
    ack: (res: Ack<Session>) => void
  ) => void;
  resume: (payload: Session, ack: (res: Ack<Session>) => void) => void;
  updateConfig: (
    payload: { rounds?: number; intensity?: Intensity },
    ack: (res: Ack<null>) => void
  ) => void;
  startGame: (ack: (res: Ack<null>) => void) => void;
  submitAnswer: (payload: { text: string }, ack: (res: Ack<null>) => void) => void;
  skipQuestion: (ack: (res: Ack<null>) => void) => void;
  setGuess: (
    payload: { answerId: string; playerId: string | null },
    ack: (res: Ack<null>) => void
  ) => void;
  lockGuesses: (ack: (res: Ack<null>) => void) => void;
  /** Host only, during discussion: show everyone the authors and the scores. */
  revealAnswers: (ack: (res: Ack<null>) => void) => void;
  nextRound: (ack: (res: Ack<null>) => void) => void;
  rematch: (ack: (res: Ack<null>) => void) => void;
  leaveRoom: (ack: (res: Ack<null>) => void) => void;
}

/** Server -> client events. */
export interface ServerEvents {
  view: (view: View) => void;
  kicked: (reason: string) => void;
}

export type Ack<T> = { ok: true; data: T } | { ok: false; error: string };
