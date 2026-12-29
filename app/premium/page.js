import Link from "next/link";

export const metadata = {
  title: "Rokio Premium",
};

const TIERS = [
  {
    name: "Premium 450",
    price: "$4.99",
    robux: 450,
    accent: "from-emerald-500 to-teal-700",
    perks: ["450 Robux every month", "Premium only items", "10% bonus Robux on purchases"],
  },
  {
    name: "Premium 1000",
    price: "$9.99",
    robux: 1000,
    accent: "from-sky-500 to-indigo-700",
    perks: ["1,000 Robux every month", "Premium only items", "Trade and sell items"],
    featured: true,
  },
  {
    name: "Premium 2200",
    price: "$19.99",
    robux: 2200,
    accent: "from-amber-400 to-orange-600",
    perks: ["2,200 Robux every month", "Premium only items", "Trade and sell items"],
  },
];

export default function PremiumPage() {
  return (
    <div className="max-w-5xl mx-auto w-full px-8 mt-5 pb-8">
      <div className="section rounded-lg p-8 text-center">
        <div className="text-[32px] font-extrabold leading-tight">Rokio Premium</div>
        <p className="text-gray-300 mt-2 max-w-2xl mx-auto">
          Get a monthly Robux stipend, access to Premium only items, and the ability to trade and sell
          items on the Marketplace.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
        {TIERS.map((tier) => (
          <div
            key={tier.name}
            className={`section rounded-lg p-5 flex flex-col ${tier.featured ? "ring-2 ring-emerald-500" : ""}`}
          >
            <div className={`h-24 rounded-lg bg-gradient-to-br ${tier.accent} flex items-center justify-center`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/premium-icon.svg" alt="" className="w-14 h-14" />
            </div>
            <div className="text-xl font-extrabold mt-4">{tier.name}</div>
            <div className="text-gray-400 text-sm">
              {tier.robux.toLocaleString()} Robux per month
            </div>
            <div className="text-2xl font-bold mt-2">
              {tier.price}
              <span className="text-sm font-normal text-gray-400"> / month</span>
            </div>
            <ul className="list-disc ml-5 mt-3 text-sm text-gray-300 space-y-1 flex-grow">
              {tier.perks.map((perk) => (
                <li key={perk}>{perk}</li>
              ))}
            </ul>
            <button
              type="button"
              disabled
              title="Premium subscriptions aren't available yet"
              className="mt-4 w-full py-2 rounded-lg font-bold bg-[#393b3d] text-gray-400 cursor-not-allowed"
            >
              Coming Soon
            </button>
          </div>
        ))}
      </div>

      <div className="section rounded-lg p-5 mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="font-bold text-lg">Want free Robux?</div>
          <div className="text-sm text-gray-300">Log in every day and claim your free Daily Robux reward — it grows with your streak.</div>
        </div>
        <div className="flex gap-3">
          <Link
            href="/upgrades/robux"
            className="bg-[#00b06f] hover:bg-[#009a61] text-white font-bold px-5 py-2 rounded-lg hover:no-underline"
          >
            Daily Robux
          </Link>
        </div>
      </div>

      <p className="text-xs text-gray-500 mt-5">Premium subscriptions aren&apos;t available yet.</p>
    </div>
  );
}
