import { NextResponse } from 'next/server';
import axios from 'axios';
import { GoogleGenAI } from '@google/genai';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q');
  const checkIn = searchParams.get('checkIn');
  const checkOut = searchParams.get('checkOut');
  const adults = searchParams.get('adults') || 2;

  if (!q || !checkIn || !checkOut) {
    return NextResponse.json({ error: "Missing required parameters" }, { status: 400 });
  }

  const SERPAPI_KEY = process.env.SERPAPI_KEY;
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

  if (!SERPAPI_KEY || !GEMINI_API_KEY) {
    return NextResponse.json({ error: "Missing API Keys" }, { status: 500 });
  }

  const serpUrl = `https://serpapi.com/search.json?engine=google_hotels&q=${encodeURIComponent(q)}&check_in_date=${checkIn}&check_out_date=${checkOut}&adults=${adults}&currency=INR&api_key=${SERPAPI_KEY}`;

  try {
    const serpResponse = await axios.get(serpUrl);
    const properties = serpResponse.data.properties || [];

    // Initialize Gemini API
    const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

    // Pre-process properties to simplify the payload for Gemini and ensure image is a clean string
    const propertiesToSend = properties.slice(0, 40).map(p => ({
      name: p.name,
      description: p.description,
      total_rate: p.total_rate,
      rating: p.rating,
      reviews: p.reviews,
      amenities: p.amenities,
      image: p.images && p.images.length > 0 ? (p.images[0].original_image || p.images[0].thumbnail) : null,
      link: p.link,
      property_token: p.property_token
    }));

    const prompt = `You are a luxury travel concierge API.
You are given a raw JSON array of hotel properties from Google Hotels.
Your task is to refine this array into a clean JSON output of strictly luxury hotels.

Extract the following structure for each hotel:
1. "name": The hotel name.
2. "description": A short, elegant 2-sentence description highlighting luxury and comfort (generate this if missing).
3. "price": The exact total price formatted as a string with commas and INR currency symbol (e.g. "₹24,500"). Look at total_rate.lowest.
4. "rawPrice": The exact total price as a raw integer (e.g. 24500).
5. "rating": The rating (e.g. 4.8).
6. "reviews": Number of reviews.
7. "amenities": An array of strings containing top 3-4 amenities (e.g. ["Infinity Pool", "Spa", "Ocean View"]).
8. "isBestValue": Boolean true if the hotel has a high rating (>= 4.3) AND relatively affordable price compared to others.
9. "image": The provided 'image' string URL. Ensure it is a valid absolute URL.
10. "bookingLink": The link provided in the raw data, or "#" if none.
11. "propertyToken": The exact 'property_token' string from the raw data.

Additionally, evaluate all the hotels and select EXACTLY ONE standout property as the "Smart AI Pick". For this single hotel ONLY, add these two extra fields:
12. "isSmartAIPick": Boolean true.
13. "aiReasoning": A 1-sentence explanation of why you chose this specific hotel for a luxury stay.

Return ONLY a valid JSON array of these objects. No markdown, no code blocks, just raw JSON.

Raw Data:
${JSON.stringify(propertiesToSend)}
`;

    const aiResponse = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: prompt,
    });

    const responseText = aiResponse.text;
    const jsonStr = responseText.replace(/```json/gi, '').replace(/```/g, '').trim();
    const hotels = JSON.parse(jsonStr);

    return NextResponse.json({ hotels });

  } catch (error) {
    console.error("API Error:", error);
    return NextResponse.json({ error: "Failed to fetch or process hotel data" }, { status: 500 });
  }
}
