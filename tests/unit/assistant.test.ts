import { describe, expect, it, vi } from "vitest";
import { answerAccountQuestion } from "@/lib/assistant/answer";
import {
  ASSISTANT_SYSTEM_PROMPT,
  buildAccountContext,
} from "@/lib/assistant/context";
import { validateQuestion } from "@/lib/assistant/validate";
import type { LlmMessage } from "@/lib/llm/client";
import {
  accountFixture,
  paymentFixture,
  paymentsFixture,
} from "../fixtures/payments";

function plain(value: string): string {
  return value.replace(/\u00A0/g, " ");
}

describe("контекст помощника", () => {
  it("передаёт факты счёта и платежи", () => {
    const context = plain(buildAccountContext(accountFixture, paymentsFixture));

    expect(context).toContain("Отель: Hilton");
    expect(context).toContain("Номер: 711 (Deluxe)");
    expect(context).toContain("Баланс счёта: 3 469,52 $");
    expect(context).toContain("Остаток к оплате: 60 $");
    expect(context).toContain("Срок оплаты: 14.12.2026");
    expect(context).toContain("статус: Оплачено");
    expect(context).toContain("статус: Ожидает");
  });

  it("ограничивает историю пятью последними платежами", () => {
    const payments = Array.from({ length: 7 }, (_, index) =>
      paymentFixture({
        id: `payment-${index}`,
        amountCents: (index + 1) * 100,
        status: "pending",
      }),
    );

    const context = buildAccountContext(accountFixture, payments);
    const lines = context.split("\n").filter((line) => line.startsWith("- "));

    expect(lines).toHaveLength(5);
  });

  it("честно говорит, что платежи не загрузились", () => {
    const context = buildAccountContext(
      accountFixture,
      [],
      "permission denied",
    );

    expect(context).toContain("Платежи: не удалось загрузить.");
    expect(context).not.toContain("permission denied");
  });
});

describe("проверка вопроса", () => {
  it("обрезает пробелы и пропускает нормальный вопрос", () => {
    expect(validateQuestion("  Сколько осталось?  ")).toEqual({
      ok: true,
      question: "Сколько осталось?",
    });
  });

  it("отклоняет пустой, короткий и слишком длинный вопрос", () => {
    expect(validateQuestion("")).toMatchObject({ ok: false });
    expect(validateQuestion("ok")).toMatchObject({ ok: false });
    expect(validateQuestion("а".repeat(501))).toMatchObject({ ok: false });
    expect(validateQuestion(42)).toMatchObject({ ok: false });
  });
});

describe("ответ помощника", () => {
  it("передаёт модели системные правила, контекст и вопрос", async () => {
    const callLlm = vi.fn(
      async (_request: { system: string; messages: LlmMessage[] }) => ({
        ok: true as const,
        text: "Ответ",
      }),
    );

    const result = await answerAccountQuestion(
      {
        question: "Сколько осталось оплатить?",
        account: accountFixture,
        payments: paymentsFixture,
      },
      { callLlm },
    );

    expect(result).toEqual({ ok: true, text: "Ответ" });
    expect(callLlm).toHaveBeenCalledOnce();

    const request = callLlm.mock.calls[0][0];
    expect(request.system).toBe(ASSISTANT_SYSTEM_PROMPT);
    expect(request.messages).toHaveLength(1);
    expect(request.messages[0].role).toBe("user");
    expect(plain(request.messages[0].content)).toContain(
      "Остаток к оплате: 60 $",
    );
    expect(request.messages[0].content).toContain(
      "Сколько осталось оплатить?",
    );
  });

  it("возвращает ошибку модели без выдуманного ответа", async () => {
    const callLlm = vi.fn(
      async (_request: { system: string; messages: LlmMessage[] }) => ({
        ok: false as const,
        code: "not_configured" as const,
        error: "нет ключа",
      }),
    );

    const result = await answerAccountQuestion(
      {
        question: "Сколько осталось?",
        account: accountFixture,
        payments: paymentsFixture,
      },
      { callLlm },
    );

    expect(result).toEqual({
      ok: false,
      code: "not_configured",
      error: "нет ключа",
    });
  });
});
