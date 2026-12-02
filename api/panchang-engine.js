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

    // Keep the existing sunrise/moonrise and ingress fields available for the
    // current UI. Those supplemental fields remain explicitly approximate
    // until they too are moved onto Swiss Ephemeris.
    const provisional = astronomy.calculate(input);
    let result;
    try {
      const precise = await swissAstronomy.calculate(input);
      result = {
        ...provisional,
        ...precise,
        riseSet: provisional.riseSet,
        nextEvents: provisional.nextEvents,
        supplementalApproximate: ['सूर्योदय/सूर्यास्त/चन्द्रोदय/चन्द्रास्त', 'अगली राशि-प्रवेश घटनाएँ']
      };
      result.accuracyNotice += ' सूर्योदय/चन्द्रोदय और अगली राशि-प्रवेश घटनाएँ अभी पुराने अनुमानित मॉड्यूल से आती हैं; इन्हें Swiss Ephemeris पर स्थानांतरित करना बाकी है।';
    } catch (swissError) {
      result = provisional;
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
