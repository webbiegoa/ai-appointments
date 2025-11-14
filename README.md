# LLM Appointments Fetcher

Simple Express + TypeScript API that plans and fetches appointments using an LLM to validate inputs, with SQLite for data and Redis for response caching.

## Requirements
- Node.js 18+
- npm 9+
- Redis running at `redis://localhost:6379` (or configure `REDIS_URL`)

## Setup
1. Install dependencies:
   
   ```bash
   npm install
   ```

2. Create a `.env` file in the project root:

   ```bash
   # Required
   OPENAI_API_KEY=your-openai-key
   ACCESS_TOKEN=super-secret-token-123

   # Optional (defaults shown)
   PORT=3000
   MODEL=gpt-5-mini
   SERVICE_TIER=flex
   REDIS_URL=redis://localhost:6379
   AUTH_USER_ID=pat_anu
   ```

   The server auto-loads env vars via `dotenv` (no extra code needed).

## Run
- Development (TypeScript via `tsx`):

  ```bash
  npm run dev
  ```

- Production (compile then run compiled JS):

  ```bash
  npm run build
  npm start
  ```

The API listens on `http://localhost:${PORT}` (default `3000`).

## Test
The project uses a simple smoke test script that prints ready-to-run `curl` commands. Start the server first, then run:

```bash
npm test
```

You will see commands similar to:

```bash
# Provider with auth OK
curl -s http://localhost:3000/appointments/plan?tier=default \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer super-secret-token-123" \
  -d '{"actor_type":"provider","provider_id":"p123","auth":true}' | jq

# Patient missing auth
curl -s http://localhost:3000/appointments/plan \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer super-secret-token-123" \
  -d '{"actor_type":"patient","auth":false}' | jq

# Patient missing patient_id
curl -s "http://localhost:3000/appointments/plan?tier=priority" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer super-secret-token-123" \
  -d '{"actor_type":"patient","auth":true}' | jq
```

Notes:
- Replace `Authorization` token with your `ACCESS_TOKEN` from `.env`.
- `jq` is optional; remove the `| jq` if not installed.

## Environment Variables
- `OPENAI_API_KEY` (required): OpenAI API key used by the LLM client.
- `ACCESS_TOKEN` (required): Bearer token expected by the auth middleware.
- `PORT` (optional, default `3000`): Port for the HTTP server.
- `MODEL` (optional, default `gpt-5-mini`): LLM model name.
- `SERVICE_TIER` (optional, default `flex`): OpenAI service tier (`default` or `flex`).
- `REDIS_URL` (optional, default `redis://localhost:6379`): Redis connection URL.
- `AUTH_USER_ID` (optional, default `pat_anu`): User context used by server.