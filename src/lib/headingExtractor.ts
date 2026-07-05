import { HeadingNode } from "@/types";

/**
 * Extracts a flat list of headings from Markdown text,
 * recording the character start/end indices of each section.
 */
export function extractHeadings(markdown: string): HeadingNode[] {
  const lines = markdown.split("\n");
  const headings: HeadingNode[] = [];

  // Build character offset map per line
  const lineOffsets: number[] = [];
  let offset = 0;
  for (const line of lines) {
    lineOffsets.push(offset);
    offset += line.length + 1; // +1 for \n
  }

  const headingRegex = /^(#{1,3})\s+(.+)$/;

  for (let i = 0; i < lines.length; i++) {
    const match = headingRegex.exec(lines[i]);
    if (!match) continue;

    const level = match[1].length as 1 | 2 | 3;
    const text = match[2].trim();
    const startIndex = lineOffsets[i];

    // Find the start of the next heading at the same or higher level
    let endIndex = markdown.length;
    for (let j = i + 1; j < lines.length; j++) {
      const nextMatch = headingRegex.exec(lines[j]);
      if (nextMatch && nextMatch[1].length <= level) {
        endIndex = lineOffsets[j];
        break;
      }
    }

    headings.push({
      id: `sec-${headings.length + 1}-${text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 40)}`,
      level,
      text,
      startIndex,
      endIndex,
    });
  }

  return headings;
}

/**
 * Extracts only the markdown content for a specific section
 * based on its start/end character indices.
 */
export function extractSection(markdown: string, node: HeadingNode): string {
  return markdown.slice(node.startIndex, node.endIndex).trim();
}

/**
 * Returns the document title — the first H1 heading text, or the filename.
 */
export function extractTitle(headings: HeadingNode[], fallback = "Untitled"): string {
  const h1 = headings.find((h) => h.level === 1);
  return h1 ? h1.text : fallback;
}

/**
 * Counts words in a markdown string (strips markdown syntax first).
 */
export function countWords(markdown: string): number {
  const stripped = markdown
    .replace(/#{1,6}\s+/g, "") // headings
    .replace(/[*_`~]/g, "") // emphasis / code
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // links
    .replace(/\n{2,}/g, " ") // blank lines
    .trim();
  return stripped ? stripped.split(/\s+/).length : 0;
}

/**
 * Given an array of selected heading IDs, returns the combined
 * markdown for those sections, each separated by a blank line.
 */
export function compileSelectedSections(
  markdown: string,
  headings: HeadingNode[],
  selectedIds: Set<string>
): string {
  const selected = headings.filter((h) => selectedIds.has(h.id));
  if (selected.length === 0) return markdown;
  return selected.map((h) => extractSection(markdown, h)).join("\n\n");
}
