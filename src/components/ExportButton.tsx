"use client";

import { useState } from "react";

const BG_COLOR = "#0a0a0f";

export default function ExportButton() {
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    const container = document.getElementById("graph-canvas");
    if (!container) return;

    setExporting(true);
    try {
      const sourceCanvas = container.querySelector("canvas");
      if (sourceCanvas) {
        const exportCanvas = document.createElement("canvas");
        exportCanvas.width = sourceCanvas.width;
        exportCanvas.height = sourceCanvas.height;
        const ctx = exportCanvas.getContext("2d")!;

        ctx.fillStyle = BG_COLOR;
        ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
        ctx.drawImage(sourceCanvas, 0, 0);

        const link = document.createElement("a");
        link.download = `soundweb-${Date.now()}.png`;
        link.href = exportCanvas.toDataURL("image/png");
        link.click();
      }
    } catch (err) {
      console.error("Export failed:", err);
    } finally {
      setExporting(false);
    }
  };

  return (
    <button
      onClick={handleExport}
      disabled={exporting}
      className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-white/60 hover:text-white text-xs transition-all disabled:opacity-40"
      title="Export as PNG"
    >
      <svg
        className="w-3.5 h-3.5"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
        />
      </svg>
      {exporting ? "Exporting..." : "Export"}
    </button>
  );
}
