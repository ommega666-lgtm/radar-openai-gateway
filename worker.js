/**
 * Radar AI Gateway — OpenAI-compatible edge shim (Cloudflare Worker, zero deps).
 *
 * Why: radarbg.com sells an OpenAI SDK drop-in AI Gateway (LLM chat / structured JSON extract /
 * live SERP) with a 1-click 100-call free trial key, but its rk_ key path is /v1/ai-chat-completions
 * (Radar shape) while /v1/chat/completions is 404. This worker translates the exact OpenAI
 * /v1/chat/completions request/response (also streaming SSE, tools-free) to Radar's gateway,
 * so any OpenAI SDK / LangChain / LlamaIndex / n8n OpenAI node / Cursor-style client works by
 * only changing base_url:
 *
 *   base_url = https://radar-openai-gateway.saft-validator.workers.dev/v1
 *   api_key  = rk_...  (free 100 calls: POST https://radarbg.com/api/trial-key)
 *
 * Endpoints: GET /health, GET /v1/models, POST /v1/chat/completions,
 *            POST /v1/audio/transcriptions (OpenAI Whisper multipart + URL/base64),
 *            POST /v1/structured-extract (alias of /v1/ai-structured-extract),
 *            POST /v1/serp (alias of /v1/serp-live-search).
 */
const UP = "https://radarbg.com";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type, X-API-Key, Accept",
  "Access-Control-Max-Age": "86400",
};

function json(obj, status = 200, extra = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...CORS, ...extra },
  });
}

function err(message, status = 400, type = "invalid_request_error", code = null) {
  return json({ error: { message, type, code, param: null } }, status);
}

function keyOf(req) {
  const a = req.headers.get("Authorization") || "";
  if (a.toLowerCase().startsWith("bearer ")) return a.slice(7).trim();
  const x = req.headers.get("X-API-Key") || req.headers.get("x-api-key") || "";
  return x.trim();
}

function flattenMessages(messages) {
  const sys = [];
  const turns = [];
  for (const m of messages) {
    if (!m || typeof m !== "object") continue;
    let content = m.content;
    if (Array.isArray(content)) {
      content = content.map((p) => (typeof p === "string" ? p : p && p.text ? p.text : "")).join(" ");
    }
    content = String(content == null ? "" : content);
    const role = String(m.role || "user").toLowerCase();
    if (role === "system" || role === "developer") sys.push(content);
    else if (role === "assistant") turns.push("Assistant: " + content);
    else turns.push("User: " + content);
  }
  let prompt = turns.join("\n");
  if (turns.length > 1) prompt += "\nAssistant:";
  return { system: sys.join("\n").slice(0, 2000), prompt: prompt.slice(0, 8000) };
}

async function upstream(path, body, key, timeoutMs = 45000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  const headers = { "Content-Type": "application/json", "Accept": "application/json", "User-Agent": "radar-openai-gateway/1.0" };
  if (key) headers["X-API-Key"] = key;
  if (key) headers["Authorization"] = "Bearer " + key;
  try {
    const r = await fetch(UP + path, { method: "POST", headers, body: JSON.stringify(body), signal: ctl.signal });
    const text = await r.text();
    let data = null;
    try { data = JSON.parse(text); } catch (e) {}
    return { status: r.status, data, text, headers: r.headers };
  } catch (e) {
    // Cloudflare Workers rejects same-zone fetches that return 502 ("error code: 502") instead
    // of resolving with the response; surface it as a normal upstream result so callers can map it.
    return { status: 502, data: null, text: String((e && e.message) || e || "upstream fetch failed"), headers: new Headers() };
  } finally {
    clearTimeout(t);
  }
}

function radarQuotaHeaders(up) {
  const h = {};
  const lim = up.headers.get("x-ratelimit-limit");
  const rem = up.headers.get("x-ratelimit-remaining");
  const res = up.headers.get("x-ratelimit-reset");
  if (lim) h["X-Radar-RateLimit-Limit"] = lim;
  if (rem) h["X-Radar-RateLimit-Remaining"] = rem;
  if (res) h["X-Radar-RateLimit-Reset"] = res;
  return h;
}

function upstreamError(up) {
  const d = up.data || {};
  const msg = (d.error && String(d.error)) || (d.message && String(d.message)) || up.text.slice(0, 300) || ("upstream HTTP " + up.status);
  const st = up.status === 200 ? 502 : (up.status === 402 ? 402 : (up.status === 429 ? 429 : (up.status === 401 || up.status === 403 ? up.status : 502)));
  if (up.status === 429 || d.code === "monthly_quota") {
    return err(
      msg + " — free 100-call key: POST " + UP + "/api/trial-key ; top-up (Card €9/mo or USDC $5 pass): " + UP + "/pricing",
      429, "rate_limit_error", "quota_exhausted"
    );
  }
  if (d.code === "invalid_input" || up.status === 400 || up.status === 422) {
    return err(msg, 400, "invalid_request_error", d.code || "invalid_input");
  }
  if (d.code === "source_unavailable" && /audio|whisper|decode|unsupported|empty/i.test(msg)) {
    return err("Could not transcribe this audio: " + msg + " (use a valid mp3/wav/ogg/m4a/webm <= 12MB)", 422, "invalid_request_error", "audio_unreadable");
  }
  return err(msg, st, st === 402 ? "payment_required" : "upstream_error", d.code || null);
}

async function handleChat(req) {
  let body;
  try { body = await req.json(); } catch (e) { return err("Invalid JSON body", 400); }
  if (!body || typeof body !== "object") return err("JSON object body required", 400);
  const messages = Array.isArray(body.messages) ? body.messages : null;
  if (!messages || !messages.length) return err("'messages' (OpenAI format) is required", 400);
  const key = keyOf(req);
  const { system, prompt } = flattenMessages(messages);
  const upBody = {
    model: String(body.model || "fast"),
    prompt,
    max_tokens: Math.min(4096, Math.max(16, parseInt(body.max_tokens || body.max_completion_tokens || 512, 10) || 512)),
    temperature: body.temperature == null ? 0.2 : Number(body.temperature),
    json_mode: !!(body.response_format && body.response_format.type === "json_object"),
  };
  if (system) upBody.system = system;
  if (body.metadata && body.metadata.radar) Object.assign(upBody, body.metadata.radar);
  const up = await upstream("/v1/ai-chat-completions", upBody, key);
  if (!up.data || !up.data.ok || !Array.isArray(up.data.items) || !up.data.items.length) return upstreamError(up);
  const item = up.data.items[0];
  const content = item.reply != null ? String(item.reply) : (item.choices && item.choices[0] && item.choices[0].message && item.choices[0].message.content) || "";
  const usage = item.usage || {};
  const created = Math.floor(Date.now() / 1000);
  const id = item.id || ("chatcmpl-" + Math.random().toString(16).slice(2) + Date.now().toString(16));
  const model = item.model || upBody.model;
  const quota = up.data.usage || null;
  if (body.stream === true) {
    const chunk = {
      id, object: "chat.completion.chunk", created, model,
      choices: [{ index: 0, delta: { role: "assistant", content }, finish_reason: null }],
    };
    const done = { id, object: "chat.completion.chunk", created, model, choices: [{ index: 0, delta: {}, finish_reason: "stop" }] };
    const sse = "data: " + JSON.stringify(chunk) + "\n\n" + "data: " + JSON.stringify(done) + "\n\n" + "data: [DONE]\n\n";
    const h = { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store", ...CORS, ...radarQuotaHeaders(up) };
    if (quota) { h["X-Radar-Quota-Used"] = String(quota.used); h["X-Radar-Quota-Limit"] = String(quota.quota); }
    return new Response(sse, { status: 200, headers: h });
  }
  const out = {
    id, object: "chat.completion", created, model,
    choices: [{ index: 0, message: { role: "assistant", content }, logprobs: null, finish_reason: "stop" }],
    usage: {
      prompt_tokens: usage.prompt_tokens || 0,
      completion_tokens: usage.completion_tokens || 0,
      total_tokens: usage.total_tokens || 0,
    },
    system_fingerprint: "radarbg-x402",
  };
  const extra = { ...radarQuotaHeaders(up) };
  if (quota) { extra["X-Radar-Quota-Used"] = String(quota.used); extra["X-Radar-Quota-Limit"] = String(quota.quota); }
  return json(out, 200, extra);
}

async function handleModels(req) {
  const r = await fetch(UP + "/x402/v1/models", { headers: { "Accept": "application/json", "User-Agent": "radar-openai-gateway/1.0" } });
  if (r.ok) {
    const d = await r.json();
    if (d && d.data) {
      d.data = d.data.map((m) => ({
        id: m.id, object: "model", created: m.created || Math.floor(Date.now() / 1000),
        owned_by: m.owned_by || "radarbg", radar_upstream: m.upstream, price_usd_per_call: m.price_usd_per_call,
      }));
      d.data.push({ id: "radar-fast", object: "model", created: Math.floor(Date.now() / 1000), owned_by: "radarbg" });
      return json(d, 200);
    }
  }
  return json({ object: "list", data: [
    { id: "fast", object: "model", created: Math.floor(Date.now() / 1000), owned_by: "radarbg" },
    { id: "smart", object: "model", created: Math.floor(Date.now() / 1000), owned_by: "radarbg" },
    { id: "whisper-1", object: "model", created: Math.floor(Date.now() / 1000), owned_by: "radarbg", endpoint: "/v1/audio/transcriptions" },
  ] }, 200);
}

async function handleAlias(req, upstreamPath, allowed) {
  let body;
  try { body = await req.json(); } catch (e) { return err("Invalid JSON body", 400); }
  if (!body || typeof body !== "object") return err("JSON object body required", 400);
  const key = keyOf(req);
  const up = await upstream(upstreamPath, body, key);
  if (!up.data || !up.data.ok) return upstreamError(up);
  const out = up.data.items && up.data.items.length === 1 ? { ...up.data.items[0], _radar: { api: up.data.api, quota: up.data.usage || null } } : up.data;
  const extra = { ...radarQuotaHeaders(up) };
  if (up.data && up.data.usage) {
    extra["X-Radar-Quota-Used"] = String(up.data.usage.used);
    extra["X-Radar-Quota-Limit"] = String(up.data.usage.quota);
  }
  return json(out, 200, extra);
}


function toBase64(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let out = "";
  const CH = 0x8000;
  for (let i = 0; i < u8.length; i += CH) {
    out += String.fromCharCode.apply(null, u8.subarray(i, i + CH));
  }
  return btoa(out);
}

// POST /v1/audio/transcriptions — OpenAI Whisper API drop-in.
// Accepts EITHER multipart/form-data (file=@clip.mp3, exactly what the official openai SDK sends)
// OR a JSON body {"url": "..."} / {"audio_base64": "...", "filename": "..."}.
async function handleAudioTranscribe(req) {
  const key = keyOf(req);
  if (!key) return err("Missing API key (Authorization: Bearer rk_... or X-API-Key)", 401, "authentication_error");
  const ctype = (req.headers.get("Content-Type") || "").toLowerCase();
  let upBody = {};
  let fmt = "json";
  if (ctype.startsWith("multipart/form-data")) {
    let form;
    try { form = await req.formData(); } catch (e) { return err("Invalid multipart/form-data body (attach a 'file' field)", 400); }
    const file = form.get("file");
    if (!file || typeof file === "string") return err("'file' audio upload is required (multipart/form-data field 'file')", 400);
    const buf = await file.arrayBuffer();
    if (!buf || !buf.byteLength) return err("Empty audio file", 400);
    if (buf.byteLength > 12_000_000) return err("Audio file exceeds the 12MB limit", 413, "invalid_request_error", "file_too_large");
    upBody.audio_base64 = toBase64(buf);
    upBody.filename = String(file.name || form.get("filename") || "audio.mp3").slice(0, 64);
    if (form.get("language")) upBody.language = String(form.get("language")).slice(0, 8);
    const rf = String(form.get("response_format") || "json");
    fmt = rf;
    if (rf === "verbose_json") upBody.summarize = false;
    const wantSummary = String(form.get("summarize") || "").toLowerCase();
    if (wantSummary === "true" || wantSummary === "1") upBody.summarize = true;
  } else {
    let body;
    try { body = await req.json(); } catch (e) { return err("Invalid JSON body (or send multipart/form-data with 'file')", 400); }
    if (!body || typeof body !== "object") return err("JSON object or multipart/form-data body required", 400);
    if (body.url || body.audio_url) upBody.url = String(body.url || body.audio_url);
    else if (body.audio_base64 || body.audioBase64 || body.base64 || body.file_b64) upBody.audio_base64 = String(body.audio_base64 || body.audioBase64 || body.base64 || body.file_b64);
    else return err("Provide multipart 'file', or JSON 'url' / 'audio_base64'", 400);
    if (body.filename) upBody.filename = String(body.filename).slice(0, 64);
    if (body.language || body.language_code) upBody.language = String(body.language || body.language_code).slice(0, 8);
    if (body.summarize || body.summary) upBody.summarize = true;
    if (body.response_format) fmt = String(body.response_format);
  }
  const up = await upstream("/v1/ai-audio-transcribe", upBody, key, 60000);
  if (!up.data || !up.data.ok || !Array.isArray(up.data.items) || !up.data.items.length) {
    if ((up.data && up.data.code === "source_unavailable") || (up.status >= 500 && /502|source did not answer|unavailable|bad gateway/i.test(String(up.text || "")))) {
      return err("Could not transcribe this audio (decode failed or upstream unavailable): " + String((up.data && up.data.error) || up.text || "").slice(0, 140) + " — send a valid mp3/wav/ogg/m4a/webm <= 12MB", 422, "invalid_request_error", "audio_unreadable");
    }
    return upstreamError(up);
  }
  const item = up.data.items[0] || {};
  const text = String(item.text == null ? "" : item.text);
  const extra = { ...radarQuotaHeaders(up) };
  if (up.data.usage) {
    extra["X-Radar-Quota-Used"] = String(up.data.usage.used);
    extra["X-Radar-Quota-Limit"] = String(up.data.usage.quota);
  }
  if (fmt === "text" || fmt === "srt" || fmt === "vtt") {
    return new Response(fmt === "text" ? text : text, { status: 200, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", ...CORS, ...extra } });
  }
  if (fmt === "verbose_json") {
    return json({
      task: "transcribe",
      language: item.language || upBody.language || "auto",
      duration: item.durationSec != null ? item.durationSec : null,
      text,
      segments: [],
      model: item.model || "whisper-large-v3-turbo",
      latency_ms: item.latencyMs != null ? item.latencyMs : null,
      summary: item.summary || null,
    }, 200, extra);
  }
  return json({
    text,
    language: item.language || upBody.language || "auto",
    duration: item.durationSec != null ? item.durationSec : null,
    model: item.model || "whisper-large-v3-turbo",
    latency_ms: item.latencyMs != null ? item.latencyMs : null,
    summary: item.summary || null,
    bytes_processed: item.bytesProcessed != null ? item.bytesProcessed : null,
  }, 200, extra);
}

function handleTrialKeyInfo() {
  // Keys must be minted directly from the caller's own IP (POST radarbg.com/api/trial-key is
  // IP-idempotent for 30 days; minting via Worker egress would collapse every user onto one key).
  return json({
    ok: true, free_calls: 100, estimated_value_usd: 0.50,
    how_to_mint: "curl -s -X POST https://radarbg.com/api/trial-key -H 'Content-Type: application/json' -d '{\"email\":\"you@company.com\"}'",
    note: "Mint from your own machine/CI (not through this Worker) so the key is bound to your IP and gets the full 100 calls.",
    openai: { base_url: "https://radar-openai-gateway.saft-validator.workers.dev/v1", api_key: "rk_...", whisper: "POST /v1/audio/transcriptions (multipart file, OpenAI SDK audio.transcriptions.create)" },
    upgrade: { card: UP + "/pricing", usdc_pass: UP + "/pay-usdc", agency: UP + "/pricing#agency250" },
  }, 200);
}

async function handleUsage(req) {
  const key = keyOf(req);
  if (!key) return err("Missing API key (Authorization: Bearer rk_... or X-API-Key)", 401, "authentication_error");
  const r = await fetch(UP + "/v1/usage", { headers: { "Accept": "application/json", "X-API-Key": key, "Authorization": "Bearer " + key, "User-Agent": "radar-openai-gateway/1.0" } });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) return json({ error: { message: (d && d.error) || "usage upstream HTTP " + r.status, type: "upstream_error" } }, r.status);
  return json({ ...d, remaining: d.left != null ? d.left : (d.quota != null && d.used != null ? d.quota - d.used : null) }, 200);
}

export default {
  async fetch(req) {
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    try {
      if (req.method === "GET" && (path === "/" || path === "/health" || path === "/v1")) {
        return json({
          ok: true, service: "radar-openai-gateway", version: "1.1.0",
          openai_sdk: { base_url: url.origin + "/v1", api_key: "rk_...", mint_key: "POST " + UP + "/api/trial-key from your own machine (free 100 calls, no card)" },
          endpoints: ["GET /v1/models", "GET /v1/trial-key", "GET /v1/usage", "POST /v1/chat/completions", "POST /v1/ai-chat-completions", "POST /v1/audio/transcriptions", "POST /v1/ai-structured-extract", "POST /v1/structured-extract", "POST /v1/serp-live-search", "POST /v1/serp"],
          upstream: UP + "/ai-gateway?ref=openai-gateway-worker",
          trial_key: "POST " + UP + "/api/trial-key",
          upgrade: { card: UP + "/pricing", usdc_pass: UP + "/pay-usdc", x402: UP + "/x402" },
        }, 200);
      }
      if (req.method === "GET" && path === "/v1/models") return await handleModels(req);
      if (req.method === "GET" && (path === "/v1/trial-key" || path === "/trial-key")) return handleTrialKeyInfo();
      if (req.method === "POST" && (path === "/v1/trial-key" || path === "/trial-key")) return json({ error: { message: "Mint directly from your own machine: POST https://radarbg.com/api/trial-key (no card, 100 calls)", type: "invalid_request_error", code: "mint_directly" } }, 400);
      if (req.method === "GET" && path === "/v1/usage") return await handleUsage(req);
      if (req.method === "POST" && (path === "/v1/chat/completions" || path === "/chat/completions")) return await handleChat(req);
      if (req.method === "POST" && (path === "/v1/ai-chat-completions" || path === "/ai-chat-completions")) return await handleChat(req);
      if (req.method === "POST" && (path === "/v1/ai-structured-extract" || path === "/v1/structured-extract" || path === "/structured-extract")) {
        return await handleAlias(req, "/v1/ai-structured-extract");
      }
      if (req.method === "POST" && (path === "/v1/serp-live-search" || path === "/v1/serp" || path === "/serp")) {
        return await handleAlias(req, "/v1/serp-live-search");
      }
      if (req.method === "POST" && (path === "/v1/audio/transcriptions" || path === "/audio/transcriptions")) return await handleAudioTranscribe(req);
      if (req.method === "POST" && path === "/v1/ai-audio-transcribe") return await handleAlias(req, "/v1/ai-audio-transcribe");
      return json({ error: { message: "Not found: " + req.method + " " + path + " — see GET / for endpoints", type: "invalid_request_error", code: "not_found", param: null } }, 404);
    } catch (e) {
      return err("Gateway error: " + (e && e.message ? e.message : String(e)), 502, "upstream_error");
    }
  },
};
