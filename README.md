# WineWorth

A location-based search app to find nearby places that sell non-alcoholic wine.

## Features

- Search by zip code, city, or city + country
- Toggle between 5 or 10 mile search radius
- View results sorted by distance
- Mobile-friendly responsive design

## Tech Stack

- **Framework:** Next.js 14+ (App Router, TypeScript)
- **Styling:** Tailwind CSS
- **Database:** Vercel Postgres
- **Geocoding:** Nominatim (OpenStreetMap) - free, no API key required
- **Deployment:** Vercel

## Getting Started

### Prerequisites

- Node.js 18+
- npm
- Vercel account (for Postgres database)

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd wineworth
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:

   Copy `.env.local` and fill in your values:
   ```env
   # Vercel Postgres (from Vercel dashboard)
   POSTGRES_URL=your_postgres_url
   ```

   Note: Geocoding uses Nominatim (OpenStreetMap) which requires no API key.

4. Set up the database:

   Connect a Vercel Postgres database to your project, then run:
   ```bash
   npm run db:seed
   ```

5. Start the development server:
   ```bash
   npm run dev
   ```

6. Open [http://localhost:3000](http://localhost:3000) in your browser.

## API Endpoints

### GET /api/search

Search for locations with non-alcoholic wine.

**Query Parameters:**
- `location` (required): User input (zip, city, city+country)
- `radius` (optional): `5` or `10` miles (default: 10)

**Example:**
```
GET /api/search?location=Brooklyn&radius=5
```

**Response:**
```json
{
  "results": [
    {
      "id": 1,
      "name": "Wine & Spirits Shop",
      "city": "Brooklyn",
      "country": "United States",
      "distance": 2.3,
      "locationType": "store",
      "hasNaWine": true
    }
  ],
  "searchedLocation": {
    "lat": 40.6782,
    "lng": -73.9442,
    "formatted": "Brooklyn, NY, USA"
  },
  "count": 1
}
```

## Deployment

### Deploy to Vercel

1. Push your code to GitHub
2. Import the project in Vercel
3. Add a Postgres database from the Vercel dashboard
4. Deploy

The Postgres connection strings are automatically added when you connect a database. No additional API keys are required - geocoding uses the free Nominatim service.

## Project Structure

```
wineworth/
├── app/
│   ├── api/search/route.ts    # Search API endpoint
│   ├── page.tsx               # Home page
│   ├── layout.tsx             # Root layout
│   └── globals.css            # Global styles
├── components/
│   ├── SearchForm.tsx         # Search input + radius toggle
│   ├── ResultsList.tsx        # Results container
│   └── ResultCard.tsx         # Individual result card
├── lib/
│   ├── db.ts                  # Database queries
│   ├── geocode.ts             # Nominatim (OpenStreetMap) geocoding
│   └── haversine.ts           # Distance calculation
├── types/
│   └── index.ts               # TypeScript types
└── scripts/
    ├── schema.sql             # Database schema
    └── seed.ts                # Seed script
```

## License

MIT
