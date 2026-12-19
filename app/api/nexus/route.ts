import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const FIREWORKS_URL = "https://api.fireworks.ai/inference/v1/chat/completions";
const MAX_MESSAGES = 12;
const MAX_CONTENT_CHARS = 24_000;

interface NexusRequest {
  messages: { role: "system" | "user" | "assistant"; content: string }[];
  temperature?: number;
  max_tokens?: number;
}

function validateBody(body: unknown): NexusRequest | string {
  if (!body || typeof body !== "object") return "Request body must be JSON";
  const b = body as Record<string, unknown>;
  if (!Array.isArray(b.messages) || b.messages.length === 0) return "messages must be a non-empty array";
  if (b.messages.length > MAX_MESSAGES) return `messages must contain at most ${MAX_MESSAGES} entries`;
  const messages: NexusRequest["messages"] = [];
  for (const m of b.messages) {
    if (!m || typeof m !== "object") return "Invalid message";
    const msg = m as Record<string, unknown>;
    if (msg.role !== "system" && msg.role !== "user" && msg.role !== "assistant") return "Invalid message role";
    if (typeof msg.content !== "string" || msg.content.length === 0) return "Invalid message content";
    if (msg.content.length > MAX_CONTENT_CHARS) return "Message content too long";
    messages.push({ role: msg.role, content: msg.content });
  }
  const temperature = typeof b.temperature === "number" ? Math.min(Math.max(b.temperature, 0), 1) : 0.1;
  // Reasoning models spend tokens thinking before answering; allow generous caps (e.g. codegen / claim checks).
  const max_tokens = typeof b.max_tokens === "number" ? Math.min(Math.max(Math.round(b.max_tokens), 16), 12000) : 2000;
  return { messages, temperature, max_tokens };
}

export async function POST(req: Request): Promise<Response> {
  const apiKey = process.env.FIREWORKS_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "Server is missing FIREWORKS_API_KEY" }, { status: 500 });
  }
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = validateBody(raw);
  if (typeof parsed === "string") return NextResponse.json({ error: parsed }, { status: 400 });

  const started = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 58_000);
  try {
    const upstream = await fetch(FIREWORKS_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "proofsheet",
        "X-Title": "ProofSheet",
      },
      body: JSON.stringify({
        model: "auto",
        messages: parsed.messages,
        temperature: parsed.temperature,
        max_tokens: parsed.max_tokens,
        stream: false,
      }),
      signal: controller.signal,
    });
    const latencyMs = Date.now() - started;
    const text = await upstream.text();
    if (!upstream.ok) {
      let detail = text.slice(0, 400);
      try {
        const j = JSON.parse(text) as { error?: { message?: string } };
        if (j.error?.message) detail = j.error.message;
      } catch {
        // keep raw detail
      }
      return NextResponse.json({ error: `Nexus upstream error (${upstream.status}): ${detail}` }, { status: 502 });
    }
    const data = JSON.parse(text) as {
      model?: string;
      choices?: { message?: { content?: string } }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number; cost?: number };
    };
    const content = data.choices?.[0]?.message?.content ?? "";
    const servedModel = upstream.headers.get("x-firerouter-served-model") ?? data.model ?? "auto";
    return NextResponse.json({
      content,
      servedModel,
      latencyMs,
      usage: {
        promptTokens: data.usage?.prompt_tokens ?? 0,
        completionTokens: data.usage?.completion_tokens ?? 0,
        costUsd: typeof data.usage?.cost === "number" ? data.usage.cost : 0,
      },
    });
  } catch (e) {
    const err = e as Error;
    const message = err.name === "AbortError" ? "Nexus request timed out" : `Nexus request failed: ${err.message}`;
    return NextResponse.json({ error: message }, { status: 504 });
  } finally {
    clearTimeout(timeout);
  }
}
