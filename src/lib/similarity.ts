import type { EnrichedTrack, Weights, AttributeKey } from "./types";
import {
  normalizeTempo,
  normalizeLoudness,
  normalizePopularity,
  keyDistance,
  genreSimilarity,
  getDecadeNormalized,
  getAllGenres,
  artistSimilarity,
} from "./normalizers";

export const ALL_ATTRIBUTES: AttributeKey[] = [
  "tempo",
  "key",
  "mode",
  "energy",
  "danceability",
  "valence",
  "acousticness",
  "instrumentalness",
  "liveness",
  "speechiness",
  "loudness",
  "genres",
  "popularity",
  "decade",
  "artist",
];

export const DEFAULT_WEIGHTS: Weights = Object.fromEntries(
  ALL_ATTRIBUTES.map((attr) => [attr, 1])
);

function numericSimilarity(a: number, b: number): number {
  return 1 - Math.abs(a - b);
}

function attributeSimilarity(
  attr: AttributeKey,
  trackA: EnrichedTrack,
  trackB: EnrichedTrack
): number {
  const fa = trackA.audioFeatures;
  const fb = trackB.audioFeatures;

  switch (attr) {
    case "tempo":
      if (!fa || !fb) return 0;
      return numericSimilarity(normalizeTempo(fa.tempo), normalizeTempo(fb.tempo));

    case "key":
      if (!fa || !fb) return 0;
      return 1 - keyDistance(fa.key, fb.key);

    case "mode":
      if (!fa || !fb) return 0;
      return fa.mode === fb.mode ? 1 : 0;

    case "energy":
    case "danceability":
    case "valence":
    case "acousticness":
    case "instrumentalness":
    case "liveness":
    case "speechiness":
      if (!fa || !fb) return 0;
      return numericSimilarity(fa[attr], fb[attr]);

    case "loudness":
      if (!fa || !fb) return 0;
      return numericSimilarity(
        normalizeLoudness(fa.loudness),
        normalizeLoudness(fb.loudness)
      );

    case "genres":
      return genreSimilarity(getAllGenres(trackA), getAllGenres(trackB));

    case "popularity":
      return numericSimilarity(
        normalizePopularity(trackA.track.popularity),
        normalizePopularity(trackB.track.popularity)
      );

    case "decade":
      return numericSimilarity(
        getDecadeNormalized(trackA.track.album.release_date),
        getDecadeNormalized(trackB.track.album.release_date)
      );

    case "artist":
      return artistSimilarity(trackA, trackB);

    default:
      return 0;
  }
}

export function computeSimilarity(
  trackA: EnrichedTrack,
  trackB: EnrichedTrack,
  weights: Weights
): { score: number; primaryAttribute: string } {
  let totalWeight = 0;
  let weightedSum = 0;
  let maxContribution = 0;
  let primaryAttribute = "general";

  for (const attr of ALL_ATTRIBUTES) {
    const w = weights[attr] ?? 0;
    if (w <= 0) continue;

    const sim = attributeSimilarity(attr as AttributeKey, trackA, trackB);
    const contribution = sim * w;
    weightedSum += contribution;
    totalWeight += w;

    if (contribution > maxContribution) {
      maxContribution = contribution;
      primaryAttribute = attr;
    }
  }

  const score = totalWeight > 0 ? weightedSum / totalWeight : 0;
  return { score, primaryAttribute };
}

export function findPrimarySharedAttribute(
  trackA: EnrichedTrack,
  trackB: EnrichedTrack
): string {
  let maxSim = 0;
  let primary = "general";

  for (const attr of ALL_ATTRIBUTES) {
    const sim = attributeSimilarity(attr as AttributeKey, trackA, trackB);
    if (sim > maxSim) {
      maxSim = sim;
      primary = attr;
    }
  }

  return primary;
}
