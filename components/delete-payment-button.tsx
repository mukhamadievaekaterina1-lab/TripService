"use client";

import { deletePayment } from "@/app/payments/actions";
import { Button } from "@/components/ui/button";

export function DeletePaymentButton({ id }: { id: string }) {
  return (
    <form
      action={deletePayment}
      onSubmit={(event) => {
        if (!window.confirm("Удалить платёж? Действие необратимо.")) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variant="ghost" size="sm" className="text-danger">
        Удалить
      </Button>
    </form>
  );
}
