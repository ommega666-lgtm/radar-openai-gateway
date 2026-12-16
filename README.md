# Radar OpenAI-Compatible AI Gateway (Cloudflare Worker)

Drop-in **OpenAI SDK** endpoint for [Radar AI Gateway](https://radarbg.com/ai-gateway?ref=github-openai-gateway) — LLM chat completions (`/v1/chat/completions`), **Whisper audio transcription** (`/v1/audio/transcriptions`, multipart upload or URL, exactly like `openai.audio.transcriptions.create`), URL/text → structured JSON extraction, and live Web SERP with grounded answers.

**Base URL:** `https://radar-openai-gateway.saft-validator.workers.dev/v1`
**API key:** any Radar `rk_...` key. Free 100 calls, no card/wallet: `POST https://radarbg.com/api/trial-key` (mint directly from your own machine/CI — the key is bound to your IP, so do **not** mint through a shared proxy/Worker; `GET /v1/trial-key` explains this).

> Why this exists: Radar's `rk_` key path is `/v1/ai-chat-completions` (Radar JSON envelope) while `/v1/chat/completions` returns 404, so the official OpenAI SDKs could not use it as a drop-in `base_url`. This tiny zero-dependency Worker translates the OpenAI request/response shape (including `stream: true` SSE + `response_format: {type: "json_object"}`) to Radar's gateway, adds permissive CORS for browser/edge use, and forwards `X-Radar-Quota-*` headers so your client sees remaining trial calls.

## 1. Mint a free key (10 seconds, no card)

```bash
KEY=$(curl -s -X POST https://radarbg.com/api/trial-key \
  -H 'Content-Type: application/json' -d '{"source":"github_openai_gateway"}' | jq -r .apiKey)
echo "$KEY"
```

## 2. Python (official `openai` SDK)

```python
from openai import OpenAI

client = OpenAI(
    base_url="https://radar-openai-gateway.saft-validator.workers.dev/v1",
    api_key=KEY,  # rk_... free 100 calls
)
resp = client.chat.completions.create(
    model="gpt-4o-mini",  # aliases: fast, smart, qwen, gpt-4o-mini, deepseek
    messages=[
        {"role": "system", "content": "You are terse."},
        {"role": "user", "content": "List 3 top Base DeFi protocols as JSON."},
    ],
)
print(resp.choices[0].message.content)
```

Streaming works the same way with `stream=True`.

## 3. Node.js / TypeScript

```js
import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "https://radar-openai-gateway.saft-validator.workers.dev/v1",
  apiKey: process.env.RADAR_API_KEY, // rk_...
});
const r = await client.chat.completions.create({
  model: "fast",
  messages: [{ role: "user", content: "Say ok in one word" }],
});
console.log(r.choices[0].message.content);
```

## Quota check (same key)

```bash
curl -s https://radar-openai-gateway.saft-validator.workers.dev/v1/usage \
  -H "Authorization: Bearer $KEY"
# {"ok":true,"plan":"free","month":"2026-12","used":3,"quota":100,"remaining":97,...}
```

## 4. Structured extraction + Live SERP (same key, no extra signup)

```bash
# URL -> strict JSON (fields or JSON schema)
curl -s -X POST https://radar-openai-gateway.saft-validator.workers.dev/v1/structured-extract \
  -H "Authorization: Bearer $KEY" -H 'Content-Type: application/json' \
  -d '{"url":"https://example.com","fields":["title","summary"]}'

# Live web SERP + AI grounded answer
curl -s -X POST https://radar-openai-gateway.saft-validator.workers.dev/v1/serp \
  -H "Authorization: Bearer $KEY" -H 'Content-Type: application/json' \
  -d '{"query":"x402 AI agents","limit":5,"answer":true}'
```

| Endpoint | Upstream | Price |
|---|---|---|
| `POST /v1/chat/completions` | `radarbg.com/v1/ai-chat-completions` | $0.002/call |
| `GET /v1/models` | `radarbg.com/x402/v1/models` | free |
| `POST /v1/structured-extract` (alias `/v1/ai-structured-extract`) | `radarbg.com/v1/ai-structured-extract` | $0.004/call |
| `POST /v1/serp` (alias `/v1/serp-live-search`) | `radarbg.com/v1/serp-live-search` | $0.003/call |
| `POST /v1/audio/transcriptions` (OpenAI Whisper API shape) | `radarbg.com/v1/ai-audio-transcribe` | $0.005/call |
| `POST /v1/ai-audio-transcribe` (Radar alias, JSON url/base64) | `radarbg.com/v1/ai-audio-transcribe` | $0.005/call |
| `GET /v1/usage` | `radarbg.com/v1/usage` | free |
| `GET /v1/trial-key` | instructions to mint a free 100-call key | free |

Auth accepted: `Authorization: Bearer rk_...` **or** `X-API-Key: rk_...`. Keyless preview calls (3/day/IP) also work.

## 5. Whisper audio transcription (OpenAI SDK drop-in)

Same key, same `base_url` — `client.audio.transcriptions.create(...)` works unchanged (the Worker accepts the SDK's `multipart/form-data` upload and forwards base64 to Radar's Whisper Large v3 Turbo endpoint). URL JSON also works for server-side files.

```python
from openai import OpenAI

client = OpenAI(
    base_url="https://radar-openai-gateway.saft-validator.workers.dev/v1",
    api_key=KEY,  # rk_... free 100 calls
)
with open("meeting.mp3", "rb") as f:
    r = client.audio.transcriptions.create(model="whisper-1", file=f,
                                           response_format="verbose_json")
print(r.text, r.language, r.duration)
```

```bash
# URL instead of an upload (no multipart needed)
curl -s -X POST https://radar-openai-gateway.saft-validator.workers.dev/v1/audio/transcriptions \
  -H "Authorization: Bearer $KEY" -H 'Content-Type: application/json' \
  -d '{"url":"https://example.com/podcast.mp3","language":"en","response_format":"verbose_json"}'

# Response (JSON):
# {"text":"...","language":"English","duration":62.5,"model":"whisper-large-v3-turbo","latency_ms":1198,"summary":null}
```

- Limits: mp3/wav/ogg/m4a/webm, max 12MB, optional `language` hint, optional `summarize: true` (adds AI bullet summary), `response_format`: `json` (default) | `verbose_json` | `text`.
- Unreadable/decoded audio returns HTTP **422** `audio_unreadable` (failed calls are not counted against your quota).
- The old JSON alias `POST /v1/ai-audio-transcribe` still works too.

## Frameworks that accept an OpenAI-compatible `base_url`

- **LangChain:** `ChatOpenAI(base_url=..., api_key=..., model="fast")`
- **LlamaIndex:** `OpenAILike(model="fast", api_base=..., api_key=...)`
- **n8n:** OpenAI node → Credential: Base URL = `.../v1`, API Key = `rk_...`; model `fast`
- **CrewAI / AutoGen / OpenAI Agents SDK / Cursor-style clients:** same `base_url` + key

## Pricing after the 100 free calls

- Card: **€9/month** (5,000 calls) — https://radarbg.com/pricing
- USDC Prepaid Pass: **$5** = 2,500 calls / 30 days — https://radarbg.com/pay-usdc
- Per-call x402 USDC (no signup): `POST https://radarbg.com/x402/ai-chat-completions`
- Agency bulk: **€99 / 250k** or **€149 / 500k** — https://radarbg.com/pricing

## Self-host / fork this Worker

```bash
npm i -g wrangler
wrangler deploy worker.js --name radar-openai-gateway --compatibility-date 2026-12-01
```

Or paste `worker.js` into the Cloudflare dashboard (Workers → Create → paste → Deploy). No bindings or secrets required — it proxies to `https://radarbg.com`.

## Endpoints quick check

```bash
curl -s https://radar-openai-gateway.saft-validator.workers.dev/health
curl -s https://radar-openai-gateway.saft-validator.workers.dev/v1/models
```

MIT.
