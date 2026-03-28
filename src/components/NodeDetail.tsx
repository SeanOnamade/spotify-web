"use client";

import { useStore } from "@/stores/useStore";
import { getAttributeColor } from "@/lib/graph-data";
import { getDecade } from "@/lib/normalizers";
import type { GraphNode, AudioFeatures } from "@/lib/types";
import { useRef, useEffect } from "react";

const KEY_NAMES = [
  "C", "C#", "D", "D#", "E", "F",
  "F#", "G", "G#", "A", "A#", "B",
];

function formatKey(key: number, mode: number): string {
  if (key < 0 || key > 11) return "Unknown";
  return `${KEY_NAMES[key]} ${mode === 1 ? "Major" : "Minor"}`;
}

const RADAR_ATTRS: { key: keyof AudioFeatures; label: string }[] = [
  { key: "energy", label: "Energy" },
  { key: "danceability", label: "Dance" },
  { key: "valence", label: "Valence" },
  { key: "acousticness", label: "Acoustic" },
  { key: "instrumentalness", label: "Instr." },
  { key: "liveness", label: "Live" },
  { key: "speechiness", label: "Speech" },
];

function RadarChart({ features }: { features: AudioFeatures }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const size = 180;
    const center = size / 2;
    const maxRadius = size / 2 - 30;
    const n = RADAR_ATTRS.length;

    canvas.width = size * 2;
    canvas.height = size * 2;
    ctx.scale(2, 2);
    ctx.clearRect(0, 0, size, size);

    // Grid rings
    for (let ring = 1; ring <= 4; ring++) {
      const r = (ring / 4) * maxRadius;
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const angle = (i * 2 * Math.PI) / n - Math.PI / 2;
        const x = center + r * Math.cos(angle);
        const y = center + r * Math.sin(angle);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = "rgba(255,255,255,0.06)";
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }

    // Axes
    for (let i = 0; i < n; i++) {
      const angle = (i * 2 * Math.PI) / n - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(center, center);
      ctx.lineTo(
        center + maxRadius * Math.cos(angle),
        center + maxRadius * Math.sin(angle)
      );
      ctx.strokeStyle = "rgba(255,255,255,0.06)";
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }

    // Data polygon
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const idx = i % n;
      const attr = RADAR_ATTRS[idx];
      const val = features[attr.key] as number;
      const angle = (idx * 2 * Math.PI) / n - Math.PI / 2;
      const r = val * maxRadius;
      const x = center + r * Math.cos(angle);
      const y = center + r * Math.sin(angle);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = "rgba(29, 185, 84, 0.15)";
    ctx.fill();
    ctx.strokeStyle = "rgba(29, 185, 84, 0.6)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Data points + labels
    for (let i = 0; i < n; i++) {
      const attr = RADAR_ATTRS[i];
      const val = features[attr.key] as number;
      const angle = (i * 2 * Math.PI) / n - Math.PI / 2;

      // Point
      const px = center + val * maxRadius * Math.cos(angle);
      const py = center + val * maxRadius * Math.sin(angle);
      ctx.beginPath();
      ctx.arc(px, py, 2.5, 0, 2 * Math.PI);
      ctx.fillStyle = "#1DB954";
      ctx.fill();

      // Label
      const lx = center + (maxRadius + 16) * Math.cos(angle);
      const ly = center + (maxRadius + 16) * Math.sin(angle);
      ctx.font = "8px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.fillText(attr.label, lx, ly);
    }
  }, [features]);

  return (
    <canvas
      ref={canvasRef}
      className="w-[180px] h-[180px] mx-auto"
      style={{ imageRendering: "auto" }}
    />
  );
}

function StatRow({
  label,
  value,
  isActive,
  color,
}: {
  label: string;
  value: string;
  isActive?: boolean;
  color?: string;
}) {
  return (
    <div className="flex justify-between items-center py-1.5">
      <span className="flex items-center gap-1.5">
        {isActive && color && (
          <span
            className="w-1.5 h-1.5 rounded-full flex-shrink-0"
            style={{ backgroundColor: color }}
          />
        )}
        <span className={`text-xs ${isActive ? "text-white/60" : "text-white/40"}`}>
          {label}
        </span>
      </span>
      <span className={`text-xs font-medium ${isActive ? "text-white/90" : "text-white/70"}`}>
        {value}
      </span>
    </div>
  );
}

function QuickFact({
  label,
  value,
  isActive,
  color,
}: {
  label: string;
  value: string;
  isActive: boolean;
  color?: string;
}) {
  return (
    <div
      className={`px-3 py-2 rounded-lg border ${
        isActive
          ? "bg-white/8 border-white/10"
          : "bg-white/3 border-transparent"
      }`}
    >
      <div className="flex items-center gap-1.5 mb-0.5">
        {isActive && color && (
          <span
            className="w-1.5 h-1.5 rounded-full flex-shrink-0"
            style={{ backgroundColor: color }}
          />
        )}
        <span className="text-[9px] uppercase tracking-[0.15em] text-white/30 font-medium">
          {label}
        </span>
      </div>
      <span className="text-white/80 text-sm font-semibold">{value}</span>
    </div>
  );
}

export default function NodeDetail() {
  const selectedNode = useStore((s) => s.selectedNode);
  const setSelectedNode = useStore((s) => s.setSelectedNode);
  const graphData = useStore((s) => s.graphData);
  const weights = useStore((s) => s.weights);

  if (!selectedNode) return null;

  const { track } = selectedNode;
  const af = track.audioFeatures;
  const genres = track.artistDetails.flatMap((a) => a.genres);
  const uniqueGenres = [...new Set(genres)].slice(0, 8);

  const isAttrActive = (attr: string) => (weights[attr] ?? 0) > 0;

  const connectedEdges = graphData?.links.filter((l) => {
    const sId = typeof l.source === "string" ? l.source : (l.source as unknown as GraphNode).id;
    const tId = typeof l.target === "string" ? l.target : (l.target as unknown as GraphNode).id;
    return sId === selectedNode.id || tId === selectedNode.id;
  }) ?? [];

  const connectedNodes = connectedEdges
    .map((edge) => {
      const sId = typeof edge.source === "string" ? edge.source : (edge.source as unknown as GraphNode).id;
      const tId = typeof edge.target === "string" ? edge.target : (edge.target as unknown as GraphNode).id;
      const otherId = sId === selectedNode.id ? tId : sId;
      const otherNode = graphData?.nodes.find((n) => n.id === otherId);
      return otherNode ? { node: otherNode, similarity: edge.similarity } : null;
    })
    .filter((x): x is { node: GraphNode; similarity: number } => x != null)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 10);

  return (
    <div className="w-80 h-full bg-[#0d0d14]/95 backdrop-blur-xl border-l border-white/5 overflow-y-auto flex flex-col">
      {/* Close */}
      <div className="flex justify-end p-3">
        <button
          onClick={() => setSelectedNode(null)}
          className="text-white/30 hover:text-white/60 transition-colors"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Album art */}
      <div className="px-6 pb-4">
        <div className="relative group">
          <img
            src={track.track.album.images[0]?.url ?? ""}
            alt={track.track.name}
            className="w-full aspect-square rounded-xl object-cover shadow-2xl"
          />
          {selectedNode.isRecommendation && (
            <span className="absolute top-2 right-2 bg-purple-500/80 text-white text-[9px] px-2 py-0.5 rounded-full font-medium tracking-wider">
              NEW
            </span>
          )}
        </div>
      </div>

      {/* Track info */}
      <div className="px-6 pb-4">
        <h2 className="text-white text-lg font-semibold leading-snug">
          {track.track.name}
        </h2>
        <p className="text-white/50 text-sm mt-1">
          {track.track.artists.map((a) => a.name).join(", ")}
        </p>
        <p className="text-white/30 text-xs mt-0.5">{track.track.album.name}</p>
      </div>

      {/* Spotify link */}
      <div className="px-6 pb-4">
        <a
          href={track.track.external_urls.spotify}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#1DB954]/15 hover:bg-[#1DB954]/25 rounded-lg text-[#1DB954] text-xs font-medium transition-colors"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
          </svg>
          Open in Spotify
        </a>
      </div>

      {/* Quick Facts */}
      <div className="px-6 pb-4">
        <h3 className="text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30 mb-2">
          Quick Facts
        </h3>
        <div className="grid grid-cols-2 gap-1.5">
          {af && (
            <QuickFact
              label="BPM"
              value={af.tempo.toFixed(0)}
              isActive={isAttrActive("tempo")}
              color={getAttributeColor("tempo")}
            />
          )}
          {af && (
            <QuickFact
              label="Key"
              value={formatKey(af.key, af.mode)}
              isActive={isAttrActive("key") || isAttrActive("mode")}
              color={getAttributeColor("key")}
            />
          )}
          <QuickFact
            label="Decade"
            value={`${getDecade(track.track.album.release_date)}s`}
            isActive={isAttrActive("decade")}
            color={getAttributeColor("decade")}
          />
          {uniqueGenres.length > 0 && (
            <QuickFact
              label="Genre"
              value={uniqueGenres[0]}
              isActive={isAttrActive("genres")}
              color={getAttributeColor("genres")}
            />
          )}
          {af && (
            <QuickFact
              label="Energy"
              value={`${(af.energy * 100).toFixed(0)}%`}
              isActive={isAttrActive("energy")}
              color={getAttributeColor("energy")}
            />
          )}
          {af && (
            <QuickFact
              label="Mood"
              value={af.valence > 0.6 ? "Happy" : af.valence > 0.4 ? "Neutral" : "Melancholy"}
              isActive={isAttrActive("valence")}
              color={getAttributeColor("valence")}
            />
          )}
        </div>
      </div>

      {/* Genres */}
      {uniqueGenres.length > 0 && (
        <div className="px-6 pb-4">
          <h3 className="text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30 mb-2">
            Genres
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {uniqueGenres.map((genre) => (
              <span
                key={genre}
                className="px-2 py-1 bg-white/5 rounded text-[10px] text-white/50"
              >
                {genre}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Radar chart */}
      {af && (
        <div className="px-6 pb-4">
          <h3 className="text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30 mb-2">
            Audio Profile
          </h3>
          <RadarChart features={af} />
        </div>
      )}

      {/* Stats */}
      {af && (
        <div className="px-6 pb-4">
          <h3 className="text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30 mb-2">
            Details
          </h3>
          <div className="divide-y divide-white/5">
            <StatRow
              label="BPM"
              value={af.tempo.toFixed(0)}
              isActive={isAttrActive("tempo")}
              color={getAttributeColor("tempo")}
            />
            <StatRow
              label="Key"
              value={formatKey(af.key, af.mode)}
              isActive={isAttrActive("key") || isAttrActive("mode")}
              color={getAttributeColor("key")}
            />
            <StatRow
              label="Popularity"
              value={`${track.track.popularity}/100`}
              isActive={isAttrActive("popularity")}
              color={getAttributeColor("popularity")}
            />
            <StatRow
              label="Duration"
              value={`${Math.floor(track.track.duration_ms / 60000)}:${String(
                Math.floor((track.track.duration_ms % 60000) / 1000)
              ).padStart(2, "0")}`}
            />
            <StatRow
              label="Released"
              value={track.track.album.release_date}
              isActive={isAttrActive("decade")}
              color={getAttributeColor("decade")}
            />
            <StatRow
              label="Loudness"
              value={`${af.loudness.toFixed(1)} dB`}
              isActive={isAttrActive("loudness")}
              color={getAttributeColor("loudness")}
            />
            <StatRow label="Time Sig" value={`${af.time_signature}/4`} />
          </div>
        </div>
      )}

      {/* Connected songs */}
      {connectedNodes.length > 0 && (
        <div className="px-6 pb-6">
          <h3 className="text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30 mb-2">
            Connected Songs
          </h3>
          <div className="space-y-1">
            {connectedNodes.map(({ node, similarity }) => (
              <button
                key={node.id}
                onClick={() => setSelectedNode(node)}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-white/5 transition-colors text-left"
              >
                <img
                  src={node.albumArt}
                  alt=""
                  className="w-8 h-8 rounded object-cover flex-shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-white/70 text-xs truncate">{node.name}</p>
                  <p className="text-white/30 text-[10px] truncate">
                    {node.artist}
                  </p>
                </div>
                <span className="text-white/20 text-[10px] flex-shrink-0">
                  {(similarity * 100).toFixed(0)}%
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
