
// Smooth scrolling

document.querySelectorAll('a[href^="#"]').forEach(link => {

    link.addEventListener("click", function(e){

        e.preventDefault();

        document.querySelector(this.getAttribute("href"))
        .scrollIntoView({

            behavior:"smooth"

        });

    });

});



// Scroll animation

const cards = document.querySelectorAll(".card, .box");


window.addEventListener("scroll", ()=>{


cards.forEach(card=>{


let position = card.getBoundingClientRect().top;


if(position < window.innerHeight - 100){

card.style.opacity="1";
card.style.transform="translateY(0)";


}


});


});



// Initial animation

cards.forEach(card=>{

card.style.opacity="0";
card.style.transform="translateY(40px)";
card.style.transition="0.6s";

});

// Form Submission Alert
const form = document.getElementById('consultation-form');
if (form) {
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    alert('Aapki jankari safaltapoorvak bhej di gayi hai. Hum shighra hi aapko sampark karenge.');
    form.reset();
  });
}

// Smooth Scroll
document.documentElement.style.scrollBehavior = 'smooth';

// ==========================================
// 1. Scroll Reveal Animation Setup
// ==========================================
if (typeof AOS !== 'undefined') {
  AOS.init({
    duration: 1000,
    once: true
  });
}

// ==========================================
// 2. Daily Suvichar Script
// ==========================================
const suvichars = [
  { thought: "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन।", meaning: "कर्म करते रहो, फल की चिंता मत करो। आपका कर्तव्य ही आपकी शक्ति है।" },
  { thought: "सत्यमेव जयते नानृतम्।", meaning: "सत्य की ही सदा विजय होती है, असत्य की नहीं।" },
  { thought: "अहिंसा परमो धर्मः।", meaning: "अहिंसा और दया ही मानव जीवन का सबसे बड़ा धर्म है।" },
  { thought: "विद्या ददाति विनयं।", meaning: "सच्ची विद्या मनुष्य को विनम्र और श्रेष्ठ बनाती है।" },
  { thought: "योगः कर्मसु कौशलम्।", meaning: "अपने कार्य को कुशलता और ईमानदारी से करना ही योग है।" },
  { thought: "उद्यमेन हि सिध्यन्ति कार्याणि न मनोरथैः।", meaning: "कार्यों की सिद्धि केवल परिश्रम से होती है, सिर्फ इच्छा करने से नहीं।" },
  { thought: "वसुधैव कुटुम्बकम्।", meaning: "संपूर्ण पृथ्वी ही हमारा एक परिवार है, सभी के प्रति प्रेम रखें।" }
];

const today = new Date().getDate();
const index = today % suvichars.length;

const thoughtEl = document.getElementById('daily-thought');
const meaningEl = document.getElementById('thought-meaning');

if (thoughtEl && meaningEl) {
  thoughtEl.innerText = `"${suvichars[index].thought}"`;
  meaningEl.innerText = `— ${suvichars[index].meaning}`;
}



// Live Google Drive PDF library (JSONP avoids cross-origin fetch restrictions)
(function loadDrivePdfLibrary() {
  const status = document.getElementById('drive-pdf-status');
  const list = document.getElementById('drive-pdf-list');
  if (!status || !list) return;

  window.handleDrivePdfLibrary = function(data) {
    list.replaceChildren();
    if (!data || data.success !== true || !Array.isArray(data.files)) {
      status.textContent = 'PDF सूची अभी उपलब्ध नहीं है। कृपया थोड़ी देर बाद पुनः प्रयास करें।';
      return;
    }
    if (data.files.length === 0) {
      status.textContent = 'इस Drive फ़ोल्डर में अभी कोई PDF नहीं मिली।';
      return;
    }
    status.textContent = 'कुल ' + data.files.length + ' PDF उपलब्ध हैं।';
    data.files.forEach(function(file) {
      if (!file || !file.id) return;
      const item = document.createElement('article');
      item.className = 'drive-pdf-item';
      const title = document.createElement('h4');
      title.textContent = file.name || 'बिना नाम की PDF';
      const actions = document.createElement('div');
      actions.className = 'drive-pdf-actions';
      const read = document.createElement('a');
      const bookUrl = new URL('pdf.html', window.location.href);
      bookUrl.searchParams.set('id', file.id);
      bookUrl.searchParams.set('name', file.name || 'ग्रंथ');
      read.href = bookUrl.href;
      read.textContent = 'पूरे पेज पर पढ़ें';

      const previewFrame = document.createElement('iframe');
      previewFrame.className = 'drive-iframe';
      previewFrame.title = (file.name || 'PDF') + ' का Preview';
      previewFrame.loading = 'lazy';
      previewFrame.src = file.preview || ('https://drive.google.com/file/d/' + encodeURIComponent(file.id) + '/preview');
      previewFrame.style.display = 'block';
      previewFrame.style.width = '100%';
      previewFrame.style.height = '560px';
      previewFrame.style.marginTop = '14px';
      previewFrame.style.border = '1px solid rgba(255,255,255,.15)';
      previewFrame.style.borderRadius = '12px';
      previewFrame.allow = 'autoplay';

      const download = document.createElement('a');
      download.className = 'download';
      download.href = file.download || ('https://drive.google.com/uc?export=download&id=' + encodeURIComponent(file.id));
      download.target = '_blank';
      download.rel = 'noopener noreferrer';
      download.textContent = 'डाउनलोड करें';
      actions.append(read, download);
      item.append(title, previewFrame, actions);
      list.appendChild(item);
    });
    if (!list.children.length) status.textContent = 'इस Drive फ़ोल्डर में अभी कोई PDF नहीं मिली।';

    const search = document.getElementById('drive-pdf-search');
    if (search && !search.dataset.ready) {
      search.dataset.ready = 'true';
      search.addEventListener('input', function() {
        const term = search.value.trim().toLocaleLowerCase('hi');
        let visible = 0;
        Array.from(list.children).forEach(function(card) {
          const match = card.textContent.toLocaleLowerCase('hi').includes(term);
          card.hidden = !match;
          if (match) visible++;
        });
        status.textContent = term
          ? (visible ? visible + ' पुस्तकें मिलीं।' : 'इस नाम से कोई पुस्तक नहीं मिली।')
          : 'कुल ' + list.children.length + ' PDF उपलब्ध हैं।';
      });
    }
  };

  const tag = document.createElement('script');
  tag.src = 'https://script.google.com/macros/s/AKfycbx8GUE-v-_D25t26Iy1k3mo2W2VfyG2Wnh02gsjEVdnOiP9NHUmiHkr0_EjezIhaTLgOw/exec?callback=handleDrivePdfLibrary';
  tag.onerror = function() {
    status.textContent = 'PDF सूची लोड नहीं हो पाई। इंटरनेट कनेक्शन जाँचकर पेज रीफ़्रेश करें।';
  };
  document.head.appendChild(tag);
})();


/* Per-PDF reactions, comments and notification backend. */
(function setupPdfReactions() {
  const STORE = 'devTiwariPdfReactions_v1';
  const NOTIFICATION_ENDPOINT = 'https://script.google.com/macros/s/AKfycby9NvMn0XIybhTvv16hR6YCsDXGysJtJP5SBC0F52LN2WFk-Abp-w98zYnNMdlQAtJh/exec';

  function readVotes() {
    try { return JSON.parse(localStorage.getItem(STORE) || '{}'); }
    catch (e) { return {}; }
  }

  function sendToBackend(payload) {
    return fetch(NOTIFICATION_ENDPOINT, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
  }

  function addReaction(iframe) {
    if (!iframe || iframe.dataset.reactionsAdded === 'true') return;
    const src = iframe.getAttribute('src') || '';
    const match = src.match(/\/d\/([^/]+)\//);
    const id = match ? match[1] : (iframe.title || 'pdf-' + Math.random().toString(36).slice(2));
    const host = iframe.closest('.drive-pdf-item, .card') || iframe.parentElement?.parentElement;
    if (!host) return;

    const bar = document.createElement('section');
    bar.className = 'pdf-reaction-bar';
    bar.dataset.pdfReactionId = id;
    const label = document.createElement('span');
    label.className = 'pdf-reaction-label';
    label.textContent = 'इस PDF पर अपनी राय दें';

    const like = document.createElement('button');
    like.type = 'button';
    like.className = 'pdf-reaction-btn like';
    like.innerHTML = '<i class="fa-solid fa-thumbs-up" aria-hidden="true"></i> पसंद';
    const dislike = document.createElement('button');
    dislike.type = 'button';
    dislike.className = 'pdf-reaction-btn dislike';
    dislike.innerHTML = '<i class="fa-solid fa-thumbs-down" aria-hidden="true"></i> पसंद नहीं';

    const commentLabel = document.createElement('label');
    commentLabel.className = 'pdf-comment-label';
    commentLabel.textContent = 'टिप्पणी / सुझाव लिखें';
    const comment = document.createElement('textarea');
    comment.className = 'pdf-comment-input';
    comment.rows = 2;
    comment.maxLength = 1000;
    comment.placeholder = 'इस पुस्तक के बारे में अपनी राय यहाँ लिखें...';

    const send = document.createElement('button');
    send.type = 'button';
    send.className = 'pdf-comment-send';
    send.innerHTML = '<i class="fa-solid fa-paper-plane" aria-hidden="true"></i> टिप्पणी भेजें';

    const note = document.createElement('small');
    note.className = 'pdf-reaction-note';
    note.textContent = 'आपकी पसंद और टिप्पणी सुरक्षित रूप से दर्ज होगी। टिप्पणी पर ईमेल सूचना भेजी जाएगी।';

    function titleOfPdf() {
      return host.querySelector('h3, h4, h5')?.textContent?.trim() || iframe.title || 'PDF';
    }

    function render() {
      const votes = readVotes();
      const current = votes[id] || '';
      like.setAttribute('aria-pressed', String(current === 'like'));
      dislike.setAttribute('aria-pressed', String(current === 'dislike'));
    }

    function vote(value) {
      const votes = readVotes();
      const next = votes[id] === value ? '' : value;
      if (next) votes[id] = next; else delete votes[id];
      try { localStorage.setItem(STORE, JSON.stringify(votes)); } catch (e) {}
      render();
      sendToBackend({
        type: value,
        pdfId: id,
        pdfName: titleOfPdf(),
        pageUrl: window.location.href
      }).catch(function() {
        note.textContent = 'प्रतिक्रिया भेजने में समस्या हुई। कृपया पुनः प्रयास करें।';
      });
    }

    like.addEventListener('click', () => vote('like'));
    dislike.addEventListener('click', () => vote('dislike'));

    send.addEventListener('click', function() {
      const message = comment.value.trim();
      if (!message) {
        comment.focus();
        comment.setCustomValidity('कृपया पहले अपनी टिप्पणी लिखें।');
        comment.reportValidity();
        comment.setCustomValidity('');
        return;
      }
      send.disabled = true;
      send.textContent = 'भेज रहे हैं…';
      sendToBackend({
        type: 'comment',
        pdfId: id,
        pdfName: titleOfPdf(),
        comment: message,
        pageUrl: window.location.href
      }).then(function() {
        note.textContent = 'आपकी टिप्पणी भेज दी गई है। धन्यवाद!';
        comment.value = '';
      }).catch(function() {
        note.textContent = 'टिप्पणी भेजने में समस्या हुई। कृपया पुनः प्रयास करें।';
      }).finally(function() {
        send.disabled = false;
        send.innerHTML = '<i class="fa-solid fa-paper-plane" aria-hidden="true"></i> टिप्पणी भेजें';
      });
    });

    bar.append(label, like, dislike, commentLabel, comment, send, note);
    const target = iframe.closest('.drive-pdf-item, .card');
    if (target) target.appendChild(bar);
    else iframe.parentElement.insertAdjacentElement('afterend', bar);
    iframe.dataset.reactionsAdded = 'true';
    render();
  }

  function scan(root) {
    if (root.matches && root.matches('iframe[src*="/preview"]')) addReaction(root);
    if (root.querySelectorAll) root.querySelectorAll('iframe[src*="/preview"]').forEach(addReaction);
  }
  scan(document);
  const observer = new MutationObserver(records => records.forEach(record =>
    record.addedNodes.forEach(node => { if (node.nodeType === 1) scan(node); })
  ));
  observer.observe(document.body, { childList: true, subtree: true });
})();


// Load the daily Panchang dashboard and Acharya AI assistant.
(function(){var s=document.createElement('script');s.src='/dashboard.js';s.defer=true;document.head.appendChild(s);})();


/* DIVYA RAHASYALOK: self-contained in-site knowledge section. */
(function initDivyaRahasyalok(){
  function mount(){
    if(document.getElementById('divya-rahasyalok')) return;
    const hub=document.querySelector('.category-hub-grid');
    if(!hub) return;
    const tile=document.createElement('button');
    tile.type='button';
    tile.className='category-tile divya-rah tile';
    tile.innerHTML='<i class="fa-solid fa-om" aria-hidden="true"></i><strong>दिव्य रहस्यलोक</strong><small>देवता, स्तोत्र, मंत्र, तंत्र एवं सनातन के गूढ़ विषय</small><span>विभाग खोलें <i class="fa-solid fa-arrow-right"></i></span>';
    tile.addEventListener('click',openHub);
    hub.appendChild(tile);

    const nav=document.querySelector('#dropdownMenu ul');
    if(nav && !document.getElementById('divya-rahasyalok-nav')){
      const li=document.createElement('li'); li.id='divya-rahasyalok-nav';
      li.innerHTML='<a href="javascript:void(0)"><i class="fa-solid fa-om" style="color:#a87928"></i> दिव्य रहस्यलोक</a>';
      li.querySelector('a').addEventListener('click',function(){ if(typeof closeMenu==='function') closeMenu(); openHub(); });
      nav.insertBefore(li,nav.querySelector('hr'));
    }

    const style=document.createElement('style');
    style.id='divya-rahasyalok-style';
    style.textContent=`
      #divya-rahasyalok{position:fixed;inset:0;z-index:10080;display:none;overflow-y:auto;background:#f6f0e4;color:#392d20}
      #divya-rahasyalok.is-open{display:block}
      .dr-top{position:sticky;top:0;z-index:3;display:flex;align-items:center;gap:12px;padding:13px clamp(14px,4vw,34px);background:rgba(255,252,245,.97);border-bottom:1px solid #dfc99e;box-shadow:0 5px 18px #4b351410;backdrop-filter:blur(12px)}
      .dr-back,.dr-close{width:40px;height:40px;flex:0 0 40px;border:1px solid #d9c49b;border-radius:50%;background:#fffaf0;color:#76521d;font-size:18px;cursor:pointer}
      .dr-top-title{flex:1;min-width:0}.dr-top-title strong{display:block;color:#68491c;font-size:clamp(16px,3vw,21px)}.dr-top-title small{color:#806e55;font-size:11px}
      .dr-wrap{width:min(1080px,100%);margin:0 auto;padding:26px 18px 60px}
      .dr-hero{text-align:center;padding:24px 18px 28px;border:1px solid #e2d0aa;border-radius:20px;background:radial-gradient(circle at 50% 0,#f6e6c5,transparent 70%),#fffaf1}
      .dr-hero-icon{width:62px;height:62px;display:grid;place-items:center;margin:0 auto 12px;border-radius:50%;background:linear-gradient(145deg,#d9b66f,#956a29);color:white;font-size:29px;box-shadow:0 8px 22px #98702d30}
      .dr-hero h1{margin:0 0 7px;color:#67491d;font-size:clamp(25px,5vw,36px)}.dr-hero p{margin:0;color:#655640;font-size:13px;line-height:1.8}
      .dr-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;margin-top:22px}
      .dr-category{display:flex;flex-direction:column;align-items:flex-start;min-height:158px;padding:19px;border:1px solid #e0cfaa;border-radius:16px;background:linear-gradient(145deg,#fffefa,#f5ecdc);text-align:left;cursor:pointer;box-shadow:0 7px 20px #513a160b;transition:.2s}
      .dr-category:hover{transform:translateY(-3px);box-shadow:0 12px 25px #513a1618}
      .dr-category i{font-size:24px;color:#9a702e;margin-bottom:12px}.dr-category b{font-size:16px;color:#654719}.dr-category small{margin-top:6px;color:#665844;font-size:12px;line-height:1.65}.dr-category em{margin-top:auto;padding-top:12px;color:#946b28;font-size:11px;font-style:normal;font-weight:800}
      .dr-content-head{display:flex;align-items:center;gap:12px;margin:4px 0 18px;padding:17px;border-radius:15px;background:#fffaf1;border:1px solid #e2d0aa}
      .dr-content-head .dr-symbol{font-size:27px;color:#9a702e}.dr-content-head h2{margin:0;color:#67491d;font-size:21px}.dr-content-head p{margin:3px 0 0;color:#75634b;font-size:12px}
      .dr-topic-list{display:grid;gap:11px}.dr-topic{border:1px solid #dfcfad;border-radius:13px;background:#fffdf8;overflow:hidden}
      .dr-topic summary{display:flex;align-items:center;gap:10px;padding:15px 16px;cursor:pointer;list-style:none;color:#60451f;font-weight:800}
      .dr-topic summary::-webkit-details-marker{display:none}.dr-topic summary:after{content:'＋';margin-left:auto;color:#98702d;font-size:19px}.dr-topic[open] summary:after{content:'−'}
      .dr-topic-body{padding:0 17px 17px;color:#4f4537;font-size:13px;line-height:1.9}.dr-topic-body p{margin:0 0 8px}.dr-topic-body .dr-note{padding:10px 12px;border-left:3px solid #bd9651;background:#f7f0e2;border-radius:7px;color:#68563b}
      .dr-empty{padding:22px;border:1px dashed #d5bf91;border-radius:14px;background:#fffaf1;color:#67563e;text-align:center}
      @media(max-width:600px){.dr-wrap{padding:15px 12px 38px}.dr-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.dr-category{min-height:154px;padding:14px 12px}.dr-category b{font-size:13px}.dr-category small{font-size:10px}.dr-content-head{padding:13px}.dr-topic summary{padding:13px}.dr-topic-body{padding:0 13px 14px}}
      @media(max-width:360px){.dr-grid{grid-template-columns:1fr}.dr-category{min-height:130px}}
    `;
    document.head.appendChild(style);

    const overlay=document.createElement('section');
    overlay.id='divya-rahasyalok';
    overlay.setAttribute('aria-label','दिव्य रहस्यलोक');
    overlay.innerHTML=`
      <div class="dr-top">
        <button class="dr-back" type="button" aria-label="पीछे जाएँ" hidden>‹</button>
        <div class="dr-top-title"><strong>दिव्य रहस्यलोक</strong><small>सनातन ज्ञान • शास्त्रीय संदर्भ • आध्यात्मिक चिंतन</small></div>
        <button class="dr-close" type="button" aria-label="बंद करें">×</button>
      </div>
      <div class="dr-wrap"><div id="dr-view"></div></div>`;
    document.body.appendChild(overlay);
    const view=overlay.querySelector('#dr-view'), back=overlay.querySelector('.dr-back');
    const categories=[
      {id:'deva',name:'देवता एवं देवतत्त्व',icon:'fa-om',desc:'देवताओं के स्वरूप, उत्पत्ति, आयुध, वाहन, परिवार और तात्त्विक अर्थ।',topics:[
        ['देवता-स्वरूप का तत्त्व','देवता शब्द, देवत्व, सगुण उपासना तथा विभिन्न देव-स्वरूपों की शास्त्रीय अवधारणा।'],
        ['देवताओं के आयुध एवं वाहन','शंख, चक्र, त्रिशूल, कमल, गरुड़, नन्दी, मूषक आदि प्रतीकों के पुराणिक और तात्त्विक अर्थ।'],
        ['देवी-तत्त्व एवं शक्ति','देवी-माहात्म्य, शक्ति-तत्त्व, मातृका-परंपरा और प्रमुख देवी-स्वरूपों का परिचय।'],
        ['अवतार एवं देव-लीलाएँ','पुराणों और इतिहसों में वर्णित अवतारों, लीलाओं और उनके प्रसंगों का संदर्भ सहित अध्ययन।']
      ]},
      {id:'stotra',name:'स्तोत्र एवं स्तुति रहस्य',icon:'fa-book-open',desc:'स्तोत्र-पाठ, ऋषि, छन्द, देवता, विनियोग, अर्थ और पाठ-परंपरा।',topics:[
        ['स्तोत्र का स्वरूप एवं भेद','स्तोत्र, स्तुति, कवच, सहस्रनाम, अष्टक और सूक्त के अर्थ तथा पारंपरिक भेद।'],
        ['विनियोग, ऋषि, छन्द और देवता','पाठ से पहले दिए जाने वाले ऋषि, छन्द, देवता, बीज, शक्ति और कीलक आदि का अर्थ—जहाँ पाठ-परंपरा में उपलब्ध हो।'],
        ['प्रमुख स्तोत्रों का अर्थ','गणेश, शिव, विष्णु, देवी, सूर्य और नवग्रह स्तोत्रों का मूल पाठ, पदच्छेद और सरल भावार्थ।'],
        ['पाठ-विधि एवं परंपरा','विभिन्न स्तोत्रों के पाठ-नियम, न्यास और फलश्रुति का ग्रंथ-संदर्भ सहित परिचय।']
      ]},
      {id:'mantra',name:'मंत्र विद्या',icon:'fa-hands-praying',desc:'मंत्रों का शास्त्रीय स्वरूप, प्रकार, अर्थ, जप और परंपरा।',topics:[
        ['मंत्र का अर्थ एवं स्वरूप','मंत्र शब्द की व्युत्पत्ति, वैदिक मंत्र, तांत्रिक मंत्र और नाम-मंत्र की अवधारणा।'],
        ['बीज मंत्र एवं मंत्र-रचना','बीजाक्षर, प्रणव, देवता-संबंध और मंत्र के अंगों का शास्त्रीय परिचय।'],
        ['जप के प्रकार एवं नियम','वाचिक, उपांशु और मानसिक जप; माला, आसन, संख्या और अनुशासन की पारंपरिक जानकारी।'],
        ['मंत्र-स्रोत एवं शुद्ध पाठ','मंत्र का मूल ग्रंथ, शाखा या परंपरा पहचानना; पाठांतर और उच्चारण पर ध्यान।']
      ]},
      {id:'tantra',name:'तंत्र एवं आगम',icon:'fa-mandala',desc:'आगम, तंत्र-ग्रंथ, पूजा-पद्धति, दीक्षा और साधना-सिद्धांत का अध्ययन।',topics:[
        ['तंत्र एवं आगम का परिचय','तंत्र, आगम और निगम शब्दों का अर्थ तथा शैव, शाक्त और वैष्णव आगमिक परंपराएँ।'],
        ['तांत्रिक ग्रंथ एवं परंपराएँ','प्रमुख आगम-निगम, तंत्र-ग्रंथ और उनकी ऐतिहासिक-दार्शनिक पृष्ठभूमि।'],
        ['पूजा-विधान एवं उपचार','आवाहन, आसन, पाद्य, अर्घ्य, आचमन, स्नान, नैवेद्य और उपहार आदि उपचारों का परिचय।'],
        ['दीक्षा एवं गुरु-परंपरा','दीक्षा की अवधारणा, गुरु-शिष्य परंपरा और ग्रंथों में वर्णित पात्रता का विवेचन।']
      ]},
      {id:'yantra',name:'यंत्र एवं प्रतीक',icon:'fa-shapes',desc:'यंत्रों की रचना, ज्यामिति, देवता-संबंध और उपासना में उनका स्थान।',topics:[
        ['यंत्र का तात्त्विक अर्थ','यंत्र शब्द, मंडल, ज्यामितीय प्रतीक और ध्यान-परंपरा में उनका स्थान।'],
        ['श्रीयंत्र का परिचय','श्रीयंत्र की रचना, त्रिकोण, आवरण और श्रीविद्या परंपरा का सामान्य परिचय।'],
        ['मंडल एवं न्यास-चिह्न','मंडल, पद्म, भूपुर और अन्य प्रतीकों के शास्त्रीय अर्थ।']
      ]},
      {id:'sadhana',name:'उपासना एवं साधना',icon:'fa-spa',desc:'पूजा, ध्यान, न्यास, व्रत, नियम और भक्ति-उपासना की परंपराएँ।',topics:[
        ['उपासना के मार्ग','श्रवण, कीर्तन, स्मरण, अर्चन, ध्यान और जप आदि साधना-मार्ग।'],
        ['पूजा के अंग एवं क्रम','संकल्प से विसर्जन तक पूजा के सामान्य अंग और विभिन्न परंपराओं में उनके भेद।'],
        ['ध्यान एवं न्यास','ध्यान-श्लोक, करन्यास, अङ्गन्यास और उनके प्रयोजन का परिचय।'],
        ['व्रत एवं अनुष्ठान','व्रत-विधान, नियम, उद्यापन और संबंधित ग्रंथ-संदर्भ।']
      ]},
      {id:'rahasya',name:'पुराण एवं शास्त्रीय रहस्य',icon:'fa-scroll',desc:'पुराणों, उपनिषदों, इतिहास-ग्रंथों और धर्मशास्त्र के गूढ़ प्रसंग।',topics:[
        ['पुराणों के गूढ़ प्रसंग','भागवत, शिव, देवी, विष्णु, ब्रह्मवैवर्त आदि पुराणों के प्रसंगों का पाठ-आधारित विवेचन।'],
        ['उपनिषदों का रहस्य-दर्शन','आत्मा, ब्रह्म, माया, ईश्वर, सृष्टि और मोक्ष संबंधी प्रमुख उपनिषद्-विचार।'],
        ['शास्त्रीय मतभेद एवं समन्वय','विभिन्न ग्रंथों में आए पाठांतर, कथांतर और सम्प्रदायगत व्याख्याओं की तुलना।'],
        ['प्रतीक, कथा और तत्त्वार्थ','पौराणिक कथाओं के प्रतीकात्मक अर्थ और पारंपरिक भाष्यों का परिचय।']
      ]}
    ];
    function showHome(){
      back.hidden=true;
      view.innerHTML='<div class="dr-hero"><div class="dr-hero-icon">ॐ</div><h1>दिव्य रहस्यलोक</h1><p>देवताओं के स्वरूप से लेकर स्तोत्र, मंत्र, तंत्र, यंत्र और शास्त्रों के गूढ़ तत्त्वों तक—प्रामाणिक ग्रंथ-संदर्भों के साथ ज्ञान का सुव्यवस्थित संग्रह।</p></div><div class="dr-grid">'+categories.map(c=>'<button class="dr-category" type="button" data-cat="'+c.id+'"><i class="fa-solid '+c.icon+'"></i><b>'+c.name+'</b><small>'+c.desc+'</small><em>विषय देखें →</em></button>').join('')+'</div>';
      view.querySelectorAll('[data-cat]').forEach(btn=>btn.addEventListener('click',()=>showCategory(btn.dataset.cat)));
    }
    function showCategory(id){
      const c=categories.find(x=>x.id===id); if(!c)return;
      back.hidden=false;
      view.innerHTML='<div class="dr-content-head"><span class="dr-symbol"><i class="fa-solid '+c.icon+'"></i></span><div><h2>'+c.name+'</h2><p>'+c.desc+'</p></div></div><div class="dr-topic-list">'+c.topics.map((t,i)=>'<details class="dr-topic"><summary>'+t[0]+'</summary><div class="dr-topic-body"><p>'+t[1]+'</p><p class="dr-note">इस विषय की विस्तृत सामग्री, मूल श्लोक/मंत्र और ग्रंथ-संदर्भ इसी विभाग में क्रमशः जोड़े जाएँगे। जहाँ पाठ-परंपरा में मतभेद होगा, वहाँ स्रोत और पाठांतर अलग से दर्शाए जाएँगे।</p></div></details>').join('')+'</div>';
    }
    function openHub(){ overlay.classList.add('is-open'); document.body.style.overflow='hidden'; showHome(); overlay.scrollTop=0; }
    function closeHub(){ overlay.classList.remove('is-open'); document.body.style.overflow=''; }
    tile.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openHub();}});
    back.addEventListener('click',showHome);
    overlay.querySelector('.dr-close').addEventListener('click',closeHub);
    overlay.addEventListener('click',e=>{if(e.target===overlay)closeHub();});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&overlay.classList.contains('is-open'))closeHub();});
    window.openDivyaRahasyalok=openHub;
    showHome();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',mount,{once:true}); else mount();
})();
