const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const JWT_SECRET = process.env.JWT_SECRET || 'gharfinder_itu_bsee26a_secret_key';

let pool = null;
if (process.env.DATABASE_URL) {
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 4000
  });
}

// Deterministic realistic generator: 12 Cities x 22 Properties = 264 Properties
const CITIES_DATA = [
  { city: 'Lahore', areas: ['DHA Phase 6', 'Bahria Town', 'Johar Town', 'Gulberg III', 'Wapda Town', 'Model Town', 'Samanabad', 'Lake City'] },
  { city: 'Islamabad', areas: ['F-7 Markaz', 'F-10/3', 'G-11/2', 'E-7', 'DHA Phase 2', 'Bahria Enclave', 'Bani Gala', 'I-8/4'] },
  { city: 'Karachi', areas: ['DHA Phase 8', 'Clifton Block 4', 'PECHS', 'Gulshan-e-Iqbal', 'North Nazimabad', 'Bahria Town Karachi', 'Malir Cantt'] },
  { city: 'Rawalpindi', areas: ['Bahria Town Phase 7', 'Chaklala Scheme III', 'Satellite Town', 'Askari 14', 'DHA Phase 1', 'Adiala Road'] },
  { city: 'Faisalabad', areas: ['Canal Road', 'Susan Road', 'Peoples Colony No. 1', 'Wapda City', 'FDA City', 'Eden Valley'] },
  { city: 'Multan', areas: ['DHA Multan', 'Cantt', 'Buch Executive Villas', 'Wapda Town Phase 1', 'Gulgasht Colony', 'Model Town'] },
  { city: 'Peshawar', areas: ['Hayatabad Phase 3', 'University Town', 'DHA Peshawar', 'Warsak Road', 'Cantt', 'Regi Model Town'] },
  { city: 'Sialkot', areas: ['Cantt', 'Citi Housing', 'Defence Homes', 'Paris Road', 'Kashmir Road', 'Sambrial Road'] },
  { city: 'Gujranwala', areas: ['Master City', 'Citi Housing', 'DC Colony', 'Cantt', 'Wapda Town', 'Satellite Town'] },
  { city: 'Quetta', areas: ['Jinnah Town', 'Cantt', 'Samungli Road', 'Zarghoon Road', 'Model Town', 'Chiltan Housing'] },
  { city: 'Bahawalpur', areas: ['DHA Bahawalpur', 'Model Town A', 'Satellite Town', 'Cantt', 'University Road', 'Shadab Colony'] },
  { city: 'Abbottabad', areas: ['Mandian', 'Jinnahabad', 'PMA Road', 'Supply Bazaar', 'Habibullah Colony', 'Mirpur'] }
];

const HOUSE_IMAGES = [
  'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1605276374104-dee2a0ed3cd6?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1583608205776-bfd35f0d9f83?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1598228723793-52759bba239c?auto=format&fit=crop&w=900&q=80'
];

const SELLERS = [
  { name: 'Usman Tariq Estates', phone: '+92 300 4128901' },
  { name: 'Hamza & Co. Realtors', phone: '+92 321 8451120' },
  { name: 'Zainab Properties', phone: '+92 333 5190842' },
  { name: 'Bilal Ahmed (Owner)', phone: '+92 301 7742910' },
  { name: 'Al-Makkah Associates', phone: '+92 345 6092341' },
  { name: 'Kamran Malik (Owner)', phone: '+92 312 4908812' },
  { name: 'Rana Associates & Builders', phone: '+92 302 9912345' },
  { name: 'Ayesha Siddiqui (Owner)', phone: '+92 334 4019283' }
];

const CONFIGS = [
  { size: '5 Marla', beds: 3, baths: 3, type: 'Modern House', rentBase: 55000, buyBase: 16500000 },
  { size: '10 Marla', beds: 4, baths: 5, type: 'Designer Villa', rentBase: 115000, buyBase: 34500000 },
  { size: '1 Kanal', beds: 5, baths: 6, type: 'Luxury Bungalow', rentBase: 240000, buyBase: 72000000 },
  { size: '3 Marla', beds: 2, baths: 2, type: 'Family Portion', rentBase: 32000, buyBase: 9800000 },
  { size: '7 Marla', beds: 3, baths: 4, type: 'Corner House', rentBase: 82000, buyBase: 24000000 },
  { size: '2 Bed Luxury', beds: 2, baths: 2, type: 'Apartment', rentBase: 65000, buyBase: 18500000 }
];

function buildInitialCatalog() {
  const list = [];
  let idCounter = 1;
  CITIES_DATA.forEach((cObj, cIdx) => {
    for (let i = 0; i < 22; i++) {
      const area = cObj.areas[i % cObj.areas.length];
      const cfg = CONFIGS[(i + cIdx) % CONFIGS.length];
      const isRent = i % 3 !== 2;
      const listingType = isRent ? 'Rent' : 'Buy';
      const seller = SELLERS[(idCounter + i) % SELLERS.length];
      const img = HOUSE_IMAGES[(idCounter + cIdx) % HOUSE_IMAGES.length];

      const cityMultiplier = ['Islamabad', 'Lahore', 'Karachi'].includes(cObj.city) ? 1.2 : 0.95;
      const variance = 1 + ((i % 5) - 2) * 0.06;
      const rawPrice = isRent ? cfg.rentBase : cfg.buyBase;
      const price = Math.round((rawPrice * cityMultiplier * variance) / 1000) * 1000;

      const badgeTag = i % 4 === 0 ? 'Brand New ' : i % 4 === 1 ? 'Prime Location ' : i % 4 === 2 ? 'Furnished ' : '';

      list.push({
        id: idCounter++,
        title: `${badgeTag}${cfg.size} ${cfg.type} in ${area}`,
        city: cObj.city,
        area,
        listing_type: listingType,
        property_type: cfg.type,
        size_label: cfg.size,
        bedrooms: cfg.beds,
        bathrooms: cfg.baths,
        price_pkr: price,
        image_url: img,
        seller_name: seller.name,
        seller_phone: seller.phone,
        seller_whatsapp: seller.phone.replace(/[^0-9]/g, ''),
        owner_email: null,
        status: 'Active',
        description: `Well-maintained ${cfg.size} ${cfg.type.toLowerCase()} situated in ${area}, ${cObj.city}. Features ${cfg.beds} spacious bedrooms with attached tiled baths, modern kitchen, car porch, and 24/7 security.`,
        is_verified: true
      });
    }
  });
  return list;
}

let inMemoryProperties = buildInitialCatalog();
let inMemoryUsers = [];
let inMemoryInquiries = [];

app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    project: 'GharFinder Pakistan - House Rental & Real Estate Marketplace',
    authors: ['M. Ibrahim (BSEE-26A)'],
    totalProperties: inMemoryProperties.length,
    citiesCovered: CITIES_DATA.length
  });
});

app.get('/api/cities', (req, res) => {
  const summary = CITIES_DATA.map(c => ({
    city: c.city,
    count: inMemoryProperties.filter(p => p.city === c.city).length
  }));
  res.json(summary);
});

app.get('/api/properties', async (req, res) => {
  const { city, listing_type, max_price, beds, search, owner_email } = req.query;
  let results = [...inMemoryProperties];

  if (owner_email) {
    results = results.filter(p => (p.owner_email || '').toLowerCase() === owner_email.toLowerCase());
    return res.json(results);
  }
  if (city && city !== 'All') {
    results = results.filter(p => p.city.toLowerCase() === city.toLowerCase());
  }
  if (listing_type && listing_type !== 'All') {
    results = results.filter(p => p.listing_type.toLowerCase() === listing_type.toLowerCase());
  }
  if (max_price && Number(max_price) > 0) {
    results = results.filter(p => Number(p.price_pkr) <= Number(max_price));
  }
  if (beds && Number(beds) > 0) {
    results = results.filter(p => Number(p.bedrooms) >= Number(beds));
  }
  if (search && search.trim() !== '') {
    const q = search.toLowerCase().trim();
    results = results.filter(p =>
      p.title.toLowerCase().includes(q) ||
      p.area.toLowerCase().includes(q) ||
      p.city.toLowerCase().includes(q)
    );
  }

  res.json(results);
});

// Seller posts a new house listing
app.post('/api/properties', async (req, res) => {
  const {
    title, city, area, listing_type, property_type,
    size_label, bedrooms, bathrooms, price_pkr,
    image_url, seller_name, seller_phone, description, owner_email
  } = req.body;

  if (!title || !city || !area || !price_pkr || !seller_name || !seller_phone) {
    return res.status(400).json({ error: 'Please fill in all required property and seller contact fields.' });
  }

  const cleanPhone = seller_phone.trim();
  const newProp = {
    id: inMemoryProperties.length + 1,
    title: title.trim(),
    city: city.trim(),
    area: area.trim(),
    listing_type: listing_type === 'Buy' ? 'Buy' : 'Rent',
    property_type: property_type || 'Modern House',
    size_label: size_label || '5 Marla',
    bedrooms: Number(bedrooms) || 3,
    bathrooms: Number(bathrooms) || 3,
    price_pkr: Number(price_pkr),
    image_url: (image_url && image_url.startsWith('http'))
      ? image_url.trim()
      : HOUSE_IMAGES[inMemoryProperties.length % HOUSE_IMAGES.length],
    seller_name: seller_name.trim(),
    seller_phone: cleanPhone,
    seller_whatsapp: cleanPhone.replace(/[^0-9]/g, '') || '923001234567',
    owner_email: owner_email ? owner_email.trim().toLowerCase() : 'guest',
    status: 'Active',
    description: description || `Newly listed ${size_label || '5 Marla'} property in ${area}, ${city}. Contact seller directly for visit.`,
    is_verified: true
  };

  inMemoryProperties.unshift(newProp);

  if (pool) {
    try {
      await pool.query(
        `INSERT INTO properties (title, city, area, listing_type, property_type, size_label, bedrooms, bathrooms, price_pkr, image_url, seller_name, seller_phone, seller_whatsapp, description)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
        [newProp.title, newProp.city, newProp.area, newProp.listing_type, newProp.property_type, newProp.size_label, newProp.bedrooms, newProp.bathrooms, newProp.price_pkr, newProp.image_url, newProp.seller_name, newProp.seller_phone, newProp.seller_whatsapp, newProp.description]
      );
    } catch (e) { /* fallback already updated */ }
  }

  res.status(201).json(newProp);
});

// Update property status (Active / Pending / Rented / Sold)
app.patch('/api/properties/:id/status', (req, res) => {
  const prop = inMemoryProperties.find(p => p.id === Number(req.params.id));
  if (!prop) return res.status(404).json({ error: 'Property not found.' });

  const allowed = ['Active', 'Pending', 'Rented', 'Sold'];
  const nextStatus = allowed.includes(req.body.status) ? req.body.status : 'Active';
  prop.status = nextStatus;
  res.json(prop);
});

// Delete a user posting
app.delete('/api/properties/:id', (req, res) => {
  const idx = inMemoryProperties.findIndex(p => p.id === Number(req.params.id));
  if (idx === -1) return res.status(404).json({ error: 'Property not found.' });
  const removed = inMemoryProperties.splice(idx, 1)[0];
  res.json({ success: true, removedId: removed.id });
});

app.post('/api/inquiries', async (req, res) => {
  const { property_id, buyer_name, buyer_phone, buyer_email, message } = req.body;
  if (!property_id || !buyer_name || !buyer_phone) {
    return res.status(400).json({ error: 'Buyer name and phone number are required.' });
  }

  const prop = inMemoryProperties.find(p => p.id === Number(property_id));
  const record = {
    id: inMemoryInquiries.length + 1,
    property_id: Number(property_id),
    property_title: prop ? prop.title : 'Property Listing',
    seller_name: prop ? prop.seller_name : 'Seller',
    seller_phone: prop ? prop.seller_phone : '',
    buyer_name: buyer_name.trim(),
    buyer_phone: buyer_phone.trim(),
    buyer_email: buyer_email || '',
    message: message || 'Interested in scheduling a visit.',
    created_at: new Date().toISOString()
  };

  inMemoryInquiries.unshift(record);
  res.status(201).json({ success: true, inquiry: record });
});

app.get('/api/inquiries', (req, res) => {
  res.json(inMemoryInquiries);
});

app.post('/api/auth/register', async (req, res) => {
  const { fullName, email, phone, password } = req.body;
  if (!fullName || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }
  const exists = inMemoryUsers.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (exists) return res.status(409).json({ error: 'Account already exists with this email.' });

  const hash = await bcrypt.hash(password, 10);
  const user = { id: inMemoryUsers.length + 1, full_name: fullName, email, phone: phone || '', password_hash: hash };
  inMemoryUsers.push(user);

  const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '24h' });
  res.status(201).json({ token, user: { id: user.id, full_name: user.full_name, email: user.email, phone: user.phone } });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const user = inMemoryUsers.find(u => u.email.toLowerCase() === (email || '').toLowerCase());
  if (!user) return res.status(401).json({ error: 'Invalid email or password.' });

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) return res.status(401).json({ error: 'Invalid email or password.' });

  const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '24h' });
  res.json({ token, user: { id: user.id, full_name: user.full_name, email: user.email, phone: user.phone } });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`GharFinder server running on port ${PORT}`));
}

module.exports = app;
