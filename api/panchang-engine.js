'use strict';
const astronomy = require('./panchang-astronomy');
const swissAstronomy = require('./panchang-swiss');
const { resolveSelection } = require('./panchang-options');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const q = req.query || {};
    const selected = resolveSelection(q);
    // Kashi Vishwanath / Hrishikesh uses Lahiri. Other selectable modes
    // are passed to Swiss Ephemeris by the adapter.
    const isPublishedProfile = selected.profile.id === 'kashi_vishwanath' || selected.profile.id === 'rishikesh';
    const ayanamsha = isPublishedProfile ? 'lahiri' : selected.ayanamsha.id;
    const input = {
      date: q.date,
      time: q.time || '12:00:00',
      timezone: q.timezone || '5.5',
      latitude: q.latitude === undefined ? 27.565 : Number(q.latitude),
      longitude: q.longitude === undefined ? 77.659 : Number(q.longitude),
      ayanamsha
    };

    let result;
    try {
      result = await swissAstronomy.calculate(input);
    } catch (swissError) {
      // Keep the endpoint available if the WASM package/data cannot initialise,
      // but never disguise the lower-precision fallback.
      result = astronomy.calculate(input);
      result.engine = 'independent-meeus-lite-fallback';
      result.precisionFallbackReason = swissError.message || 'Swiss Ephemeris unavailable';
      result.accuracyNotice = 'Swiss Ephemeris प्रारम्भ नहीं हो सका; इस उत्तर में केवल प्रारंभिक Meeus-lite fallback है। इसे धार्मिक निर्णय का अंतिम आधार न मानें।';
    }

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
      astronomicalBasis: result.engine && result.engine.startsWith('Swiss Ephemeris')
        ? 'Swiss Ephemeris 2.10.03 (Drik-style astronomical positions)'
        : 'Meeus-lite provisional fallback',
      ayanamsha: ayanamsha === 'lahiri' ? 'Lahiri / Chitrapaksha' : ayanamsha,
      readingConvention: 'ग्रह-स्थिति अनुरोधित समय पर; पंचांग दिन स्थानीय सूर्योदय से',
      lunarMonthSystem: selected.profile.monthSystem,
      validation: 'ग्रह-स्थिति और अंग-सीमा के लिए उच्च-परिशुद्धता खगोलीय गणना जोड़ी गई है; प्रकाशित काशी/ऋषिकेश पंचांग से पर्व-निर्णय, सूर्योदय-आधारित दिन-सीमा और स्थानीय नियमों का मिलान अभी शेष है।'
    };
    return res.status(200).json(result);
  } catch (error) {
    return res.status(400).json({ error: error.message || 'Invalid Panchang engine request' });
  }
};
