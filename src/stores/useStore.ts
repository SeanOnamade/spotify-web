"use client";

import { create } from "zustand";
import type {
  EnrichedTrack,
  GraphData,
  Weights,
  GraphNode,
  Preset,
  AttributeKey,
} from "@/lib/types";
import { DEFAULT_WEIGHTS, ALL_ATTRIBUTES } from "@/lib/similarity";
import { buildGraphData } from "@/lib/graph-data";

interface SoundWebState {
  tracks: EnrichedTrack[];
  graphData: GraphData | null;
  weights: Weights;
  threshold: number;
  selectedNode: GraphNode | null;
  isLoading: boolean;
  error: string | null;
  playlistName: string;
  audioFeaturesAvailable: boolean;
  repulsion: number;
  spacing: number;
  highlightMode: "none" | "hubs" | "outliers";

  setTracks: (tracks: EnrichedTrack[]) => void;
  addTracks: (tracks: EnrichedTrack[]) => void;
  removeTracks: (trackIds: string[]) => void;
  setWeights: (weights: Weights) => void;
  toggleAttribute: (attr: AttributeKey) => void;
  setThreshold: (threshold: number) => void;
  applyPreset: (preset: Preset) => void;
  rebuildGraph: () => void;
  setSelectedNode: (node: GraphNode | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setPlaylistName: (name: string) => void;
  setAudioFeaturesAvailable: (available: boolean) => void;
  setRepulsion: (value: number) => void;
  setSpacing: (value: number) => void;
  setHighlightMode: (mode: "none" | "hubs" | "outliers") => void;
  clearAll: () => void;
}

export const useStore = create<SoundWebState>((set, get) => ({
  tracks: [],
  graphData: null,
  weights: { ...DEFAULT_WEIGHTS },
  threshold: 0.20,
  selectedNode: null,
  isLoading: false,
  error: null,
  playlistName: "",
  audioFeaturesAvailable: true,
  repulsion: 120,
  spacing: 70,
  highlightMode: "none",

  setTracks: (tracks) => {
    set({ tracks });
    get().rebuildGraph();
  },

  addTracks: (newTracks) => {
    const existing = get().tracks;
    const existingIds = new Set(existing.map((t) => t.track.id));
    const unique = newTracks.filter((t) => !existingIds.has(t.track.id));
    set({ tracks: [...existing, ...unique] });
    get().rebuildGraph();
  },

  removeTracks: (trackIds) => {
    const idSet = new Set(trackIds);
    set({ tracks: get().tracks.filter((t) => !idSet.has(t.track.id)) });
    get().rebuildGraph();
  },

  setWeights: (weights) => {
    set({ weights });
    get().rebuildGraph();
  },

  toggleAttribute: (attr) => {
    const weights = { ...get().weights };
    weights[attr] = weights[attr] > 0 ? 0 : 1;
    set({ weights });
    get().rebuildGraph();
  },

  setThreshold: (threshold) => {
    set({ threshold });
    get().rebuildGraph();
  },

  applyPreset: (preset) => {
    const weights: Weights = {};
    for (const attr of ALL_ATTRIBUTES) {
      weights[attr] = preset.weights[attr] ?? 0;
    }
    set({ weights });
    get().rebuildGraph();
  },

  rebuildGraph: () => {
    const { tracks, weights, threshold } = get();
    if (tracks.length < 2) {
      set({ graphData: null });
      return;
    }
    const graphData = buildGraphData(tracks, weights, threshold);
    set({ graphData });
  },

  setSelectedNode: (node) => set({ selectedNode: node }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  setPlaylistName: (playlistName) => set({ playlistName }),
  setAudioFeaturesAvailable: (audioFeaturesAvailable) =>
    set({ audioFeaturesAvailable }),
  setRepulsion: (repulsion) => set({ repulsion }),
  setSpacing: (spacing) => set({ spacing }),
  setHighlightMode: (highlightMode) => set({ highlightMode }),

  clearAll: () =>
    set({
      tracks: [],
      graphData: null,
      weights: { ...DEFAULT_WEIGHTS },
      threshold: 0.20,
      selectedNode: null,
      isLoading: false,
      error: null,
      playlistName: "",
      audioFeaturesAvailable: true,
      repulsion: 120,
      spacing: 70,
      highlightMode: "none",
    }),
}));

export const PRESETS: Preset[] = [
  {
    name: "General",
    icon: "🎵",
    weights: Object.fromEntries(ALL_ATTRIBUTES.map((a) => [a, 1])),
  },
  {
    name: "By Genre",
    icon: "🎸",
    weights: { genres: 1 },
  },
  {
    name: "By Key",
    icon: "🎹",
    weights: { key: 1, mode: 1 },
  },
  {
    name: "By Energy",
    icon: "⚡",
    weights: { energy: 1, loudness: 0.5 },
  },
  {
    name: "By BPM",
    icon: "🥁",
    weights: { tempo: 1 },
  },
  {
    name: "By Mood",
    icon: "😊",
    weights: { valence: 1, energy: 0.7, danceability: 0.7 },
  },
  {
    name: "By Decade",
    icon: "📅",
    weights: { decade: 1 },
  },
  {
    name: "Acoustic",
    icon: "🎻",
    weights: { acousticness: 1, instrumentalness: 0.7 },
  },
  {
    name: "By Artist",
    icon: "🎤",
    weights: { artist: 1 },
  },
];
