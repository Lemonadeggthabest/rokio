import Link from "next/link";
import SidebarItem from "./SidebarItem";

export default function Sidebar({ user }) {
  if (!user) return null;

  return (
    <div className="w-[175px] h-[calc(100vh-42px)] bg-[#191b1d]">
      <Link
        href={`/users/${user.id}/profile`}
        className="w-full border-b border-gray-600 flex items-center p-2 font-medium hover:no-underline hover:bg-white/5"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={user.avatarHeadshot || "/default-avatar.png"}
          alt={`${user.username}'s avatar`}
          className="rounded-full w-6 h-6 mr-2 bg-neutral-700 object-cover shrink-0"
        />
        <span className="truncate">{user.username}</span>
      </Link>

      <div className="flex flex-col mt-2">
        <ul className="flex flex-col">
          <SidebarItem href="/home">
            <div className="icon-spritesheet icon-nav-home mr-2" />
            Home
          </SidebarItem>
          <SidebarItem href={`/users/${user.id}/profile`}>
            <div className="icon-spritesheet icon-nav-profile mr-2" />
            Profile
          </SidebarItem>
          <SidebarItem href="/my/messages">
            <div className="icon-spritesheet icon-nav-messages mr-2" />
            Messages
          </SidebarItem>
          <SidebarItem href="/users/friends/friend-requests">
            <div className="icon-spritesheet icon-nav-friends mr-2" />
            Friends
          </SidebarItem>
          <SidebarItem href="/my/avatar">
            <div className="icon-spritesheet icon-nav-avatar mr-2" />
            Avatar
          </SidebarItem>
          <SidebarItem href={`/users/${user.id}/inventory`}>
            <div className="icon-spritesheet icon-nav-inventory mr-2" />
            Inventory
          </SidebarItem>
          <SidebarItem href="/communities">
            <div className="icon-spritesheet icon-nav-groups mr-2" />
            Communities
          </SidebarItem>
          <SidebarItem href="/create">
            <div className="icon-spritesheet icon-nav-blog mr-2" />
            Create
          </SidebarItem>
          {user.isAdmin && (
            <SidebarItem href="/admin">
              <div className="icon-spritesheet icon-settings mr-2" />
              Admin
            </SidebarItem>
          )}
          {!user.isAdmin && (user.isStaff || user.isAssetModerator) && (
            <SidebarItem href="/staff">
              <div className="icon-spritesheet icon-settings mr-2" />
              Staff
            </SidebarItem>
          )}
        </ul>
        <Link
          href="/premium"
          className="block w-10/12 rounded-lg py-[6px] mt-2 bg-white
          text-gray-700 font-medium mx-auto text-center hover:no-underline"
        >
          Premium
        </Link>
      </div>
    </div>
  );
}
