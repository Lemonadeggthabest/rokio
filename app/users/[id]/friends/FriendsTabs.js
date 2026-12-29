import Link from "next/link";

const TABS = [
  { key: "friends", label: "Friends", path: "" },
  { key: "followers", label: "Followers", path: "/followers" },
  { key: "following", label: "Following", path: "/following" },
];

export default function FriendsTabs({ id, active, counts = {} }) {
  return (
    <div className="section grid grid-cols-3 text-center font-medium mt-4 rounded-sm overflow-hidden">
      {TABS.map((tab) => (
        <Link
          key={tab.key}
          href={`/users/${id}/friends${tab.path}`}
          className={`p-2.5 hover:no-underline ${tab.key === active ? "about-boxshadow text-white" : "hover-about-boxshadow text-gray-300"}`}
        >
          {tab.label}
          {counts[tab.key] !== undefined ? ` (${counts[tab.key]})` : ""}
        </Link>
      ))}
    </div>
  );
}
