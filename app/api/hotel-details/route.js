import { NextResponse } from 'next/server';
import axios from 'axios';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q');
  const property_token = searchParams.get('property_token');
  const checkIn = searchParams.get('checkIn');
  const checkOut = searchParams.get('checkOut');
  const adults = searchParams.get('adults') || 2;

  if (!q || !property_token) {
    return NextResponse.json({ error: "Missing query or property token" }, { status: 400 });
  }

  const SERPAPI_KEY = process.env.SERPAPI_KEY;

  if (!SERPAPI_KEY) {
    return NextResponse.json({ error: "Missing API Keys" }, { status: 500 });
  }

  const serpUrl = `https://serpapi.com/search.json?engine=google_hotels&q=${encodeURIComponent(q)}&property_token=${encodeURIComponent(property_token)}&check_in_date=${checkIn}&check_out_date=${checkOut}&adults=${adults}&currency=INR&api_key=${SERPAPI_KEY}`;

  try {
    const serpResponse = await axios.get(serpUrl);
    const data = serpResponse.data;

    // Extract relevant detailed information
    const details = {
      images: data.images ? data.images.map(img => img.original_image || img.thumbnail) : [],
      amenities: data.amenities || [],
      prices: data.prices ? data.prices.map(price => ({
        source: price.source,
        logo: price.logo,
        totalRate: price.total_rate ? price.total_rate.lowest : null,
        freeCancellation: price.free_cancellation ? `${price.free_cancellation_until_date || 'Yes'} (Free cancellation)` : null,
        link: price.link
      })) : [],
      overallRating: data.overall_rating,
      reviewsCount: data.reviews,
      locationRating: data.location_rating,
    };

    return NextResponse.json({ details });
  } catch (error) {
    console.error("Hotel Details API Error:", error.response?.data || error.message);
    return NextResponse.json({ error: "Failed to fetch hotel details" }, { status: 500 });
  }
}
