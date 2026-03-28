export interface SpotifyImage {
  url: string;
  height: number | null;
  width: number | null;
}

export interface SpotifyArtistRef {
  id: string;
  name: string;
}

export interface SpotifyTrack {
  id: string;
  name: string;
  artists: SpotifyArtistRef[];
  album: {
    id: string;
    name: string;
    images: SpotifyImage[];
    release_date: string;
  };
  duration_ms: number;
  popularity: number;
  preview_url: string | null;
  external_urls: { spotify: string };
}

export interface AudioFeatures {
  id: string;
  tempo: number;
  key: number;
  mode: number;
  time_signature: number;
  energy: number;
  danceability: number;
  valence: number;
  acousticness: number;
  instrumentalness: number;
  liveness: number;
  speechiness: number;
  loudness: number;
}

export interface ArtistDetails {
  id: string;
  name: string;
  genres: string[];
  popularity: number;
}

export interface EnrichedTrack {
  track: SpotifyTrack;
  audioFeatures: AudioFeatures | null;
  artistDetails: ArtistDetails[];
  isRecommendation?: boolean;
}

export type AttributeKey =
  | "tempo"
  | "key"
  | "mode"
  | "energy"
  | "danceability"
  | "valence"
  | "acousticness"
  | "instrumentalness"
  | "liveness"
  | "speechiness"
  | "loudness"
  | "genres"
  | "popularity"
  | "decade"
  | "artist";

export interface Weights {
  [key: string]: number;
}

export interface GraphNode {
  id: string;
  name: string;
  artist: string;
  albumArt: string;
  energy: number;
  valence: number;
  danceability: number;
  popularity: number;
  tempo: number;
  isRecommendation: boolean;
  track: EnrichedTrack;
  x?: number;
  y?: number;
  fx?: number;
  fy?: number;
  [key: string]: unknown;
}

export interface GraphEdge {
  source: string;
  target: string;
  similarity: number;
  primaryAttribute: string;
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphEdge[];
}

export interface Preset {
  name: string;
  icon: string;
  weights: Partial<Record<AttributeKey, number>>;
}
