import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STORE_PATH = path.join(__dirname, 'messes-store.json');
const SESSIONS_PATH = path.join(__dirname, 'whatsapp-sessions.json');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

const EARTH_RADIUS_KM = 6371;
const toRad = (d) => (d * Math.PI) / 180;

function haversineKm(a, b) {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function readJsonSafe(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch {
    return fallback;
  }
}

function writeJsonSafe(filePath, data) {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch {
    // ignore write errors in read-only environments
  }
}

// Seeded baseline synced with src/data/messes.ts
const BASE_MESSES = [
  {
    id: 'annapurna-home-kitchen',
    name: 'Annapurna Home Kitchen',
    area: 'Kalamboli, Sector 1E',
    coordinates: { lat: 19.0382, lng: 73.1048 },
    whatsappNumber: '919820411220',
    rating: 4.8,
    pricePerMeal: 95,
    isOpenNow: true,
    diet: 'veg',
    dishKeywords:
      'veg thali matar paneer bhakri baingan bhartha pithla dal tadka roti bhaji chapati bhaji aloo gobi',
    lunchTiming: '12:00 PM – 3:00 PM',
    dinnerTiming: '7:30 PM – 10:15 PM',
    updatedAgo: 'updated 8 min ago',
  },
  {
    id: 'aai-khanaval',
    name: 'Aai Khanaval & Tiffin',
    area: 'Kamothe, Sector 7',
    coordinates: { lat: 19.0218, lng: 73.0912 },
    whatsappNumber: '919819223344',
    rating: 4.7,
    pricePerMeal: 110,
    isOpenNow: true,
    diet: 'both',
    dishKeywords:
      'chicken thali malvani chicken rassa surmai fish thali bharli vangi roti bhaji dal tadka',
    lunchTiming: '12:15 PM – 3:15 PM',
    dinnerTiming: '7:45 PM – 10:30 PM',
    updatedAgo: 'updated 14 min ago',
  },
  {
    id: 'vidyarthi-bhojanalaya',
    name: 'Vidyarthi Bhojanalaya',
    area: 'Kalamboli, Steel Market Rd',
    coordinates: { lat: 19.0429, lng: 73.1112 },
    whatsappNumber: '919769881122',
    rating: 4.5,
    pricePerMeal: 75,
    isOpenNow: true,
    diet: 'veg',
    dishKeywords:
      'veg thali chole masala veg kolhapuri palak paneer dal tadka roti bhaji chapati bhaji',
    lunchTiming: '11:45 AM – 2:45 PM',
    dinnerTiming: '7:15 PM – 10:00 PM',
    updatedAgo: 'updated 22 min ago',
  },
  {
    id: 'saffron-dabba-co',
    name: 'Saffron Dabba Co.',
    area: 'Kharghar, Sector 12',
    coordinates: { lat: 19.0485, lng: 73.0684 },
    whatsappNumber: '919820776655',
    rating: 4.9,
    pricePerMeal: 125,
    isOpenNow: true,
    diet: 'veg',
    dishKeywords:
      'veg thali quinoa khichdi kadhi methi malai matar moong dal palak roti bhaji',
    lunchTiming: '12:00 PM – 3:00 PM',
    dinnerTiming: 'Lunch Tiffin Only',
    updatedAgo: 'updated 5 min ago',
  },
  {
    id: 'panvel-spice-mess',
    name: 'Panvel Spice & Curry',
    area: 'New Panvel, Sector 5',
    coordinates: { lat: 18.9945, lng: 73.1195 },
    whatsappNumber: '919833554411',
    rating: 4.6,
    pricePerMeal: 115,
    isOpenNow: true,
    diet: 'both',
    dishKeywords:
      'egg thali egg curry chicken biryani dum biryani chicken thali paneer bhurji dal tadka',
    lunchTiming: '12:00 PM – 3:30 PM',
    dinnerTiming: '7:30 PM – 11:00 PM',
    updatedAgo: 'updated 18 min ago',
  },
  {
    id: 'mauli-poli-bhaji',
    name: 'Mauli Poli Bhaji Kendra',
    area: 'Kamothe, Sector 19',
    coordinates: { lat: 19.0155, lng: 73.0815 },
    whatsappNumber: '919821339900',
    rating: 4.7,
    pricePerMeal: 85,
    isOpenNow: true,
    diet: 'veg',
    dishKeywords:
      'veg thali roti bhaji chapati bhaji poli bhaji batata bhaji varan bhaat puran poli zunka',
    lunchTiming: '11:30 AM – 2:30 PM',
    dinnerTiming: '7:00 PM – 9:45 PM',
    updatedAgo: 'updated 31 min ago',
  },
  {
    id: 'campus-plates-kharghar',
    name: 'Campus Plates Mess',
    area: 'Kharghar, Sector 7',
    coordinates: { lat: 19.0312, lng: 73.0598 },
    whatsappNumber: '919920114477',
    rating: 4.4,
    pricePerMeal: 80,
    isOpenNow: false,
    diet: 'both',
    dishKeywords:
      'butter chicken chicken thali kadai paneer bhindi veg thali roti bhaji',
    lunchTiming: '12:00 PM – 2:30 PM',
    dinnerTiming: '7:30 PM – 10:00 PM',
    updatedAgo: 'updated 45 min ago',
  },
  {
    id: 'swad-gharguti-kalamboli',
    name: 'Swad Gharguti Khanaval',
    area: 'Kalamboli, Sector 11',
    coordinates: { lat: 19.0318, lng: 73.1128 },
    whatsappNumber: '919867442288',
    rating: 4.9,
    pricePerMeal: 100,
    isOpenNow: true,
    diet: 'veg',
    dishKeywords:
      'veg thali kaju masala jeera rice shev bhaji bajra bhakri tondli batata roti bhaji',
    lunchTiming: '12:15 PM – 2:45 PM',
    dinnerTiming: '7:30 PM – 9:45 PM',
    updatedAgo: 'updated 10 min ago',
  },
  {
    id: 'coastal-spice-panvel',
    name: 'Coastal Spice Mess',
    area: 'Panvel, Takka Colony',
    coordinates: { lat: 18.9882, lng: 73.1121 },
    whatsappNumber: '919820998811',
    rating: 4.5,
    pricePerMeal: 120,
    isOpenNow: true,
    diet: 'non-veg',
    dishKeywords:
      'fish thali bangda curry mutton thali mutton sukka prawns chicken thali',
    lunchTiming: '12:00 PM – 3:30 PM',
    dinnerTiming: '7:30 PM – 10:30 PM',
    updatedAgo: 'updated 26 min ago',
  },
];

const DISH_ALIASES = {
  'roti bhaji': ['roti', 'chapati', 'bhaji', 'poli', 'bhakri', 'phulka'],
  'chapati bhaji': ['chapati', 'roti', 'bhaji', 'poli', 'phulka'],
  'chicken thali': ['chicken', 'malvani', 'rassa', 'biryani'],
  'egg thali': ['egg'],
  'mutton thali': ['mutton'],
  'fish thali': ['fish', 'surmai', 'bangda', 'prawns'],
  'veg thali': ['paneer', 'dal', 'aloo', 'chole', 'rajma', 'khichdi', 'bhaji'],
};

function expandQueryTokens(query) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  for (const [phrase, aliases] of Object.entries(DISH_ALIASES)) {
    if (q.includes(phrase)) return [q, ...aliases];
  }
  const words = q.split(/\s+/).filter((w) => w.length >= 2 && w !== 'thali');
  return words.length > 0 ? [q, ...words] : [q];
}

function getMessOverrides() {
  return readJsonSafe(STORE_PATH, {});
}

function getMergedMesses() {
  const overrides = getMessOverrides();
  return BASE_MESSES.map((m) => ({
    ...m,
    ...(overrides[m.id] || {}),
  }));
}

function normalizeMenusImages(menus) {
  if (!menus || typeof menus !== 'object') return menus;
  const out = {};
  for (const [day, slots] of Object.entries(menus)) {
    if (!slots || typeof slots !== 'object') continue;
    out[day] = {
      lunch: Array.isArray(slots.lunch)
        ? slots.lunch.map((item) => {
            const img = item.imageUrl || item.image || '';
            return { ...item, image: img, imageUrl: img };
          })
        : [],
      dinner: Array.isArray(slots.dinner)
        ? slots.dinner.map((item) => {
            const img = item.imageUrl || item.image || '';
            return { ...item, image: img, imageUrl: img };
          })
        : [],
    };
  }
  return out;
}

function extractDishKeywordsFromMenus(menus, existingKeywords = '') {
  if (!menus || typeof menus !== 'object') return existingKeywords;
  const names = new Set();
  for (const slots of Object.values(menus)) {
    if (!slots || typeof slots !== 'object') continue;
    for (const item of [...(slots.lunch || []), ...(slots.dinner || [])]) {
      if (item?.name) names.add(String(item.name).toLowerCase());
    }
  }
  const combined = `${existingKeywords} ${Array.from(names).join(' ')}`.trim();
  return combined;
}

function getTodayKey() {
  const map = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  return map[new Date().getDay()] || 'mon';
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,PUT,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
  });
}

export async function handleApiRequest(req, res, next) {
  const urlStr = req.url || '';
  if (!urlStr.startsWith('/api/v1/')) {
    if (next) next();
    return;
  }

  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {});
    return;
  }

  const parsed = new URL(urlStr, 'http://localhost');
  const pathname = parsed.pathname;

  // 0. Dish image upload & static serving
  if (req.method === 'POST' && pathname === '/api/v1/uploads/dish-image') {
    const body = await readBody(req);
    const dataUrl = String(body.dataUrl || '');
    const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/i);
    if (!match) {
      sendJson(res, 400, { ok: false, error: 'Invalid image dataUrl' });
      return;
    }

    const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
    const fileName = `dish-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    try {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      fs.writeFileSync(
        path.join(UPLOADS_DIR, fileName),
        Buffer.from(match[2], 'base64')
      );
      sendJson(res, 201, {
        ok: true,
        imageUrl: `/api/v1/uploads/${fileName}`,
      });
    } catch {
      // Fallback: return the compressed dataUrl if filesystem is read-only
      sendJson(res, 200, { ok: true, imageUrl: dataUrl });
    }
    return;
  }

  if (req.method === 'GET' && pathname.startsWith('/api/v1/uploads/')) {
    const rawName = path.basename(pathname.replace('/api/v1/uploads/', ''));
    const safeName = rawName.replace(/[^a-zA-Z0-9._-]/g, '');
    const targetPath = path.join(UPLOADS_DIR, safeName);
    if (!safeName || !fs.existsSync(targetPath)) {
      sendJson(res, 404, { ok: false, error: 'Image not found' });
      return;
    }
    const ext = path.extname(safeName).toLowerCase();
    const mime =
      ext === '.png'
        ? 'image/png'
        : ext === '.webp'
        ? 'image/webp'
        : ext === '.gif'
        ? 'image/gif'
        : 'image/jpeg';
    res.statusCode = 200;
    res.setHeader('Content-Type', mime);
    res.setHeader('Cache-Control', 'public, max-age=31536000');
    res.end(fs.readFileSync(targetPath));
    return;
  }

  // 1. GET /api/v1/messes/nearby?lat=&lng=&radiusKm=
  if (req.method === 'GET' && pathname === '/api/v1/messes/nearby') {
    const lat = Number(parsed.searchParams.get('lat') || 19.0355);
    const lng = Number(parsed.searchParams.get('lng') || 73.1025);
    const rawRadius =
      parsed.searchParams.get('radiusKm') ||
      parsed.searchParams.get('radius') ||
      '10';
    const radius = Math.min(Math.max(Number(rawRadius), 1), 10);

    const messes = getMergedMesses()
      .map((m) => ({
        ...m,
        distanceKm: Number(haversineKm({ lat, lng }, m.coordinates).toFixed(2)),
      }))
      .filter((m) => m.distanceKm <= radius)
      .sort((a, b) => a.distanceKm - b.distanceKm);

    sendJson(res, 200, {
      ok: true,
      center: { lat, lng },
      radiusKm: radius,
      count: messes.length,
      messes,
    });
    return;
  }

  // 1b. GET /api/v1/messes/search?query=chicken+thali&lat=&lng=&radiusKm=10
  if (req.method === 'GET' && pathname === '/api/v1/messes/search') {
    const query = (parsed.searchParams.get('query') || '').trim().toLowerCase();
    const lat = Number(parsed.searchParams.get('lat') || 19.0355);
    const lng = Number(parsed.searchParams.get('lng') || 73.1025);
    const rawRadius =
      parsed.searchParams.get('radiusKm') ||
      parsed.searchParams.get('radius') ||
      '10';
    const radius = Math.min(Math.max(Number(rawRadius), 1), 10);

    const nearby = getMergedMesses()
      .map((m) => ({
        ...m,
        distanceKm: Number(haversineKm({ lat, lng }, m.coordinates).toFixed(2)),
      }))
      .filter((m) => m.distanceKm <= radius);

    const tokens = expandQueryTokens(query);

    const matched = nearby
      .map((m) => {
        if (!query) return { mess: m, exactDishMatch: false };
        const dishText = `${m.dishKeywords || ''} ${
          m.menus ? JSON.stringify(m.menus) : ''
        }`.toLowerCase();
        const metaText = `${m.name} ${m.area} ${m.diet || ''}`.toLowerCase();
        const exactDishMatch = tokens.some((t) => dishText.includes(t));
        const metaMatch = tokens.some((t) => metaText.includes(t));
        if (!exactDishMatch && !metaMatch) return null;
        return { mess: m, exactDishMatch };
      })
      .filter(Boolean)
      .sort((a, b) => {
        if (a.exactDishMatch !== b.exactDishMatch) {
          return a.exactDishMatch ? -1 : 1;
        }
        return (
          a.mess.distanceKm - b.mess.distanceKm ||
          b.mess.rating - a.mess.rating ||
          a.mess.pricePerMeal - b.mess.pricePerMeal
        );
      })
      .map((entry) => entry.mess);

    sendJson(res, 200, {
      ok: true,
      query,
      center: { lat, lng },
      radiusKm: radius,
      count: matched.length,
      messes: matched,
    });
    return;
  }

  // 2. GET or PUT /api/v1/messes/:id/menu
  const menuMatch = pathname.match(/^\/api\/v1\/messes\/([^/]+)\/menu$/);
  if (menuMatch) {
    const messId = decodeURIComponent(menuMatch[1]);
    const messes = getMergedMesses();
    const existing = messes.find((m) => m.id === messId);

    if (!existing) {
      sendJson(res, 404, { ok: false, error: 'Mess not found' });
      return;
    }

    if (req.method === 'GET') {
      sendJson(res, 200, { ok: true, mess: existing });
      return;
    }

    if (req.method === 'PUT') {
      const body = await readBody(req);
      const overrides = getMessOverrides();
      const normalizedMenus = body.menus
        ? normalizeMenusImages(body.menus)
        : undefined;
      const updated = {
        ...(overrides[messId] || {}),
        ...(typeof body.isOpenNow === 'boolean'
          ? { isOpenNow: body.isOpenNow }
          : {}),
        ...(typeof body.lunchTiming === 'string'
          ? { lunchTiming: body.lunchTiming }
          : {}),
        ...(typeof body.dinnerTiming === 'string'
          ? { dinnerTiming: body.dinnerTiming }
          : {}),
        ...(typeof body.pricePerMeal === 'number'
          ? { pricePerMeal: body.pricePerMeal }
          : {}),
        ...(normalizedMenus
          ? {
              menus: normalizedMenus,
              dishKeywords: extractDishKeywordsFromMenus(
                normalizedMenus,
                existing.dishKeywords
              ),
            }
          : {}),
        ...(body.weeklySchedule ? { weeklySchedule: body.weeklySchedule } : {}),
        updatedAgo: 'Updated just now',
        updatedAt: new Date().toISOString(),
      };
      overrides[messId] = updated;
      writeJsonSafe(STORE_PATH, overrides);

      sendJson(res, 200, {
        ok: true,
        mess: { ...existing, ...updated },
      });
      return;
    }
  }

  // 2b. PUT /api/v1/messes/:id/schedule
  const scheduleMatch = pathname.match(
    /^\/api\/v1\/messes\/([^/]+)\/schedule$/
  );
  if (scheduleMatch) {
    const messId = decodeURIComponent(scheduleMatch[1]);
    const messes = getMergedMesses();
    const existing = messes.find((m) => m.id === messId);

    if (!existing) {
      sendJson(res, 404, { ok: false, error: 'Mess not found' });
      return;
    }

    if (req.method === 'PUT') {
      const body = await readBody(req);
      const overrides = getMessOverrides();
      const updated = {
        ...(overrides[messId] || {}),
        ...(typeof body.isOpenNow === 'boolean'
          ? { isOpenNow: body.isOpenNow }
          : {}),
        ...(body.weeklySchedule ? { weeklySchedule: body.weeklySchedule } : {}),
        updatedAgo: 'Updated just now',
        updatedAt: new Date().toISOString(),
      };
      overrides[messId] = updated;
      writeJsonSafe(STORE_PATH, overrides);

      sendJson(res, 200, {
        ok: true,
        mess: { ...existing, ...updated },
      });
      return;
    }
  }

  // 3. GET or POST /api/v1/whatsapp/session (n8n 1-5 WhatsApp workflow)
  if (pathname === '/api/v1/whatsapp/session') {
    const sessions = readJsonSafe(SESSIONS_PATH, []);

    if (req.method === 'GET') {
      sendJson(res, 200, { ok: true, count: sessions.length, sessions });
      return;
    }

    if (req.method === 'POST') {
      const body = await readBody(req);
      const choice = String(body.choice || '').trim();
      const travelMode = String(body.travelMode || 'driving').trim();
      const mess = body.messId
        ? getMergedMesses().find((m) => m.id === body.messId) || null
        : null;

      let n8nReply = null;
      if (choice === '5') {
        n8nReply =
          'Send a dish name (e.g. chicken thali, veg thali, roti bhaji) or share a new location pin to find messes within 10 km.';
      } else if (mess && choice) {
        const todaySlotItems = (slot) => {
          const list = mess.menus?.[getTodayKey()]?.[slot];
          if (Array.isArray(list) && list.length > 0) {
            return list.map((d) => `${d.name} (₹${d.price})`).join(', ');
          }
          return mess.dishKeywords;
        };

        if (choice === '1') {
          n8nReply = `*${mess.name}* — Today's Lunch Menu (₹${mess.pricePerMeal}/meal)\nTimings: ${mess.lunchTiming}\nItems: ${todaySlotItems('lunch')}`;
        } else if (choice === '2') {
          n8nReply = `*${mess.name}* — Today's Dinner Menu (₹${mess.pricePerMeal}/meal)\nTimings: ${mess.dinnerTiming}\nItems: ${todaySlotItems('dinner')}`;
        } else if (choice === '3') {
          n8nReply = `Owner Contact (${mess.name}):\nWhatsApp: https://wa.me/${mess.whatsappNumber}\nPhone: +${mess.whatsappNumber}`;
        } else if (choice === '4') {
          const baseDir = `https://www.google.com/maps/dir/?api=1&destination=${mess.coordinates.lat},${mess.coordinates.lng}`;
          n8nReply = `Directions to *${mess.name}* (${mess.area}):\n🚗 Car: ${baseDir}&travelmode=driving\n🛵 Bike: ${baseDir}&travelmode=two-wheeler\n🚶 Walking: ${baseDir}&travelmode=walking\nSelected: ${travelMode}`;
        }
      }

      const session = {
        sessionId: `wa_${Date.now()}`,
        messId: body.messId || null,
        messName: body.messName || mess?.name || '',
        phone: body.phone || mess?.whatsappNumber || '',
        mealSlot: body.mealSlot || 'lunch',
        choice: choice || undefined,
        travelMode,
        n8nReply: n8nReply || undefined,
        message: body.message || n8nReply || '',
        createdAt: new Date().toISOString(),
      };
      const nextSessions = [session, ...sessions].slice(0, 50);
      writeJsonSafe(SESSIONS_PATH, nextSessions);
      sendJson(res, 201, { ok: true, session });
      return;
    }
  }

  // 4. POST /api/v1/n8n/sync (Owner Copilot menu/schedule sync hook)
  if (req.method === 'POST' && pathname === '/api/v1/n8n/sync') {
    const body = await readBody(req);
    const sessions = readJsonSafe(SESSIONS_PATH, []);
    const event = {
      sessionId: `sync_${Date.now()}`,
      eventType: 'owner-menu-sync',
      messId: body.messId || null,
      messName: body.messName || '',
      message: body.action || 'Owner Copilot updated menu/schedule',
      createdAt: new Date().toISOString(),
    };
    const nextSessions = [event, ...sessions].slice(0, 50);
    writeJsonSafe(SESSIONS_PATH, nextSessions);
    sendJson(res, 201, { ok: true, event });
    return;
  }

  sendJson(res, 404, { ok: false, error: 'Endpoint not found' });
}
