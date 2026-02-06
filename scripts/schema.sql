-- WineWorth Database Schema

-- Drop table if exists (for fresh start)
DROP TABLE IF EXISTS locations;

-- Create locations table
CREATE TABLE locations (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  address TEXT,
  city VARCHAR(100),
  country VARCHAR(100) NOT NULL,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  location_type VARCHAR(50),  -- 'store', 'bar', 'restaurant'
  has_na_wine BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Create index for efficient geo queries
CREATE INDEX idx_locations_coords ON locations(latitude, longitude);

-- Create index for filtering by NA wine availability
CREATE INDEX idx_locations_has_na_wine ON locations(has_na_wine);
