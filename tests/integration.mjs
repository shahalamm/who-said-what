/**
 * End-to-end protocol test: four independent Socket.IO clients play a full
 * game. Run the server with short phases first, e.g.
 *
 *   ANSWER_SECONDS=3 GUESS_SECONDS=3 PORT=3100 node server/dist/index.js
 *   node tests/integration.mjs http://localhost:3100
 *
 * or just `npm test`, which does both.
 */
import { io } from "socket.io-client";
import assert from "node:assert/strict";

const URL = process.argv[2] ?? "http://localhost:3100";

let passed = 0;
function check(label, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  ok   ${label}`);
  } catch (err) {
    console.error(`  FAIL ${label}\n       ${err.message}`);
    process.exitCode = 1;
    throw err;
  }
}

class Client {
  constructor(label) {
    this.label = label;
    this.socket = io(URL, { transports: ["websocket"], forceNew: true });
    this.view = null;
    this.rawViews = [];
    this.session = null;
    this.socket.on("view", (v) => {
      this.view = v;
      this.rawViews.push(JSON.stringify(v));
    });
  }

  ready() {
    return new Promise((res) => this.socket.on("connect", res));
  }

  call(event, payload) {
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error(`${event} timed out`)), 8000);
      const cb = (r) => {
        clearTimeout(t);
        resolve(r);
      };
      if (payload === undefined) this.socket.emit(event, cb);
      else this.socket.emit(event, payload, cb);
    });
  }

  async ok(event, payload) {
    const res = await this.call(event, payload);
    assert.equal(res.ok, true, `${this.label} ${event} failed: ${res.error}`);
    return res.data;
  }

  async expectError(event, payload) {
    const res = await this.call(event, payload);
    assert.equal(res.ok, false, `${this.label} ${event} should have been refused`);
    return res.error;
  }

  /** Wait until this client's view satisfies a predicate. */
  async until(predicate, label = "condition", timeout = 12000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      if (this.view && predicate(this.view)) return this.view;
      await sleep(60);
    }
    throw new Error(`${this.label}: timed out waiting for ${label} (phase=${this.view?.phase})`);
  }

  allPayloads() {
    return this.rawViews.join("\n");
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  console.log(`\nWho Said That? integration test against ${URL}\n`);

  const host = new Client("host");
  const bea = new Client("bea");
  const cal = new Client("cal");
  const dee = new Client("dee");
  const all = [host, bea, cal, dee];
  await Promise.all(all.map((c) => c.ready()));

  // ------------------------------------------------- create and join room --
  console.log("Lobby");
  host.session = await host.ok("createRoom", { name: "Ada" });
  const code = host.session.roomCode;
  check("room code is 4 characters", () => assert.match(code, /^[A-Z2-9]{4}$/));

  bea.session = await bea.ok("joinRoom", { roomCode: code, name: "Bea" });
  check("host sees roster grow before 3rd player", () => assert.equal(host.view.roster.length, 2));
  check("cannot start with 2 players", () => assert.equal(host.view.canStart, false));

  const dupe = await cal.expectError("joinRoom", { roomCode: code, name: "bea" });
  check("duplicate name refused", () => assert.match(dupe, /already has that name/i));

  const badCode = await cal.expectError("joinRoom", { roomCode: "ZZZZ", name: "Cal" });
  check("unknown room code refused", () => assert.match(badCode, /No room with that code/i));

  cal.session = await cal.ok("joinRoom", { roomCode: code, name: "Cal" });
  dee.session = await dee.ok("joinRoom", { roomCode: code, name: "Dee" });

  check("join link carries the room code", () => assert.ok(host.view.joinUrl.endsWith(`?room=${code}`)));
  check("host can start at 3+ players", () => assert.equal(host.view.canStart, true));
  const notHost = await bea.expectError("startGame");
  check("startGame refused for non-host", () => assert.match(notHost, /Only the host/i));

  const cfgRefused = await bea.expectError("updateConfig", { rounds: 3 });
  check("updateConfig refused for non-host", () => assert.match(cfgRefused, /Only the host/i));

  await host.ok("updateConfig", { rounds: 2, intensity: "mild" });
  check("config applied for everyone", () => {
    assert.equal(dee.view.config.rounds, 2);
    assert.equal(dee.view.config.intensity, "mild");
  });

  // -------------------------------------------------------- round 1 answer --
  console.log("\nRound 1 -- answering");
  await host.ok("startGame");
  await Promise.all(all.map((c) => c.until((v) => v.phase === "answering", "answering")));

  check("everyone sees the same question", () => {
    const qs = new Set(all.map((c) => c.view.question));
    assert.equal(qs.size, 1);
  });
  check("round 1 of 2", () => assert.equal(host.view.roundNumber, 1));

  const firstQuestion = host.view.question;
  await host.ok("skipQuestion");
  await host.until((v) => v.question !== firstQuestion, "skipped question");
  check("host skip loads a new question", () => assert.notEqual(host.view.question, firstQuestion));
  check("skip keeps the same round", () => assert.equal(host.view.roundNumber, 1));

  const q1 = host.view.question;
  await host.ok("submitAnswer", { text: "Ada says split it by income." });
  const dupSubmit = await host.expectError("submitAnswer", { text: "sneaky second answer" });
  check("duplicate submission refused", () => assert.match(dupSubmit, /already submitted/i));

  await bea.ok("submitAnswer", { text: "Bea says everyone pays their own way." });
  check("progress visible to others", () => assert.equal(cal.view.submittedCount, 2));
  check("answer text stays private during answering", () => {
    assert.ok(!cal.allPayloads().includes("Ada says split it by income"));
    assert.ok(!cal.allPayloads().includes("Bea says everyone pays"));
  });
  check("own answer is echoed back to its author", () =>
    assert.equal(host.view.yourAnswer, "Ada says split it by income.")
  );
  check("host cannot skip once someone answered", () =>
    assert.equal(host.view.canSkipQuestion, false)
  );

  const emptyAnswer = await cal.expectError("submitAnswer", { text: "   " });
  check("empty answer refused", () => assert.match(emptyAnswer, /Write something/i));
  const noPass = await cal.call("submitAnswer", { text: "", pass: true });
  check("there is no pass option", () => assert.equal(noPass.ok, false));

  // Cal and Dee never submit: the phase must end on the timer.
  console.log("  (waiting for the answer timer to expire)");
  await Promise.all(all.map((c) => c.until((v) => v.phase === "guessing", "guessing")));
  check("timer expiry advances the phase", () => assert.equal(dee.view.phase, "guessing"));

  // --------------------------------------------------------- round 1 guess --
  console.log("\nRound 1 -- guessing");
  check("only real answers enter the pool", () => assert.equal(bea.view.answers.length, 2));
  check("guessing payload carries no author mapping", () => {
    for (const c of all) {
      assert.ok(!c.allPayloads().includes("authorId"), `${c.label} saw authorId`);
      assert.ok(!c.allPayloads().includes("authorName"), `${c.label} saw authorName`);
    }
  });
  check("each author sees exactly one answer flagged as their own", () => {
    assert.equal(host.view.answers.filter((a) => a.mine).length, 1);
    assert.equal(bea.view.answers.filter((a) => a.mine).length, 1);
    assert.equal(cal.view.answers.filter((a) => a.mine).length, 0);
    assert.equal(dee.view.answers.filter((a) => a.mine).length, 0);
  });
  check("answers are shuffled without author order", () =>
    assert.equal(new Set(bea.view.answers.map((a) => a.id)).size, 2)
  );

  const adaAnswer = bea.view.answers.find((a) => a.text.startsWith("Ada says"));
  const beaAnswer = bea.view.answers.find((a) => a.text.startsWith("Bea says"));
  const hostId = host.session.playerId;
  const beaId = bea.session.playerId;

  const ownGuess = await bea.expectError("setGuess", { answerId: beaAnswer.id, playerId: hostId });
  check("cannot guess your own answer", () => assert.match(ownGuess, /cannot guess your own/i));

  // Bea gets Ada right. Cal gets both right. Dee guesses nothing. Host gets Bea wrong.
  await bea.ok("setGuess", { answerId: adaAnswer.id, playerId: hostId });
  await cal.ok("setGuess", { answerId: adaAnswer.id, playerId: hostId });
  await cal.ok("setGuess", { answerId: beaAnswer.id, playerId: beaId });
  await host.ok("setGuess", { answerId: beaAnswer.id, playerId: cal.session.playerId });

  check("your own guesses come back to you", () =>
    assert.equal(cal.view.yourGuesses[adaAnswer.id], hostId)
  );
  check("guesses stay private from other players", () => {
    // Bea only ever sees her own single guess, never Cal's two.
    const beaGuessKeys = Object.keys(bea.view.yourGuesses);
    assert.deepEqual(beaGuessKeys, [adaAnswer.id]);
  });

  await bea.ok("lockGuesses");
  const relock = await bea.expectError("lockGuesses");
  check("double lock refused", () => assert.match(relock, /Already locked/i));
  const lateGuess = await bea.expectError("setGuess", { answerId: adaAnswer.id, playerId: beaId });
  check("guesses frozen after locking", () => assert.match(lateGuess, /locked in/i));

  await cal.ok("lockGuesses");
  check("lock progress is shared", () => assert.ok(host.view.lockedCount >= 2));

  console.log("  (waiting for the guess timer to expire)");
  await Promise.all(all.map((c) => c.until((v) => v.phase === "discussion", "discussion")));

  // ---------------------------------------------------- round 1 discussion --
  console.log("\nRound 1 -- discussion");
  check("guessing ends in discussion, not the reveal", () =>
    assert.equal(host.view.phase, "discussion")
  );
  check("authors are still hidden while the group argues", () => {
    for (const c of all) {
      assert.ok(!c.allPayloads().includes("authorId"), `${c.label} saw authorId`);
      assert.ok(!c.allPayloads().includes("authorName"), `${c.label} saw authorName`);
    }
  });
  check("discussion has no deadline", () => assert.equal(host.view.deadline, undefined));
  check("you can still see your own locked guesses", () =>
    assert.equal(cal.view.yourGuesses[adaAnswer.id], hostId)
  );
  const lateInDiscussion = await dee.expectError("setGuess", {
    answerId: adaAnswer.id,
    playerId: hostId,
  });
  check("guesses cannot be changed during discussion", () =>
    assert.match(lateInDiscussion, /Guessing is closed/i)
  );
  const nonHostReveal = await cal.expectError("revealAnswers");
  check("only the host can reveal", () => assert.match(nonHostReveal, /Only the host/i));

  // -------------------------------------------------------- round 1 reveal --
  console.log("\nRound 1 -- reveal");
  await host.ok("revealAnswers");
  await Promise.all(all.map((c) => c.until((v) => v.phase === "reveal", "reveal")));
  check("authors revealed only now", () => {
    const revealed = host.view.answers.find((a) => a.text.startsWith("Ada says"));
    assert.equal(revealed.authorId, hostId);
    assert.equal(revealed.authorName, "Ada");
  });
  check("scoring: 1 point per correct guess", () => {
    const by = Object.fromEntries(host.view.scores.map((s) => [s.name, s]));
    assert.equal(by.Cal.roundPoints, 2, "Cal guessed both right");
    assert.equal(by.Bea.roundPoints, 1, "Bea guessed one right");
    assert.equal(by.Ada.roundPoints, 0, "Ada guessed wrong");
    assert.equal(by.Dee.roundPoints, 0, "Dee did not guess");
    assert.equal(by.Cal.total, 2);
  });
  check("crowd stats per answer", () => {
    const ada = host.view.answers.find((a) => a.text.startsWith("Ada says"));
    assert.equal(ada.correctGuessCount, 2, "Bea and Cal both got Ada");
    assert.equal(ada.guesserCount, 3, "everyone but the author could guess");
  });
  check("each player sees their own verdicts", () => {
    const calAda = cal.view.answers.find((a) => a.text.startsWith("Ada says"));
    assert.equal(calAda.yourGuessCorrect, true);
    const deeAda = dee.view.answers.find((a) => a.text.startsWith("Ada says"));
    assert.equal(deeAda.yourGuessPlayerId, null);
    assert.equal(deeAda.yourGuessCorrect, null);
  });
  check("reveal is not the final round", () => assert.equal(host.view.isFinalRound, false));

  // ------------------------------------------------------------- reconnect --
  console.log("\nReconnect");
  const beaScoreBefore = bea.view.scores.find((s) => s.id === beaId).total;
  bea.socket.disconnect();
  await host.until((v) => v.roster.some((p) => p.id === beaId && !p.connected), "bea marked away");
  check("disconnect shows as away without removing the seat", () => {
    const row = host.view.roster.find((p) => p.id === beaId);
    assert.equal(row.connected, false);
  });

  const beaBack = new Client("bea-reconnected");
  await beaBack.ready();
  await beaBack.ok("resume", bea.session);
  await beaBack.until((v) => v.phase === "reveal", "restored reveal view");
  check("reconnect restores seat, name and score", () => {
    assert.equal(beaBack.view.you.id, beaId);
    assert.equal(beaBack.view.you.name, "Bea");
    assert.equal(beaBack.view.scores.find((s) => s.id === beaId).total, beaScoreBefore);
  });
  const badToken = await cal.expectError("resume", { ...bea.session, token: "forged-token" });
  check("forged reconnect token refused", () => assert.match(badToken, /no longer available/i));

  const nonHostNext = await beaBack.expectError("nextRound");
  check("nextRound refused for non-host", () => assert.match(nonHostNext, /Only the host/i));

  // ------------------------------------------- round 2 and the skip rule ----
  console.log("\nRound 2 -- too few answers");
  await host.ok("nextRound");
  const live = [host, beaBack, cal, dee];
  await Promise.all(live.map((c) => c.until((v) => v.phase === "answering", "round 2")));
  check("round 2 starts", () => assert.equal(host.view.roundNumber, 2));
  check("question not repeated within the game", () => assert.notEqual(host.view.question, q1));

  const q2 = host.view.question;
  await host.ok("submitAnswer", { text: "Only answer this round." });
  // Nobody else answers, so the timer expires with a single answer in hand.
  await host.until((v) => v.phase === "answering" && v.question !== q2, "fresh question", 20000);
  check("one answer is dropped for a fresh question", () => {
    assert.equal(host.view.phase, "answering");
    assert.equal(host.view.roundNumber, 2);
    assert.match(host.view.notice ?? "", /Fewer than two answers/i);
  });

  console.log("\nRound 2 -- scoring the real round");
  await host.ok("submitAnswer", { text: "Ada round two." });
  await beaBack.ok("submitAnswer", { text: "Bea round two." });
  await cal.ok("submitAnswer", { text: "Cal round two." });
  await dee.ok("submitAnswer", { text: "Dee round two." });
  await Promise.all(live.map((c) => c.until((v) => v.phase === "guessing", "round 2 guessing")));
  check("all four answers in the pool", () => assert.equal(host.view.answers.length, 4));
  check("everyone submitted ends the phase early", () => assert.equal(cal.view.phase, "guessing"));

  // Everyone guesses everything right, then locks: the phase should end early.
  const nameToId = Object.fromEntries(
    host.view.candidates.map((c) => [c.name, c.id])
  );
  for (const client of live) {
    for (const answer of client.view.answers) {
      if (answer.mine) continue;
      const author = answer.text.split(" ")[0]; // "Ada round two." -> Ada
      await client.ok("setGuess", { answerId: answer.id, playerId: nameToId[author] });
    }
  }
  for (const client of live) await client.ok("lockGuesses");
  await Promise.all(live.map((c) => c.until((v) => v.phase === "discussion", "round 2 discussion")));
  check("all players locked in ends guessing early", () =>
    assert.equal(host.view.phase, "discussion")
  );
  await host.ok("revealAnswers");
  await Promise.all(live.map((c) => c.until((v) => v.phase === "reveal", "round 2 reveal")));
  check("everyone scores 3 for three correct guesses", () => {
    for (const row of host.view.scores) assert.equal(row.roundPoints, 3, `${row.name}`);
  });
  check("final round flagged", () => assert.equal(host.view.isFinalRound, true));

  // ------------------------------------------------------------- game over --
  console.log("\nGame over and rematch");
  await host.ok("nextRound");
  await Promise.all(live.map((c) => c.until((v) => v.phase === "gameover", "gameover")));
  check("winner is the highest cumulative score", () => {
    const top = Math.max(...host.view.scores.map((s) => s.total));
    const expected = host.view.scores.filter((s) => s.total === top).map((s) => s.name).sort();
    assert.deepEqual([...host.view.winnerNames].sort(), expected);
    assert.equal(host.view.scores.find((s) => s.name === "Cal").total, 5);
  });

  const nonHostRematch = await cal.expectError("rematch");
  check("rematch refused for non-host", () => assert.match(nonHostRematch, /Only the host/i));

  await host.ok("rematch");
  await Promise.all(live.map((c) => c.until((v) => v.phase === "lobby", "rematch lobby")));
  check("rematch keeps the group and clears the scores", () => {
    assert.equal(host.view.roster.length, 4);
    assert.deepEqual(host.view.roster.map((r) => r.score), [0, 0, 0, 0]);
    assert.equal(host.view.canStart, true);
  });

  // --------------------------------------------------------- host handover --
  console.log("\nHost handover");
  await host.ok("startGame");
  await Promise.all(live.map((c) => c.until((v) => v.phase === "answering", "handover round")));
  host.socket.disconnect();
  await cal.until((v) => v.roster.some((p) => p.isHost && p.id !== hostId), "host transferred", 30000);
  check("host controls move on when the host does not come back", () => {
    const newHost = cal.view.roster.find((p) => p.isHost);
    assert.notEqual(newHost.id, hostId);
    assert.equal(newHost.connected, true);
  });

  // ---------------------------------------------------------- mid-game join --
  const latecomer = new Client("late");
  await latecomer.ready();
  const lateErr = await latecomer.expectError("joinRoom", { roomCode: code, name: "Eve" });
  check("mid-game join refused", () => assert.match(lateErr, /already started/i));
  latecomer.socket.disconnect();

  for (const c of [...live, beaBack, bea]) c.socket.disconnect();
  console.log(`\n${passed} checks passed.\n`);
}

main()
  .then(() => process.exit(process.exitCode ?? 0))
  .catch((err) => {
    console.error("\nIntegration test failed:", err.message);
    process.exit(1);
  });
