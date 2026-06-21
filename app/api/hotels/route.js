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

    // 1. Process properties using plain JavaScript for maximum speed and to ensure we get all 40
    let totalPrices = 0;
    let validPricesCount = 0;
    
    properties.slice(0, 40).forEach(p => {
      if (p.total_rate && p.total_rate.lowest) {
        totalPrices += p.total_rate.lowest;
        validPricesCount++;
      }
    });
    
    const avgPrice = validPricesCount > 0 ? totalPrices / validPricesCount : 0;

    let hotels = properties.slice(0, 40).map(p => {
      const rawPrice = p.total_rate && p.total_rate.lowest ? p.total_rate.lowest : 0;
      const formattedPrice = rawPrice > 0 ? `₹${rawPrice.toLocaleString('en-IN')}` : "Price unavailable";
      const isBestValue = p.rating && p.rating >= 4.3 && rawPrice > 0 && rawPrice <= avgPrice * 1.1;

      return {
        name: p.name || "Luxury Hotel",
        description: p.description || "Experience unparalleled luxury and breathtaking views at this exclusive property. Indulge in world-class amenities and exceptional service for a truly unforgettable stay.",
        price: formattedPrice,
        rawPrice: rawPrice,
        rating: p.rating || null,
        reviews: p.reviews || 0,
        amenities: p.amenities ? p.amenities.slice(0, 4) : ["Infinity Pool", "Spa", "Ocean View", "Fine Dining"],
        isBestValue: !!isBestValue,
        image: p.images && p.images.length > 0 ? (p.images[0].original_image || p.images[0].thumbnail) : null,
        bookingLink: p.link || "#",
        propertyToken: p.property_token || null,
        isSmartAIPick: false,
        aiReasoning: null
      };
    });

    // 2. Ask Gemini to evaluate the simplified list and pick EXACTLY ONE smart pick
    try {
      const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
      const simplifiedList = hotels.map(h => ({
        name: h.name,
        price: h.price,
        rating: h.rating,
        amenities: h.amenities,
        propertyToken: h.propertyToken
      }));

      const prompt = `You are a luxury travel concierge. Review this list of hotels and select EXACTLY ONE as the absolute best "Smart AI Pick" for a luxury stay.
Return ONLY a valid JSON object with two fields:
{
  "smartPickToken": "The exact propertyToken string of your chosen hotel",
  "reasoning": "A 1-sentence explanation of why you chose this specific hotel for a luxury stay"
}
Raw Data:
${JSON.stringify(simplifiedList)}`;

      const aiResponse = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: prompt,
      });

      const responseText = aiResponse.text;
      const jsonStr = responseText.replace(/```json/gi, '').replace(/```/g, '').trim();
      const aiDecision = JSON.parse(jsonStr);

      if (aiDecision && aiDecision.smartPickToken) {
        hotels = hotels.map(h => {
          if (h.propertyToken === aiDecision.smartPickToken) {
            return { ...h, isSmartAIPick: true, aiReasoning: aiDecision.reasoning };
          }
          return h;
        });
      }
    } catch (e) {
      console.error("Failed to get Smart Pick from Gemini", e);
    }

    return NextResponse.json({ hotels });

  } catch (error) {
    console.error("API Error:", error);
    return NextResponse.json({ error: "Failed to fetch or process hotel data" }, { status: 500 });
  }
}
