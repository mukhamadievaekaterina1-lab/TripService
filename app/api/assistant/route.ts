import { NextResponse } from "next/server";
import { answerAccountQuestion } from "@/lib/assistant/answer";
import { validateQuestion } from "@/lib/assistant/validate";
import { getProfile } from "@/lib/auth/profile";
import { callLlm } from "@/lib/llm/client";
import { listMyAccounts, listPayments } from "@/lib/payments/queries";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const supabase = await createClient();
  const profile = await getProfile(supabase);

  if (!profile) {
    return NextResponse.json({ error: "Нужен вход." }, { status: 401 });
  }
  if (profile.role !== "tourist") {
    return NextResponse.json(
      { error: "Помощник по счёту доступен туристу." },
      { status: 403 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Тело запроса должно быть JSON." },
      { status: 400 },
    );
  }

  const question =
    body && typeof body === "object" && "question" in body
      ? (body as { question?: unknown }).question
      : undefined;
  const validation = validateQuestion(question);

  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const [{ accounts, error: accountError }, { payments, error: paymentsError }] =
    await Promise.all([listMyAccounts(supabase), listPayments(supabase)]);
  const account = accounts[0];

  if (accountError || !account) {
    return NextResponse.json(
      {
        error: accountError
          ? `Не удалось загрузить счёт: ${accountError}`
          : "Счёт поездки не найден.",
      },
      { status: 409 },
    );
  }

  const result = await answerAccountQuestion(
    {
      question: validation.question,
      account,
      payments,
      paymentsError,
    },
    { callLlm },
  );

  if (!result.ok) {
    const status =
      result.code === "not_configured"
        ? 503
        : result.code === "timeout"
          ? 504
          : 502;
    return NextResponse.json({ error: result.error }, { status });
  }

  return NextResponse.json({ answer: result.text });
}
