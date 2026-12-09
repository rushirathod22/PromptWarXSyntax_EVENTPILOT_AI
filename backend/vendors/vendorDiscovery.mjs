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
  // 1. Geocode location via OpenStreetMap Nominatim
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

  // 2. Query OpenStreetMap Overpass API for real businesses near coordinates
  const filters = CATEGORY_OSM_FILTERS[category] || CATEGORY_OSM_FILTERS['Event venues'];
  const radiusMeters = 8000;
  const unionClauses = filters
    .map((f) => `node${f}(around:${radiusMeters},${centerLat},${centerLon});way${f}(around:${radiusMeters},${centerLat},${centerLon});`)
    .join('\n');

  const overpassQuery = `[out:json][timeout:20];(\n${unionClauses}\n);out center 25;`;

  const ovRes = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': 'EventPilotAI/1.0',
    },
    body: `data=${encodeURIComponent(overpassQuery)}`,
  });

  if (!ovRes.ok) {
    throw new Error(`OpenStreetMap Overpass API returned ${ovRes.status}. Please retry.`);
  }

  const ovData = await ovRes.json();
  const elements = Array.isArray(ovData?.elements) ? ovData.elements : [];

  const matchedBudget = matchBudgetCategory(category, budgetCategories);
  const seenNames = new Set();
  const vendors = [];

  for (const el of elements) {
    const tags = el.tags || {};
    const name = tags.name?.trim();
    if (!name || seenNames.has(name.toLowerCase())) continue;
    seenNames.add(name.toLowerCase());

    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    if (typeof lat !== 'number' || typeof lon !== 'number') continue;

    const distanceKm = haversineKm(centerLat, centerLon, lat, lon);
    const phone = tags.phone || tags['contact:phone'] || null;
    const website = tags.website || tags['contact:website'] || null;

    vendors.push({
      id: `osm_${el.type}_${el.id}`,
      name,
      category,
      source: 'OpenStreetMap',
      sourceUrl: `https://www.openstreetmap.org/${el.type}/${el.id}`,
      photoUrl: null,
      address: buildAddress(tags, location),
      distanceKm,
      lat,
      lon,
      rating: null,
      reviewCount: null,
      phone,
      website,
      priceInfo: 'Quote not listed in OpenStreetMap — contact vendor for verified pricing',
      isVerifiedQuote: false,
      estimatedCostINR: matchedBudget.estimatedAmount || null,
      suitabilityReason: `Real ${category.toLowerCase()} listing ${distanceKm} km from ${location}. Verify ${guestCount}-guest capacity and request a formal quote against your ${matchedBudget.category} allocation.`,
      budgetCompatibility: matchedBudget.estimatedAmount > 0 ? 'compatible' : 'unknown',
      matchedBudgetCategory: matchedBudget.category,
    });

    if (vendors.length >= 10) break;
  }

  // Sort by nearest distance
  vendors.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));

  // 3. Optional Gemini suitability commentary (strictly grounded in real retrieved businesses)
  let aiSummary =
    vendors.length > 0
      ? `Found ${vendors.length} real ${category.toLowerCase()} listings near ${location} via OpenStreetMap.`
      : `No ${category.toLowerCase()} listings with names were found within 8 km of ${location} in OpenStreetMap.`;

  if (apiKey && vendors.length > 0) {
    try {
      const geminiOut = await callGeminiJSON({
        apiKey,
        model,
        systemInstruction: `You are EventPilot Local Advisor. Given REAL businesses retrieved from OpenStreetMap, explain why each is relevant for the event.
STRICT RULES:
- Never invent prices, ratings, phone numbers, or availability.
- Only comment on location proximity, category fit, and how to evaluate against the planned budget category.
Return JSON: { "summary": "...", "reasons": [{ "id": "...", "suitabilityReason": "..." }] }`,
        userPrompt: JSON.stringify({
          eventType,
          guestCount,
          totalBudgetINR: budget,
          plannedCategory: matchedBudget,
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
      if (Array.isArray(geminiOut?.data?.reasons)) {
        for (const r of geminiOut.data.reasons) {
          const target = vendors.find((v) => v.id === r.id);
          if (target && typeof r.suitabilityReason === 'string' && r.suitabilityReason.trim()) {
            target.suitabilityReason = r.suitabilityReason.trim();
          }
        }
      }
    } catch {
      // Keep deterministic suitabilityReason if Gemini is temporarily busy
    }
  }

  return {
    locationQuery: location,
    geocodedDisplayName: displayName,
    center: { lat: centerLat, lon: centerLon },
    vendors,
    aiSummary,
    dataNotice:
      'Listings are retrieved live from OpenStreetMap. Ratings and vendor quotes are never fabricated; contact vendors directly for verified quotations.',
  };
}
