import type { SupabaseClient } from "@supabase/supabase-js";

export type UserRole = "tourist" | "admin";

export const roleLabel: Record<UserRole, string> = {
  tourist: "Турист",
  admin: "Администратор",
};

export interface Profile {
  id: string;
  role: UserRole;
  fullName: string;
  hotelId: string | null;
}

// Профиль читается по id из проверенных claims, а не по данным cookie.
export async function getProfile(
  supabase: SupabaseClient,
): Promise<Profile | null> {
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;

  if (!userId) {
    return null;
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("id, role, full_name, hotel_id")
    .eq("id", userId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return {
    id: data.id as string,
    role: data.role === "admin" ? "admin" : "tourist",
    fullName: (data.full_name as string) || "",
    hotelId: (data.hotel_id as string | null) ?? null,
  };
}
