import { NextRequest, NextResponse } from "next/server";
import { searchTracks, fetchAudioFeatures, fetchArtists } from "@/lib/spotify";
import type { EnrichedTrack } from "@/lib/types";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q");
  if (!query) {
    return NextResponse.json({ error: "Missing q parameter" }, { status: 400 });
  }

  try {
    const tracks = await searchTracks(query, 10);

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
    }));

    return NextResponse.json({ tracks: enriched });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
