import { config } from "dotenv";
config({ path: ".env.local" });

import { sql } from "@vercel/postgres";

// Add new locations to the database
// Modify this array to add your own locations
const newLocations = [
  // Columbia, SC area (near zip 29229)
  {
    name: "Carolina Wine & Spirits",
    address: "7500 Two Notch Rd",
    city: "Columbia",
    country: "United States",
    latitude: 34.0954,
    longitude: -80.9272,
    locationType: "store",
    hasNaWine: true,
  },
  {
    name: "The Sober Sip",
    address: "123 Main Street",
    city: "Columbia",
    country: "United States",
    latitude: 34.0007,
    longitude: -81.0348,
    locationType: "bar",
    hasNaWine: true,
  },
  {
    name: "Mindful Vines",
    address: "456 Forest Dr",
    city: "Columbia",
    country: "United States",
    latitude: 34.0279,
    longitude: -80.9506,
    locationType: "store",
    hasNaWine: true,
  },
  {
    name: "NA Wine Bar & Kitchen",
    address: "789 Gervais St",
    city: "Columbia",
    country: "United States",
    latitude: 33.9962,
    longitude: -81.0256,
    locationType: "restaurant",
    hasNaWine: true,
  },
];

async function addLocations() {
  console.log("Adding new locations...\n");

  try {
    for (const location of newLocations) {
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
      console.log(`Added: ${location.name} (${location.city})`);
    }

    console.log(`\nSuccessfully added ${newLocations.length} locations!`);
  } catch (error) {
    console.error("Error adding locations:", error);
    process.exit(1);
  }
}

addLocations();
