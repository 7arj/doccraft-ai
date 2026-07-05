import { NextRequest, NextResponse } from "next/server";

/**
 * POST /api/style
 * Accepts a natural language styling prompt and returns a StyleConfig JSON
 * using Gemini's structured output capability.
 */
export async function POST(req: NextRequest) {
  const { prompt } = await req.json();

  if (!prompt) {
    return NextResponse.json({ error: "Missing prompt" }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "GEMINI_API_KEY not set" }, { status: 503 });
  }

  const systemPrompt = `You are a document styling assistant. 
The user will describe how they want their document to look.
You must respond ONLY with a valid JSON object matching this schema (no markdown, no explanation):

{
  "heading1": { "color": "#hex", "fontSize": number, "fontFamily": "string", "bold": boolean, "italic": boolean },
  "heading2": { "color": "#hex", "fontSize": number, "fontFamily": "string", "bold": boolean, "italic": boolean },
  "heading3": { "color": "#hex", "fontSize": number, "fontFamily": "string" },
  "body": { "fontFamily": "string", "fontSize": number, "color": "#hex", "lineHeight": number },
  "page": { "marginInch": number },
  "code": { "fontFamily": "string", "backgroundColor": "#hex", "color": "#hex" }
}

Only include fields the user explicitly mentioned. Use sensible defaults for missing fields.
Common colors: deep blue #003366, terracotta #A85A38, forest green #1E362A, black #1A1816, red #CC3333.
Common fonts: Georgia, Times New Roman, Garamond, Arial, Helvetica, Calibri, Courier New.`;

  try {
    const { GoogleGenerativeAI } = await import("@google/generative-ai");
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash",
      generationConfig: { responseMimeType: "application/json" },
    });

    const result = await model.generateContent([
      { text: systemPrompt },
      { text: `User styling request: "${prompt}"` },
    ]);

    const text = result.response.text();
    const style = JSON.parse(text);

    return NextResponse.json({ style });
  } catch (err) {
    console.error("[/api/style] Error:", err);
    return NextResponse.json(
      { error: "Failed to parse style from Gemini" },
      { status: 500 }
    );
  }
}
