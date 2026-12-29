"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import ItemThumb from "@/app/ItemThumb";
import { formatDate } from "@/app/lib/format";
import {
  adminBanAction,
  adminDeleteUserAction,
  adminKickAction,
  adminSetBadgeAction,
  adminSetRokisAction,
  deleteCommunityAction,
  deleteItemAction,
  updateCommunityAction,
  updateItemAction,
} from "@/app/lib/actions";

const TABS = [
  { id: "players", label: "Players" },
  { id: "communities", label: "Communities" },
  { id: "creations", label: "Creations" },
];

const BADGES = [
  { key: "verified", field: "isVerified", label: "Verified" },
  { key: "staff", field: "isStaff", label: "Staff" },
  { key: "assetModerator", field: "isAssetModerator", label: "Asset Moderator" },
];

export default function AdminPanel({ actor, users = [], communities = [], items = [] }) {
  const router = useRouter();
  const title = actor.isAdmin ? "Admin" : "Staff";
  const isAdmin = actor.isAdmin;
  const canKick = actor.isAdmin || actor.isStaff;
  const canModerate = actor.isAdmin || actor.isStaff || actor.isAssetModerator;

  const [tab, setTab] = useState("players");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [rokisDraft, setRokisDraft] = useState({});
  const [editCommunityId, setEditCommunityId] = useState(null);
  const [communityDraft, setCommunityDraft] = useState({ name: "", description: "", joinMode: "auto" });
  const [editItemId, setEditItemId] = useState(null);
  const [itemDraft, setItemDraft] = useState({ name: "", price: "0" });

  const run = async (fn) => {
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await fn();
      if (result?.ok) {
        setMessage(result.message || "Done.");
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

  const startEditCommunity = (community) => {
    setEditCommunityId(community.id);
    setCommunityDraft({
      name: community.name,
      description: community.description || "",
      joinMode: community.joinMode || "auto",
    });
  };

  const saveCommunity = async (event, communityId) => {
    event.preventDefault();
    const result = await run(() => updateCommunityAction(communityId, communityDraft));
    if (result?.ok) setEditCommunityId(null);
  };

  const startEditItem = (item) => {
    setEditItemId(item.id);
    setItemDraft({ name: item.name, price: String(item.price) });
  };

  const saveItem = async (event, itemId) => {
    event.preventDefault();
    const result = await run(() => updateItemAction(itemId, itemDraft));
    if (result?.ok) setEditItemId(null);
  };

  return (
    <div className="max-w-6xl mx-auto w-full px-6 mt-5 pb-10">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <h1 className="text-[32px] font-extrabold leading-none">{title} Panel</h1>
          <p className="text-sm text-gray-400 mt-1">
            {isAdmin
              ? "Full access: Rokis balances, badges, bans, kicks, account deletion, communities and creations."
              : actor.isStaff
                ? "Staff access: kick players and moderate creations and communities."
                : "Asset Moderator access: delete or modify creations and communities."}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mt-4">
        {TABS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            onClick={() => {
              setTab(entry.id);
              setMessage("");
              setError("");
            }}
            className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-colors ${
              entry.id === tab ? "bg-white text-black" : "bg-[#393b3d] text-gray-200 hover:bg-[#45474a]"
            }`}
          >
            {entry.label}
          </button>
        ))}
      </div>

      {message && <div className="mt-4 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-sm px-4 py-2">{message}</div>}
      {error && <div className="mt-4 rounded-lg bg-red-500/15 border border-red-400/40 text-red-200 text-sm px-4 py-2" role="alert">{error}</div>}

      {tab === "players" && (
        <div className="flex flex-col gap-3 mt-4">
          {users.length === 0 && (
            <div className="section rounded-lg p-6 text-center text-gray-300">No other players yet.</div>
          )}
          {users.map((user) => (
            <div key={user.id} className="section rounded-lg p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Link href={`/users/${user.id}/profile`} className="font-bold text-lg hover:underline">
                  {user.displayName} <span className="text-gray-400 text-sm font-normal">@{user.username}</span>
                </Link>
                <span className="text-xs text-gray-400">#{user.id}</span>
                {user.isBanned && <span className="text-xs bg-red-500/30 text-red-200 px-2 py-0.5 rounded">Banned</span>}
                {user.isVerified && <span className="text-xs bg-blue-500/30 text-blue-200 px-2 py-0.5 rounded">Verified</span>}
                {user.isStaff && <span className="text-xs bg-emerald-500/30 text-emerald-200 px-2 py-0.5 rounded">Staff</span>}
                {user.isAssetModerator && <span className="text-xs bg-neutral-100/20 text-white px-2 py-0.5 rounded">Asset Moderator</span>}
                <span className="ml-auto text-sm text-gray-300">{user.rokis.toLocaleString("en-US")} Rokis</span>
              </div>

              {canKick && !user.isAdmin && (
                <div className="flex flex-wrap gap-2 mt-3">
                  <button
                    type="button"
                    onClick={() => run(() => adminKickAction(user.id))}
                    disabled={busy}
                    className="bg-neutral-600 hover:bg-neutral-500 disabled:opacity-60 text-white text-xs font-bold px-3 py-1.5 rounded"
                  >
                    Kick (log out)
                  </button>
                </div>
              )}

              {isAdmin && (
                <div className="flex flex-wrap items-center gap-2 mt-3 border-t border-neutral-700 pt-3">
                  <input
                    type="number"
                    min={0}
                    max={1000000000}
                    step={1}
                    value={rokisDraft[user.id] ?? user.rokis}
                    onChange={(event) => setRokisDraft((current) => ({ ...current, [user.id]: event.target.value }))}
                    className="w-32 bg-black/30 border border-neutral-600 rounded px-2 py-1 text-sm outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => run(() => adminSetRokisAction(user.id, Number(rokisDraft[user.id] ?? user.rokis)))}
                    disabled={busy}
                    className="bg-[#00b06f] hover:bg-[#009a61] disabled:opacity-60 text-white text-xs font-bold px-3 py-1.5 rounded"
                  >
                    Set Rokis
                  </button>

                  {BADGES.map((badge) => {
                    const enabled = Boolean(user[badge.field]);
                    return (
                      <button
                        key={badge.key}
                        type="button"
                        onClick={() => run(() => adminSetBadgeAction(user.id, badge.key, !enabled))}
                        disabled={busy || user.isAdmin}
                        className={`text-xs font-bold px-3 py-1.5 rounded disabled:opacity-50 ${
                          enabled ? "bg-white text-black" : "bg-black/30 text-gray-200 hover:bg-black/50"
                        }`}
                      >
                        {enabled ? `Remove ${badge.label}` : `Add ${badge.label}`}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => run(() => adminBanAction(user.id, !user.isBanned))}
                    disabled={busy}
                    className={`text-xs font-bold px-3 py-1.5 rounded ${
                      user.isBanned
                        ? "bg-[#00b06f] hover:bg-[#009a61] text-white"
                        : "bg-red-500/30 hover:bg-red-500/60 text-red-200"
                    }`}
                  >
                    {user.isBanned ? "Unban" : "Ban"}
                  </button>

                  <button
                    type="button"
                    onClick={() => run(() => adminDeleteUserAction(user.id))}
                    disabled={busy}
                    className="bg-red-600/50 hover:bg-red-600/80 text-white text-xs font-bold px-3 py-1.5 rounded"
                  >
                    Delete Account
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "communities" && (
        <div className="flex flex-col gap-3 mt-4">
          {communities.length === 0 && (
            <div className="section rounded-lg p-6 text-center text-gray-300">No communities yet.</div>
          )}
          {communities.map((community) => (
            <div key={community.id} className="section rounded-lg p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Link href={`/communities/${community.id}`} className="font-bold hover:underline">{community.name}</Link>
                <span className="text-xs text-gray-400">
                  Owner @{community.owner?.username} · {community.memberCount} members · {formatDate(community.createdAt)}
                </span>
                {canModerate && (
                  <div className="ml-auto flex gap-2">
                    <button
                      type="button"
                      onClick={() => startEditCommunity(community)}
                      className="bg-neutral-600 hover:bg-neutral-500 text-white text-xs font-bold px-3 py-1.5 rounded"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => run(() => deleteCommunityAction(community.id))}
                      disabled={busy}
                      className="bg-red-500/30 hover:bg-red-500/60 disabled:opacity-60 text-red-200 text-xs font-bold px-3 py-1.5 rounded"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
              {community.description && <div className="text-sm text-gray-300 mt-2">{community.description}</div>}
              {canModerate && editCommunityId === community.id && (
                <form onSubmit={(event) => saveCommunity(event, community.id)} className="mt-3 flex flex-col gap-2 text-sm max-w-lg">
                  <input
                    value={communityDraft.name}
                    onChange={(event) => setCommunityDraft((current) => ({ ...current, name: event.target.value }))}
                    className="bg-black/30 border border-neutral-600 rounded px-3 py-1.5 outline-none"
                  />
                  <textarea
                    value={communityDraft.description}
                    onChange={(event) => setCommunityDraft((current) => ({ ...current, description: event.target.value }))}
                    rows={2}
                    className="bg-black/30 border border-neutral-600 rounded px-3 py-1.5 outline-none resize-none"
                  />
                  <select
                    value={communityDraft.joinMode}
                    onChange={(event) => setCommunityDraft((current) => ({ ...current, joinMode: event.target.value }))}
                    className="bg-black/30 border border-neutral-600 rounded px-3 py-1.5 outline-none"
                  >
                    <option value="auto">Automatic</option>
                    <option value="manual">Manual approval</option>
                  </select>
                  <div className="flex gap-2">
                    <button type="submit" disabled={busy} className="bg-[#00b06f] hover:bg-[#009a61] text-white font-bold px-4 py-1.5 rounded">Save</button>
                    <button type="button" onClick={() => setEditCommunityId(null)} className="bg-neutral-600 text-white px-4 py-1.5 rounded">Cancel</button>
                  </div>
                </form>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "creations" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 mt-4">
          {items.length === 0 && (
            <div className="section rounded-lg p-6 text-center text-gray-300 col-span-full">No creations yet.</div>
          )}
          {items.map((item) => (
            <div key={item.id} className="section rounded-lg overflow-hidden">
              <Link href={`/catalog/${item.id}`} className="block aspect-square bg-neutral-800 hover:no-underline">
                <ItemThumb item={item} />
              </Link>
              <div className="p-2 text-sm">
                <div className="font-bold truncate">{item.name}</div>
                <div className="text-xs text-gray-400 truncate">by @{item.creator.username} · {item.price} Rokis</div>
                {canModerate && (
                  <div className="flex gap-1 mt-2">
                    <button
                      type="button"
                      onClick={() => startEditItem(item)}
                      className="flex-1 bg-neutral-600 hover:bg-neutral-500 text-white text-xs font-bold py-1 rounded"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => run(() => deleteItemAction(item.id))}
                      disabled={busy}
                      className="flex-1 bg-red-500/30 hover:bg-red-500/60 text-red-200 text-xs font-bold py-1 rounded"
                    >
                      Delete
                    </button>
                  </div>
                )}
                {canModerate && editItemId === item.id && (
                  <form onSubmit={(event) => saveItem(event, item.id)} className="mt-2 flex flex-col gap-1">
                    <input
                      value={itemDraft.name}
                      onChange={(event) => setItemDraft((current) => ({ ...current, name: event.target.value }))}
                      className="bg-black/30 border border-neutral-600 rounded px-2 py-1 text-xs outline-none"
                    />
                    <input
                      type="number"
                      min={0}
                      max={1000000}
                      value={itemDraft.price}
                      onChange={(event) => setItemDraft((current) => ({ ...current, price: event.target.value }))}
                      className="bg-black/30 border border-neutral-600 rounded px-2 py-1 text-xs outline-none"
                    />
                    <div className="flex gap-1">
                      <button type="submit" disabled={busy} className="flex-1 bg-[#00b06f] text-white text-xs font-bold py-1 rounded">Save</button>
                      <button type="button" onClick={() => setEditItemId(null)} className="flex-1 bg-neutral-600 text-white text-xs py-1 rounded">Cancel</button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
