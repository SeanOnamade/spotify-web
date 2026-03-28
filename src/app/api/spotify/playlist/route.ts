import { NextRequest, NextResponse } from "next/server";
import {
  extractPlaylistId,
  fetchPlaylistTracks,
  fetchAudioFeatures,
  fetchArtists,
} from "@/lib/spotify";
import type { EnrichedTrack } from "@/lib/types";

export async function GET(request: NextRequest) {
  const url = request.nextUrl.searchParams.get("url");
  if (!url) {
    return NextResponse.json({ error: "Missing url parameter" }, { status: 400 });
  }

  const playlistId = extractPlaylistId(url);
  if (!playlistId) {
    return NextResponse.json(
      { error: "Invalid Spotify playlist URL" },
      { status: 400 }
    );
  }

  try {
    const tracks = await fetchPlaylistTracks(playlistId);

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

    const audioFeaturesAvailable =
      audioFeatures.filter((af) => af != null).length > 0;

    return NextResponse.json({ tracks: enriched, audioFeaturesAvailable });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
