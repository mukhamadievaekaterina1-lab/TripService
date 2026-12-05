import { BookingScreen } from "./booking-screen";
import { readState } from "@/lib/screen-state";

export default async function BookingPage({
  searchParams,
}: {
  searchParams: Promise<{ paid?: string; state?: string }>;
}) {
  const params = await searchParams;
  return (
    <BookingScreen
      paid={params.paid === "1"}
      state={readState(params.state)}
    />
  );
}
