(function () {
  'use strict';
  var doc = document, html = doc.documentElement, body = doc.body;
  var page = body.getAttribute('data-page');
  var baked = html.getAttribute('data-cv');
  var shown = baked;
  var CACHE = 'sv-content-v1';
  var cfg = window.SV_CONFIG || {};
  var preview = /[?&]sv-preview=1/.test(location.search) && window.parent !== window;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- menu (delegated, survives re-renders) ---------- */
  function setOpen(o) {
    var btn = doc.getElementById('menu-btn'), menu = doc.getElementById('menu');
    if (!btn || !menu) return;
    body.classList.toggle('menu-open', o);
    btn.setAttribute('aria-expanded', o);
    btn.setAttribute('aria-label', o ? 'Close menu' : 'Open menu');
    menu.setAttribute('aria-hidden', !o);
  }
  var pausedUntil = 0;
  doc.addEventListener('click', function (e) {
    if (e.target.closest('#menu-btn')) { setOpen(!body.classList.contains('menu-open')); return; }
    if (e.target.closest('#menu a')) setOpen(false);
    var cb = e.target.closest('[data-car]');
    if (cb) { pausedUntil = Date.now() + 15000; slide(cb.closest('.car-sec').querySelector('.car-track'), Number(cb.getAttribute('data-car'))); return; }
    var sh = e.target.closest('[data-share]');
    if (sh) { share(sh.getAttribute('data-share'), sh.getAttribute('data-title')); return; }
    if (preview) {
      var a = e.target.closest('a');
      if (a) { e.preventDefault(); }
    }
  });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
  doc.addEventListener('touchstart', function (e) { if (e.target.closest('.car-track')) pausedUntil = Date.now() + 15000; }, { passive: true });
  if (preview) doc.addEventListener('submit', function (e) { e.preventDefault(); });

  /* ---------- newsletter sign-up ---------- */
  var EMAIL_RE = /^[^@\s<>"]+@[^@\s<>"]+\.[^@\s<>"]+$/;
  // Sends the address to Zoho Campaigns through a hidden form, the same way Zoho's own embed posts it.
  function sendToZoho(email) {
    var z = cfg.zoho; if (!z || !z.action) return;
    try {
      var frame = doc.getElementById('zc-signup-frame');
      if (!frame) {
        frame = doc.createElement('iframe'); frame.name = 'zc-signup-frame'; frame.id = 'zc-signup-frame';
        frame.title = 'Mailing list'; frame.setAttribute('aria-hidden', 'true'); frame.tabIndex = -1;
        frame.style.cssText = 'position:absolute;width:1px;height:1px;border:0;left:-9999px;top:0';
        doc.body.appendChild(frame);
      }
      var f = doc.createElement('form');
      f.method = 'POST'; f.action = z.action; f.target = 'zc-signup-frame'; f.style.display = 'none';
      var fields = Object.assign({}, z.fields, { CONTACT_EMAIL: email });
      Object.keys(fields).forEach(function (k) {
        var i = doc.createElement('input'); i.type = 'hidden'; i.name = k; i.value = fields[k]; f.appendChild(i);
      });
      doc.body.appendChild(f); f.submit();
      setTimeout(function () { f.remove(); }, 4000);
    } catch (e) { /* the Switch list still has the sign-up */ }
  }
  /* Zoho Campaigns' own script runs the footer box, so its checks (CAPTCHA, double opt-in) and
     confirmation emails behave exactly like Zoho's embed. The box keeps the site's design: the markup
     below copies the element ids and hidden fields from Zoho's embed code. If Zoho's script can't
     load, the box falls back to sendToZoho() above. The Switch list in /admin gets every sign-up either way. */
  var ZOHO_SRC = 'https://ma.zoho.com/js/optin.min.js';
  var zohoState = 'off'; // off | loading | ready | failed
  function zohoId() { return cfg.zoho && cfg.zoho.fields && cfg.zoho.fields.zc_formIx; }
  function hid(name, id, value) {
    var i = doc.createElement('input'); i.type = 'hidden';
    if (name) i.name = name; if (id) i.id = id; i.value = value == null ? '' : value; return i;
  }
  function zohoize() {
    var z = cfg.zoho, fx = zohoId();
    if (!z || !fx || preview) return false;
    var form = doc.querySelector('form[data-newsletter]');
    if (!form) return false;
    if (form.id === 'zcampaignOptinForm') return true;
    var F = z.fields, sig = form.closest('.news-signup');
    // containers Zoho looks for
    var outer = doc.createElement('div'); outer.setAttribute('name', 'signupFormContainer'); outer.className = 'ns-zoho';
    outer.appendChild(hid(null, 'signupTmplName', 'quick_form_19'));
    outer.appendChild(hid(null, 'recapThemeOptin', '0'));
    outer.appendChild(hid(null, 'orgNameFull', 'Switch Visual Production'));
    var box = doc.createElement('div'); box.id = 'sf' + fx; box.setAttribute('data-type', 'signupform');
    var custom = doc.createElement('div'); custom.id = 'customForm';
    var body = doc.createElement('div'); body.setAttribute('name', 'SIGNUP_BODY'); body.className = 'ns-zoho-body';
    var ok = doc.createElement('div'); ok.id = 'Zc_SignupSuccess'; ok.className = 'ns-zoho-ok'; ok.style.display = 'none';
    ok.innerHTML = '<span id="signupSuccessMsg">Thanks! Check your inbox to confirm your subscription.</span>';
    form.parentNode.insertBefore(outer, form);
    outer.appendChild(box); box.appendChild(custom); custom.appendChild(body); body.appendChild(ok); body.appendChild(form);
    outer.appendChild(hid(null, 'signupFormType', 'QuickForm_Vertical'));
    // the form itself, as Zoho's embed has it
    form.id = 'zcampaignOptinForm'; form.method = 'POST'; form.action = z.action; form.target = '_zcSignup';
    var email = form.querySelector('input[type=email]');
    email.type = 'text'; email.setAttribute('inputmode', 'email');
    email.name = 'CONTACT_EMAIL'; email.id = 'EMBED_FORM_EMAIL_LABEL'; email.setAttribute('changeitem', 'SIGNUP_FORM_FIELD');
    var lbl = form.querySelector('label[for="ns-email"]'); if (lbl) lbl.setAttribute('for', 'EMBED_FORM_EMAIL_LABEL');
    var btn = form.querySelector('button');
    var go = doc.createElement('input'); go.type = 'button'; go.id = 'zcWebOptin'; go.name = 'SIGNUP_SUBMIT_BUTTON'; go.value = btn.textContent;
    btn.parentNode.replaceChild(go, btn);
    var hp = form.querySelector('.ns-hp'); if (hp) hp.removeAttribute('name');
    var msg = form.querySelector('.ns-msg'); if (msg) msg.id = 'errorMsgDiv';
    [['fieldBorder', null, ''], ['submitType', 'submitType', F.submitType], ['emailReportId', 'emailReportId', F.emailReportId],
     ['formType', 'formType', F.formType], ['cmpZuid', 'zx', F.zx], [null, 'zcvers', F.zcvers], ['allCheckedListIds', 'oldListIds', F.oldListIds],
     ['mode', 'mode', F.mode], ['zcld', 'zcld', F.zcld], ['zctd', 'zctd', F.zctd], ['document_domain', null, ''],
     ['zc_Url', null, z.action.replace(/^https?:\/\//, '').split('/')[0]], ['new_optin_response_in', null, '0'],
     ['duplicate_optin_response_in', null, '0'], ['zc_trackCode', 'zc_trackCode', F.zc_trackCode], ['zc_formIx', 'zc_formIx', fx],
     ['viewFrom', null, 'URL_ACTION']].forEach(function (x) { form.appendChild(hid(x[1], x[0], x[2])); });
    [['dt_CONTACT_EMAIL', '1,true,6,Contact Email,2'], ['dt_FIRSTNAME', '1,false,1,First Name,2'], ['dt_LASTNAME', '1,false,1,Last Name,2']]
      .forEach(function (x) { var sp = doc.createElement('span'); sp.id = x[0]; sp.style.display = 'none'; sp.textContent = x[1]; form.appendChild(sp); });
    // Zoho's thank-you popup lives on <body> so page re-renders don't remove it
    if (!doc.getElementById('zcOptinSuccessPopup')) {
      var shade = doc.createElement('div'); shade.id = 'zcOptinOverLay'; shade.style.display = 'none';
      shade.setAttribute('oncontextmenu', 'return false');
      var pop = doc.createElement('div'); pop.id = 'zcOptinSuccessPopup'; pop.style.display = 'none';
      pop.innerHTML = '<span id="closeSuccess" role="button" aria-label="Close">&times;</span><div id="zcOptinSuccessPanel"></div>';
      doc.body.appendChild(shade); doc.body.appendChild(pop);
    }
    if (sig) sig.classList.add('is-zoho');
    return true;
  }
  function startZoho() {
    if (!zohoize() || zohoState !== 'ready' || typeof window.setupSF !== 'function') return;
    try { window.setupSF('sf' + zohoId(), 'ZCFORMVIEW', false, 'light', false, 'undefined'); }
    catch (e) { zohoState = 'failed'; }
  }
  function loadZoho() {
    if (preview || !zohoId() || !doc.querySelector('form[data-newsletter]')) return;
    zohoize();
    if (zohoState !== 'off') { startZoho(); return; }
    zohoState = 'loading';
    var sc = doc.createElement('script'); sc.src = ZOHO_SRC; sc.async = true;
    sc.onload = function () { zohoState = typeof window.setupSF === 'function' ? 'ready' : 'failed'; startZoho(); };
    sc.onerror = function () { zohoState = 'failed'; };
    doc.head.appendChild(sc);
  }
  function saveToSwitchList(email) {
    if (!cfg.supabaseUrl) return;
    fetch(cfg.supabaseUrl + '/rest/v1/rpc/site_subscribe', {
      method: 'POST', keepalive: true,
      headers: { apikey: cfg.supabaseKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_email: email, p_source: location.pathname })
    }).catch(function () {});
  }
  // Zoho's button: when Zoho's script is running, it handles the click; we just copy the address to the Switch list.
  doc.addEventListener('click', function (e) {
    var go = e.target.closest && e.target.closest('#zcWebOptin');
    if (!go) return;
    var form = go.form;
    if (zohoState !== 'ready') {
      // Zoho's script didn't load: use the site's own sign-up (still sends to Zoho)
      e.preventDefault(); e.stopImmediatePropagation();
      if (form) form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
      return;
    }
    var input = form && form.querySelector('#EMBED_FORM_EMAIL_LABEL'), hp = form && form.querySelector('.ns-hp');
    var email = input ? (input.value || '').trim() : '';
    if (hp && hp.value) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (EMAIL_RE.test(email) && email.length <= 254) saveToSwitchList(email);
  }, true);

  // Enter in the email box presses the sign-up button (the form has no submit button in Zoho mode)
  doc.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || !e.target || e.target.id !== 'EMBED_FORM_EMAIL_LABEL') return;
    var b = doc.getElementById('zcWebOptin'); if (!b) return;
    e.preventDefault(); b.click();
  });

  doc.addEventListener('submit', function (e) {
    var form = e.target.closest && e.target.closest('[data-newsletter]');
    if (!form) return;
    e.preventDefault();
    if (preview || form.classList.contains('is-busy')) return;
    var zbtn = form.querySelector('#zcWebOptin');
    if (zbtn && zohoState === 'ready') { zbtn.click(); return; }
    var input = form.querySelector('#EMBED_FORM_EMAIL_LABEL') || form.querySelector('input[type=email]'),
        btn = zbtn || form.querySelector('button'), msg = form.querySelector('.ns-msg');
    var email = (input.value || '').trim();
    function say(text, state) {
      form.classList.remove('is-error', 'is-done'); if (state) form.classList.add(state);
      msg.textContent = text;
    }
    if (form.querySelector('.ns-hp').value) { say('Thanks! You\'re on the list.', 'is-done'); input.value = ''; return; }
    if (!EMAIL_RE.test(email) || email.length > 254) { say('Please enter a valid email address.', 'is-error'); input.focus(); return; }
    if (!cfg.supabaseUrl) { say('Sign-up isn\'t available right now. Please try again later.', 'is-error'); return; }
    form.classList.add('is-busy'); btn.disabled = true;
    fetch(cfg.supabaseUrl + '/rest/v1/rpc/site_subscribe', {
      method: 'POST',
      headers: { apikey: cfg.supabaseKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_email: email, p_source: location.pathname })
    }).then(function (r) {
      if (r.ok) { sendToZoho(email); say('Thanks! You\'re on the list.', 'is-done'); input.value = ''; return; }
      return r.json().catch(function () { return {}; }).then(function (j) {
        say(j && j.message && r.status < 500 ? j.message : 'Something went wrong. Please try again.', 'is-error');
      });
    }).catch(function () {
      say('Couldn\'t connect. Check your internet and try again.', 'is-error');
    }).then(function () { form.classList.remove('is-busy'); btn.disabled = false; });
  });

  /* ---------- carousel ---------- */
  function slide(track, dir) {
    if (!track) return;
    var card = track.querySelector('.car-card');
    if (!card) return;
    var step = card.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 20);
    var max = track.scrollWidth - track.clientWidth - 2;
    if (dir > 0 && track.scrollLeft >= max) track.scrollTo({ left: 0 });
    else if (dir < 0 && track.scrollLeft <= 2) track.scrollTo({ left: track.scrollWidth });
    else track.scrollBy({ left: dir * step });
  }
  if (!reduceMotion && !preview) {
    setInterval(function () {
      if (doc.hidden || Date.now() < pausedUntil) return;
      doc.querySelectorAll('.car-track[data-autoplay]').forEach(function (t) {
        if (t.matches(':hover') || t.contains(doc.activeElement) || t.scrollWidth <= t.clientWidth + 4) return;
        slide(t, 1);
      });
    }, 5500);
  }

  /* ---------- share an article ---------- */
  function toast(msg) {
    var t = doc.createElement('div'); t.className = 'share-toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    body.appendChild(t); setTimeout(function () { t.remove(); }, 2500);
  }
  function share(path, title) {
    var url = location.origin + path;
    if (navigator.share) { navigator.share({ title: title, url: url }).catch(function () {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { toast('Link copied'); }, function () { prompt('Copy this link:', url); });
    else prompt('Copy this link:', url);
  }

  function setMeta(attr, key, val) {
    var el = doc.querySelector('meta[' + attr + '="' + key + '"]');
    if (!el) { el = doc.createElement('meta'); el.setAttribute(attr, key); doc.head.appendChild(el); }
    el.setAttribute('content', val || '');
  }

  /* ---------- live content ---------- */
  function reveal() { html.classList.remove('cms-wait'); }

  function apply(content) {
    if (!window.SV || !content || !content.global) return;
    var v = SV.versionOf(page, content);
    if (v === shown) return;
    var app = doc.getElementById('app');
    if (!app) return;
    var y = window.scrollY;
    app.innerHTML = SV.renderApp(page, content);
    shown = v;
    loadZoho();
    var s = SV.seo(page, content);
    doc.title = s.title;
    var m = doc.querySelector('meta[name="description"]');
    if (m) m.setAttribute('content', s.description);
    if (s.url) {
      setMeta('property', 'og:title', s.title); setMeta('property', 'og:description', s.description);
      setMeta('property', 'og:url', s.url); setMeta('property', 'og:image', s.image); setMeta('property', 'og:type', 'article');
      setMeta('name', 'twitter:card', 'summary_large_image');
      var c = doc.querySelector('link[rel="canonical"]');
      if (!c) { c = doc.createElement('link'); c.rel = 'canonical'; doc.head.appendChild(c); }
      c.href = s.url;
      var ld = doc.getElementById('ld-article');
      if (!ld) { ld = doc.createElement('script'); ld.type = 'application/ld+json'; ld.id = 'ld-article'; doc.head.appendChild(ld); }
      ld.textContent = s.jsonld;
    }
    if (location.hash) { var t = doc.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
    else if (y) window.scrollTo(0, y);
  }

  if (preview) {
    reveal();
    window.addEventListener('message', function (e) {
      if (e.origin !== location.origin || !e.data || e.data.type !== 'sv-preview') return;
      shown = null;
      apply(e.data.content);
      if (e.data.scrollTo) { var el = doc.querySelector(e.data.scrollTo); if (el) el.scrollIntoView({ block: 'start' }); }
    });
    window.parent.postMessage({ type: 'sv-ready', page: page }, location.origin);
    return;
  }

  function lagosToday() {
    try {
      var p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
      return p + 'T12:00:00Z';
    } catch (e) { return new Date().toISOString().slice(0, 10) + 'T12:00:00Z'; }
  }
  var isNews = page === 'news' || page === 'article';
  var slug = null;
  if (page === 'article') {
    var m1 = location.pathname.match(/^\/news\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/);
    var m2 = location.search.match(/[?&]slug=([a-z0-9-]+)/);
    slug = m1 && m1[1] !== 'article' ? m1[1] : (m2 ? m2[1] : null);
  }

  var cached = null;
  try { cached = JSON.parse(localStorage.getItem(CACHE) || 'null'); } catch (e) { cached = null; }
  if (cached && cached.content && page !== 'article') { apply(Object.assign({}, cached.content, { today: lagosToday() })); reveal(); }
  var timer = setTimeout(reveal, 1000);

  if (!cfg.supabaseUrl || !window.fetch) { reveal(); return; }
  function get(path) {
    return fetch(cfg.supabaseUrl + '/rest/v1/' + path, { headers: { apikey: cfg.supabaseKey, Accept: 'application/json' }, cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  var COLS = 'slug,title,dek,kicker,byline,seo_title,seo_description,body,images,links,published_at,updated_at';
  function getFeed() {
    return get('site_instagram?select=username,posts,fetched_at&id=eq.1').then(function (r) { return r[0] || { posts: [] }; });
  }
  var latest = null;
  function store(content) {
    latest = content;
    var keep = Object.assign({}, content); delete keep.article; delete keep.today;
    try { localStorage.setItem(CACHE, JSON.stringify({ t: Date.now(), content: keep })); } catch (e) {}
    apply(content);
  }
  Promise.all([
    get('site_content?select=key,data'),
    isNews ? getFeed().catch(function () { return null; }) : null,
    isNews ? get('site_articles?select=' + COLS + '&status=eq.published&order=published_at.desc&limit=40').catch(function () { return null; }) : null,
    slug ? get('site_articles?select=' + COLS + '&status=eq.published&slug=eq.' + encodeURIComponent(slug) + '&limit=1').catch(function () { return null; }) : null
  ]).then(function (res) {
      var content = {};
      res[0].forEach(function (row) { content[row.key] = row.data; });
      if (!content.global) return;
      if (res[1]) content.instagram = res[1];
      else if (cached && cached.content && cached.content.instagram) content.instagram = cached.content.instagram;
      if (res[2]) content.articles = res[2];
      else if (cached && cached.content && cached.content.articles) content.articles = cached.content.articles;
      if (page === 'article') content.article = res[3] && res[3][0] ? res[3][0] : null;
      if (isNews) content.today = lagosToday();
      store(content);
      // the Instagram copy refreshes itself: if it's older than 4 hours, ask the server to update it
      var ig = res[1];
      var stale = ig && (!ig.fetched_at || Date.now() - Date.parse(ig.fetched_at) > 4 * 3600 * 1000);
      if (isNews && stale && content.updates && content.updates.feed_url) {
        fetch(cfg.supabaseUrl + '/functions/v1/instagram-sync', { method: 'POST', headers: { apikey: cfg.supabaseKey } })
          .then(function (r) { return r.json(); })
          .then(function (j) { if (j && j.ok && j.count) return getFeed().then(function (f) { store(Object.assign({}, latest, { instagram: f })); }); })
          .catch(function () {});
      }
    })
    .catch(function () { /* keep the built-in version */ })
    .then(function () { clearTimeout(timer); reveal(); });

  loadZoho();
})();
