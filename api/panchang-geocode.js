'use strict';

// India-only place search. Panchang calculations themselves remain local.
const cache = new Map();
let lastNominatimAt = 0;

function normalize(items, q, provider) {
  const normalized = (items || []).map(x => {
    let name, state, lat, lon, country;
    if (provider === 'photon') {
      const p = x.properties || {};
      name = p.city || p.town || p.village || p.name || p.county || q;
      state = p.state || p.district || '';
      country = p.countrycode || p.country || '';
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
      country: String(country).toLowerCase()
    };
  }).filter(x => x.country === 'in' || x.country === 'india')
    // India mainland and island territories, with a broad geographic sanity check.
    .filter(x => Number.isFinite(x.latitude) && Number.isFinite(x.longitude) &&
      x.latitude >= 6 && x.latitude <= 38.5 && x.longitude >= 68 && x.longitude <= 98.5)
    .map(({ country, ...x }) => x);
  const unique = new Map();
  for (const place of normalized) {
    const key = place.latitude.toFixed(4) + ',' + place.longitude.toFixed(4);
    if (!unique.has(key)) unique.set(key, place);
  }
  return [...unique.values()].slice(0, 8);
}

async function fetchJson(url, headers = {}, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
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
  const q = String(req.query?.q || '').trim().replace(/\\s+/g, ' ');
  if (q.length < 2 || q.length > 100) return res.status(400).json({ error: 'कम से कम 2 अक्षरों का स्थान लिखें।' });

  const key = q.toLocaleLowerCase('hi-IN');
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now()) return res.status(200).json({ results: cached.results });

  let photonError = null;
  let nominatimError = null;
  try {
    // Photon first: avoids making every visitor's first query hit Nominatim's
    // strict public rate limit. Coordinates are still country-filtered below.
    let results = [];
    try {
      const url = new URL('https://photon.komoot.io/api/');
      url.searchParams.set('q', q + ', India');
      url.searchParams.set('limit', '12');
      url.searchParams.set('lang', 'en');
      const raw = await fetchJson(url, {
        'User-Agent': 'DevTiwariPanchang/1.2 (India place search)',
        'Accept': 'application/geo+json, application/json'
      });
      results = normalize(raw.features, q, 'photon');
    } catch (error) {
      photonError = error;
    }

    // Nominatim fallback for places Photon cannot resolve.
    if (!results.length) {
      try {
        const wait = Math.max(0, 1100 - (Date.now() - lastNominatimAt));
        if (wait) await new Promise(resolve => setTimeout(resolve, wait));
        lastNominatimAt = Date.now();
        const url = new URL('https://nominatim.openstreetmap.org/search');
        url.searchParams.set('q', q + ', India');
        url.searchParams.set('countrycodes', 'in');
        url.searchParams.set('format', 'jsonv2');
        url.searchParams.set('addressdetails', '1');
        url.searchParams.set('limit', '10');
        const raw = await fetchJson(url, {
          'User-Agent': 'DevTiwariPanchang/1.2 (India location lookup)',
          'Accept-Language': 'hi,en',
          'Accept': 'application/json'
        });
        results = normalize(raw, q, 'nominatim');
      } catch (error) {
        nominatimError = error;
      }
    }

    if (!results.length && photonError && nominatimError) {
      return res.status(503).json({
        error: 'दोनों स्थान-खोज सेवाएँ इस समय उपलब्ध नहीं हैं। इंटरनेट कनेक्शन जाँचकर थोड़ी देर बाद प्रयास करें।',
        retryable: true
      });
    }

    cache.set(key, { results, expires: Date.now() + 6 * 60 * 60 * 1000 });
    if (cache.size > 250) cache.delete(cache.keys().next().value);
    return res.status(200).json({ results });
  } catch (error) {
    return res.status(503).json({ error: 'स्थान खोज सेवा से संपर्क नहीं हो पा रहा। थोड़ी देर बाद पुनः प्रयास करें।', retryable: true });
  }
};
