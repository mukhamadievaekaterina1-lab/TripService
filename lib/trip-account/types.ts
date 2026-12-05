export type PaymentStatus = "pending" | "paid" | "insufficient";

export interface Guest {
  name: string;
  publicId: string;
}

export interface Hotel {
  name: string;
  address: string;
}

export interface Room {
  number: string;
  type: string;
}

export interface Stay {
  checkIn: string;
  checkOut: string;
}

export interface TripAccount {
  id: string;
  guest: Guest;
  hotel: Hotel;
  room: Room;
  stay: Stay;
  totalDueCents: number;
  paidCents: number;
  balanceCents: number;
  dueDate: string;
}
