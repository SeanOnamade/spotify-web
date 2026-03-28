"use client";

import { useRef, useCallback, useEffect, useState, useMemo } from "react";
import dynamic from "next/dynamic";
import { useStore } from "@/stores/useStore";
import { getNodeGlowColor, getAttributeColor, detectClusters } from "@/lib/graph-data";
import type { GraphNode, GraphEdge } from "@/lib/types";

const ForceGraph2D = dynamic(() => import("react-force-graph-2d"), {
  ssr: false,
});

const NODE_RADIUS = 20;
const imageCache = new Map<string, HTMLImageElement>();

function loadImage(url: string): HTMLImageElement | null {
  if (imageCache.has(url)) {
    const img = imageCache.get(url)!;
    return img.complete ? img : null;
  }

  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = url;
  imageCache.set(url, img);
  img.onload = () => {};
  return null;
}

export default function GraphCanvas() {
  const graphRef = useRef<ReturnType<typeof import("react-force-graph-2d").default> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const graphData = useStore((s) => s.graphData);
  const setSelectedNode = useStore((s) => s.setSelectedNode);
  const selectedNode = useStore((s) => s.selectedNode);
  const repulsion = useStore((s) => s.repulsion);
  const spacing = useStore((s) => s.spacing);
  const highlightMode = useStore((s) => s.highlightMode);
  const weights = useStore((s) => s.weights);
  const tracks = useStore((s) => s.tracks);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });

  const edgeCounts = useMemo(() => {
    const counts = new Map<string, number>();
    if (!graphData) return counts;
    for (const link of graphData.links) {
      const sId = typeof link.source === "string" ? link.source : (link.source as unknown as GraphNode).id;
      const tId = typeof link.target === "string" ? link.target : (link.target as unknown as GraphNode).id;
      counts.set(sId, (counts.get(sId) ?? 0) + 1);
      counts.set(tId, (counts.get(tId) ?? 0) + 1);
    }
    return counts;
  }, [graphData]);

  const medianEdgeCount = useMemo(() => {
    const values = [...edgeCounts.values()].sort((a, b) => a - b);
    if (values.length === 0) return 0;
    return values[Math.floor(values.length / 2)];
  }, [edgeCounts]);

  const clusters = useMemo(() => {
    if (!graphData || graphData.links.length === 0) return [];
    return detectClusters(graphData, weights, tracks);
  }, [graphData, weights, tracks]);

  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight,
        });
      }
    };

    updateDimensions();
    window.addEventListener("resize", updateDimensions);
    return () => window.removeEventListener("resize", updateDimensions);
  }, []);

  // Apply forces on initial graph load
  useEffect(() => {
    if (!graphRef.current || !graphData) return;
    const fg = graphRef.current as unknown as {
      d3Force: (name: string, ...args: unknown[]) => unknown;
      d3ReheatSimulation?: () => void;
    };
    if (!fg.d3Force) return;

    const charge = fg.d3Force("charge") as { strength?: (s: number) => void } | undefined;
    if (charge?.strength) charge.strength(-repulsion);

    const link = fg.d3Force("link") as { distance?: (d: number) => void } | undefined;
    if (link?.distance) link.distance(spacing);

    if (fg.d3ReheatSimulation) fg.d3ReheatSimulation();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graphData]);

  // Update forces on slider change with debounced reheat
  const reheatTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!graphRef.current || !graphData) return;
    const fg = graphRef.current as unknown as {
      d3Force: (name: string, ...args: unknown[]) => unknown;
      d3ReheatSimulation?: () => void;
    };
    if (!fg.d3Force) return;

    const charge = fg.d3Force("charge") as { strength?: (s: number) => void } | undefined;
    if (charge?.strength) charge.strength(-repulsion);

    const link = fg.d3Force("link") as { distance?: (d: number) => void } | undefined;
    if (link?.distance) link.distance(spacing);

    if (reheatTimer.current) clearTimeout(reheatTimer.current);
    reheatTimer.current = setTimeout(() => {
      if (fg.d3ReheatSimulation) fg.d3ReheatSimulation();
    }, 300);

    return () => {
      if (reheatTimer.current) clearTimeout(reheatTimer.current);
    };
  }, [repulsion, spacing, graphData]);

  // Keyboard panning with arrow keys and WASD
  useEffect(() => {
    const PAN_STEP = 50;
    const keyMap: Record<string, [number, number]> = {
      ArrowUp: [0, PAN_STEP],
      ArrowDown: [0, -PAN_STEP],
      ArrowLeft: [PAN_STEP, 0],
      ArrowRight: [-PAN_STEP, 0],
      w: [0, PAN_STEP],
      s: [0, -PAN_STEP],
      a: [PAN_STEP, 0],
      d: [-PAN_STEP, 0],
      W: [0, PAN_STEP],
      S: [0, -PAN_STEP],
      A: [PAN_STEP, 0],
      D: [-PAN_STEP, 0],
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      const delta = keyMap[e.key];
      if (!delta) return;

      e.preventDefault();
      const fg = graphRef.current as unknown as {
        centerAt?: (x: number, y: number, ms?: number) => void;
        screen2GraphCoords?: (x: number, y: number) => { x: number; y: number };
      } | null;
      if (!fg?.centerAt || !fg?.screen2GraphCoords) return;

      const center = fg.screen2GraphCoords(
        dimensions.width / 2,
        dimensions.height / 2
      );
      const edge = fg.screen2GraphCoords(
        dimensions.width / 2 + delta[0],
        dimensions.height / 2 + delta[1]
      );
      const dx = edge.x - center.x;
      const dy = edge.y - center.y;
      fg.centerAt(center.x - dx, center.y - dy, 150);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [dimensions]);

  const paintNode = useCallback(
    (node: GraphNode, ctx: CanvasRenderingContext2D, globalScale: number) => {
      const x = node.x ?? 0;
      const y = node.y ?? 0;
      const r = NODE_RADIUS;
      const glowColor = getNodeGlowColor(node);
      const isSelected = selectedNode?.id === node.id;
      const isHovered = hoveredNode === node.id;
      const isDimmedByHover = hoveredNode !== null && hoveredNode !== node.id;

      const count = edgeCounts.get(node.id) ?? 0;
      const isHub = count > medianEdgeCount && medianEdgeCount > 0;
      const isOutlier = count <= 1;

      const isDimmedByHighlight =
        (highlightMode === "hubs" && !isHub) ||
        (highlightMode === "outliers" && !isOutlier);

      ctx.save();

      if (isDimmedByHover) {
        ctx.globalAlpha = 0.15;
      } else if (isDimmedByHighlight) {
        ctx.globalAlpha = 0.2;
      }

      // Outer glow
      const glowBoost =
        (highlightMode === "hubs" && isHub) ||
        (highlightMode === "outliers" && isOutlier);
      const glowRadius = r * (isHovered || isSelected ? 2.5 : glowBoost ? 2.2 : 1.8);
      const gradient = ctx.createRadialGradient(x, y, r * 0.5, x, y, glowRadius);
      gradient.addColorStop(0, glowColor.replace("rgb", "rgba").replace(")", ", 0.35)"));
      gradient.addColorStop(0.5, glowColor.replace("rgb", "rgba").replace(")", ", 0.1)"));
      gradient.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, glowRadius, 0, 2 * Math.PI);
      ctx.fill();

      // Album art circle
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.closePath();
      ctx.save();
      ctx.clip();

      const img = node.albumArt ? loadImage(node.albumArt) : null;
      if (img) {
        ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
      } else {
        ctx.fillStyle = "#1a1a2e";
        ctx.fill();
      }

      ctx.restore();

      // Border ring
      let borderColor: string;
      let borderWidth: number;
      if (isSelected || isHovered) {
        borderColor = "#1DB954";
        borderWidth = 2;
      } else if (highlightMode === "hubs" && isHub) {
        borderColor = "#1DB954";
        borderWidth = 2.5;
      } else if (highlightMode === "outliers" && isOutlier) {
        borderColor = "#f59e0b";
        borderWidth = 2;
      } else if (node.isRecommendation) {
        borderColor = "rgba(168, 85, 247, 0.6)";
        borderWidth = 1;
      } else {
        borderColor = "rgba(255,255,255,0.15)";
        borderWidth = 1;
      }

      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = borderWidth;
      if (node.isRecommendation) {
        ctx.setLineDash([4, 3]);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Label below node
      if (globalScale > 0.6) {
        const fontSize = Math.max(10 / globalScale, 3);
        ctx.font = `${fontSize}px Inter, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillStyle = isHovered || isSelected ? "#ffffff" : "rgba(255,255,255,0.6)";
        const label =
          node.name.length > 18 ? node.name.slice(0, 17) + "…" : node.name;
        ctx.fillText(label, x, y + r + 4);

        ctx.font = `${fontSize * 0.8}px Inter, sans-serif`;
        ctx.fillStyle = "rgba(255,255,255,0.3)";
        const artistLabel =
          node.artist.length > 22
            ? node.artist.slice(0, 21) + "…"
            : node.artist;
        ctx.fillText(artistLabel, x, y + r + 4 + fontSize + 2);
      }

      ctx.restore();
    },
    [selectedNode, hoveredNode, highlightMode, edgeCounts, medianEdgeCount]
  );

  const paintLink = useCallback(
    (link: GraphEdge, ctx: CanvasRenderingContext2D) => {
      const source = link.source as unknown as GraphNode;
      const target = link.target as unknown as GraphNode;
      if (!source.x || !source.y || !target.x || !target.y) return;

      const isDimmed =
        hoveredNode !== null &&
        hoveredNode !== source.id &&
        hoveredNode !== target.id;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);

      const alpha = isDimmed
        ? 0.03
        : Math.max(0.12, (link.similarity - 0.3) * 0.7);
      const color = getAttributeColor(link.primaryAttribute);
      ctx.strokeStyle = color
        .replace("#", "")
        .match(/.{2}/g)!
        .reduce(
          (acc, hex) => acc + parseInt(hex, 16) + ",",
          "rgba("
        ) + `${alpha})`;
      ctx.lineWidth = Math.max(0.5, link.similarity * 3);
      ctx.stroke();
      ctx.restore();
    },
    [hoveredNode]
  );

  const handleNodeClick = useCallback(
    (node: GraphNode) => {
      setSelectedNode(
        selectedNode?.id === node.id ? null : node
      );
    },
    [selectedNode, setSelectedNode]
  );

  const handleNodeHover = useCallback((node: GraphNode | null) => {
    setHoveredNode(node?.id ?? null);
    if (containerRef.current) {
      containerRef.current.style.cursor = node ? "pointer" : "default";
    }
  }, []);

  const paintClusterLabels = useCallback(
    (ctx: CanvasRenderingContext2D, globalScale: number) => {
      if (clusters.length === 0 || !graphData) return;

      const nodeMap = new Map<string, GraphNode>();
      for (const node of graphData.nodes) {
        nodeMap.set(node.id, node);
      }

      for (const cluster of clusters) {
        let cx = 0, cy = 0, count = 0;
        for (const id of cluster.nodeIds) {
          const node = nodeMap.get(id);
          if (node?.x != null && node?.y != null) {
            cx += node.x;
            cy += node.y;
            count++;
          }
        }
        if (count === 0) continue;
        cx /= count;
        cy /= count;

        const fontSize = Math.max(18 / globalScale, 5);
        const hex = cluster.color;
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);

        ctx.save();
        ctx.font = `700 ${fontSize}px Inter, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        ctx.shadowColor = "rgba(0, 0, 0, 0.8)";
        ctx.shadowBlur = 6 / globalScale;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;

        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.7)`;
        ctx.fillText(cluster.label, cx, cy);
        ctx.restore();
      }
    },
    [clusters, graphData]
  );

  if (!graphData || graphData.nodes.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-white/30 text-sm">
        No graph data available
      </div>
    );
  }

  return (
    <div ref={containerRef} className="flex-1 w-full h-full" id="graph-canvas">
      <ForceGraph2D
        ref={graphRef as React.RefObject<never>}
        graphData={graphData}
        width={dimensions.width}
        height={dimensions.height}
        backgroundColor="rgba(0,0,0,0)"
        nodeCanvasObject={paintNode as never}
        nodePointerAreaPaint={((node: GraphNode, color: string, ctx: CanvasRenderingContext2D) => {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(node.x ?? 0, node.y ?? 0, NODE_RADIUS, 0, 2 * Math.PI);
          ctx.fill();
        }) as never}
        linkCanvasObject={paintLink as never}
        onNodeClick={handleNodeClick as never}
        onNodeHover={handleNodeHover as never}
        onBackgroundClick={() => setSelectedNode(null)}
        onRenderFramePost={((ctx: CanvasRenderingContext2D, globalScale: number) => {
          paintClusterLabels(ctx, globalScale);
        }) as never}
        cooldownTicks={100}
        warmupTicks={50}
        enableNodeDrag={true}
        enableZoomInteraction={true}
        enablePanInteraction={true}
        d3AlphaDecay={0.02}
        d3VelocityDecay={0.3}
      />
    </div>
  );
}
