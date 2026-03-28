import { NextRequest, NextResponse } from "next/server";
import {
  fetchRecommendations,
  fetchAudioFeatures,
  fetchArtists,
} from "@/lib/spotify";
import type { EnrichedTrack } from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      seedTrackIds,
      limit = 10,
      targetTempo,
      targetEnergy,
      targetDanceability,
      targetValence,
      targetAcousticness,
      targetKey,
      targetMode,
    } = body;

    if (!seedTrackIds || !Array.isArray(seedTrackIds) || seedTrackIds.length === 0) {
      return NextResponse.json(
        { error: "seedTrackIds is required and must be a non-empty array" },
        { status: 400 }
      );
    }

    const tracks = await fetchRecommendations({
      seedTrackIds,
      limit,
      targetTempo,
      targetEnergy,
      targetDanceability,
      targetValence,
      targetAcousticness,
      targetKey,
      targetMode,
    });

    const trackIds = tracks.map((t) => t.id);
    const artistIds = tracks.flatMap((t) => t.artists.map((a) => a.id));

    const [audioFeatures, artists] = await Promise.all([
      fetchAudioFeatures(trackIds),
      fetchArtists(artistIds),
    ]);

    const artistMap = new Map(artists.map((a) => [a.id, a]));

    const enriched: EnrichedTrack[] = tracks.map((track, i) => ({
      track,
      audioFeatures: audioFeatures[i] ?? null,
      artistDetails: track.artists
        .map((a) => artistMap.get(a.id))
        .filter((a): a is NonNullable<typeof a> => a != null),
      isRecommendation: true,
    }));

    return NextResponse.json({ tracks: enriched });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
