"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { claimDailyRobuxAction } from "@/app/lib/actions";

const BASE_REWARD = 30;
const REWARD_STEP = 20;
const SCHEDULE_DAYS = 7;

function rewardForDay(day) {
  return BASE_REWARD + (Math.max(1, day) - 1) * REWARD_STEP;
}

function formatCountdown(targetIso, now) {
  const target = new Date(targetIso).getTime();
  const remaining = Math.max(0, target - now);
  const totalSeconds = Math.floor(remaining / 1000);
  const hours = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}

export default function DailyRokis({ initialStatus }) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [claiming, setClaiming] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [countdown, setCountdown] = useState(null);
  const refreshedRef = useRef(false);

  useEffect(() => {
    setStatus(initialStatus);
  }, [initialStatus]);

  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      setCountdown(formatCountdown(status.nextResetAt, now));
      if (!refreshedRef.current && new Date(status.nextResetAt).getTime() <= now) {
        refreshedRef.current = true;
        router.refresh();
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [status.nextResetAt, router]);

  const claim = async () => {
    if (claiming) return;
    setClaiming(true);
    setError("");
    setMessage("");
    try {
      const result = await claimDailyRobuxAction();
      if (result?.status) setStatus(result.status);
      if (result?.ok) {
        refreshedRef.current = false;
        setMessage(`You claimed ${result.claimed} Rokis! Come back tomorrow for Day ${result.status.streak + 1}.`);
        router.refresh();
      } else {
        setError(result?.error || "Could not claim your Daily Rokis right now.");
        router.refresh();
      }
    } catch (claimError) {
      setError(claimError?.message || "Could not claim your Daily Rokis right now.");
    } finally {
      setClaiming(false);
    }
  };

  const schedule = useMemo(
    () => Array.from({ length: SCHEDULE_DAYS }, (_, index) => {
      const day = index + 1;
      return { day, reward: rewardForDay(day) };
    }),
    []
  );

  const { claimedToday, streak, reward, balance } = status;

  return (
    <div className="max-w-5xl mx-auto w-full px-4 mt-5 pb-10">
      <div className="section rounded-lg p-6 flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[220px]">
          <h1 className="text-[32px] font-extrabold leading-tight">Daily Rokis</h1>
          <p className="text-sm text-gray-300 mt-1">
            Free Rokis every day. Claim once per UTC day — the longer your streak, the more you get.
          </p>
        </div>
        <div className="bg-black/30 rounded-lg px-5 py-3 text-right">
          <div className="text-xs text-gray-400 font-medium">Your Balance</div>
          <div className="text-2xl font-extrabold flex items-center justify-end gap-1">
            <span className="icon-spritesheet-5 icon-robux" />
            {Number(balance).toLocaleString("en-US")}
          </div>
        </div>
      </div>

      <div className="section rounded-lg p-6 mt-4 flex flex-wrap items-center gap-6">
        <div className="flex-1 min-w-[240px]">
          <div className="text-sm font-medium text-gray-300">Day {streak} reward</div>
          <div className="text-5xl font-extrabold flex items-center gap-2 mt-1">
            <span className="icon-spritesheet-5 icon-robux" />
            {Number(reward).toLocaleString("en-US")}
          </div>
          {claimedToday ? (
            <div className="text-sm text-gray-300 mt-2">
              Next reward: Day {streak + 1} — {rewardForDay(streak + 1)} Rokis.
              <br />
              Next claim unlocks in{" "}
              <span className="font-bold text-white tabular-nums">{countdown ?? "…"}</span>{" "}
              <span className="text-gray-400">(00:00 UTC)</span>.
            </div>
          ) : (
            <div className="text-sm text-gray-300 mt-2">
              Available now! Claim before 00:00 UTC to keep your streak — next reset in{" "}
              <span className="font-bold text-white tabular-nums">{countdown ?? "…"}</span>.
            </div>
          )}
        </div>
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={claim}
            disabled={claimedToday || claiming}
            className={`font-bold text-base px-8 py-3 rounded-lg ${
              claimedToday
                ? "bg-neutral-600 text-gray-300 cursor-not-allowed"
                : "bg-[#00b06f] hover:bg-[#009a61] text-white"
            } ${claiming ? "opacity-60" : ""}`}
          >
            {claimedToday ? "Claimed Today" : claiming ? "Claiming…" : `Claim ${reward} Rokis`}
          </button>
          <Link href="/my/transactions" className="text-xs text-emerald-400 hover:underline">
            View my transactions
          </Link>
        </div>
      </div>

      {message && (
        <div className="mt-4 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-sm px-4 py-2">
          {message}
        </div>
      )}
      {error && (
        <div className="mt-4 rounded-lg bg-red-500/15 border border-red-400/40 text-red-200 text-sm px-4 py-2" role="alert">
          {error}
        </div>
      )}

      <div className="mt-6">
        <h2 className="text-xl font-bold mb-1">Reward Schedule</h2>
        <p className="text-sm text-gray-400 mb-3">
          Day 1 pays {BASE_REWARD} Rokis, Day 2 pays {rewardForDay(2)}, and every consecutive UTC day adds{" "}
          {REWARD_STEP} more. Miss a UTC day and your streak resets to Day 1.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {schedule.map((entry) => {
            const isCurrent = entry.day === streak;
            const isPast = entry.day < streak;
            const stateLabel = isCurrent ? (claimedToday ? "Claimed" : "Today") : isPast ? "Passed" : "";
            return (
              <div
                key={entry.day}
                className={`rounded-lg p-3 text-center border-2 ${
                  isCurrent ? "border-emerald-400 bg-emerald-500/10" : "border-transparent bg-black/20"
                } ${isPast && !isCurrent ? "opacity-60" : ""}`}
              >
                <div className="text-xs font-medium text-gray-400 uppercase tracking-wide">Day {entry.day}</div>
                <div className="mt-1 font-extrabold text-lg flex items-center justify-center gap-1">
                  <span className="icon-spritesheet-5 icon-robux" />
                  {entry.reward}
                </div>
                <div className="text-[11px] mt-1 h-4 font-medium text-emerald-300">{stateLabel}</div>
              </div>
            );
          })}
        </div>
        <p className="text-xs text-gray-400 mt-3">
          The schedule keeps growing after Day {SCHEDULE_DAYS}: every extra consecutive day adds another {REWARD_STEP}{" "}
          Rokis. Days are counted in UTC and reset at 00:00 UTC.
        </p>
      </div>
    </div>
  );
}
