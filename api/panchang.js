'use strict';

// Fully local Panchang endpoint. No third-party Panchang API is called.
const RASHI_NAMES_FOR_API = ['मेष','वृषभ','मिथुन','कर्क','सिंह','कन्या','तुला','वृश्चिक','धनु','मकर','कुम्भ','मीन'];
const LAT = 27.565;
const LON = 77.659;
const TZ_OFFSET = 5.5;
const TIME_ZONE = 'Asia/Kolkata';
const astronomy = require('./panchang-astronomy');
const daily = require('./panchang-daily');

function todayIST() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(new Date());
  const p = Object.fromEntries(parts.map(x => [x.type, x.value]));
  return { year: Number(p.year), month: Number(p.month), date: Number(p.day) };
}
function currentTimeIST() {
  return new Intl.DateTimeFormat('en-GB',{timeZone:TIME_ZONE,hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(new Date());
}
function formatTime(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hour12: false
  }).format(date);
}
const NAKSHATRA_NAMES=['अश्विनी','भरणी','कृत्तिका','रोहिणी','मृगशिरा','आर्द्रा','पुनर्वसु','पुष्य','आश्लेषा','मघा','पूर्वाफाल्गुनी','उत्तराफाल्गुनी','हस्त','चित्रा','स्वाती','विशाखा','अनुराधा','ज्येष्ठा','मूल','पूर्वाषाढ़ा','उत्तराषाढ़ा','श्रवण','धनिष्ठा','शतभिषा','पूर्वाभाद्रपद','उत्तराभाद्रपद','रेवती'];
// विषघटी की पारंपरिक आरंभ-घटी; रोहिणी का 40 घटी मान प्रकाशित सारणियों में अनुमानित है।
const VARJYA_GHATI=[50,24,30,40,14,21,30,20,32,30,20,18,21,20,14,14,10,14,56,24,20,10,10,18,16,24,30];
// अमृत काल की आरंभ-घटी; प्रत्येक नक्षत्र में चार घटी की अवधि।
const AMRIT_GHATI=[42,48,54,52,38,35,54,44,56,54,44,42,45,44,38,38,34,38,44,48,44,34,34,42,40,48,54];
function localDateJd(date, hour=0){
  const [y,m,d]=date.split('-').map(Number);
  return astronomy.julianDay(new Date(Date.UTC(y,m-1,d,hour)-TZ_OFFSET*3600000));
}
function jdIso(jd){return new Date((jd-2440587.5)*86400000).toISOString();}
function isVishti(index){return index>=1&&index<=56&&index%7===0;}
function calculateBhadraAndVarjya(date,system,angaIntervals){
  if(angaIntervals && Array.isArray(angaIntervals.karana) && Array.isArray(angaIntervals.nakshatra)){
    const start=localDateJd(date,0),end=start+1,bhadra=[],varjya=[],amrit=[];
    for(const segment of angaIntervals.karana){
      const n=segment.index;
      if(isVishti(n) && segment.end>start && segment.start<end){
        bhadra.push({name:'भद्रा (विष्टि करण)',start:jdIso(Math.max(segment.start,start)),end:jdIso(Math.min(segment.end,end))});
      }
    }
    for(const segment of angaIntervals.nakshatra){
      const n=segment.index,span=segment.end-segment.start;
      if(n<0||n>=VARJYA_GHATI.length||span<=0)continue;
      const vStart=segment.start+span*VARJYA_GHATI[n]/60;
      const vEnd=segment.start+span*(VARJYA_GHATI[n]+4)/60;
      if(vEnd>start&&vStart<end)varjya.push({
        name:'वर्ज्य काल • '+NAKSHATRA_NAMES[n],
        start:jdIso(Math.max(vStart,start)),end:jdIso(Math.min(vEnd,end)),
        nakshatra:NAKSHATRA_NAMES[n]
      });
      const aStart=segment.start+span*AMRIT_GHATI[n]/60;
      const aEnd=segment.start+span*(AMRIT_GHATI[n]+4)/60;
      if(aEnd>start&&aStart<end)amrit.push({name:'अमृत काल • '+NAKSHATRA_NAMES[n],start:jdIso(Math.max(aStart,start)),end:jdIso(Math.min(aEnd,end)),nakshatra:NAKSHATRA_NAMES[n]});
    }
    return {bhadra,varjya,amrit,calculation:'Swiss Ephemeris anga boundaries'};
  }
  const start=localDateJd(date,0),end=start+1;
  const bhadra=[],varjya=[],amrit=[];
  let cursor=start;
  for(let guard=0;guard<12&&cursor<end;guard++){
    const ix=astronomy.limbIndices(cursor+1e-8,system);
    const boundary=astronomy.nextBoundary(cursor+1e-8,'karana',system);
    if(!boundary||boundary<=cursor)break;
    if(isVishti(ix.karana)&&boundary>start&&cursor<end){
      bhadra.push({name:'भद्रा (विष्टि करण)',start:jdIso(Math.max(cursor,start)),end:jdIso(Math.min(boundary,end))});
    }
    cursor=boundary+1e-8;
  }
  cursor=start;
  for(let guard=0;guard<5&&cursor<end;guard++){
    const ix=astronomy.limbIndices(cursor+1e-8,system);
    const boundary=astronomy.nextBoundary(cursor+1e-8,'nakshatra',system);
    if(!boundary||boundary<=cursor)break;
    const n=ix.nakshatra,span=boundary-cursor;
    const vStart=cursor+span*VARJYA_GHATI[n]/60;
    const vEnd=cursor+span*(VARJYA_GHATI[n]+4)/60;
    if(vEnd>start&&vStart<end)varjya.push({name:'वर्ज्य काल • '+NAKSHATRA_NAMES[n],start:jdIso(Math.max(vStart,start)),end:jdIso(Math.min(vEnd,end)),nakshatra:NAKSHATRA_NAMES[n]});
    const aStart=cursor+span*AMRIT_GHATI[n]/60;
    const aEnd=cursor+span*(AMRIT_GHATI[n]+4)/60;
    if(aEnd>start&&aStart<end)amrit.push({name:'अमृत काल • '+NAKSHATRA_NAMES[n],start:jdIso(Math.max(aStart,start)),end:jdIso(Math.min(aEnd,end)),nakshatra:NAKSHATRA_NAMES[n]});
    cursor=boundary+1e-8;
  }
  return {bhadra,varjya,amrit,calculation:'Meeus provisional fallback'};
}
const SAMVATSARA_NAMES=['प्रभव','विभव','शुक्ल','प्रमोद','प्रजापति','आङ्गिरस','श्रीमुख','भाव','युव','धाता','ईश्वर','बहुधान्य','प्रमाथी','विक्रम','वृष','चित्रभानु','स्वभानु','तारण','पार्थिव','व्यय','सर्वजित्','सर्वधारी','विरोधी','विकृति','खर','नन्दन','विजय','जय','मन्मथ','दुर्मुख','हेमलम्बी','विलम्बी','विकारी','शार्वरी','प्लव','शुभकृत्','शोभकृत्','क्रोधी','विश्वावसु','पराभव','प्लवंग','कीलक','सौम्य','साधारण','विरोधकृत्','परिधावी','प्रमादी','आनन्द','राक्षस','अनल','पिङ्गल','कालयुक्ति','सिद्धार्थी','रौद्र','दुर्मति','दुन्दुभि','रुधिरोद्गारी','रक्ताक्ष','क्रोधन','क्षय'];
const RASHI_NAMES=['मेष','वृषभ','मिथुन','कर्क','सिंह','कन्या','तुला','वृश्चिक','धनु','मकर','कुम्भ','मीन'];
const LUNAR_MONTHS=['चैत्र','वैशाख','ज्येष्ठ','आषाढ़','श्रावण','भाद्रपद','आश्विन','कार्तिक','मार्गशीर्ष','पौष','माघ','फाल्गुन'];
function findLunationNewMoon(jd, direction, system) {
  // Find the nearest 29 -> 0 tithi transition, sampling every six hours.
  let previous=jd;
  let previousIndex=astronomy.limbIndices(previous,system).tithi;
  for(let step=1;step<=160;step++){
    const current=jd+direction*step/4;
    const currentIndex=astronomy.limbIndices(current,system).tithi;
    const older=direction<0?current:previous;
    const newer=direction<0?previous:current;
    const olderIndex=direction<0?currentIndex:previousIndex;
    const newerIndex=direction<0?previousIndex:currentIndex;
    if(olderIndex===29&&newerIndex===0){
      let lo=older,hi=newer;
      for(let i=0;i<42;i++){
        const mid=(lo+hi)/2;
        if(astronomy.limbIndices(mid,system).tithi===29)lo=mid;
        else hi=mid;
      }
      return hi;
    }
    previous=current;
    previousIndex=currentIndex;
  }
  return null;
}
function siderealSolarSign(jd,system){
  const tropical=astronomy.solarLongitude(jd);
  const ay=astronomy.ayanamsha(jd,system);
  return Math.floor((((tropical-ay)%360)+360)%360/30);
}

// उत्तर भारतीय बृहस्पति-संवत्सर: सूर्य-सिद्धान्त के बीज-सहित नियम
// (The Hindu Calendar, Art. 59c). गणना apparent मेष-संक्रान्ति से होती है:
// (Kali-expired × 117 − 60) / 10000; पूर्ण भाग को Kali-वर्ष + 27 में जोड़कर
// 60 से भाग देने पर उस सौर वर्ष के आरम्भ का संवत्सर मिलता है।
// शेषांश से वर्तमान संवत्सर के अंत तक का समय:
// ((10000 − शेष) × 361 / 10000) दिन + 15 पला.
const JOVIAN_YEAR_DAYS = 361.034651064; // Surya-Siddhanta with-bija: 4332.415812768 / 12
function apparentMeshaIngress(year, system) {
  const start = astronomy.julianDay(new Date(Date.UTC(year, 3, 1)));
  let lo = start, previous = siderealSolarSign(start, system);
  for (let step = 1; step <= 24 * 4; step++) {
    const hi = start + step / 4;
    const sign = siderealSolarSign(hi, system);
    if (previous === 11 && sign === 0) {
      let a = lo, b = hi;
      for (let i = 0; i < 44; i++) {
        const mid = (a + b) / 2;
        if (siderealSolarSign(mid, system) === 11) a = mid;
        else b = mid;
      }
      return (a + b) / 2;
    }
    lo = hi;
    previous = sign;
  }
  throw new Error('मेष संक्रान्ति का क्षण नहीं निकाला जा सका।');
}
function suryaSiddhantaMeshaRule(solarYear, system) {
  const mesha = apparentMeshaIngress(solarYear, system);
  // मेष-संक्रान्ति पर चल रहे Kali-वर्ष का expired year.
  const kaliExpired = solarYear + 3101;
  const numerator = kaliExpired * 117 - 60;
  const quotient = Math.floor(numerator / 10000);
  const remainder = numerator - quotient * 10000;
  const ordinal = ((quotient + kaliExpired + 27) % 60 + 60) % 60 || 60;
  const baseIndex = ordinal - 1;
  const daysToEnd = ((10000 - remainder) * 361 / 10000) + (15 / 3600);
  return {
    mesha,
    baseIndex,
    baseEnd: mesha + daysToEnd,
    kaliExpired,
    quotient,
    remainder
  };
}
function northIndianSamvatsara(jd, system='lahiri') {
  const date = new Date((jd - 2440587.5) * 86400000);
  let solarYear = date.getUTCFullYear();
  let rule = suryaSiddhantaMeshaRule(solarYear, system);
  if (jd < rule.mesha) {
    solarYear -= 1;
    rule = suryaSiddhantaMeshaRule(solarYear, system);
  }
  let index, start, end;
  if (jd < rule.baseEnd) {
    index = rule.baseIndex;
    const previous = suryaSiddhantaMeshaRule(solarYear - 1, system);
    start = previous.baseEnd;
    end = rule.baseEnd;
  } else {
    index = (rule.baseIndex + 1) % 60;
    start = rule.baseEnd;
    const next = suryaSiddhantaMeshaRule(solarYear + 1, system);
    end = next.baseEnd;
    // यदि किसी गणना-परंपरा में सौर-वर्ष की सीमा पर expunction हो,
    // तो अगली सिद्धान्तीय सीमा तक वही 60-वर्षीय क्रम सुरक्षित रखें।
    if (next.baseIndex !== index) end = start + JOVIAN_YEAR_DAYS;
  }
  return {
    name: SAMVATSARA_NAMES[index],
    index,
    start,
    end,
    basis: 'सूर्य-सिद्धान्त बीज-सहित नियम (Kali × 117 − 60; हर 10000; 361 दिन + 15 पला), apparent मेष-संक्रान्ति से',
    status: 'surya_siddhanta_with_bija'
  };
}
function chaitraSamvatsaraBounds(jd,system){
  const period = northIndianSamvatsara(jd,system);
  return { start: period.start, end: period.end, samvatsara: period.name, status: period.status };
}

function traditionalCalendar(date, calculated, monthSystem = 'purnimanta') {
  const jd=calculated.julianDay;
  const system=calculated.ayanamsha.system;
  const tithiIndex=astronomy.limbIndices(jd,system).tithi;
  const previousNewMoon=calculated.lunation && calculated.lunation.previous ? calculated.lunation.previous.jd : findLunationNewMoon(jd,-1,system);
  const nextNewMoon=calculated.lunation && calculated.lunation.next ? calculated.lunation.next.jd : findLunationNewMoon(jd,1,system);
  const [year,month]=date.split('-').map(Number);
  if(previousNewMoon===null||nextNewMoon===null){
    return {status:'preliminary',festival:'प्रकाशित पंचांग एवं व्रत-निर्णय से सत्यापन शेष',note:'चन्द्र मास की सीमा नहीं निकाली जा सकी; पर्व-व्रत निर्णय प्रमाणित नहीं है।'};
  }
  const solarSign=calculated.lunation && calculated.lunation.previous ? calculated.lunation.previous.solarSign : siderealSolarSign(previousNewMoon,system);
  const nextSolarSign=calculated.lunation && calculated.lunation.next ? calculated.lunation.next.solarSign : siderealSolarSign(nextNewMoon,system);
  // सिद्धान्तीय मास-निर्णय: अमान्त आधार में अमावस्या से अमावस्या तक
  // संक्रान्ति की उपस्थिति/अनुपस्थिति से मास और अधिकमास तय होता है.
  // उत्तर भारत के पurnimanta प्रदर्शन में कृष्ण पक्ष का नाम अगले अमान्त
  // मास के अनुसार होता है; इसलिए उस पक्ष में अगले अमावस्या-क्षण का सूर्य-राशि
  // संकेत लिया जाता है (केवल नाम बदलता है, तिथि/पक्ष नहीं).
  const paksha=tithiIndex<15?'शुक्ल पक्ष':'कृष्ण पक्ष';
  const adhika=solarSign===nextSolarSign;
  const purnimanta=monthSystem==='purnimanta';
  const namingSolarSign=(purnimanta && tithiIndex>=15)?nextSolarSign:solarSign;
  const monthIndex=(namingSolarSign+1)%12;
  const vikramSamvat=year+((monthIndex===11&&month<=3)?56:57);
  const samvatsaraInfo=northIndianSamvatsara(jd,system);
  // दक्षिण भारतीय 60-वर्षीय चांद्र-सौर गणना: शक वर्ष + 11,
  // शेषफल 0-आधारित सूची-सूचक है (शक 1948 = पराभव).
  // नया नाम चैत्र शुक्ल प्रतिपदा/उगादि से लागू होता है.
  const sakaYear=year-((monthIndex===11&&month<=3)?79:78);
  const southernSamvatsaraIndex=((sakaYear+11)%60+60)%60;
  const southernSamvatsara=SAMVATSARA_NAMES[southernSamvatsaraIndex];
  const ritu=['वसन्त','वसन्त','ग्रीष्म','ग्रीष्म','वर्षा','वर्षा','शरद्','शरद्','हेमन्त','हेमन्त','शिशिर','शिशिर'][monthIndex];
  const ayana=(siderealSolarSign(jd,system)>=9||siderealSolarSign(jd,system)<=2)?'उत्तरायण':'दक्षिणायन';
  return {
    vikramSamvat:String(vikramSamvat),
    samvatsara:samvatsaraInfo.name,
    northSamvatsara:samvatsaraInfo.name,
    southSamvatsara:southernSamvatsara,
    southSamvatsaraSakaYear:String(sakaYear),
    northSamvatsaraBasis:samvatsaraInfo.basis,
    samvatsaraBasis:samvatsaraInfo.basis,
    samvatsaraPeriod:{start:jdIso(samvatsaraInfo.start),end:jdIso(samvatsaraInfo.end)},
    samvatsaraStatus:samvatsaraInfo.status,
    ayana,ritu,
    lunarMonth:(adhika?'अधिक ':'')+LUNAR_MONTHS[monthIndex],
    monthSystem:purnimanta?'purnimanta':'amanta',
    paksha,
    festival:'प्रकाशित पंचांग एवं व्रत-निर्णय से सत्यापन शेष',
    status:'preliminary',
    adhikaMasa:adhika,
    lunationStart:jdIso(previousNewMoon),
    nextLunationStart:jdIso(nextNewMoon),
    note:'चन्द्र मास अमावस्या-सीमा और सूर्य की राशि से निकाला गया है; अधिक मास की पहचान प्रारंभिक है। उत्तर भारतीय बृहस्पति-संवत्सर सूर्य-सिद्धान्त के बीज-सहित सूत्र और apparent मेष-संक्रान्ति से निकाला गया है। पर्व-व्रत/एकादशी निर्णय अभी प्रकाशित काशी-ऋषिकेश नियमों से पूर्णतः प्रमाणित नहीं है।'
  };
}
function dateShift(date, days) {
  const [y,m,d] = date.split('-').map(Number);
  const value = new Date(Date.UTC(y, m - 1, d + days));
  return [value.getUTCFullYear(), String(value.getUTCMonth()+1).padStart(2,'0'), String(value.getUTCDate()).padStart(2,'0')].join('-');
}
function tithiIndexAt(intervals, instant) {
  const time = new Date(instant).getTime();
  const hit = (intervals || []).find(x => time >= Date.parse(x.start) && time < Date.parse(x.end));
  return hit ? hit.index : null;
}
function calculateEkadashiObservance(date, latitude, longitude, tithiIntervals, nakshatraIntervals, observance='braj') {
  if (!Array.isArray(tithiIntervals) || !tithiIntervals.length || !Array.isArray(nakshatraIntervals) || !nakshatraIntervals.length)
    return {status:'unavailable',note:'स्विस एफेमेरिस की तिथि/नक्षत्र सीमाएँ उपलब्ध नहीं; व्रत-निर्णय रोका गया।'};
  const indexAt=(intervals,instant)=>{const time=Date.parse(instant);const hit=intervals.find(x=>time>=Date.parse(x.start)&&time<Date.parse(x.end));return hit?hit.index:null;};
  const days=[];
  for(let offset=-2;offset<=2;offset++){
    const localDate=dateShift(date,offset),solar=daily.calculate(localDate,{latitude,longitude,timezone:TZ_OFFSET});
    if(!solar.sunrise)continue;
    const sunrise=new Date(solar.sunrise),arunodaya=new Date(sunrise.getTime()-96*60000);
    days.push({date:localDate,sunrise:solar.sunrise,arunodaya:arunodaya.toISOString(),
      sunriseTithi:indexAt(tithiIntervals,solar.sunrise),arunodayaTithi:indexAt(tithiIntervals,arunodaya.toISOString()),
      sunriseNakshatra:indexAt(nakshatraIntervals,solar.sunrise)});
  }
  const ekadashi=[10,25],dvadashi=[11,26],trayodashi=[12,27],smartha=[],vaishnava=[],mahadvadashi=[];
  const addMaha=(day,type,rule,fastingTithi)=>mahadvadashi.push({date:day.date,observanceDate:day.date,type,rule,fastingTithi,fastOnDvadashi:dvadashi.includes(day.sunriseTithi)});
  for(let i=0;i<days.length;i++){
    const day=days[i],previous=days[i-1],next=days[i+1],after=days[i+2];
    if(ekadashi.includes(day.sunriseTithi)&&(!previous||!ekadashi.includes(previous.sunriseTithi)))smartha.push({date:day.date,rule:'सूर्योदय में एकादशी (उदयव्यापिनी)'});
    if(ekadashi.includes(day.sunriseTithi)){
      if(ekadashi.includes(day.arunodayaTithi))vaishnava.push({date:day.date,rule:'अरुणोदय-शुद्ध एकादशी'});
      else if(next&&dvadashi.includes(next.sunriseTithi))vaishnava.push({date:next.date,rule:'अरुणोदय में दशमी-वेध; द्वादशी पर वैष्णव व्रत'});
    }
    // GCal/Vaishnava sunrise-sequence definitions for tithi Mahadvadashi.
    if(previous&&ekadashi.includes(previous.sunriseTithi)&&ekadashi.includes(day.sunriseTithi))
      addMaha(day,'उन्मीलनी','एकादशी लगातार दो सूर्योदयों में; दूसरे सूर्योदय-दिन उपवास।','एकादशी');
    if(dvadashi.includes(day.sunriseTithi)&&next&&dvadashi.includes(next.sunriseTithi))
      addMaha(day,'व्यञ्जुली','द्वादशी लगातार दो सूर्योदयों में; पहले द्वादशी-दिन उपवास।','द्वादशी');
    if(ekadashi.includes(day.sunriseTithi)&&next&&trayodashi.includes(next.sunriseTithi)&&ekadashi.includes(day.arunodayaTithi))
      addMaha(day,'त्रिस्पृशा','एकादशी सूर्योदय में तथा अगले सूर्योदय तक त्रयोदशी; अरुणोदय में दशमी-वेध नहीं।','एकादशी');
    if(next&&after&&[14,29].includes(next.sunriseTithi)&&next.sunriseTithi===after.sunriseTithi&&dvadashi.includes(day.sunriseTithi))
      addMaha(day,'पक्षवर्धिनी','आगामी पूर्णिमा/अमावस्या लगातार दो सूर्योदयों में; पूर्ववर्ती द्वादशी पर उपवास।','द्वादशी');
    // Nakshatra Mahadvadashi: bright Dvadashi with the same qualifying
    // nakshatra at two consecutive local sunrises.
    if(day.sunriseTithi===11&&next&&next.sunriseNakshatra===day.sunriseNakshatra){
      const map={6:['जया','पुनर्वसु'],21:['विजया','श्रवण'],3:['जयन्ती','रोहिणी'],7:['पापनाशिनी','पुष्य']},match=map[day.sunriseNakshatra];
      if(match)addMaha(day,match[0],'शुक्ल द्वादशी तथा '+match[1]+' नक्षत्र लगातार दो सूर्योदयों पर।','द्वादशी');
    }
  }
  const unique=list=>list.filter((item,index)=>list.findIndex(x=>x.date===item.date&&x.type===item.type)===index);
  const maha=unique(mahadvadashi),mahaDates=new Set();
  for(const item of maha){mahaDates.add(item.date);mahaDates.add(dateShift(item.date,-1));}
  // A Mahadvadashi fast replaces the ordinary Vaishnava Ekadashi fast on the preceding day.
  const vaishnavaFinal=vaishnava.filter(x=>!mahaDates.has(x.date));
  for(const item of maha)vaishnavaFinal.push({date:item.date,rule:item.type+' महाद्वादशी; वैष्णव उपवास',type:item.type,fastingTithi:item.fastingTithi});
  const selectedList=observance==='smarta'?smartha:observance==='vaishnava'?vaishnavaFinal:[...smartha,...vaishnavaFinal].sort((a,b)=>a.date.localeCompare(b.date));
  const selectedLabel=observance==='smarta'?'स्मार्त':observance==='vaishnava'?'वैष्णव':'ब्रज (स्मार्त एवं वैष्णव)';
  return {status:'calculated',arunodayaMinutes:96,observance:selectedLabel,selectedDecision:selectedList,
    smartha,vaishnava:vaishnavaFinal.sort((a,b)=>a.date.localeCompare(b.date)),
    mahadvadashi:{status:'calculated',items:maha,types:['उन्मीलनी','व्यञ्जुली','त्रिस्पृशा','पक्षवर्धिनी','जया','विजया','जयन्ती','पापनाशिनी']},
    days,method:'Swiss Ephemeris tithi/nakshatra boundaries + location-specific sunrise + 96-minute Arunodaya',
    convention:'GCal/Vaishnava sunrise-sequence criteria; regional Smarta and sampradaya variations may differ.',
    limitation:'यह नियम-आधारित खगोलीय गणना है; अंतिम धार्मिक उपयोग से पहले स्थानीय प्रकाशित पंचांग और परंपरा से तिथि-मिलान करें।'};
}
function formatRange(value) {
  return value && value.start && value.end
    ? formatTime(value.start) + ' – ' + formatTime(value.end)
    : null;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const today = todayIST();
    const requested = req.query && req.query.date;
    const date = requested || [today.year, String(today.month).padStart(2, '0'), String(today.date).padStart(2, '0')].join('-');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('तिथि YYYY-MM-DD प्रारूप में होनी चाहिए।');
    const [year, month, dayOfMonth] = date.split('-').map(Number);
    const checkDate = new Date(Date.UTC(year, month - 1, dayOfMonth));
    if (checkDate.getUTCFullYear() !== year || checkDate.getUTCMonth() + 1 !== month || checkDate.getUTCDate() !== dayOfMonth) throw new Error('अमान्य कैलेंडर तिथि।');
    const query = req.query || {};
    const requestedLat = Number(query.lat), requestedLon = Number(query.lon);
    const hasCustomLocation = Number.isFinite(requestedLat) && Number.isFinite(requestedLon);
    const location = hasCustomLocation
      ? { name: String(query.location || 'चयनित स्थान').trim().slice(0, 100), latitude: requestedLat, longitude: requestedLon, timezone: 'Asia/Kolkata' }
      : { name: 'श्रीधाम वृंदावन', latitude: LAT, longitude: LON, timezone: TIME_ZONE };
    if (location.latitude < 6 || location.latitude > 38.5 || location.longitude < 68 || location.longitude > 98.5) throw new Error('कृपया भारत के भीतर का स्थान चुनें।');
    if (!location.name) location.name = 'चयनित स्थान';
    const ayanamsha = ['lahiri','kp','raman'].includes(query.ayanamsha) ? query.ayanamsha : 'lahiri';
    const profile = ['kashi_vishwanath','drik'].includes(query.profile) ? query.profile : 'kashi_vishwanath';
    const observance = ['smarta','vaishnava','braj'].includes(query.observance) ? query.observance : 'braj';
    const options = require('./panchang-options');
    const selected = options.resolveSelection({ profile, ayanamsha, observance });
    const time = query.time || (requested ? '12:00:00' : currentTimeIST());
    const calculated = astronomy.calculate({
      date, time, timezone: TZ_OFFSET,
      ayanamsha,
      latitude: location.latitude, longitude: location.longitude
    });
    let ephemeris = { available: false, engine: 'meeus-fallback', note: 'स्विस एफेमेरिस उपलब्ध न होने पर प्रारंभिक ग्रह-गणना उपयोग हुई।' };
    const samvatsaraBounds=chaitraSamvatsaraBounds(calculated.julianDay,calculated.ayanamsha.system);
    try {
      const swiss = await require('./panchang-swiss').calculate({
        date, time, timezone: TZ_OFFSET, latitude: location.latitude, longitude: location.longitude, ayanamsha,
        transitStartJd: samvatsaraBounds ? samvatsaraBounds.start : undefined,
        transitEndJd: samvatsaraBounds ? samvatsaraBounds.end : undefined
      });
      const planetMeta = {
        'सूर्य': { exalt: 0, debil: 6, own: [4] },
        'चन्द्र': { exalt: 1, debil: 7, own: [3] },
        'मंगल': { exalt: 9, debil: 3, own: [0, 7], combust: 17 },
        'बुध': { exalt: 5, debil: 11, own: [2, 5], combust: 14 },
        'गुरु': { exalt: 3, debil: 9, own: [8, 11], combust: 11 },
        'शुक्र': { exalt: 11, debil: 5, own: [1, 6], combust: 10 },
        'शनि': { exalt: 6, debil: 0, own: [9, 10], combust: 15 },
        'राहु': { exalt: 1, debil: 7, own: [] },
        'केतु': { exalt: 7, debil: 1, own: [] }
      };
      const sunLongitude = swiss.positions.sun.siderealLongitude;
      const swissGrahas = swiss.grahas.map(g => {
        const longitude = ((g.longitude % 360) + 360) % 360;
        const rashiIndex = Math.floor(longitude / 30);
        const meta = planetMeta[g.name] || {};
        const distance = Math.abs(((longitude - sunLongitude + 540) % 360) - 180);
        const dignity = rashiIndex === meta.exalt ? 'उच्च' : rashiIndex === meta.debil ? 'नीच' : (meta.own || []).includes(rashiIndex) ? 'स्वराशि' : 'सम राशि';
        return {
          ...g,
          combust: meta.combust !== undefined && distance <= meta.combust,
          angularDistanceFromSun: Number(distance.toFixed(2)),
          dignity,
          strengthHint: dignity === 'उच्च' || dignity === 'स्वराशि' ? 'राशि-बल अनुकूल' : dignity === 'नीच' ? 'राशि-बल प्रतिकूल' : 'राशि-बल सामान्य',
          calculation: 'swiss-ephemeris'
        };
      });
      calculated.grahas = swissGrahas;
      calculated.kundali = swiss.kundali;
      calculated.kundali.houses.forEach(h => { h.grahas = swissGrahas.filter(g => g.house === h.house); });
      calculated.limbs = swiss.limbs;
      calculated.endsAt = swiss.endsAt;
      calculated.riseSet = swiss.riseSet;
      calculated.nextEvents = swiss.nextEvents;
      calculated.annualTransits = swiss.annualTransits;
      calculated.angaIntervals = swiss.angaIntervals;
      calculated.lunation = swiss.lunation;
      calculated.julianDay = swiss.julianDay;
      calculated.positions.sun.siderealLongitude = swiss.positions.sun.siderealLongitude;
      calculated.positions.moon.siderealLongitude = swiss.positions.moon.siderealLongitude;
      calculated.ayanamsha.degrees = swiss.ayanamsha.degrees;
      calculated.ayanamsha.status = swiss.ayanamsha.status;
      calculated.engine = swiss.engine;
      calculated.engineVersion = swiss.engineVersion;
      const swissOnly = swiss.ephemerisModels.every(model => model === 'swiss');
      ephemeris = {
        available: true,
        status: swissOnly ? 'full_swiss_ephemeris' : 'moshier_fallback_detected',
        engine: swiss.engine, version: swiss.engineVersion,
        source: swiss.ephemerisModels,
        data: { loaded: ['sepl_18.se1', 'semo_18.se1'], coverage: '1800-2399 CE' },
        note: swissOnly
          ? 'ग्रह-स्थिति, तिथि, नक्षत्र, योग, करण और ग्रह-प्रवेश की गणना Swiss Ephemeris डेटा से हुई है।'
          : 'Swiss Ephemeris इंजन सक्रिय है, लेकिन कुछ ग्रह-स्थितियों में डेटा कवरेज के कारण Moshier fallback उपयोग हुआ है।'
      };
    } catch (swissError) {
      ephemeris = { available: false, engine: 'meeus-fallback', error: swissError.message, note: 'Swiss Ephemeris लोड नहीं हुआ; गणना में प्रारंभिक Meeus सूत्र fallback के रूप में उपयोग हुए।' };
    }
    // Calculate solar rise/set independently with the location-aware NOAA
    // solar equation. Do not feed Swiss riseTransit results here: the wrapper's
    // returned crossing can be associated with the wrong local day in some
    // cases, producing inverted-looking times (e.g. 16:34 / 03:10).
    const day = daily.calculate(date, {
      latitude: location.latitude, longitude: location.longitude, timezone: TZ_OFFSET
    });
    if (!calculated.riseSet) calculated.riseSet = {};
    calculated.riseSet.sun = {
      rise: day.sunrise, set: day.sunset,
      method: 'NOAA solar position equation; local India date and IST'
    };
    const inauspicious = calculateBhadraAndVarjya(date, calculated.ayanamsha.system, calculated.angaIntervals);
    const traditional = traditionalCalendar(date, calculated, selected.profile.monthSystem);
    const ekadashi = calculateEkadashiObservance(date, location.latitude, location.longitude, calculated.tithiIntervals, calculated.nakshatraIntervals, observance);
    const annualGrahaTransits=samvatsaraBounds?(calculated.annualTransits || astronomy.samvatsaraGrahaTransits(samvatsaraBounds.start,samvatsaraBounds.end,calculated.ayanamsha.system,TZ_OFFSET)):[];
    if(samvatsaraBounds){
      traditional.samvatsaraPeriod={start:jdIso(samvatsaraBounds.start),end:jdIso(samvatsaraBounds.end)};
      traditional.samvatsaraTransits=annualGrahaTransits;
    }
    const data = {
      vara: day.weekday,
      ekadashi,
      tithi: calculated.limbs.tithi,
      tithiEnd: calculated.endsAt.tithi,
      nakshatra: calculated.limbs.nakshatra,
      nakshatraPada: calculated.limbs.nakshatraPada,
      nakshatraEnd: calculated.endsAt.nakshatra,
      yoga: calculated.limbs.yoga,
      yogaEnd: calculated.endsAt.yoga,
      karana: calculated.limbs.karana,
      karanaEnd: calculated.endsAt.karana,
      sunrise: formatTime(day.sunrise),
      sunset: formatTime(day.sunset),
      sunriseSunsetMethod: 'NOAA solar position equation (location-based, IST)',
      moonrise: formatTime(calculated.riseSet && calculated.riseSet.moon && calculated.riseSet.moon.rise),
      moonset: formatTime(calculated.riseSet && calculated.riseSet.moon && calculated.riseSet.moon.set),
      rahuKaal: formatRange(day.periods.rahuKaal),
      gulika: formatRange(day.periods.gulika),
      yamagand: formatRange(day.periods.yamagand),
      abhijit: formatRange(day.periods.abhijit),
      brahma: formatRange(day.periods.brahma),
      amrit: inauspicious.amrit.length ? inauspicious.amrit.map(x=>formatRange(x)).join(' • ') : 'आज अमृत काल नहीं',
      bhadra: inauspicious.bhadra,
      varjya: inauspicious.varjya,
      durmuhurta: day.durmuhurta,
      choghadiya: day.choghadiya,
      hora: day.hora,
      grahas: calculated.grahas,
      kundali: calculated.kundali,
      nextEvents: calculated.nextEvents
    };
    return res.status(200).json({
      date: { year: Number(date.slice(0, 4)), month: Number(date.slice(5, 7)), date: Number(date.slice(8, 10)) },
      calculationTime: time,
      location: { ...location, ayanamsha: calculated.ayanamsha.system },
      data,
      traditional,
      calculationSelection: selected,
      details: {
        periods: day.periods, durmuhurta: day.durmuhurta, bhadra: inauspicious.bhadra, varjya: inauspicious.varjya, amrit: inauspicious.amrit, choghadiya: day.choghadiya, hora: day.hora,
        ekadashi, astronomy: calculated.positions, grahas: calculated.grahas, annualGrahaTransits,
        riseSet: calculated.riseSet, astronomyEndsAt: calculated.endsAt, nextEvents: calculated.nextEvents,
        julianDay: calculated.julianDay
      },
      astroAvailable: false,
      extendedAvailable: false,
      providers: { navamsha: false, astroLogics: false, goPixel: false, independent: true },
      fallback: false,
      engine: ephemeris.available ? ephemeris.engine : calculated.engine,
      engineVersion: ephemeris.available ? ephemeris.version : calculated.engineVersion,
      ephemeris,
      accuracyNotice: (ephemeris.available ? ephemeris.note + ' सूर्योदय/सूर्यास्त स्थान-आधारित NOAA सौर गणना से हैं; चन्द्रोदय/चन्द्रास्त Swiss rise/set से हैं। स्थानीय दैनिक काल, वर्ज्य/भद्रा और पर्व-निर्णय का प्रकाशित पंचांग से सत्यापन शेष है।' : ephemeris.note + ' ' + calculated.accuracyNotice),
      updatedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Independent Panchang engine:', error.stack || error.message);
    return res.status(400).json({ error: 'स्वतंत्र पंचांग गणना में त्रुटि हुई।', detail: error.message });
  }
};
