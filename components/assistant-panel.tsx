"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import type { LlmState } from "@/lib/screen-state";

const examples = [
  "Сколько осталось оплатить?",
  "Когда срок оплаты?",
  "Что делать после оплаты?",
];

const previewErrors: Record<Exclude<LlmState, "loading">, string> = {
  error: "Помощник не смог ответить. Попробуйте ещё раз.",
  timeout: "Сервис модели не ответил вовремя. Попробуйте ещё раз.",
};

const inputClass =
  "min-h-11 w-full rounded-control border border-line bg-surface px-4 py-3 text-body text-ink outline-none placeholder:text-secondary/60 focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60";

export interface AssistantPanelProps {
  preview?: LlmState | null;
}

export function AssistantPanel({ preview = null }: AssistantPanelProps) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const previewMode = preview !== null;
  const loading = pending || preview === "loading";
  const shownError =
    preview && preview !== "loading" ? previewErrors[preview] : error;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (previewMode) return;
    const trimmed = question.trim();

    if (trimmed.length < 3) {
      setError("Напишите вопрос подробнее.");
      setAnswer("");
      return;
    }

    setPending(true);
    setError("");
    setAnswer("");

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: trimmed }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        answer?: unknown;
        error?: unknown;
      };

      if (!response.ok) {
        setError(
          typeof data.error === "string"
            ? data.error
            : "Помощник не смог ответить. Попробуйте ещё раз.",
        );
        return;
      }

      setAnswer(String(data.answer ?? ""));
    } catch {
      setError("Не удалось связаться с помощником. Проверьте соединение.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mt-4 flex flex-col gap-3">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
        <label htmlFor="assistant-question" className="text-caption text-secondary">
          Вопрос по счёту
        </label>
        <textarea
          id="assistant-question"
          name="question"
          rows={2}
          maxLength={500}
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Например: сколько мне осталось оплатить?"
          className={inputClass}
          disabled={previewMode}
        />

        <div className="flex flex-wrap gap-2">
          {examples.map((example) => (
            <Button
              key={example}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setQuestion(example)}
              disabled={previewMode}
            >
              {example}
            </Button>
          ))}
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={loading || previewMode}
          className="w-full md:w-auto"
        >
          {loading ? "Спрашиваем…" : "Спросить"}
        </Button>
      </form>

      <div aria-live="polite">
        {loading ? (
          <p
            role="status"
            className="rounded-control border border-line bg-canvas px-4 py-3 text-caption text-secondary"
          >
            Помощник готовит ответ…
          </p>
        ) : null}
        {answer && !loading ? (
          <p
            role="status"
            className="rounded-control border border-line bg-canvas px-4 py-3 text-caption text-ink"
          >
            {answer}
          </p>
        ) : null}
      </div>

      {shownError ? (
        <p
          role="alert"
          className="rounded-control border border-danger/30 bg-canvas px-4 py-3 text-caption text-danger"
        >
          {shownError}
        </p>
      ) : null}
    </div>
  );
}
