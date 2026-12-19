# Delulu Detector

> "Scientifically unverified. Emotionally accurate."

A pixel-art crush sign analyzer web game built with React, Vite, TypeScript, Tailwind CSS, Framer Motion, Web Audio API, and a Cloudflare Worker proxy calling the Gemini API (`gemini-3.1-flash-lite`).

## Architecture

```text
React app (GitHub Pages) ──POST /api/analyze──▶ Cloudflare Worker ──▶ Gemini API
  /web                                            /worker               gemini-3.1-flash-lite
```

- **`/web`:** Static React + Vite + TypeScript frontend hosted on GitHub Pages (`/delulu-detector-app/`). Self-hosted `@fontsource/press-start-2p` and `@fontsource/vt323` fonts, on-device `<canvas>` PNG share card, Web Audio 8-bit synth, and automatic fallback roasts if the Worker is unavailable or rate-limited.
- **`/worker`:** Cloudflare Worker proxy holding `GEMINI_API_KEY` as a Worker secret. Framework-agnostic request/Gemini logic lives in `worker/src/core/` so it can later move to a Node VM without changing the API contract.

## Local Development

### 1. Start the Worker (`/worker`)

```bash
cd worker
npm ci
cp .dev.vars.example .dev.vars
```

Edit `worker/.dev.vars` (gitignored) and add your Gemini API key from a Google project with **billing disabled**:

```env
GEMINI_API_KEY=your-gemini-api-key
ALLOWED_ORIGIN=http://localhost:5173
```

Start the local Worker:

```bash
npm run dev
```

It runs on `http://127.0.0.1:8787`.

### 2. Start the Frontend (`/web`)

In a second terminal:

```bash
cd web
npm ci
cp .env.example .env
```

Edit `web/.env` (gitignored) to point at your local Worker (or leave `VITE_API_URL=` blank to play with offline fallback roasts):

```env
VITE_API_URL=http://127.0.0.1:8787
```

Start Vite:

```bash
npm run dev
```

Open `http://localhost:5173/delulu-detector-app/`.

## Verification Commands

Run in `/web`:
```bash
npm run format:check && npm run lint && npm run typecheck && npm run test && npm audit --audit-level=high && npm run build
```

Run in `/worker`:
```bash
npm run format:check && npm run lint && npm run typecheck && npm run test && npm audit --audit-level=high
```

## Deployment

### 1. Set the Gemini Secret on Cloudflare (One-Time)

Keep `GEMINI_API_KEY` on a Google project with **no billing enabled**. Upload it directly to Cloudflare so GitHub Actions never needs it:

```bash
cd worker
npx wrangler login
npx wrangler secret put GEMINI_API_KEY
```

### 2. Configure GitHub Repository Secrets & Variables

In `https://github.com/sneverse210/delulu-detector-app`:

1. **Secrets** (**Settings → Secrets and variables → Actions → Secrets**):
   - `CLOUDFLARE_API_TOKEN`: A scoped Cloudflare API token created with the **"Edit Cloudflare Workers"** template (never a Global API Key).
   - `CLOUDFLARE_ACCOUNT_ID`: Your Cloudflare Account ID.
2. **Pages** (**Settings → Pages**):
   - Set **Build and deployment → Source** to **GitHub Actions**.
3. **First Worker Deploy & `VITE_API_URL` Variable:**
   - Push to `main` (or trigger **Deploy Worker to Cloudflare** in GitHub Actions) to deploy `delulu-detector-worker`.
   - Copy your deployed Worker URL (for example `https://delulu-detector-worker.<subdomain>.workers.dev`).
   - Add `VITE_API_URL` under **Settings → Secrets and variables → Actions → Variables** with that URL.
   - Re-run (or push to trigger) **Deploy Web to GitHub Pages** so `VITE_API_URL` is baked into the frontend bundle and its CSP `connect-src` meta tag.

## Privacy & Security Design

- Player signs and roasts stay strictly in React memory (`useState`); refreshing clears them.
- Signs are never written to `localStorage`, cookies, URLs, or logs (only the boolean mute preference is saved in `localStorage`).
- `worker/wrangler.toml` keeps `[observability] enabled = false`.
- The Worker enforces origin checks (`ALLOWED_ORIGIN`), `10` requests per `60s` per IP rate limiting (`[[ratelimits]]`), `application/json` only, `< 2 KB` body size, `1–200` char input validation, structured Gemini output validation, and generic error messages.
- The frontend sets a strict Content Security Policy `<meta>` tag allowing only `'self'` and the configured Worker origin.
