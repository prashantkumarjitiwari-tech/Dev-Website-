'use strict';

// Kashi Vishwanath Panchang is also commonly called Hrishikesh Panchang.
// Keep both UI choices for convenience, but point them to the same
// documented publication lineage rather than inventing two different formulae.
const profiles = {
  kashi_vishwanath: {
    id: 'kashi_vishwanath',
    label: 'काशी विश्वनाथ पंचांग',
    canonicalId: 'kashi_vishwanath_hrishikesh',
    aliasOf: null,
    calculation: 'drik',
    ayanamsha: 'lahiri',
    monthSystem: 'purnimanta',
    dayBoundary: 'local_sunrise',
    status: 'implemented_provisional',
    description: 'काशी विश्वनाथ / ऋषिकेश पंचांग परंपरा; दृक-लाहिड़ी आधार। प्रकाशित संस्करण से परीक्षण जारी।'
  },
  rishikesh: {
    id: 'rishikesh',
    label: 'ऋषिकेश पंचांग',
    canonicalId: 'kashi_vishwanath_hrishikesh',
    aliasOf: 'kashi_vishwanath',
    calculation: 'drik',
    ayanamsha: 'lahiri',
    monthSystem: 'purnimanta',
    dayBoundary: 'local_sunrise',
    status: 'alias_same_publication',
    description: 'काशी विश्वनाथ पंचांग का प्रचलित दूसरा नाम (ऋषिकेश पंचांग); अलग गणितीय पद्धति नहीं।'
  },
  drik: {
    id: 'drik',
    label: 'स्वतंत्र दृक गणना',
    canonicalId: 'independent_drik',
    aliasOf: null,
    calculation: 'drik',
    ayanamsha: 'lahiri',
    monthSystem: 'purnimanta',
    dayBoundary: 'local_sunrise',
    status: 'implemented_provisional',
    description: 'स्वतंत्र खगोलीय दृक गणना; काशी/ऋषिकेश प्रकाशन का विकल्प नहीं।'
  }
};

const ayanamshas = {
  lahiri: { id: 'lahiri', label: 'लाहिड़ी (चित्रपक्ष)', status: 'approximate_in_current_engine' },
  kp: { id: 'kp', label: 'के.पी. (Krishnamurti)', status: 'approximate_in_current_engine' },
  raman: { id: 'raman', label: 'रमन', status: 'approximate_in_current_engine' }
};

const observanceRules = {
  smarta: {
    id: 'smarta', label: 'स्मार्त',
    dayReference: 'local_sunrise_tithi',
    rule: 'व्रत-तिथि का प्राथमिक निर्णय स्थानीय सूर्योदय पर विद्यमान तिथि से।',
    status: 'reference_rule_defined_festival_validation_pending'
  },
  vaishnava: {
    id: 'vaishnava', label: 'वैष्णव',
    dayReference: 'arunodaya_and_sunrise',
    arunodayaMinutesBeforeSunrise: 96,
    rule: 'अरुणोदय (सूर्योदय से 96 मिनट पूर्व) और सूर्योदय पर दशमी-विद्धा/एकादशी की स्थिति; महाद्वादशी तथा पारण के लिए अलग निर्णय आवश्यक।',
    status: 'reference_rule_defined_festival_validation_pending'
  },
  braj: {
    id: 'braj', label: 'ब्रज',
    dayReference: 'arunodaya_and_sunrise',
    arunodayaMinutesBeforeSunrise: 96,
    rule: 'ब्रज-वैष्णव परंपरा: अरुणोदय (96 मिनट पूर्व) और सूर्योदय की तिथि; दशमी-विद्धा, महाद्वादशी और पारण का पृथक निर्णय आवश्यक।',
    status: 'reference_rule_defined_festival_validation_pending'
  }
};

function resolveSelection(query = {}) {
  const p = profiles[query.profile] ? query.profile : 'kashi_vishwanath';
  const a = ayanamshas[query.ayanamsha] ? query.ayanamsha : profiles[p].ayanamsha;
  const o = observanceRules[query.observance] ? query.observance : 'braj';
  return { profile: profiles[p], ayanamsha: ayanamshas[a], observance: observanceRules[o] };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const q = req.query || {};
  const selected = resolveSelection(q);
  const lat = Number(q.lat), lon = Number(q.lon);
  const custom = Number.isFinite(lat) && Number.isFinite(lon) && lat >= 6 && lat <= 38 && lon >= 68 && lon <= 98;
  const location = custom
    ? { name: String(q.location || 'चयनित स्थान').trim().slice(0,100) || 'चयनित स्थान', latitude: lat, longitude: lon, timezone: 'Asia/Kolkata' }
    : { name: 'श्रीधाम वृंदावन', latitude: 27.565, longitude: 77.659, timezone: 'Asia/Kolkata' };
  return res.status(200).json({
    location,
    defaults: { profile: 'kashi_vishwanath', ayanamsha: 'lahiri', observance: 'braj' },
    selected,
    options: { profiles: Object.values(profiles), ayanamshas: Object.values(ayanamshas), observanceRules: Object.values(observanceRules) },
    methodology: {
      astronomicalBasis: 'Drik Ganita',
      siderealReference: 'Lahiri / Chitrapaksha',
      dailyReading: 'स्थानीय सूर्योदय पर लागू अंग',
      observance: 'स्मार्त में सूर्योदय-तिथि; वैष्णव/ब्रज में अरुणोदय (96 मिनट पूर्व) और सूर्योदय की संयुक्त जाँच। एकादशी/महाद्वादशी/पारण के पूर्ण निर्णय को प्रकाशित वार्षिक पंचांग से सत्यापन के बाद ही प्रमाणित माना जाएगा.',
      lunarMonth: 'Purnimanta',
      note: 'काशी विश्वनाथ पंचांग को ऋषिकेश पंचांग भी कहा जाता है; दोनों नामों के लिए एक ही प्रकाशित परंपरा रखी गई है। स्वतंत्र दृक विकल्प अलग है। Swiss Ephemeris खगोलीय गणना का आधार है; प्रकाशित काशी/ऋषिकेश पंचांग से संख्यात्मक तुलना और स्थानीय व्रत-निर्णय का सत्यापन अलग से आवश्यक है।'
    }
  });
};

module.exports.resolveSelection = resolveSelection;
