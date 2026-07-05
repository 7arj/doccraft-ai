"use client";

import { ParsedDocument } from "@/types";
import { extractHeadings, extractTitle, countWords } from "@/lib/headingExtractor";

/**
 * Converts a DOCX file to Markdown using mammoth.js (fully client-side).
 * Mammoth is lazy-imported to avoid server-side bundling issues.
 */
export async function parseDocx(file: File): Promise<ParsedDocument> {
  const mammoth = (await import("mammoth")).default;
  const arrayBuffer = await file.arrayBuffer();

  const { value: html, messages } = await mammoth.convertToHtml({ arrayBuffer });

  if (messages.length > 0) {
    console.warn("[DocCraft] Mammoth warnings:", messages);
  }

  // Convert HTML to Markdown
  const markdown = htmlToMarkdown(html);
  const headings = extractHeadings(markdown);

  return {
    markdown,
    headings,
    title: extractTitle(headings, file.name.replace(/\.docx$/i, "")),
    wordCount: countWords(markdown),
    rawFile: file,
    format: "docx",
  };
}

/**
 * Converts HTML (output of mammoth) into Markdown.
 * Handles headings, bold, italic, code, links, lists, tables, and line breaks.
 */
function htmlToMarkdown(html: string): string {
  // We do a lightweight conversion without a DOM parser,
  // using a series of regex transforms
  let md = html;

  // Headings
  md = md.replace(/<h1[^>]*>(.*?)<\/h1>/gi, "# $1\n\n");
  md = md.replace(/<h2[^>]*>(.*?)<\/h2>/gi, "## $1\n\n");
  md = md.replace(/<h3[^>]*>(.*?)<\/h3>/gi, "### $1\n\n");
  md = md.replace(/<h4[^>]*>(.*?)<\/h4>/gi, "#### $1\n\n");
  md = md.replace(/<h5[^>]*>(.*?)<\/h5>/gi, "##### $1\n\n");
  md = md.replace(/<h6[^>]*>(.*?)<\/h6>/gi, "###### $1\n\n");

  // Bold / Italic
  md = md.replace(/<strong[^>]*>(.*?)<\/strong>/gi, "**$1**");
  md = md.replace(/<b[^>]*>(.*?)<\/b>/gi, "**$1**");
  md = md.replace(/<em[^>]*>(.*?)<\/em>/gi, "_$1_");
  md = md.replace(/<i[^>]*>(.*?)<\/i>/gi, "_$1_");

  // Code
  md = md.replace(/<code[^>]*>(.*?)<\/code>/gi, "`$1`");
  md = md.replace(/<pre[^>]*><code[^>]*>([\s\S]*?)<\/code><\/pre>/gi, "```\n$1\n```\n\n");

  // Links
  md = md.replace(/<a[^>]+href="([^"]*)"[^>]*>(.*?)<\/a>/gi, "[$2]($1)");

  // Images
  md = md.replace(/<img[^>]+src="([^"]*)"[^>]*alt="([^"]*)"[^>]*>/gi, "![$2]($1)");
  md = md.replace(/<img[^>]+src="([^"]*)"[^>]*/gi, "![]($1)");

  // Table (simple conversion)
  md = md.replace(/<table[^>]*>([\s\S]*?)<\/table>/gi, (_, inner) => {
    const rows = [...inner.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)];
    if (!rows.length) return "";

    const parsedRows = rows.map((row) => {
      const cells = [...row[1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)];
      return cells.map((c) => c[1].replace(/<[^>]+>/g, "").trim()).join(" | ");
    });

    const header = `| ${parsedRows[0]} |`;
    const divider = `| ${parsedRows[0]
      .split(" | ")
      .map(() => "---")
      .join(" | ")} |`;
    const body = parsedRows.slice(1).map((r) => `| ${r} |`).join("\n");
    return `${header}\n${divider}\n${body}\n\n`;
  });

  // Unordered lists
  md = md.replace(/<ul[^>]*>([\s\S]*?)<\/ul>/gi, (_, inner) => {
    return inner.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, "- $1\n") + "\n";
  });

  // Ordered lists
  let olIndex = 0;
  md = md.replace(/<ol[^>]*>([\s\S]*?)<\/ol>/gi, (_, inner) => {
    olIndex = 0;
    return (
      inner.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, () => `${++olIndex}. $1\n`) + "\n"
    );
  });

  // Blockquote
  md = md.replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_, inner) => {
    return inner
      .trim()
      .split("\n")
      .map((l: string) => `> ${l}`)
      .join("\n") + "\n\n";
  });

  // Paragraphs and breaks
  md = md.replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, "$1\n\n");
  md = md.replace(/<br\s*\/?>/gi, "\n");
  md = md.replace(/<hr\s*\/?>/gi, "\n---\n\n");

  // Strip remaining HTML tags
  md = md.replace(/<[^>]+>/g, "");

  // Decode HTML entities
  md = md
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ");

  // Collapse 3+ consecutive newlines
  md = md.replace(/\n{3,}/g, "\n\n");

  return md.trim();
}
