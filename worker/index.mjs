/**
 * Cloudflare Worker entrypoint for Khanaval.
 * Handles /api/v1/* edge endpoints while static assets and SPA routing
 * are served from ./dist via Cloudflare Workers Assets.
 */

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

const messOverrides = new Map();
const recentSessions = [];

function expandQueryTokens(query) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  for (const [phrase, aliases] of Object.entries(DISH_ALIASES)) {
    if (q.includes(phrase)) return [q, ...aliases];
  }
  const words = q.split(/\s+/).filter((w) => w.length >= 2 && w !== 'thali');
  return words.length > 0 ? [q, ...words] : [q];
}

function getMergedMesses() {
  return BASE_MESSES.map((m) => ({
    ...m,
    ...(messOverrides.get(m.id) || {}),
  }));
}

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,PUT,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}

async function readJsonBody(request) {
  try {
    const text = await request.text();
    return text ? JSON.parse(text) : {};
  } catch {
    return {};
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    if (!pathname.startsWith('/api/v1/')) {
      return env.ASSETS.fetch(request);
    }

    if (request.method === 'OPTIONS') {
      return jsonResponse({}, 204);
    }

    if (request.method === 'POST' && pathname === '/api/v1/uploads/dish-image') {
      const body = await readJsonBody(request);
      const dataUrl = String(body.dataUrl || '');
      if (!/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(dataUrl)) {
        return jsonResponse({ ok: false, error: 'Invalid image dataUrl' }, 400);
      }
      return jsonResponse({ ok: true, imageUrl: dataUrl }, 200);
    }

    if (request.method === 'GET' && pathname === '/api/v1/messes/nearby') {
      const lat = Number(url.searchParams.get('lat') || 19.0355);
      const lng = Number(url.searchParams.get('lng') || 73.1025);
      const rawRadius =
        url.searchParams.get('radiusKm') ||
        url.searchParams.get('radius') ||
        '10';
      const radius = Math.min(Math.max(Number(rawRadius), 1), 10);

      const messes = getMergedMesses()
        .map((m) => ({
          ...m,
          distanceKm: Number(haversineKm({ lat, lng }, m.coordinates).toFixed(2)),
        }))
        .filter((m) => m.distanceKm <= radius)
        .sort((a, b) => a.distanceKm - b.distanceKm);

      return jsonResponse({
        ok: true,
        center: { lat, lng },
        radiusKm: radius,
        count: messes.length,
        messes,
      });
    }

    if (request.method === 'GET' && pathname === '/api/v1/messes/search') {
      const query = (url.searchParams.get('query') || '').trim().toLowerCase();
      const lat = Number(url.searchParams.get('lat') || 19.0355);
      const lng = Number(url.searchParams.get('lng') || 73.1025);
      const rawRadius =
        url.searchParams.get('radiusKm') ||
        url.searchParams.get('radius') ||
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

      return jsonResponse({
        ok: true,
        query,
        center: { lat, lng },
        radiusKm: radius,
        count: matched.length,
        messes: matched,
      });
    }

    const menuMatch = pathname.match(/^\/api\/v1\/messes\/([^/]+)\/menu$/);
    if (menuMatch) {
      const messId = decodeURIComponent(menuMatch[1]);
      const existing = getMergedMesses().find((m) => m.id === messId);
      if (!existing) {
        return jsonResponse({ ok: false, error: 'Mess not found' }, 404);
      }
      if (request.method === 'GET') {
        return jsonResponse({ ok: true, mess: existing });
      }
      if (request.method === 'PUT') {
        const body = await readJsonBody(request);
        const updated = {
          ...(messOverrides.get(messId) || {}),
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
          ...(body.menus ? { menus: body.menus } : {}),
          ...(body.weeklySchedule ? { weeklySchedule: body.weeklySchedule } : {}),
          updatedAgo: 'Updated just now',
          updatedAt: new Date().toISOString(),
        };
        messOverrides.set(messId, updated);
        return jsonResponse({ ok: true, mess: { ...existing, ...updated } });
      }
    }

    const scheduleMatch = pathname.match(
      /^\/api\/v1\/messes\/([^/]+)\/schedule$/
    );
    if (scheduleMatch && request.method === 'PUT') {
      const messId = decodeURIComponent(scheduleMatch[1]);
      const existing = getMergedMesses().find((m) => m.id === messId);
      if (!existing) {
        return jsonResponse({ ok: false, error: 'Mess not found' }, 404);
      }
      const body = await readJsonBody(request);
      const updated = {
        ...(messOverrides.get(messId) || {}),
        ...(typeof body.isOpenNow === 'boolean'
          ? { isOpenNow: body.isOpenNow }
          : {}),
        ...(body.weeklySchedule ? { weeklySchedule: body.weeklySchedule } : {}),
        updatedAgo: 'Updated just now',
        updatedAt: new Date().toISOString(),
      };
      messOverrides.set(messId, updated);
      return jsonResponse({ ok: true, mess: { ...existing, ...updated } });
    }

    if (pathname === '/api/v1/whatsapp/session') {
      if (request.method === 'GET') {
        return jsonResponse({
          ok: true,
          count: recentSessions.length,
          sessions: recentSessions,
        });
      }
      if (request.method === 'POST') {
        const body = await readJsonBody(request);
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
          if (choice === '1') {
            n8nReply = `*${mess.name}* — Today's Lunch Menu (₹${mess.pricePerMeal}/meal)\nTimings: ${mess.lunchTiming}\nItems: ${mess.dishKeywords}`;
          } else if (choice === '2') {
            n8nReply = `*${mess.name}* — Today's Dinner Menu (₹${mess.pricePerMeal}/meal)\nTimings: ${mess.dinnerTiming}\nItems: ${mess.dishKeywords}`;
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
        recentSessions.unshift(session);
        if (recentSessions.length > 50) recentSessions.pop();
        return jsonResponse({ ok: true, session }, 201);
      }
    }

    if (request.method === 'POST' && pathname === '/api/v1/n8n/sync') {
      const body = await readJsonBody(request);
      const event = {
        sessionId: `sync_${Date.now()}`,
        eventType: 'owner-menu-sync',
        messId: body.messId || null,
        messName: body.messName || '',
        message: body.action || 'Owner Copilot updated menu/schedule',
        createdAt: new Date().toISOString(),
      };
      recentSessions.unshift(event);
      if (recentSessions.length > 50) recentSessions.pop();
      return jsonResponse({ ok: true, event }, 201);
    }

    return jsonResponse({ ok: false, error: 'Endpoint not found' }, 404);
  },
};
