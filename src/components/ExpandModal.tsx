"use client";

import { useState } from "react";
import { useStore } from "@/stores/useStore";

type ExpandMode = "spotify" | "custom";

const TRAIT_OPTIONS = [
  { key: "targetTempo", label: "BPM" },
  { key: "targetEnergy", label: "Energy" },
  { key: "targetDanceability", label: "Danceability" },
  { key: "targetValence", label: "Valence" },
  { key: "targetAcousticness", label: "Acousticness" },
] as const;

interface ExpandModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ExpandModal({ isOpen, onClose }: ExpandModalProps) {
  const [mode, setMode] = useState<ExpandMode>("spotify");
  const [count, setCount] = useState(10);
  const [selectedTraits, setSelectedTraits] = useState<Set<string>>(new Set());
  const [referenceTrackId, setReferenceTrackId] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tracks = useStore((s) => s.tracks);
  const addTracks = useStore((s) => s.addTracks);

  const toggleTrait = (key: string) => {
    const next = new Set(selectedTraits);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setSelectedTraits(next);
  };

  const handleExpand = async () => {
    setLoading(true);
    setError(null);

    try {
      let seedTrackIds: string[];

      if (mode === "custom" && referenceTrackId) {
        seedTrackIds = [referenceTrackId];
      } else {
        const shuffled = [...tracks].sort(() => Math.random() - 0.5);
        seedTrackIds = shuffled.slice(0, 5).map((t) => t.track.id);
      }

      const body: Record<string, unknown> = {
        seedTrackIds,
        limit: count,
      };

      if (mode === "custom" && referenceTrackId) {
        const refTrack = tracks.find((t) => t.track.id === referenceTrackId);
        if (refTrack?.audioFeatures) {
          const af = refTrack.audioFeatures;
          if (selectedTraits.has("targetTempo")) body.targetTempo = af.tempo;
          if (selectedTraits.has("targetEnergy")) body.targetEnergy = af.energy;
          if (selectedTraits.has("targetDanceability"))
            body.targetDanceability = af.danceability;
          if (selectedTraits.has("targetValence"))
            body.targetValence = af.valence;
          if (selectedTraits.has("targetAcousticness"))
            body.targetAcousticness = af.acousticness;
        }
      }

      const res = await fetch("/api/spotify/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 500 && typeof data.error === "string" && data.error.includes("404")) {
          throw new Error(
            "The Spotify Recommendations API is not available for this app. " +
            "Your Spotify developer app may need Extended Quota Mode. " +
            "Visit developer.spotify.com to request access."
          );
        }
        throw new Error(data.error || "Failed to get recommendations");
      }

      addTracks(data.tracks);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-[#12121a] border border-white/10 rounded-2xl w-full max-w-md mx-4 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
          <h2 className="text-white font-semibold text-sm">Expand Your Web</h2>
          <button
            onClick={onClose}
            className="text-white/30 hover:text-white/60 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Mode tabs */}
          <div className="flex rounded-xl bg-white/5 p-1">
            <button
              onClick={() => setMode("spotify")}
              className={`flex-1 py-2 text-xs font-medium rounded-lg transition-all ${
                mode === "spotify"
                  ? "bg-white/10 text-white"
                  : "text-white/40 hover:text-white/60"
              }`}
            >
              Spotify Recommendations
            </button>
            <button
              onClick={() => setMode("custom")}
              className={`flex-1 py-2 text-xs font-medium rounded-lg transition-all ${
                mode === "custom"
                  ? "bg-white/10 text-white"
                  : "text-white/40 hover:text-white/60"
              }`}
            >
              Custom Traits
            </button>
          </div>

          {/* Count */}
          <div>
            <label className="text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30 block mb-2">
              Number of songs
            </label>
            <div className="flex gap-2">
              {[5, 10, 15, 20].map((n) => (
                <button
                  key={n}
                  onClick={() => setCount(n)}
                  className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${
                    count === n
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                      : "bg-white/5 text-white/40 border border-transparent hover:bg-white/8"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          {/* Spotify mode explanation */}
          {mode === "spotify" && (
            <p className="text-white/30 text-xs leading-relaxed">
              Spotify will automatically pick up to 5 seed tracks from your web
              and recommend similar songs based on its own algorithm.
            </p>
          )}

          {/* Custom mode explanation */}
          {mode === "custom" && (
            <p className="text-white/30 text-xs leading-relaxed mb-1">
              Pick a reference song and traits to match. Both modes use
              Spotify&apos;s Recommendations API, which requires Extended Quota Mode.
            </p>
          )}

          {/* Custom mode options */}
          {mode === "custom" && (
            <>
              {/* Reference track */}
              <div>
                <label className="text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30 block mb-2">
                  Reference song
                </label>
                <select
                  value={referenceTrackId}
                  onChange={(e) => setReferenceTrackId(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-lg text-white text-xs focus:outline-none focus:border-emerald-500/50 appearance-none"
                >
                  <option value="" className="bg-[#12121a]">
                    Auto-select seeds
                  </option>
                  {tracks.map((t) => (
                    <option
                      key={t.track.id}
                      value={t.track.id}
                      className="bg-[#12121a]"
                    >
                      {t.track.name} — {t.track.artists[0]?.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Traits to match */}
              <div>
                <label className="text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30 block mb-2">
                  Traits to match
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {TRAIT_OPTIONS.map((trait) => (
                    <button
                      key={trait.key}
                      onClick={() => toggleTrait(trait.key)}
                      className={`px-3 py-1.5 rounded-lg text-xs transition-all ${
                        selectedTraits.has(trait.key)
                          ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                          : "bg-white/5 text-white/40 border border-transparent hover:bg-white/8"
                      }`}
                    >
                      {trait.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {error && (
            <div className="text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3 leading-relaxed">
              {error}
            </div>
          )}

          {/* Action */}
          <button
            onClick={handleExpand}
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-semibold rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed text-sm"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Expanding...
              </span>
            ) : (
              `Add ${count} Songs`
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
