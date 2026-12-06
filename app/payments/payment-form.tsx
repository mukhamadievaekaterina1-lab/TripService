"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import type { PaymentFormState } from "@/app/payments/actions";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/trip-account/calc";
import { validatePaymentInput } from "@/lib/payments/validation";
import { cn } from "@/lib/utils";

const inputClass =
  "min-h-11 w-full rounded-control border border-line bg-surface px-4 text-body text-ink outline-none placeholder:text-secondary/60 focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export interface PaymentFormProps {
  action: (
    state: PaymentFormState,
    formData: FormData,
  ) => Promise<PaymentFormState>;
  initial: PaymentFormState;
  submitLabel: string;
  paymentId?: string;
  remainingCents: number;
}

export function PaymentForm({
  action,
  initial,
  submitLabel,
  paymentId,
  remainingCents,
}: PaymentFormProps) {
  const [state, setState] = useState<PaymentFormState>({
    amount: initial.amount,
    comment: initial.comment,
    fieldErrors: {},
  });
  const [pending, startTransition] = useTransition();
  const amountError = state.fieldErrors.amount;
  const commentError = state.fieldErrors.comment;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    // Проверка в браузере: до сервера заведомо неверная сумма не уходит.
    const input = validatePaymentInput({
      amount: String(formData.get("amount") ?? ""),
      comment: String(formData.get("comment") ?? ""),
    });

    if (input.fieldErrors.amount || input.fieldErrors.comment) {
      setState({
        amount: input.amount,
        comment: input.comment,
        fieldErrors: input.fieldErrors,
      });
      return;
    }

    startTransition(async () => {
      const next = await action(
        { amount: input.amount, comment: input.comment, fieldErrors: {} },
        formData,
      );
      if (next) {
        setState(next);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      {paymentId ? <input type="hidden" name="id" value={paymentId} /> : null}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="amount" className="text-caption text-secondary">
          Сумма, $
        </label>
        <input
          id="amount"
          name="amount"
          inputMode="decimal"
          autoComplete="off"
          defaultValue={initial.amount}
          placeholder="60.00"
          aria-invalid={Boolean(amountError)}
          aria-describedby={amountError ? "amount-error" : "amount-hint"}
          className={cn(inputClass, amountError && "border-danger")}
        />
        {amountError ? (
          <p id="amount-error" role="alert" className="text-caption text-danger">
            {amountError}
          </p>
        ) : (
          <p id="amount-hint" className="text-caption text-secondary">
            Остаток к оплате: {formatMoney(remainingCents)}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="comment" className="text-caption text-secondary">
          Комментарий
        </label>
        <textarea
          id="comment"
          name="comment"
          rows={3}
          defaultValue={initial.comment}
          placeholder="Например, оплата остатка картой на стойке"
          aria-invalid={Boolean(commentError)}
          aria-describedby={commentError ? "comment-error" : "comment-hint"}
          className={cn(inputClass, "py-3", commentError && "border-danger")}
        />
        {commentError ? (
          <p id="comment-error" role="alert" className="text-caption text-danger">
            {commentError}
          </p>
        ) : (
          <p id="comment-hint" className="text-caption text-secondary">
            Необязательно, до 200 символов.
          </p>
        )}
      </div>

      {state.formError ? (
        <p
          role="alert"
          className="rounded-control border border-danger/30 bg-canvas px-4 py-3 text-caption text-danger"
        >
          Сервер не принял платёж: {state.formError}
        </p>
      ) : null}

      <div className="flex flex-col gap-2 sm:flex-row-reverse">
        <Button type="submit" size="lg" disabled={pending} className="sm:flex-1">
          {pending ? "Сохраняем…" : submitLabel}
        </Button>
        <Button asChild variant="outline" size="lg" className="sm:flex-1">
          <Link href="/payments">Отмена</Link>
        </Button>
      </div>
    </form>
  );
}
