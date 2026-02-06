import { sql } from "@vercel/postgres";
import { LocationResult } from "@/types";

export async function searchLocationsWithinRadius(
  lat: number,
  lng: number,
  radiusMiles: number
): Promise<LocationResult[]> {
  // Haversine formula in SQL to calculate distance in miles
  // 3959 is Earth's radius in miles
  const result = await sql`
    SELECT * FROM (
      SELECT
        id,
        name,
        city,
        country,
        location_type as "locationType",
        has_na_wine as "hasNaWine",
        (
          3959 * acos(
            cos(radians(${lat})) * cos(radians(latitude)) *
            cos(radians(longitude) - radians(${lng})) +
            sin(radians(${lat})) * sin(radians(latitude))
          )
        ) AS distance
      FROM locations
      WHERE has_na_wine = true
    ) AS locations_with_distance
    WHERE distance <= ${radiusMiles}
    ORDER BY distance ASC
    LIMIT 50
  `;

  return result.rows.map((row) => ({
    id: row.id,
    name: row.name,
    city: row.city,
    country: row.country,
    locationType: row.locationType,
    hasNaWine: row.hasNaWine,
    distance: Math.round(row.distance * 10) / 10, // Round to 1 decimal
  }));
}
