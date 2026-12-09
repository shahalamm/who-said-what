# Who Said That?

A real-time multiplayer party game for 3-12 friends. Everyone answers the same
divisive question in secret, the answers appear shuffled with no names on them,
and then you work out who said what.

Built as a single Node server (Express + Socket.IO) with a React client. All
game state lives in memory on the server, so there is no database to run.

```
┌─────────────┐   websocket    ┌──────────────────────────────┐
│ phone / tab │ ◀────────────▶ │ Node server                  │
│ React UI    │   per-player   │ rooms, timers, scoring,       │
└─────────────┘   view only    │ author mappings (never sent) │
                                └──────────────────────────────┘
```

## How a game runs

1. **Lobby.** One player creates a room and shares the code or invite link.
   Everyone picks a display name -- no signup. The host plays too, chooses the
   number of rounds (3/5/7/10, default 5) and the question intensity (Mild or
   Spicy), and can start once 3 players are in. Maximum 12.
2. **Answer privately.** Everyone sees the same question and writes a short
   answer. Others only ever see the count ("4 of 6 answered"), never the text.
   60 seconds by default. The host can **skip** a question as long as nobody
   has answered yet.
3. **Guess the authors.** Answers appear in a shared shuffled order with no
   names. You tap a name for every answer except your own, then lock in.
   45 seconds by default. Guesses stay private.
4. **Discuss.** Once everyone has locked in (or the clock runs out) the answers
   stay on screen with the authors still hidden, and guesses can no longer be
   changed. There is **no timer** here: argue for as long as you like. Only the
   host can end it, with **Reveal the authors**.
5. **Reveal and score.** Authors are revealed, you see which guesses you got
   right, and how many people guessed each answer correctly. **1 point per
   correct guess**; guesses you never made score 0. Round scores and the
   cumulative leaderboard are shown, and the host moves on.
6. **Winner.** After the last round the winner (or tied winners) is shown, and
   the host can call a rematch with the same group and fresh questions.

If fewer than two answers come in, the round is not scored: a fresh question is
loaded and the round number stays the same. There is no pass option -- if you
do not want to answer a question, ask the host to skip it before anyone
submits.

## Running it locally

Requires Node 20+.

```bash
npm install
```

Dev mode, with hot reload on both sides:

```bash
npm run dev
```

Open http://localhost:5173. The Vite dev server proxies websockets to the game
server on port 3001, so a single URL works for everything.

To play on phones on your own wifi, use your machine's LAN address, e.g.
`http://192.168.1.20:5173`, and set the invite link base so guests get a
reachable URL:

```bash
PUBLIC_BASE_URL=http://192.168.1.20:5173 npm run dev
```

Production build and run (one process serves the API, the websocket and the
built client):

```bash
npm run build
npm start
```

Then open http://localhost:3001.

## Tests

```bash
npm run build
npm test
```

`npm test` boots the built server with 3-second phases and runs
`tests/integration.mjs`: four independent Socket.IO clients play a complete
two-round game. It covers joining by code, answer privacy in the raw websocket
payloads, duplicate-submission refusal, host skip, timer expiry, early advance
when everyone is in, the host-gated reveal (authors stay hidden through the
whole discussion phase, and only the host can end it), scoring, reconnecting
with a forged and a valid token, the fresh-question rule, game over, rematch,
host handover and mid-game-join refusal.

## Configuration

| Variable | Default | What it does |
| --- | --- | --- |
| `PORT` | `3001` | Port the server listens on. |
| `PUBLIC_BASE_URL` | derived from the request | Base of the invite link shown in the lobby. Set this behind a proxy or tunnel. |
| `ANSWER_SECONDS` | `60` | Length of the answering phase. |
| `GUESS_SECONDS` | `45` | Length of the guessing phase. |
| `CORS_ORIGIN` | reflect origin | Restrict browser origins if you serve the client elsewhere. |

## Deploying

Any single host that supports **WebSockets** and keeps **one process** works.
State is in memory, so do not run more than one instance without adding a
shared adapter -- two instances would not see each other's rooms.

```bash
npm ci
npm run build
PORT=8080 PUBLIC_BASE_URL=https://yourgame.example.com npm start
```

That is the whole deployment: one long-running Node process on port `$PORT`.

- **Render / Railway / Fly.io / Heroku**: build command `npm ci && npm run build`,
  start command `npm start`. Set `PUBLIC_BASE_URL` to the public HTTPS URL they
  give you. All four support WebSockets with no extra configuration.
- **A VPS behind nginx**: run `npm start` under systemd or pm2 and proxy to it
  with the websocket upgrade headers:

  ```nginx
  location / {
      proxy_pass http://127.0.0.1:3001;
      proxy_http_version 1.1;
      proxy_set_header Upgrade $http_upgrade;
      proxy_set_header Connection "upgrade";
      proxy_set_header Host $host;
      proxy_set_header X-Forwarded-Proto $scheme;
      proxy_read_timeout 300s;
  }
  ```

- **Serverless platforms are not suitable**: the game needs a persistent process
  holding room state and running phase timers.

Once it is deployed, friends on different networks all open the same URL and
join with the room code or the invite link.

## Design notes

**The server is the only source of truth.** Clients send intents; the server
owns room state, permissions, deadlines and scoring. Every client gets its own
view object built for the phase it is in, so a player's browser is never sent
something it should not see.

**Author mappings never leave the server before the reveal.** Through both
guessing and discussion, each answer is sent as `{ id, text, mine }` with an
opaque per-round id. There is no author field anywhere in the payload -- the
test asserts the strings `authorId` and `authorName` never appear in any
client's received messages until the host reveals. Your own guesses come back
only to you.

**Reconnect tokens.** On joining, a player gets a random token stored in
`localStorage`. Refreshing or dropping off wifi restores the seat, the submitted
answer, the guesses so far and the score. A seat cannot be taken over without
the token.

**Rounds keep moving.** A phase ends when every *connected* player has acted, or
when the deadline passes. Disconnected players do not hold up the game; their
answers already submitted still count. If the host disappears for 20 seconds,
host controls pass to the longest-standing connected player.

**Submissions are idempotent.** The server refuses a second answer from the same
player, and refuses anything sent after a phase has ended, so two taps on a
deadline cannot double-submit or double-score. Scoring runs once per round
behind a flag.

**Rooms are temporary.** They live in memory, are dropped when the last player
leaves the lobby, and are reaped after 30 minutes of being both idle and empty.

## Questions

60 questions written for one specific group of friends -- Gargi, Shubhika,
Subhadev, Shah, Anubha, Aparna, Junaid and Akansha -- split into Mild (24,
affectionate teasing) and Spicy (36, pointed enough to start an argument),
including a block of survival, betrayal and vote-someone-off questions.

43 of the 60 name a person outright; the rest force you to name one in the
answer. Generic opinion questions were deliberately cut: they produce answers
nobody can attribute, which makes the guessing round dull. No question repeats
within a game.

To play with a different group, rewrite `server/src/questions.ts`. Nothing else
depends on the names.

## Layout

```
server/src/
  index.ts       HTTP + Socket.IO wiring, static hosting of the built client
  engine.ts      rooms, phases, timers, scoring, reconnection, per-player views
  questions.ts   the question bank
  protocol.ts    wire types shared with the client
client/src/
  App.tsx        connection, session restore, phase routing
  components/    Landing, Lobby, Answering, Guessing, Discussion, Reveal,
                 GameOver, Timer
tests/
  integration.mjs  four clients playing a full game
  run.mjs          boots the server with short phases and runs the above
```
