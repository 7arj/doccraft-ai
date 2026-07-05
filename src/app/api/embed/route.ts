import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

/**
 * POST /api/embed
 * Chunks the uploaded document markdown, generates Gemini embeddings,
 * and stores them in Supabase pgvector for semantic search.
 */
export async function POST(req: NextRequest) {
  const { markdown, documentName } = await req.json();

  if (!markdown) {
    return NextResponse.json({ error: "Missing markdown" }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "GEMINI_API_KEY not set" }, { status: 503 });
  }

  try {
    const { GoogleGenerativeAI } = await import("@google/generative-ai");
    const genAI = new GoogleGenerativeAI(apiKey);
    const embeddingModel = genAI.getGenerativeModel({ model: "text-embedding-004" });

    // ── 1. Chunk the markdown (~1000 chars with paragraph-aware splitting) ──
    const chunks = chunkMarkdown(markdown, 1000);

    // ── 2. Create document record in Supabase ──────────────────────────────
    const supabase = await createClient();

    const { data: docRecord, error: docError } = await supabase
      .from("documents")
      .insert({ name: documentName ?? "Untitled" })
      .select("id")
      .single();

    if (docError) {
      console.error("[/api/embed] Insert document error:", docError);
      return NextResponse.json({ error: docError.message }, { status: 500 });
    }

    const documentId = docRecord.id;

    // ── 3. Embed each chunk and insert into document_chunks ────────────────
    const BATCH_SIZE = 5; // respect Gemini 15 RPM free tier limit
    const chunkRows: { document_id: string; content: string; embedding: number[] }[] = [];

    for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
      const batch = chunks.slice(i, i + BATCH_SIZE);

      await Promise.all(
        batch.map(async (chunk) => {
          const result = await embeddingModel.embedContent(chunk);
          const embedding = result.embedding.values;
          chunkRows.push({ document_id: documentId, content: chunk, embedding });
        })
      );

      // Small delay between batches to avoid rate limiting
      if (i + BATCH_SIZE < chunks.length) {
        await new Promise((r) => setTimeout(r, 1000));
      }
    }

    const { error: chunksError } = await supabase
      .from("document_chunks")
      .insert(chunkRows);

    if (chunksError) {
      console.error("[/api/embed] Insert chunks error:", chunksError);
      return NextResponse.json({ error: chunksError.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      documentId,
      chunksCreated: chunkRows.length,
    });
  } catch (err) {
    console.error("[/api/embed] Error:", err);
    return NextResponse.json({ error: "Embedding failed" }, { status: 500 });
  }
}

/**
 * Splits markdown into ~maxChars chunks, preferring paragraph boundaries.
 */
function chunkMarkdown(markdown: string, maxChars = 1000): string[] {
  const paragraphs = markdown.split(/\n{2,}/);
  const chunks: string[] = [];
  let current = "";

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) continue;

    if ((current + "\n\n" + trimmed).length > maxChars && current) {
      chunks.push(current.trim());
      current = trimmed;
    } else {
      current = current ? current + "\n\n" + trimmed : trimmed;
    }
  }

  if (current.trim()) chunks.push(current.trim());

  return chunks;
}
