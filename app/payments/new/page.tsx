import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { InboxIcon } from "@/components/icons";
import { ScreenNotice } from "@/components/screen-states";
import { getProfile } from "@/lib/auth/profile";
import { listMyAccounts } from "@/lib/payments/queries";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatMoney } from "@/lib/trip-account/calc";
import { createPayment } from "../actions";
import { PaymentForm } from "../payment-form";

export default async function NewPaymentPage() {
  const supabase = await createClient();
  const profile = await getProfile(supabase);

  if (!profile) {
    redirect("/login");
  }
  if (profile.role !== "tourist") {
    redirect("/payments");
  }

  const { accounts, error } = await listMyAccounts(supabase);
  const account = accounts[0];

  if (error || !account) {
    return (
      <AppShell title="Новый платёж" backHref="/payments">
        <ScreenNotice
          tone="danger"
          icon={<InboxIcon className="size-6" />}
          title="Счёт поездки не найден"
          description={
            error
              ? `База вернула ошибку: ${error}`
              : "Счёт появится после заселения. Обратитесь на стойку регистрации."
          }
          actionLabel="К платежам"
          actionHref="/payments"
        />
      </AppShell>
    );
  }

  if (account.remainingCents <= 0) {
    return (
      <AppShell title="Новый платёж" backHref="/payments">
        <ScreenNotice
          icon={<InboxIcon className="size-6" />}
          title="Остаток уже оплачен"
          description="По этому счёту не осталось суммы к оплате."
          actionLabel="К платежам"
          actionHref="/payments"
        />
      </AppShell>
    );
  }

  return (
    <AppShell title="Новый платёж" backHref="/payments">
      <section className="rounded-card border border-line bg-surface p-5 shadow-card md:mx-auto md:w-full md:max-w-xl md:p-6">
        <p className="text-caption text-secondary">Остаток к оплате</p>
        <p className="mt-1 text-display font-semibold text-primary">
          {formatMoney(account.remainingCents)}
        </p>
        <p className="mt-1 text-caption text-secondary">
          Номер {account.roomNumber} · {account.hotelName} · до{" "}
          {formatDate(account.dueDate)}
        </p>

        <div className="mt-5">
          <PaymentForm
            action={createPayment}
            initial={{ amount: "", comment: "", fieldErrors: {} }}
            submitLabel="Создать платёж"
            remainingCents={account.remainingCents}
          />
        </div>
      </section>
    </AppShell>
  );
}
