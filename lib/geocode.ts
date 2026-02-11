import { GeocodedLocation } from "@/types";

interface GoogleGeocodingResponse {
  status: string;
  results: {
    geometry: {
      location: {
        lat: number;
        lng: number;
      };
    };
    formatted_address: string;
  }[];
}

// Check if input looks like a US zip code (5 digits or 5+4 format)
function isUSZipCode(query: string): boolean {
  return /^\d{5}(-\d{4})?$/.test(query.trim());
}

export async function geocodeLocation(
  query: string
): Promise<GeocodedLocation | null> {
  const apiKey = process.env.GOOGLE_GEOCODING_API_KEY;
  if (!apiKey) {
    throw new Error("GOOGLE_GEOCODING_API_KEY environment variable is not set");
  }

  // If it looks like a US zip code, append USA for better results
  const searchQuery = isUSZipCode(query) ? `${query} USA` : query;
  const encodedQuery = encodeURIComponent(searchQuery);
  const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodedQuery}&key=${apiKey}`;

  try {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Geocoding API error: ${response.status}`);
    }

    const data: GoogleGeocodingResponse = await response.json();

    if (data.status !== "OK" || data.results.length === 0) {
      return null;
    }

    const result = data.results[0];

    return {
      lat: result.geometry.location.lat,
      lng: result.geometry.location.lng,
      formatted: result.formatted_address ?? null,
    };
  } catch (error) {
    console.error("Geocoding error:", error);
    throw error;
  }
}
