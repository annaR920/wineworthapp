import { GeocodedLocation } from "@/types";

interface NominatimResult {
  lat: string;
  lon: string;
  display_name: string;
}

// Check if input looks like a US zip code (5 digits or 5+4 format)
function isUSZipCode(query: string): boolean {
  return /^\d{5}(-\d{4})?$/.test(query.trim());
}

export async function geocodeLocation(
  query: string
): Promise<GeocodedLocation | null> {
  // If it looks like a US zip code, append USA for better results
  const searchQuery = isUSZipCode(query) ? `${query} USA` : query;
  const encodedQuery = encodeURIComponent(searchQuery);
  const url = `https://nominatim.openstreetmap.org/search?q=${encodedQuery}&format=json&limit=1`;

  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent": "WineWorth/1.0 (https://github.com/wineworth)",
      },
    });

    if (!response.ok) {
      throw new Error(`Geocoding API error: ${response.status}`);
    }

    const data: NominatimResult[] = await response.json();

    if (data.length === 0) {
      return null;
    }

    const result = data[0];

    return {
      lat: parseFloat(result.lat),
      lng: parseFloat(result.lon),
      formatted: result.display_name,
    };
  } catch (error) {
    console.error("Geocoding error:", error);
    throw error;
  }
}
