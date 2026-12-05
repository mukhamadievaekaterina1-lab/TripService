import { HomeScreen } from "./home-screen";
import { readState } from "@/lib/screen-state";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>;
}) {
  const params = await searchParams;
  return <HomeScreen state={readState(params.state)} />;
}
