export interface Place {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  country: string | null;
  latitude: number;
  longitude: number;
  placeType: string;
  distance?: number;
  hasNaWine: boolean;
}

interface OverpassElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: {
    name?: string;
    brand?: string;
    operator?: string;
    "addr:street"?: string;
    "addr:housenumber"?: string;
    "addr:city"?: string;
    "addr:country"?: string;
    shop?: string;
    amenity?: string;
  };
}

// Known retailers / chains likely to carry non-alcoholic wine
const KNOWN_NA_WINE_RETAILERS: string[] = [
  "total wine", "bevmo", "bev mo",
  "trader joe", "whole foods", "sprouts",
  "costco", "sam's club", "bj's wholesale",
  "walmart", "target", "kroger", "safeway",
  "albertsons", "publix", "wegmans", "h-e-b", "heb",
  "meijer", "aldi", "lidl", "fresh market",
  "world market", "cost plus",
  "binny's", "spec's", "abc fine wine",
  "wine.com", "drizly",
  "raley's", "vons", "ralph's", "fred meyer",
  "harris teeter", "giant", "stop & shop",
  "food lion", "hannaford", "winn-dixie",
  "jewel-osco", "hy-vee", "schnucks",
];

function likelyHasNaWine(tags: OverpassElement["tags"]): boolean {
  if (!tags) return false;

  // Wine shops and liquor stores very likely carry NA wine
  if (tags.shop === "wine" || tags.shop === "alcohol" || tags.shop === "beverages") {
    return true;
  }

  // Check name and brand against known retailers
  const nameLower = (tags.name || "").toLowerCase();
  const brandLower = (tags.brand || "").toLowerCase();
  const combined = `${nameLower} ${brandLower}`;

  return KNOWN_NA_WINE_RETAILERS.some((retailer) => combined.includes(retailer));
}

interface OverpassResponse {
  elements: OverpassElement[];
}

// Calculate distance between two points using Haversine formula
function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 3959; // Earth's radius in miles
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

// Convert miles to meters for Overpass API
function milesToMeters(miles: number): number {
  return miles * 1609.34;
}

// Determine place type from OSM tags
function getPlaceType(tags: OverpassElement["tags"]): string {
  if (!tags) return "unknown";

  if (tags.shop === "wine") return "Wine Shop";
  if (tags.shop === "alcohol") return "Liquor Store";
  if (tags.shop === "beverages") return "Beverage Store";
  if (tags.shop === "supermarket") return "Supermarket";
  if (tags.shop === "convenience") return "Convenience Store";
  if (tags.shop === "department_store") return "Department Store";
  if (tags.shop === "wholesale") return "Warehouse";
  if (tags.shop === "general") return "General Store";
  if (tags.amenity === "bar") return "Bar";
  if (tags.amenity === "pub") return "Pub";
  if (tags.amenity === "restaurant") return "Restaurant";
  if (tags.amenity === "cafe") return "Cafe";
  if (tags.amenity === "marketplace") return "Market";

  return "Store";
}

// Build address from OSM tags
function buildAddress(tags: OverpassElement["tags"]): string | null {
  if (!tags) return null;

  const parts: string[] = [];
  if (tags["addr:housenumber"]) parts.push(tags["addr:housenumber"]);
  if (tags["addr:street"]) parts.push(tags["addr:street"]);

  return parts.length > 0 ? parts.join(" ") : null;
}

// Multiple Overpass API endpoints (fallback mirrors)
const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];

export async function searchPlacesNearby(
  lat: number,
  lng: number,
  radiusMiles: number
): Promise<Place[]> {
  const radiusMeters = Math.round(milesToMeters(radiusMiles));

  // Overpass QL query — wine shops, liquor stores, grocery, supermarkets, warehouses,
  // plus exact brand matches for chains known to carry NA wine (exact matches are faster than regex).
  const query = `
    [out:json][timeout:25];
    (
      nw["shop"="wine"](around:${radiusMeters},${lat},${lng});
      nw["shop"="alcohol"](around:${radiusMeters},${lat},${lng});
      nw["shop"="beverages"](around:${radiusMeters},${lat},${lng});
      nw["shop"="supermarket"](around:${radiusMeters},${lat},${lng});
      nw["shop"="department_store"](around:${radiusMeters},${lat},${lng});
      nw["shop"="wholesale"](around:${radiusMeters},${lat},${lng});
      node["amenity"="bar"](around:${radiusMeters},${lat},${lng});
      node["amenity"="pub"](around:${radiusMeters},${lat},${lng});
      nw["brand"="Kroger"](around:${radiusMeters},${lat},${lng});
      nw["brand"="Publix"](around:${radiusMeters},${lat},${lng});
      nw["brand"="Trader Joe's"](around:${radiusMeters},${lat},${lng});
      nw["brand"="Harris Teeter"](around:${radiusMeters},${lat},${lng});
      nw["brand"="Wegmans"](around:${radiusMeters},${lat},${lng});
      nw["brand"="Total Wine & More"](around:${radiusMeters},${lat},${lng});
      nw["brand"="Total Wine"](around:${radiusMeters},${lat},${lng});
      nw["brand"="BevMo!"](around:${radiusMeters},${lat},${lng});
      nw["brand"="Whole Foods Market"](around:${radiusMeters},${lat},${lng});
      nw["brand"="Costco"](around:${radiusMeters},${lat},${lng});
      nw["brand"="Walmart"](around:${radiusMeters},${lat},${lng});
      nw["brand"="Target"](around:${radiusMeters},${lat},${lng});
      nw["brand"="Safeway"](around:${radiusMeters},${lat},${lng});
      nw["brand"="Aldi"](around:${radiusMeters},${lat},${lng});
      nw["brand"="Lidl"](around:${radiusMeters},${lat},${lng});
      nw["brand"="Meijer"](around:${radiusMeters},${lat},${lng});
      nw["brand"="H-E-B"](around:${radiusMeters},${lat},${lng});
      nw["brand"="Sprouts Farmers Market"](around:${radiusMeters},${lat},${lng});
    );
    out center;
  `;

  // Try each endpoint until one works
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        console.log(`Endpoint ${endpoint} returned ${response.status}, trying next...`);
        continue;
      }

      const data: OverpassResponse = await response.json();

      // Transform and filter results
      const places: Place[] = data.elements
        .filter((el) => el.tags?.name) // Only include places with names
        .map((el) => {
          const elLat = el.lat ?? el.center?.lat ?? 0;
          const elLng = el.lon ?? el.center?.lon ?? 0;
          const distance = calculateDistance(lat, lng, elLat, elLng);

          return {
            id: `osm-${el.type}-${el.id}`,
            name: el.tags!.name!,
            address: buildAddress(el.tags),
            city: el.tags?.["addr:city"] || null,
            country: el.tags?.["addr:country"] || null,
            latitude: elLat,
            longitude: elLng,
            placeType: getPlaceType(el.tags),
            distance: Math.round(distance * 10) / 10,
            hasNaWine: likelyHasNaWine(el.tags),
          };
        })
        .sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0));

      return places;
    } catch (error) {
      console.log(`Endpoint ${endpoint} failed:`, error);
      // Continue to next endpoint
    }
  }

  // All endpoints failed
  console.error("All Overpass API endpoints failed");
  return []; // Return empty array instead of throwing
}
