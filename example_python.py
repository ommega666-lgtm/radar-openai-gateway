"""Minimal OpenAI SDK example against Radar's gateway. pip install openai"""
import os
from openai import OpenAI

BASE = "https://radar-openai-gateway.saft-validator.workers.dev/v1"
KEY = os.environ.get("RADAR_API_KEY", "")
client = OpenAI(base_url=BASE, api_key=KEY, timeout=30)
r = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[{"role": "user", "content": "Say ok in one word"}],
)
print(r.choices[0].message.content)
