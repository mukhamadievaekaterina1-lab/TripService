import type { SupabaseClient } from "@supabase/supabase-js";

export type PaymentStatus = "pending" | "paid" | "insufficient";

export interface PaymentRecord {
  id: string;
  accountId: string;
  amountCents: number;
  status: PaymentStatus;
  comment: string;
  createdAt: string;
  paidAt: string | null;
  bookingId: string;
  checkIn: string;
  checkOut: string;
  roomNumber: string;
  roomType: string;
  hotelId: string;
  hotelName: string;
  guestId: string;
  guestName: string;
}

export interface AccountRecord {
  id: string;
  balanceCents: number;
  remainingCents: number;
  dueDate: string;
  roomNumber: string;
  roomType: string;
  hotelName: string;
  guestName: string;
  checkIn: string;
  checkOut: string;
}

function normalizeStatus(value: unknown): PaymentStatus {
  return value === "paid" || value === "insufficient" ? value : "pending";
}

function mapPayment(row: Record<string, unknown>): PaymentRecord {
  return {
    id: String(row.id),
    accountId: String(row.account_id),
    amountCents: Number(row.amount_cents),
    status: normalizeStatus(row.status),
    comment: String(row.comment ?? ""),
    createdAt: String(row.created_at),
    paidAt: row.paid_at ? String(row.paid_at) : null,
    bookingId: String(row.booking_id),
    checkIn: String(row.check_in),
    checkOut: String(row.check_out),
    roomNumber: String(row.room_number),
    roomType: String(row.room_type),
    hotelId: String(row.hotel_id),
    hotelName: String(row.hotel_name),
    guestId: String(row.guest_id),
    guestName: String(row.guest_name),
  };
}

function mapAccount(row: Record<string, unknown>): AccountRecord {
  return {
    id: String(row.account_id),
    balanceCents: Number(row.balance_cents),
    remainingCents: Number(row.remaining_cents),
    dueDate: String(row.due_date),
    roomNumber: String(row.room_number),
    roomType: String(row.room_type),
    hotelName: String(row.hotel_name),
    guestName: String(row.guest_name),
    checkIn: String(row.check_in),
    checkOut: String(row.check_out),
  };
}

export async function listPayments(
  supabase: SupabaseClient,
): Promise<{ payments: PaymentRecord[]; error: string | null }> {
  const { data, error } = await supabase
    .from("payment_overview")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return { payments: [], error: error.message };
  }

  return {
    payments: ((data ?? []) as Record<string, unknown>[]).map(mapPayment),
    error: null,
  };
}

export async function getPayment(
  supabase: SupabaseClient,
  id: string,
): Promise<PaymentRecord | null> {
  const { data, error } = await supabase
    .from("payment_overview")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return mapPayment(data as Record<string, unknown>);
}

export async function listMyAccounts(
  supabase: SupabaseClient,
): Promise<{ accounts: AccountRecord[]; error: string | null }> {
  const { data, error } = await supabase
    .from("account_overview")
    .select("*")
    .order("due_date", { ascending: true });

  if (error) {
    return { accounts: [], error: error.message };
  }

  return {
    accounts: ((data ?? []) as Record<string, unknown>[]).map(mapAccount),
    error: null,
  };
}
