import { RaffleBoard } from "@/components/raffle-board";
import { getRaffleBoardData } from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = await getRaffleBoardData();

  return <RaffleBoard {...data} />;
}
