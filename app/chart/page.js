export const metadata = {
  title: "Charts",
};

export default function ChartsPage() {
  return (
    <div className="max-w-6xl mx-auto w-full px-8 mt-5 pb-8">
      <div className="flex items-end gap-4">
        <h1 className="text-[32px] font-extrabold leading-none">Charts</h1>
        <span className="text-sm text-gray-400 mb-0.5">Top experiences on Rokio, updated live</span>
      </div>

      <div className="section rounded-lg p-8 text-center text-gray-300 mt-5">
        <div className="font-bold text-lg text-white mb-1">No experiences yet</div>
        No experiences have been created on Rokio yet. Charts will appear here once experiences are published.
      </div>
    </div>
  );
}
