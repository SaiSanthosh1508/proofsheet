import type { ModelCaller, ModelMessage, ModelResponse } from "./types";

const FIREWORKS_URL = "https://api.fireworks.ai/inference/v1/chat/completions";

/** Server-side (Node scripts only) Nexus Auto caller. Never import from client components. */
export function createDirectCaller(apiKey: string, model = "auto"): ModelCaller {
  return async (messages: ModelMessage[], opts): Promise<ModelResponse> => {
    const started = Date.now();
    const res = await fetch(FIREWORKS_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "proofsheet-eval",
        "X-Title": "ProofSheet",
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: opts?.temperature ?? 0.1,
        max_tokens: opts?.maxTokens ?? 2000,
        stream: false,
      }),
    });
    const latencyMs = Date.now() - started;
    const text = await res.text();
    if (!res.ok) throw new Error(`Nexus upstream error (${res.status}): ${text.slice(0, 300)}`);
    const data = JSON.parse(text) as {
      model?: string;
      choices?: { message?: { content?: string } }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number; cost?: number };
    };
    return {
      content: data.choices?.[0]?.message?.content ?? "",
      servedModel: res.headers.get("x-firerouter-served-model") ?? data.model ?? "auto",
      latencyMs,
      promptTokens: data.usage?.prompt_tokens ?? 0,
      completionTokens: data.usage?.completion_tokens ?? 0,
      costUsd: typeof data.usage?.cost === "number" ? data.usage.cost : 0,
    };
  };
}
