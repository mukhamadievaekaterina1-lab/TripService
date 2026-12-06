export interface PaymentInput {
  amount: string;
  comment: string;
}

export interface PaymentValidation {
  amount: string;
  comment: string;
  amountCents: number;
  fieldErrors: {
    amount?: string;
    comment?: string;
  };
}

// Один валидатор на браузер и на сервер: форма показывает ошибку сразу,
// серверный экшен повторяет проверку и не доверяет тому, что пришло из формы.
export function validatePaymentInput(input: PaymentInput): PaymentValidation {
  const amount = input.amount.trim();
  const comment = input.comment.trim();
  const fieldErrors: PaymentValidation["fieldErrors"] = {};
  let amountCents = 0;

  const normalized = amount.replace(/\s/g, "").replace(",", ".");

  if (!normalized) {
    fieldErrors.amount = "Укажите сумму";
  } else if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    fieldErrors.amount =
      "Сумма — положительное число, не больше двух знаков после запятой";
  } else {
    amountCents = Math.round(Number(normalized) * 100);
    if (amountCents <= 0) {
      fieldErrors.amount = "Сумма должна быть больше нуля";
    } else if (amountCents > 100000000) {
      fieldErrors.amount = "Сумма слишком большая";
    }
  }

  if (comment.length > 200) {
    fieldErrors.comment = "Комментарий длиннее 200 символов";
  }

  return { amount, comment, amountCents, fieldErrors };
}
