"use client";

import Link from "next/link";
import { useState } from "react";

const TABS = [
  { key: "incoming", label: "Incoming Requests (0)", empty: "You have no incoming friend requests." },
  { key: "outgoing", label: "Outgoing Requests (0)", empty: "You have no pending outgoing friend requests." },
  { key: "friends", label: "My Friends (0)", empty: "You don't have any friends yet." },
];

export default function FriendRequests({ initialTab = "incoming" }) {
  const [tab, setTab] = useState(initialTab);
  const active = TABS.find((entry) => entry.key === tab) ?? TABS[0];

  return (
    <div className="max-w-4xl mx-auto w-full px-6 mt-5 pb-8">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-[32px] font-extrabold leading-none">Friends</h1>
        <Link href="/search/users" className="ml-auto text-sm text-emerald-400 hover:underline">
          Find Friends
        </Link>
      </div>

      <div className="section grid grid-cols-1 sm:grid-cols-3 text-center font-medium mt-4 rounded-sm overflow-hidden">
        {TABS.map((entry) => (
          <button
            key={entry.key}
            type="button"
            onClick={() => setTab(entry.key)}
            className={`p-2.5 ${entry.key === active.key ? "about-boxshadow text-white" : "hover-about-boxshadow text-gray-300"}`}
          >
            {entry.label}
          </button>
        ))}
      </div>

      <div className="section rounded-lg p-8 text-center text-gray-300 mt-4">
        {active.empty}
      </div>
    </div>
  );
}
