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
  ['2026-12-04','उत्पन्ना एकादशी','एकादशी व्रत'],
  ['2026-12-14','विवाह पंचमी','श्रीराम-सीता विवाह उत्सव'],
  ['2026-12-16','धनु संक्रान्ति','सूर्य का धनु राशि में प्रवेश'],
  ['2026-12-20','मोक्षदा एकादशी','गीता जयंती'],
  ['2026-12-23','दत्तात्रेय जयंती','मार्गशीर्ष पूर्णिमा']
 ];
 function drawFestivals(date){
  const target=document.getElementById('panchang-festival');if(!target)return;
  const today=String(date||new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'})).slice(0,10);
  const upcoming=festivalDates.filter(x=>x[0]>=today);
  const fmt=s=>new Intl.DateTimeFormat('hi-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Kolkata'}).format(new Date(s+'T12:00:00+05:30'));
  const todayItems=upcoming.filter(x=>x[0]===today);
  const next=upcoming.slice(0,8);
  target.innerHTML='<div class="panchang-festival-wrap">'+(todayItems.length?'<b class="panchang-festival-today">आज: '+todayItems.map(x=>esc(x[1])).join(' • ')+'</b>':'<b class="panchang-festival-today">आज कोई प्रमुख पर्व सूचीबद्ध नहीं</b>')+'<b class="panchang-festival-heading">आगामी व्रत एवं पर्व</b>'+(next.length?'<div class="panchang-festival-list">'+next.map(x=>'<div class="panchang-festival-row"><time>'+esc(fmt(x[0]))+'</time><span><strong>'+esc(x[1])+'</strong><small>'+esc(x[2])+'</small></span></div>').join('')+'</div>':'<small>इस कैलेंडर में आगे की तिथियाँ शीघ्र जोड़ी जाएँगी।</small>')+'<small class="panchang-festival-note">सूची प्रारंभिक है; स्थान, पंचांग-परंपरा और व्रत-निर्णय के अनुसार तिथि में अंतर हो सकता है।</small></div>';
 }
 async function load(){try{const r=await fetch('/api/panchang',{headers:{Accept:'application/json'},cache:'no-store'});if(!r.ok)return;const p=await r.json(),d=p.data||{},x=p.details||{};drawFestivals(p.date?[p.date.year,String(p.date.month).padStart(2,'0'),String(p.date.date).padStart(2,'0')].join('-'):null);draw(ids.ch.day,x.choghadiya||d.choghadiya,'day');draw(ids.ch.night,x.choghadiya||d.choghadiya,'night');draw(ids.hr.day,x.hora||d.hora,'day');draw(ids.hr.night,x.hora||d.hora,'night');}catch(e){console.warn('Panchang chart render:',e)}}
 const style=document.createElement('style');style.textContent='.panchang-festival-wrap{width:100%;color:#3d3327}.panchang-festival-today{display:block;padding:10px 12px;border-radius:9px;background:#fff1d4;color:#80520f;margin-bottom:12px}.panchang-festival-heading{display:block;color:#80520f;margin:8px 0}.panchang-festival-list{display:grid;gap:8px}.panchang-festival-row{display:flex;align-items:center;gap:12px;padding:10px 12px;border:1px solid #eadfc9;background:#fff;border-radius:10px}.panchang-festival-row time{flex:0 0 112px;color:#79561e;font-size:12px;font-weight:700}.panchang-festival-row span{display:grid;gap:2px}.panchang-festival-row strong{color:#29435c;font-size:13px}.panchang-festival-row small{color:#6b7280;font-size:11px}.panchang-festival-note{display:block;margin-top:11px;color:#766b5b;font-size:10px;line-height:1.6}@media(max-width:420px){.panchang-festival-row{gap:8px;padding:9px}.panchang-festival-row time{flex-basis:94px;font-size:11px}}';document.head.appendChild(style);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',load,{once:true});else load();
})();