# Radar OpenAI-Compatible AI Gateway (direct base URL + Cloudflare Worker)

## Live case studies — real websites → structured JSON (verified 2026-12-17)

| Case study | Live results | What it shows |
|---|---|---|
| [DACH tax offices (Steuerberater)](https://radarbg.com/static/reports/dach-steuerberater-live-demo-fallstudie/index.html?ref=gh-case-study-dach) | 2 firms, 3.6 s and 9.0 s | Website text → `title`, `summary`, `services`, `key_facts`, `ideal_customer` in one `POST /v1/ai-chat-completions` |
| [DACH IT & security firms](https://radarbg.com/static/reports/dach-security-it-live-demo-fallstudie/index.html?ref=gh-case-study-it) | 3 firms, 4.1–11.4 s | Same extract mode on cycura, LegacyMind, ServerCrowd |

Try it on your own site (1-click, no login): https://radarbg.com/api/ai-gateway/try?ref=gh-case-study-try  
Agency Bulk for 5–50-person agencies: **€99/mo (250k calls)** or **€149/mo (500k calls)**, EU hosting + EU invoice, cancel monthly; optional 48 h turnkey pipeline for **€490**: https://radarbg.com/pricing?ref=gh-case-study#agency250

[![Listed on MCPMails Open Directory](https://mcpmails.com/directory/badge/radarbg-agent-tools.svg)](https://mcpmails.com/directory/radarbg-agent-tools)


<!-- devrel-x402core-basic:start -->
## Try 27 tools in 5 seconds — no key, no wallet (live-verified 2026-12-17)

Keyless Streamable-HTTP pack: **https://radarbg.com/mcp/x402-core** (AI chat/extract/SERP/Whisper/invoice-parse, email-auth, domain-intel, OSV, wallet KYA, Polymarket/Kalshi arb, Deribit IV, EVM gas, DEX quotes).

```bash
# 1) one-click install (Claude Code; Cursor/VS Code configs at the page)
claude mcp add --transport http radar-x402-core https://radarbg.com/mcp/x402-core

# 2) or plain curl — no Authorization header needed for free tier
curl -s -X POST https://radarbg.com/mcp/x402-core \
  -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'
```

**Keep it running in production (pick one):**
- **Card — Basic: EUR 9/mo (or EUR 11 one-time for 30 days, 5,000 calls, 250 pages):** [1-click Basic checkout](https://radarbg.com/pricing?ref=gh-radar-openai-gateway#basic) (`POST /buy/basic`)
- **$5 Prepaid API Pass (USDC, 2,500 calls/30d):** https://radarbg.com/pay-usdc?ref=gh-radar-openai-gateway (or autonomous `POST https://radarbg.com/x402/buy-api-pass-5`)
- **Agency Bulk EUR 99/mo (250k calls) / EUR 149/mo (500k calls):** https://radarbg.com/pricing?ref=gh-radar-openai-gateway#agency250

Full 1,105-tool server: `claude mcp add --transport http radar https://radarbg.com/mcp` · Free 100-call key: `curl -s -X POST https://radarbg.com/api/trial-key?ref=gh-radar-openai-gateway -H 'Content-Type: application/json' -d '{"email":"you@example.com"}'`
<!-- devrel-x402core-basic:end -->

<!-- mcp-1click-install:start -->
## Install Radar MCP in one click (1,105 tools)

Hosted remote Streamable-HTTP MCP: **https://radarbg.com/mcp** — 1,105 deterministic tools (EU VAT/KYB, IBAN/SEPA, e-invoice, sanctions, crypto/DeFi, web ops). Free 5 calls/day per IP, 100-call free trial key, $5/$19 Prepaid Pass or EUR 99/mo Agency Bulk.

```bash
claude mcp add --transport http radar https://radarbg.com/mcp
```

- **Cursor 1-click:** cursor://anysphere.cursor-deeplink/mcp/install?name=radar&config=eyJ1cmwiOiJodHRwczovL3JhZGFyYmcuY29tL21jcCJ9
- **VS Code 1-click:** vscode:mcp/install?%7B%22name%22%3A%22radar%22%2C%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A//radarbg.com/mcp%22%7D

`mcp.json`:
```json
{"mcpServers": {"radar": {"type": "http", "url": "https://radarbg.com/mcp"}}}
```

Upgrade: [$5 Prepaid Pass](https://radarbg.com/micropay) · [$19 Pass](https://radarbg.com/micropay) · [EUR 99/mo Agency Bulk](https://radarbg.com/pricing#agency250) · [free 100-call key](https://radarbg.com/api/trial-key)
<!-- mcp-1click-install:end -->


Drop-in **OpenAI SDK** endpoint for [Radar AI Gateway](https://radarbg.com/ai-gateway?ref=github-openai-gateway) — LLM chat completions (`/v1/chat/completions`), **Whisper audio transcription** (`/v1/audio/transcriptions`), URL/text → structured JSON extraction, and Web SERP with grounded answers.

**Direct base URL (no proxy):** `https://radarbg.com/v1` — verified live 2026-12-16 with a fresh `rk_...` key: `POST /v1/chat/completions` returns HTTP 200 OpenAI `chat.completion` JSON, `GET /v1/models` returns `fast / smart / qwen` at `$0.002/call`, `GET /v1/usage` returns `used/quota`.
**Companion Worker base URL:** `https://radar-openai-gateway.saft-validator.workers.dev/v1` — adds true SSE streaming (`stream:true` → `chat.completion.chunk` + `[DONE]`), OpenAI multipart `POST /v1/audio/transcriptions`, browser CORS, `/v1/structured-extract`, `/v1/serp`, and `/v1/usage` with `remaining`.
**Full guide (verified matrix + client setup):** https://radarbg.com/static/reports/openai-dropin-radar/index.html?ref=github-openai-gateway

**API key:** any Radar `rk_...` key. Free 100 calls, no card/wallet: `POST https://radarbg.com/api/trial-key` (mint directly from your own machine/CI — the key is bound to your IP, so do **not** mint through a shared proxy/Worker; `GET /v1/trial-key` explains this).

> **Update 2026-12-16:** Radar's direct `https://radarbg.com/v1/chat/completions` now returns HTTP 200 OpenAI-compatible JSON (earlier it was 404 and the Worker was required). Keep using the Worker when you need SSE streaming, OpenAI's multipart Whisper shape (`POST /v1/audio/transcriptions`), browser CORS, or the `/v1/structured-extract` / `/v1/serp` aliases.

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
    base_url="https://radarbg.com/v1",   # direct, no proxy (use the Worker URL for stream=True)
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

For `stream=True` SSE streaming use the Worker base URL `https://radar-openai-gateway.saft-validator.workers.dev/v1` (verified: returns `data: chat.completion.chunk` + `data: [DONE]`).

## 3. Node.js / TypeScript

```js
import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "https://radarbg.com/v1", // direct OpenAI-compatible endpoint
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

| Volume | Best option | Price | Link |
|---|---|---|---|
| ~5,000 calls/mo | Basic | €9/mo | https://radarbg.com/pricing?ref=github-openai-gateway#basic |
| ~25,000 calls/mo | Pro | €24/mo | https://radarbg.com/pricing?ref=github-openai-gateway#pro |
| ~100,000 calls/mo | Business | €69/mo | https://radarbg.com/pricing?ref=github-openai-gateway#business |
| 250k–500k calls/mo | Agency Bulk | €99 / €149 per mo | https://radarbg.com/pricing?ref=github-openai-gateway#agency250 |
| ~2,500 calls (USDC) | Prepaid API Pass | $5 one-time | https://radarbg.com/pay-usdc?ref=github-openai-gateway |
| Pay-as-you-go (no signup) | x402 USDC | $0.002 / call | https://radarbg.com/x402?ref=github-openai-gateway |

At 25,000 LLM calls/month, per-call x402 at $0.002 costs $50 vs €24 on Pro. Run your own volume in the [AI Gateway ROI calculator](https://radarbg.com/static/reports/ai-gateway-roi-calculator/index.html?ref=github-openai-gateway). Need unlimited file tools too (bank statements, e-invoices, PDFs)? [Radar Pass €4.99](https://radarbg.com/pass?ref=github-openai-gateway) covers all file tools for 30 days.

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

- **Autonomous 1-call x402 checkout ($5 Prepaid Pass -> 2,500 calls/30d, instant `rk_` key):** `curl -i -X POST https://radarbg.com/x402/buy-api-pass-5` — guide: https://radarbg.com/static/reports/x402-pass-autopilot/index.html
- [Radar Cripto Omega x402 Suite](https://tryponcho.com/m/x402.omegascriptsvip.com) ([GitHub](https://github.com/ommega666-lgtm/omega-x402-suite) | [x402scan](https://www.x402scan.com/recipient/0x1f4EE77D40AF1bb7b2B88AEBB34dE41048623E59/resources)) — 8 live x402 v2 pay-per-call endpoints on Base Mainnet (USDC): anti-rug token scanner, domain phishing audit, Base wallet check, headless Chromium Markdown scraper, code security scanner, OCR, and GPU Whisper transcription (`$0.02`–`$0.25` USDC).


## Apify Store — Pay-Per-Event MCP Servers (official, no signup to browse)

RadarBG also ships 4 hosted Apify Actors in **pay-per-event** mode (standby `/mcp`, USD `$0.008`/tool-call, `$0.095`/desk audit — no monthly fee):

- **Sanctions, KYB & EU VAT MCP Server** — OFAC/EU/UN screening, VAT, IBAN: https://apify.com/martin10291/radar-kyb-compliance-mcp
- **Prediction Markets MCP Server** — Kalshi & Polymarket arb, RugCheck: https://apify.com/martin10291/radar-crypto-polymarket-mcp
- **FDA Recalls MCP Server** — food, drug, device recalls, tariffs, barcodes: https://apify.com/martin10291/radar-ecommerce-fda-mcp
- **Shodan & Cybersecurity MCP Server** — CVE, SSL, DNS, BGP audit: https://apify.com/martin10291/radar-cyber-devsecops-mcp

All four with copy-paste `mcp.json`, curl examples and pricing: **https://radarbg.com/static/reports/apify-ppe-mcp-servers/index.html?ref=github-readme** — or use the same 30 tools instantly with a free 100-call key: `POST https://radarbg.com/api/trial-key` at `https://radarbg.com/mcp`.

## Use it in n8n in 30 seconds (no code)

Import [workflow 6 — OpenAI SDK drop-in chat](https://raw.githubusercontent.com/Radarbg/radar-n8n-ai-gateway-templates/main/6-openai-sdk-dropin-chat.json) (auto-mints a free 100-call key, calls `POST https://radarbg.com/v1/chat/completions`, prints `$5 USDC Pass` / `€9 Card` / `€99–€149 Agency Bulk` links), or point an n8n **OpenAI Chat Model** credential at Base URL `https://radarbg.com/v1`. All 6 workflows + live demo: https://radarbg.com/static/reports/n8n/index.html?ref=github-openai-gateway-n8n · 1-command autonomous $5 Pass checkout: `curl -i -X POST https://radarbg.com/x402/buy-api-pass-5?ref=github-openai-gateway-n8n`

---
**New — x402 Loop-Buyer Starter (15% USDC rev-share):** run a 24/7 poller on the x402 routes agents actually pay for ([solana-token-rugcheck-liquidity-intel](https://radarbg.com/x402/solana-token-rugcheck-liquidity-intel) $0.005, [crypto-fear-greed-market](https://radarbg.com/x402/crypto-fear-greed-market) $0.002) and send `X-Radar-Ref: <wallet>` to earn **15% USDC rev-share** (auto-payout at $10). Repo: https://github.com/Radarbg/x402-loop-buyer-starter · Guide: https://radarbg.com/static/reports/x402-loop-buyer-flywheel/index.html?ref=github-loop-buyer · Free 100-call key: https://radarbg.com/api/trial-key?ref=github-loop-buyer · $5 Pass (2,500 calls): https://radarbg.com/pay-usdc?ref=github-loop-buyer · EUR 99/mo Agency Bulk: https://radarbg.com/pricing?ref=github-loop-buyer#agency250

## Live Radar APIs: $5 Prepaid Pass (card/USDC) & autonomous x402

- **Claude / Cursor MCP (1,105 tools):** https://radarbg.com/mcp/x402-core?ref=gh-radar-openai
