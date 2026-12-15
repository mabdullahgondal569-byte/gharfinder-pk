-- GharFinder Pakistan PostgreSQL Schema (Supabase Compatible)

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  phone VARCHAR(40),
  password_hash TEXT NOT NULL,
  role VARCHAR(20) DEFAULT 'member',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS properties (
  id SERIAL PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  city VARCHAR(60) NOT NULL,
  area VARCHAR(100) NOT NULL,
  listing_type VARCHAR(20) NOT NULL CHECK (listing_type IN ('Rent', 'Buy')),
  property_type VARCHAR(40) NOT NULL,
  size_label VARCHAR(40) NOT NULL,
  bedrooms INT NOT NULL,
  bathrooms INT NOT NULL,
  price_pkr BIGINT NOT NULL,
  image_url TEXT NOT NULL,
  seller_name VARCHAR(120) NOT NULL,
  seller_phone VARCHAR(40) NOT NULL,
  seller_whatsapp VARCHAR(40) NOT NULL,
  description TEXT,
  is_verified BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS inquiries (
  id SERIAL PRIMARY KEY,
  property_id INT REFERENCES properties(id) ON DELETE CASCADE,
  buyer_name VARCHAR(120) NOT NULL,
  buyer_phone VARCHAR(40) NOT NULL,
  buyer_email VARCHAR(150),
  message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
