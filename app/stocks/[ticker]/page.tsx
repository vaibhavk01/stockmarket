import { Dashboard } from "@/components/dashboard";
import { normalizeTicker } from "@/lib/utils";

type PageProps = {
  params: Promise<{ ticker: string }>;
};

export default async function StockPage({ params }: PageProps) {
  const { ticker } = await params;
  return <Dashboard initialTicker={normalizeTicker(ticker)} />;
}
