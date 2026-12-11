import type {
  AccountRecord,
  PaymentRecord,
} from "@/lib/payments/queries";
import type { LlmMessage, LlmResult } from "@/lib/llm/client";
import {
  ASSISTANT_SYSTEM_PROMPT,
  buildAccountContext,
  buildAssistantUserMessage,
} from "./context";

export interface AssistantInput {
  question: string;
  account: AccountRecord;
  payments: PaymentRecord[];
  paymentsError?: string | null;
}

export interface AssistantDeps {
  callLlm: (request: {
    system: string;
    messages: LlmMessage[];
  }) => Promise<LlmResult>;
}

export type AssistantResult = LlmResult;

export async function answerAccountQuestion(
  input: AssistantInput,
  deps: AssistantDeps,
): Promise<AssistantResult> {
  const context = buildAccountContext(
    input.account,
    input.payments,
    input.paymentsError,
  );

  const result = await deps.callLlm({
    system: ASSISTANT_SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: buildAssistantUserMessage(input.question, context),
      },
    ],
  });

  if (!result.ok) {
    return result;
  }

  return { ok: true, text: result.text };
}
