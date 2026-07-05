"use client";

import { StyleConfig } from "@/types";

const PT_TO_PX = 1.3333;
const INCH_TO_PT = 72;

/**
 * PDF Generator — converts Markdown to a .pdf Blob using pdf-lib.
 * Accepts an optional StyleConfig for Style-via-Prompt customization.
 */
export async function generatePdf(
  markdown: string,
  style: StyleConfig = {}
): Promise<Blob> {
  const { PDFDocument, rgb, StandardFonts, PageSizes } = await import("pdf-lib");

  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
  const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);

  const marginPt = (style.page?.marginInch ?? 1.0) * INCH_TO_PT;
  const pageWidth = PageSizes.A4[0];
  const pageHeight = PageSizes.A4[1];
  const contentWidth = pageWidth - marginPt * 2;

  // Color helpers
  const hexToRgb = (hex: string) => {
    const clean = hex.replace("#", "");
    return rgb(
      parseInt(clean.slice(0, 2), 16) / 255,
      parseInt(clean.slice(2, 4), 16) / 255,
      parseInt(clean.slice(4, 6), 16) / 255
    );
  };

  const forestGreen = hexToRgb("#1E362A");
  const clayBrown = hexToRgb("#A85A38");
  const charcoal = hexToRgb("#1A1816");
  const mutedGray = hexToRgb("#6B6560");

  const bodyColor = style.body?.color ? hexToRgb(style.body.color) : charcoal;
  const h1Color = style.heading1?.color ? hexToRgb(style.heading1.color) : forestGreen;
  const h2Color = style.heading2?.color ? hexToRgb(style.heading2.color) : forestGreen;
  const h3Color = style.heading3?.color ? hexToRgb(style.heading3.color) : charcoal;

  const h1Size = style.heading1?.fontSize ?? 24;
  const h2Size = style.heading2?.fontSize ?? 18;
  const h3Size = style.heading3?.fontSize ?? 14;
  const bodySize = style.body?.fontSize ?? 11;
  const lineSpacing = (style.body?.lineHeight ?? 1.5) * bodySize * PT_TO_PX * 0.75;

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - marginPt;

  const newPage = () => {
    page = pdfDoc.addPage([pageWidth, pageHeight]);
    y = pageHeight - marginPt;
  };

  const ensureSpace = (needed: number) => {
    if (y - needed < marginPt) newPage();
  };

  const drawText = (
    text: string,
    opts: {
      size: number;
      f?: typeof font;
      color?: ReturnType<typeof rgb>;
      indent?: number;
      spacing?: number;
    }
  ) => {
    const usedFont = opts.f ?? font;
    const indent = opts.indent ?? 0;
    const maxWidth = contentWidth - indent;
    const words = text.split(" ");
    let currentLine = "";

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      const lineWidth = usedFont.widthOfTextAtSize(testLine, opts.size);
      if (lineWidth > maxWidth && currentLine) {
        ensureSpace(opts.size + (opts.spacing ?? lineSpacing));
        page.drawText(currentLine, {
          x: marginPt + indent,
          y,
          size: opts.size,
          font: usedFont,
          color: opts.color ?? bodyColor,
        });
        y -= opts.size + (opts.spacing ?? lineSpacing);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }

    if (currentLine) {
      ensureSpace(opts.size + (opts.spacing ?? lineSpacing));
      page.drawText(currentLine, {
        x: marginPt + indent,
        y,
        size: opts.size,
        font: usedFont,
        color: opts.color ?? bodyColor,
      });
      y -= opts.size + (opts.spacing ?? lineSpacing);
    }
  };

  const lines = markdown.split("\n");

  for (const line of lines) {
    if (!line.trim()) {
      y -= bodySize * 0.6;
      continue;
    }

    // H1
    if (/^# (.+)/.test(line)) {
      y -= 6;
      ensureSpace(h1Size + lineSpacing);
      drawText(line.replace(/^# /, ""), { size: h1Size, f: fontBold, color: h1Color, spacing: 8 });
      // Underline
      page.drawLine({ start: { x: marginPt, y: y + 4 }, end: { x: marginPt + contentWidth * 0.5, y: y + 4 }, thickness: 1.5, color: h1Color });
      y -= 10;
      continue;
    }

    // H2
    if (/^## (.+)/.test(line)) {
      y -= 4;
      ensureSpace(h2Size + lineSpacing);
      drawText(line.replace(/^## /, ""), { size: h2Size, f: fontBold, color: h2Color, spacing: 6 });
      y -= 6;
      continue;
    }

    // H3
    if (/^### (.+)/.test(line)) {
      y -= 2;
      ensureSpace(h3Size + lineSpacing);
      drawText(line.replace(/^### /, ""), { size: h3Size, f: fontBold, color: h3Color, spacing: 4 });
      y -= 4;
      continue;
    }

    // Blockquote
    if (/^> (.+)/.test(line)) {
      const text = line.replace(/^> /, "");
      // Draw left bar
      page.drawLine({ start: { x: marginPt, y }, end: { x: marginPt, y: y - h3Size - 4 }, thickness: 3, color: clayBrown });
      drawText(text, { size: bodySize, f: fontItalic, color: mutedGray, indent: 16 });
      continue;
    }

    // Code block start/end (we collect them)
    if (/^```/.test(line)) {
      continue; // handled via block below; simple version: skip fence markers
    }

    // Bullet list
    if (/^[-*+] (.+)/.test(line)) {
      const text = line.replace(/^[-*+] /, "");
      page.drawText("•", { x: marginPt + 4, y, size: bodySize, font, color: bodyColor });
      drawText(text, { size: bodySize, indent: 16 });
      continue;
    }

    // Numbered list
    const numMatch = /^(\d+)\. (.+)/.exec(line);
    if (numMatch) {
      page.drawText(`${numMatch[1]}.`, { x: marginPt + 2, y, size: bodySize, font, color: bodyColor });
      drawText(numMatch[2], { size: bodySize, indent: 18 });
      continue;
    }

    // HR
    if (/^---+$/.test(line.trim())) {
      y -= 4;
      page.drawLine({ start: { x: marginPt, y }, end: { x: marginPt + contentWidth, y }, thickness: 0.5, color: hexToRgb("#D0C8BF") });
      y -= 10;
      continue;
    }

    // Normal text (strip inline markdown)
    const text = line
      .replace(/\*\*(.+?)\*\*/g, "$1")
      .replace(/__(.+?)__/g, "$1")
      .replace(/\*(.+?)\*/g, "$1")
      .replace(/_(.+?)_/g, "$1")
      .replace(/`(.+?)`/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");

    drawText(text, { size: bodySize });
  }

  const pdfBytes = await pdfDoc.save();
  return new Blob([pdfBytes], { type: "application/pdf" });
}
