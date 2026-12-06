"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getProfile } from "@/lib/auth/profile";
import { createClient } from "@/lib/supabase/server";
import { listMyAccounts } from "@/lib/payments/queries";
import { validatePaymentInput } from "@/lib/payments/validation";

export interface PaymentFormState {
  amount: string;
  comment: string;
  fieldErrors: {
    amount?: string;
    comment?: string;
  };
  formError?: string;
}

function humanizeError(message: string): string {
  if (/row-level security/i.test(message)) {
    return "База отклонила запись: для этой роли действие запрещено.";
  }
  if (/duplicate key/i.test(message)) {
    return "Такая запись уже существует.";
  }
  return message;
}

function readForm(formData: FormData) {
  const input = validatePaymentInput({
    amount: String(formData.get("amount") ?? ""),
    comment: String(formData.get("comment") ?? ""),
  });

  return {
    input,
    state: {
      amount: input.amount,
      comment: input.comment,
      fieldErrors: input.fieldErrors,
    } satisfies PaymentFormState,
  };
}

export async function createPayment(
  _prev: PaymentFormState,
  formData: FormData,
): Promise<PaymentFormState> {
  const supabase = await createClient();
  const profile = await getProfile(supabase);
  if (!profile) {
    redirect("/login");
  }

  const { input, state } = readForm(formData);
  if (Object.keys(state.fieldErrors).length > 0) {
    return state;
  }

  if (profile.role !== "tourist") {
    return { ...state, formError: "Создавать платежи может только турист." };
  }

  const { accounts, error: accountError } = await listMyAccounts(supabase);
  const account = accounts[0];
  if (accountError || !account) {
    return {
      ...state,
      formError: "Не нашли счёт поездки. Обратитесь на стойку регистрации.",
    };
  }
  if (account.remainingCents <= 0) {
    return { ...state, formError: "Остаток по счёту уже оплачен." };
  }

  const { error } = await supabase.from("payments").insert({
    account_id: account.id,
    amount_cents: input.amountCents,
    comment: input.comment,
  });

  if (error) {
    return { ...state, formError: humanizeError(error.message) };
  }

  revalidatePath("/payments");
  redirect("/payments?saved=created");
}

export async function updatePayment(
  _prev: PaymentFormState,
  formData: FormData,
): Promise<PaymentFormState> {
  const supabase = await createClient();
  const profile = await getProfile(supabase);
  if (!profile) {
    redirect("/login");
  }

  const id = String(formData.get("id") ?? "");
  const { input, state } = readForm(formData);

  if (!id) {
    return { ...state, formError: "Не нашли платёж. Откройте его из списка." };
  }
  if (Object.keys(state.fieldErrors).length > 0) {
    return state;
  }
  if (profile.role !== "tourist") {
    return { ...state, formError: "Менять платежи может только турист." };
  }

  const { error } = await supabase
    .from("payments")
    .update({ amount_cents: input.amountCents, comment: input.comment })
    .eq("id", id);

  if (error) {
    return { ...state, formError: humanizeError(error.message) };
  }

  revalidatePath("/payments");
  redirect("/payments?saved=updated");
}

export async function deletePayment(formData: FormData) {
  const supabase = await createClient();
  const profile = await getProfile(supabase);
  if (!profile) {
    redirect("/login");
  }

  const id = String(formData.get("id") ?? "");
  if (!id) {
    redirect("/payments?error=" + encodeURIComponent("Не нашли платёж."));
  }

  const { error } = await supabase.from("payments").delete().eq("id", id);
  if (error) {
    redirect(
      "/payments?error=" + encodeURIComponent(humanizeError(error.message)),
    );
  }

  revalidatePath("/payments");
  redirect("/payments?saved=deleted");
}

export async function setPaymentStatus(formData: FormData) {
  const supabase = await createClient();
  const profile = await getProfile(supabase);
  if (!profile) {
    redirect("/login");
  }

  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");

  if (profile.role !== "admin") {
    redirect(
      "/payments?error=" + encodeURIComponent("Статус меняет администратор."),
    );
  }
  if (!id || (status !== "paid" && status !== "insufficient")) {
    redirect("/payments?error=" + encodeURIComponent("Некорректный статус."));
  }

  const { error } = await supabase
    .from("payments")
    .update({ status })
    .eq("id", id);

  if (error) {
    redirect(
      "/payments?error=" + encodeURIComponent(humanizeError(error.message)),
    );
  }

  revalidatePath("/payments");
  redirect(`/payments?saved=${status === "paid" ? "confirmed" : "insufficient"}`);
}
