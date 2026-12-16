import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { AssistantPanel } from "@/components/assistant-panel";
import { AlertIcon, InboxIcon } from "@/components/icons";
import { PaymentCard } from "@/components/payment-card";
import { ScreenNotice } from "@/components/screen-states";
import { SignOutButton } from "@/components/sign-out-button";
import { Button } from "@/components/ui/button";
import { getProfile, roleLabel } from "@/lib/auth/profile";
import { listMyAccounts, listPayments } from "@/lib/payments/queries";
import { readLlmState } from "@/lib/screen-state";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatMoney } from "@/lib/trip-account/calc";

const savedMessages: Record<string, string> = {
  created: "Платёж создан и ждёт подтверждения администратора.",
  updated: "Изменения сохранены.",
  deleted: "Платёж удалён.",
  confirmed: "Платёж отмечен оплаченным.",
  insufficient: "Платёж отмечен как «недостаточно средств».",
};

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string; llm?: string }>;
}) {
  const params = await searchParams;
  const llmPreview = readLlmState(params.llm);
  const supabase = await createClient();
  const profile = await getProfile(supabase);

  if (!profile) {
    redirect("/login");
  }

  const { payments, error: loadError } = await listPayments(supabase);
  const { accounts } = await listMyAccounts(supabase);
  const account = accounts[0];

  const saved = params.saved ? savedMessages[params.saved] : undefined;
  const actionError = params.error;

  const hotelName = account?.hotelName ?? payments[0]?.hotelName ?? null;
  const canCreate =
    profile.role === "tourist" && Boolean(account) && (account?.remainingCents ?? 0) > 0;

  return (
    <AppShell title="Платежи" actions={<SignOutButton />}>
      <section className="rounded-card border border-line bg-surface p-5 shadow-card md:p-6">
        <p className="text-caption uppercase tracking-label text-secondary">
          Вы вошли как
        </p>
        <p className="mt-1 text-title font-semibold">
          {roleLabel[profile.role]} · {profile.fullName || "без имени"}
        </p>
        {profile.role === "tourist" && account ? (
          <p className="mt-2 text-caption text-secondary">
            Номер {account.roomNumber} · {account.hotelName}. Остаток к оплате:{" "}
            <span className="font-semibold text-ink">
              {formatMoney(account.remainingCents)}
            </span>{" "}
            до {formatDate(account.dueDate)}.
          </p>
        ) : null}
        {profile.role === "admin" ? (
          <p className="mt-2 text-caption text-secondary">
            {hotelName
              ? `Отель ${hotelName}. Видны платежи гостей этого отеля.`
              : "Платежи гостей вашего отеля."}
          </p>
        ) : null}
      </section>

      {profile.role === "tourist" && account ? (
        <section className="rounded-card border border-line bg-surface p-5 shadow-card md:p-6">
          <h2 className="text-title font-semibold">Помощник по счёту</h2>
          <p className="mt-1 text-caption text-secondary">
            Спросите об остатке, сроке или статусе платежа. Ответ строится
            только по данным вашего счёта.
          </p>
          <AssistantPanel preview={llmPreview} />
        </section>
      ) : null}

      {actionError ? (
        <p
          role="alert"
          className="rounded-control border border-danger/30 bg-surface px-4 py-3 text-caption text-danger"
        >
          Не удалось выполнить действие: {actionError}
        </p>
      ) : null}

      {saved ? (
        <p
          role="status"
          className="rounded-control border border-success/30 bg-surface px-4 py-3 text-caption text-success"
        >
          {saved}
        </p>
      ) : null}

      {loadError ? (
        <ScreenNotice
          tone="danger"
          icon={<AlertIcon className="size-6" />}
          title="Не удалось загрузить платежи"
          description={`База вернула ошибку: ${loadError}`}
          actionLabel="Повторить"
          actionHref="/payments"
        />
      ) : null}

      {!loadError && payments.length === 0 ? (
        <ScreenNotice
          icon={<InboxIcon className="size-6" />}
          title={
            profile.role === "admin"
              ? "В отеле пока нет платежей"
              : "Платежей пока нет"
          }
          description={
            profile.role === "admin"
              ? "Платежи появятся здесь, когда гости создадут их в приложении."
              : canCreate && account
                ? `Остаток ${formatMoney(account.remainingCents)} ждёт оплаты. Создайте платёж — администратор подтвердит его.`
                : "Остаток по счёту уже оплачен."
          }
          actionLabel={canCreate ? "Создать платёж" : "Обновить"}
          actionHref={canCreate ? "/payments/new" : "/payments"}
        />
      ) : null}

      {!loadError && payments.length > 0 ? (
        <>
          {canCreate ? (
            <Button asChild size="lg" className="w-full md:w-auto">
              <Link href="/payments/new">Новый платёж</Link>
            </Button>
          ) : null}

          <ul className="flex flex-col gap-4 md:grid md:grid-cols-2 md:gap-5">
            {payments.map((payment) => (
              <li key={payment.id}>
                <PaymentCard payment={payment} role={profile.role} />
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </AppShell>
  );
}
