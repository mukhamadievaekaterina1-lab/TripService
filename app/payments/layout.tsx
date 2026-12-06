import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getProfile } from "@/lib/auth/profile";
import { createClient } from "@/lib/supabase/server";

export default async function PaymentsLayout({
  children,
}: {
  children: ReactNode;
}) {
  const supabase = await createClient();
  const profile = await getProfile(supabase);

  if (!profile) {
    redirect("/login");
  }

  return <>{children}</>;
}
