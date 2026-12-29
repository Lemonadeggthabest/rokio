import Link from "next/link";

export const metadata = {
  title: "Continue",
};

export default function ContinuePage() {
  return (
    <div className="max-w-6xl mx-auto w-full px-8 mt-5 pb-8">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <h1 className="text-[32px] font-extrabold leading-none">Continue</h1>
          <p className="text-sm text-gray-400 mt-1">Pick up where you left off</p>
        </div>
        <Link href="/chart" className="ml-auto text-sm text-emerald-400 hover:underline">
          View all Charts
        </Link>
      </div>

      <div className="section rounded-lg p-8 text-center text-gray-300 mt-5">
        <div className="font-bold text-lg text-white mb-1">Nothing to continue</div>
        You haven&apos;t played any experiences yet — no experiences have been created on Rokio so far.
      </div>
    </div>
  );
}
