import type { EnrichedTrack } from "./types";

export function normalizeTempo(tempo: number): number {
  return Math.min(Math.max(tempo / 220, 0), 1);
}

export function normalizeKey(key: number): number {
  return key / 11;
}

export function normalizeLoudness(loudness: number): number {
  return Math.min(Math.max((loudness + 60) / 60, 0), 1);
}

export function normalizePopularity(popularity: number): number {
  return popularity / 100;
}

export function getDecade(releaseDate: string): number {
  const year = parseInt(releaseDate.substring(0, 4), 10);
  return Math.floor(year / 10) * 10;
}

export function getDecadeNormalized(releaseDate: string): number {
  const decade = getDecade(releaseDate);
  return Math.min(Math.max((decade - 1950) / 80, 0), 1);
}

const CIRCLE_OF_FIFTHS = [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5];

export function keyDistance(keyA: number, keyB: number): number {
  const posA = CIRCLE_OF_FIFTHS.indexOf(keyA);
  const posB = CIRCLE_OF_FIFTHS.indexOf(keyB);
  if (posA === -1 || posB === -1) return 1;
  const dist = Math.abs(posA - posB);
  const circularDist = Math.min(dist, 12 - dist);
  return circularDist / 6;
}

export function genreSimilarity(genresA: string[], genresB: string[]): number {
  if (genresA.length === 0 && genresB.length === 0) return 1;
  if (genresA.length === 0 || genresB.length === 0) return 0;

  const setA = new Set(genresA.map((g) => g.toLowerCase()));
  const setB = new Set(genresB.map((g) => g.toLowerCase()));

  let intersection = 0;
  for (const genre of setA) {
    if (setB.has(genre)) intersection++;
  }

  const union = new Set([...setA, ...setB]).size;
  return union > 0 ? intersection / union : 0;
}

export function getAllGenres(track: EnrichedTrack): string[] {
  return track.artistDetails.flatMap((a) => a.genres);
}

export function artistSimilarity(
  trackA: EnrichedTrack,
  trackB: EnrichedTrack
): number {
  const idsA = new Set(trackA.track.artists.map((a) => a.id));
  for (const artist of trackB.track.artists) {
    if (idsA.has(artist.id)) return 1.0;
  }
  return genreSimilarity(getAllGenres(trackA), getAllGenres(trackB)) * 0.5;
}
