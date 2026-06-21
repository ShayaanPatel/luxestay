import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q');

  if (!q) {
    return NextResponse.json({ suggestions: [] });
  }

  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

  if (!GEMINI_API_KEY) {
    return NextResponse.json({ error: "Missing API Keys" }, { status: 500 });
  }

  try {
    const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
    
    const prompt = `You are a travel destination autocomplete API for a luxury hotel booking app.
The user is typing: "${q}"

Return a JSON array of the top 5 most relevant cities, regions, or travel destinations that match this query.
Do NOT include generic terms, bands, or unrelated concepts. Focus strictly on places where someone would book a luxury hotel.
Format each string as "City, Country" or "Region, Country".

Return ONLY a valid JSON array of strings. No markdown, no code blocks.
Example: ["Mumbai, India", "Munnar, India"]`;

    const aiResponse = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: prompt,
    });

    const responseText = aiResponse.text;
    const jsonStr = responseText.replace(/```json/gi, '').replace(/```/g, '').trim();
    const suggestions = JSON.parse(jsonStr);

    return NextResponse.json({ suggestions });
  } catch (error) {
    console.error("Autocomplete API Error:", error);
    return NextResponse.json({ error: "Failed to fetch autocomplete" }, { status: 500 });
  }
}
