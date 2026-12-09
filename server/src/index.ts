import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import express from "express";
import { Server } from "socket.io";
import { GameEngine } from "./engine.js";
import { QUESTION_COUNT } from "./questions.js";
import { DEFAULT_ANSWER_SECONDS, DEFAULT_GUESS_SECONDS } from "./protocol.js";
import type { ClientEvents, ServerEvents, View } from "./protocol.js";

const PORT = Number(process.env.PORT ?? 3001);
const here = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(here, "../../client/dist");

const app = express();
const http = createServer(app);

/**
 * Last origin we were reached on, used to build invite links when
 * PUBLIC_BASE_URL is not set. Behind a proxy, trust the forwarded headers.
 */
let observedOrigin: string | null = null;

app.set("trust proxy", true);
app.use((req, _res, next) => {
  const host = req.get("x-forwarded-host") ?? req.get("host");
  const proto = req.get("x-forwarded-proto") ?? req.protocol ?? "http";
  if (host) observedOrigin = `${proto.split(",")[0].trim()}://${host.split(",")[0].trim()}`;
  next();
});

function baseUrl(): string {
  return (process.env.PUBLIC_BASE_URL ?? observedOrigin ?? `http://localhost:${PORT}`).replace(
    /\/+$/,
    ""
  );
}

const io = new Server<ClientEvents, ServerEvents>(http, {
  cors: { origin: process.env.CORS_ORIGIN ?? true, credentials: true },
});

/** Phase lengths are overridable so the integration test can run fast. */
const engine = new GameEngine(
  (socketId: string, view: View) => {
    io.to(socketId).emit("view", view);
  },
  baseUrl,
  {
    answerSeconds: Number(process.env.ANSWER_SECONDS ?? DEFAULT_ANSWER_SECONDS),
    guessSeconds: Number(process.env.GUESS_SECONDS ?? DEFAULT_GUESS_SECONDS),
  }
);

app.get("/healthz", (_req, res) => {
  res.json({ ok: true, rooms: engine.roomCount, questions: QUESTION_COUNT });
});

if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

io.on("connection", (socket) => {
  const handshakeHost = socket.handshake.headers["x-forwarded-host"] ?? socket.handshake.headers.host;
  const handshakeProto = socket.handshake.headers["x-forwarded-proto"] ?? "http";
  if (typeof handshakeHost === "string" && !process.env.PUBLIC_BASE_URL) {
    const proto = String(handshakeProto).split(",")[0].trim();
    observedOrigin = `${proto}://${handshakeHost.split(",")[0].trim()}`;
  }

  socket.on("createRoom", (payload, ack) => ack(engine.createRoom(socket.id, payload?.name ?? "")));

  socket.on("joinRoom", (payload, ack) =>
    ack(engine.joinRoom(socket.id, payload?.roomCode ?? "", payload?.name ?? ""))
  );

  socket.on("resume", (payload, ack) => ack(engine.resume(socket.id, payload)));

  socket.on("updateConfig", (payload, ack) => ack(engine.updateConfig(socket.id, payload ?? {})));

  socket.on("startGame", (ack) => ack(engine.startGame(socket.id)));

  socket.on("submitAnswer", (payload, ack) =>
    ack(engine.submitAnswer(socket.id, payload ?? { text: "" }))
  );

  socket.on("revealAnswers", (ack) => ack(engine.revealAnswers(socket.id)));

  socket.on("skipQuestion", (ack) => ack(engine.skipQuestion(socket.id)));

  socket.on("setGuess", (payload, ack) =>
    ack(engine.setGuess(socket.id, payload ?? { answerId: "", playerId: null }))
  );

  socket.on("lockGuesses", (ack) => ack(engine.lockGuesses(socket.id)));

  socket.on("nextRound", (ack) => ack(engine.nextRound(socket.id)));

  socket.on("rematch", (ack) => ack(engine.rematch(socket.id)));

  socket.on("leaveRoom", (ack) => ack(engine.leaveRoom(socket.id)));

  socket.on("disconnect", () => engine.disconnect(socket.id));
});

http.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Who Said That? server listening on :${PORT} (${QUESTION_COUNT} questions loaded)`);
});
