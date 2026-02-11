# Geocoding Migration Guide: Nominatim to Google

This document explains the changes made to replace the OpenStreetMap/Nominatim geocoding service with the Google Geocoding API.

---

## What Is Geocoding?

Geocoding converts a text address (like "Portland, OR" or "97201") into geographic coordinates (latitude and longitude). WineWorth uses geocoding to find the user's location so it can search for nearby stores.

---

## Why the Change?

The project originally used **OpenStreetMap Nominatim**, a free geocoding service. It was replaced with the **Google Geocoding API** for improved accuracy and reliability.

---

## What Changed

**Only one file was modified:** `lib/geocode.ts`

No UI, layout, styles, types, or other files were changed. The function signature and return shape remain identical — callers of `geocodeLocation()` require zero changes.

---

## Before and After

### Before (Nominatim)

```typescript
// API endpoint
const url = `https://nominatim.openstreetmap.org/search?q=${encodedQuery}&format=json&limit=1`;

// Response shape
interface NominatimResult {
  lat: string;       // latitude as a string
  lon: string;       // longitude as a string
  display_name: string;
}

// Parsing
lat: parseFloat(result.lat)
lng: parseFloat(result.lon)
formatted: result.display_name
```

### After (Google)

```typescript
// API endpoint
const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodedQuery}&key=${apiKey}`;

// Response shape
interface GoogleGeocodingResponse {
  status: string;
  results: {
    geometry: {
      location: {
        lat: number;    // latitude as a number
        lng: number;    // longitude as a number
      };
    };
    formatted_address: string;
  }[];
}

// Parsing
lat: result.geometry.location.lat
lng: result.geometry.location.lng
formatted: result.formatted_address
```

---

## Key Differences

| Aspect | Nominatim | Google |
|--------|-----------|--------|
| API key required | No | Yes |
| Coordinates returned as | Strings | Numbers |
| Location name field | `display_name` | `formatted_address` |
| Custom headers required | Yes (`User-Agent`) | No |
| Success check | `data.length > 0` | `data.status === "OK"` |

---

## How the API Key Is Loaded

The Google API key is read from an environment variable:

```typescript
const apiKey = process.env.GOOGLE_GEOCODING_API_KEY;
```

This variable should be set in your `.env.local` file at the project root:

```
GOOGLE_GEOCODING_API_KEY=your_key_here
```

Next.js automatically loads `.env.local` on startup. If the variable is missing, the function throws an error with a clear message.

See [How to – Google API Key.md](How%20to%20–%20Google%20API%20Key.md) for instructions on obtaining a key.

---

## How to Test

1. Make sure your `.env.local` file contains a valid `GOOGLE_GEOCODING_API_KEY`.
2. Start the dev server:
   ```
   npm run dev
   ```
3. Search for a location in the app (e.g., "Portland, OR" or "97201").
4. The app should display nearby results just as before.
5. If something goes wrong, check the terminal for error messages like:
   - `GOOGLE_GEOCODING_API_KEY environment variable is not set` — add the key to `.env.local` and restart.
   - `Geocoding API error: 403` — the API may not be enabled or the key may be restricted incorrectly.

---

## Files Summary

| File | Change |
|------|--------|
| `lib/geocode.ts` | Replaced Nominatim API with Google Geocoding API |
| `docs/How to – Google API Key.md` | New — step-by-step guide to get a Google API key |
| `docs/Geocoding Migration Guide.md` | New — this document |
