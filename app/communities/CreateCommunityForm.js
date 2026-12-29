"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createCommunityAction } from "@/app/lib/actions";

export default function CreateCommunityForm({ price = 100 }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [joinMode, setJoinMode] = useState("auto");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await createCommunityAction({ name, description, joinMode });
      if (result?.ok) {
        setName("");
        setDescription("");
        setJoinMode("auto");
        setOpen(false);
        setMessage(`Community “${result.community.name}” was created!`);
        router.push(`/communities/${result.community.id}`);
        router.refresh();
      } else {
        setError(result?.error || "Could not create the community.");
      }
    } catch (createError) {
      setError(createError?.message || "Could not create the community.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="section rounded-lg p-4 mt-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[200px]">
          <div className="font-bold text-lg">Create a Community</div>
          <div className="text-sm text-gray-400">Start your own community for {price} Rokis.</div>
        </div>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="bg-[#00b06f] hover:bg-[#009a61] text-white font-bold text-sm px-5 py-2 rounded-lg"
        >
          {open ? "Close" : `Create for ${price} Rokis`}
        </button>
      </div>

      {message && <div className="mt-3 text-emerald-400 text-sm">{message}</div>}

      {open && (
        <form onSubmit={submit} className="mt-4 flex flex-col gap-3 text-sm max-w-xl">
          <label className="flex flex-col gap-1">
            <span className="text-gray-300">Community name</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              minLength={3}
              maxLength={40}
              placeholder="Community name"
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
              placeholder="What is your community about?"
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
          {error && <div className="text-red-400" role="alert">{error}</div>}
          <button
            type="submit"
            disabled={busy}
            className="bg-[#00b06f] hover:bg-[#009a61] disabled:opacity-60 text-white font-bold text-sm px-6 py-2 rounded-lg w-fit"
          >
            {busy ? "Creating…" : `Pay ${price} Rokis and Create`}
          </button>
        </form>
      )}
    </div>
  );
}
