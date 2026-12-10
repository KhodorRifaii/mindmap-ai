import type { PaperGraph } from "./graphAdapter";

/**
 * Renders the top 3D archival cotton paper sheet onto a persistent 1536x1200 canvas.
 * Dense, dark, razor-sharp 2-column editorial typography matching preview-1-paper-thought.jpg,
 * with ONE single coral-vermilion highlight bar on the active cited passage + pinpoint touchdown dot.
 */
export function renderPaperSheetCanvas(
  canvas: HTMLCanvasElement,
  graph: PaperGraph,
  activeNodeId: number | null,
  verticalTetherLocalXZ?: [number, number] | null
): void {
  const W = 1536;
  const H = 1200;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Bright, luminous warm archival cotton white
  ctx.fillStyle = "#FFFEFB";
  ctx.fillRect(0, 0, W, H);

  // Delicate warm light-to-cream sheet gradient for tangible cotton texture
  const shade = ctx.createLinearGradient(0, 0, W, H);
  shade.addColorStop(0, "rgba(255, 255, 255, 0.14)");
  shade.addColorStop(0.68, "rgba(246, 242, 234, 0.1)");
  shade.addColorStop(1, "rgba(226, 219, 206, 0.22)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);

  // Subtle archival sheet border
  ctx.strokeStyle = "#DAD3C6";
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, W - 3, H - 3);

  const isRtl = graph.dir === "rtl";
  ctx.direction = isRtl ? "rtl" : "ltr";

  const marginX = 112;
  const marginTop = 94;
  const gutter = 68;
  const colW = (W - marginX * 2 - gutter) / 2;
  const leftColX = marginX;
  const rightColX = marginX + colW + gutter;

  const activeNode =
    graph.nodes.find((n) => n.id === activeNodeId) ?? graph.nodes[0] ?? null;
  const activeSentenceIdx = activeNode?.citation.sentenceIndex ?? -1;

  // Dense 2-column academic print (22 lines per column = 44 printed lines)
  const linesPerCol = 22;
  const lineStep = 45;
  const startY = marginTop + 34;

  const sourceLines = graph.pageLines;
  const totalSlots = linesPerCol * 2;
  const filledLines: { text: string; sentenceIndex: number; repeated: boolean }[] = [];
  if (sourceLines.length > 0) {
    for (let i = 0; i < totalSlots; i++) {
      const src = sourceLines[i % sourceLines.length];
      filledLines.push({
        text: src.text,
        sentenceIndex: src.sentenceIndex,
        repeated: i >= sourceLines.length,
      });
    }
  }

  // Compute the SINGLE clean highlight band anchored to the vertical tether touchdown row
  // (or matching sentence row if no tether coords provided) — zero duplicate coral bars!
  let highlightColIdx = 1;
  let highlightRowStart = 6;
  if (verticalTetherLocalXZ) {
    const u = (verticalTetherLocalXZ[0] + 1.9) / 3.8;
    const v = (verticalTetherLocalXZ[1] + 1.5) / 3.0;
    const px = Math.min(W - marginX, Math.max(marginX, u * W));
    const py = Math.min(H - 90, Math.max(startY, v * H));
    const isRightVisual = px >= W * 0.5;
    highlightColIdx = isRtl ? (isRightVisual ? 0 : 1) : isRightVisual ? 1 : 0;
    highlightRowStart = Math.max(
      1,
      Math.min(linesPerCol - 3, Math.round((py - startY) / lineStep))
    );
  } else if (activeSentenceIdx >= 0) {
    const found = filledLines.findIndex((l) => l.sentenceIndex === activeSentenceIdx);
    if (found >= 0) {
      highlightColIdx = found < linesPerCol ? 0 : 1;
      highlightRowStart = found % linesPerCol;
    }
  }

  for (let i = 0; i < filledLines.length; i++) {
    const colIdx = i < linesPerCol ? 0 : 1;
    const rowIdx = i % linesPerCol;

    // Leave realistic academic paragraph breathing rhythm
    const paraGap = Math.floor(rowIdx / 6) * 14;
    const y = startY + rowIdx * lineStep + paraGap;
    if (y > H - 64) continue;

    const visualColX = isRtl
      ? colIdx === 0
        ? rightColX
        : leftColX
      : colIdx === 0
        ? leftColX
        : rightColX;

    const item = filledLines[i];
    const isHighlighted =
      colIdx === highlightColIdx &&
      rowIdx >= highlightRowStart &&
      rowIdx <= highlightRowStart + 1;

    if (isHighlighted) {
      // ONE single unmistakable soft coral-vermilion highlight bar matching reference
      ctx.fillStyle = "rgba(217, 67, 43, 0.28)";
      ctx.beginPath();
      ctx.roundRect(visualColX - 10, y - 27, colW + 20, 36, 5);
      ctx.fill();
    }

    ctx.textAlign = isRtl ? "right" : "left";
    const textX = isRtl ? visualColX + colW : visualColX;
    ctx.font = isRtl
      ? `${isHighlighted ? "700" : "600"} 26px "Noto Naskh Arabic", system-ui, serif`
      : `${isHighlighted ? "700" : "600"} 24px Georgia, "Times New Roman", serif`;
    // Rich dark graphite editorial book ink so print reads crisp & dense at 3/4 grazing angles
    ctx.fillStyle = isHighlighted
      ? "#0B0B0A"
      : item.repeated
        ? "#2D2A26"
        : "#171513";
    ctx.fillText(item.text, textX, y, colW);
  }

  // Subtle anchor dots where delicate S-curve ink threads peel tangentially off left/center lines
  graph.nodes.forEach((node) => {
    const u = (node.pageAnchorXZ[0] + 1.9) / 3.8;
    const v = (node.pageAnchorXZ[1] + 1.5) / 3.0;
    const px = Math.min(W - marginX, Math.max(marginX, u * W));
    const py = Math.min(H - 80, Math.max(startY, v * H));
    const selected = activeNode?.id === node.id;
    if (selected) return;

    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = node.isPrimary
      ? "rgba(217, 67, 43, 0.85)"
      : "rgba(62, 58, 52, 0.62)";
    ctx.fill();
  });

  // Crisp vermilion touchdown dot + subtle halo ring (NO duplicate coral highlight rect!)
  if (verticalTetherLocalXZ) {
    const u = (verticalTetherLocalXZ[0] + 1.9) / 3.8;
    const v = (verticalTetherLocalXZ[1] + 1.5) / 3.0;
    const px = Math.min(W - marginX, Math.max(marginX, u * W));
    const py = Math.min(H - 80, Math.max(startY, v * H));

    ctx.beginPath();
    ctx.arc(px, py, 8, 0, Math.PI * 2);
    ctx.fillStyle = "#D9432B";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(px, py, 16, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(217, 67, 43, 0.42)";
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}
