"use client";

import { useState, useCallback } from "react";
import { useStore } from "@/stores/useStore";
import { useRouter } from "next/navigation";
import type { EnrichedTrack } from "@/lib/types";

export default function SongSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<EnrichedTrack[]>([]);
  const [searching, setSearching] = useState(false);
  const { tracks, addTracks, removeTracks, setLoading, setError, isLoading, setPlaylistName } =
    useStore();
  const router = useRouter();

  const searchTimeout = useCallback(
    (() => {
      let timer: NodeJS.Timeout;
      return (q: string) => {
        clearTimeout(timer);
        if (!q.trim()) {
          setResults([]);
          return;
        }
        timer = setTimeout(async () => {
          setSearching(true);
          try {
            const res = await fetch(
              `/api/spotify/search?q=${encodeURIComponent(q)}`
            );
            const data = await res.json();
            if (res.ok) {
              setResults(data.tracks);
            }
          } catch {
            /* ignore search errors */
          } finally {
            setSearching(false);
          }
        }, 400);
      };
    })(),
    []
  );

  const handleQueryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const q = e.target.value;
    setQuery(q);
    searchTimeout(q);
  };

  const addedIds = new Set(tracks.map((t) => t.track.id));

  const handleGenerate = () => {
    if (tracks.length < 2) {
      setError("Add at least 2 songs to generate a web");
      return;
    }
    setLoading(true);
    setError(null);
    setPlaylistName("Custom Collection");
    router.push("/graph");
    setLoading(false);
  };

  return (
    <div className="w-full space-y-4">
      <div className="relative group">
        <svg
          className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.35-4.35" strokeLinecap="round" />
        </svg>
        <input
          type="text"
          value={query}
          onChange={handleQueryChange}
          placeholder="Search for a song or artist..."
          className="w-full pl-11 pr-5 py-4 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/30 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/30 transition-all text-sm"
        />
        {searching && (
          <svg
            className="absolute right-4 top-1/2 -translate-y-1/2 animate-spin h-4 w-4 text-white/40"
            viewBox="0 0 24 24"
            fill="none"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
        )}
      </div>

      {results.length > 0 && (
        <div className="max-h-60 overflow-y-auto rounded-xl border border-white/10 bg-white/5 divide-y divide-white/5">
          {results.map((t) => {
            const isAdded = addedIds.has(t.track.id);
            return (
              <button
                key={t.track.id}
                onClick={() => !isAdded && addTracks([t])}
                disabled={isAdded}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 transition-colors text-left disabled:opacity-40"
              >
                {t.track.album.images[2] && (
                  <img
                    src={t.track.album.images[2].url}
                    alt=""
                    className="w-10 h-10 rounded object-cover flex-shrink-0"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-white text-sm truncate">{t.track.name}</p>
                  <p className="text-white/40 text-xs truncate">
                    {t.track.artists.map((a) => a.name).join(", ")}
                  </p>
                </div>
                {isAdded ? (
                  <span className="text-emerald-400 text-xs flex-shrink-0">Added</span>
                ) : (
                  <span className="text-white/20 text-lg flex-shrink-0">+</span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {tracks.length > 0 && (
        <div className="space-y-2">
          <p className="text-white/50 text-xs font-medium tracking-wider uppercase">
            Your songs ({tracks.length})
          </p>
          <div className="max-h-48 overflow-y-auto space-y-1">
            {tracks.map((t) => (
              <div
                key={t.track.id}
                className="flex items-center gap-3 px-3 py-2 rounded-lg bg-white/5 group"
              >
                {t.track.album.images[2] && (
                  <img
                    src={t.track.album.images[2].url}
                    alt=""
                    className="w-8 h-8 rounded object-cover"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-white text-xs truncate">{t.track.name}</p>
                  <p className="text-white/40 text-[10px] truncate">
                    {t.track.artists.map((a) => a.name).join(", ")}
                  </p>
                </div>
                <button
                  onClick={() => removeTracks([t.track.id])}
                  className="text-white/20 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100 flex-shrink-0"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
          <button
            onClick={handleGenerate}
            disabled={isLoading || tracks.length < 2}
            className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-semibold rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed text-sm tracking-wide mt-2"
          >
            Generate Web ({tracks.length} songs)
          </button>
        </div>
      )}
    </div>
  );
}
