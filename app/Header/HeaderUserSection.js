"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

function useDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleClick = (event) => {
      if (ref.current && !ref.current.contains(event.target)) setOpen(false);
    };
    const handleKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  return { open, setOpen, ref };
}

export default function HeaderUserSection({ user, unreadCount = 0 }) {
  const notifications = useDropdown();
  const robuxMenu = useDropdown();
  const settingsMenu = useDropdown();

  return (
    <>
      <div className="flex items-center mr-3">
        <Link href={`/users/${user.id}/profile`} className="flex items-center hover:no-underline">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={user.avatarHeadshot || "/default-avatar.png"}
            width={28}
            height={28}
            alt={`${user.username}'s avatar`}
            className="rounded-full bg-neutral-700 object-cover w-7 h-7"
          />
          <span className="text-xs font-medium ml-1">@{user.username}</span>
        </Link>
      </div>

      <div className="relative" ref={notifications.ref}>
        <button
          type="button"
          aria-label="Notifications"
          onClick={() => notifications.setOpen((value) => !value)}
          className="relative p-[2.5px] pr-[3px] rounded-lg bg-white bg-opacity-0 hover:bg-opacity-20 mr-2"
        >
          <span className="icon-spritesheet icon-notification-stream" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold leading-4 text-center">
              {unreadCount}
            </span>
          )}
        </button>
        {notifications.open && (
          <div className="absolute right-0 mt-1 w-[320px] bg-neutral-900 text-neutral-300 text-sm rounded shadow-lg z-50 overflow-hidden">
            <div className="flex text-xs p-3 border-b border-neutral-700">
              <span className="flex-1">Notifications</span>
              <Link href="/my/messages" className="text-white" onClick={() => notifications.setOpen(false)}>
                Messages
              </Link>
            </div>
            <div className="p-3 bg-black bg-opacity-30 text-xs text-gray-300">
              {unreadCount > 0
                ? `You have ${unreadCount} unread message${unreadCount === 1 ? "" : "s"}.`
                : "No new notifications."}
            </div>
          </div>
        )}
      </div>

      <div className="relative" ref={robuxMenu.ref}>
        <button
          type="button"
          onClick={() => robuxMenu.setOpen((value) => !value)}
          className="p-[2.5px] pr-[3px] rounded-lg hover:no-underline bg-white bg-opacity-0 hover:bg-opacity-20 flex items-center"
        >
          <span className="icon-spritesheet-5 icon-robux" />
          <span className="font-medium ml-1">{Number(user.rokis).toLocaleString("en-US")}</span>
        </button>
        {robuxMenu.open && (
          <div className="absolute right-0 mt-1 text-neutral-400 bg-neutral-700 font-medium text-base rounded shadow-lg z-50 min-w-[200px] overflow-hidden">
            <Link href="/upgrades/robux" className="settings-menu-item" onClick={() => robuxMenu.setOpen(false)}>
              Daily Rokis
            </Link>
            <Link href="/my/transactions" className="settings-menu-item" onClick={() => robuxMenu.setOpen(false)}>
              My Transactions
            </Link>
          </div>
        )}
      </div>

      <div className="relative" ref={settingsMenu.ref}>
        <button
          type="button"
          aria-label="Settings"
          onClick={() => settingsMenu.setOpen((value) => !value)}
          className="ml-3 p-[2.5px] pr-[3px] rounded bg-white bg-opacity-0 hover:bg-opacity-20"
        >
          <span className="icon-spritesheet icon-settings" />
        </button>
        {settingsMenu.open && (
          <div className="absolute right-0 mt-1 text-neutral-400 bg-neutral-700 font-medium text-base rounded shadow-lg z-50 min-w-[180px] overflow-hidden">
            <Link href="/my/account" className="settings-menu-item" onClick={() => settingsMenu.setOpen(false)}>
              Settings
            </Link>
            <Link href="/info/help" className="settings-menu-item" onClick={() => settingsMenu.setOpen(false)}>
              Help
            </Link>
            <Link href="/logout" className="settings-menu-item" onClick={() => settingsMenu.setOpen(false)}>
              Logout
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
