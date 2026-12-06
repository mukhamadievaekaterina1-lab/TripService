import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { AlertIcon } from "@/components/icons";
import { ScreenNotice } from "@/components/screen-states";
import { getProfile } from "@/lib/auth/profile";
import { amountInputValue } from "@/lib/payments/format";
import { getPayment, listMyAccounts } from "@/lib/payments/queries";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatMoney } from "@/lib/trip-account/calc";
import { updatePayment } from "../../actions";
import { PaymentForm } from "../../payment-form";

export default async function EditPaymentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const profile = await getProfile(supabase);

  if (!profile) {
    redirect("/login");
  }
  if (profile.role !== "tourist") {
    redirect("/payments");
  }

  const payment = await getPayment(supabase, id);

  if (!payment) {
    return (
      <AppShell title="Изменить платёж" backHref="/payments">
        <ScreenNotice
          tone="danger"
          icon={<AlertIcon className="size-6" />}
          title="Платёж не найден"
          description="Возможно, он удалён или принадлежит другому гостю."
          actionLabel="К платежам"
          actionHref="/payments"
        />
      </AppShell>
    );
  }

  if (payment.status !== "pending") {
    return (
      <AppShell title="Изменить платёж" backHref="/payments">
        <ScreenNotice
          icon={<AlertIcon className="size-6" />}
          title="Платёж уже обработан"
          description="Менять можно только платёж в статусе «Ожидает»."
          actionLabel="К платежам"
          actionHref="/payments"
        />
      </AppShell>
    );
  }

  const { accounts } = await listMyAccounts(supabase);
  const account = accounts.find((item) => item.id === payment.accountId);
  const remainingCents = account?.remainingCents ?? 0;

  return (
    <AppShell title="Изменить платёж" backHref="/payments">
      <section className="rounded-card border border-line bg-surface p-5 shadow-card md:mx-auto md:w-full md:max-w-xl md:p-6">
        <p className="text-caption text-secondary">Остаток к оплате</p>
        <p className="mt-1 text-display font-semibold text-primary">
          {formatMoney(remainingCents)}
        </p>
        <p className="mt-1 text-caption text-secondary">
          Номер {payment.roomNumber} · {payment.hotelName} · до{" "}
          {formatDate(account?.dueDate ?? payment.checkIn)}
        </p>

        <div className="mt-5">
          <PaymentForm
            action={updatePayment}
            initial={{
              amount: amountInputValue(payment.amountCents),
              comment: payment.comment,
              fieldErrors: {},
            }}
            submitLabel="Сохранить"
            paymentId={payment.id}
            remainingCents={remainingCents}
          />
        </div>
      </section>
    </AppShell>
  );
}
