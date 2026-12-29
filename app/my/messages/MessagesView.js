"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { claimOgRewardAction, readMessageAction, sendMessageAction } from "@/app/lib/actions";

function formatMessageDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
}

function SenderBadges({ sender }) {
  return (
    <>
      {sender.isVerified && <span className="icon-verified-small shrink-0" title="Verified" />}
      {sender.isOwner && <span className="icon-owner-small shrink-0" title="Owner" />}
      {sender.isStaff && <span className="icon-staff-small shrink-0" title="Staff" />}
      {sender.isAssetModerator && <span className="icon-assetmod-small shrink-0" title="Asset Moderator" />}
    </>
  );
}

export default function MessagesView({ initialInbox = [] }) {
  const router = useRouter();
  const [messages, setMessages] = useState(initialInbox);
  const [selectedId, setSelectedId] = useState(initialInbox[0]?.id ?? null);
  const [composing, setComposing] = useState(false);
  const [draft, setDraft] = useState({ to: "", subject: "", body: "" });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [claiming, setClaiming] = useState(false);

  const markRead = (id, list) => {
    const target = list.find((message) => message.id === id);
    if (!target || target.read) return;
    setMessages((current) => current.map((message) => (message.id === id ? { ...message, read: true } : message)));
    readMessageAction(id)
      .then((result) => {
        if (result?.ok && Array.isArray(result.inbox)) {
          setMessages(result.inbox);
          router.refresh();
        }
      })
      .catch(() => {});
  };

  const openMessage = (id) => {
    setComposing(false);
    setNotice("");
    setError("");
    setSelectedId(id);
    markRead(id, messages);
  };

  useEffect(() => {
    setMessages(initialInbox);
    const first = initialInbox[0];
    if (first && !first.read) markRead(first.id, initialInbox);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialInbox]);

  const claimReward = async (messageId) => {
    if (claiming) return;
    setClaiming(true);
    setError("");
    setNotice("");
    try {
      const result = await claimOgRewardAction(messageId);
      if (result?.ok) {
        setNotice(`You claimed ${result.claimed} Rokis!`);
        if (Array.isArray(result.inbox)) setMessages(result.inbox);
        router.refresh();
      } else {
        setError(result?.error || "Could not claim the reward.");
      }
    } catch (claimError) {
      setError(claimError?.message || "Could not claim the reward.");
    } finally {
      setClaiming(false);
    }
  };

  const selected = messages.find((message) => message.id === selectedId) || null;
  const unreadCount = messages.filter((message) => !message.read).length;

  const startCompose = (replyTo = null) => {
    setNotice("");
    setError("");
    setDraft({
      to: replyTo?.from?.username ?? "",
      subject: replyTo ? (replyTo.subject.toLowerCase().startsWith("re:") ? replyTo.subject : `RE: ${replyTo.subject}`) : "",
      body: "",
    });
    setComposing(true);
  };

  const send = async (event) => {
    event.preventDefault();
    if (sending) return;
    setError("");
    setNotice("");
    setSending(true);
    try {
      const result = await sendMessageAction({
        to: draft.to,
        subject: draft.subject,
        body: draft.body,
      });
      if (result?.ok) {
        setNotice(`Message sent to ${result.to}!`);
        setComposing(false);
        setDraft({ to: "", subject: "", body: "" });
        if (Array.isArray(result.inbox)) setMessages(result.inbox);
        router.refresh();
      } else {
        setError(result?.error || "Could not send the message.");
      }
    } catch (sendError) {
      setError(sendError?.message || "Could not send the message.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto w-full px-6 mt-5 pb-8">
      <div className="flex flex-wrap items-center gap-4">
        <div>
          <h1 className="text-[32px] font-extrabold leading-none">Messages</h1>
          <p className="text-sm text-gray-400 mt-1">
            {unreadCount > 0 ? `${unreadCount} unread` : "You're all caught up"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => startCompose()}
          className="ml-auto bg-[#00b06f] hover:bg-[#009a61] text-white font-bold text-sm px-5 py-2 rounded-lg"
        >
          New Message
        </button>
      </div>

      {notice && (
        <div className="mt-4 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-sm px-4 py-2">
          {notice}
        </div>
      )}

      <div className="mt-5 grid grid-cols-1 md:grid-cols-[340px_minmax(0,1fr)] gap-4 min-h-[480px]">
        <div className="section rounded-lg overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 border-b border-neutral-600 text-sm font-bold text-gray-300">Inbox</div>
          <div className="overflow-y-auto flex-1">
            {messages.length === 0 && (
              <div className="p-4 text-sm text-gray-400">Your inbox is empty. Messages you receive will show up here.</div>
            )}
            {messages.map((message) => (
              <button
                key={message.id}
                type="button"
                onClick={() => openMessage(message.id)}
                className={`w-full text-left px-4 py-3 border-b border-neutral-700 transition-colors ${
                  !composing && message.id === selectedId ? "bg-[#45474a]" : "hover:bg-[#414346]"
                }`}
              >
                <div className="flex items-center gap-1.5">
                  {!message.read && <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />}
                  <span className={`truncate ${!message.read ? "font-bold text-white" : "font-medium text-gray-200"}`}>
                    {message.from.displayName}
                  </span>
                  <SenderBadges sender={message.from} />
                  <span className="ml-auto text-[11px] text-gray-400 shrink-0">{formatMessageDate(message.createdAt)}</span>
                </div>
                <div className={`text-sm truncate mt-0.5 ${!message.read ? "font-semibold" : "text-gray-300"}`}>
                  {message.subject}
                </div>
                <div className="text-xs text-gray-400 truncate mt-0.5">{message.body}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="section rounded-lg p-5 flex flex-col">
          {composing ? (
            <form onSubmit={send} className="flex flex-col gap-3 flex-1">
              <h2 className="text-xl font-bold">New Message</h2>
              <label className="text-sm text-gray-300">
                To
                <input
                  type="text"
                  value={draft.to}
                  onChange={(event) => setDraft((current) => ({ ...current, to: event.target.value }))}
                  placeholder="Username"
                  className="mt-1 w-full bg-black/40 border border-neutral-600 rounded-lg px-3 py-2 text-sm outline-none focus:border-neutral-400"
                />
              </label>
              <label className="text-sm text-gray-300">
                Subject
                <input
                  type="text"
                  value={draft.subject}
                  onChange={(event) => setDraft((current) => ({ ...current, subject: event.target.value }))}
                  placeholder="Subject"
                  className="mt-1 w-full bg-black/40 border border-neutral-600 rounded-lg px-3 py-2 text-sm outline-none focus:border-neutral-400"
                />
              </label>
              <label className="text-sm text-gray-300 flex-1 flex flex-col">
                Message
                <textarea
                  value={draft.body}
                  onChange={(event) => setDraft((current) => ({ ...current, body: event.target.value }))}
                  rows={8}
                  placeholder="Write your message…"
                  className="mt-1 w-full flex-1 bg-black/40 border border-neutral-600 rounded-lg px-3 py-2 text-sm outline-none focus:border-neutral-400 resize-none"
                />
              </label>
              {error && (
                <div className="text-red-400 text-sm" role="alert">{error}</div>
              )}
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={sending}
                  className="bg-[#00b06f] hover:bg-[#009a61] disabled:opacity-60 text-white font-bold text-sm px-6 py-2 rounded-lg"
                >
                  {sending ? "Sending…" : "Send"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setComposing(false);
                    setError("");
                  }}
                  className="bg-neutral-600 hover:bg-neutral-500 text-white font-medium text-sm px-5 py-2 rounded-lg"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : selected ? (
            <>
              <div className="flex items-start gap-3 border-b border-neutral-600 pb-3">
                <div>
                  <h2 className="text-xl font-bold">{selected.subject}</h2>
                  <div className="text-sm text-gray-300 mt-1 flex items-center gap-1.5 flex-wrap">
                    <span>From</span>
                    <span className="text-white font-medium inline-flex items-center gap-1">
                      {selected.from.displayName}
                      <SenderBadges sender={selected.from} />
                    </span>
                    <span className="text-gray-400">@{selected.from.username}</span>
                    <span className="text-gray-400">· {formatMessageDate(selected.createdAt)}</span>
                  </div>
                </div>
                <div className="ml-auto flex gap-2">
                  <button
                    type="button"
                    onClick={() => startCompose(selected)}
                    className="bg-neutral-600 hover:bg-neutral-500 text-white text-sm font-medium px-4 py-1.5 rounded-md"
                  >
                    Reply
                  </button>
                </div>
              </div>
              <div className="mt-4 flex flex-col gap-3 text-[15px] text-gray-200 leading-relaxed whitespace-pre-line">
                {selected.body}
              </div>
              {selected.claim && (
                <div className="mt-5 rounded-lg border border-emerald-400/40 bg-emerald-500/10 p-4 flex flex-wrap items-center gap-3">
                  <div className="flex-1 min-w-[180px]">
                    <div className="font-bold text-white">OG Member Reward</div>
                    <div className="text-sm text-gray-300">
                      {selected.claim.claimed
                        ? "You already claimed this reward."
                        : `Claim ${selected.claim.amount} Rokis. This can only be claimed once.`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => claimReward(selected.id)}
                    disabled={selected.claim.claimed || claiming}
                    className="bg-[#00b06f] hover:bg-[#009a61] disabled:bg-neutral-600 disabled:text-gray-300 disabled:cursor-not-allowed text-white font-bold text-sm px-5 py-2 rounded-lg"
                  >
                    {selected.claim.claimed
                      ? "Claimed"
                      : claiming
                        ? "Claiming…"
                        : `Claim ${selected.claim.amount} Rokis`}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-400">
              {messages.length === 0 ? "No messages yet." : "Select a message to read it"}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
