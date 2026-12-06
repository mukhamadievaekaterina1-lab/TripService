import type { PaymentStatus } from "@/lib/payments/queries";
import { cn } from "@/lib/utils";

const labels: Record<PaymentStatus, string> = {
  pending: "Ожидает",
  paid: "Оплачено",
  insufficient: "Недостаточно средств",
};

const tones: Record<PaymentStatus, string> = {
  pending: "bg-muted text-primary",
  paid: "bg-success/10 text-success",
  insufficient: "bg-canvas text-danger",
};

export function PaymentStatusBadge({
  status,
  className,
}: {
  status: PaymentStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-pill px-3 py-1 text-caption font-semibold",
        tones[status],
        className,
      )}
    >
      {labels[status]}
    </span>
  );
}
