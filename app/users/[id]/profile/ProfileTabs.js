"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { updateProfileBioAction } from "@/app/lib/actions";

export default function ProfileTabs({ id, description = "", joined = null, isOwnProfile = false }) {
  const router = useRouter();
  const [tab, setTab] = useState("about");
  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState(description || "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const saveBio = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const result = await updateProfileBioAction(bio);
      if (result?.ok) {
        setEditing(false);
        setMessage("About saved.");
        router.refresh();
      } else {
        setError(result?.error || "Could not save your About text.");
      }
    } catch (saveError) {
      setError(saveError?.message || "Could not save your About text.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="section mt-4 grid grid-cols-2 text-center font-medium rounded-sm overflow-hidden">
        <button
          type="button"
          className={`p-2 ${tab === "about" ? "about-boxshadow" : "hover-about-boxshadow"}`}
          onClick={() => setTab("about")}
        >
          About
        </button>
        <button
          type="button"
          className={`p-2 ${tab === "creations" ? "about-boxshadow" : "hover-about-boxshadow"}`}
          onClick={() => setTab("creations")}
        >
          Creations
        </button>
      </div>

      {tab === "about" && (
        <div className="mt-2">
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold">About</span>
            {isOwnProfile && !editing && (
              <button
                type="button"
                onClick={() => {
                  setEditing(true);
                  setMessage("");
                  setError("");
                }}
                className="ml-auto text-sm font-medium px-3 py-1 rounded-md bg-neutral-600 hover:bg-neutral-500"
              >
                Edit About
              </button>
            )}
          </div>

          {editing ? (
            <form onSubmit={saveBio} className="mt-2 pb-5 border-b border-neutral-500">
              <textarea
                value={bio}
                onChange={(event) => setBio(event.target.value)}
                rows={4}
                maxLength={1000}
                placeholder="Tell people a little about yourself"
                className="w-full bg-black/30 border border-neutral-600 rounded-lg px-3 py-2 text-sm outline-none focus:border-neutral-400 resize-none"
              />
              {error && (
                <div className="text-red-400 text-sm mt-1" role="alert">{error}</div>
              )}
              <div className="flex gap-2 mt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-[#00b06f] hover:bg-[#009a61] disabled:opacity-60 text-white font-bold text-sm px-4 py-1.5 rounded-md"
                >
                  {saving ? "Saving…" : "Save About"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setBio(description || "");
                    setError("");
                  }}
                  className="bg-neutral-600 hover:bg-neutral-500 text-white text-sm px-4 py-1.5 rounded-md"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="text-gray-300 pb-5 border-b border-neutral-500 whitespace-pre-line min-h-[52px]">
                {description || "This user hasn't written anything here yet."}
              </div>
              {message && <div className="text-emerald-400 text-sm pt-2">{message}</div>}
              <div className="flex text-sm pt-2">
                <Link href={`/report-abuse/?userId=${id}`} className="ml-auto text-red-500 font-medium">
                  Report Abuse
                </Link>
              </div>
            </>
          )}
        </div>
      )}

      {tab === "creations" && (
        <div className="mt-2">
          <span className="text-xl font-bold">Creations</span>
          <div className="text-sm text-gray-400 pb-3 border-b border-neutral-500">
            Experiences and items created by this user{joined ? ` · Joined ${joined}` : ""}
          </div>
          <div className="section rounded-lg p-6 mt-3 text-center text-sm text-gray-300">
            No creations yet. Experiences and items created by this user will show up here.
          </div>
        </div>
      )}
    </>
  );
}
