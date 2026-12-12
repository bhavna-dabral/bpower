"use client";
import React from "react";

export function PlatformLogo({ platform }: { platform: string }) {
  const key = platform.toLowerCase();

  if (key.includes("blinkit")) {
    return (
      <div className="inline-flex items-center gap-1.5 bg-[#F8CB46] text-slate-950 px-2.5 py-1 rounded-lg font-black text-xs tracking-tight shadow-2xs">
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
          <path d="M13 2L4 14h7l-1 8 10-12h-7l0-8z" />
        </svg>
        <span>blinkit</span>
      </div>
    );
  }

  if (key.includes("zepto")) {
    return (
      <div className="inline-flex items-center gap-1.5 bg-[#3B006A] text-white px-2.5 py-1 rounded-lg font-black text-xs tracking-tight shadow-2xs">
        <svg className="w-3.5 h-3.5 text-[#FF3269]" viewBox="0 0 24 24" fill="currentColor">
          <path d="M4 5h16l-9 9h9v5H4l9-9H4V5z" />
        </svg>
        <span>zepto</span>
      </div>
    );
  }

  if (key.includes("instamart")) {
    return (
      <div className="inline-flex items-center gap-1.5 bg-[#FC8019] text-white px-2.5 py-1 rounded-lg font-black text-xs tracking-tight shadow-2xs">
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
          <path d="M7 18c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm10 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zM7.2 14.8l.9-1.6h7.4c.8 0 1.4-.4 1.8-1l3.6-6.5-1.7-1-3.6 6.5H8.5L4.3 2H1v2h2l3.6 7.6-1.4 2.4c-.7 1.3.2 3 1.7 3H19v-2H7.4c-.1 0-.2-.1-.2-.2z" />
        </svg>
        <span>instamart</span>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5 bg-[#84C225] text-white px-2.5 py-1 rounded-lg font-black text-xs tracking-tight shadow-2xs">
      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2L3 9h3v11h12V9h3L12 2zm0 4.8L16 10v8H8v-8l4-3.2z" />
      </svg>
      <span>{platform}</span>
    </div>
  );
}

const LOCAL_IMAGES: Record<string, string> = {
  milk: "/images/amul-milk.png",
  salt: "/images/tata-salt.png",
  atta: "/images/aashirvaad-atta.png",
};

export function ProductThumbnail({
  name,
  imageUrl,
  size = "md",
}: {
  name: string;
  imageUrl?: string;
  size?: "sm" | "md" | "lg";
}) {
  const lower = name.toLowerCase();
  const dims =
    size === "sm" ? "w-12 h-12 text-xl" : size === "lg" ? "w-full h-36 text-4xl" : "w-16 h-16 text-2xl";

  const localMatch = Object.entries(LOCAL_IMAGES).find(([key]) => lower.includes(key));
  if (localMatch) {
    return (
      <img
        src={localMatch[1]}
        alt={name}
        className={`${dims} rounded-2xl object-contain p-1.5 border border-slate-200 bg-white shrink-0`}
      />
    );
  }

  const hasRealImage = imageUrl && !imageUrl.includes("placehold.co");
  if (hasRealImage) {
    return (
      <img
        src={imageUrl}
        alt={name}
        className={`${dims} rounded-2xl object-cover border border-slate-200 bg-white shrink-0`}
      />
    );
  }

  const presets: { match: string; bg: string; badge: string; emoji: string; sub: string }[] = [
    { match: "rice", bg: "from-emerald-100 to-teal-200 text-emerald-950 border-emerald-200", badge: "BASMATI", emoji: "🌾", sub: "5kg" },
    { match: "oil", bg: "from-yellow-100 to-amber-200 text-yellow-950 border-yellow-200", badge: "FORTUNE", emoji: "🌻", sub: "1L" },
    { match: "maggi", bg: "from-yellow-200 to-red-200 text-red-950 border-red-200", badge: "MAGGI", emoji: "🍜", sub: "70g" },
    { match: "bread", bg: "from-orange-100 to-amber-200 text-amber-900 border-amber-200", badge: "FRESH", emoji: "🍞", sub: "400g" },
    { match: "honey", bg: "from-amber-200 to-yellow-300 text-amber-950 border-amber-300", badge: "PURE", emoji: "🍯", sub: "500g" },
  ];

  const preset = presets.find((p) => lower.includes(p.match));
  if (preset) {
    return (
      <div
        className={`${dims} rounded-2xl bg-gradient-to-br ${preset.bg} border flex flex-col items-center justify-center shrink-0 select-none shadow-2xs`}
      >
        <span className="text-[8px] font-black tracking-widest uppercase opacity-75">{preset.badge}</span>
        <span className="leading-none my-0.5">{preset.emoji}</span>
        {size !== "sm" && <span className="text-[9px] font-bold opacity-70">{preset.sub}</span>}
      </div>
    );
  }

  return (
    <div
      className={`${dims} rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-100 border border-emerald-200 text-emerald-900 flex flex-col items-center justify-center shrink-0 select-none`}
    >
      <span className="leading-none">🛒</span>
      {size !== "sm" && (
        <span className="text-[9px] font-extrabold uppercase tracking-wider mt-1">
          {name.slice(0, 6)}
        </span>
      )}
    </div>
  );
}