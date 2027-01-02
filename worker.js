const RAW = 'https://raw.githubusercontent.com/Drexonyx/drexonyx-v1/launch-live-2026-12-24/';
const DEMOS = {
  '/demo/whatsapp-ordering/': 'demo/whatsapp-ordering/index.html',
  '/demo/barber-booking/': 'demo/barber-booking/index.html',
  '/demo/business-website/': 'demo/business-website/index.html',
  '/demo/invoice-collection/': 'demo/invoice-collection/index.html',
  '/demo/clinic-appointments/': 'demo/clinic-appointments/index.html',
  '/demo/aggregator-reconciliation/': 'demo/aggregator-reconciliation/index.html',
  '/demo/marketplace-reconciliation/': 'demo/marketplace-reconciliation/index.html'
};

// Client demos. Lymme and Savoury are unlisted — never linked from
// the homepage or portfolio. Bedspace joined the public portfolio on
// 2026-12-27 (card 6, housing & staff accommodation) and its demo is
// linked from the homepage; the route itself is unchanged.
// Served exactly as built: no englishDemo rewriting.
const CLIENT_DEMOS = {
  '/demo/lymme/': 'demo/lymme/index.html',
  '/demo/savoury/': 'demo/savoury/index.html',
  '/demo/bedspace/': 'demo/bedspace/index.html',
  '/demo/bedspace-native/': 'demo/bedspace-native/index.html'
};
const CLIENT_ASSET_RE = /^\/demo\/(lymme|savoury|bedspace-native|bedspace)\/assets\/([A-Za-z0-9._-]+)$/;
const ASSET_MIME = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
  gif: 'image/gif', svg: 'image/svg+xml', woff2: 'font/woff2', woff: 'font/woff',
  ttf: 'font/ttf', ico: 'image/x-icon',
  webmanifest: 'application/manifest+json', json: 'application/json'
};

async function clientAssetResponse(req, slug, file) {
  const cache = caches.default;
  // v4 key: v3 entries hold the pre-swap bedspace page assets and the
  // 62%-emblem icons under an immutable year-long TTL. (v3 existed because
  // v2 pinned the pre-refinement icons; v2 because v1 pinned the pre-fix
  // bedspace manifest the same way.)
  const cacheKey = new Request('https://drexonyx.com/demo/' + slug + '/assets/' + file + '?v=4');
  const ext = file.split('.').pop().toLowerCase();
  // Manifests are small and DO change: never pin them in the edge cache.
  const cacheable = ext !== 'webmanifest';
  let res = cacheable ? await cache.match(cacheKey) : null;
  if (!res) {
    const b64 = await fetchText('demo/' + slug + '/assets/' + file + '.b64');
    const bin = atob(b64.replace(/\s/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    res = new Response(bytes, {
      headers: {
        'content-type': ASSET_MIME[ext] || 'application/octet-stream',
        'cache-control': cacheable ? 'public, max-age=31536000, immutable' : 'public, max-age=300'
      }
    });
    if (cacheable) await cache.put(cacheKey, res.clone());
  }
  return res;
}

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
    'href="/demo/whatsapp-ordering/"'
  );
  html = html.replace(
    /function demoUrl\(slug\)\{[\s\S]*?return "\/space\/" \+ slug \+ "\/";\s*\}/,
    'function demoUrl(slug){ var m = {"nzm-tlbt-mt-m-wtsb":"/demo/whatsapp-ordering/","drexonyx-barbers-demo":"/demo/barber-booking/","drexonyx-simple-business-website-demo":"/demo/business-website/","drexonyx-invoice-collection-e-invoicing-readiness-demo":"/demo/invoice-collection/","drexonyx-clinic-appointments-no-show-reminders-demo":"/demo/clinic-appointments/","drexonyx-shared-housing-staff-accommodation-demo":"/demo/bedspace/"}; return m[slug] || "/demo/whatsapp-ordering/"; }'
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

  // 4c) FINAL LINEUP (2026-12-25, owner decision): five core systems.
  //     - Card 1 (standalone QR menu) is removed from the portfolio:
  //       the QR table menu now lives INSIDE the WhatsApp ordering
  //       system, so card 2 copy presents it as included.
  //     - The old injected cards 4 (landing/bio-link), 5 (logo &
  //       identity), 6 (campaign) and 7 (agents) are no longer
  //       injected: 4 returns as the stated bonus of the business
  //       website package, 5 stays an add-on mentioned in Supporting
  //       Services, 6 was briefly a monthly social-management
  //       retainer in Supporting Services and is now closed entirely
  //       (owner 2026-12-25 — its row is removed below), and 7 leaves
  //       the public site entirely
  //       (owner's personal channel only — card and its dedicated
  //       WhatsApp CTA are gone).
  //     - New live cards after card 3: business website (10), invoice
  //       follow-up & collection (12), clinic appointments
  //       & no-show reminders (13). Display numbers run 1-5.
  //     - Removed products' demo routes are DELETED from DEMOS and
  //       demoUrl (owner 2026-12-25: he never sent the links to
  //       anyone; delete them outright). Prices stayed unpublished until the owner's 2027-01-01 decision (see the prices block at the end of homeHtml).
  html = html.replace('pfLead:"ثلاثة أنظمة حيّة بديمو كامل: منيو QR للطاولات، والطلب عبر واتساب، وحجوزات الصالون والحلاقة — افتح أي نظام وجرّبه بنفسك كما سيراه عميلك."',
    'pfLead:"خمسة أنظمة حيّة بديمو كامل: الطلب عبر واتساب — ومنيو QR للطاولات مدمج فيه — وحجوزات الصالون والحلاقة، وموقع أعمال بسيط، ومتابعة الفواتير وتحصيلها، ومواعيد العيادات وتذكير عدم الحضور — افتح أي نظام وجرّبه بنفسك كما سيراه عميلك."');
  html = html.replace('pfLead:"Three live systems with full demos: the QR table menu, WhatsApp ordering, and salon & barber booking — open any system and try it yourself, exactly as your customer will see it."',
    'pfLead:"Five live systems with full demos: WhatsApp ordering — with the QR table menu built in — salon and barber booking, a simple business website, invoice follow-up and collection, and clinic appointments with no-show reminders — open any system and try it yourself, exactly as your customer will see it."');

  // Same five-system count in the static lead text, the Our Work door
  // description and the FAQ answer (all rendered copy).
  html = html.replace('<p class="ch-lead reveal" data-i18n="pfLead">ثلاثة أنظمة حيّة بديمو كامل: منيو QR للطاولات، والطلب عبر واتساب، وحجوزات الصالون والحلاقة — افتح أي نظام وجرّبه بنفسك كما سيراه عميلك.</p>',
    '<p class="ch-lead reveal" data-i18n="pfLead">خمسة أنظمة حيّة بديمو كامل: الطلب عبر واتساب — ومنيو QR للطاولات مدمج فيه — وحجوزات الصالون والحلاقة، وموقع أعمال بسيط، ومتابعة الفواتير وتحصيلها، ومواعيد العيادات وتذكير عدم الحضور — افتح أي نظام وجرّبه بنفسك كما سيراه عميلك.</p>');
  html = html.replace('doorWorkD:"ثلاثة أنظمة حيّة تفتحها وتجرّبها بنفسك الآن."', 'doorWorkD:"خمسة أنظمة حيّة تفتحها وتجرّبها بنفسك الآن."');
  html = html.replace('doorWorkD:"Three live systems to open and try yourself."', 'doorWorkD:"Five live systems to open and try yourself."');
  html = html.replace('data-i18n="doorWorkD">ثلاثة أنظمة حيّة تفتحها وتجرّبها بنفسك الآن.', 'data-i18n="doorWorkD">خمسة أنظمة حيّة تفتحها وتجرّبها بنفسك الآن.');
  html = html.replace('["ما المعروض في أعمالكم؟","ثلاثة أنظمة حيّة: منيو QR للمطاعم، ونظام الطلب عبر واتساب، وحجوزات صالون وحلاقة — كل نظام بديمو كامل تفتحه وتجرّبه بنفسك كما سيراه عميلك."]',
    '["ما المعروض في أعمالكم؟","خمسة أنظمة حيّة: نظام الطلب عبر واتساب — ومنيو QR للطاولات مدمج فيه — وحجوزات صالون وحلاقة، وموقع أعمال بسيط، ومتابعة الفواتير وتحصيلها، ومواعيد العيادات وتذكير عدم الحضور — كل نظام بديمو كامل تفتحه وتجرّبه بنفسك كما سيراه عميلك."]');
  html = html.replace('["What is shown in your work?","Three live systems: the QR menu for restaurants, the WhatsApp Ordering System, and Salon & Barber Booking — each with a full demo you open and try yourself, exactly as your customer will see it."]',
    '["What is shown in your work?","Five live systems: WhatsApp Ordering — with the QR table menu built in — Salon and Barber Booking, a Simple Business Website, Invoice Follow-Up & Collection, and Clinic Appointments with No-Show Reminders — each with a full demo you open and try yourself, exactly as your customer will see it."]');

  // Card 1 out of the portfolio (its demo URL stays live, unlisted).
  html = html.replace(/<article class="pf-card flagship reveal">[\s\S]*?<\/article>/, '');

  // Display numbers follow the new order: ordering 1, salon 2.
  html = html.replace(/(<article class="pf-card flagship live2[\s\S]*?<span class="d-no">)2(<\/span>)/, '$11$2');
  const cardHs = `<article class="pf-card flagship liveHousing reveal">
          <div class="pf-media-link">
            <span class="pf-media pf-photo img-shell" data-img-shell><img src="https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1000&q=80" data-i18n-alt="pfHsAlt" loading="lazy" alt="مبنى سكني حديث بشرفات زجاجية" width="500" height="750" /><span class="img-fallback" data-i18n="imgFallback">تعذّر تحميل الصورة — لكن الشعار والعنوان أعلاه يقولان كل شيء.</span></span>
          </div>
          <div class="pf-body">
            <span class="c-meta"><span class="d-no">6</span><span class="tag flagship-tag" data-i18n="prHsTag">إدارة السكن</span></span>
            <h3 data-i18n="prHsT">نظام إدارة السكن المشترك وسكن الموظفين</h3>
            <p data-i18n="prHsD">نظام إدارة سكن متكامل لمشغّلي السكن المرخّص والشركات التي تسكّن موظفيها: سجلّ سكان وغرف وأسرّة، ومتابعة إيجارات، وفواتير دفع مرقّمة، وتذكيرات استحقاق على واتساب، ولوحة مصروفات وصافي دخل — كل سكنك في نظام واحد يعمل على الجوال.</p>
            <ul><li data-i18n="prHsF1">سجلّ سكان وغرف وأسرّة مع حالة كل سرير</li><li data-i18n="prHsF2">فواتير دفع مرقّمة وتذكيرات واتساب عند الاستحقاق</li><li data-i18n="prHsF3">لوحة مصروفات وصافي دخل لكل غرفة وسكن</li></ul>
            <p class="pf-price" data-i18n="prHsPrice">120 درهم إعداد + 50 درهم شهريًا</p>
            <span class="pf-actions">
              <button type="button" class="open" data-demo-open="drexonyx-shared-housing-staff-accommodation-demo" data-demo-title="Shared Housing &amp; Staff Accommodation Management" data-demo-title-ar="نظام إدارة السكن المشترك وسكن الموظفين" data-demo-title-en="Shared Housing &amp; Staff Accommodation Management"><span data-i18n="demoTry">افتح الديمو الحي</span><svg class="arr" width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15m0 0-6-6m6 6-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
              <a class="open open-alt" href="https://wa.me/971521770988?text=%D9%85%D8%B1%D8%AD%D8%A8%D9%8B%D8%A7%20DREXONYX%D8%8C%20%D8%A3%D8%B1%D9%8A%D8%AF%20%D9%86%D8%B8%D8%A7%D9%85%20%D8%A5%D8%AF%D8%A7%D8%B1%D8%A9%20%D8%A7%D9%84%D8%B3%D9%83%D9%86%20%D8%A7%D9%84%D9%85%D8%B4%D8%AA%D8%B1%D9%83%20%D9%88%D8%B3%D9%83%D9%86%20%D8%A7%D9%84%D9%85%D9%88%D8%B8%D9%81%D9%8A%D9%86%20%D9%84%D8%B4%D8%B1%D9%83%D8%AA%D9%8A."><span data-i18n="pfAskCtaH">اطلب نظام إدارة السكن على واتساب</span><svg class="arr" width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15m0 0-6-6m6 6-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
            </span>
            <span class="pf-credit pf-credit-solo"><span data-i18n="pfCreditPre">الصورة مرخّصة من</span> <a href="https://unsplash.com">Unsplash</a></span>
          </div>
        </article>`;
  html = html.replace(/(<article class="pf-card flagship live3[\s\S]*?<span class="d-no">)3(<\/span>)/, '$12$2');

  // Card 2 copy: the QR table menu is included inside the ordering system.
  html = html.replace('pr2Tag:"نظام طلبات"', 'pr2Tag:"طلبات ومنيو QR"');
  html = html.replace('pr2Tag:"Ordering system"', 'pr2Tag:"Ordering and QR Menu"');
  html = html.replace('data-i18n="pr2Tag">نظام طلبات<', 'data-i18n="pr2Tag">طلبات ومنيو QR<');
  html = html.replace('pr2D:"قائمة محلك وسلة الطلب وإتمام الشراء في رابط واحد ثنائي اللغة — كل طلب يصلك كاملاً على واتساب. دون تطبيق ودون عمولة."',
    'pr2D:"نظام طلبات متكامل لمطعمك أو محلك — ومنيو QR للطاولات مدمج فيه: الضيف يمسح رمز الطاولة، يتصفّح المنيو بالصور، يبني طلبه ويرسله كاملًا إلى واتسابك. دون تطبيق ودون عمولة."');
  html = html.replace('pr2D:"Your shop\'s menu, cart and checkout in one bilingual link — every order arrives complete on your WhatsApp. No app, no commission."',
    'pr2D:"A complete ordering system for your restaurant or shop — with the QR table menu built in: the guest scans the table code, browses the menu with photos, builds the order and sends it complete to your WhatsApp. No app, no commission."');
  html = html.replace('<p data-i18n="pr2D">قائمة محلك وسلة الطلب وإتمام الشراء في رابط واحد ثنائي اللغة — كل طلب يصلك كاملاً على واتساب. دون تطبيق ودون عمولة.',
    '<p data-i18n="pr2D">نظام طلبات متكامل لمطعمك أو محلك — ومنيو QR للطاولات مدمج فيه: الضيف يمسح رمز الطاولة، يتصفّح المنيو بالصور، يبني طلبه ويرسله كاملًا إلى واتسابك. دون تطبيق ودون عمولة.');
  html = html.replace('pr2F1:"قائمة ثنائية اللغة في رابط واحد"', 'pr2F1:"منيو QR للطاولات بصور الأطباق مدمج في النظام"');
  html = html.replace('pr2F1:"A bilingual menu in one link"', 'pr2F1:"QR table menu with dish photos, built into the system"');
  html = html.replace('<li data-i18n="pr2F1">قائمة ثنائية اللغة في رابط واحد', '<li data-i18n="pr2F1">منيو QR للطاولات بصور الأطباق مدمج في النظام');
  html = html.replace('pr2F3:"الطلب كامل يصلك على واتساب"', 'pr2F3:"الطلب يصلك كاملًا على واتساب برقم الطاولة"');
  html = html.replace('pr2F3:"Every order arrives complete on WhatsApp"', 'pr2F3:"Every order arrives complete on your WhatsApp, with its table number"');
  html = html.replace('<li data-i18n="pr2F3">الطلب كامل يصلك على واتساب', '<li data-i18n="pr2F3">الطلب يصلك كاملًا على واتساب برقم الطاولة');

  // Supporting Services: the social-management service is CLOSED
  // entirely (owner 2026-12-25) — its row (campaigns & content,
  // briefly retitled "Monthly social management") is removed from
  // the section outright, in both languages. Logo & identity stays,
  // framed as an add-on. Text only, no cards and no demo buttons.
  html = html.replace(/<div class="row reveal"[^>]*>\s*<h3 data-i18n="ch3r2t">[\s\S]*?<\/div>/, '');
  html = html.replace('ch3r3d:"علامة قوية ونظام هوية كامل — شعارنا الغني نفسه هو المعيار الذي نصمّم به."',
    'ch3r3d:"علامة قوية ونظام هوية كامل يُضاف إلى نظامك وواجهتك — شعارنا الغني نفسه هو المعيار الذي نصمّم به."');
  html = html.replace('ch3r3d:"A strong mark and a complete identity system — our own rich logo is the standard we design to."',
    'ch3r3d:"A strong mark and a complete identity system, added to your system and your front — our own rich logo is the standard we design to."');
  html = html.replace('<p data-i18n="ch3r3d">علامة قوية ونظام هوية كامل — شعارنا الغني نفسه هو المعيار الذي نصمّم به.',
    '<p data-i18n="ch3r3d">علامة قوية ونظام هوية كامل يُضاف إلى نظامك وواجهتك — شعارنا الغني نفسه هو المعيار الذي نصمّم به.');

  // New i18n keys for the three new cards, appended to both dicts.
  html = html.replace('pr3T:"حجوزات صالون وحلاقة"',
    'pr3T:"حجوزات صالون وحلاقة",prWebTag:"مواقع أعمال",prWebT:"موقع أعمال بسيط ومتكامل",prWebD:"موقع شركتك كاملًا كما سيراه عميلك: أقسام وخدمات وحجز استشارة يعمل فعليًا داخل الموقع — وتأتي معه صفحة هبوط ورابط بايو ضمن الباقة دون تكلفة إضافية.",prWebF1:"حجز استشارة يعمل داخل الموقع نفسه",prWebF2:"صفحة هبوط ورابط بايو مدمجة في الباقة",prWebF3:"عربي / إنجليزي كاملان بخط عربي فاخر",pfAskCtaW:"اطلب موقع عملك على واتساب",pfWebAlt:"مكتب حديث مضيء بأثاث أنيق وإطلالة مدينة",prInvTag:"متابعة وتحصيل",prInvT:"نظام متابعة وتحصيل الفواتير",prInvD:"نظام يتابع فواتيرك التي أصدرتها بنفسك ويرتّب تحصيلها: يسجّل كل فاتورة قائمة، ويوضح مين دفع ومين تأخّر، ويرسل تذكيرات واتساب متدرّجة مع روابط دفع حتى تُحصَّل — يسجّل الفواتير ويتابعها، ولا يصدرها.",prInvF1:"تذكيرات واتساب متدرجة: لطيفة ثم حازمة ثم أخيرة",prInvF2:"لوحة أعمار ديون ومتابعة لكل فاتورة",prInvF3:"تسجيل فواتيرك القائمة ومتابعتها حتى التحصيل الكامل",pfAskCtaI:"اطلب نظام الفواتير على واتساب",pfInvAlt:"آلة حاسبة ومستندات مالية على مكتب",prCliTag:"أنظمة عيادات",prCliT:"مواعيد العيادات وتذكير عدم الحضور",prCliD:"حجز مواعيد عيادتك في رابط واحد، مع تذكيرات واتساب قبل الموعد بأربع وعشرين ساعة وساعتين، وتأكيد أو إعادة جدولة بضغطة واحدة — مواعيد وتذكيرات فقط، وليس نظام ملفات طبية.",prCliF1:"تذكير واتساب قبل الموعد بـ ٢٤ ساعة وساعتين",prCliF2:"تأكيد أو إعادة جدولة من داخل الرسالة",prCliF3:"سجل مواعيد يومي لكل طبيب في العيادة",pfAskCtaC:"اطلب نظام مواعيد عيادتك على واتساب",pfCliAlt:"موظفة استقبال بسماعة تبتسم عند مكتب استقبال العيادة",pfCliCreditPre:"عمل بصري أصلي من",prHsTag:"إدارة السكن",prHsT:"نظام إدارة السكن المشترك وسكن الموظفين",prHsD:"نظام إدارة سكن متكامل لمشغّلي السكن المرخّص والشركات التي تسكّن موظفيها: سجلّ سكان وغرف وأسرّة، ومتابعة إيجارات، وفواتير دفع مرقّمة، وتذكيرات استحقاق على واتساب، ولوحة مصروفات وصافي دخل — كل سكنك في نظام واحد يعمل على الجوال.",prHsF1:"سجلّ سكان وغرف وأسرّة مع حالة كل سرير",prHsF2:"فواتير دفع مرقّمة وتذكيرات واتساب عند الاستحقاق",prHsF3:"لوحة مصروفات وصافي دخل لكل غرفة وسكن",pfAskCtaH:"اطلب نظام إدارة السكن على واتساب",pfHsAlt:"مبنى سكني حديث بشرفات زجاجية"');
  html = html.replace('pr3T:"Salon & Barber Booking"',
    'pr3T:"Salon & Barber Booking",prWebTag:"Business Websites",prWebT:"Simple Business Website",prWebD:"The complete company website, exactly as your customer will see it: sections, services and a consultation booking that actually works inside the site — with a landing page and bio link included in the package at no extra cost.",prWebF1:"Consultation booking that works inside the site",prWebF2:"Landing page and bio link included in the package",prWebF3:"Fully Arabic / English with premium Arabic typography",pfAskCtaW:"Order your business website on WhatsApp",pfWebAlt:"A bright modern office with elegant furniture and a city view",prInvTag:"Invoice Collection",prInvT:"Invoice Follow-Up & Collection System",prInvD:"A system that follows up the invoices you already issued and organises their collection: it records every outstanding invoice, shows who paid and who is late, and sends stepped WhatsApp reminders with payment links until each one is collected. It records and chases invoices — it does not issue them.",prInvF1:"Stepped WhatsApp reminders: polite, firm, then final",prInvF2:"An ageing dashboard with tracking for every invoice",prInvF3:"Records your existing invoices and tracks them to full collection",pfAskCtaI:"Order the invoice system on WhatsApp",pfInvAlt:"Calculator and financial documents on a desk",prCliTag:"Clinic Systems",prCliT:"Clinic Appointments and No-Show Reminders",prCliD:"Your clinic appointment booking in one link, with WhatsApp reminders 24 hours and 2 hours before each visit and one-tap confirm or reschedule — appointments and reminders only, not a medical-records system.",prCliF1:"WhatsApp reminders 24 hours and 2 hours ahead",prCliF2:"Confirm or reschedule from inside the message",prCliF3:"A daily appointment book for every doctor",pfAskCtaC:"Order your clinic appointment system on WhatsApp",pfCliAlt:"A clinic receptionist with a headset smiling at the front desk",pfCliCreditPre:"Original artwork by",prHsTag:"Accommodation Systems",prHsT:"Shared Housing & Staff Accommodation Management",prHsD:"A complete accommodation management system for licensed housing operators and companies that house their staff: a resident, room and bed register, rent tracking, serial-numbered payment invoices, WhatsApp due-date reminders, and an expenses and net-income dashboard — your whole accommodation in one system that runs on the phone.",prHsF1:"Resident, room and bed register with the status of every bed",prHsF2:"Serial-numbered payment invoices and WhatsApp due reminders",prHsF3:"Expenses and net-income dashboard per room and property",pfAskCtaH:"Order the accommodation system on WhatsApp",pfHsAlt:"A modern residential building with glass balconies"');

  const cardWeb = `<article class="pf-card flagship live10 reveal">
          <div class="pf-media-link">
            <span class="pf-media pf-photo img-shell" data-img-shell><img src="https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1000&q=80" data-i18n-alt="pfWebAlt" loading="lazy" alt="مكتب حديث مضيء بأثاث أنيق وإطلالة مدينة" width="500" height="750" /><span class="img-fallback" data-i18n="imgFallback">تعذّر تحميل الصورة — لكن الشعار والعنوان أعلاه يقولان كل شيء.</span></span>
          </div>
          <div class="pf-body">
            <span class="c-meta"><span class="d-no">3</span><span class="tag flagship-tag" data-i18n="prWebTag">مواقع أعمال</span></span>
            <h3 data-i18n="prWebT">موقع أعمال بسيط ومتكامل</h3>
            <p data-i18n="prWebD">موقع شركتك كاملًا كما سيراه عميلك: أقسام وخدمات وحجز استشارة يعمل فعليًا داخل الموقع — وتأتي معه صفحة هبوط ورابط بايو ضمن الباقة دون تكلفة إضافية.</p>
            <ul><li data-i18n="prWebF1">حجز استشارة يعمل داخل الموقع نفسه</li><li data-i18n="prWebF2">صفحة هبوط ورابط بايو مدمجة في الباقة</li><li data-i18n="prWebF3">عربي / إنجليزي كاملان بخط عربي فاخر</li></ul>
            <p class="pf-price" data-i18n="prWebPrice">299 درهم إعداد + 99 درهم شهريًا</p>
            <span class="pf-actions">
              <button type="button" class="open" data-demo-open="drexonyx-simple-business-website-demo" data-demo-title="Simple Business Website" data-demo-title-ar="موقع أعمال بسيط ومتكامل" data-demo-title-en="Simple Business Website"><span data-i18n="demoTry">افتح الديمو الحي</span><svg class="arr" width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15m0 0-6-6m6 6-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
              <a class="open open-alt" href="https://wa.me/971521770988?text=%D9%85%D8%B1%D8%AD%D8%A8%D9%8B%D8%A7%20DREXONYX%D8%8C%20%D8%A3%D8%B1%D9%8A%D8%AF%20%D9%85%D9%88%D9%82%D8%B9%20%D8%A3%D8%B9%D9%85%D8%A7%D9%84%20%D8%A8%D8%B3%D9%8A%D8%B7%D9%8B%D8%A7%20%D9%84%D8%B4%D8%B1%D9%83%D8%AA%D9%8A."><span data-i18n="pfAskCtaW">اطلب موقع عملك على واتساب</span><svg class="arr" width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15m0 0-6-6m6 6-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
            </span>
            <span class="pf-credit pf-credit-solo"><span data-i18n="pfCreditPre">الصورة مرخّصة من</span> <a href="https://unsplash.com">Unsplash</a></span>
          </div>
        </article>`;
  const cardInv = `<article class="pf-card flagship live12 reveal">
          <div class="pf-media-link">
            <span class="pf-media pf-photo img-shell" data-img-shell><img src="https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=1000&q=80" data-i18n-alt="pfInvAlt" loading="lazy" alt="آلة حاسبة ومستندات مالية على مكتب" width="500" height="750" /><span class="img-fallback" data-i18n="imgFallback">تعذّر تحميل الصورة — لكن الشعار والعنوان أعلاه يقولان كل شيء.</span></span>
          </div>
          <div class="pf-body">
            <span class="c-meta"><span class="d-no">4</span><span class="tag flagship-tag" data-i18n="prInvTag">متابعة وتحصيل</span></span>
            <h3 data-i18n="prInvT">نظام متابعة وتحصيل الفواتير</h3>
            <p data-i18n="prInvD">نظام يتابع فواتيرك التي أصدرتها بنفسك ويرتّب تحصيلها: يسجّل كل فاتورة قائمة، ويوضح مين دفع ومين تأخّر، ويرسل تذكيرات واتساب متدرّجة مع روابط دفع حتى تُحصَّل — يسجّل الفواتير ويتابعها، ولا يصدرها.</p>
            <ul><li data-i18n="prInvF1">تذكيرات واتساب متدرجة: لطيفة ثم حازمة ثم أخيرة</li><li data-i18n="prInvF2">لوحة أعمار ديون ومتابعة لكل فاتورة</li><li data-i18n="prInvF3">تسجيل فواتيرك القائمة ومتابعتها حتى التحصيل الكامل</li></ul>
            <p class="pf-price" data-i18n="prInvPrice">بدون رسوم إعداد + 149 درهم شهريًا</p>
            <span class="pf-actions">
              <button type="button" class="open" data-demo-open="drexonyx-invoice-collection-e-invoicing-readiness-demo" data-demo-title="Invoice Follow-Up &amp; Collection System" data-demo-title-ar="نظام متابعة وتحصيل الفواتير" data-demo-title-en="Invoice Follow-Up &amp; Collection System"><span data-i18n="demoTry">افتح الديمو الحي</span><svg class="arr" width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15m0 0-6-6m6 6-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
              <a class="open open-alt" href="https://wa.me/971521770988?text=%D9%85%D8%B1%D8%AD%D8%A8%D9%8B%D8%A7%20DREXONYX%D8%8C%20%D8%A3%D8%B1%D9%8A%D8%AF%20%D9%86%D8%B8%D8%A7%D9%85%20%D9%85%D8%AA%D8%A7%D8%A8%D8%B9%D8%A9%20%D9%88%D8%AA%D8%AD%D8%B5%D9%8A%D9%84%20%D8%A7%D9%84%D9%81%D9%88%D8%A7%D8%AA%D9%8A%D8%B1%20%D9%84%D8%B4%D8%B1%D9%83%D8%AA%D9%8A."><span data-i18n="pfAskCtaI">اطلب نظام الفواتير على واتساب</span><svg class="arr" width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15m0 0-6-6m6 6-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
            </span>
            <span class="pf-credit pf-credit-solo"><span data-i18n="pfCreditPre">الصورة مرخّصة من</span> <a href="https://unsplash.com">Unsplash</a></span>
          </div>
        </article>`;
  const cardCli = `<article class="pf-card flagship live13 reveal">
          <div class="pf-media-link">
            <span class="pf-media pf-photo img-shell" data-img-shell><img src="/assets/drexonyx-clinic-receptionist.jpg" data-i18n-alt="pfCliAlt" loading="lazy" alt="موظفة استقبال بسماعة تبتسم عند مكتب استقبال العيادة" width="1280" height="960" /><span class="img-fallback" data-i18n="imgFallback">تعذّر تحميل الصورة — لكن الشعار والعنوان أعلاه يقولان كل شيء.</span></span>
          </div>
          <div class="pf-body">
            <span class="c-meta"><span class="d-no">5</span><span class="tag flagship-tag" data-i18n="prCliTag">أنظمة عيادات</span></span>
            <h3 data-i18n="prCliT">مواعيد العيادات وتذكير عدم الحضور</h3>
            <p data-i18n="prCliD">حجز مواعيد عيادتك في رابط واحد، مع تذكيرات واتساب قبل الموعد بأربع وعشرين ساعة وساعتين، وتأكيد أو إعادة جدولة بضغطة واحدة — مواعيد وتذكيرات فقط، وليس نظام ملفات طبية.</p>
            <ul><li data-i18n="prCliF1">تذكير واتساب قبل الموعد بـ ٢٤ ساعة وساعتين</li><li data-i18n="prCliF2">تأكيد أو إعادة جدولة من داخل الرسالة</li><li data-i18n="prCliF3">سجل مواعيد يومي لكل طبيب في العيادة</li></ul>
            <p class="pf-price" data-i18n="prCliPrice">499 درهم إعداد + 199 درهم شهريًا</p>
            <span class="pf-actions">
              <button type="button" class="open" data-demo-open="drexonyx-clinic-appointments-no-show-reminders-demo" data-demo-title="Clinic Appointments &amp; No-Show Reminders" data-demo-title-ar="مواعيد العيادات وتذكير عدم الحضور" data-demo-title-en="Clinic Appointments &amp; No-Show Reminders"><span data-i18n="demoTry">افتح الديمو الحي</span><svg class="arr" width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15m0 0-6-6m6 6-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
              <a class="open open-alt" href="https://wa.me/971521770988?text=%D9%85%D8%B1%D8%AD%D8%A8%D9%8B%D8%A7%20DREXONYX%D8%8C%20%D8%A3%D8%B1%D9%8A%D8%AF%20%D9%86%D8%B8%D8%A7%D9%85%20%D9%85%D9%88%D8%A7%D8%B9%D9%8A%D8%AF%20%D9%88%D8%AA%D8%B0%D9%83%D9%8A%D8%B1%D8%A7%D8%AA%20%D9%84%D8%B9%D9%8A%D8%A7%D8%AF%D8%AA%D9%8A."><span data-i18n="pfAskCtaC">اطلب نظام مواعيد عيادتك على واتساب</span><svg class="arr" width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15m0 0-6-6m6 6-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
            </span>
            <span class="pf-credit pf-credit-solo"><span data-i18n="pfCliCreditPre">عمل بصري أصلي من</span> <a href="/assets/drexonyx-clinic-receptionist.jpg">DREXONYX</a></span>
          </div>
        </article>`;
  html = html.replace(/(<article class="pf-card flagship live3[\s\S]*?<\/article>)/, '$1\n        ' + cardWeb + '\n        ' + cardInv + '\n        ' + cardCli + '\n        ' + cardHs);
  // 4d) SIXTH SYSTEM (2026-12-27, owner decision): the shared-housing
  //     & staff-accommodation management system joins the public
  //     portfolio as card 6, reframed for licensed accommodation
  //     operators and companies housing staff — never a bed-rental
  //     micro tool. Counts move five -> six.
  html = html.replace('pfLead:"Five live systems with full demos: WhatsApp ordering — with the QR table menu built in — salon and barber booking, a simple business website, invoice follow-up and collection, and clinic appointments with no-show reminders — open any system and try it yourself, exactly as your customer will see it."',
    'pfLead:"Six live systems with full demos: WhatsApp ordering — with the QR table menu built in — salon and barber booking, a simple business website, invoice follow-up and collection, clinic appointments with no-show reminders, and shared housing & staff accommodation management — open any system and try it yourself, exactly as your customer will see it."');
  html = html.replace('pfLead:"خمسة أنظمة حيّة بديمو كامل: الطلب عبر واتساب — ومنيو QR للطاولات مدمج فيه — وحجوزات الصالون والحلاقة، وموقع أعمال بسيط، ومتابعة الفواتير وتحصيلها، ومواعيد العيادات وتذكير عدم الحضور — افتح أي نظام وجرّبه بنفسك كما سيراه عميلك."',
    'pfLead:"ستة أنظمة حيّة بديمو كامل: الطلب عبر واتساب — ومنيو QR للطاولات مدمج فيه — وحجوزات الصالون والحلاقة، وموقع أعمال بسيط، ومتابعة الفواتير وتحصيلها، ومواعيد العيادات وتذكير عدم الحضور، وإدارة السكن المشترك وسكن الموظفين — افتح أي نظام وجرّبه بنفسك كما سيراه عميلك."');
  html = html.replace('<p class="ch-lead reveal" data-i18n="pfLead">خمسة أنظمة حيّة بديمو كامل: الطلب عبر واتساب — ومنيو QR للطاولات مدمج فيه — وحجوزات الصالون والحلاقة، وموقع أعمال بسيط، ومتابعة الفواتير وتحصيلها، ومواعيد العيادات وتذكير عدم الحضور — افتح أي نظام وجرّبه بنفسك كما سيراه عميلك.</p>',
    '<p class="ch-lead reveal" data-i18n="pfLead">ستة أنظمة حيّة بديمو كامل: الطلب عبر واتساب — ومنيو QR للطاولات مدمج فيه — وحجوزات الصالون والحلاقة، وموقع أعمال بسيط، ومتابعة الفواتير وتحصيلها، ومواعيد العيادات وتذكير عدم الحضور، وإدارة السكن المشترك وسكن الموظفين — افتح أي نظام وجرّبه بنفسك كما سيراه عميلك.</p>');
  html = html.replace('doorWorkD:"Five live systems to open and try yourself."', 'doorWorkD:"Six live systems to open and try yourself."');
  html = html.replace('doorWorkD:"خمسة أنظمة حيّة تفتحها وتجرّبها بنفسك الآن."', 'doorWorkD:"ستة أنظمة حيّة تفتحها وتجرّبها بنفسك الآن."');
  html = html.replace('data-i18n="doorWorkD">خمسة أنظمة حيّة تفتحها وتجرّبها بنفسك الآن.', 'data-i18n="doorWorkD">ستة أنظمة حيّة تفتحها وتجرّبها بنفسك الآن.');
  html = html.replace('["What is shown in your work?","Five live systems: WhatsApp Ordering — with the QR table menu built in — Salon and Barber Booking, a Simple Business Website, Invoice Follow-Up & Collection, and Clinic Appointments with No-Show Reminders — each with a full demo you open and try yourself, exactly as your customer will see it."]',
    '["What is shown in your work?","Six live systems: WhatsApp Ordering — with the QR table menu built in — Salon and Barber Booking, a Simple Business Website, Invoice Follow-Up & Collection, Clinic Appointments with No-Show Reminders, and Shared Housing & Staff Accommodation Management — each with a full demo you open and try yourself, exactly as your customer will see it."]');
  html = html.replace('["ما المعروض في أعمالكم؟","خمسة أنظمة حيّة: نظام الطلب عبر واتساب — ومنيو QR للطاولات مدمج فيه — وحجوزات صالون وحلاقة، وموقع أعمال بسيط، ومتابعة الفواتير وتحصيلها، ومواعيد العيادات وتذكير عدم الحضور — كل نظام بديمو كامل تفتحه وتجرّبه بنفسك كما سيراه عميلك."]',
    '["ما المعروض في أعمالكم؟","ستة أنظمة حيّة: نظام الطلب عبر واتساب — ومنيو QR للطاولات مدمج فيه — وحجوزات صالون وحلاقة، وموقع أعمال بسيط، ومتابعة الفواتير وتحصيلها، ومواعيد العيادات وتذكير عدم الحضور، وإدارة السكن المشترك وسكن الموظفين — كل نظام بديمو كامل تفتحه وتجرّبه بنفسك كما سيراه عميلك."]');


  // Card 2 credit: points at the original DREXONYX artwork (kept from
  // the retired 4c block, which sat after this credit fix).
  html = html.replace('<span data-i18n="pfCreditPre">الصورة مرخّصة من</span> <a href="https://images.pexels.com/photos/5504603/pexels-photo-5504603.jpeg?auto=compress&amp;cs=tinysrgb&amp;w=600">Pexels</a>',
    '<span data-i18n="pfWaCreditPre">عمل بصري أصلي من</span> <a href="/assets/drexonyx-delivery-dubai.jpg">DREXONYX</a>');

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
.pf-card.flagship.live13 .pf-photo img{object-position:38% 30%}
/* 2026-12-27 owner: ONE button treatment on all six cards = card 1 (live2) gold,
   i.e. the base .open style itself: color var(--gold-dark), border var(--line-gold).
   Dark scheme: text #dcb96f, border rgba(220,185,111,.55).
   Light scheme: text #7f4c04, border rgba(161,98,7,.5).
   Hover (same as card 1): background var(--navy) #010b26, text var(--on-dark) #f7edd9. */
.pf-card.flagship.live3 .open,.pf-card.flagship.live10 .open,.pf-card.flagship.live12 .open,.pf-card.flagship.live13 .open,.pf-card.flagship.liveHousing .open{color:var(--gold-dark);border-color:var(--line-gold)}
.pf-card.flagship.live3 .open:hover,.pf-card.flagship.live10 .open:hover,.pf-card.flagship.live12 .open:hover,.pf-card.flagship.live13 .open:hover,.pf-card.flagship.liveHousing .open:hover{background:var(--navy);border-color:var(--navy);color:var(--on-dark)}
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

  // 7) PRICES + RECONCILIATION SERVICES (owner decision 2027-01-01):
  //    the eight approved offers are published with prices. Six systems
  //    carry setup + monthly on their portfolio cards; the two statement
  //    reconciliation services get their own section after the portfolio
  //    (aggregator = Emerald, marketplace = Amber Sand, matching their
  //    demos), priced in their own format: first check free, then
  //    AED 99 per check + a percentage of amounts recovered.
  html = html.replace('pfHsAlt:"مبنى سكني حديث بشرفات زجاجية"',
    'pr2Price:"149 درهم إعداد + 129 درهم شهريًا",pr3Price:"149 درهم إعداد + 99 درهم شهريًا",prWebPrice:"299 درهم إعداد + 99 درهم شهريًا",prInvPrice:"بدون رسوم إعداد + 149 درهم شهريًا",prCliPrice:"499 درهم إعداد + 199 درهم شهريًا",prHsPrice:"120 درهم إعداد + 50 درهم شهريًا",svcHead:"خدمات مطابقة الكشوفات",svcLead:"تدقيق جاهز لكشوفات المنصات التي تصلك: أرسل لنا ملف الكشف — نجد المال الذي لم يصلك ونجهز الاعتراض. دون دخول إلى أي بوابة، أبدًا.",svcAggT:"مطابقة كشوفات طلبات وديليفرو",svcAggD:"ندقق كشوفات مدفوعات طلبات وديليفرو سطرًا بسطر، نرصد كل مبلغ ناقص، ونجهز لك ملف الاعتراض كاملًا.",svcAggPrice:"أول فحص مجانًا — ثم 99 درهمًا لكل فحص + 10% من المبالغ المستردة",svcMktT:"مطابقة كشوفات نون وأمازون",svcMktD:"ندقق كشوفات بيع نون وأمازون ونسترجع لك التعويضات والرسوم التي احتُجزت منك بغير حق.",svcMktPrice:"أول فحص مجانًا — ثم 99 درهمًا لكل فحص + 15% من المبالغ المستردة",svcDemo:"افتح الديمو الحي",svcAggWa:"اطلب فحص الكشف على واتساب",svcMktWa:"اطلب فحص الكشف على واتساب",pfHsAlt:"مبنى سكني حديث بشرفات زجاجية"');
  html = html.replace('pfHsAlt:"A modern residential building with glass balconies"',
    'pr2Price:"AED 149 setup + AED 129/month",pr3Price:"AED 149 setup + AED 99/month",prWebPrice:"AED 299 setup + AED 99/month",prInvPrice:"No setup fee + AED 149/month",prCliPrice:"AED 499 setup + AED 199/month",prHsPrice:"AED 120 setup + AED 50/month",svcHead:"Statement Reconciliation Services",svcLead:"Done-for-you audits of the statements your platforms send you: send us the statement file — we find the money that never reached you and prepare the dispute. No portal logins, ever.",svcAggT:"Aggregator Payout Reconciliation — Talabat & Deliveroo",svcAggD:"We audit your Talabat and Deliveroo payout statements line by line, flag every missing amount, and prepare the complete dispute pack for you.",svcAggPrice:"First check free — then AED 99 per check + 10% of amounts recovered",svcMktT:"Marketplace Seller Reconciliation — noon & Amazon.ae",svcMktD:"We audit your noon and Amazon.ae seller statements and recover the reimbursements and fees that were wrongly kept from you.",svcMktPrice:"First check free — then AED 99 per check + 15% of amounts recovered",svcDemo:"Open the live demo",svcAggWa:"Order the statement check on WhatsApp",svcMktWa:"Order the statement check on WhatsApp",pfHsAlt:"A modern residential building with glass balconies"');

  // Price lines on the two portfolio cards that live in parts (the
  // other four cards carry theirs in their templates above).
  html = html.replace('<li data-i18n="pr2F4">يُخصَّص باسم محلك وقائمتك</li></ul>',
    '<li data-i18n="pr2F4">يُخصَّص باسم محلك وقائمتك</li></ul>\n            <p class="pf-price" data-i18n="pr2Price">149 درهم إعداد + 129 درهم شهريًا</p>');
  html = html.replace('<li data-i18n="pr3F4">لوحة مالك خاصة لمتابعة كل الحجوزات</li></ul>',
    '<li data-i18n="pr3F4">لوحة مالك خاصة لمتابعة كل الحجوزات</li></ul>\n            <p class="pf-price" data-i18n="pr3Price">149 درهم إعداد + 99 درهم شهريًا</p>');

  const svcSection = `<section class="chapter svc-sec" id="reconciliation">
    <div class="wrap">
      <div class="gallery-head">
        <h2 class="serif reveal" data-i18n="svcHead">خدمات مطابقة الكشوفات</h2>
        <p class="ch-lead reveal" data-i18n="svcLead">تدقيق جاهز لكشوفات المنصات التي تصلك: أرسل لنا ملف الكشف — نجد المال الذي لم يصلك ونجهز الاعتراض. دون دخول إلى أي بوابة، أبدًا.</p>
      </div>
      <div class="svc-grid">
        <article class="svc-card emerald reveal">
          <h3 data-i18n="svcAggT">مطابقة كشوفات طلبات وديليفرو</h3>
          <p data-i18n="svcAggD">ندقق كشوفات مدفوعات طلبات وديليفرو سطرًا بسطر، نرصد كل مبلغ ناقص، ونجهز لك ملف الاعتراض كاملًا.</p>
          <p class="svc-price" data-i18n="svcAggPrice">أول فحص مجانًا — ثم 99 درهمًا لكل فحص + 10% من المبالغ المستردة</p>
          <span class="pf-actions">
            <a class="open" href="/demo/aggregator-reconciliation/"><span data-i18n="svcDemo">افتح الديمو الحي</span><svg class="arr" width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15m0 0-6-6m6 6-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
            <a class="open open-alt" href="https://wa.me/971521770988?text=%D9%85%D8%B1%D8%AD%D8%A8%D9%8B%D8%A7%20DREXONYX%D8%8C%20%D8%A3%D8%B1%D9%8A%D8%AF%20%D9%81%D8%AD%D8%B5%20%D9%83%D8%B4%D9%81%20%D9%85%D8%AF%D9%81%D9%88%D8%B9%D8%A7%D8%AA%20%D8%B7%D9%84%D8%A8%D8%A7%D8%AA%20%D9%88%D8%AF%D9%8A%D9%84%D9%8A%D9%81%D8%B1%D9%88%20%D9%84%D9%85%D8%B7%D8%B9%D9%85%D9%8A."><span data-i18n="svcAggWa">اطلب فحص الكشف على واتساب</span><svg class="arr" width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15m0 0-6-6m6 6-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
          </span>
        </article>
        <article class="svc-card amber reveal">
          <h3 data-i18n="svcMktT">مطابقة كشوفات نون وأمازون</h3>
          <p data-i18n="svcMktD">ندقق كشوفات بيع نون وأمازون ونسترجع لك التعويضات والرسوم التي احتُجزت منك بغير حق.</p>
          <p class="svc-price" data-i18n="svcMktPrice">أول فحص مجانًا — ثم 99 درهمًا لكل فحص + 15% من المبالغ المستردة</p>
          <span class="pf-actions">
            <a class="open" href="/demo/marketplace-reconciliation/"><span data-i18n="svcDemo">افتح الديمو الحي</span><svg class="arr" width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15m0 0-6-6m6 6-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
            <a class="open open-alt" href="https://wa.me/971521770988?text=%D9%85%D8%B1%D8%AD%D8%A8%D9%8B%D8%A7%20DREXONYX%D8%8C%20%D8%A3%D8%B1%D9%8A%D8%AF%20%D9%81%D8%AD%D8%B5%20%D9%83%D8%B4%D9%81%20%D8%A8%D8%A7%D8%A6%D8%B9%20%D9%86%D9%88%D9%86%20%D9%88%D8%A3%D9%85%D8%A7%D8%B2%D9%88%D9%86%20%D9%84%D9%85%D8%AA%D8%AC%D8%B1%D9%8A."><span data-i18n="svcMktWa">اطلب فحص الكشف على واتساب</span><svg class="arr" width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15m0 0-6-6m6 6-6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
          </span>
        </article>
      </div>
    </div>
  </section>`;
  html = html.replace('<!-- ============ SUPPORTING SERVICES', svcSection + '\n\n  <!-- ============ SUPPORTING SERVICES');

  const priceCss = `<style id="prices-2027">
.pf-price{font-weight:800;color:var(--gold-dark);font-size:16.5px;margin:4px 0 2px}
.svc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:20px;margin-top:38px}
.svc-card{border-radius:8px;padding:28px 26px 24px;color:#f3efe4;display:flex;flex-direction:column;gap:10px;box-shadow:0 18px 44px rgba(10,26,52,.16)}
.svc-card.emerald{background:linear-gradient(150deg,#06231a 0%,#04301f 55%,#02170f 100%);border:1px solid rgba(11,122,78,.65)}
.svc-card.amber{background:linear-gradient(150deg,#2a1e05 0%,#3a2a08 55%,#1c1403 100%);border:1px solid rgba(154,107,18,.7)}
.svc-card h3{font-size:23px;line-height:1.4;color:#fff}
.svc-card p{color:rgba(243,239,228,.87);font-size:15.5px;line-height:1.75}
.svc-card .svc-price{margin-top:auto;padding-top:12px;border-top:1px dashed rgba(255,255,255,.28);font-weight:800;color:#fff;font-size:16.5px}
.svc-card .pf-actions{margin-top:6px}
.svc-card .open{color:#fff;border-color:rgba(255,255,255,.55)}
.svc-card .open:hover{background:#f7edd9;border-color:#f7edd9;color:var(--navy)}
</style>`;
  html = html.replace('</head>', priceCss + '</head>');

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

// Clinic card (live13) photo: original artwork generated for DREXONYX
// (owner-approved 2026-12-27) — a receptionist with a headset at a
// clinic front desk. NOT licensed stock; the card credit says so.
// Served by this Worker from assets/drexonyx-clinic-receptionist.jpg.b64.
async function clinicImageResponse() {
  const cache = caches.default;
  const cacheKey = new Request('https://drexonyx.com/assets/drexonyx-clinic-receptionist.jpg');
  let res = await cache.match(cacheKey);
  if (!res) {
    const b64 = await fetchText('assets/drexonyx-clinic-receptionist.jpg.b64');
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

// Catalog films (owner-approved "While You Sleep" Owner's Cut, web-sized
// encodes): same chunked-b64 serving pattern as the intro film. The catalog
// hero follows the page language — EN v7 from catalog-video-parts/,
// Arabic Fusha v6 from catalog-video-ar-parts/.
async function catalogFilmResponse(req, lang) {
  const cache = caches.default;
  const isAr = lang === 'ar';
  const cacheKey = new Request(isAr ? 'https://drexonyx.com/catalog-film-ar.mp4' : 'https://drexonyx.com/catalog-film.mp4');
  let full = await cache.match(cacheKey);
  if (!full) {
    const dir = isAr ? 'catalog-video-ar-parts/' : 'catalog-video-parts/';
    const parts = await Promise.all(
      Array.from({ length: 7 }, (_, i) => fetchText(dir + String(i).padStart(2, '0') + '.b64'))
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

// Ordering product film (owner-approved FINAL v3, DX-ADS-004, 2027-01-02):
// sits inside Offer 1 (WhatsApp Ordering) on the catalog page, beside its
// demo button — the owner's per-product film plan. English-only by design:
// the same file serves both language modes. Same chunked-b64 pattern as
// the catalog hero films, from ordering-video-parts/ (6 parts).
async function orderingFilmResponse(req) {
  const cache = caches.default;
  const cacheKey = new Request('https://drexonyx.com/ordering-film.mp4');
  let full = await cache.match(cacheKey);
  if (!full) {
    const parts = await Promise.all(
      Array.from({ length: 6 }, (_, i) => fetchText('ordering-video-parts/' + String(i).padStart(2, '0') + '.b64'))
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

// Clinic product film (owner-approved FINAL v1, DX-ADS-005, approved
// 2027-01-02): sits inside Offer 5 (Clinic Appointments) on the catalog
// page, above its demo/order buttons — same placement pattern as the
// ordering film in Offer 1. English-only by design: the same file serves
// both language modes. Same chunked-b64 pattern, from
// clinic-video-parts/ (6 parts).
async function clinicFilmResponse(req) {
  const cache = caches.default;
  const cacheKey = new Request('https://drexonyx.com/clinic-film.mp4');
  let full = await cache.match(cacheKey);
  if (!full) {
    const parts = await Promise.all(
      Array.from({ length: 6 }, (_, i) => fetchText('clinic-video-parts/' + String(i).padStart(2, '0') + '.b64'))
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

// Salon product film (owner-approved FINAL v6, DX-ADS-009, approved
// 2027-01-02): sits inside Offer 2 (Salon & Barber Booking) on the catalog
// page, above its demo/order buttons — same placement pattern as the
// ordering film in Offer 1 and the clinic film in Offer 5. English-only by
// design: the same file serves both language modes. Same chunked-b64
// pattern, from salon-video-parts/ (6 parts).
async function salonFilmResponse(req) {
  const cache = caches.default;
  const cacheKey = new Request('https://drexonyx.com/salon-film.mp4');
  let full = await cache.match(cacheKey);
  if (!full) {
    const parts = await Promise.all(
      Array.from({ length: 6 }, (_, i) => fetchText('salon-video-parts/' + String(i).padStart(2, '0') + '.b64'))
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

// Website product film (owner-approved FINAL v3, DX-ADS-010, approved
// 2027-01-02): sits inside Offer 3 (Simple Business Website) on the
// catalog page, above its demo/order buttons — same placement pattern as
// the ordering film in Offer 1, the salon film in Offer 2 and the clinic
// film in Offer 5. English-only by design: the same file serves both
// language modes. Same chunked-b64 pattern, from website-video-parts/
// (6 parts).
async function websiteFilmResponse(req) {
  const cache = caches.default;
  const cacheKey = new Request('https://drexonyx.com/website-film.mp4');
  let full = await cache.match(cacheKey);
  if (!full) {
    const parts = await Promise.all(
      Array.from({ length: 6 }, (_, i) => fetchText('website-video-parts/' + String(i).padStart(2, '0') + '.b64'))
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

// Invoice Follow-Up product film (owner-approved FINAL v2, DX-ADS-011,
// approved 2027-01-02): sits inside Offer 4 (Invoice Follow-Up &
// Collection) on the catalog page, above its demo/order buttons — same
// placement pattern as the ordering film in Offer 1, the salon film in
// Offer 2, the website film in Offer 3 and the clinic film in Offer 5.
// English-only by design: the same file serves both language modes. Same
// chunked-b64 pattern, from invoice-video-parts/ (6 parts).
async function invoiceFilmResponse(req) {
  const cache = caches.default;
  const cacheKey = new Request('https://drexonyx.com/invoice-film.mp4');
  let full = await cache.match(cacheKey);
  if (!full) {
    const parts = await Promise.all(
      Array.from({ length: 6 }, (_, i) => fetchText('invoice-video-parts/' + String(i).padStart(2, '0') + '.b64'))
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

// Generic base64-encoded binary asset from the repo's assets/ folder
// (same storage pattern as the delivery/clinic images above).
async function b64AssetResponse(repoPath, mime, cacheUrl) {
  const cache = caches.default;
  const cacheKey = new Request(cacheUrl);
  let res = await cache.match(cacheKey);
  if (!res) {
    const b64 = await fetchText(repoPath);
    const bin = atob(b64.replace(/\s/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    res = new Response(bytes, {
      headers: {
        'content-type': mime,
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
      if (u.pathname === '/catalog') return Response.redirect(u.origin + '/catalog/' + u.search, 301);
      if (u.pathname === '/catalog/') {
        return new Response(await fetchText('catalog/index.html'), {
          headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=60' }
        });
      }
      if (u.pathname === '/catalog-film.mp4') return catalogFilmResponse(req, 'en');
      if (u.pathname === '/catalog-film-ar.mp4') return catalogFilmResponse(req, 'ar');
      if (u.pathname === '/ordering-film.mp4') return orderingFilmResponse(req);
      if (u.pathname === '/clinic-film.mp4') return clinicFilmResponse(req);
      if (u.pathname === '/salon-film.mp4') return salonFilmResponse(req);
      if (u.pathname === '/website-film.mp4') return websiteFilmResponse(req);
      if (u.pathname === '/invoice-film.mp4') return invoiceFilmResponse(req);
      if (u.pathname === '/assets/founder-poster.jpg') return b64AssetResponse('assets/founder-poster.jpg.b64', 'image/jpeg', 'https://drexonyx.com/assets/founder-poster.jpg');
      if (u.pathname === '/assets/catalog-poster.jpg') return b64AssetResponse('assets/catalog-poster.jpg.b64', 'image/jpeg', 'https://drexonyx.com/assets/catalog-poster.jpg');
      if (u.pathname === '/assets/catalog-poster-v2.jpg') return b64AssetResponse('assets/catalog-poster-v2.jpg.b64', 'image/jpeg', 'https://drexonyx.com/assets/catalog-poster-v2.jpg');
      if (u.pathname === '/assets/catalog-poster-v3.jpg') return b64AssetResponse('assets/catalog-poster-v3.jpg.b64', 'image/jpeg', 'https://drexonyx.com/assets/catalog-poster-v3.jpg');
      if (u.pathname === '/assets/catalog-poster-ar.jpg') return b64AssetResponse('assets/catalog-poster-ar.jpg.b64', 'image/jpeg', 'https://drexonyx.com/assets/catalog-poster-ar.jpg');
      if (u.pathname === '/assets/drexonyx-mark.webp') return b64AssetResponse('assets/drexonyx-mark.webp.b64', 'image/webp', 'https://drexonyx.com/assets/drexonyx-mark.webp');
      if (u.pathname === '/assets/drexonyx-delivery-dubai.jpg') return deliveryImageResponse();
      if (u.pathname === '/assets/drexonyx-clinic-receptionist.jpg') return clinicImageResponse();
      const demoPath = DEMOS[u.pathname] || DEMOS[u.pathname + '/'];
      if (demoPath) {
        if (!u.pathname.endsWith('/')) return Response.redirect(u.origin + u.pathname + '/' + u.search, 301);
        return new Response(englishDemo(await fetchText(demoPath)), {
          headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=60' }
        });
      }
      const clientPath = CLIENT_DEMOS[u.pathname] || CLIENT_DEMOS[u.pathname + '/'];
      if (clientPath) {
        if (!u.pathname.endsWith('/')) return Response.redirect(u.origin + u.pathname + '/' + u.search, 301);
        return new Response(await fetchText(clientPath), {
          headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=60' }
        });
      }
      /* Bed-space native build: installable-app plumbing. The manifest and
         the service worker must be real served files (a data URI or an
         inlined blob cannot be installed from), with their true types. */
      if (u.pathname === '/demo/bedspace-native/manifest-g.webmanifest') {
        return new Response(await fetchText('demo/bedspace-native/manifest-g.webmanifest'), {
          headers: { 'content-type': 'application/manifest+json; charset=utf-8', 'cache-control': 'public, max-age=300' }
        });
      }
      if (u.pathname === '/demo/bedspace/manifest-g.webmanifest') {
        return new Response(await fetchText('demo/bedspace/manifest-g.webmanifest'), {
          headers: { 'content-type': 'application/manifest+json; charset=utf-8', 'cache-control': 'public, max-age=300' }
        });
      }
      if (u.pathname === '/demo/bedspace-native/manifest.webmanifest') {
        return new Response(await fetchText('demo/bedspace-native/manifest.webmanifest'), {
          headers: { 'content-type': 'application/manifest+json; charset=utf-8', 'cache-control': 'public, max-age=300' }
        });
      }
      if (u.pathname === '/demo/bedspace-native/sw.js') {
        return new Response(await fetchText('demo/bedspace-native/sw.js'), {
          headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-cache' }
        });
      }
      /* The native bed-space build now also serves at the main
         /demo/bedspace/ address (owner-approved swap, 2026-12-27): same
         installable-app plumbing at the new base path. */
      if (u.pathname === '/demo/bedspace/manifest.webmanifest') {
        return new Response(await fetchText('demo/bedspace/manifest.webmanifest'), {
          headers: { 'content-type': 'application/manifest+json; charset=utf-8', 'cache-control': 'public, max-age=300' }
        });
      }
      if (u.pathname === '/demo/bedspace/sw.js') {
        return new Response(await fetchText('demo/bedspace/sw.js'), {
          headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-cache' }
        });
      }
      const assetMatch = CLIENT_ASSET_RE.exec(u.pathname);
      if (assetMatch) return clientAssetResponse(req, assetMatch[1], assetMatch[2]);
      return new Response('Not found', { status: 404 });
    } catch (e) {
      return new Response('Error: ' + e.message, { status: 502 });
    }
  }
};
