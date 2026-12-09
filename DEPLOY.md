# Putting it online

The game is one long-running Node process that serves the page, the API and the
websocket on a single port. Any host that supports WebSockets and keeps one
process alive will run it.

**One instance only.** Rooms live in memory. Two instances would not see each
other's rooms, so do not enable autoscaling or multiple replicas.

Everything below deploys the `claude/who-said-that-game` branch of
`shahalamm/who-said-what`, which is public.

---

## Render (free, easiest)

1. Sign in at https://dashboard.render.com with GitHub.
2. **New +** -> **Web Service** -> point it at `shahalamm/who-said-what`.
3. Render reads `render.yaml`, so the fields fill themselves in:
   - Build command: `npm ci && npm run build`
   - Start command: `npm start`
   - Health check: `/healthz`
4. **Create Web Service** and wait for the first build (2-3 minutes).

You get a URL like `https://who-said-that.onrender.com`. That is the link to
share. No environment variables are needed: the server reads the forwarded host
headers and builds invite links from the public URL automatically.

**The free tier sleeps** after 15 minutes with no traffic, and a sleeping
service loses any in-memory rooms and takes about a minute to wake. Before a
game night, open the URL once and let it wake up. If you want it always warm,
use Render's cheapest paid instance.

---

## Railway

1. https://railway.app -> **New Project** -> **Deploy from GitHub repo**.
2. Pick the repo. Railway detects Node and uses `Procfile` (`web: npm start`).
3. Settings -> **Networking** -> **Generate Domain**.

Railway does not sleep, so rooms survive between games.

---

## Fly.io

```bash
fly launch --copy-config --no-deploy   # reads fly.toml
fly deploy
```

`fly.toml` pins one always-on machine (`auto_stop_machines = false`,
`min_machines_running = 1`) so an active game is never shut down under you.
Change `primary_region` to the region nearest your friends.

---

## Any VPS with Docker

```bash
docker build -t who-said-that .
docker run -d --restart unless-stopped -p 80:3001 who-said-that
```

Put it behind nginx or Caddy for HTTPS. The nginx websocket config is in the
README.

---

## Checking it worked

```bash
curl https://your-url.example.com/healthz
```

should return `{"ok":true,"rooms":0,"questions":54}`.

Then open the URL, create a room, and check the invite link under the room code
shows your public HTTPS address rather than `localhost`. If it shows the wrong
host (some proxies rewrite differently), set `PUBLIC_BASE_URL` to your public
URL and restart.

## Environment variables

All optional.

| Variable | Default | When to set it |
| --- | --- | --- |
| `PORT` | `3001` | Hosts usually set this for you. |
| `PUBLIC_BASE_URL` | taken from request headers | Only if invite links show the wrong host. |
| `ANSWER_SECONDS` | `60` | Shorter or longer answering phase. |
| `GUESS_SECONDS` | `45` | Shorter or longer guessing phase. |
| `CORS_ORIGIN` | reflects origin | Only if you serve the client from a different domain. |
