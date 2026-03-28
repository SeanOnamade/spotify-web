"use client";

import { useMemo } from "react";
import { useStore } from "@/stores/useStore";
import { getDecade } from "@/lib/normalizers";

interface DashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function BarRow({ label, count, max }: { label: string; count: number; max: number }) {
  const pct = max > 0 ? (count / max) * 100 : 0;
  return (
    <div className="flex items-center gap-2">
      <span className="text-white/50 text-[11px] w-28 truncate flex-shrink-0 text-right">
        {label}
      </span>
      <div className="flex-1 h-4 bg-white/5 rounded-full overflow-hidden">
        <div
          className="h-full bg-emerald-500/40 rounded-full transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-white/30 text-[10px] w-6 text-right flex-shrink-0">
        {count}
      </span>
    </div>
  );
}

export default function DashboardModal({ isOpen, onClose }: DashboardModalProps) {
  const tracks = useStore((s) => s.tracks);

  const stats = useMemo(() => {
    if (tracks.length === 0) return null;

    const genreFreq = new Map<string, number>();
    const artistFreq = new Map<string, number>();
    const decadeFreq = new Map<number, number>();
    let totalDuration = 0;
    let totalPopularity = 0;

    for (const t of tracks) {
      totalDuration += t.track.duration_ms;
      totalPopularity += t.track.popularity;

      for (const artist of t.track.artists) {
        artistFreq.set(artist.name, (artistFreq.get(artist.name) ?? 0) + 1);
      }

      for (const ad of t.artistDetails) {
        for (const genre of ad.genres) {
          const g = genre.toLowerCase();
          genreFreq.set(g, (genreFreq.get(g) ?? 0) + 1);
        }
      }

      const decade = getDecade(t.track.album.release_date);
      decadeFreq.set(decade, (decadeFreq.get(decade) ?? 0) + 1);
    }

    const topGenres = [...genreFreq.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12);
    const topArtists = [...artistFreq.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
    const decades = [...decadeFreq.entries()]
      .sort((a, b) => a[0] - b[0]);

    const avgPopularity = Math.round(totalPopularity / tracks.length);
    const totalMinutes = Math.floor(totalDuration / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    const durationStr = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;

    return { topGenres, topArtists, decades, avgPopularity, durationStr };
  }, [tracks]);

  if (!isOpen || !stats) return null;

  const genreMax = stats.topGenres[0]?.[1] ?? 1;
  const artistMax = stats.topArtists[0]?.[1] ?? 1;
  const decadeMax = Math.max(...stats.decades.map(([, c]) => c), 1);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative bg-[#12121a] border border-white/10 rounded-2xl w-full max-w-2xl mx-4 shadow-2xl max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 flex-shrink-0">
          <h2 className="text-white font-semibold text-sm">Playlist Dashboard</h2>
          <button
            onClick={onClose}
            className="text-white/30 hover:text-white/60 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Summary row */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white/5 rounded-xl px-4 py-3 text-center">
              <p className="text-white/30 text-[10px] uppercase tracking-[0.15em] mb-1">Tracks</p>
              <p className="text-white text-xl font-bold">{tracks.length}</p>
            </div>
            <div className="bg-white/5 rounded-xl px-4 py-3 text-center">
              <p className="text-white/30 text-[10px] uppercase tracking-[0.15em] mb-1">Duration</p>
              <p className="text-white text-xl font-bold">{stats.durationStr}</p>
            </div>
            <div className="bg-white/5 rounded-xl px-4 py-3 text-center">
              <p className="text-white/30 text-[10px] uppercase tracking-[0.15em] mb-1">Avg Popularity</p>
              <p className="text-white text-xl font-bold">{stats.avgPopularity}<span className="text-white/30 text-sm">/100</span></p>
            </div>
          </div>

          {/* Two-column grid */}
          <div className="grid grid-cols-2 gap-6">
            {/* Genres */}
            <div>
              <h3 className="text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30 mb-3">
                Top Genres
              </h3>
              <div className="space-y-1.5">
                {stats.topGenres.map(([genre, count]) => (
                  <BarRow key={genre} label={genre} count={count} max={genreMax} />
                ))}
              </div>
            </div>

            {/* Decades */}
            <div>
              <h3 className="text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30 mb-3">
                Decades
              </h3>
              <div className="space-y-1.5">
                {stats.decades.map(([decade, count]) => (
                  <BarRow key={decade} label={`${decade}s`} count={count} max={decadeMax} />
                ))}
              </div>
            </div>
          </div>

          {/* Top Artists */}
          <div>
            <h3 className="text-[10px] font-semibold tracking-[0.2em] uppercase text-white/30 mb-3">
              Top Artists
            </h3>
            <div className="space-y-1.5">
              {stats.topArtists.map(([artist, count]) => (
                <BarRow key={artist} label={artist} count={count} max={artistMax} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
