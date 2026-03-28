"use client";

import { useState } from "react";
import PlaylistInput from "@/components/PlaylistInput";
import SongSearch from "@/components/SongSearch";
import { useStore } from "@/stores/useStore";

export default function Home() {
  const [mode, setMode] = useState<"playlist" | "search">("playlist");
  const error = useStore((s) => s.error);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden">
      {/* Ambient background glow */}
      <div className="fixed inset-0 -z-10">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-emerald-500/8 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/3 right-1/4 w-80 h-80 bg-purple-500/8 rounded-full blur-[120px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-blue-500/5 rounded-full blur-[100px]" />
      </div>

      <div className="w-full max-w-md px-6 space-y-10">
        {/* Header */}
        <div className="text-center space-y-3">
          <h1 className="text-5xl font-bold tracking-tight">
            <span className="bg-gradient-to-r from-emerald-400 via-emerald-300 to-teal-400 bg-clip-text text-transparent">
              Sound
            </span>
            <span className="text-white/90">Web</span>
          </h1>
          <p className="text-white/40 text-sm tracking-wide">
            Visualize the DNA of your music
          </p>
        </div>

        {/* Mode tabs */}
        <div className="flex rounded-xl bg-white/5 p-1 border border-white/5">
          <button
            onClick={() => setMode("playlist")}
            className={`flex-1 py-2.5 text-xs font-medium rounded-lg transition-all ${
              mode === "playlist"
                ? "bg-white/10 text-white shadow-sm"
                : "text-white/40 hover:text-white/60"
            }`}
          >
            Paste Playlist Link
          </button>
          <button
            onClick={() => setMode("search")}
            className={`flex-1 py-2.5 text-xs font-medium rounded-lg transition-all ${
              mode === "search"
                ? "bg-white/10 text-white shadow-sm"
                : "text-white/40 hover:text-white/60"
            }`}
          >
            Build Your Own List
          </button>
        </div>

        {/* Input area */}
        {mode === "playlist" ? <PlaylistInput /> : <SongSearch />}

        {/* Error display */}
        {error && (
          <div className="text-red-400/80 text-xs text-center bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3">
            {error}
          </div>
        )}

        {/* Footer hint */}
        <p className="text-center text-white/20 text-[10px] tracking-wider">
          Works with public Spotify playlists
        </p>
      </div>
    </main>
  );
}
