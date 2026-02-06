import { NextRequest, NextResponse } from "next/server";
import { geocodeLocation } from "@/lib/geocode";
import { searchPlacesNearby } from "@/lib/places";
import { SearchResponse, SearchErrorResponse, LocationResult } from "@/types";

export async function GET(
  request: NextRequest
): Promise<NextResponse<SearchResponse | SearchErrorResponse>> {
  const searchParams = request.nextUrl.searchParams;
  const location = searchParams.get("location");
  const radiusParam = searchParams.get("radius");

  // Validate location parameter
  if (!location || location.trim() === "") {
    return NextResponse.json(
      { error: "Location is required" },
      { status: 400 }
    );
  }

  // Parse and validate radius (default to 10 miles)
  const radius = radiusParam === "5" ? 5 : radiusParam === "25" ? 25 : 10;

  try {
    // Geocode the user's input
    const geocoded = await geocodeLocation(location.trim());

    if (!geocoded) {
      return NextResponse.json(
        { error: "Could not find location. Try a different search." },
        { status: 404 }
      );
    }

    // Search for real places using OpenStreetMap
    const places = await searchPlacesNearby(geocoded.lat, geocoded.lng, radius);

    // Transform to LocationResult format
    const results: LocationResult[] = places.map((place) => ({
      id: place.id,
      name: place.name,
      address: place.address,
      city: place.city,
      country: place.country,
      distance: place.distance ?? 0,
      locationType: place.placeType,
      hasNaWine: place.hasNaWine,
      source: "openstreetmap" as const,
    }));

    return NextResponse.json({
      results,
      searchedLocation: geocoded,
      count: results.length,
    });
  } catch (error) {
    console.error("Search error:", error);

    // Return more specific error in development
    const message =
      process.env.NODE_ENV === "development" && error instanceof Error
        ? error.message
        : "An error occurred while searching. Please try again.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
