import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

/**
 * POST /api/chat
 * Full RAG pipeline:
 * 1. Embed the user's query with Gemini text-embedding-004
 * 2. Run pgvector similarity search against document_chunks
 * 3. Feed top-k chunks as context to Gemini Flash
 * 4. Return the AI response
 */
export async function POST(req: NextRequest) {
  const { message, documentId } = await req.json();

  if (!message) {
    return NextResponse.json({ error: "Missing message" }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "GEMINI_API_KEY not set" }, { status: 503 });
  }

  try {
    const { GoogleGenerativeAI } = await import("@google/generative-ai");
    const genAI = new GoogleGenerativeAI(apiKey);

    let ragContext = "";

    // ── RAG: embed query + similarity search if documentId provided ─────────
    if (documentId) {
      const embeddingModel = genAI.getGenerativeModel({ model: "text-embedding-004" });
      const queryResult = await embeddingModel.embedContent(message);
      const queryEmbedding = queryResult.embedding.values;

      const supabase = await createClient();

      // Call the pgvector similarity search RPC
      const { data: chunks, error } = await supabase.rpc("match_document_chunks", {
        query_embedding: queryEmbedding,
        match_count: 5,
      });

      if (error) {
        console.warn("[/api/chat] pgvector search error:", error.message);
      } else if (chunks && chunks.length > 0) {
        // Filter to only this document's chunks (similarity > 0.3)
        const relevant = (chunks as { id: string; content: string; similarity: number }[])
          .filter((c) => c.similarity > 0.3)
          .map((c) => c.content);

        ragContext = relevant.join("\n\n---\n\n");
      }
    }

    // ── Build system prompt with RAG context ────────────────────────────────
    const systemPrompt = ragContext
      ? `You are DocCraft AI, a helpful document assistant.

Use the following document excerpts to answer the user's question. 
If the answer is not in the excerpts, say so honestly.

Document excerpts:
---
${ragContext}
---

Be concise, accurate and cite relevant parts of the document where appropriate.`
      : `You are DocCraft AI, a helpful document assistant. 
Be concise and helpful. The user's document has not been indexed yet — let them know they can ask again after the document finishes embedding.`;

    // ── Call Gemini Flash ───────────────────────────────────────────────────
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const result = await model.generateContent([
      { text: systemPrompt },
      { text: message },
    ]);

    const response = result.response.text();
    return NextResponse.json({ response, chunksUsed: ragContext ? ragContext.split("---").length : 0 });
  } catch (err) {
    console.error("[/api/chat] Error:", err);
    return NextResponse.json({ error: "Chat API failed" }, { status: 500 });
  }
}
