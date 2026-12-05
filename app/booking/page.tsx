import { BookingScreen } from "./booking-screen";

export default async function BookingPage({
  searchParams,
}: {
  searchParams: Promise<{ paid?: string }>;
}) {
  const params = await searchParams;
  return <BookingScreen paid={params.paid === "1"} />;
}
