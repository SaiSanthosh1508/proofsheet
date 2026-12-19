import type { ModelCaller, ModelMessage, ModelResponse } from "./types";

export const callNexusViaProxy: ModelCaller = async (messages: ModelMessage[], opts): Promise<ModelResponse> => {
  const res = await fetch("/api/nexus", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, temperature: opts?.temperature ?? 0.1, max_tokens: opts?.maxTokens ?? 2000 }),
  });
  const data = (await res.json()) as {
    error?: string;
    content?: string;
    servedModel?: string;
    latencyMs?: number;
    usage?: { promptTokens?: number; completionTokens?: number; costUsd?: number };
  };
  if (!res.ok) throw new Error(data.error ?? `Nexus proxy error (${res.status})`);
  return {
    content: data.content ?? "",
    servedModel: data.servedModel ?? "auto",
    latencyMs: data.latencyMs ?? 0,
    promptTokens: data.usage?.promptTokens ?? 0,
    completionTokens: data.usage?.completionTokens ?? 0,
    costUsd: data.usage?.costUsd ?? 0,
  };
};
