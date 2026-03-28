import type {
  SpotifyTrack,
  AudioFeatures,
  ArtistDetails,
} from "./types";

let cachedToken: { token: string; expiresAt: number } | null = null;

export async function getAccessToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.token;
  }

  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("Missing Spotify credentials in environment variables");
  }

  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
    },
    body: "grant_type=client_credentials",
  });

  if (!res.ok) {
    throw new Error(`Spotify auth failed: ${res.status}`);
  }

  const data = await res.json();
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in - 60) * 1000,
  };

  return cachedToken.token;
}

async function spotifyFetch<T>(endpoint: string): Promise<T> {
  const token = await getAccessToken();
  const res = await fetch(`https://api.spotify.com/v1${endpoint}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Spotify API error ${res.status}: ${body}`);
  }

  return res.json();
}

export function extractPlaylistId(urlOrId: string): string | null {
  const patterns = [
    /spotify\.com\/playlist\/([a-zA-Z0-9]+)/,
    /spotify:playlist:([a-zA-Z0-9]+)/,
    /^([a-zA-Z0-9]{22})$/,
  ];

  for (const pattern of patterns) {
    const match = urlOrId.match(pattern);
    if (match) return match[1];
  }
  return null;
}

export async function fetchPlaylistTracks(
  playlistId: string
): Promise<SpotifyTrack[]> {
  const tracks: SpotifyTrack[] = [];
  let offset = 0;
  const limit = 100;

  while (true) {
    const data = await spotifyFetch<{
      items: Array<{ track: SpotifyTrack | null }>;
      next: string | null;
    }>(`/playlists/${playlistId}/tracks?offset=${offset}&limit=${limit}&fields=items(track(id,name,artists(id,name),album(id,name,images,release_date),duration_ms,popularity,preview_url,external_urls)),next`);

    for (const item of data.items) {
      if (item.track && item.track.id) {
        tracks.push(item.track);
      }
    }

    if (!data.next) break;
    offset += limit;
  }

  return tracks;
}

export async function fetchAudioFeatures(
  trackIds: string[]
): Promise<(AudioFeatures | null)[]> {
  const results: (AudioFeatures | null)[] = [];

  for (let i = 0; i < trackIds.length; i += 100) {
    const batch = trackIds.slice(i, i + 100);
    try {
      const data = await spotifyFetch<{
        audio_features: (AudioFeatures | null)[];
      }>(`/audio-features?ids=${batch.join(",")}`);
      results.push(...data.audio_features);
    } catch (err) {
      console.error(
        "[SoundWeb] Audio features fetch failed:",
        err instanceof Error ? err.message : err
      );
      console.error(
        "[SoundWeb] Your Spotify app may need Extended Quota Mode for audio features."
      );
      results.push(...batch.map(() => null));
    }
  }

  return results;
}

export async function fetchArtists(
  artistIds: string[]
): Promise<ArtistDetails[]> {
  const results: ArtistDetails[] = [];
  const uniqueIds = [...new Set(artistIds)];

  for (let i = 0; i < uniqueIds.length; i += 50) {
    const batch = uniqueIds.slice(i, i + 50);
    const data = await spotifyFetch<{
      artists: Array<{
        id: string;
        name: string;
        genres: string[];
        popularity: number;
      }>;
    }>(`/artists?ids=${batch.join(",")}`);

    results.push(
      ...data.artists.map((a) => ({
        id: a.id,
        name: a.name,
        genres: a.genres,
        popularity: a.popularity,
      }))
    );
  }

  return results;
}

export async function searchTracks(
  query: string,
  limit = 10
): Promise<SpotifyTrack[]> {
  const data = await spotifyFetch<{
    tracks: { items: SpotifyTrack[] };
  }>(`/search?q=${encodeURIComponent(query)}&type=track&limit=${limit}`);

  return data.tracks.items;
}

export async function fetchRecommendations(params: {
  seedTrackIds: string[];
  limit: number;
  targetTempo?: number;
  targetEnergy?: number;
  targetDanceability?: number;
  targetValence?: number;
  targetAcousticness?: number;
  targetKey?: number;
  targetMode?: number;
}): Promise<SpotifyTrack[]> {
  const searchParams = new URLSearchParams();
  searchParams.set("seed_tracks", params.seedTrackIds.slice(0, 5).join(","));
  searchParams.set("limit", String(params.limit));

  if (params.targetTempo !== undefined)
    searchParams.set("target_tempo", String(params.targetTempo));
  if (params.targetEnergy !== undefined)
    searchParams.set("target_energy", String(params.targetEnergy));
  if (params.targetDanceability !== undefined)
    searchParams.set("target_danceability", String(params.targetDanceability));
  if (params.targetValence !== undefined)
    searchParams.set("target_valence", String(params.targetValence));
  if (params.targetAcousticness !== undefined)
    searchParams.set("target_acousticness", String(params.targetAcousticness));
  if (params.targetKey !== undefined)
    searchParams.set("target_key", String(params.targetKey));
  if (params.targetMode !== undefined)
    searchParams.set("target_mode", String(params.targetMode));

  const data = await spotifyFetch<{ tracks: SpotifyTrack[] }>(
    `/recommendations?${searchParams.toString()}`
  );

  return data.tracks;
}
