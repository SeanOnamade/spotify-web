import type { EnrichedTrack, GraphNode, GraphEdge, GraphData, Weights } from "./types";
import { computeSimilarity, ALL_ATTRIBUTES } from "./similarity";
import { getDecade, getAllGenres } from "./normalizers";

export interface ClusterInfo {
  nodeIds: string[];
  label: string;
  color: string;
}

const MAX_EDGES = 3000;
const STRONG_MATCH_THRESHOLD = 0.85;

export function buildGraphData(
  tracks: EnrichedTrack[],
  weights: Weights,
  threshold: number = 0.6
): GraphData {
  const nodes: GraphNode[] = tracks.map((t) => ({
    id: t.track.id,
    name: t.track.name,
    artist: t.track.artists.map((a) => a.name).join(", "),
    albumArt:
      t.track.album.images[1]?.url ??
      t.track.album.images[0]?.url ??
      "",
    energy: t.audioFeatures?.energy ?? 0.5,
    valence: t.audioFeatures?.valence ?? 0.5,
    danceability: t.audioFeatures?.danceability ?? 0.5,
    popularity: t.track.popularity,
    tempo: t.audioFeatures?.tempo ?? 120,
    isRecommendation: t.isRecommendation ?? false,
    track: t,
  }));

  const activeCount = ALL_ATTRIBUTES.filter((a) => (weights[a] ?? 0) > 0).length;
  const topK = activeCount <= 2 ? 4 : activeCount <= 5 ? 6 : 8;

  // Pass 1: compute all pairwise similarities
  interface CandidateEdge {
    i: number;
    j: number;
    score: number;
    primaryAttribute: string;
  }
  const allEdges: CandidateEdge[] = [];

  for (let i = 0; i < tracks.length; i++) {
    for (let j = i + 1; j < tracks.length; j++) {
      const { score, primaryAttribute } = computeSimilarity(
        tracks[i],
        tracks[j],
        weights
      );
      if (score > 0) {
        allEdges.push({ i, j, score, primaryAttribute });
      }
    }
  }

  // Pass 2: select edges using top-K per node + strong matches
  const nodeEdges = new Map<number, CandidateEdge[]>();
  for (const edge of allEdges) {
    if (!nodeEdges.has(edge.i)) nodeEdges.set(edge.i, []);
    if (!nodeEdges.has(edge.j)) nodeEdges.set(edge.j, []);
    nodeEdges.get(edge.i)!.push(edge);
    nodeEdges.get(edge.j)!.push(edge);
  }

  const selectedKeys = new Set<string>();
  const edgeKey = (e: CandidateEdge) => `${Math.min(e.i, e.j)}-${Math.max(e.i, e.j)}`;

  // Always include strong matches above the high threshold
  for (const edge of allEdges) {
    if (edge.score >= STRONG_MATCH_THRESHOLD) {
      selectedKeys.add(edgeKey(edge));
    }
  }

  // For each node, include its top-K strongest connections
  for (const [, edges] of nodeEdges) {
    edges.sort((a, b) => b.score - a.score);
    const kept = edges.slice(0, topK);
    for (const edge of kept) {
      if (edge.score >= threshold * 0.5) {
        selectedKeys.add(edgeKey(edge));
      }
    }
  }

  // Build final edge list, sorted by score descending, capped
  const selectedEdges = allEdges
    .filter((e) => selectedKeys.has(edgeKey(e)))
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_EDGES);

  const links: GraphEdge[] = selectedEdges.map((e) => ({
    source: tracks[e.i].track.id,
    target: tracks[e.j].track.id,
    similarity: e.score,
    primaryAttribute: e.primaryAttribute,
  }));

  return { nodes, links };
}

export function getAttributeColor(attribute: string): string {
  const colors: Record<string, string> = {
    tempo: "#f97316",
    key: "#a855f7",
    mode: "#8b5cf6",
    energy: "#ef4444",
    danceability: "#f59e0b",
    valence: "#22c55e",
    acousticness: "#06b6d4",
    instrumentalness: "#3b82f6",
    liveness: "#ec4899",
    speechiness: "#14b8a6",
    loudness: "#f43f5e",
    genres: "#1DB954",
    popularity: "#eab308",
    decade: "#64748b",
    artist: "#e879f9",
    general: "#6b7280",
  };
  return colors[attribute] ?? colors.general;
}

export function detectClusters(
  graphData: GraphData,
  weights: Weights,
  tracks: EnrichedTrack[]
): ClusterInfo[] {
  const adj = new Map<string, Set<string>>();
  for (const node of graphData.nodes) {
    adj.set(node.id, new Set());
  }
  for (const link of graphData.links) {
    const sId = typeof link.source === "string" ? link.source : (link.source as unknown as GraphNode).id;
    const tId = typeof link.target === "string" ? link.target : (link.target as unknown as GraphNode).id;
    adj.get(sId)?.add(tId);
    adj.get(tId)?.add(sId);
  }

  const visited = new Set<string>();
  const components: string[][] = [];

  for (const nodeId of adj.keys()) {
    if (visited.has(nodeId)) continue;
    const component: string[] = [];
    const queue = [nodeId];
    visited.add(nodeId);
    while (queue.length > 0) {
      const current = queue.shift()!;
      component.push(current);
      for (const neighbor of adj.get(current) ?? []) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push(neighbor);
        }
      }
    }
    components.push(component);
  }

  const trackMap = new Map(tracks.map((t) => [t.track.id, t]));

  const labelableAttrs = ["genres", "artist", "decade", "popularity"] as const;
  const dominantAttr = (() => {
    let maxWeight = 0;
    let best: string = "genres";
    for (const attr of labelableAttrs) {
      if ((weights[attr] ?? 0) > maxWeight) {
        maxWeight = weights[attr] ?? 0;
        best = attr;
      }
    }
    if (maxWeight === 0) return "genres";
    return best;
  })();

  const results: ClusterInfo[] = [];

  for (const component of components) {
    if (component.length < 3) continue;

    const clusterTracks = component
      .map((id) => trackMap.get(id))
      .filter((t): t is EnrichedTrack => t != null);

    let label = "";

    if (dominantAttr === "decade") {
      const freq = new Map<number, number>();
      for (const t of clusterTracks) {
        const d = getDecade(t.track.album.release_date);
        freq.set(d, (freq.get(d) ?? 0) + 1);
      }
      const topDecade = [...freq.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
      label = topDecade ? `${topDecade}s` : "";
    } else if (dominantAttr === "popularity") {
      const avg = clusterTracks.reduce((s, t) => s + t.track.popularity, 0) / clusterTracks.length;
      label = avg > 70 ? "Popular" : avg > 40 ? "Mid-range" : "Underground";
    }

    // For genres, artist, or any case where label is still empty: try genre, then artist name
    if (!label) {
      const genreFreq = new Map<string, number>();
      for (const t of clusterTracks) {
        for (const g of getAllGenres(t)) {
          const key = g.toLowerCase();
          genreFreq.set(key, (genreFreq.get(key) ?? 0) + 1);
        }
      }
      const topGenre = [...genreFreq.entries()].sort((a, b) => b[1] - a[1])[0];
      if (topGenre) {
        label = topGenre[0];
      }
    }

    if (!label) {
      const artistFreq = new Map<string, number>();
      for (const t of clusterTracks) {
        for (const a of t.track.artists) {
          artistFreq.set(a.name, (artistFreq.get(a.name) ?? 0) + 1);
        }
      }
      const topArtist = [...artistFreq.entries()].sort((a, b) => b[1] - a[1])[0];
      if (topArtist) label = topArtist[0];
    }

    if (!label) continue;

    results.push({
      nodeIds: component,
      label,
      color: getAttributeColor(dominantAttr),
    });
  }

  return results;
}

export function getNodeGlowColor(node: GraphNode): string {
  const energy = node.energy;
  const valence = node.valence;

  const r = Math.round(180 + energy * 75);
  const g = Math.round(80 + valence * 120);
  const b = Math.round(200 - energy * 120);

  return `rgb(${r}, ${g}, ${b})`;
}
