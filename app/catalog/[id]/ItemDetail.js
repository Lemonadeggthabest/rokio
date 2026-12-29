"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import ItemThumb from "@/app/ItemThumb";
import { formatDate } from "@/app/lib/format";
import {
  buyItemAction,
  deleteItemAction,
  updateItemAction,
} from "@/app/lib/actions";

export default function ItemDetail({ item, owned, canManage, kindLabel }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isOwned, setIsOwned] = useState(owned);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(item.name);
  const [price, setPrice] = useState(String(item.price));

  const buy = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await buyItemAction(item.id);
      if (result?.ok) {
        setIsOwned(true);
        setMessage(result.message || "Purchased! It is now in your inventory.");
        router.refresh();
      } else {
        setError(result?.error || "Could not buy this item.");
      }
    } catch (buyError) {
      setError(buyError?.message || "Could not buy this item.");
    } finally {
      setBusy(false);
    }
  };

  const saveEdit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await updateItemAction(item.id, { name, price });
      if (result?.ok) {
        setEditing(false);
        setMessage("Item updated.");
        router.refresh();
      } else {
        setError(result?.error || "Could not update the item.");
      }
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setError("");
    const result = await deleteItemAction(item.id);
    if (result?.ok) {
      router.push("/catalog");
      router.refresh();
    } else {
      setError(result?.error || "Could not delete the item.");
      setBusy(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto w-full px-6 mt-5 pb-10">
      <Link href="/catalog" className="text-sm text-gray-300 hover:underline">← Back to Marketplace</Link>

      <div className="section rounded-lg p-5 mt-3 grid grid-cols-1 md:grid-cols-[300px_minmax(0,1fr)] gap-6">
        <div className="aspect-square bg-neutral-800 rounded-lg overflow-hidden flex items-center justify-center">
          <ItemThumb item={item} className="w-full h-full object-contain p-3" />
        </div>

        <div className="flex flex-col">
          <div className="text-xs uppercase tracking-wide text-gray-400">{kindLabel}</div>
          <h1 className="text-3xl font-extrabold">{item.name}</h1>
          <Link href={`/users/${item.creator?.id}/profile`} className="text-sm text-emerald-400 hover:underline mt-1 w-fit">
            By @{item.creator?.username || "unknown"}
          </Link>
          <div className="text-xs text-gray-400 mt-1">Published {formatDate(item.createdAt)}</div>

          <div className="mt-4 text-2xl font-extrabold flex items-center gap-2">
            <span className="icon-spritesheet-5 icon-robux" />
            {Number(item.price).toLocaleString("en-US")} Rokis
          </div>

          {message && (
            <div className="mt-3 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-sm px-3 py-2">
              {message}
            </div>
          )}
          {error && (
            <div className="mt-3 rounded-lg bg-red-500/15 border border-red-400/40 text-red-200 text-sm px-3 py-2" role="alert">
              {error}
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            {isOwned ? (
              <span className="bg-black/30 text-gray-200 text-sm font-bold px-4 py-2 rounded-lg">
                You own this item
              </span>
            ) : (
              <button
                type="button"
                onClick={buy}
                disabled={busy}
                className="bg-[#00b06f] hover:bg-[#009a61] disabled:opacity-60 text-white font-bold text-sm px-6 py-2 rounded-lg"
              >
                {busy ? "Buying…" : `Buy for ${item.price} Rokis`}
              </button>
            )}
            {isOwned && (
              <Link href="/my/avatar" className="bg-neutral-600 hover:bg-neutral-500 text-white text-sm font-medium px-4 py-2 rounded-lg hover:no-underline">
                Wear it in Avatar Editor
              </Link>
            )}
            {canManage && !editing && (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="bg-neutral-600 hover:bg-neutral-500 text-white text-sm font-medium px-4 py-2 rounded-lg"
              >
                Edit
              </button>
            )}
            {canManage && (
              <button
                type="button"
                onClick={remove}
                disabled={busy}
                className="bg-red-500/30 hover:bg-red-500/50 disabled:opacity-60 text-red-200 text-sm font-bold px-4 py-2 rounded-lg"
              >
                Delete
              </button>
            )}
          </div>

          {editing && (
            <form onSubmit={saveEdit} className="mt-4 flex flex-col gap-2 text-sm max-w-sm">
              <label className="flex flex-col gap-1">
                <span className="text-gray-300">Title</span>
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  maxLength={60}
                  className="bg-black/30 border border-neutral-600 rounded-lg px-3 py-2 outline-none focus:border-neutral-400"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-gray-300">Price in Rokis</span>
                <input
                  type="number"
                  min={0}
                  max={1000000}
                  step={1}
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                  required
                  className="bg-black/30 border border-neutral-600 rounded-lg px-3 py-2 outline-none focus:border-neutral-400"
                />
              </label>
              <div className="flex gap-2 mt-1">
                <button type="submit" disabled={busy} className="bg-[#00b06f] hover:bg-[#009a61] disabled:opacity-60 text-white font-bold px-4 py-1.5 rounded-md">
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setName(item.name);
                    setPrice(String(item.price));
                  }}
                  className="bg-neutral-600 hover:bg-neutral-500 text-white px-4 py-1.5 rounded-md"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
