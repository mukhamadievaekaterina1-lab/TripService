"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export interface LoginState {
  email: string;
  error?: string;
}

export async function login(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email) {
    return { email, error: "Введите email" };
  }
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) {
    return { email, error: "Проверьте email — в нём нет @ или домена" };
  }
  if (!password) {
    return { email, error: "Введите пароль" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return {
      email,
      error:
        error.message === "Invalid login credentials"
          ? "Неверный email или пароль"
          : `Не удалось войти: ${error.message}`,
    };
  }

  redirect("/payments");
}

export async function logout() {
  const supabase = await createClient();
  // Если сессии уже нет, signOut вернёт ошибку — для выхода это не важно.
  await supabase.auth.signOut();
  redirect("/login");
}
