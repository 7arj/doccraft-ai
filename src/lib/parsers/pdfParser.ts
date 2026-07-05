"use client";

import { ParsedDocument } from "@/types";
import { extractHeadings, extractTitle, countWords } from "@/lib/headingExtractor";

/**
 * Parses a PDF file using pdfjs-dist (fully client-side).
 * Extracts text content and attempts to infer heading structure
 * from font-size heuristics.
 */
export async function parsePdf(file: File): Promise<ParsedDocument> {
  // Dynamic import to avoid SSR issues with pdfjs
  const pdfjsLib = await import("pdfjs-dist");

  // Use the local worker file copied to /public to avoid CDN issues with pdfjs v5+
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  const lines: Array<{ text: string; height: number }> = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const textContent = await page.getTextContent();

    for (const item of textContent.items) {
      if ("str" in item && item.str.trim()) {
        const transform = item.transform as number[];
        const height = Math.abs(transform[3]); // font size approximation
        lines.push({ text: item.str, height });
      }
    }

    // Add page break marker
    if (pageNum < pdf.numPages) {
      lines.push({ text: "", height: 0 });
    }
  }

  // Determine heading thresholds from font sizes
  const heights = lines
    .filter((l) => l.height > 0 && l.text.trim())
    .map((l) => l.height);

  const maxHeight = Math.max(...heights);
  const avgHeight = heights.reduce((a, b) => a + b, 0) / heights.length;

  const isH1 = (h: number) => h >= maxHeight * 0.9;
  const isH2 = (h: number) => h >= avgHeight * 1.4 && !isH1(h);
  const isH3 = (h: number) => h >= avgHeight * 1.15 && !isH2(h) && !isH1(h);

  // Build markdown from lines
  let markdown = "";
  let currentParagraph = "";

  for (const { text, height } of lines) {
    if (!text.trim()) {
      if (currentParagraph.trim()) {
        markdown += currentParagraph.trim() + "\n\n";
        currentParagraph = "";
      }
      continue;
    }

    if (isH1(height)) {
      if (currentParagraph.trim()) {
        markdown += currentParagraph.trim() + "\n\n";
        currentParagraph = "";
      }
      markdown += `# ${text.trim()}\n\n`;
    } else if (isH2(height)) {
      if (currentParagraph.trim()) {
        markdown += currentParagraph.trim() + "\n\n";
        currentParagraph = "";
      }
      markdown += `## ${text.trim()}\n\n`;
    } else if (isH3(height)) {
      if (currentParagraph.trim()) {
        markdown += currentParagraph.trim() + "\n\n";
        currentParagraph = "";
      }
      markdown += `### ${text.trim()}\n\n`;
    } else {
      // Check if this line ends a sentence (likely paragraph boundary)
      if (currentParagraph && text.charAt(0) === text.charAt(0).toUpperCase() && currentParagraph.slice(-1).match(/[.!?]/)) {
        currentParagraph += " " + text;
      } else {
        currentParagraph += (currentParagraph ? " " : "") + text;
      }
    }
  }

  // Flush remaining paragraph
  if (currentParagraph.trim()) {
    markdown += currentParagraph.trim() + "\n\n";
  }

  markdown = markdown.replace(/\n{3,}/g, "\n\n").trim();
  const headings = extractHeadings(markdown);

  return {
    markdown,
    headings,
    title: extractTitle(headings, file.name.replace(/\.pdf$/i, "")),
    wordCount: countWords(markdown),
    rawFile: file,
    format: "pdf",
  };
}
