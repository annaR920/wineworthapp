export interface Location {
  id: number;
  name: string;
  address: string | null;
  city: string | null;
  country: string;
  latitude: number;
  longitude: number;
  locationType: "store" | "bar" | "restaurant" | null;
  hasNaWine: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface LocationResult {
  id: number | string;
  name: string;
  address?: string | null;
  city: string | null;
  country: string | null;
  distance: number;
  locationType: string | null;
  hasNaWine?: boolean;
  source?: "database" | "openstreetmap";
}

export interface GeocodedLocation {
  lat: number;
  lng: number;
  formatted: string;
}

export interface SearchResponse {
  results: LocationResult[];
  searchedLocation: GeocodedLocation;
  count: number;
}

export interface SearchErrorResponse {
  error: string;
}

export type SearchRadius = 5 | 10 | 25;
