import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { KeyIcon } from "@/components/icons";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Вход — KeyIn",
};

export default function LoginPage() {
  return (
    <AppShell title="Вход">
      <section className="w-full rounded-card border border-line bg-surface p-6 shadow-card md:mx-auto md:max-w-md md:p-8">
        <span
          aria-hidden="true"
          className="flex size-12 items-center justify-center rounded-pill bg-muted text-primary"
        >
          <KeyIcon className="size-6" />
        </span>
        <h1 className="mt-4 text-title font-semibold">Счёт поездки</h1>
        <p className="mt-2 text-caption text-secondary">
          Войдите, чтобы оплатить остаток за номер. Турист видит свои платежи,
          администратор — платежи своего отеля.
        </p>
        <div className="mt-6">
          <LoginForm />
        </div>
      </section>
    </AppShell>
  );
}
