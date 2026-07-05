"use client";

import { StyleConfig } from "@/types";

const INCH_TO_TWIP = 1440; // 1 inch = 1440 twips in DOCX

/**
 * DOCX Generator — converts Markdown to a .docx Blob using docx.js.
 * Accepts an optional StyleConfig for Style-via-Prompt customization.
 */
export async function generateDocx(
  markdown: string,
  style: StyleConfig = {}
): Promise<Blob> {
  const {
    Document,
    Packer,
    Paragraph,
    TextRun,
    HeadingLevel,
    AlignmentType,
    Table,
    TableRow,
    TableCell,
    WidthType,
    BorderStyle,
  } = await import("docx");

  // Resolve style config with defaults
  const h1Color = style.heading1?.color?.replace("#", "") ?? "1E362A";
  const h2Color = style.heading2?.color?.replace("#", "") ?? "1E362A";
  const h3Color = style.heading3?.color?.replace("#", "") ?? "1A1816";
  const bodyFont = style.body?.fontFamily ?? "Georgia";
  const bodySize = (style.body?.fontSize ?? 12) * 2; // half-points
  const h1Size = (style.heading1?.fontSize ?? 28) * 2;
  const h2Size = (style.heading2?.fontSize ?? 22) * 2;
  const h3Size = (style.heading3?.fontSize ?? 16) * 2;
  const marginTwips = Math.round(
    (style.page?.marginInch ?? style.page?.marginLeftInch ?? 1.0) * INCH_TO_TWIP
  );

  const lines = markdown.split("\n");
  const children: unknown[] = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    // H1
    if (/^# (.+)/.test(line)) {
      const text = line.replace(/^# /, "");
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          children: [
            new TextRun({
              text,
              bold: style.heading1?.bold ?? true,
              color: h1Color,
              size: h1Size,
              font: style.heading1?.fontFamily ?? "Georgia",
            }),
          ],
          spacing: { after: 240 },
        })
      );
      i++;
      continue;
    }

    // H2
    if (/^## (.+)/.test(line)) {
      const text = line.replace(/^## /, "");
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: [
            new TextRun({
              text,
              bold: style.heading2?.bold ?? true,
              color: h2Color,
              size: h2Size,
              font: style.heading2?.fontFamily ?? "Georgia",
            }),
          ],
          spacing: { before: 200, after: 160 },
        })
      );
      i++;
      continue;
    }

    // H3
    if (/^### (.+)/.test(line)) {
      const text = line.replace(/^### /, "");
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_3,
          children: [
            new TextRun({
              text,
              bold: true,
              color: h3Color,
              size: h3Size,
              font: style.heading3?.fontFamily ?? "Calibri",
            }),
          ],
          spacing: { before: 160, after: 120 },
        })
      );
      i++;
      continue;
    }

    // Table
    if (/^\|/.test(line)) {
      const tableLines: string[] = [];
      while (i < lines.length && /^\|/.test(lines[i])) {
        tableLines.push(lines[i]);
        i++;
      }
      // Filter out separator rows (---)
      const dataRows = tableLines.filter((l) => !/^\|\s*[-:]+/.test(l));
      const rows = dataRows.map((rowLine) => {
        const cells = rowLine
          .split("|")
          .slice(1, -1)
          .map((c) => c.trim());
        return new TableRow({
          children: cells.map(
            (cell) =>
              new TableCell({
                children: [new Paragraph({ children: [new TextRun({ text: cell, size: bodySize, font: bodyFont })] })],
                width: { size: Math.floor(9000 / cells.length), type: WidthType.DXA },
              })
          ),
        });
      });

      if (rows.length > 0) {
        children.push(
          new Table({
            rows,
            width: { size: 9000, type: WidthType.DXA },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 1, color: "D0C8BF" },
              bottom: { style: BorderStyle.SINGLE, size: 1, color: "D0C8BF" },
              left: { style: BorderStyle.SINGLE, size: 1, color: "D0C8BF" },
              right: { style: BorderStyle.SINGLE, size: 1, color: "D0C8BF" },
              insideH: { style: BorderStyle.SINGLE, size: 1, color: "D0C8BF" },
              insideV: { style: BorderStyle.SINGLE, size: 1, color: "D0C8BF" },
            },
          })
        );
        children.push(new Paragraph({ children: [], spacing: { after: 120 } }));
      }
      continue;
    }

    // Code block
    if (/^```/.test(line)) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing ```
      for (const codeLine of codeLines) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({
                text: codeLine,
                font: style.code?.fontFamily ?? "Courier New",
                size: 18,
                color: style.code?.color?.replace("#", "") ?? "2D5040",
              }),
            ],
            shading: { fill: "F0EDE8" },
            spacing: { before: 0, after: 0 },
          })
        );
      }
      i++;
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(line.trim())) {
      children.push(new Paragraph({ children: [], border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "D0C8BF" } }, spacing: { after: 160 } }));
      i++;
      continue;
    }

    // Bullet list
    if (/^[-*+] (.+)/.test(line)) {
      const text = line.replace(/^[-*+] /, "");
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          children: [new TextRun({ text: inlineMarkdown(text), size: bodySize, font: bodyFont })],
          spacing: { after: 60 },
        })
      );
      i++;
      continue;
    }

    // Numbered list
    if (/^\d+\. (.+)/.test(line)) {
      const text = line.replace(/^\d+\. /, "");
      children.push(
        new Paragraph({
          numbering: { reference: "default-numbering", level: 0 },
          children: [new TextRun({ text: inlineMarkdown(text), size: bodySize, font: bodyFont })],
          spacing: { after: 60 },
        })
      );
      i++;
      continue;
    }

    // Blockquote
    if (/^> (.+)/.test(line)) {
      const text = line.replace(/^> /, "");
      children.push(
        new Paragraph({
          children: [new TextRun({ text, italics: true, color: "6B6560", size: bodySize, font: bodyFont })],
          indent: { left: 720 },
          border: { left: { style: BorderStyle.SINGLE, size: 12, color: "A85A38" } },
          spacing: { after: 120 },
        })
      );
      i++;
      continue;
    }

    // Normal paragraph (skip empty lines)
    if (line.trim()) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: inlineMarkdown(line), size: bodySize, font: bodyFont, color: style.body?.color?.replace("#", "") ?? "1A1816" })],
          alignment: AlignmentType.LEFT,
          spacing: { after: 160, line: Math.round((style.body?.lineHeight ?? 1.5) * 240) },
        })
      );
    }
    i++;
  }

  const doc = new Document({
    numbering: {
      config: [
        {
          reference: "default-numbering",
          levels: [{ level: 0, format: "decimal", text: "%1.", alignment: AlignmentType.LEFT }],
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: marginTwips,
              right: marginTwips,
              bottom: marginTwips,
              left: marginTwips,
            },
          },
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        children: children as any[],
      },
    ],
  });

  const buffer = await Packer.toBlob(doc);
  return buffer;
}

/** Strip basic inline markdown (bold, italic, code) for text runs */
function inlineMarkdown(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/_(.+?)_/g, "$1")
    .replace(/`(.+?)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
}
