"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import GraphCanvas from "@/components/GraphCanvas";
import AttributePanel from "@/components/AttributePanel";
import NodeDetail from "@/components/NodeDetail";
import ExpandModal from "@/components/ExpandModal";
import ExportButton from "@/components/ExportButton";
import DashboardModal from "@/components/DashboardModal";
import { useStore } from "@/stores/useStore";

export default function GraphPage() {
  const [expandOpen, setExpandOpen] = useState(false);
  const [dashboardOpen, setDashboardOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const router = useRouter();
  const tracks = useStore((s) => s.tracks);
  const playlistName = useStore((s) => s.playlistName);
  const selectedNode = useStore((s) => s.selectedNode);
  const clearAll = useStore((s) => s.clearAll);
  const audioFeaturesAvailable = useStore((s) => s.audioFeaturesAvailable);
  const repulsion = useStore((s) => s.repulsion);
  const setRepulsion = useStore((s) => s.setRepulsion);
  const spacing = useStore((s) => s.spacing);
  const setSpacing = useStore((s) => s.setSpacing);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const recCount = tracks.filter((t) => t.isRecommendation).length;

  const handleBack = () => {
    clearAll();
    router.push("/");
  };

  if (tracks.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-white/40 text-sm">No tracks loaded</p>
        <button
          onClick={() => router.push("/")}
          className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-white/60 text-xs transition-all"
        >
          Go back
        </button>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      {/* Top bar */}
      <header className="flex items-center justify-between px-4 py-2.5 bg-[#0a0a12]/80 backdrop-blur-xl border-b border-white/5 z-10 flex-shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={handleBack}
            className="text-white/30 hover:text-white/60 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-white/30 hover:text-white/60 transition-colors"
            title="Toggle sidebar"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div>
            <h1 className="text-white/80 text-sm font-medium">
              {playlistName || "SoundWeb"}
            </h1>
            <p className="text-white/30 text-[10px]">
              {tracks.length} songs{recCount > 0 && ` · ${recCount} recommended`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Layout sliders */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5" title="How strongly nodes push apart">
              <span className="text-white/25 text-[10px]">Repulsion</span>
              <input
                type="range"
                min={30}
                max={300}
                step={10}
                value={repulsion}
                onChange={(e) => setRepulsion(parseInt(e.target.value))}
                className="w-28 accent-emerald-500 h-1"
              />
            </div>
            <div className="flex items-center gap-1.5" title="Distance between linked nodes">
              <span className="text-white/25 text-[10px]">Spacing</span>
              <input
                type="range"
                min={20}
                max={150}
                step={5}
                value={spacing}
                onChange={(e) => setSpacing(parseInt(e.target.value))}
                className="w-28 accent-emerald-500 h-1"
              />
            </div>
          </div>

          <button
            onClick={() => setDashboardOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-white/60 hover:text-white text-xs transition-all"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 13h2v8H3zM9 9h2v12H9zM15 5h2v16h-2zM21 1h2v20h-2z" />
            </svg>
            Stats
          </button>
          <button
            onClick={() => setExpandOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/20 rounded-lg text-emerald-400 text-xs font-medium transition-all"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" d="M12 4v16m8-8H4" />
            </svg>
            Expand
          </button>
          <ExportButton />
        </div>
      </header>

      {/* Audio features warning */}
      {!audioFeaturesAvailable && !bannerDismissed && (
        <div className="flex items-center justify-between px-4 py-2 bg-amber-500/10 border-b border-amber-500/20 flex-shrink-0">
          <p className="text-amber-400/80 text-xs">
            Audio features (BPM, key, energy, etc.) are unavailable — your Spotify app may need Extended Quota Mode.
            Genre, Decade, and Popularity presets still work.
          </p>
          <button
            onClick={() => setBannerDismissed(true)}
            className="text-amber-400/50 hover:text-amber-400 ml-3 flex-shrink-0"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {/* Main area */}
      <div className="flex flex-1 min-h-0">
        {/* Left sidebar */}
        {sidebarOpen && <AttributePanel />}

        {/* Graph canvas */}
        <div className="flex-1 relative overflow-hidden bg-[#0a0a0f]">
          {/* Subtle background texture */}
          <div
            className="absolute inset-0 opacity-30 pointer-events-none"
            style={{
              backgroundImage: `radial-gradient(circle at 50% 50%, rgba(29,185,84,0.03) 0%, transparent 70%)`,
            }}
          />
          <GraphCanvas />
        </div>

        {/* Right detail panel */}
        {selectedNode && <NodeDetail />}
      </div>

      {/* Modals */}
      <ExpandModal isOpen={expandOpen} onClose={() => setExpandOpen(false)} />
      <DashboardModal isOpen={dashboardOpen} onClose={() => setDashboardOpen(false)} />
    </div>
  );
}
