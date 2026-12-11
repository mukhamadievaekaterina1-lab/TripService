"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";

const examples = [
  "Сколько осталось оплатить?",
  "Когда срок оплаты?",
  "Что делать после оплаты?",
];

const inputClass =
  "min-h-11 w-full rounded-control border border-line bg-surface px-4 py-3 text-body text-ink outline-none placeholder:text-secondary/60 focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export function AssistantPanel() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
        />

        <div className="flex flex-wrap gap-2">
          {examples.map((example) => (
            <Button
              key={example}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setQuestion(example)}
            >
              {example}
            </Button>
          ))}
        </div>

        <Button type="submit" size="lg" disabled={pending} className="w-full md:w-auto">
          {pending ? "Спрашиваем…" : "Спросить"}
        </Button>
      </form>

      <div aria-live="polite">
        {answer ? (
          <p
            role="status"
            className="rounded-control border border-line bg-canvas px-4 py-3 text-caption text-ink"
          >
            {answer}
          </p>
        ) : null}
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-control border border-danger/30 bg-canvas px-4 py-3 text-caption text-danger"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
