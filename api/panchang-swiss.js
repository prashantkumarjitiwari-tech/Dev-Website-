'use strict';

// High-precision Panchang astronomy adapter. Whole-sign houses are used consistently with sign-based bhava assignment.
// Swiss Ephemeris is isolated per request because its sidereal mode and
// ephemeris path are instance state. The 1800-2399 data files are bundled
// by @kuntay/swisseph-data; outside that range the library reports Moshier.
const DEG = Math.PI / 180;
const annualTransitCache = new Map();
const norm = x => ((x % 360) + 360) % 360;
const NAK_SPAN = 360 / 27;
const RASHIS = ['मेष','वृषभ','मिथुन','कर्क','सिंह','कन्या','तुला','वृश्चिक','धनु','मकर','कुम्भ','मीन'];
const TITHI_NAMES = ['प्रतिपदा','द्वितीया','तृतीया','चतुर्थी','पंचमी','षष्ठी','सप्तमी','अष्टमी','नवमी','दशमी','एकादशी','द्वादशी','त्रयोदशी','चतुर्दशी','पूर्णिमा'];
const NAKSHATRAS = ['अश्विनी','भरणी','कृत्तिका','रोहिणी','मृगशिरा','आर्द्रा','पुनर्वसु','पुष्य','आश्लेषा','मघा','पूर्वा फाल्गुनी','उत्तरा फाल्गुनी','हस्त','चित्रा','स्वाती','विशाखा','अनुराधा','ज्येष्ठा','मूल','पूर्वाषाढ़ा','उत्तराषाढ़ा','श्रवण','धनिष्ठा','शतभिषा','पूर्वाभाद्रपद','उत्तराभाद्रपद','रेवती'];
const YOGAS = ['विष्कुम्भ','प्रीति','आयुष्मान','सौभाग्य','शोभन','अतिगण्ड','सुकर्मा','धृति','शूल','गण्ड','वृद्धि','ध्रुव','व्याघात','हर्षण','वज्र','सिद्धि','व्यतीपात','वरीयान','परिघ','शिव','सिद्ध','साध्य','शुभ','शुक्ल','ब्रह्म','इन्द्र','वैधृति'];
const KARANAS = ['बव','बालव','कौलव','तैतिल','गर','वणिज','विष्टि'];
const BODY_NAMES = [
  ['सूर्य','Sun'], ['चन्द्र','Moon'], ['बुध','Mercury'], ['शुक्र','Venus'],
  ['मंगल','Mars'], ['गुरु','Jupiter'], ['शनि','Saturn']
];

function localIsoFromJd(jd, offset) {
  const local = new Date((jd - 2440587.5) * 86400000 + offset * 3600000);
  const sign = offset < 0 ? '-' : '+';
  const abs = Math.abs(offset);
  const oh = String(Math.floor(abs)).padStart(2, '0');
  const om = String(Math.round((abs - Math.floor(abs)) * 60)).padStart(2, '0');
  return local.toISOString().replace('Z', sign + oh + ':' + om);
}

function indices(swe, jd, Body, Flag) {
  const sun = swe.calc(jd, Body.Sun, { flags: Flag.Sidereal });
  const moon = swe.calc(jd, Body.Moon, { flags: Flag.Sidereal });
  const elongation = norm(moon.longitude - sun.longitude);
  return {
    sun: norm(sun.longitude),
    moon: norm(moon.longitude),
    elongation,
    tithi: Math.floor(elongation / 12),
    nakshatra: Math.floor(norm(moon.longitude) / NAK_SPAN),
    yoga: Math.floor(norm(sun.longitude + moon.longitude) / NAK_SPAN),
    karana: Math.floor(elongation / 6),
    ephemeris: [sun.ephemeris, moon.ephemeris]
  };
}

function nextBoundary(swe, jd, key, Body, Flag) {
  const start = indices(swe, jd, Body, Flag)[key];
  let lo = jd, hi = null;
  // Two-hour scan over 72 hours safely covers all four anga cycles.
  for (let step = 1; step <= 36; step++) {
    const t = jd + step / 12;
    if (indices(swe, t, Body, Flag)[key] !== start) {
      lo = jd + (step - 1) / 12;
      hi = t;
      break;
    }
  }
  if (hi === null) return null;
  for (let i = 0; i < 42; i++) {
    const mid = (lo + hi) / 2;
    if (indices(swe, mid, Body, Flag)[key] === start) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}


function localMidnightJd(swe, dateText, offset) {
  const [year, month, day] = dateText.split('-').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day) - offset * 3600000);
  return swe.julianDay(utc.getUTCFullYear(), utc.getUTCMonth() + 1, utc.getUTCDate(),
    utc.getUTCHours() + utc.getUTCMinutes() / 60);
}

function riseSetForLocalDate(swe, dateText, latitude, longitude, offset, Body, RiseTransit) {
  const jd0 = localMidnightJd(swe, dateText, offset);
  const place = { latitude, longitude, altitude: 0 };
  const event = (body, kind) => {
    const r = swe.riseTransit(jd0, body, place, kind);
    if (!r.occurs || r.jd === null) return null;
    const value = localIsoFromJd(r.jd, offset);
    // Never display the following/previous local date's lunar crossing as
    // today's moonrise or moonset when no crossing occurs on this date.
    return value.slice(0, 10) === dateText ? value : null;
  };
  // Keep both solar events anchored to the requested local calendar date.
  // Some rise/set wrappers can return the next crossing when the search epoch
  // is near a local-day boundary; reject out-of-date results and use the
  // location-aware NOAA fallback in panchang-daily.js instead.
  let sunRise = event(Body.Sun, RiseTransit.Rise | RiseTransit.HinduRising);
  let sunSet = event(Body.Sun, RiseTransit.Set | RiseTransit.HinduRising);
  if (sunRise && sunRise.slice(0, 10) !== dateText) sunRise = null;
  if (sunSet && sunSet.slice(0, 10) !== dateText) sunSet = null;

  // Sunrise must be earlier than sunset on the same local date. If a wrapper
  // returns the two crossings in reverse order, normalize them before exposing
  // the API fields so labels and dependent muhurta calculations cannot invert.
  if (sunRise && sunSet && Date.parse(sunRise) > Date.parse(sunSet)) {
    const temp = sunRise;
    sunRise = sunSet;
    sunSet = temp;
  }
  return {
    sun: {
      rise: sunRise,
      set: sunSet,
      method: 'Swiss Ephemeris Hindu rising (disc centre, no refraction); date/order checked'
    },
    moon: {
      rise: event(Body.Moon, RiseTransit.Rise),
      set: event(Body.Moon, RiseTransit.Set),
      method: 'Swiss Ephemeris rise/set'
    }
  };
}

// Annual sidereal sign ingresses. Moon is deliberately excluded from this list.
function annualGrahaTransits(swe, startJd, endJd, offset, Body, Flag) {
  const bodies = [
    ['सूर्य', Body.Sun], ['बुध', Body.Mercury], ['शुक्र', Body.Venus],
    ['मंगल', Body.Mars], ['गुरु', Body.Jupiter], ['शनि', Body.Saturn],
    ['राहु', Body.MeanNode]
  ];
  const events = [];
  const longitudeAt = (body, jd) => norm(swe.calc(jd, body, { flags: Flag.Sidereal }).longitude);
  for (const [name, body] of bodies) {
    let previousJd = startJd;
    let previousSign = Math.floor(longitudeAt(body, previousJd) / 30);
    for (let t = startJd + 0.5; t <= endJd + 1e-8; t += 0.5) {
      const currentJd = Math.min(t, endJd);
      const currentSign = Math.floor(longitudeAt(body, currentJd) / 30);
      if (currentSign !== previousSign) {
        let lo = previousJd, hi = currentJd;
        for (let i = 0; i < 40; i++) {
          const mid = (lo + hi) / 2;
          if (Math.floor(longitudeAt(body, mid) / 30) === previousSign) lo = mid;
          else hi = mid;
        }
        const ingressJd = (lo + hi) / 2;
        const newSign = Math.floor(longitudeAt(body, Math.min(endJd, ingressJd + 1 / 86400)) / 30);
        events.push({
          type: 'graha', name, from: RASHIS[previousSign], to: RASHIS[newSign],
          at: localIsoFromJd(ingressJd, offset), jd: ingressJd
        });
        if (name === 'राहु') {
          events.push({
            type: 'graha', name: 'केतु',
            from: RASHIS[(previousSign + 6) % 12],
            to: RASHIS[(newSign + 6) % 12],
            at: localIsoFromJd(ingressJd, offset), jd: ingressJd
          });
        }
      }
      previousJd = currentJd;
      previousSign = currentSign;
      if (currentJd >= endJd) break;
    }
  }
  return events.sort((a, b) => a.jd - b.jd).map(({ jd, ...event }) => event);
}


function dailyAngaIntervals(swe, dateText, offset, Body, Flag) {
  const start = localMidnightJd(swe, dateText, offset);
  const end = start + 1;
  const result = { karana: [], nakshatra: [] };
  for (const key of Object.keys(result)) {
    let cursor = start;
    for (let guard = 0; guard < 8 && cursor < end; guard++) {
      const sample = Math.min(end - 1e-8, cursor + 1e-8);
      const index = indices(swe, sample, Body, Flag)[key];
      const boundary = nextBoundary(swe, sample, key, Body, Flag);
      const stop = boundary === null ? end : Math.min(end, boundary);
      if (stop <= cursor) break;
      result[key].push({ index, start: cursor, end: stop });
      cursor = stop + 1e-8;
    }
  }
  return result;
}


function tithiIntervalsAround(swe, jd, Body, Flag, offset) {
  // Return exact Swiss Ephemeris tithi spans covering the requested local
  // date and two surrounding days on either side. This is needed because
  // Ekadashi is decided against local sunrise and Arunodaya, not midnight.
  const start = jd - 2.5;
  const end = jd + 3.5;
  const intervals = [];
  let cursor = start;
  for (let guard = 0; guard < 12 && cursor < end; guard++) {
    const sample = cursor + 1e-8;
    const index = indices(swe, sample, Body, Flag).tithi;
    const boundary = nextBoundary(swe, sample, 'tithi', Body, Flag);
    const stop = boundary === null ? end : Math.min(end, boundary);
    if (stop <= cursor) break;
    intervals.push({
      index,
      start: localIsoFromJd(cursor, offset),
      end: localIsoFromJd(stop, offset)
    });
    cursor = stop + 1e-8;
  }
  return intervals;
}

function nakshatraIntervalsAround(swe, jd, Body, Flag, offset) {
  const start = jd - 2.5, end = jd + 3.5, intervals = [];
  let cursor = start;
  for (let guard = 0; guard < 8 && cursor < end; guard++) {
    const sample = cursor + 1e-8;
    const index = indices(swe, sample, Body, Flag).nakshatra;
    const boundary = nextBoundary(swe, sample, 'nakshatra', Body, Flag);
    const stop = boundary === null ? end : Math.min(end, boundary);
    if (stop <= cursor) break;
    intervals.push({ index, start: localIsoFromJd(cursor, offset), end: localIsoFromJd(stop, offset) });
    cursor = stop + 1e-8;
  }
  return intervals;
}

function lunationBoundaries(swe, jd, Body, Flag, offset) {
  const start = jd - 35, end = jd + 35, step = 0.25;
  let previousJd = start;
  let previousTithi = indices(swe, start, Body, Flag).tithi;
  let previous = null, next = null;
  for (let t = start + step; t <= end + 1e-8; t += step) {
    const currentJd = Math.min(t, end);
    const currentTithi = indices(swe, currentJd, Body, Flag).tithi;
    if (previousTithi === 29 && currentTithi === 0) {
      let lo = previousJd, hi = currentJd;
      for (let i = 0; i < 42; i++) {
        const mid = (lo + hi) / 2;
        if (indices(swe, mid, Body, Flag).tithi === 29) lo = mid;
        else hi = mid;
      }
      const crossing = (lo + hi) / 2;
      if (crossing < jd) previous = crossing;
      else if (next === null) next = crossing;
    }
    previousJd = currentJd;
    previousTithi = currentTithi;
    if (currentJd >= end) break;
  }
  const solarSignAt = at => Math.floor(norm(swe.calc(at, Body.Sun, { flags: Flag.Sidereal }).longitude) / 30);
  return {
    previous: previous === null ? null : { jd: previous, at: localIsoFromJd(previous, offset), solarSign: solarSignAt(previous) },
    next: next === null ? null : { jd: next, at: localIsoFromJd(next, offset), solarSign: solarSignAt(next) }
  };
}

function karanaName(n) {
  if (n === 0) return 'किंस्तुघ्न';
  if (n >= 57) return ['शकुनि','चतुष्पद','नाग'][n - 57] || 'नाग';
  return KARANAS[(n - 1) % 7];
}

async function createEngine(ayanamsha = 'lahiri', year = new Date().getUTCFullYear()) {
  const lib = await import('@kuntay/swisseph');
  const { createSwissEph, Body, Flag, Ayanamsa, RiseTransit, FetchEphemeris } = lib;
  // Load the exact year chunk through the package's supported loader. This
  // avoids fragile package-subpath require.resolve() calls that fail under
  // Node package exports/Vercel's bundled runtime.
  const swe = await createSwissEph();
  try {
    const source = new FetchEphemeris();
    const loaded = await swe.loadEphemeris(source, { fromYear: year, toYear: year });
    if (loaded.missing && loaded.missing.length) {
      throw new Error('Swiss Ephemeris data files missing: ' + loaded.missing.join(', '));
    }
    const siderealMode = ayanamsha === 'raman' ? Ayanamsa.Raman
      : ayanamsha === 'kp' ? Ayanamsa.KrishnamurtiVp291 : Ayanamsa.Lahiri;
    swe.setSiderealMode(siderealMode);
    return { swe, Body, Flag, RiseTransit, version: swe.version };
  } catch (error) {
    swe.dispose();
    throw error;
  }
}

async function calculate(input = {}) {
  const dateText = input.date || new Date().toISOString().slice(0, 10);
  const timeText = input.time || '12:00:00';
  const [y, m, d] = dateText.split('-').map(Number);
  const [hh, mm, ss = 0] = timeText.split(':').map(Number);
  const offset = input.timezone === undefined ? 5.5 : Number(input.timezone);
  if (!Number.isFinite(offset) || offset < -12 || offset > 14) throw new Error('अमान्य timezone offset।');
  const latitude = Number(input.latitude || 0);
  const longitude = Number(input.longitude || 0);
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) throw new Error('अमान्य स्थान निर्देशांक।');
  const utc = new Date(Date.UTC(y, m - 1, d, hh, mm, ss) - offset * 3600000);
  const ayanamshaSystem = String(input.ayanamsha || 'lahiri').toLowerCase();
  const { swe, Body, Flag, RiseTransit, version } = await createEngine(ayanamshaSystem, y);
  try {
    const jd = swe.julianDay(
      utc.getUTCFullYear(), utc.getUTCMonth() + 1, utc.getUTCDate(),
      utc.getUTCHours() + utc.getUTCMinutes() / 60 + utc.getUTCSeconds() / 3600
    );
    const ay = swe.ayanamsa(jd);
    const tropicalSun = swe.calc(jd, Body.Sun);
    const tropicalMoon = swe.calc(jd, Body.Moon);
    const sidereal = indices(swe, jd, Body, Flag);

    const tithiIndex = sidereal.tithi;
    const limbs = {
      tithi: (tithiIndex < 15 ? 'शुक्ल पक्ष' : 'कृष्ण पक्ष') + ' • ' +
        (tithiIndex === 29 ? 'अमावस्या' : (tithiIndex === 14 ? 'पूर्णिमा' : TITHI_NAMES[tithiIndex % 15])),
      tithiNumber: tithiIndex + 1,
      nakshatra: NAKSHATRAS[sidereal.nakshatra],
      nakshatraPada: Math.floor((sidereal.moon % NAK_SPAN) / (360 / 108)) + 1,
      yoga: YOGAS[sidereal.yoga],
      karana: karanaName(sidereal.karana)
    };

    const endsAt = {};
    for (const key of ['tithi', 'nakshatra', 'yoga', 'karana']) {
      const boundary = nextBoundary(swe, jd, key, Body, Flag);
      endsAt[key] = boundary === null ? null : localIsoFromJd(boundary, offset);
    }

    const grahas = BODY_NAMES.map(([name, bodyName]) => {
      const body = Body[bodyName];
      const p = swe.calc(jd, body, { flags: Flag.Sidereal });
      const longitude = norm(p.longitude);
      return {
        name, longitude: Number(longitude.toFixed(6)),
        rashi: RASHIS[Math.floor(longitude / 30)],
        degrees: Number((longitude % 30).toFixed(6)),
        retrograde: p.longitudeSpeed < 0,
        calculation: p.ephemeris === 'swiss' ? 'Swiss Ephemeris' : 'Moshier fallback',
        ephemeris: p.ephemeris
      };
    });
    const node = swe.calc(jd, Body.MeanNode, { flags: Flag.Sidereal });
    const rahu = norm(node.longitude);
    grahas.push({
      name: 'राहु', longitude: Number(rahu.toFixed(6)),
      rashi: RASHIS[Math.floor(rahu / 30)], degrees: Number((rahu % 30).toFixed(6)),
      retrograde: node.longitudeSpeed < 0, calculation: node.ephemeris, ephemeris: node.ephemeris
    });
    const ketu = norm(rahu + 180);
    grahas.push({
      name: 'केतु', longitude: Number(ketu.toFixed(6)),
      rashi: RASHIS[Math.floor(ketu / 30)], degrees: Number((ketu % 30).toFixed(6)),
      retrograde: node.longitudeSpeed < 0, calculation: 'राहु के विपरीत', ephemeris: node.ephemeris
    });

    const houses = swe.houses(jd, latitude, longitude, 'W', { flags: Flag.Sidereal });
    const lagna = norm(houses.ascendant);
    const lagnaIndex = Math.floor(lagna / 30);
    const kundali = {
      lagna: { longitude: Number(lagna.toFixed(6)), rashi: RASHIS[lagnaIndex], degrees: Number((lagna % 30).toFixed(6)) },
      houses: Array.from({ length: 12 }, (_, i) => ({
        house: i + 1, rashi: RASHIS[(lagnaIndex + i) % 12],
        signIndex: (lagnaIndex + i) % 12, grahas: []
      }))
    };
    grahas.forEach(g => {
      const house = ((RASHIS.indexOf(g.rashi) - lagnaIndex + 12) % 12) + 1;
      g.house = house;
      kundali.houses[house - 1].grahas.push(g);
    });

    const models = [...new Set(grahas.map(g => g.ephemeris))];
    const riseSet = riseSetForLocalDate(swe, dateText, latitude, longitude, offset, Body, RiseTransit);
    // These two datasets are consumed by api/panchang.js for daily Bhadra/Varjya
    // windows and lunar-month boundaries. Define them before returning the result.
    const angaIntervals = dailyAngaIntervals(swe, dateText, offset, Body, Flag);
    const tithiIntervals = tithiIntervalsAround(swe, jd, Body, Flag, offset);
    const nakshatraIntervals = nakshatraIntervalsAround(swe, jd, Body, Flag, offset);
    const lunation = lunationBoundaries(swe, jd, Body, Flag, offset);
    const annualStart = Number.isFinite(input.transitStartJd) ? input.transitStartJd : localMidnightJd(swe, y + '-01-01', offset);
    const annualEnd = Number.isFinite(input.transitEndJd) ? input.transitEndJd : localMidnightJd(swe, (y + 1) + '-01-01', offset);
    const cacheKey = [annualStart.toFixed(5), annualEnd.toFixed(5), offset, ayanamshaSystem].join('|');
    let annualTransits = annualTransitCache.get(cacheKey);
    if (!annualTransits) {
      annualTransits = annualGrahaTransits(swe, annualStart, annualEnd, offset, Body, Flag);
      annualTransitCache.set(cacheKey, annualTransits);
      if (annualTransitCache.size > 8) annualTransitCache.delete(annualTransitCache.keys().next().value);
    }
    const nextEvents = annualTransits.filter(event => {
      const at = new Date(event.at).getTime();
      return at >= utc.getTime() && at <= utc.getTime() + 30 * 86400000;
    });
    return {
      engine: 'Swiss Ephemeris 2.10.03 WASM',
      engineVersion: version,
      julianDay: Number(jd.toFixed(8)),
      utc: utc.toISOString(),
      ayanamsha: { system: ayanamshaSystem, degrees: Number(ay.toFixed(8)), status: 'Swiss Ephemeris' },
      positions: {
        sun: { tropicalLongitude: Number(norm(tropicalSun.longitude).toFixed(8)), siderealLongitude: Number(norm(sidereal.sun).toFixed(8)) },
        moon: { tropicalLongitude: Number(norm(tropicalMoon.longitude).toFixed(8)), siderealLongitude: Number(norm(sidereal.moon).toFixed(8)) }
      },
      limbs, grahas, kundali, endsAt, riseSet, annualTransits, nextEvents, angaIntervals, tithiIntervals, nakshatraIntervals, lunation,
      ephemerisModels: models,
      accuracyNotice: models.every(x => x === 'swiss')
        ? 'तिथि, नक्षत्र, योग, करण, ग्रह-स्थिति, लग्न, सूर्योदय/सूर्यास्त, चन्द्रोदय/चन्द्रास्त और वार्षिक ग्रह-प्रवेश Swiss Ephemeris से निकाले गए हैं। प्रकाशित काशी/ऋषिकेश पंचांग से पर्व-निर्णय और स्थानीय नियमों का स्वतंत्र मिलान अभी शेष है।'
        : 'इस तारीख के लिए Swiss Ephemeris में कुछ गणनाएँ Moshier fallback पर गई हैं। प्रकाशित काशी/ऋषिकेश पंचांग से पर्व-निर्णय और स्थानीय नियमों का स्वतंत्र मिलान अभी शेष है।'
    };
  } finally {
    swe.dispose();
  }
}

module.exports = { calculate };
