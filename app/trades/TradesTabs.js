"use client";

import { useState } from "react";

const TABS = [
  { id: "inbound", label: "Inbound Trades" },
  { id: "outbound", label: "Outbound Trades" },
  { id: "completed", label: "Completed Trades" },
  { id: "trade-items", label: "Trade Items" },
];

const EMPTY_TEXT = {
  inbound: ["No Inbound Trades", "When another player sends you a trade offer it will appear here."],
  outbound: ["No Outbound Trades", "Trades you send to other players will appear here until they respond."],
  completed: ["No Completed Trades", "Trades that you and another player both accepted will appear here."],
  "trade-items": ["Trading isn't available yet", "Trading items will unlock once items and trades are added to Rokio."],
};

export default function TradesTabs() {
  const [tab, setTab] = useState("inbound");
  const empty = EMPTY_TEXT[tab] ?? EMPTY_TEXT.inbound;

  return (
    <div>
      <div className="section grid grid-cols-2 sm:grid-cols-4 text-center font-medium rounded-sm overflow-hidden">
        {TABS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            onClick={() => setTab(entry.id)}
            className={`p-2.5 text-sm ${entry.id === tab ? "about-boxshadow text-white" : "hover-about-boxshadow text-gray-300"}`}
          >
            {entry.label}
          </button>
        ))}
      </div>

      <div className="section rounded-lg mt-4 p-10 flex flex-col items-center text-center">
        <div className="w-20 h-20 rounded-full bg-black/25 flex items-center justify-center mb-4">
          <span className="icon-spritesheet icon-nav-trade opacity-70 scale-150" />
        </div>
        <div className="text-xl font-bold">{empty[0]}</div>
        <div className="text-sm text-gray-300 mt-1 max-w-md">{empty[1]}</div>
      </div>
    </div>
  );
}
