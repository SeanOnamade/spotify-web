import { describe, it, expect } from "vitest";
import { computeSimilarity, ALL_ATTRIBUTES, DEFAULT_WEIGHTS } from "../similarity";
import type { EnrichedTrack, AudioFeatures } from "../types";

function makeTrack(overrides: {
  id?: string;
  name?: string;
  audioFeatures?: Partial<AudioFeatures> | null;
  genres?: string[];
  popularity?: number;
  releaseDate?: string;
}): EnrichedTrack {
  const af = overrides.audioFeatures === null
    ? null
    : {
        id: overrides.id ?? "t1",
        tempo: 120,
        key: 0,
        mode: 1,
        time_signature: 4,
        energy: 0.5,
        danceability: 0.5,
        valence: 0.5,
        acousticness: 0.5,
        instrumentalness: 0.0,
        liveness: 0.1,
        speechiness: 0.05,
        loudness: -10,
        ...overrides.audioFeatures,
      };

  return {
    track: {
      id: overrides.id ?? "t1",
      name: overrides.name ?? "Test Track",
      artists: [{ id: "a1", name: "Test Artist" }],
      album: {
        id: "alb1",
        name: "Test Album",
        images: [],
        release_date: overrides.releaseDate ?? "2020-01-01",
      },
      duration_ms: 200000,
      popularity: overrides.popularity ?? 50,
      preview_url: null,
      external_urls: { spotify: "https://open.spotify.com/track/t1" },
    },
    audioFeatures: af,
    artistDetails: [
      {
        id: "a1",
        name: "Test Artist",
        genres: overrides.genres ?? ["rock"],
        popularity: 50,
      },
    ],
  };
}

describe("computeSimilarity", () => {
  it("returns 1.0 for identical tracks with all attributes", () => {
    const track = makeTrack({ id: "t1" });
    const { score } = computeSimilarity(track, track, DEFAULT_WEIGHTS);
    expect(score).toBeCloseTo(1.0, 2);
  });

  it("returns 0 when all weights are 0", () => {
    const a = makeTrack({ id: "t1" });
    const b = makeTrack({ id: "t2", audioFeatures: { tempo: 180 } });
    const weights = Object.fromEntries(ALL_ATTRIBUTES.map((a) => [a, 0]));
    const { score } = computeSimilarity(a, b, weights);
    expect(score).toBe(0);
  });

  it("tempo-only: identical BPM gives 1.0", () => {
    const a = makeTrack({ id: "t1", audioFeatures: { tempo: 120 } });
    const b = makeTrack({ id: "t2", audioFeatures: { tempo: 120 } });
    const { score } = computeSimilarity(a, b, { tempo: 1 });
    expect(score).toBeCloseTo(1.0, 5);
  });

  it("tempo-only: different BPM gives < 1.0", () => {
    const a = makeTrack({ id: "t1", audioFeatures: { tempo: 80 } });
    const b = makeTrack({ id: "t2", audioFeatures: { tempo: 160 } });
    const { score } = computeSimilarity(a, b, { tempo: 1 });
    expect(score).toBeLessThan(1.0);
    expect(score).toBeGreaterThan(0);
  });

  it("returns 0 for audio attributes when audioFeatures is null", () => {
    const a = makeTrack({ id: "t1", audioFeatures: null });
    const b = makeTrack({ id: "t2", audioFeatures: null });
    const { score } = computeSimilarity(a, b, { tempo: 1 });
    expect(score).toBe(0);
  });

  it("genre-only: same genres gives 1.0", () => {
    const a = makeTrack({ id: "t1", genres: ["rock", "pop"] });
    const b = makeTrack({ id: "t2", genres: ["rock", "pop"] });
    const { score } = computeSimilarity(a, b, { genres: 1 });
    expect(score).toBeCloseTo(1.0, 5);
  });

  it("genre-only: different genres gives 0", () => {
    const a = makeTrack({ id: "t1", genres: ["rock"] });
    const b = makeTrack({ id: "t2", genres: ["jazz"] });
    const { score } = computeSimilarity(a, b, { genres: 1 });
    expect(score).toBe(0);
  });

  it("decade-only: same decade gives 1.0", () => {
    const a = makeTrack({ id: "t1", releaseDate: "2022-01-01" });
    const b = makeTrack({ id: "t2", releaseDate: "2025-06-15" });
    const { score } = computeSimilarity(a, b, { decade: 1 });
    expect(score).toBeCloseTo(1.0, 5);
  });

  it("decade-only: different decades gives < 1.0", () => {
    const a = makeTrack({ id: "t1", releaseDate: "1990-01-01" });
    const b = makeTrack({ id: "t2", releaseDate: "2020-01-01" });
    const { score } = computeSimilarity(a, b, { decade: 1 });
    expect(score).toBeLessThan(1.0);
  });

  it("key-only: same key gives 1.0", () => {
    const a = makeTrack({ id: "t1", audioFeatures: { key: 5 } });
    const b = makeTrack({ id: "t2", audioFeatures: { key: 5 } });
    const { score } = computeSimilarity(a, b, { key: 1 });
    expect(score).toBeCloseTo(1.0, 5);
  });

  it("key-only: key=-1 gives 0 similarity", () => {
    const a = makeTrack({ id: "t1", audioFeatures: { key: -1 } });
    const b = makeTrack({ id: "t2", audioFeatures: { key: 5 } });
    const { score } = computeSimilarity(a, b, { key: 1 });
    expect(score).toBe(0);
  });

  it("popularity-only works without audio features", () => {
    const a = makeTrack({ id: "t1", audioFeatures: null, popularity: 80 });
    const b = makeTrack({ id: "t2", audioFeatures: null, popularity: 80 });
    const { score } = computeSimilarity(a, b, { popularity: 1 });
    expect(score).toBeCloseTo(1.0, 5);
  });

  it("reports the dominant attribute as primaryAttribute", () => {
    const a = makeTrack({
      id: "t1",
      audioFeatures: { tempo: 120, energy: 0.9 },
      genres: ["rock"],
    });
    const b = makeTrack({
      id: "t2",
      audioFeatures: { tempo: 120, energy: 0.1 },
      genres: ["jazz"],
    });
    const { primaryAttribute } = computeSimilarity(a, b, {
      tempo: 1,
      energy: 1,
      genres: 1,
    });
    expect(primaryAttribute).toBe("tempo");
  });
});
