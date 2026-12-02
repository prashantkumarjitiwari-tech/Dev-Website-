'use strict';
const astronomy = require('./panchang-astronomy');
const { resolveSelection } = require('./panchang-options');

module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const q = req.query || {};
    const selected = resolveSelection(q);
    // A named Panchang profile selects its documented convention. Do not allow
    // a URL parameter to silently change Lahiri for the Kashi/Hrishikesh profile.
    const isPublishedProfile = selected.profile.id === 'kashi_vishwanath' || selected.profile.id === 'rishikesh';
    const ayanamsha = isPublishedProfile ? 'lahiri' : selected.ayanamsha.id;
    const result = astronomy.calculate({
      date: q.date,
      time: q.time || '12:00:00',
      timezone: q.timezone || '5.5',
      latitude: q.latitude === undefined ? 27.565 : Number(q.latitude),
      longitude: q.longitude === undefined ? 77.659 : Number(q.longitude),
      ayanamsha
    });
    result.profile = {
      id: selected.profile.id,
      label: selected.profile.label,
      canonicalId: selected.profile.canonicalId,
      aliasOf: selected.profile.aliasOf,
      calculation: selected.profile.calculation,
      ayanamsha,
      lunarMonthSystem: selected.profile.monthSystem,
      observance: selected.observance,
      status: selected.profile.status
    };
    result.methodology = {
      astronomicalBasis: 'Drik Ganita',
      ayanamsha: ayanamsha === 'lahiri' ? 'Lahiri / Chitrapaksha' : ayanamsha,
      readingConvention: 'ग्रह-स्थिति अनुरोधित समय पर; पंचांग दिन स्थानीय सूर्योदय से',
      lunarMonthSystem: selected.profile.monthSystem,
      validation: 'प्रारंभिक स्वतंत्र गणना; प्रकाशित काशी/ऋषिकेश संस्करण से तिथि-समय और पर्व-निर्णय का परीक्षण शेष।'
    };
    return res.status(200).json(result);
  } catch (error) {
    return res.status(400).json({ error: error.message || 'Invalid Panchang engine request' });
  }
};
