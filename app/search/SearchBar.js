"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function SearchBar({ type, initialKeyword = "", placeholder = "Search", autoFocus = false }) {
  const router = useRouter();
  const [value, setValue] = useState(initialKeyword);

  const submit = (event) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    router.push(`/search/${type}?keyword=${encodeURIComponent(trimmed)}`);
  };

  return (
    <form onSubmit={submit} className="flex items-center gap-2 w-full max-w-xl">
      <div className="relative flex-1">
        <span className="icon-spritesheet icon-search absolute left-2.5 top-1/2 -translate-y-1/2 opacity-70 pointer-events-none" />
        <input
          type="text"
          value={value}
          autoFocus={autoFocus}
          onChange={(event) => setValue(event.target.value)}
          placeholder={placeholder}
          className="bg-black/40 border border-neutral-600 focus:border-neutral-400 rounded-lg pl-10 pr-3 py-2 w-full text-sm outline-none placeholder:text-gray-500"
        />
      </div>
      <button type="submit" className="bg-[#00b06f] hover:bg-[#009a61] text-white font-bold text-sm px-5 py-2 rounded-lg">
        Search
      </button>
    </form>
  );
}
