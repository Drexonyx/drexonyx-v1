const RAW = 'https://raw.githubusercontent.com/Drexonyx/drexonyx-v1/launch-live-2026-12-24/';
const DEMOS = {
  '/demo/qr-menu/': 'demo/qr-menu/index.html',
  '/demo/whatsapp-ordering/': 'demo/whatsapp-ordering/index.html',
  '/demo/barber-booking/': 'demo/barber-booking/index.html',
  '/demo/landing-bio-link/': 'demo/landing-bio-link/index.html',
  '/demo/campaign-content/': 'demo/campaign-content/index.html',
  '/demo/logo-identity/': 'demo/logo-identity/index.html'
};

async function fetchText(path) {
  const r = await fetch(RAW + path, { cf: { cacheTtl: 60, cacheEverything: true } });
  if (!r.ok) throw new Error(path + ' ' + r.status);
  return r.text();
}

async function homeHtml() {
  const parts = await Promise.all(
    Array.from({ length: 15 }, (_, i) => fetchText('parts/' + String(i).padStart(2, '0') + '.part'))
  );
  let html = parts.join('');

  // 0) English first for external visitors (owner 2026-12-24: recipients
  //    do not read Arabic). Arabic stays one tap away in the globe menu.
  //    Fresh preference key: the old key was auto-saved as "ar" on first
  //    load, so honouring it would keep past visitors in Arabic forever.
  //    Explicit toggle choice is saved under drexonyx-lang-v2; ?lang=ar|en wins.
  html = html.replace('<html lang="ar" dir="rtl">', '<html lang="en" dir="ltr">');
  html = html.replace(
    "<script>document.documentElement.classList.add('js');try{var l=localStorage.getItem('drexonyx-lang');if(l==='en'||l==='ar'){document.documentElement.lang=l;document.documentElement.dir=(l==='ar'?'rtl':'ltr');}}catch(e){}</script>",
    "<script>document.documentElement.classList.add('js');try{var q=new URLSearchParams(location.search).get('lang');var l=(q==='ar'||q==='en')?q:localStorage.getItem('drexonyx-lang-v2');if(l==='en'||l==='ar'){document.documentElement.lang=l;document.documentElement.dir=(l==='ar'?'rtl':'ltr');}}catch(e){}</script>"
  );
  html = html.replaceAll('localStorage.setItem("drexonyx-lang", lang)',
    'localStorage.setItem("drexonyx-lang-v2", lang)');
  html = html.replace('<title>DREXONYX — أنظمة مؤسسات وتجهيز شركات | دبي</title>',
    '<title>DREXONYX | Enterprise Systems &amp; Company Setup in Dubai</title>');
  html = html.replace('<meta property="og:title" content="DREXONYX — أنظمة مؤسسات وتجهيز شركات | دبي" />',
    '<meta property="og:title" content="DREXONYX | Enterprise Systems &amp; Company Setup in Dubai" />\n<meta property="og:locale" content="en_US" />\n<meta property="og:url" content="https://drexonyx.com/" />');
  html = html.replace(/<meta property="og:description" content="[^"]*" \/>/,
    '<meta property="og:description" content="Every order. Every employee. Every customer. One system. DREXONYX builds enterprise systems and sets up and equips companies in Dubai — Arabic / English." />');
  html = html.replace('id="langCode">AR</span>', 'id="langCode">EN</span>');
  html = html.replace('aria-checked="true" data-lang-option="ar"', 'aria-checked="false" data-lang-option="ar"');
  html = html.replace('aria-checked="false" data-lang-option="en"', 'aria-checked="true" data-lang-option="en"');

  // 1) Video: serve a real MP4 file instead of a 6.5MB base64 data URI
  //    (application/octet-stream), which mobile browsers refuse to autoplay.
  html = html.replace(
    /<video id="filmVideo" src="data:[^"]+"/,
    '<video id="filmVideo" src="/intro-film.mp4" autoplay'
  );

  // 2) Autoplay muted first (browsers always allow muted autoplay);
  //    sound stays one tap away on the existing sound pill.
  html = html.replace(
    'filmVideo.muted = false; filmVideo.loop = true;\n    var p = filmVideo.play();',
    'filmVideo.muted = true; filmVideo.defaultMuted = true; filmVideo.loop = true;\n    var p = filmVideo.play();'
  );

  // 3) Do not let data-saver / reduced-motion settings silently kill the
  //    film: the owner requires it playing continuously on the page.
  html = html.replace(
    /if \(REDUCED \|\| \(conn && conn\.saveData\)\)\{\s*filmAutoPreview = false; filmVideo\.loop = true; filmSync\(\); return;\s*\}/,
    'filmVideo.loop = true;'
  );

  // 4) Demo viewer: point at public demo routes on this domain instead of
  //    internal /space/ routes an external visitor cannot open.
  html = html.replace(
    'href="/space/drexonyx-qr-table-menu-demo/"',
    'href="/demo/qr-menu/"'
  );
  html = html.replace(
    /function demoUrl\(slug\)\{[\s\S]*?return "\/space\/" \+ slug \+ "\/";\s*\}/,
    'function demoUrl(slug){ var m = {"drexonyx-qr-table-menu-demo":"/demo/qr-menu/","nzm-tlbt-mt-m-wtsb":"/demo/whatsapp-ordering/","drexonyx-barbers-demo":"/demo/barber-booking/","drexonyx-landing-bio-link-demo":"/demo/landing-bio-link/","drexonyx-campaign-content-demo":"/demo/campaign-content/","drexonyx-logo-identity-demo":"/demo/logo-identity/"}; return m[slug] || "/demo/qr-menu/"; }'
  );

  // 4b) Portfolio card 2: original DREXONYX-branded delivery motorcycle
  //     in Dubai (generated for DREXONYX 2026-12-24; no competitor logo).
  //     Served by this Worker from assets/drexonyx-delivery-dubai.jpg.b64.
  html = html.replace(
    /(pf-card flagship live2[\s\S]*?<img src=")data:[^"]+(")/,
    '$1/assets/drexonyx-delivery-dubai.jpg$2'
  );
  html = html.replace('alt="أهرامات توابل زعفرانية وطينية في سوق شرقي دافئ"',
    'alt="دراجة توصيل نارية بصندوق DREXONYX الكحلي والذهبي في شارع بدبي"');
  html = html.replace('pfWaAlt:"Saffron and clay spice pyramids in a warm eastern market"',
    'pfWaAlt:"DREXONYX navy-and-gold delivery motorcycle on a Dubai street",pfWaCreditPre:"Original artwork by"');
  html = html.replace('pfWaAlt:"أهرامات توابل زعفرانية وطينية في سوق شرقي دافئ"',
    'pfWaAlt:"دراجة توصيل نارية بصندوق DREXONYX الكحلي والذهبي في شارع بدبي",pfWaCreditPre:"عمل بصري أصلي من"');

  // 4c) Product 4 live (2026-12-25): Landing Page & Bio Link.
  //     Update the portfolio lead from three to four live systems,
  //     enrich the parked pr4 i18n strings, and inject a live flagship
  //     card after card 3. Slots 5-10 stay parked. No prices.
  html = html.replace('pfLead:"ثلاثة أنظمة حيّة بديمو كامل: منيو QR للطاولات، والطلب عبر واتساب، وحجوزات الصالون والحلاقة — افتح أي نظام وجرّبه بنفسك كما سيراه عميلك."',
    'pfLead:"أربعة أنظمة حيّة بديمو كامل: منيو QR للطاولات، والطلب عبر واتساب، وحجوزات الصالون والحلاقة، وصفحة هبوط ورابط بايو — افتح أي نظام وجرّبه بنفسك كما سيراه عميلك."');
  html = html.replace('pfLead:"Three live systems with full demos: the QR table menu, WhatsApp ordering, and salon & barber booking — open any system and try it yourself, exactly as your customer will see it."',
    'pfLead:"Four live systems with full demos: the QR table menu, WhatsApp ordering, salon & barber booking, and a landing page & bio link — open any system and try it yourself, exactly as your customer will see it."');
  html = html.replace('pr4D:"ستجرّب صفحة واحدة تجمع روابطك وتقود الزائر إلى واتساب."',
    'pr4D:"صفحة واحدة فاخرة تجمع كل روابطك وخدماتك وحجزك وواتساب في رابط واحد تكتبه في بايو إنستغرام — جرّبها كما سيراها عميلك.",pr4Tag:"صفحة وروابط",pr4F1:"كل روابطك وحجزك وواتساب في صفحة واحدة",pr4F2:"خدماتك بمددها ومعرض صورك",pr4F3:"عربي / إنجليزي وتُخصَّص باسم عملك وصورك",pfAskCta4:"اطلب صفحة هبوط عملك على واتساب"');
  html = html.replace('pr4D:"You will try one page that gathers your links and leads visitors to WhatsApp."',
    'pr4D:"One elegant page that gathers all your links, services, booking and WhatsApp in a single link for your Instagram bio — try it exactly as your customer will see it.",pr4Tag:"Landing & Links",pr4F1:"All your links, booking and WhatsApp on one page",pr4F2:"Your services with durations and your photo gallery",pr4F3:"Arabic / English, customised with your business name and photos",pfAskCta4:"Order your landing page on WhatsApp"');
  const card4 = `<article class="pf-card flagship live4 reveal">
          <div class="pf-media-link">
            <span class="pf-media pf-photo img-shell" data-img-shell><img src="https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1000&q=80" data-i18n-alt="pf4Alt" loading="lazy" alt="صالون أنيق بإضاءة دافئة" width="500" height="750" /><span class="img-fallback" data-i18n="imgFallback">تعذّر تحميل الصورة — لكن الشعار والعنوان أعلاه يقولان كل شيء.</span></span>
          </div>
          <div class="pf-body">
            <span class="c-meta"><span class="d-no">4</span><span class="tag flagship-tag" data-i18n="pr4Tag">صفحة وروابط</span></span>
            <h3 data-i18n="pr4T">صفحة هبوط ورابط بايو</h3>
            <p data-i18n="pr4D">صفحة واحدة فاخرة تجمع كل روابطك وخدماتك وحجزك وواتساب في رابط واحد تكتبه في بايو إنستغرام — جرّبها كما سيراها عميلك.</p>
            <ul><li data-i18n="pr4F1">كل روابطك وحجزك وواتساب في صفحة واحدة</li><li data-i18n="pr4F2">خدماتك بمددها ومعرض صورك</li><li data-i18n="pr4F3">عربي / إنجليزي وتُخصَّص باسم عملك وصورك</li></ul>
            <span class="pf-actions">
              <button type="button" class="open" data-demo-open="drexonyx-landing-bio-link-demo" data-demo-title="Landing Page &amp; Bio Link" data-demo-title-ar="صفحة هبوط ورابط بايو" data-demo-title-en="Landing Page &amp; Bio Link"><span data-i18n="demoTry">افتح الديمو الحي</span><svg class="arr" width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15m0 0-6-6m6 6-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
              <a class="open open-alt" href="https://wa.me/971521770988?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7%D9%8B%20DREXONYX%D8%8C%20%D8%A3%D8%B1%D9%8A%D8%AF%20%D8%B5%D9%81%D8%AD%D8%A9%20%D9%87%D8%A8%D9%88%D8%B7%20%D9%88%D8%B1%D8%A7%D8%A8%D8%B7%20%D8%A8%D8%A7%D9%8A%D9%88%20%D9%84%D8%B9%D9%85%D9%84%D9%8A."><span data-i18n="pfAskCta4">اطلب صفحة هبوط عملك على واتساب</span><svg class="arr" width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15m0 0-6-6m6 6-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
            </span>
            <span class="pf-credit pf-credit-solo"><span data-i18n="pfCreditPre">الصورة مرخّصة من</span> <a href="https://unsplash.com">Unsplash</a></span>
          </div>
        </article>`;
  html = html.replace(/(<article class="pf-card flagship live3[\s\S]*?<\/article>)/, '$1\n        ' + card4);
  html = html.replace('<span data-i18n="pfCreditPre">الصورة مرخّصة من</span> <a href="https://images.pexels.com/photos/5504603/pexels-photo-5504603.jpeg?auto=compress&amp;cs=tinysrgb&amp;w=600">Pexels</a>',
    '<span data-i18n="pfWaCreditPre">عمل بصري أصلي من</span> <a href="/assets/drexonyx-delivery-dubai.jpg">DREXONYX</a>');

  // 4d) Product 6 live (2026-12-25): Campaign & Content Package.
  //     Update the portfolio lead from four to five live systems,
  //     enrich the parked pr6 i18n strings, and inject a live flagship
  //     card after card 4. Slots 5 and 7-10 stay parked. No prices.
  html = html.replace('pfLead:"أربعة أنظمة حيّة بديمو كامل: منيو QR للطاولات، والطلب عبر واتساب، وحجوزات الصالون والحلاقة، وصفحة هبوط ورابط بايو — افتح أي نظام وجرّبه بنفسك كما سيراه عميلك."',
    'pfLead:"خمسة أنظمة حيّة بديمو كامل: منيو QR للطاولات، والطلب عبر واتساب، وحجوزات الصالون والحلاقة، وصفحة هبوط ورابط بايو، وحملة إعلانية وباقة محتوى — افتح أي نظام وجرّبه بنفسك كما سيراه عميلك."');
  html = html.replace('pfLead:"Four live systems with full demos: the QR table menu, WhatsApp ordering, salon & barber booking, and a landing page & bio link — open any system and try it yourself, exactly as your customer will see it."',
    'pfLead:"Five live systems with full demos: the QR table menu, WhatsApp ordering, salon & barber booking, a landing page & bio link, and a campaign & content package — open any system and try it yourself, exactly as your customer will see it."');
  html = html.replace('pr6D:"ستشاهد صورًا رئيسية ومنشورات بهوية واحدة لعملك."',
    'pr6D:"حملة محتوى كاملة لشهر كامل بهوية واحدة: منشورات وريلز بكابشن عربي وإنجليزي وخطة نشر بأوقات الذروة — شاهد نموذجًا حيًّا كما سيراه جمهورك.",pr6Tag:"حملة ومحتوى",pr6F1:"12 منشورًا وريلز شهريًا بهوية بصرية واحدة",pr6F2:"كابشن عربي وإنجليزي لكل منشور",pr6F3:"خطة نشر أسبوعية بأوقات الذروة 20:00",pfAskCta6:"اطلب حملة محتوى عملك على واتساب"');
  html = html.replace('pr6D:"You will see key visuals and posts in one identity for your business."',
    'pr6D:"A full month of content in one identity: posts and reels with Arabic and English captions and a peak-hour publishing plan — watch a live sample exactly as your audience will see it.",pr6Tag:"Campaign & Content",pr6F1:"12 posts & reels a month in one visual identity",pr6F2:"Arabic & English captions on every post",pr6F3:"Weekly publishing calendar at the 20:00 peak hour",pfAskCta6:"Order your content campaign on WhatsApp"');
  const card6 = `<article class="pf-card flagship live6 reveal">
          <div class="pf-media-link">
            <span class="pf-media pf-photo img-shell" data-img-shell><img src="https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1000&q=80" data-i18n-alt="pf6Alt" loading="lazy" alt="فنجان قهوة مختصة بإضاءة دافئة في مقهى" width="500" height="750" /><span class="img-fallback" data-i18n="imgFallback">تعذّر تحميل الصورة — لكن الشعار والعنوان أعلاه يقولان كل شيء.</span></span>
          </div>
          <div class="pf-body">
            <span class="c-meta"><span class="d-no">6</span><span class="tag flagship-tag" data-i18n="pr6Tag">حملة ومحتوى</span></span>
            <h3 data-i18n="pr6T">حملة إعلانية ومحتوى</h3>
            <p data-i18n="pr6D">حملة محتوى كاملة لشهر كامل بهوية واحدة: منشورات وريلز بكابشن عربي وإنجليزي وخطة نشر بأوقات الذروة — شاهد نموذجًا حيًّا كما سيراه جمهورك.</p>
            <ul><li data-i18n="pr6F1">12 منشورًا وريلز شهريًا بهوية بصرية واحدة</li><li data-i18n="pr6F2">كابشن عربي وإنجليزي لكل منشور</li><li data-i18n="pr6F3">خطة نشر أسبوعية بأوقات الذروة 20:00</li></ul>
            <span class="pf-actions">
              <button type="button" class="open" data-demo-open="drexonyx-campaign-content-demo" data-demo-title="Campaign &amp; Content Package" data-demo-title-ar="حملة إعلانية وباقة محتوى" data-demo-title-en="Campaign &amp; Content Package"><span data-i18n="demoTry">افتح الديمو الحي</span><svg class="arr" width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15m0 0-6-6m6 6-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
              <a class="open open-alt" href="https://wa.me/971521770988?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7%D9%8B%20DREXONYX%D8%8C%20%D8%A3%D8%B1%D9%8A%D8%AF%20%D8%AD%D9%85%D9%84%D8%A9%20%D8%A5%D8%B9%D9%84%D8%A7%D9%86%D9%8A%D8%A9%20%D9%88%D8%A8%D8%A7%D9%82%D8%A9%20%D9%85%D8%AD%D8%AA%D9%88%D9%89%20%D9%84%D8%B9%D9%85%D9%84%D9%8A."><span data-i18n="pfAskCta6">اطلب حملة محتوى عملك على واتساب</span><svg class="arr" width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15m0 0-6-6m6 6-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
            </span>
            <span class="pf-credit pf-credit-solo"><span data-i18n="pfCreditPre">الصورة مرخّصة من</span> <a href="https://unsplash.com">Unsplash</a></span>
          </div>
        </article>`;
  html = html.replace(/(<article class="pf-card flagship live4[\s\S]*?<\/article>)/, '$1\n        ' + card6);

  // 4e) Product 5 live (2026-12-25): Logo & Visual Identity.
  //     Runs after 4d on purpose: card6 already sits after card4, so
  //     injecting card5 directly after card4 lands it between cards
  //     4 and 6, keeping the portfolio in number order 1-6.
  //     Update the portfolio lead from five to six live systems and
  //     enrich the parked pr5 i18n strings. Slot 7-10 stay parked.
  //     No prices.
  html = html.replace('pfLead:"خمسة أنظمة حيّة بديمو كامل: منيو QR للطاولات، والطلب عبر واتساب، وحجوزات الصالون والحلاقة، وصفحة هبوط ورابط بايو، وحملة إعلانية وباقة محتوى — افتح أي نظام وجرّبه بنفسك كما سيراه عميلك."',
    'pfLead:"ستة أنظمة حيّة بديمو كامل: منيو QR للطاولات، والطلب عبر واتساب، وحجوزات الصالون والحلاقة، وصفحة هبوط ورابط بايو، وشعار وهوية بصرية، وحملة إعلانية وباقة محتوى — افتح أي نظام وجرّبه بنفسك كما سيراه عميلك."');
  html = html.replace('pfLead:"Five live systems with full demos: the QR table menu, WhatsApp ordering, salon & barber booking, a landing page & bio link, and a campaign & content package — open any system and try it yourself, exactly as your customer will see it."',
    'pfLead:"Six live systems with full demos: the QR table menu, WhatsApp ordering, salon & barber booking, a landing page & bio link, logo & visual identity, and a campaign & content package — open any system and try it yourself, exactly as your customer will see it."');
  html = html.replace('pr5D:"ستشاهد اتجاهات شعار وهوية كاملة تُبنى لعلامتك."',
    'pr5D:"هوية بصرية كاملة تُبنى لعلامتك: اتجاهات شعار تختار منها، وألوان وخطوط وتطبيقات على منتجاتك — شاهد نموذجًا حيًّا كاملًا كما ستستلمه.",pr5Tag:"هوية بصرية",pr5F1:"ثلاثة اتجاهات شعار تختار منها اتجاهك",pr5F2:"ألوان وخطوط عربية ولاتينية متكاملة",pr5F3:"تطبيقات الهوية على التغليف والسوشيال والمطبوعات",pfAskCta5:"اطلب شعار وهوية عملك على واتساب"');
  html = html.replace('pr5D:"You will see logo directions and a complete identity built for your brand."',
    'pr5D:"A complete visual identity built for your brand: logo directions to choose from, colours, typography and applications on your products — watch a full live sample exactly as you will receive it.",pr5Tag:"Visual Identity",pr5F1:"Three logo directions to choose your route",pr5F2:"A full colour palette with Arabic & Latin typography",pr5F3:"Identity applications on packaging, social and print",pfAskCta5:"Order your logo & identity on WhatsApp"');
  const card5 = `<article class="pf-card flagship live5 reveal">
          <div class="pf-media-link">
            <span class="pf-media pf-photo img-shell" data-img-shell><img src="https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=1000&q=80" data-i18n-alt="pf5Alt" loading="lazy" alt="زجاجة عطر فاخرة بإضاءة دافئة وظلال أنيقة" width="500" height="750" /><span class="img-fallback" data-i18n="imgFallback">تعذّر تحميل الصورة — لكن الشعار والعنوان أعلاه يقولان كل شيء.</span></span>
          </div>
          <div class="pf-body">
            <span class="c-meta"><span class="d-no">5</span><span class="tag flagship-tag" data-i18n="pr5Tag">هوية بصرية</span></span>
            <h3 data-i18n="pr5T">شعار وهوية بصرية</h3>
            <p data-i18n="pr5D">هوية بصرية كاملة تُبنى لعلامتك: اتجاهات شعار تختار منها، وألوان وخطوط وتطبيقات على منتجاتك — شاهد نموذجًا حيًّا كاملًا كما ستستلمه.</p>
            <ul><li data-i18n="pr5F1">ثلاثة اتجاهات شعار تختار منها اتجاهك</li><li data-i18n="pr5F2">ألوان وخطوط عربية ولاتينية متكاملة</li><li data-i18n="pr5F3">تطبيقات الهوية على التغليف والسوشيال والمطبوعات</li></ul>
            <span class="pf-actions">
              <button type="button" class="open" data-demo-open="drexonyx-logo-identity-demo" data-demo-title="Logo &amp; Visual Identity" data-demo-title-ar="شعار وهوية بصرية" data-demo-title-en="Logo &amp; Visual Identity"><span data-i18n="demoTry">افتح الديمو الحي</span><svg class="arr" width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15m0 0-6-6m6 6-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
              <a class="open open-alt" href="https://wa.me/971521770988?text=%D9%85%D8%B1%D8%AD%D8%A8%D9%8B%D8%A7%20DREXONYX%D8%8C%20%D8%A3%D8%B1%D9%8A%D8%AF%20%D8%B4%D8%B9%D8%A7%D8%B1%20%D9%88%D9%87%D9%88%D9%8A%D8%A9%20%D8%A8%D8%B5%D8%B1%D9%8A%D8%A9%20%D9%84%D8%B9%D9%85%D9%84%D9%8A."><span data-i18n="pfAskCta5">اطلب شعار وهوية عملك على واتساب</span><svg class="arr" width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15m0 0-6-6m6 6-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
            </span>
            <span class="pf-credit pf-credit-solo"><span data-i18n="pfCreditPre">الصورة مرخّصة من</span> <a href="https://unsplash.com">Unsplash</a></span>
          </div>
        </article>`;
  html = html.replace(/(<article class="pf-card flagship live4[\s\S]*?<\/article>)/, '$1\n        ' + card5);

  // 5) Full-bleed hero fix. Every rule is inside min-width:1024px,
  //    so the approved mobile layout is literally untouched.
  const desktopCss = `<style id="desktop-beauty">
/* 2026-12-24 owner fix: hero is full-bleed, no boxed gold frame */
.hero-frame{display:none!important}
.hero{width:100%;min-height:calc(100svh - 65px);align-items:center;
 background:radial-gradient(900px 560px at 84% 6%,rgba(220,185,111,.30),transparent 62%),
 radial-gradient(760px 520px at 4% 98%,rgba(38,92,190,.38),transparent 66%),
 radial-gradient(520px 380px at 58% 112%,rgba(220,185,111,.14),transparent 70%),
 linear-gradient(140deg,#0a2148 0%,#020f30 52%,#00061a 100%)}
.hero:before{content:"";position:absolute;inset:0;pointer-events:none;z-index:1;
 background:linear-gradient(105deg,transparent 42%,rgba(247,237,217,.07) 50%,transparent 58%)}
.hero-stage{opacity:1}
.hero-in{width:min(1480px,100% - 64px);padding:64px 0 76px;gap:clamp(44px,5vw,88px)}
.hero-copy h1{font-size:clamp(58px,5.8vw,96px);line-height:1.04}
.hero .lead{font-size:clamp(17px,1.5vw,20px)}
.logo-object{filter:drop-shadow(0 22px 40px rgba(0,0,0,.55)) drop-shadow(0 0 34px rgba(198,161,91,.45))}
.ops-panel{box-shadow:0 34px 80px rgba(2,8,24,.55),inset 0 0 0 1px rgba(230,201,140,.28);backdrop-filter:blur(8px)}
.btn-gold{box-shadow:0 12px 32px rgba(198,161,91,.4)}
.door{transition:transform .35s ease,box-shadow .35s ease,border-color .35s ease}
.door:hover,.door:active{transform:translateY(-4px);box-shadow:0 18px 44px rgba(10,26,52,.16);border-color:rgba(198,161,91,.7)}
.film-player{box-shadow:0 30px 70px rgba(10,26,52,.28);outline:1px solid rgba(198,161,91,.45);outline-offset:6px}
.pf-card{box-shadow:0 18px 46px rgba(10,26,52,.14)}
.pf-card.flagship.live2 .pf-photo img{object-position:center 42%}
.ch-rule{background:linear-gradient(90deg,transparent,rgba(198,161,91,.85),transparent)}
@media (min-width:1081px){
 :root{--wrap:min(1400px,100% - 96px)}
 body{font-size:17px}.nav-in{min-height:76px}
 .hero-in{grid-template-columns:minmax(0,1.05fr) minmax(460px,.95fr)}
 .hero-visual{padding-top:216px}
 .logo-object{width:min(300px,62%);top:-40px}
 .ops-panel{padding:34px 36px 28px;border-radius:6px}
 .chapter{padding:112px 0}.doors{padding:88px 0 104px}
 .doors-grid{grid-template-columns:repeat(4,1fr);gap:20px;margin-top:44px}
 .door{min-height:196px;padding:28px 26px 22px;border-radius:3px}
 .door-title{font-size:23px}.door-desc{font-size:15.5px;line-height:1.75}
 .film-player{max-width:1120px;margin-top:56px}
 section h2{font-size:clamp(40px,3.6vw,56px)}.ch-lead{font-size:18px}
}
@media (max-width:1080px){
 .hero{min-height:0}
 .hero-in{grid-template-columns:1fr;width:min(760px,100% - 40px);padding:52px 0 64px;gap:34px}
 .hero-copy{max-width:700px}
 .hero-copy h1{font-size:clamp(48px,8.6vw,72px)}
 .hero-visual{width:min(660px,100%);margin-inline:auto;padding-top:190px}
}
/* 2026-12-24 owner round 2: fill hero sides professionally at every width */
.hero{background:linear-gradient(100deg,rgba(2,12,36,.96) 0%,rgba(4,22,56,.9) 44%,rgba(4,22,56,.68) 78%,rgba(2,10,30,.82) 100%),url("https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=2000&q=80") center/cover no-repeat}
.hero:after{content:"";position:absolute;inset:0;pointer-events:none;z-index:1;background:radial-gradient(820px 520px at 86% 4%,rgba(220,185,111,.26),transparent 62%),radial-gradient(680px 480px at 2% 100%,rgba(38,92,190,.3),transparent 66%),linear-gradient(180deg,transparent 72%,rgba(0,6,26,.55))}
.hero-in{position:relative;z-index:2}
@media (min-width:861px) and (max-width:1240px){
 .hero-in{grid-template-columns:minmax(0,1.02fr) minmax(0,.98fr);width:calc(100% - 56px);max-width:1240px;padding:56px 0 66px;gap:clamp(30px,4vw,54px);align-items:center}
 .hero-copy{max-width:none}
 .hero-copy h1{font-size:clamp(46px,5.6vw,68px)}
 .hero .lead{font-size:17px}
 .hero-visual{width:100%;margin:0;padding-top:196px}
 .logo-object{width:min(250px,60%)}
 .ops-panel{width:100%}
}
@media (min-width:1241px){
 .hero-in{width:min(1620px,100% - 96px);gap:clamp(56px,5vw,96px)}
 .hero-copy h1{font-size:clamp(72px,5.6vw,104px)}
 .hero-visual{padding-top:236px}
 .logo-object{width:min(330px,64%)}
 .ops-panel{padding:38px 40px 30px}
}
@media (min-width:861px){.nav-in{width:min(1620px,100% - 56px)}}
.pf-card.flagship.live2 .pf-photo img{filter:saturate(1.08) contrast(1.05);object-position:center 38%}
@media (max-width:680px){
 .hero-in{width:calc(100% - 36px);padding:40px 0 52px;gap:26px}
 .hero-copy h1{font-size:clamp(42px,11.5vw,54px);margin:16px 0 14px}
 .hero .lead{font-size:16px;line-height:1.75}
 .hero-visual{padding-top:150px}
 .logo-object{width:min(220px,58%)}
}
@media (min-width:1600px){.hero-in{width:min(1560px,100% - 120px)}.hero-copy h1{font-size:104px}}
/* 2026-12-24 owner round 3: smaller luxurious floating logo */
.hero-visual{padding-top:150px}
.logo-object{width:min(168px,46%);top:-18px}
@media (max-width:680px){.hero-visual{padding-top:118px}.logo-object{width:min(148px,44%)}}
@media (min-width:861px) and (max-width:1240px){.hero-visual{padding-top:152px}.logo-object{width:min(182px,44%)}}
@media (min-width:1081px){.hero-visual{padding-top:168px}.logo-object{width:min(205px,46%);top:-24px}}
@media (min-width:1241px){.hero-visual{padding-top:182px}.logo-object{width:min(222px,48%)}}
.pf-card.flagship.live2 .pf-photo img{object-position:center 46%}
.pf-card.flagship.live3 .open{color:#eecfe9;border-color:rgba(238,207,233,.55)}
.pf-card.flagship.live3 .open:hover{background:#3b1d3a;border-color:#eecfe9;color:#f7eeda}
.pf-card.flagship.live4 .open{color:#0a2148;border-color:rgba(198,161,91,.65)}
.pf-card.flagship.live4 .open:hover{background:#0a2148;border-color:#0a2148;color:#f7eeda}
.pf-card.flagship.live6 .open{color:#0a2148;border-color:rgba(198,161,91,.65)}
.pf-card.flagship.live6 .open:hover{background:#0a2148;border-color:#0a2148;color:#f7eeda}
.pf-card.flagship.live5 .open{color:#0a2148;border-color:rgba(198,161,91,.65)}
.pf-card.flagship.live5 .open:hover{background:#0a2148;border-color:#0a2148;color:#f7eeda}
</style>`;
  html = html.replace('</head>', desktopCss + '</head>');

  // 6) Belt and braces: keep nudging the muted film to play until it is
  //    actually running (covers slow decode / visibility timing).
  const nudge = `<script>(function(){var v=document.getElementById('filmVideo');if(!v)return;v.loop=true;
  function mutedPlay(){v.muted=true;v.defaultMuted=true;var p=v.play();if(p&&p.catch)p.catch(function(){});}
  function trySound(){v.muted=false;v.defaultMuted=false;var p=v.play();if(p&&p.catch)p.catch(function(){mutedPlay();});}
  trySound();
  function unlock(e){if(e.target&&e.target.closest&&e.target.closest('.film-player'))return;
    document.removeEventListener('pointerdown',unlock,true);document.removeEventListener('keydown',unlock,true);
    if(v.muted){v.muted=false;var p=v.play();if(p&&p.catch)p.catch(function(){});}}
  document.addEventListener('pointerdown',unlock,true);document.addEventListener('keydown',unlock,true);
  document.addEventListener('visibilitychange',function(){if(!document.hidden&&v.paused&&!v.ended)mutedPlay();});
  var n=0;var t=setInterval(function(){n++;if(!v.paused||n>15){clearInterval(t);return;}mutedPlay();},1000);})();</script>`;
  html = html.replace('</body>', nudge + '</body>');

  return html;
}

// Demos also open in English for external visitors; Arabic toggle intact.
// Idempotent: source files already carry the same defaults.
function englishDemo(html) {
  html = html.replace('<html lang="ar" dir="rtl">', '<html lang="en" dir="ltr">');
  html = html.replace(/((?:let|var) lang ? = ?)"ar"/, '$1"en"');
  html = html.replace('var lang="ar",', 'var lang="en",');
  html = html.replace('<title>ليالي — قائمة QR تجريبية | Layali QR Menu Demo</title>',
    '<title>Layali — QR Menu Demo | DREXONYX</title>');
  html = html.replace('<title>DREXONYX — نظام طلبات واتساب | Demo تجريبي</title>',
    '<title>DREXONYX — WhatsApp Ordering System | Demo</title>');
  return html;
}

async function filmResponse(req) {
  const cache = caches.default;
  const cacheKey = new Request('https://drexonyx.com/intro-film.mp4');
  let full = await cache.match(cacheKey);
  if (!full) {
    const parts = await Promise.all(
      Array.from({ length: 10 }, (_, i) => fetchText('video-parts/' + String(i).padStart(2, '0') + '.b64'))
    );
    const bin = atob(parts.join('').replace(/\s/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    full = new Response(bytes, {
      headers: {
        'content-type': 'video/mp4',
        'accept-ranges': 'bytes',
        'cache-control': 'public, max-age=31536000, immutable'
      }
    });
    await cache.put(cacheKey, full.clone());
  }
  const range = req.headers.get('range');
  if (!range) return full;
  const buf = new Uint8Array(await full.clone().arrayBuffer());
  const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!m) return full;
  let start = m[1] === '' ? Math.max(0, buf.length - Number(m[2] || 0)) : Number(m[1]);
  let end = m[1] === '' || m[2] === '' ? buf.length - 1 : Math.min(Number(m[2]), buf.length - 1);
  if (start > end || start >= buf.length) {
    return new Response(null, { status: 416, headers: { 'content-range': 'bytes */' + buf.length } });
  }
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      'content-type': 'video/mp4',
      'accept-ranges': 'bytes',
      'content-range': 'bytes ' + start + '-' + end + '/' + buf.length,
      'content-length': String(end - start + 1),
      'cache-control': 'public, max-age=31536000, immutable'
    }
  });
}

async function deliveryImageResponse() {
  const cache = caches.default;
  const cacheKey = new Request('https://drexonyx.com/assets/drexonyx-delivery-dubai.jpg');
  let res = await cache.match(cacheKey);
  if (!res) {
    const b64 = await fetchText('assets/drexonyx-delivery-dubai.jpg.b64');
    const bin = atob(b64.replace(/\s/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    res = new Response(bytes, {
      headers: {
        'content-type': 'image/jpeg',
        'cache-control': 'public, max-age=31536000, immutable'
      }
    });
    await cache.put(cacheKey, res.clone());
  }
  return res;
}

export default {
  async fetch(req) {
    const u = new URL(req.url);
    if (u.hostname === 'www.drexonyx.com') {
      u.hostname = 'drexonyx.com';
      return Response.redirect(u.toString(), 301);
    }
    try {
      if (u.pathname === '/' || u.pathname === '/index.html') {
        return new Response(await homeHtml(), {
          headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=60' }
        });
      }
      if (u.pathname === '/intro-film.mp4') return filmResponse(req);
      if (u.pathname === '/assets/drexonyx-delivery-dubai.jpg') return deliveryImageResponse();
      const demoPath = DEMOS[u.pathname] || DEMOS[u.pathname + '/'];
      if (demoPath) {
        if (!u.pathname.endsWith('/')) return Response.redirect(u.origin + u.pathname + '/' + u.search, 301);
        return new Response(englishDemo(await fetchText(demoPath)), {
          headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=60' }
        });
      }
      return new Response('Not found', { status: 404 });
    } catch (e) {
      return new Response('Error: ' + e.message, { status: 502 });
    }
  }
};
