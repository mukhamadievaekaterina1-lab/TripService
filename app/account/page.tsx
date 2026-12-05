import { AccountScreen } from "./account-screen";
import { readState } from "@/lib/screen-state";

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>;
}) {
  const params = await searchParams;
  return <AccountScreen state={readState(params.state)} />;
}
