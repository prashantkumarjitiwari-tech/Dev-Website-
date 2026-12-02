/* Existing Panchang accordion chart renderer. No duplicate content is created. */
(() => {
 const ids={ch:{day:'panchang-choghadiya-day',night:'panchang-choghadiya-night'},hr:{day:'panchang-hora-day',night:'panchang-hora-night'}};
 const hi={sun:'सूर्य',moon:'चन्द्र',mars:'मंगल',mercury:'बुध',jupiter:'गुरु',venus:'शुक्र',saturn:'शनि'};
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const nm=x=>typeof x==='string'||typeof x==='number'?String(x):x?(x.name_hi||x.nameHi||x.hindi||x.label_hi||x.label||x.name||x.lord_hi||x.lord||x.planet||''):'';
 const tm=x=>{if(!x)return '';let v=typeof x==='object'?(x.ist||x.local||x.time||x.value||x.start||x.start_time||''):x;if(!v)return '';let d=new Date(v);if(String(v).includes('T')&&!isNaN(d))return new Intl.DateTimeFormat('hi-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hour12:true}).format(d);let m=String(v).match(/\b\d{1,2}:\d{2}\b/);return m?m[0]:String(v)};
 const arr=x=>Array.isArray(x)?x:x&&typeof x==='object'?['periods','items','segments','data'].map(k=>x[k]).find(Array.isArray)||[]:[];
 function draw(id,data,part){
  const el=document.getElementById(id);if(!el)return;
  let list=[];
  if(data&&typeof data==='object'&&!Array.isArray(data)){
   const candidate=data[part]||data[part==='day'?'daytime':'nighttime']||data[part==='day'?'day_periods':'night_periods'];
   list=arr(candidate);
   if(!list.length)list=arr(data).filter(x=>String(x.part||x.period||x.type||'').toLowerCase().includes(part));
  } else if(Array.isArray(data)) list=data.filter(x=>String(x.part||x.period||x.type||'').toLowerCase().includes(part));
  else if(typeof data==='string')list=data.split(/\s*[•|\n]+\s*/).filter(Boolean).filter(x=>part==='night'?/रात्रि|night/i.test(x):!/रात्रि|night/i.test(x));
  el.innerHTML=list.length?list.map(x=>{
   const title=nm(x)||'समय खण्ड',a=tm(x.start||x.start_time||x.from),b=tm(x.end||x.end_time||x.to),lord=nm(x.lord||x.planet||x.ruler),range=a&&b?a+' – '+b:(x.time||x.duration||''),sub=[range,lord&&lord!==title?'स्वामी: '+(hi[String(lord).toLowerCase()]||lord):''].filter(Boolean).join(' • ');
   return '<span class="panchang-chart-card"><b>'+esc(title)+'</b><small>'+esc(sub||'समय उपलब्ध नहीं')+'</small></span>';
  }).join(''):'<span class="panchang-chart-empty">इस भाग का अलग समय-चार्ट स्रोत से उपलब्ध नहीं हुआ।</span>';
 }
 const festivalDates=[
  ['2026-12-04','उत्पन्ना एकादशी','स्मार्त व्रत — प्रकाशित दिल्ली पंचांग'],
  ['2026-12-06','रवि प्रदोष व्रत','प्रदोष पूजा'],
  ['2026-12-07','मासिक शिवरात्रि','निशीथ पूजा'],
  ['2026-12-08','मार्गशीर्ष अमावस्या','अमावस्या व्रत'],
  ['2026-12-13','विनायक चतुर्थी','मासिक गणेश चतुर्थी'],
  ['2026-12-14','विवाह पंचमी','श्रीराम-सीता विवाह उत्सव'],
  ['2026-12-15','स्कन्द षष्ठी','सुब्रह्मण्य षष्ठी'],
  ['2026-12-16','धनु संक्रान्ति','सूर्य का धनु राशि में प्रवेश'],
  ['2026-12-17','मासिक दुर्गाष्टमी','शुक्ल अष्टमी'],
  ['2026-12-20','मोक्षदा एकादशी','गीता जयंती; वैकुण्ठ एकादशी (परंपरा अनुसार)'],
  ['2026-12-21','सोम प्रदोष व्रत','शुक्ल त्रयोदशी'],
  ['2026-12-23','दत्तात्रेय जयंती','मार्गशीर्ष पूर्णिमा'],
  ['2026-12-26','अखुरथ संकष्टी चतुर्थी','चन्द्रोदय आधारित व्रत'],
  ['2026-12-30','कालाष्टमी','पौष कृष्ण अष्टमी'],
  ['2027-01-03','सफला एकादशी','कृष्ण पक्ष एकादशी'],
  ['2027-01-05','भौम प्रदोष एवं मासिक शिवरात्रि','पौष कृष्ण त्रयोदशी/चतुर्दशी'],
  ['2027-01-07','पौष अमावस्या','दर्श अमावस्या'],
  ['2027-01-11','विघ्नेश्वर चतुर्थी','शुक्ल चतुर्थी'],
  ['2027-01-15','मकर संक्रान्ति','उत्तरायण; पोंगल'],
  ['2027-01-18','पौष पुत्रदा एकादशी','स्मार्त तिथि'],
  ['2027-01-19','वैष्णव/गौण पुत्रदा एकादशी','वैष्णव परंपरा की अलग तिथि'],
  ['2027-01-20','बुध प्रदोष व्रत','शुक्ल त्रयोदशी'],
  ['2027-01-22','पौष पूर्णिमा','शाकम्भरी पूर्णिमा'],
  ['2027-01-25','सकट चौथ','लम्बोदर संकष्टी; चन्द्रोदय आधारित'],
  ['2027-02-02','षट्तिला एकादशी','माघ कृष्ण एकादशी'],
  ['2027-02-06','मौनी अमावस्या','माघ अमावस्या'],
  ['2027-02-11','वसन्त पंचमी','श्री सरस्वती पूजा'],
  ['2027-02-13','रथ सप्तमी एवं कुम्भ संक्रान्ति','सूर्योपासना; सूर्य का कुम्भ प्रवेश'],
  ['2027-02-17','जया एकादशी','माघ शुक्ल एकादशी'],
  ['2027-02-20','माघ पूर्णिमा','स्नान-दान पर्व'],
  ['2027-03-04','विजया एकादशी','फाल्गुन कृष्ण एकादशी'],
  ['2027-03-06','महाशिवरात्रि','फाल्गुन कृष्ण चतुर्दशी'],
  ['2027-03-08','सोमवती अमावस्या','फाल्गुन अमावस्या'],
  ['2027-03-15','मीन संक्रान्ति','सूर्य का मीन राशि में प्रवेश'],
  ['2027-03-18','आमलकी एकादशी','फाल्गुन शुक्ल एकादशी'],
  ['2027-03-21','होलिका दहन','फाल्गुन पूर्णिमा'],
  ['2027-03-22','होली एवं फाल्गुन पूर्णिमा','दोलोत्सव; चैतन्य महाप्रभु जयंती'],
  ['2027-03-30','शीतला अष्टमी / बसोड़ा','चैत्र कृष्ण अष्टमी'],
  ['2027-04-02','पापमोचनी एकादशी','चैत्र कृष्ण एकादशी'],
  ['2027-04-07','चैत्र नवरात्रि एवं हिन्दू नववर्ष','चैत्र शुक्ल प्रतिपदा'],
  ['2027-04-14','मेष संक्रान्ति','सौर नववर्ष'],
  ['2027-04-15','श्रीराम नवमी','चैत्र शुक्ल नवमी'],
  ['2027-04-17','कामदा एकादशी','चैत्र शुक्ल एकादशी'],
  ['2027-04-20','हनुमान जयंती एवं चैत्र पूर्णिमा','चैत्र शुक्ल पूर्णिमा']
 ];
 function drawFestivals(date){
  const target=document.getElementById('panchang-festival');if(!target)return;
  const today=String(date||new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'})).slice(0,10);
  const upcoming=festivalDates.filter(x=>x[0]>=today);
  const fmt=s=>new Intl.DateTimeFormat('hi-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Kolkata'}).format(new Date(s+'T12:00:00+05:30'));
  const todayItems=upcoming.filter(x=>x[0]===today);
  const next=upcoming.slice(0,12);
  target.innerHTML='<div class="panchang-festival-wrap">'+(todayItems.length?'<b class="panchang-festival-today">आज: '+todayItems.map(x=>esc(x[1])).join(' • ')+'</b>':'<b class="panchang-festival-today">आज कोई प्रमुख पर्व सूचीबद्ध नहीं</b>')+'<b class="panchang-festival-heading">आगामी व्रत एवं पर्व</b>'+(next.length?'<div class="panchang-festival-list">'+next.map(x=>'<div class="panchang-festival-row"><time>'+esc(fmt(x[0]))+'</time><span><strong>'+esc(x[1])+'</strong><small>'+esc(x[2])+'</small></span></div>').join('')+'</div>':'<small>इस कैलेंडर में आगे की तिथियाँ शीघ्र जोड़ी जाएँगी।</small>')+'<small class="panchang-festival-note">तिथियाँ प्रकाशित दिल्ली/उत्तर भारतीय पंचांग-सूचियों से संकलित संदर्भ तिथियाँ हैं। आपके चुने स्थान पर सूर्योदय, अरुणोदय, दशमी-वेध और परंपरा के अनुसार एक दिन का अंतर संभव है; यह सूची अभी स्थानानुसार स्वतः पुनर्गणित नहीं होती।</small></div>';
 }
 async function load(){try{const r=await fetch('/api/panchang',{headers:{Accept:'application/json'},cache:'no-store'});if(!r.ok)return;const p=await r.json(),d=p.data||{},x=p.details||{};drawFestivals(p.date?[p.date.year,String(p.date.month).padStart(2,'0'),String(p.date.date).padStart(2,'0')].join('-'):null);draw(ids.ch.day,x.choghadiya||d.choghadiya,'day');draw(ids.ch.night,x.choghadiya||d.choghadiya,'night');draw(ids.hr.day,x.hora||d.hora,'day');draw(ids.hr.night,x.hora||d.hora,'night');}catch(e){console.warn('Panchang chart render:',e)}}
 const style=document.createElement('style');style.textContent='.panchang-festival-wrap{width:100%;color:#3d3327}.panchang-festival-today{display:block;padding:10px 12px;border-radius:9px;background:#fff1d4;color:#80520f;margin-bottom:12px}.panchang-festival-heading{display:block;color:#80520f;margin:8px 0}.panchang-festival-list{display:grid;gap:8px}.panchang-festival-row{display:flex;align-items:center;gap:12px;padding:10px 12px;border:1px solid #eadfc9;background:#fff;border-radius:10px}.panchang-festival-row time{flex:0 0 112px;color:#79561e;font-size:12px;font-weight:700}.panchang-festival-row span{display:grid;gap:2px}.panchang-festival-row strong{color:#29435c;font-size:13px}.panchang-festival-row small{color:#6b7280;font-size:11px}.panchang-festival-note{display:block;margin-top:11px;color:#766b5b;font-size:10px;line-height:1.6}@media(max-width:420px){.panchang-festival-row{gap:8px;padding:9px}.panchang-festival-row time{flex-basis:94px;font-size:11px}}';document.head.appendChild(style);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',load,{once:true});else load();
})();