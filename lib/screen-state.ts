export const screenStates = ["loading", "empty", "error", "success"] as const;

export type ScreenState = (typeof screenStates)[number];

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

// Состояние приходит только из адреса: ?state=loading|empty|error|success.
// Неизвестное или отсутствующее значение — успех.
export function readState(value: string | string[] | undefined): ScreenState {
  const raw = firstValue(value);
  return screenStates.find((state) => state === raw) ?? "success";
}

export const payStates = ["form", "loading", "error", "success"] as const;

export type PayScreenState = (typeof payStates)[number];

// У формы оплаты адрес без параметра — сама форма, а не успех:
// успех здесь означает «платёж отправлен».
export function readPayState(value: string | string[] | undefined): PayScreenState {
  const raw = firstValue(value);
  if (raw === "loading" || raw === "error" || raw === "success") return raw;
  return "form";
}

export const llmStates = ["loading", "error", "timeout"] as const;

export type LlmState = (typeof llmStates)[number];

// Превью состояний помощника: ?llm=loading|error|timeout.
// Без параметра или с неизвестным значением панель работает как обычно.
export function readLlmState(
  value: string | string[] | undefined,
): LlmState | null {
  const raw = firstValue(value);
  return llmStates.find((state) => state === raw) ?? null;
}
