import Link from "next/link";
import { setPaymentStatus } from "@/app/payments/actions";
import { Button } from "@/components/ui/button";
import { DeletePaymentButton } from "@/components/delete-payment-button";
import { PaymentStatusBadge } from "@/components/payment-status-badge";
import type { UserRole } from "@/lib/auth/profile";
import { formatDateTime } from "@/lib/payments/format";
import type { PaymentRecord } from "@/lib/payments/queries";
import { formatDate, formatMoney } from "@/lib/trip-account/calc";

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt>{label}</dt>
      <dd className="text-right text-ink">{value}</dd>
    </div>
  );
}

export function PaymentCard({
  payment,
  role,
}: {
  payment: PaymentRecord;
  role: UserRole;
}) {
  const pending = payment.status === "pending";

  return (
    <article className="rounded-card border border-line bg-surface p-5 shadow-card md:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-title font-semibold">
            {formatMoney(payment.amountCents)}
          </p>
          <p className="mt-1 text-caption text-secondary">
            {payment.hotelName} · номер {payment.roomNumber} · {payment.roomType}
          </p>
        </div>
        <PaymentStatusBadge status={payment.status} />
      </div>

      <dl className="mt-4 flex flex-col gap-1.5 text-caption text-secondary">
        <Meta label="Гость" value={payment.guestName} />
        <Meta
          label="Проживание"
          value={`${formatDate(payment.checkIn)} — ${formatDate(payment.checkOut)}`}
        />
        <Meta label="Создан" value={formatDateTime(payment.createdAt)} />
        {payment.paidAt ? (
          <Meta label="Оплачен" value={formatDateTime(payment.paidAt)} />
        ) : null}
      </dl>

      {payment.comment ? (
        <p className="mt-4 rounded-control bg-canvas px-4 py-3 text-caption text-secondary">
          {payment.comment}
        </p>
      ) : null}

      {role === "tourist" && pending ? (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/payments/${payment.id}/edit`}>Изменить</Link>
          </Button>
          <DeletePaymentButton id={payment.id} />
        </div>
      ) : null}

      {role === "admin" && pending ? (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <form action={setPaymentStatus}>
            <input type="hidden" name="id" value={payment.id} />
            <input type="hidden" name="status" value="paid" />
            <Button type="submit" size="sm">
              Подтвердить оплату
            </Button>
          </form>
          <form action={setPaymentStatus}>
            <input type="hidden" name="id" value={payment.id} />
            <input type="hidden" name="status" value="insufficient" />
            <Button type="submit" variant="outline" size="sm">
              Недостаточно средств
            </Button>
          </form>
        </div>
      ) : null}
    </article>
  );
}
