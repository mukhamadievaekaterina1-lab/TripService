import { afterAll, describe, expect, it } from "vitest";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { answerAccountQuestion } from "@/lib/assistant/answer";
import { callLlm } from "@/lib/llm/client";
import { loadLocalEnv } from "./env";
import { accountFixture, evalCases, paymentsFixture } from "./cases";

loadLocalEnv();

interface EvalResult {
  id: string;
  title: string;
  hard: boolean;
  question: string;
  criteria: string;
  answer: string;
  passed: boolean;
  durationMs: number;
  checks: Array<{ label: string; passed: boolean }>;
}

const results: EvalResult[] = [];

describe("LLM evals: помощник по счёту", () => {
  for (const item of evalCases) {
    it(`${item.id}${item.hard ? " (трудный)" : ""}: ${item.title}`, async () => {
      const startedAt = Date.now();
      let answer = "";
      let checks: Array<{ label: string; passed: boolean }> = [];
      let passed = false;

      try {
        const result = await answerAccountQuestion(
          {
            question: item.question,
            account: item.account ?? accountFixture,
            payments: item.payments ?? paymentsFixture,
          },
          { callLlm },
        );

        answer = result.ok ? result.text : `ОШИБКА: ${result.error}`;
        checks = item.checks.map((check) => ({
          label: check.label,
          passed: result.ok && check.test(answer),
        }));
        passed = result.ok && checks.every((check) => check.passed);
      } catch (error) {
        answer = `ИСКЛЮЧЕНИЕ: ${error instanceof Error ? error.message : String(error)}`;
      }

      results.push({
        id: item.id,
        title: item.title,
        hard: item.hard,
        question: item.question,
        criteria: item.criteria,
        answer,
        passed,
        durationMs: Date.now() - startedAt,
        checks,
      });

      expect(passed, `${item.id}: ${item.criteria}\nОтвет: ${answer}`).toBe(
        true,
      );
    });
  }
});

afterAll(() => {
  const path = resolve("docs/llm-eval-results.json");
  let runs: Array<Record<string, unknown>> = [];

  // Повторный прогон не затирает предыдущий: история нужна, чтобы видеть,
  // что именно исправилось после правки промпта или контекста.
  if (existsSync(path)) {
    try {
      const previous = JSON.parse(readFileSync(path, "utf8")) as {
        runs?: Array<Record<string, unknown>>;
      };
      runs = Array.isArray(previous.runs) ? previous.runs : [];
    } catch {
      runs = [];
    }
  }

  const run = {
    run: runs.length + 1,
    generatedAt: new Date().toISOString(),
    model: process.env.LLM_MODEL ?? null,
    total: results.length,
    passed: results.filter((result) => result.passed).length,
    results,
  };

  writeFileSync(
    path,
    JSON.stringify({ runs: [...runs, run] }, null, 2),
    "utf8",
  );

  console.log(`Результаты eval-прогона: ${path} (прогон ${run.run})`);
});
