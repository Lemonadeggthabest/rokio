"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  addCommunityRankAction,
  deleteCommunityAction,
  deleteCommunityRankAction,
  joinCommunityAction,
  leaveCommunityAction,
  removeCommunityMemberAction,
  respondJoinRequestAction,
  setCommunityMemberRankAction,
  updateCommunityAction,
} from "@/app/lib/actions";

export default function CommunityView({ initialCommunity, viewerId }) {
  const router = useRouter();
  const [community, setCommunity] = useState(initialCommunity);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(initialCommunity.name);
  const [description, setDescription] = useState(initialCommunity.description || "");
  const [joinMode, setJoinMode] = useState(initialCommunity.joinMode || "auto");
  const [newRank, setNewRank] = useState("");

  useEffect(() => {
    setCommunity(initialCommunity);
    setName(initialCommunity.name);
    setDescription(initialCommunity.description || "");
    setJoinMode(initialCommunity.joinMode || "auto");
  }, [initialCommunity]);

  const run = async (fn) => {
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await fn();
      if (result?.ok) {
        setMessage(result.message || "Done.");
        if (result.community) setCommunity((current) => ({ ...current, ...result.community }));
        router.refresh();
        return result;
      }
      setError(result?.error || "Something went wrong.");
    } catch (runError) {
      setError(runError?.message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
    return null;
  };

  const viewer = community.viewer;
  const canManage = Boolean(viewer?.canManage);

  const saveEdit = async (event) => {
    event.preventDefault();
    const result = await run(() => updateCommunityAction(community.id, { name, description, joinMode }));
    if (result?.ok) setEditing(false);
  };

  const addRank = async (event) => {
    event.preventDefault();
    const result = await run(() => addCommunityRankAction(community.id, newRank));
    if (result?.ok) setNewRank("");
  };

  const removeCommunity = async () => {
    const result = await run(() => deleteCommunityAction(community.id));
    if (result?.ok) {
      router.push("/communities");
      router.refresh();
    }
  };

  const changeRank = async (userId, rankId) => {
    await run(() =>
      setCommunityMemberRankAction(community.id, userId, rankId === "" ? null : Number(rankId))
    );
  };

  return (
    <div className="max-w-5xl mx-auto w-full px-6 mt-5 pb-10">
      <Link href="/communities" className="text-sm text-gray-300 hover:underline">← Back to Communities</Link>

      <div className="section rounded-lg p-5 mt-3">
        <div className="flex flex-wrap items-start gap-3">
          <div className="flex-1 min-w-[220px]">
            <h1 className="text-[28px] font-extrabold leading-tight">{community.name}</h1>
            <div className="text-sm text-gray-400">
              Owner <Link href={`/users/${community.ownerId}/profile`} className="text-emerald-400 hover:underline">@{community.owner?.username}</Link>
              {" · "}{community.memberCount} members
              {" · "}{community.joinMode === "manual" ? "Manual approval" : "Open to join"}
            </div>
            <p className="text-gray-200 text-sm mt-3 whitespace-pre-line">
              {community.description || "This community has no description yet."}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {viewer?.isOwner ? (
              <span className="bg-black/30 text-gray-200 text-sm font-bold px-4 py-2 rounded-lg">You own this</span>
            ) : viewer?.isMember ? (
              <button
                type="button"
                onClick={() => run(() => leaveCommunityAction(community.id))}
                disabled={busy}
                className="bg-neutral-600 hover:bg-neutral-500 disabled:opacity-60 text-white text-sm font-medium px-4 py-2 rounded-lg"
              >
                Leave Community
              </button>
            ) : viewer?.isPending ? (
              <span className="bg-black/30 text-gray-200 text-sm font-bold px-4 py-2 rounded-lg">Request pending</span>
            ) : (
              <button
                type="button"
                onClick={() => run(() => joinCommunityAction(community.id))}
                disabled={busy}
                className="bg-[#00b06f] hover:bg-[#009a61] disabled:opacity-60 text-white font-bold text-sm px-5 py-2 rounded-lg"
              >
                {community.joinMode === "manual" ? "Request to Join" : "Join Community"}
              </button>
            )}
            {canManage && !editing && (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="bg-neutral-600 hover:bg-neutral-500 text-white text-sm font-medium px-4 py-2 rounded-lg"
              >
                Edit Community
              </button>
            )}
            {canManage && (
              <button
                type="button"
                onClick={removeCommunity}
                disabled={busy}
                className="bg-red-500/30 hover:bg-red-500/50 disabled:opacity-60 text-red-200 text-sm font-bold px-4 py-2 rounded-lg"
              >
                Delete Community
              </button>
            )}
          </div>
        </div>

        {message && <div className="mt-3 text-emerald-400 text-sm">{message}</div>}
        {error && <div className="mt-3 text-red-400 text-sm" role="alert">{error}</div>}

        {editing && canManage && (
          <form onSubmit={saveEdit} className="mt-4 flex flex-col gap-3 text-sm max-w-xl border-t border-neutral-600 pt-4">
            <label className="flex flex-col gap-1">
              <span className="text-gray-300">Name</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                minLength={3}
                maxLength={40}
                className="bg-black/30 border border-neutral-600 rounded-lg px-3 py-2 outline-none focus:border-neutral-400"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-gray-300">Description</span>
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                rows={3}
                maxLength={1000}
                className="bg-black/30 border border-neutral-600 rounded-lg px-3 py-2 outline-none focus:border-neutral-400 resize-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-gray-300">Accepting members</span>
              <select
                value={joinMode}
                onChange={(event) => setJoinMode(event.target.value)}
                className="bg-black/30 border border-neutral-600 rounded-lg px-3 py-2 outline-none focus:border-neutral-400"
              >
                <option value="auto">Automatic — anyone can join</option>
                <option value="manual">Manual — owner accepts requests</option>
              </select>
            </label>
            <div className="flex gap-2">
              <button type="submit" disabled={busy} className="bg-[#00b06f] hover:bg-[#009a61] disabled:opacity-60 text-white font-bold px-5 py-2 rounded-lg">
                Save
              </button>
              <button type="button" onClick={() => setEditing(false)} className="bg-neutral-600 hover:bg-neutral-500 text-white font-medium px-4 py-2 rounded-lg">
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      {canManage && community.pending?.length > 0 && (
        <div className="section rounded-lg p-4 mt-4">
          <h2 className="font-bold text-lg">Join Requests</h2>
          <div className="flex flex-col gap-2 mt-2 text-sm">
            {community.pending.map((entry) => (
              <div key={entry.user.id} className="flex items-center gap-2 bg-black/20 rounded p-2">
                <span className="flex-1">
                  {entry.user.displayName} <span className="text-gray-400">@{entry.user.username}</span>
                </span>
                <button
                  type="button"
                  onClick={() => run(() => respondJoinRequestAction(community.id, entry.user.id, true))}
                  disabled={busy}
                  className="bg-[#00b06f] hover:bg-[#009a61] text-white text-xs font-bold px-3 py-1 rounded"
                >
                  Accept
                </button>
                <button
                  type="button"
                  onClick={() => run(() => respondJoinRequestAction(community.id, entry.user.id, false))}
                  disabled={busy}
                  className="bg-neutral-600 hover:bg-neutral-500 text-white text-xs font-medium px-3 py-1 rounded"
                >
                  Decline
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {canManage && (
        <div className="section rounded-lg p-4 mt-4">
          <h2 className="font-bold text-lg">Ranks</h2>
          <div className="flex flex-wrap gap-2 mt-2">
            {community.ranks.map((rank) => (
              <span key={rank.id} className="flex items-center gap-2 bg-black/25 rounded-full pl-3 pr-1 py-1 text-sm">
                {rank.name}
                <button
                  type="button"
                  onClick={() => run(() => deleteCommunityRankAction(community.id, rank.id))}
                  disabled={busy}
                  className="w-5 h-5 rounded-full bg-red-500/30 hover:bg-red-500/60 text-red-200 text-xs leading-5"
                  title="Remove rank"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <form onSubmit={addRank} className="flex gap-2 mt-3 text-sm max-w-sm">
            <input
              value={newRank}
              onChange={(event) => setNewRank(event.target.value)}
              placeholder="New rank name"
              maxLength={30}
              className="flex-1 bg-black/30 border border-neutral-600 rounded-lg px-3 py-1.5 outline-none focus:border-neutral-400"
            />
            <button type="submit" disabled={busy || newRank.trim().length < 2} className="bg-[#00b06f] hover:bg-[#009a61] disabled:opacity-50 text-white font-bold px-4 py-1.5 rounded-lg">
              Add Rank
            </button>
          </form>
        </div>
      )}

      <div className="section rounded-lg p-4 mt-4">
        <h2 className="font-bold text-lg">Members ({community.memberCount})</h2>
        <div className="flex flex-col gap-2 mt-2 text-sm">
          {community.members.length === 0 && <div className="text-gray-400">No members yet.</div>}
          {community.members.map((entry) => (
            <div key={entry.user.id} className="flex flex-wrap items-center gap-2 bg-black/20 rounded p-2">
              <Link href={`/users/${entry.user.id}/profile`} className="font-medium hover:underline">
                {entry.user.displayName} <span className="text-gray-400">@{entry.user.username}</span>
              </Link>
              <span className="text-xs text-gray-400">{entry.rankName}</span>
              <div className="ml-auto flex items-center gap-2">
                {canManage && !entry.isOwner && (
                  <>
                    <select
                      value={entry.rankId ?? ""}
                      onChange={(event) => changeRank(entry.user.id, event.target.value)}
                      disabled={busy}
                      className="bg-black/40 border border-neutral-600 rounded px-2 py-1 text-xs"
                    >
                      <option value="">Member</option>
                      {community.ranks.map((rank) => (
                        <option key={rank.id} value={rank.id}>{rank.name}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => run(() => removeCommunityMemberAction(community.id, entry.user.id))}
                      disabled={busy}
                      className="bg-red-500/30 hover:bg-red-500/60 text-red-200 text-xs font-bold px-2 py-1 rounded"
                    >
                      Remove
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
