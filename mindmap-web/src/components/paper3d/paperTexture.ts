import type { PaperGraph } from "./graphAdapter";

/**
 * Renders the top 3D archival cotton paper sheet onto a persistent 1536x1200 canvas.
 * Crisp 2-column editorial print (#2E2B27 on #FFFFFF) with generous margins,
 * ONE warm-coral highlight bar on the cited line + the tether touchdown dot.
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

  // Clean bright white sheet with a hairline edge (no gradient wash)
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#E4DED3";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, W - 2, H - 2);

  const isRtl = graph.dir === "rtl";
  ctx.direction = isRtl ? "rtl" : "ltr";

  // Generous editorial margins + 2-column measure
  const marginX = 128;
  const marginTop = 138;
  const gutter = 76;
  const colW = (W - marginX * 2 - gutter) / 2;
  const leftColX = marginX;
  const rightColX = marginX + colW + gutter;

  const activeNode =
    graph.nodes.find((n) => n.id === activeNodeId) ?? graph.nodes[0] ?? null;
  const activeSentenceIdx = activeNode?.citation.sentenceIndex ?? -1;

  // Running head rule (quiet editorial detail)
  ctx.fillStyle = "#2E2B27";
  ctx.globalAlpha = 0.5;
  ctx.fillRect(marginX, marginTop - 52, W - marginX * 2, 2);
  ctx.globalAlpha = 1;

  const linesPerCol = 18;
  const lineStep = 49;
  const startY = marginTop + 20;

  const sourceLines = graph.pageLines;
  const totalSlots = linesPerCol * 2;
  const filledLines: { text: string; sentenceIndex: number }[] = [];
  if (sourceLines.length > 0) {
    for (let i = 0; i < totalSlots; i++) {
      const src = sourceLines[i % sourceLines.length];
      filledLines.push({ text: src.text, sentenceIndex: src.sentenceIndex });
    }
  }

  // ONE highlight band anchored to the vertical tether touchdown row
  let highlightColIdx = 1;
  let highlightRowStart = 6;
  if (verticalTetherLocalXZ) {
    const u = (verticalTetherLocalXZ[0] + 1.9) / 3.8;
    const v = (verticalTetherLocalXZ[1] + 1.5) / 3.0;
    const px = Math.min(W - marginX, Math.max(marginX, u * W));
    const py = Math.min(H - 110, Math.max(startY, v * H));
    const isRightVisual = px >= W * 0.5;
    highlightColIdx = isRtl ? (isRightVisual ? 0 : 1) : isRightVisual ? 1 : 0;
    highlightRowStart = Math.max(
      0,
      Math.min(linesPerCol - 1, Math.round((py - startY + 8) / (lineStep + 16 / 5)))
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
    const paraGap = Math.floor(rowIdx / 5) * 16;
    const y = startY + rowIdx * lineStep + paraGap;
    if (y > H - 110) continue;

    const visualColX = isRtl
      ? colIdx === 0
        ? rightColX
        : leftColX
      : colIdx === 0
        ? leftColX
        : rightColX;

    const isHighlighted = colIdx === highlightColIdx && rowIdx === highlightRowStart;

    if (isHighlighted) {
      ctx.fillStyle = "rgba(217, 67, 43, 0.2)";
      ctx.beginPath();
      ctx.roundRect(visualColX - 8, y - 31, colW + 16, 41, 4);
      ctx.fill();
    }

    ctx.textAlign = isRtl ? "right" : "left";
    const textX = isRtl ? visualColX + colW : visualColX;
    ctx.font = isRtl
      ? `700 31px "Noto Naskh Arabic", system-ui, serif`
      : `700 30px Georgia, "Times New Roman", serif`;
    ctx.fillStyle = "#2E2B27";
    ctx.fillText(filledLines[i].text, textX, y, colW);
  }

  // Single vermilion touchdown dot where the citation tether lands
  if (verticalTetherLocalXZ) {
    const u = (verticalTetherLocalXZ[0] + 1.9) / 3.8;
    const v = (verticalTetherLocalXZ[1] + 1.5) / 3.0;
    const px = Math.min(W - marginX, Math.max(marginX, u * W));
    const py = Math.min(H - 110, Math.max(startY, v * H));
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fillStyle = "#D9432B";
    ctx.fill();
  }
}
