export interface LlmMessage {
  role: "user" | "assistant";
  content: string;
}

export type LlmErrorCode =
  | "not_configured"
  | "request_failed"
  | "timeout"
  | "empty_response";

export type LlmResult =
  | { ok: true; text: string }
  | { ok: false; code: LlmErrorCode; error: string };

export interface LlmRequest {
  system: string;
  messages: LlmMessage[];
  maxTokens?: number;
}

// Один клиент для бесплатных OpenAI-совместимых API: Cloudflare Workers AI,
// Gemini, SambaNova, OpenRouter, Groq, локальный Ollama. Провайдер меняется
// переменными, а не кодом, поэтому ключ и адрес не зашиты в репозиторий.
export function isLlmConfigured(): boolean {
  return Boolean(
    process.env.LLM_API_URL &&
      process.env.LLM_API_KEY &&
      process.env.LLM_MODEL,
  );
}

export async function callLlm(request: LlmRequest): Promise<LlmResult> {
  const apiUrl = process.env.LLM_API_URL?.trim();
  const apiKey = process.env.LLM_API_KEY?.trim();
  const model = process.env.LLM_MODEL?.trim();

  if (!apiUrl || !apiKey || !model) {
    return {
      ok: false,
      code: "not_configured",
      error:
        "Помощник не настроен: добавьте LLM_API_URL, LLM_API_KEY и LLM_MODEL в .env.local.",
    };
  }

  let response: Response;

  try {
    response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
        // OpenRouter просит указывать источник запроса; другие провайдеры
        // лишние заголовки игнорируют.
        "http-referer": "https://trip-service-one.vercel.app",
        "x-title": "KeyIn",
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: request.maxTokens ?? 400,
        messages: [
          { role: "system", content: request.system },
          ...request.messages,
        ],
      }),
      signal: AbortSignal.timeout(30_000),
    });
  } catch (error) {
    // Диагностика остаётся в серверном логе: в ответ пользователю
    // техническая причина не попадает, ключ и тело запроса не печатаются.
    if (error instanceof Error && error.name === "TimeoutError") {
      console.error("LLM request timed out");
      return {
        ok: false,
        code: "timeout",
        error: "Сервис модели не ответил вовремя. Попробуйте ещё раз.",
      };
    }
    const reason = error instanceof Error ? error.message : String(error);
    const code =
      error instanceof Error && "cause" in error && error.cause
        ? (error.cause as { code?: string }).code
        : undefined;
    console.error("LLM request failed:", reason, code ?? "");
    return {
      ok: false,
      code: "request_failed",
      error: "Не удалось связаться с сервисом модели.",
    };
  }

  if (!response.ok) {
    return {
      ok: false,
      code: "request_failed",
      error: `Сервис модели ответил кодом ${response.status}.`,
    };
  }

  const payload = (await response.json().catch(() => null)) as {
    choices?: Array<{ message?: { content?: unknown } }>;
  } | null;

  const raw = payload?.choices?.[0]?.message?.content;
  const text = typeof raw === "string" ? raw.trim() : "";

  if (!text) {
    return {
      ok: false,
      code: "empty_response",
      error: "Сервис модели вернул пустой ответ.",
    };
  }

  return { ok: true, text };
}
