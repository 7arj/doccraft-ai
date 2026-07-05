"use client";

/**
 * Markdown Generator — converts a markdown string to a downloadable .md Blob.
 * Trivially wraps the string; included for consistency with the generator pattern.
 */
export function generateMarkdown(markdown: string): Blob {
  return new Blob([markdown], { type: "text/markdown;charset=utf-8" });
}
