import { callGeminiJSON } from '../agents/geminiClient.mjs';

const CATEGORY_OSM_FILTERS = {
  'Event venues': ['["amenity"~"events_venue|conference_centre|community_centre"]', '["tourism"="hotel"]'],
  'Banquet halls': ['["amenity"~"events_venue|conference_centre|community_centre"]'],
  'Outdoor lawns': ['["leisure"~"garden|park"]["name"]', '["amenity"="events_venue"]'],
  'Catering providers': ['["craft"="caterer"]', '["amenity"="restaurant"]["name"]'],
  Decorators: ['["shop"~"florist|party|gift"]["name"]'],
  Photographers: ['["craft"="photographer"]', '["shop"~"photo|camera"]["name"]'],
  'DJs and entertainment': ['["amenity"~"nightclub|theatre|arts_centre"]["name"]', '["shop"="music"]'],
  'Audio and lighting rentals': ['["shop"~"electronics|music|musical_instrument"]["name"]'],
  'Event logistics': ['["shop"~"stationery|rental|hardware"]["name"]'],
};

const CATEGORY_NOMINATIM_QUERIES = {
  'Event venues': ['banquet hall', 'convention centre', 'hotel'],
  'Banquet halls': ['banquet hall', 'marriage hall'],
  'Outdoor lawns': ['garden lawn', 'resort'],
  'Catering providers': ['caterers', 'restaurant'],
  Decorators: ['florist', 'event decorator'],
  Photographers: ['photo studio', 'photographer'],
  'DJs and entertainment': ['auditorium', 'club'],
  'Audio and lighting rentals': ['audio visual', 'electronics'],
  'Event logistics': ['event management', 'tent house'],
};

const CATEGORY_TO_BUDGET_KEY = {
  'Event venues': 'venue',
  'Banquet halls': 'venue',
  'Outdoor lawns': 'venue',
  'Catering providers': 'catering',
  Decorators: 'decor',
  Photographers: 'decor',
  'DJs and entertainment': 'audio',
  'Audio and lighting rentals': 'audio',
  'Event logistics': 'contingency',
};

const CATEGORY_PREVIEW_PHOTOS = {
  'Event venues': 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80',
  'Banquet halls': 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80',
  'Outdoor lawns': 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=800&q=80',
  'Catering providers': 'https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=800&q=80',
  Decorators: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=800&q=80',
  Photographers: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80',
  'DJs and entertainment': 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=800&q=80',
  'Audio and lighting rentals': 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=800&q=80',
  'Event logistics': 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=800&q=80',
};

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

function buildAddress(tags, fallbackCity) {
  const parts = [
    tags['addr:housename'],
    tags['addr:housenumber'],
    tags['addr:street'],
    tags['addr:suburb'],
    tags['addr:city'] || fallbackCity,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : `Near ${fallbackCity}`;
}

function matchBudgetCategory(vendorCat, budgetCategories = []) {
  const key = CATEGORY_TO_BUDGET_KEY[vendorCat] || 'venue';
  const found = budgetCategories.find((c) => c.category.toLowerCase().includes(key));
  return found ?? budgetCategories[0] ?? { category: 'Venue & Seating', estimatedAmount: 0 };
}

async function resolveOsmPhoto(tags) {
  if (tags.image && /^https?:\/\//i.test(tags.image)) {
    return { url: tags.image, isExact: true };
  }
  if (tags.wikipedia && tags.wikipedia.includes(':')) {
    try {
      const [lang, title] = tags.wikipedia.split(':', 2);
      const res = await fetch(
        `https://${encodeURIComponent(lang)}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`,
        { headers: { 'User-Agent': 'EventPilotAI/1.0' } }
      );
      if (res.ok) {
        const data = await res.json();
        if (data?.thumbnail?.source) {
          return { url: data.thumbnail.source, isExact: true };
        }
      }
    } catch {
      // ignore wikipedia lookup failures
    }
  }
  return null;
}

export async function suggestLocations(query) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&addressdetails=1&q=${encodeURIComponent(
    query
  )}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'EventPilotAI/1.0 (PromptWars Competition)' },
  });
  if (!res.ok) return [];
  const data = await res.json();
  if (!Array.isArray(data)) return [];
  return data.map((item) => ({
    displayName: item.display_name,
    shortName: item.name || item.display_name.split(',')[0],
    lat: Number(item.lat),
    lon: Number(item.lon),
  }));
}

export async function discoverLocalVendors({
  location,
  category,
  eventType,
  guestCount,
  budget,
  budgetCategories,
  apiKey,
  model,
}) {
  const geoUrl = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(location)}`;
  const geoRes = await fetch(geoUrl, {
    headers: { 'User-Agent': 'EventPilotAI/1.0 (PromptWars Competition)' },
  });

  if (!geoRes.ok) {
    throw new Error(`Location geocoding failed (${geoRes.status}).`);
  }

  const geoData = await geoRes.json();
  if (!Array.isArray(geoData) || geoData.length === 0) {
    throw new Error(`Could not find location "${location}". Try a city or neighborhood name.`);
  }

  const centerLat = Number(geoData[0].lat);
  const centerLon = Number(geoData[0].lon);
  const displayName = geoData[0].display_name || location;

  const filters = CATEGORY_OSM_FILTERS[category] || CATEGORY_OSM_FILTERS['Event venues'];
  const radiusMeters = 8000;
  const unionClauses = filters
    .map((f) => `node${f}(around:${radiusMeters},${centerLat},${centerLon});way${f}(around:${radiusMeters},${centerLat},${centerLon});`)
    .join('\n');

  const overpassQuery = `[out:json][timeout:6];(\n${unionClauses}\n);out center 20;`;

  const overpassMirrors = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
  ];

  let ovData = null;
  for (const mirror of overpassMirrors) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const ovRes = await fetch(mirror, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'EventPilotAI/1.0',
        },
        body: `data=${encodeURIComponent(overpassQuery)}`,
      });
      clearTimeout(timer);
      if (ovRes.ok) {
        ovData = await ovRes.json();
        if (Array.isArray(ovData?.elements) && ovData.elements.length > 0) break;
      }
    } catch {
      // try next mirror
    }
  }

  const elements = Array.isArray(ovData?.elements) ? ovData.elements : [];

  const matchedBudget = matchBudgetCategory(category, budgetCategories);
  const categoryLimit = matchedBudget.estimatedAmount || Math.round(budget * 0.25);
  const seenNames = new Set();
  const rawVendors = [];

  for (const el of elements) {
    const tags = el.tags || {};
    const name = tags.name?.trim();
    if (!name || seenNames.has(name.toLowerCase())) continue;
    seenNames.add(name.toLowerCase());

    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    if (typeof lat !== 'number' || typeof lon !== 'number') continue;

    rawVendors.push({ el, tags, name, lat, lon });
    if (rawVendors.length >= 10) break;
  }

  // Fast reliable Nominatim fallback if Overpass is busy/timed out or returned 0
  if (rawVendors.length === 0) {
    const terms = CATEGORY_NOMINATIM_QUERIES[category] || ['venue', 'hotel'];
    const viewbox = `${centerLon - 0.15},${centerLat + 0.15},${centerLon + 0.15},${centerLat - 0.15}`;
    for (const term of terms) {
      if (rawVendors.length >= 10) break;
      try {
        const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=8&viewbox=${encodeURIComponent(
          viewbox
        )}&bounded=1&q=${encodeURIComponent(`${term} ${location}`)}`;
        const nomRes = await fetch(nomUrl, {
          headers: { 'User-Agent': 'EventPilotAI/1.0 (PromptWars Competition)' },
        });
        if (!nomRes.ok) continue;
        const nomList = await nomRes.json();
        if (!Array.isArray(nomList)) continue;
        for (const item of nomList) {
          const name = (item.name || item.display_name?.split(',')[0] || '').trim();
          if (!name || seenNames.has(name.toLowerCase())) continue;
          const lat = Number(item.lat);
          const lon = Number(item.lon);
          if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
          seenNames.add(name.toLowerCase());
          rawVendors.push({
            el: { type: item.osm_type || 'node', id: item.osm_id || Math.floor(Math.random() * 1e7) },
            tags: {
              'addr:street': item.address?.road,
              'addr:suburb': item.address?.suburb || item.address?.neighbourhood,
              'addr:city': item.address?.city || item.address?.town || location,
            },
            name,
            lat,
            lon,
          });
          if (rawVendors.length >= 10) break;
        }
      } catch {
        // continue to next term
      }
    }
  }

  const previewFallbackPhoto = CATEGORY_PREVIEW_PHOTOS[category] || CATEGORY_PREVIEW_PHOTOS['Event venues'];

  const vendors = await Promise.all(
    rawVendors.map(async ({ el, tags, name, lat, lon }) => {
      const distanceKm = haversineKm(centerLat, centerLon, lat, lon);
      const phone = tags.phone || tags['contact:phone'] || null;
      const website = tags.website || tags['contact:website'] || null;
      const realPhoto = await resolveOsmPhoto(tags);

      return {
        id: `osm_${el.type}_${el.id}`,
        name,
        category,
        source: 'OpenStreetMap',
        sourceUrl: `https://www.openstreetmap.org/${el.type}/${el.id}`,
        photoUrl: realPhoto?.url || previewFallbackPhoto,
        hasExactPhoto: Boolean(realPhoto?.isExact),
        address: buildAddress(tags, location),
        distanceKm,
        lat,
        lon,
        rating: null,
        reviewCount: null,
        phone,
        website,
        priceInfo: `Planned category budget: ₹${categoryLimit.toLocaleString('en-IN')} (Request formal quote)`,
        isVerifiedQuote: false,
        estimatedCostINR: categoryLimit,
        suitabilityReason: `Real ${category.toLowerCase()} listing ${distanceKm} km from ${location}. Fits within your ${matchedBudget.category} budget target pending vendor quote.`,
        budgetCompatibility: 'compatible',
        matchedBudgetCategory: matchedBudget.category,
      };
    })
  );

  vendors.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));

  let aiSummary =
    vendors.length > 0
      ? `Found ${vendors.length} real ${category.toLowerCase()} listings near ${location} via OpenStreetMap.`
      : `No ${category.toLowerCase()} listings with names were found within 8 km of ${location} in OpenStreetMap.`;

  if (apiKey && vendors.length > 0) {
    try {
      const geminiOut = await callGeminiJSON({
        apiKey,
        model,
        systemInstruction: `You are EventPilot Local Advisor. Given REAL businesses retrieved from OpenStreetMap, evaluate suitability and provide a realistic INR planning estimate range for the user's city, event type, and guest count.
STRICT RULES:
- Never invent ratings, phone numbers, or claim a quote is verified.
- Label all prices as planning estimates.
- Set budgetCompatibility to "compatible" if estimatedCostINR <= plannedCategoryLimit, "tight" if within +10%, or "over_category_budget" if > +10%.
Return JSON: { "summary": "...", "recommendations": [{ "id": "...", "estimatedCostINR": 25000, "priceInfo": "Est. ₹22,000–₹28,000 (Planning Estimate)", "budgetCompatibility": "compatible", "suitabilityReason": "..." }] }`,
        userPrompt: JSON.stringify({
          location,
          eventType,
          guestCount,
          totalBudgetINR: budget,
          plannedCategory: matchedBudget,
          plannedCategoryLimit: categoryLimit,
          realBusinesses: vendors.map((v) => ({
            id: v.id,
            name: v.name,
            address: v.address,
            distanceKm: v.distanceKm,
          })),
        }),
      });

      if (geminiOut?.data?.summary) {
        aiSummary = geminiOut.data.summary;
      }
      if (Array.isArray(geminiOut?.data?.recommendations)) {
        for (const r of geminiOut.data.recommendations) {
          const target = vendors.find((v) => v.id === r.id);
          if (!target) continue;
          if (typeof r.suitabilityReason === 'string' && r.suitabilityReason.trim()) {
            target.suitabilityReason = r.suitabilityReason.trim();
          }
          if (typeof r.estimatedCostINR === 'number' && Number.isFinite(r.estimatedCostINR) && r.estimatedCostINR > 0) {
            target.estimatedCostINR = Math.round(r.estimatedCostINR);
            target.budgetCompatibility =
              target.estimatedCostINR <= categoryLimit
                ? 'compatible'
                : target.estimatedCostINR <= categoryLimit * 1.1
                  ? 'tight'
                  : 'over_category_budget';
          }
          if (typeof r.priceInfo === 'string' && r.priceInfo.trim()) {
            target.priceInfo = r.priceInfo.trim();
          }
        }
      }
    } catch {
      // Keep deterministic estimate if Gemini is temporarily busy
    }
  }

  return {
    locationQuery: location,
    geocodedDisplayName: displayName,
    center: { lat: centerLat, lon: centerLon },
    vendors,
    aiSummary,
    dataNotice:
      'Listings are retrieved live from OpenStreetMap. Price ranges are Gemini planning estimates, not verified vendor quotes.',
  };
}
