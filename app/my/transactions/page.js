import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getPublicUser, listTransactions } from "@/app/lib/store";

export const metadata = {
  title: "My Transactions",
};

function formatTransactionDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
}

export default async function TransactionsPage() {
  const session = await auth();
  if (!session?.userData) redirect("/login");

  const user = getPublicUser(session.userData.id);
  if (!user) redirect("/login");
  const transactions = listTransactions(user.id);

  return (
    <div className="mt-4 max-w-5xl mx-auto w-full px-4 pb-10">
      <div className="flex items-center flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold">My Transactions</h1>
          <div className="text-xl font-bold">@{user.username}</div>
          <div className="font-medium mt-1">
            My Balance:{" "}
            <span className="icon-spritesheet-5 icon-robux-small mr-1" />
            {Number(user.rokis).toLocaleString("en-US")}
          </div>
        </div>
        <a
          href="/upgrades/robux"
          className="ml-auto bg-emerald-500 hover:bg-emerald-400 p-2 rounded-lg font-medium hover:no-underline"
        >
          Daily Rokis
        </a>
      </div>

      <div className="section rounded-lg mt-5 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-black/25 text-gray-300">
            <tr>
              <th className="px-4 py-3 font-medium">Date (UTC)</th>
              <th className="px-4 py-3 font-medium">Description</th>
              <th className="px-4 py-3 font-medium text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {transactions.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-gray-400">
                  No transactions yet. Claim your free Daily Rokis to get started.
                </td>
              </tr>
            )}
            {transactions.map((entry) => (
              <tr key={entry.id} className="border-t border-neutral-700">
                <td className="px-4 py-3 text-gray-300 whitespace-nowrap">{formatTransactionDate(entry.createdAt)}</td>
                <td className="px-4 py-3 font-medium">{entry.label}</td>
                <td className="px-4 py-3 text-right font-bold text-emerald-400 whitespace-nowrap">
                  +{Number(entry.amount).toLocaleString("en-US")}{" "}
                  <span className="icon-spritesheet-5 icon-robux-small align-middle" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
