"use client";

import { useStore, PRESETS } from "@/stores/useStore";
import { ALL_ATTRIBUTES } from "@/lib/similarity";
import { getAttributeColor } from "@/lib/graph-data";
import type { AttributeKey } from "@/lib/types";

const ATTRIBUTE_LABELS: Record<AttributeKey, string> = {
  tempo: "BPM",
  key: "Key",
  mode: "Mode",
  energy: "Energy",
  danceability: "Danceability",
  valence: "Valence",
  acousticness: "Acousticness",
  instrumentalness: "Instrumentalness",
  liveness: "Liveness",
  speechiness: "Speechiness",
  loudness: "Loudness",
  genres: "Genre",
  popularity: "Popularity",
  decade: "Decade",
  artist: "Artist",
};

const AUDIO_FEATURE_ATTRS: Set<string> = new Set([
  "tempo", "key", "mode", "energy", "danceability", "valence",
  "acousticness", "instrumentalness", "liveness", "speechiness", "loudness",
]);

const AUDIO_FEATURE_PRESETS: Set<string> = new Set([
  "By Key", "By Energy", "By BPM", "By Mood", "Acoustic",
]);

export default function AttributePanel() {
  const weights = useStore((s) => s.weights);
  const threshold = useStore((s) => s.threshold);
  const toggleAttribute = useStore((s) => s.toggleAttribute);
  const setThreshold = useStore((s) => s.setThreshold);
  const applyPreset = useStore((s) => s.applyPreset);
  const graphData = useStore((s) => s.graphData);
  const audioFeaturesAvailable = useStore((s) => s.audioFeaturesAvailable);
  const highlightMode = useStore((s) => s.highlightMode);
  const setHighlightMode = useStore((s) => s.setHighlightMode);

  const activePreset = PRESETS.find((p) => {
    const activeAttrs = ALL_ATTRIBUTES.filter((a) => weights[a] > 0);
    const presetAttrs = Object.entries(p.weights)
      .filter(([, w]) => (w ?? 0) > 0)
      .map(([k]) => k);
    return (
      activeAttrs.length === presetAttrs.length &&
      presetAttrs.every((a) => weights[a] > 0)
    );
  });

  return (
    <div className="w-64 flex flex-col h-full bg-[#0d0d14]/90 backdrop-blur-xl border-r border-white/5 overflow-y-auto">
      {/* Presets */}
      <div className="p-4 border-b border-white/5">
        <h3 className="text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30 mb-3">
          Presets
        </h3>
        <div className="grid grid-cols-2 gap-1.5">
          {PRESETS.map((preset) => {
            const isDisabled =
              !audioFeaturesAvailable && AUDIO_FEATURE_PRESETS.has(preset.name);
            return (
              <button
                key={preset.name}
                onClick={() => !isDisabled && applyPreset(preset)}
                disabled={isDisabled}
                className={`px-2.5 py-2 rounded-lg text-[11px] font-medium transition-all ${
                  isDisabled
                    ? "bg-white/3 text-white/15 border border-transparent cursor-not-allowed"
                    : activePreset?.name === preset.name
                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                    : "bg-white/5 text-white/50 border border-transparent hover:bg-white/8 hover:text-white/70"
                }`}
                title={isDisabled ? "Requires audio features (Extended Quota)" : ""}
              >
                <span className="mr-1">{preset.icon}</span>
                {preset.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Attributes */}
      <div className="p-4 border-b border-white/5 flex-1">
        <h3 className="text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30 mb-3">
          Attributes
        </h3>
        <div className="space-y-1">
          {ALL_ATTRIBUTES.map((attr) => {
            const isOn = weights[attr] > 0;
            const color = getAttributeColor(attr);
            const isDisabled =
              !audioFeaturesAvailable && AUDIO_FEATURE_ATTRS.has(attr);
            return (
              <button
                key={attr}
                onClick={() => !isDisabled && toggleAttribute(attr as AttributeKey)}
                disabled={isDisabled}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all ${
                  isDisabled
                    ? "text-white/10 cursor-not-allowed"
                    : isOn
                    ? "bg-white/8 text-white"
                    : "text-white/25 hover:text-white/40 hover:bg-white/3"
                }`}
                title={isDisabled ? "Requires audio features (Extended Quota)" : ""}
              >
                <span
                  className="w-2 h-2 rounded-full flex-shrink-0 transition-opacity"
                  style={{
                    backgroundColor: color,
                    opacity: isDisabled ? 0.08 : isOn ? 1 : 0.2,
                  }}
                />
                <span className="flex-1 text-left">
                  {ATTRIBUTE_LABELS[attr as AttributeKey]}
                </span>
                <span
                  className={`text-[10px] transition-opacity ${
                    isDisabled
                      ? "text-white/8"
                      : isOn
                      ? "text-white/40"
                      : "text-white/15"
                  }`}
                >
                  {isDisabled ? "N/A" : isOn ? "ON" : "OFF"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Threshold */}
      <div className="p-4 border-b border-white/5">
        <h3 className="text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30 mb-3">
          Edge Threshold
        </h3>
        <div className="space-y-2">
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={threshold}
            onChange={(e) => setThreshold(parseFloat(e.target.value))}
            className="w-full accent-emerald-500 h-1"
          />
          <div className="flex justify-between text-[10px] text-white/30">
            <span>More edges</span>
            <span>{(threshold * 100).toFixed(0)}%</span>
            <span>Fewer edges</span>
          </div>
        </div>
      </div>

      {/* Highlights */}
      <div className="p-4 border-b border-white/5">
        <h3 className="text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30 mb-3">
          Highlights
        </h3>
        <div className="flex gap-1.5">
          {([["none", "None"], ["hubs", "Hubs"], ["outliers", "Outliers"]] as const).map(
            ([mode, label]) => (
              <button
                key={mode}
                onClick={() => setHighlightMode(mode)}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-medium transition-all ${
                  highlightMode === mode
                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                    : "bg-white/5 text-white/40 border border-transparent hover:bg-white/8"
                }`}
              >
                {label}
              </button>
            )
          )}
        </div>
      </div>

      {/* Stats */}
      {graphData && (
        <div className="p-4">
          <h3 className="text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30 mb-3">
            Graph Stats
          </h3>
          <div className="space-y-1.5 text-xs text-white/40">
            <div className="flex justify-between">
              <span>Nodes</span>
              <span className="text-white/60">{graphData.nodes.length}</span>
            </div>
            <div className="flex justify-between">
              <span>Edges</span>
              <span className="text-white/60">{graphData.links.length}</span>
            </div>
            <div className="flex justify-between">
              <span>Density</span>
              <span className="text-white/60">
                {graphData.nodes.length > 1
                  ? (
                      (2 * graphData.links.length) /
                      (graphData.nodes.length * (graphData.nodes.length - 1))
                    ).toFixed(2)
                  : "0"}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
