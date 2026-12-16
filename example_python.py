"""Minimal OpenAI SDK example against Radar's gateway. pip install openai

Direct base URL: https://radarbg.com/v1 (verified 2026-12-16, non-streaming chat + /v1/models + /v1/usage).
Use the Worker base URL for SSE streaming or OpenAI multipart Whisper uploads.
"""
import os
from openai import OpenAI

KEY = os.environ.get("RADAR_API_KEY", "")
client = OpenAI(base_url="https://radarbg.com/v1", api_key=KEY, timeout=30)
r = client.chat.completions.create(
    model="fast",  # fast, smart, qwen ($0.002/call)
    messages=[{"role": "user", "content": "Say ok in one word"}],
)
print(r.choices[0].message.content)
for m in client.models.list().data[:3]:
    print(m.id)

# SSE streaming + Whisper multipart are provided by the companion Worker:
# worker = OpenAI(base_url="https://radar-openai-gateway.saft-validator.workers.dev/v1", api_key=KEY, timeout=60)
# stream = worker.chat.completions.create(model="fast", stream=True, messages=[{"role":"user","content":"Count 1 to 3"}])
# for chunk in stream: print(chunk.choices[0].delta.content or "", end="")
# with open("meeting.mp3", "rb") as f:
#     tr = worker.audio.transcriptions.create(model="whisper-1", file=f)
#     print(tr.text)
