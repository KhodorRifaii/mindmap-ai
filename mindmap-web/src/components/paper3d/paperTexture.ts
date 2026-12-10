import type { PaperGraph } from "./graphAdapter";

/**
 * Renders the top 3D archival cotton paper sheet onto a high-DPI 1536x1200 canvas.
 * Matches the crisp 2-column editorial academic print of preview-1-paper-thought.jpg,
 * highlighting the active node's cited sentence with a soft coral-vermilion bar.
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

  // Bright, crisp museum-grade warm white cotton paper
  ctx.fillStyle = "#FFFEFB";
  ctx.fillRect(0, 0, W, H);

  // Subtle paper light gradient (luminous top-left, gentle warm paper warmth bottom-right)
  const shade = ctx.createLinearGradient(0, 0, W, H);
  shade.addColorStop(0, "rgba(255, 255, 255, 0.2)");
  shade.addColorStop(0.65, "rgba(248, 245, 238, 0.08)");
  shade.addColorStop(1, "rgba(232, 226, 214, 0.22)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);

  // Crisp subtle paper border hairline
  ctx.strokeStyle = "#DED8CC";
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, W - 3, H - 3);

  const isRtl = graph.dir === "rtl";
  ctx.direction = isRtl ? "rtl" : "ltr";

  const marginX = 116;
  const marginTop = 108;
  const gutter = 72;
  const colW = (W - marginX * 2 - gutter) / 2;
  const leftColX = marginX;
  const rightColX = marginX + colW + gutter;

  const activeNode =
    graph.nodes.find((n) => n.id === activeNodeId) ?? graph.nodes[0] ?? null;
  const activeSentenceIdx = activeNode?.citation.sentenceIndex ?? -1;

  // Subtle academic running head
  ctx.fillStyle = "#8C867B";
  ctx.font = "500 17px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = isRtl ? "right" : "left";
  const runningTitle =
    graph.title.length > 36 ? `${graph.title.slice(0, 34)}…` : graph.title;
  ctx.fillText(
    runningTitle.toUpperCase(),
    isRtl ? W - marginX : marginX,
    72
  );

  ctx.textAlign = isRtl ? "left" : "right";
  const pageTag = activeNode
    ? `P. ${activeNode.citation.pageNumber} / ${graph.pageCount}`
    : `${graph.pageCount} PP.`;
  ctx.fillText(pageTag, isRtl ? marginX : W - marginX, 72);

  ctx.strokeStyle = "#E6E0D5";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(marginX, 88);
  ctx.lineTo(W - marginX, 88);
  ctx.stroke();

  // Fill 2 columns (15 lines per column = 30 lines total)
  const linesPerCol = 15;
  const lineStep = 62;
  const startY = marginTop + 44;

  // Ensure both columns look rich and full even on shorter uploaded notes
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

  // Pick one crisp highlighted sentence block (prefer right column for visual parity with reference)
  let highlightLineStart = -1;
  if (activeSentenceIdx >= 0) {
    // First look in right column (indices 15..29) if active node is primary or right-anchored
    const preferRight = !activeNode || activeNode.pageAnchorXZ[0] >= 0;
    if (preferRight) {
      highlightLineStart = filledLines.findIndex(
        (l, i) => i >= linesPerCol && l.sentenceIndex === activeSentenceIdx
      );
    }
    if (highlightLineStart < 0) {
      highlightLineStart = filledLines.findIndex(
        (l) => l.sentenceIndex === activeSentenceIdx
      );
    }
  }
  if (highlightLineStart < 0 && filledLines.length > linesPerCol + 4) {
    highlightLineStart = linesPerCol + 4;
  }

  for (let i = 0; i < filledLines.length; i++) {
    const colIdx = i < linesPerCol ? 0 : 1;
    const rowIdx = i % linesPerCol;

    // For RTL Arabic, first column is on the right, second column on the left
    const visualColX = isRtl
      ? colIdx === 0
        ? rightColX
        : leftColX
      : colIdx === 0
        ? leftColX
        : rightColX;

    const y = startY + rowIdx * lineStep;
    const item = filledLines[i];

    const isHighlighted =
      highlightLineStart >= 0 &&
      i >= highlightLineStart &&
      i <= highlightLineStart + 1 &&
      Math.floor(i / linesPerCol) === Math.floor(highlightLineStart / linesPerCol);

    if (isHighlighted) {
      // Soft coral-vermilion highlight bar matching preview-1-paper-thought.jpg
      ctx.fillStyle = "rgba(217, 67, 43, 0.30)";
      ctx.beginPath();
      ctx.roundRect(visualColX - 10, y - 28, colW + 20, 42, 6);
      ctx.fill();
    }

    ctx.textAlign = isRtl ? "right" : "left";
    const textX = isRtl ? visualColX + colW : visualColX;
    ctx.font = isRtl
      ? `${isHighlighted ? "700" : "600"} 29px "Noto Naskh Arabic", system-ui, serif`
      : `${isHighlighted ? "700" : "600"} 26px Georgia, "Times New Roman", serif`;
    ctx.fillStyle = isHighlighted
      ? "#0E0E0D"
      : item.repeated
        ? "#3B3833"
        : "#1C1A17";
    ctx.fillText(item.text, textX, y, colW);

    // Subtle paragraph rhythm gap hairline every 5 rows
    if (rowIdx === 4 || rowIdx === 9) {
      ctx.strokeStyle = "rgba(218, 211, 198, 0.45)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(visualColX, y + 24);
      ctx.lineTo(visualColX + colW, y + 24);
      ctx.stroke();
    }
  }

  // Draw crisp anchor pinpoints on the sheet where delicate 3D ink threads lift off
  graph.nodes.forEach((node) => {
    const u = (node.pageAnchorXZ[0] + 1.9) / 3.8;
    const v = (node.pageAnchorXZ[1] + 1.5) / 3.0;
    const px = Math.min(W - marginX, Math.max(marginX, u * W));
    const py = Math.min(H - 80, Math.max(120, v * H));
    const selected = activeNode?.id === node.id;

    ctx.beginPath();
    ctx.arc(px, py, selected ? 7 : 4.5, 0, Math.PI * 2);
    ctx.fillStyle =
      selected || node.isPrimary
        ? "rgba(217, 67, 43, 0.92)"
        : "rgba(92, 87, 80, 0.58)";
    ctx.fill();
  });

  // Draw the crisp vermilion landing target where the straight vertical tether meets the page
  if (verticalTetherLocalXZ) {
    const u = (verticalTetherLocalXZ[0] + 1.9) / 3.8;
    const v = (verticalTetherLocalXZ[1] + 1.5) / 3.0;
    const px = Math.min(W - marginX, Math.max(marginX, u * W));
    const py = Math.min(H - 80, Math.max(120, v * H));

    // Soft coral highlight band right under the vertical plumb landing dot
    const bandColX = px >= W * 0.5 ? rightColX : leftColX;
    ctx.fillStyle = "rgba(217, 67, 43, 0.24)";
    ctx.beginPath();
    ctx.roundRect(bandColX - 10, py - 21, colW + 20, 42, 6);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(px, py, 8, 0, Math.PI * 2);
    ctx.fillStyle = "#D9432B";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(px, py, 16, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(217, 67, 43, 0.36)";
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}
