"use client";

import { faSearch } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const SEARCH_DESTINATIONS = [
  { type: "users", icon: "icon-search-user", label: "People" },
  { type: "experiences", icon: "icon-search-play", label: "Experiences" },
  { type: "marketplace", icon: "icon-search-shopping", label: "Marketplace" },
  { type: "groups", icon: "icon-search-users", label: "Groups" },
  { type: "creator-marketplace", icon: "icon-search-library", label: "Creator Marketplace" },
];

export default function HeaderSearch() {
  const router = useRouter();
  const [searchMenuOpen, setSearchMenuOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const containerRef = useRef(null);
  const keyword = searchValue.trim();
  const encoded = encodeURIComponent(keyword);

  useEffect(() => {
    if (!searchMenuOpen) return undefined;
    const handleClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setSearchMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [searchMenuOpen]);

  function submitSearch() {
    if (!keyword) return;
    setSearchMenuOpen(false);
    router.push(`/search/experiences?keyword=${encoded}`);
  }

  return (
    <div className="relative" ref={containerRef}>
      <FontAwesomeIcon icon={faSearch} className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none" />
      <input
        className="bg-black bg-opacity-50 pt-[2px] px-3 pl-9 font-light placeholder:text-gray-600 rounded-lg border-[1px] border-gray-700 focus:border-gray-800 w-96"
        value={searchValue}
        onChange={(event) => {
          setSearchValue(event.target.value);
          setSearchMenuOpen(event.target.value.trim().length > 0);
        }}
        onClick={(event) => setSearchMenuOpen(event.target.value.trim().length > 0)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            submitSearch();
          } else if (event.key === "Escape") {
            setSearchMenuOpen(false);
          }
        }}
        type="text"
        placeholder="Search"
      />
      {searchMenuOpen && keyword.length > 0 && (
        <div className="absolute left-0 top-full mt-1 w-[385px] bg-neutral-800 flex flex-col w-full text-neutral-400 font-medium rounded shadow-lg z-50 overflow-hidden">
          {SEARCH_DESTINATIONS.map((destination, index) => (
            <Link
              key={destination.type}
              href={`/search/${destination.type}?keyword=${encoded}`}
              className={`search-menu-item p-4 ${index < SEARCH_DESTINATIONS.length - 1 ? "border-b-[1px] border-neutral-600" : ""}`}
              onClick={() => setSearchMenuOpen(false)}
            >
              <span className={`icon-spritesheet-6 ${destination.icon} mr-1`} />
              <span className="text-white">{keyword}</span>
              <span> in {destination.label}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
