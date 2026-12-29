import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import Container from "../Container";
import { getDailyRobuxStatus, unreadMessageCount } from "../lib/store";

export const metadata = {
  title: "Home",
};

export default async function Home() {
  const session = await auth();
  const user = session?.userData;
  if (!user) redirect("/login");

  const daily = getDailyRobuxStatus(user.id);
  const unread = unreadMessageCount(user.id);

  return (
    <div className="pl-16 pt-4">
      <div className="font-black text-3xl mb-3 p-3">Home</div>
      <div className="px-3 max-w-5xl">
        <div className="section rounded-lg p-5 flex items-center gap-4 mb-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={user.avatarHeadshot || "/default-avatar.png"}
            alt={`${user.username}'s avatar`}
            className="w-20 h-20 rounded-full bg-neutral-700 object-cover shrink-0"
          />
          <div className="flex-1 min-w-0">
            <div className="text-2xl font-bold truncate">Welcome back, {user.displayName}!</div>
            <div className="text-sm text-gray-300">@{user.username}</div>
          </div>
          <Link
            href="/my/avatar"
            className="bg-emerald-600 hover:bg-emerald-500 hover:no-underline text-white font-medium px-4 py-2 rounded-lg shrink-0"
          >
            Customise Avatar
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
          <Link href="/upgrades/robux" className="section rounded-lg p-4 hover:no-underline hover:bg-white/10">
            <div className="flex items-center gap-2 font-bold text-lg">
              <span className="icon-spritesheet-5 icon-robux" />
              Daily Rokis
            </div>
            <div className="text-sm text-gray-300 mt-1">
              {daily?.claimedToday
                ? "You claimed today's Rokis. Come back after 00:00 UTC for Day " + (daily.streak + 1) + "."
                : "Claim your free Day " + (daily?.streak ?? 1) + " reward of " + (daily?.reward ?? 30) + " Rokis."}
            </div>
          </Link>
          <Link href="/my/messages" className="section rounded-lg p-4 hover:no-underline hover:bg-white/10">
            <div className="flex items-center gap-2 font-bold text-lg">
              <div className="icon-spritesheet icon-nav-messages" />
              Messages
            </div>
            <div className="text-sm text-gray-300 mt-1">
              {unread > 0 ? `You have ${unread} unread message${unread === 1 ? "" : "s"}.` : "No unread messages."}
            </div>
          </Link>
          <Link href={`/users/${user.id}/profile`} className="section rounded-lg p-4 hover:no-underline hover:bg-white/10">
            <div className="flex items-center gap-2 font-bold text-lg">
              <div className="icon-spritesheet icon-nav-profile" />
              Profile
            </div>
            <div className="text-sm text-gray-300 mt-1">View your Rokio profile.</div>
          </Link>
        </div>

        <Container title="Experiences" noSeeAll>
          <div className="section rounded-lg p-8 text-center text-gray-300">
            <div className="font-bold text-lg text-white mb-1">No experiences yet</div>
            Nothing has been created on Rokio yet. Experiences will show up here once they are published.
          </div>
        </Container>
      </div>
    </div>
  );
}
