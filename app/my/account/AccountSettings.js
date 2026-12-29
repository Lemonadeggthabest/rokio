"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { changePasswordAction, updateProfileAction } from "@/app/lib/actions";

const SECTIONS = [
  { id: "account-info", label: "Account Info" },
  { id: "security", label: "Security" },
];

function FormMessage({ state }) {
  if (!state?.message) return null;
  return (
    <div
      className={`text-sm mt-2 ${state.ok ? "text-emerald-400" : "text-red-400"}`}
      role={state.ok ? "status" : "alert"}
    >
      {state.message}
    </div>
  );
}

export default function AccountSettings({ user }) {
  const [section, setSection] = useState("account-info");
  const [profileState, profileAction, profilePending] = useActionState(updateProfileAction, undefined);
  const [passwordState, passwordAction, passwordPending] = useActionState(changePasswordAction, undefined);

  const joined = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-US", {
        timeZone: "UTC",
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "—";

  return (
    <div className="max-w-5xl mx-auto w-full px-6 mt-5 pb-8">
      <h1 className="text-[32px] font-extrabold leading-none">Settings</h1>
      <p className="text-sm text-gray-400 mt-1">Manage your account information and password</p>

      <div className="grid grid-cols-1 md:grid-cols-[220px_minmax(0,1fr)] gap-4 mt-5">
        <div className="section rounded-lg p-2 h-fit">
          {SECTIONS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => setSection(entry.id)}
              className={`block w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                entry.id === section ? "bg-white text-black" : "text-gray-200 hover:bg-black/20"
              }`}
            >
              {entry.label}
            </button>
          ))}
        </div>

        <div className="section rounded-lg p-5">
          {section === "account-info" && (
            <div>
              <h2 className="text-xl font-bold">Account Info</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 text-sm">
                <label className="flex flex-col gap-1">
                  <span className="text-gray-300">Username</span>
                  <input
                    readOnly
                    value={user.username}
                    className="bg-black/30 border border-neutral-600 rounded-lg px-3 py-2 outline-none text-gray-300"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-gray-300">Joined</span>
                  <input
                    readOnly
                    value={joined}
                    className="bg-black/30 border border-neutral-600 rounded-lg px-3 py-2 outline-none text-gray-300"
                  />
                </label>
                <div className="sm:col-span-2 text-gray-300">
                  Rokis balance:{" "}
                  <span className="font-bold text-white inline-flex items-center gap-1">
                    <span className="icon-spritesheet-5 icon-robux-small" />
                    {Number(user.rokis).toLocaleString("en-US")}
                  </span>
                  {" · "}
                  <Link href="/my/transactions" className="text-emerald-400 hover:underline">View transactions</Link>
                  {" · "}
                  <Link href={`/users/${user.id}/profile`} className="text-emerald-400 hover:underline">View profile</Link>
                </div>
              </div>

              <form action={profileAction} className="mt-5">
                <div className="grid grid-cols-1 gap-3 text-sm max-w-lg">
                  <label className="flex flex-col gap-1">
                    <span className="text-gray-300">Display Name</span>
                    <input
                      type="text"
                      name="displayName"
                      defaultValue={user.displayName}
                      required
                      maxLength={50}
                      className="bg-black/30 border border-neutral-600 rounded-lg px-3 py-2 outline-none focus:border-neutral-400"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-gray-300">About (profile bio)</span>
                    <textarea
                      name="bio"
                      defaultValue={user.bio}
                      rows={4}
                      maxLength={1000}
                      placeholder="Tell people a little about yourself"
                      className="bg-black/30 border border-neutral-600 rounded-lg px-3 py-2 outline-none focus:border-neutral-400 resize-none"
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={profilePending}
                  className="mt-4 bg-[#00b06f] hover:bg-[#009a61] disabled:opacity-60 text-white font-bold text-sm px-6 py-2 rounded-lg"
                >
                  {profilePending ? "Saving…" : "Save Changes"}
                </button>
                <FormMessage state={profileState} />
              </form>
            </div>
          )}

          {section === "security" && (
            <div>
              <h2 className="text-xl font-bold">Security</h2>
              <p className="text-sm text-gray-400 mt-1">Change the password you use to log in to Rokio.</p>
              <form action={passwordAction} className="mt-4">
                <div className="flex flex-col gap-3 text-sm max-w-md">
                  <label className="flex flex-col gap-1">
                    <span className="text-gray-300">Current Password</span>
                    <input
                      type="password"
                      name="currentPassword"
                      autoComplete="current-password"
                      required
                      className="bg-black/30 border border-neutral-600 rounded-lg px-3 py-2 outline-none focus:border-neutral-400"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-gray-300">New Password</span>
                    <input
                      type="password"
                      name="newPassword"
                      autoComplete="new-password"
                      required
                      minLength={8}
                      placeholder="At least 8 characters"
                      className="bg-black/30 border border-neutral-600 rounded-lg px-3 py-2 outline-none focus:border-neutral-400"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-gray-300">Confirm New Password</span>
                    <input
                      type="password"
                      name="confirmPassword"
                      autoComplete="new-password"
                      required
                      minLength={8}
                      className="bg-black/30 border border-neutral-600 rounded-lg px-3 py-2 outline-none focus:border-neutral-400"
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={passwordPending}
                  className="mt-4 bg-[#00b06f] hover:bg-[#009a61] disabled:opacity-60 text-white font-bold text-sm px-6 py-2 rounded-lg"
                >
                  {passwordPending ? "Updating…" : "Update Password"}
                </button>
                <FormMessage state={passwordState} />
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
