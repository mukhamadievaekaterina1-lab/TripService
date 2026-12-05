import { PayScreen } from "./pay-screen";
import { readPayState } from "@/lib/screen-state";

export default async function PayPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>;
}) {
  const params = await searchParams;
  return <PayScreen state={readPayState(params.state)} />;
}
