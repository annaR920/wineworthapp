import { config } from "dotenv";
config({ path: ".env.local" });

import { sql } from "@vercel/postgres";

async function checkDatabase() {
  try {
    const result = await sql`SELECT name, city, country FROM locations`;
    console.log(`\nFound ${result.rows.length} locations:\n`);
    console.table(result.rows);
  } catch (error) {
    console.error("Database error:", error);
  }
}

checkDatabase();
