"use client";

import { ParsedDocument } from "@/types";
import { extractHeadings, extractTitle, countWords } from "@/lib/headingExtractor";

/**
 * Parses a .md file into a ParsedDocument.
 * This is entirely client-side — no server involved.
 */
export async function parseMd(file: File): Promise<ParsedDocument> {
  const text = await file.text();
  const headings = extractHeadings(text);
  return {
    markdown: text,
    headings,
    title: extractTitle(headings, file.name.replace(/\.md$/i, "")),
    wordCount: countWords(text),
    rawFile: file,
    format: "md",
  };
}
