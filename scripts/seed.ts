import { config } from "dotenv";
config({ path: ".env.local" });

import { sql } from "@vercel/postgres";

// Sample locations for testing
// These include a mix of stores, bars, and restaurants across different areas
const sampleLocations = [
  {
    name: "The Sober Grape",
    address: "123 Main Street",
    city: "Brooklyn",
    country: "United States",
    latitude: 40.6892,
    longitude: -73.9442,
    locationType: "store",
    hasNaWine: true,
  },
  {
    name: "Wine & Spirits Emporium",
    address: "456 Atlantic Ave",
    city: "Brooklyn",
    country: "United States",
    latitude: 40.6851,
    longitude: -73.979,
    locationType: "store",
    hasNaWine: true,
  },
  {
    name: "Mindful Sips Bar",
    address: "789 Smith Street",
    city: "Brooklyn",
    country: "United States",
    latitude: 40.6782,
    longitude: -73.9934,
    locationType: "bar",
    hasNaWine: true,
  },
  {
    name: "Clean Wine Co",
    address: "321 Broadway",
    city: "New York",
    country: "United States",
    latitude: 40.7128,
    longitude: -74.006,
    locationType: "store",
    hasNaWine: true,
  },
  {
    name: "The Zero Proof",
    address: "555 W 42nd St",
    city: "New York",
    country: "United States",
    latitude: 40.758,
    longitude: -73.9855,
    locationType: "bar",
    hasNaWine: true,
  },
  {
    name: "Vino Libero",
    address: "100 Mulberry Street",
    city: "New York",
    country: "United States",
    latitude: 40.7188,
    longitude: -73.9965,
    locationType: "restaurant",
    hasNaWine: true,
  },
  {
    name: "Dry Drinks London",
    address: "45 Borough High St",
    city: "London",
    country: "United Kingdom",
    latitude: 51.5045,
    longitude: -0.0865,
    locationType: "store",
    hasNaWine: true,
  },
  {
    name: "The Temperance Bar",
    address: "22 Shoreditch High St",
    city: "London",
    country: "United Kingdom",
    latitude: 51.5235,
    longitude: -0.0779,
    locationType: "bar",
    hasNaWine: true,
  },
  {
    name: "Sans Alcool",
    address: "15 Rue de Rivoli",
    city: "Paris",
    country: "France",
    latitude: 48.8566,
    longitude: 2.3522,
    locationType: "store",
    hasNaWine: true,
  },
  {
    name: "Nolo Wine Bar",
    address: "8 Marienplatz",
    city: "Munich",
    country: "Germany",
    latitude: 48.1374,
    longitude: 11.5755,
    locationType: "bar",
    hasNaWine: true,
  },
];

async function seed() {
  console.log("Starting database seed...");

  try {
    // Drop existing table and recreate
    await sql`DROP TABLE IF EXISTS locations`;

    await sql`
      CREATE TABLE locations (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        address TEXT,
        city VARCHAR(100),
        country VARCHAR(100) NOT NULL,
        latitude DECIMAL(10, 8) NOT NULL,
        longitude DECIMAL(11, 8) NOT NULL,
        location_type VARCHAR(50),
        has_na_wine BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `;

    await sql`CREATE INDEX idx_locations_coords ON locations(latitude, longitude)`;
    await sql`CREATE INDEX idx_locations_has_na_wine ON locations(has_na_wine)`;

    console.log("Table created successfully");

    // Insert sample data
    for (const location of sampleLocations) {
      await sql`
        INSERT INTO locations (name, address, city, country, latitude, longitude, location_type, has_na_wine)
        VALUES (
          ${location.name},
          ${location.address},
          ${location.city},
          ${location.country},
          ${location.latitude},
          ${location.longitude},
          ${location.locationType},
          ${location.hasNaWine}
        )
      `;
    }

    console.log(`Inserted ${sampleLocations.length} sample locations`);
    console.log("Database seeded successfully!");
  } catch (error) {
    console.error("Error seeding database:", error);
    process.exit(1);
  }
}

seed();
