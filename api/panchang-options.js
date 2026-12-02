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
  smarta: { id: 'smarta', label: 'स्मार्त', status: 'planned_validation' },
  vaishnava: { id: 'vaishnava', label: 'वैष्णव', status: 'planned_validation' },
  braj: { id: 'braj', label: 'ब्रज', status: 'planned_validation' }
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
  return res.status(200).json({
    location: { name: 'श्रीधाम वृंदावन', latitude: 27.565, longitude: 77.659, timezone: 'Asia/Kolkata' },
    defaults: { profile: 'kashi_vishwanath', ayanamsha: 'lahiri', observance: 'braj' },
    selected,
    options: { profiles: Object.values(profiles), ayanamshas: Object.values(ayanamshas), observanceRules: Object.values(observanceRules) },
    methodology: {
      astronomicalBasis: 'Drik Ganita',
      siderealReference: 'Lahiri / Chitrapaksha',
      dailyReading: 'स्थानीय सूर्योदय पर लागू अंग',
      lunarMonth: 'Purnimanta',
      note: 'काशी विश्वनाथ पंचांग को ऋषिकेश पंचांग भी कहा जाता है; दोनों नामों के लिए एक ही प्रकाशित परंपरा रखी गई है। स्वतंत्र दृक विकल्प अलग है। वर्तमान खगोलीय सूत्र प्रारंभिक हैं और प्रकाशित पंचांग से संख्यात्मक सत्यापन बाकी है।'
    }
  });
};

module.exports.resolveSelection = resolveSelection;
