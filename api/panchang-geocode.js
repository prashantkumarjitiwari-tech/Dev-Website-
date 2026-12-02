'use strict';

// India-only place search. Coordinates are used locally by the Panchang engine;
// OpenStreetMap Nominatim is used only to resolve a searched place name.
const cache = new Map();
let lastRequestAt = 0;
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
    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('q', q);
    url.searchParams.set('country', 'India');
    url.searchParams.set('countrycodes', 'in');
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('addressdetails', '1');
    url.searchParams.set('limit', '8');
    const response = await fetch(url, { headers: { 'User-Agent': 'DevTiwariPanchang/1.0 (India location lookup)', 'Accept-Language': 'hi,en' } });
    if (!response.ok) throw new Error('स्थान खोज सेवा अभी उपलब्ध नहीं है।');
    const raw = await response.json();
    const results = raw.filter(x => x.address?.country_code === 'in').map(x => {
      const a = x.address || {};
      const city = a.city || a.town || a.village || a.municipality || a.county || x.name || q;
      const state = a.state || a.state_district || '';
      const label = [city, state].filter(Boolean).join(', ');
      return { name: label || x.display_name, latitude: Number(x.lat), longitude: Number(x.lon), timezone: 'Asia/Kolkata' };
    }).filter(x => Number.isFinite(x.latitude) && Number.isFinite(x.longitude) && x.latitude >= 6 && x.latitude <= 38 && x.longitude >= 68 && x.longitude <= 98);
    cache.set(key, { results, expires: Date.now() + 6 * 60 * 60 * 1000 });
    if (cache.size > 250) cache.delete(cache.keys().next().value);
    return res.status(200).json({ results });
  } catch (error) {
    return res.status(503).json({ error: error.message || 'स्थान खोज नहीं हो सकी।' });
  }
};
