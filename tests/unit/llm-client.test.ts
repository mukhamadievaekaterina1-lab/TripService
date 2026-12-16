import { afterEach, describe, expect, it, vi } from "vitest";
import { callLlm, isLlmConfigured } from "@/lib/llm/client";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("клиент LLM", () => {
  it("без настроек возвращает not_configured и не идёт в сеть", async () => {
    vi.stubEnv("LLM_API_URL", "");
    vi.stubEnv("LLM_API_KEY", "");
    vi.stubEnv("LLM_MODEL", "");

    const result = await callLlm({
      system: "system",
      messages: [{ role: "user", content: "question" }],
    });

    expect(result).toMatchObject({ ok: false, code: "not_configured" });
    expect(isLlmConfigured()).toBe(false);
  });

  it("разбирает ответ OpenAI-совместимого API и передаёт модель", async () => {
    vi.stubEnv("LLM_API_URL", "https://example.test/v1/chat/completions");
    vi.stubEnv("LLM_API_KEY", "test-key");
    vi.stubEnv("LLM_MODEL", "test-model");

    const fetchMock = vi.fn(
      async (_input: string, _init?: RequestInit) =>
        new Response(
          JSON.stringify({
            choices: [{ message: { content: "  Ответ  " } }],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await callLlm({
      system: "system",
      messages: [{ role: "user", content: "question" }],
    });

    expect(result).toEqual({ ok: true, text: "Ответ" });
    expect(fetchMock).toHaveBeenCalledOnce();

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://example.test/v1/chat/completions");

    const headers = init?.headers as Record<string, string>;
    expect(headers.authorization).toBe("Bearer test-key");

    const body = JSON.parse(String(init?.body)) as {
      model: string;
      messages: Array<{ role: string; content: string }>;
    };
    expect(body.model).toBe("test-model");
    expect(body.messages).toEqual([
      { role: "system", content: "system" },
      { role: "user", content: "question" },
    ]);
  });

  it("не подменяет ошибку HTTP выдуманным ответом", async () => {
    vi.stubEnv("LLM_API_URL", "https://example.test/v1/chat/completions");
    vi.stubEnv("LLM_API_KEY", "test-key");
    vi.stubEnv("LLM_MODEL", "test-model");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("no", { status: 429 })),
    );

    const result = await callLlm({
      system: "system",
      messages: [{ role: "user", content: "question" }],
    });

    expect(result).toMatchObject({
      ok: false,
      code: "request_failed",
    });
  });

  it("таймаут запроса возвращает code timeout, а не общий request_failed", async () => {
    vi.stubEnv("LLM_API_URL", "https://example.test/v1/chat/completions");
    vi.stubEnv("LLM_API_KEY", "test-key");
    vi.stubEnv("LLM_MODEL", "test-model");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new DOMException(
          "The operation was aborted due to timeout",
          "TimeoutError",
        );
      }),
    );
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await callLlm({
      system: "system",
      messages: [{ role: "user", content: "question" }],
    });

    expect(result).toMatchObject({
      ok: false,
      code: "timeout",
      error: "Сервис модели не ответил вовремя. Попробуйте ещё раз.",
    });
    expect(log).toHaveBeenCalledWith("LLM request timed out");
  });

  it("пустой content считается пустым ответом", async () => {
    vi.stubEnv("LLM_API_URL", "https://example.test/v1/chat/completions");
    vi.stubEnv("LLM_API_KEY", "test-key");
    vi.stubEnv("LLM_MODEL", "test-model");
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ choices: [{ message: {} }] }), {
            status: 200,
            headers: { "content-type": "application/json" },
          }),
      ),
    );

    const result = await callLlm({
      system: "system",
      messages: [{ role: "user", content: "question" }],
    });

    expect(result).toMatchObject({ ok: false, code: "empty_response" });
  });
});
