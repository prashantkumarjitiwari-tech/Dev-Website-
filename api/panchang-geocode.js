'use strict';

// India-only place search. Geocoding resolves place names; all Panchang
// calculations continue to run locally through the Panchang engine.
const cache = new Map();
let lastRequestAt = 0;

function normalize(items, q, provider) {
  const normalized = (items || []).map(x => {
    let name, state, lat, lon, country;
    if (provider === 'photon') {
      const p = x.properties || {};
      name = p.city || p.town || p.village || p.name || p.county || q;
      state = p.state || '';
      country = p.country || '';
      lon = Number(x.geometry?.coordinates?.[0]);
      lat = Number(x.geometry?.coordinates?.[1]);
    } else {
      const a = x.address || {};
      name = a.city || a.town || a.village || a.municipality || a.county || x.name || q;
      state = a.state || a.state_district || '';
      country = a.country_code || '';
      lat = Number(x.lat);
      lon = Number(x.lon);
    }
    return {
      name: [name, state].filter(Boolean).join(', ') || q,
      latitude: lat,
      longitude: lon,
      timezone: 'Asia/Kolkata',
      country
    };
  }).filter(x => x.country.toLowerCase() === 'in' || x.country.toLowerCase() === 'india')
    .filter(x => Number.isFinite(x.latitude) && Number.isFinite(x.longitude) &&
      x.latitude >= 6 && x.latitude <= 38 && x.longitude >= 68 && x.longitude <= 98)
    .map(({ country, ...x }) => x);
  const unique = new Map();
  for (const place of normalized) {
    const key = place.latitude.toFixed(4) + ',' + place.longitude.toFixed(4);
    if (!unique.has(key)) unique.set(key, place);
  }
  return [...unique.values()].slice(0, 8);
}

async function fetchJson(url, headers = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const response = await fetch(url, { headers, signal: controller.signal });
    if (!response.ok) throw new Error('Geocoder HTTP ' + response.status);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=3600');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const q = String(req.query?.q || '').trim();
  if (q.length < 2 || q.length > 100) return res.status(400).json({ error: 'कम से कम 2 अक्षरों का स्थान लिखें।' });

  const key = q.toLocaleLowerCase('hi-IN');
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now()) return res.status(200).json({ results: cached.results });

  try {
    const wait = Math.max(0, 1100 - (Date.now() - lastRequestAt));
    if (wait) await new Promise(resolve => setTimeout(resolve, wait));
    lastRequestAt = Date.now();

    let results = [];
    let firstError;
    let fallbackError;
    // Primary: OSM Nominatim.
    try {
      const url = new URL('https://nominatim.openstreetmap.org/search');
      url.searchParams.set('q', q + ', India');
      url.searchParams.set('countrycodes', 'in');
      url.searchParams.set('format', 'jsonv2');
      url.searchParams.set('addressdetails', '1');
      url.searchParams.set('limit', '8');
      const raw = await fetchJson(url, {
        'User-Agent': 'DevTiwariPanchang/1.1 (India location lookup)',
        'Accept-Language': 'hi,en'
      });
      results = normalize(raw, q, 'nominatim');
    } catch (e) {
      firstError = e;
    }

    // Fallback: Photon, useful if Nominatim is rate-limited or unavailable.
    if (!results.length) {
      try {
        const url = new URL('https://photon.komoot.io/api/');
        url.searchParams.set('q', q + ', India');
        url.searchParams.set('limit', '10');
        url.searchParams.set('lang', 'en');
        const raw = await fetchJson(url, { 'User-Agent': 'DevTiwariPanchang/1.1' });
        results = normalize(raw.features, q, 'photon');
      } catch (e) {
        fallbackError = e;
        if (!firstError) firstError = e;
      }
    }

    if (!results.length && firstError && fallbackError) {
      return res.status(503).json({ error: 'स्थान खोज सेवा से संपर्क नहीं हो पा रहा। थोड़ी देर बाद पुनः प्रयास करें।' });
    }

    cache.set(key, { results, expires: Date.now() + 6 * 60 * 60 * 1000 });
    if (cache.size > 250) cache.delete(cache.keys().next().value);
    return res.status(200).json({ results });
  } catch (error) {
    return res.status(503).json({ error: 'स्थान खोज सेवा से संपर्क नहीं हो पा रहा। थोड़ी देर बाद पुनः प्रयास करें।' });
  }
};
