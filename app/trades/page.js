import TradesTabs from "./TradesTabs";

export const metadata = {
  title: "Trades",
};

export default function TradesPage() {
  return (
    <div className="max-w-5xl mx-auto w-full px-6 mt-5 pb-8">
      <h1 className="text-[32px] font-extrabold leading-none">Trades</h1>
      <p className="text-sm text-gray-400 mt-1">Send and receive trade offers with other players</p>
      <div className="mt-4">
        <TradesTabs />
      </div>
    </div>
  );
}
