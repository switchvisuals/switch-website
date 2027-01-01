/* Switch Visuals site renderer — shared by the build script, the live site and the admin preview. */
(function (root) {
  'use strict';

  var PAGES = {
    'home':       { path: '/',              nav: 'home',       deps: ['global', 'home', 'what-we-do'] },
    'what-we-do': { path: '/what-we-do/',   nav: 'what-we-do', deps: ['global', 'what-we-do'] },
    'about-us':   { path: '/about-us/',     nav: 'about-us',   deps: ['global', 'about-us'] },
    'book':       { path: '/book/',         nav: 'book',       deps: ['global', 'book'] },
    'news':       { path: '/news/',         nav: 'news',       deps: ['global', 'updates', 'instagram', 'articles', 'today'] },
    'article':    { path: '/news/article/', nav: 'news',       deps: ['global', 'updates', 'instagram', 'articles', 'article', 'today'] },
    'contact':    { path: '/contact/',      nav: 'contact',    deps: ['global', 'contact'] },
    'thanks':     { path: '/contact/thanks/', nav: '',         deps: ['global', 'contact'] },
    'privacy':    { path: '/privacy-policy/', nav: '',         deps: ['global', 'privacy'] }
  };
  var NAV = [['what-we-do', 'What we do', '/what-we-do/'], ['work', 'Our work', '/#work'], ['news', 'News', '/news/'], ['about-us', 'About us', '/about-us/'], ['book', 'Studio leasing', '/book/'], ['contact', 'Contact', '/contact/']];

  var ICONS = {
    instagram: '<path d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2Zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm5.25-3.25a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5Z"/>',
    tiktok: '<path d="M16.6 2h-3.3v13.2a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V9a6.3 6.3 0 1 0 5.3 6.2V8.6a8 8 0 0 0 4.4 1.3V6.6a4.5 4.5 0 0 1-4.4-4.6Z"/>',
    x: '<path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.2-8.3L2 3h6.3l4.4 5.9L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z"/>',
    youtube: '<path d="M21.6 7.2a2.5 2.5 0 0 0-1.77-1.77C18.25 5 12 5 12 5s-6.25 0-7.83.43A2.5 2.5 0 0 0 2.4 7.2C2 8.78 2 12 2 12s0 3.22.4 4.8a2.5 2.5 0 0 0 1.77 1.77C5.75 19 12 19 12 19s6.25 0 7.83-.43a2.5 2.5 0 0 0 1.77-1.77c.4-1.58.4-4.8.4-4.8s0-3.22-.4-4.8ZM10 15V9l5.2 3L10 15Z"/>',
    facebook: '<path d="M14 8.5V6.8c0-.8.5-1.3 1.4-1.3H17V2.2C16.4 2.1 15.3 2 14.2 2 11.7 2 10 3.6 10 6.4v2.1H7.3V12H10v10h4V12h2.8l.5-3.5H14Z"/>',
    linkedin: '<path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4V21H3V9.75Zm6.5 0h3.83v1.54h.06c.53-.96 1.84-1.97 3.78-1.97 4.04 0 4.78 2.52 4.78 5.8V21h-4v-5.1c0-1.22-.02-2.78-1.8-2.78-1.8 0-2.07 1.3-2.07 2.69V21h-4V9.75Z"/>',
    whatsapp: '<path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/>'
  };
  var PLATFORM_NAMES = { instagram: 'Instagram', tiktok: 'TikTok', x: 'X', youtube: 'YouTube', facebook: 'Facebook', linkedin: 'LinkedIn', whatsapp: 'WhatsApp' };

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function safeUrl(u) {
    u = String(u == null ? '' : u).trim();
    if (!u) return '#';
    if (/^(https?:|mailto:|tel:)/i.test(u) || /^[\/#]/.test(u)) return u;
    if (/^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(u)) return 'https://' + u; // "instagram.com/x"
    return '#';
  }
  function isExternal(u) { return /^https?:/i.test(u); }
  function linkAttrs(u) {
    var s = safeUrl(u);
    return 'href="' + esc(s) + '"' + (isExternal(s) ? ' target="_blank" rel="noopener"' : '');
  }
  // **bold**, *italic*, [text](url)
  function inline(s) {
    var out = esc(s);
    out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, t, u) {
      return '<a ' + linkAttrs(u.replace(/&amp;/g, '&')) + '>' + t + '</a>';
    });
    out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
    return out;
  }
  function paras(s) {
    return String(s == null ? '' : s).split(/\n\s*\n/).map(function (p) { return p.trim(); })
      .filter(Boolean).map(function (p) { return '<p>' + inline(p).replace(/\n/g, '<br>') + '</p>'; }).join('\n');
  }
  function lines(s) {
    return String(s == null ? '' : s).split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
  }
  function list(a) { return Array.isArray(a) ? a : []; }
  function on(v) { return v !== false; }
  function img(src) { return esc(safeUrl(src)); }

  function stable(v) {
    if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
    if (v && typeof v === 'object') {
      return '{' + Object.keys(v).sort().filter(function (k) { return v[k] !== undefined; })
        .map(function (k) { return JSON.stringify(k) + ':' + stable(v[k]); }).join(',') + '}';
    }
    return JSON.stringify(v);
  }
  function hash(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0; }
    return h.toString(36);
  }
  function versionOf(page, content) {
    var parts = {};
    PAGES[page].deps.forEach(function (k) { parts[k] = content[k] || null; });
    return hash(stable(parts));
  }

  /* ---------- chrome ---------- */
  function socials(g) {
    var items = list(g.socials).filter(function (s) { return s && s.url && ICONS[s.platform]; });
    if (!items.length) return '';
    return '<div class="social">' + items.map(function (s) {
      return '<a ' + linkAttrs(s.url) + ' aria-label="Switch Visuals on ' + esc(PLATFORM_NAMES[s.platform]) + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[s.platform] + '</svg></a>';
    }).join('') + '</div>';
  }
  function cur(a, b) { return a === b ? ' aria-current="page"' : ''; }

  function header(g, page) {
    var nav = PAGES[page].nav;
    var email = esc(g.email || '');
    return '<a class="skip" href="#main" style="position:absolute;left:-999px">Skip to content</a>\n' +
      '<header class="site-header"><div class="wrap"><a class="brand" href="/" aria-label="Switch Visuals Production, home"><img src="/assets/logo-primary-white.png" alt="Switch Visuals Production"></a>\n' +
      '<div class="hdr-right"><a class="pill" data-nav="contact" href="/contact/"' + cur(nav, 'contact') + '>' + esc(g.header_button || 'Get in touch') + '</a>\n' +
      '<button class="menu-btn" id="menu-btn" aria-expanded="false" aria-controls="menu" aria-label="Open menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square"><path d="M12 3v18M3 12h18"/></svg></button></div></div></header>\n' +
      '<div class="menu" id="menu" aria-hidden="true"><div class="wrap"><nav aria-label="Main">' +
      NAV.map(function (n) { return '<a href="' + n[2] + '" data-nav="' + n[0] + '"' + cur(nav, n[0]) + '>' + n[1] + '</a>'; }).join('') + '</nav>\n' +
      (email ? '<p class="line-label">' + esc(g.menu_email_label || 'Drop us a line') + '</p><a class="mail" href="mailto:' + email + '">' + email + '</a><span class="rule"></span>' : '') +
      '</div></div>';
  }

  function newsletter(g) {
    if (g.newsletter_show === false || !g.newsletter_heading) return '';
    return '<div class="news-signup"><div class="ns-copy"><h3>' + esc(g.newsletter_heading) + '</h3>' +
      (g.newsletter_text ? '<p>' + inline(g.newsletter_text) + '</p>' : '') + '</div>\n' +
      '<form class="ns-form" data-newsletter novalidate><label class="sr-only" for="ns-email">Email address</label>' +
      '<div class="ns-pill"><input id="ns-email" type="email" name="email" placeholder="Enter your email" autocomplete="email" required maxlength="254">' +
      '<button type="submit">' + esc(g.newsletter_button || 'Submit') + '</button></div>' +
      '<input class="ns-hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<p class="ns-msg" role="status" aria-live="polite">' + (g.newsletter_note ? inline(g.newsletter_note) : '') + '</p></form></div>\n';
  }

  function footer(g) {
    var email = esc(g.email || '');
    return '<footer class="site-footer"><div class="wrap">' + newsletter(g) + '<div class="row">\n' +
      '<div><img src="/assets/logo-primary-white.png" alt="Switch Visuals Production"><p>' + esc(g.address || '') + '</p></div>\n' +
      '<div><h4>Pages</h4><ul>' + NAV.map(function (n) { return '<li><a href="' + n[2] + '">' + n[1] + '</a></li>'; }).join('') + '</ul></div>\n' +
      '<div><h4>Get in touch</h4>' + (email ? '<p><a href="mailto:' + email + '">' + email + '</a></p>' : '') + socials(g) + '</div></div>\n' +
      '<div class="copy-line"><span>' + esc(g.copyright || '') + '</span><a href="/privacy-policy/">Privacy Policy</a></div></div></footer>';
  }

  /* ---------- page bodies ---------- */
  function kicker(t, cls) { return t ? '<span class="kicker' + (cls ? ' ' + cls : '') + '">' + esc(t) + '</span>' : ''; }

  function posters(films) {
    films = list(films).filter(function (f) { return f && (f.title || f.image); });
    var rows = [];
    for (var i = 0; i < films.length; i += 2) rows.push(films.slice(i, i + 2));
    return '<div class="posters">' + rows.map(function (r) {
      return '<div class="prow">' + r.map(function (f) {
        var ratio = Number(f.ratio) > 0 ? Number(f.ratio) : 0.7;
        return '<figure style="--r:' + ratio.toFixed(4) + '"><div class="img">' +
          (f.image ? '<img src="' + img(f.image) + '" alt="' + esc((f.title || 'Film') + ' poster') + '" loading="lazy">' : '') +
          '</div><figcaption><b>' + esc(f.title) + '</b>' + (f.type ? '<span>' + esc(f.type) + '</span>' : '') + '</figcaption></figure>';
      }).join('') + '</div>';
    }).join('') + '</div>';
  }

  function steps(items, style) {
    return '<ol class="steps"' + (style ? ' style="' + style + '"' : '') + '>\n' + list(items).map(function (s, i) {
      return '<li><span class="n">' + (i + 1) + '</span><h3>' + esc(s.title) + '</h3><p>' + inline(s.text) + '</p></li>';
    }).join('\n') + '\n</ol>';
  }

  function home(c) {
    var h = c.home || {}, s = (c['what-we-do'] || {}).services;
    var out = '<section class="hero"><img class="mark" src="/assets/logomark.png" alt=""><div class="wrap"><div class="copy">\n' +
      kicker(h.hero_kicker, 'rise') + '\n' +
      '<h1 class="rise">' + lines(h.hero_title).map(function (l) { return '<span class="ln">' + esc(l) + '</span>'; }).join('') + '</h1>\n' +
      '<span class="rule rise d2"></span>\n' +
      (h.hero_text ? '<p class="lede rise d2">' + inline(h.hero_text) + '</p>\n' : '') +
      '<div class="btn-row rise d3">' +
      (h.hero_button ? '<a class="btn red" href="/contact/">' + esc(h.hero_button) + '</a>' : '') +
      (h.hero_button2 ? '<a class="btn ghost" href="/about-us/">' + esc(h.hero_button2) + '</a>' : '') +
      '</div>\n</div></div></section>\n';

    if (on(h.record_show)) {
      var isDefault = h.record_image === '/assets/gwr-crowd.jpg';
      out += '\n<section class="record-sec" id="record"><div class="wrap"><div class="record-card">\n' +
        (h.record_image ? '<img class="bg" src="' + img(h.record_image) + '"' +
          (isDefault ? ' srcset="/assets/gwr-crowd-sm.jpg 900w, /assets/gwr-crowd.jpg 1920w" sizes="(max-width: 1240px) 100vw, 1240px"' : '') +
          ' alt="' + esc(h.record_image_alt || '') + '" loading="lazy">\n' : '') +
        (h.record_location ? '<span class="credit">' + esc(h.record_location) + '</span>\n' : '') +
        '<div class="record">\n<div class="big">' + esc(h.record_number) + '<small>' + esc(h.record_caption) + '</small></div>\n' +
        '<div>' + kicker(h.record_kicker) + '\n<h2>' + esc(h.record_title) + '</h2>\n' + paras(h.record_text) + '\n' +
        (h.record_link_label && h.record_link_url ? '<a class="textlink" ' + linkAttrs(h.record_link_url) + '>' + esc(h.record_link_label) + '</a>' : '') +
        '</div>\n</div>\n</div></div></section>\n';
    }
    if (on(h.work_show)) {
      out += '\n<section class="section" id="work"><div class="wrap">\n' + kicker(h.work_kicker) +
        '<h2 style="margin-bottom:36px">' + esc(h.work_title) + '</h2>\n' + posters(h.films) + '\n</div></section>\n';
    }
    if (on(h.services_show)) {
      out += '\n<section class="section tight"><div class="wrap">\n<div class="sec-head"><div>' + kicker(h.services_kicker) + '<h2>' + esc(h.services_title) + '</h2></div></div>\n' +
        '<ul class="svc-links">' + list(s).map(function (x) { return '<li><a href="/what-we-do/">' + esc(x.title) + '</a></li>'; }).join('') + '</ul>\n</div></section>\n';
    }
    if (on(h.panels_show)) {
      out += '\n<section class="section tight"><div class="wrap duo">\n' +
        '<div class="panel dark" id="lease">' + kicker(h.lease_kicker) + '<h2>' + esc(h.lease_title) + '</h2><p>' + inline(h.lease_text) + '</p><div class="btn-row"><a class="btn" href="/book/">' + esc(h.lease_button) + '</a></div></div>\n' +
        '<div class="panel red">' + kicker(h.contact_kicker) + '<h2>' + esc(h.contact_title) + '</h2><p>' + inline(h.contact_text) + '</p><div class="btn-row"><a class="btn" href="/contact/">' + esc(h.contact_button) + '</a></div></div>\n' +
        '</div></section>';
    }
    return out;
  }

  function pageHead(p, extraKicker) {
    return '<section class="page-head"><div class="wrap">' + (extraKicker ? kicker(extraKicker) : '') + '<h1>' + esc(p.title) + '</h1><span class="rule"></span>\n' +
      (p.intro ? '<p class="lede">' + inline(p.intro) + '</p>' : '') + '</div></section>\n';
  }

  function whatWeDo(c) {
    var p = c['what-we-do'] || {};
    return pageHead(p) +
      '<section class="section tight"><div class="wrap"><div class="grid three">' + list(p.services).map(function (s, i) {
        return '<article><span class="n">' + (i < 9 ? '0' : '') + (i + 1) + '</span><h3>' + esc(s.title) + '</h3><p>' + inline(s.text) + '</p>' +
          (s.link_label && s.link_url ? '<a class="more" ' + linkAttrs(s.link_url) + '>' + esc(s.link_label) + '</a>' : '') + '</article>';
      }).join('') + '</div></div></section>\n' +
      '<section class="section band"><div class="wrap">' + kicker(p.process_kicker) + '<h2>' + esc(p.process_title) + '</h2>' + steps(p.steps, 'border-color:#fff') + '\n' +
      (p.process_button ? '<div class="btn-row"><a class="btn" href="/contact/">' + esc(p.process_button) + '</a></div>' : '') + '</div></section>';
  }

  function aboutUs(c) {
    var p = c['about-us'] || {};
    return pageHead(p) +
      '<section class="section tight"><div class="wrap split">\n<h2>' + esc(p.heading) + '</h2>\n<div>' + paras(p.body) + '</div>\n</div>\n' +
      '<div class="wrap"><div class="values">\n' + list(p.values).map(function (v) {
        return '<div><b>' + esc(v.title) + '</b><span>' + inline(v.text) + '</span></div>';
      }).join('\n') + '\n</div></div></section>';
  }

  function book(c) {
    var p = c.book || {}, url = safeUrl((c.global || {}).booking_url);
    var hasUrl = url !== '#';
    return pageHead(p, p.kicker) +
      (hasUrl ? '<section class="section tight"><div class="wrap">\n<div class="frame-wrap">\n' +
        '<div class="frame-fallback"><p>The booking page didn\'t load here.</p><p><a class="btn red" ' + linkAttrs(url) + '>Open the booking page</a></p></div>\n' +
        '<iframe src="' + esc(url) + '" title="Switch Studios booking" loading="lazy" allow="clipboard-write"></iframe>\n</div>\n' +
        '<p class="frame-note">Prefer full screen? <a ' + linkAttrs(url) + '>Open the booking page in a new tab</a>.</p>\n</div></section>\n' : '') +
      '<section class="section tight"><div class="wrap"><h2>' + esc(p.steps_title) + '</h2>' + steps(p.steps) +
      (p.policy ? '<div class="policy">' + paras(p.policy) + '</div>' : '') + '</div></section>';
  }

  function contact(c) {
    var p = c.contact || {}, g = c.global || {};
    var email = esc(g.email || '');
    return pageHead(p) +
      '<section class="section tight"><div class="wrap contact-grid">\n<div class="facts">\n' +
      (g.address ? '<div><h3>Visit</h3><p>' + esc(g.address) + '</p></div>\n' : '') +
      (email ? '<div><h3>Email</h3><p><a href="mailto:' + email + '">' + email + '</a></p></div>\n' : '') +
      '</div>\n' +
      '<form class="form" name="contact" method="POST" action="/contact/thanks/" data-netlify="true" netlify-honeypot="company">\n' +
      '<input type="hidden" name="form-name" value="contact">\n' +
      '<p class="hp"><label>Leave this empty <input name="company" tabindex="-1" autocomplete="off"></label></p>\n' +
      '<div class="two"><label>Full name<input name="name" required autocomplete="name"></label>\n' +
      '<label>Phone number<input name="phone" type="tel" autocomplete="tel"></label></div>\n' +
      '<label>Email address<input name="email" type="email" required autocomplete="email"></label>\n' +
      '<label>Service needed<select name="service" required><option value="">Select a service</option>' +
      list(p.form_services).map(function (o) { return '<option>' + esc(o.name) + '</option>'; }).join('') + '</select></label>\n' +
      '<label>Tell us about your project<textarea name="message" required></textarea></label>\n' +
      '<div><button class="btn red" type="submit">' + esc(p.form_button || 'Send message') + '</button></div>\n' +
      (p.form_note ? '<p class="form-note">' + esc(p.form_note) + '</p>\n' : '') +
      '</form>\n</div></section>';
  }

  function thanks(c) {
    var p = c.contact || {};
    return '<section class="page-head"><div class="wrap"><h1>' + esc(p.thanks_title) + '</h1><span class="rule"></span>\n' +
      '<p class="lede">' + inline(p.thanks_text) + '</p>\n' +
      '<div class="btn-row"><a class="btn red" href="/">Back to home</a><a class="btn ghost" href="/#work">See our work</a></div></div></section>';
  }

  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function shortDate(iso) {
    var d = new Date(iso);
    return isNaN(d) ? '' : d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
  }
  var IG_BADGE = {
    reel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5-11-6.5Z"/></svg>',
    video: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5-11-6.5Z"/></svg>',
    carousel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h11a3 3 0 0 1 3 3v11h-2V6a1 1 0 0 0-1-1H7V3Zm-1 4h9a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3Z"/></svg>'
  };
  function excerpt(s, n) {
    s = String(s || '').replace(/\s+/g, ' ').trim();
    return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s;
  }

  /* ---------- News ---------- */
  function longDate(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    try { return d.toLocaleDateString('en-GB', { timeZone: 'Africa/Lagos', day: 'numeric', month: 'long', year: 'numeric' }); }
    catch (e) { return shortDate(iso); }
  }
  function dayDate(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return '';
    try { return d.toLocaleDateString('en-GB', { timeZone: 'Africa/Lagos', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }
    catch (e) { return shortDate(iso); }
  }
  // "[photo 3]" on a line of its own places photo 3 there in an article
  var PHOTO_MARK = /^\[(?:photo|picture)\s*(\d{1,2})\]$/i;
  var PHOTO_MARKS = /\[(?:photo|picture)\s*\d{1,2}\]/gi;
  function plain(s) {
    return String(s || '').replace(PHOTO_MARKS, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*#>]/g, '').replace(/^\s*-\s+/gm, '').replace(/\s+/g, ' ').trim();
  }
  function readTime(a) {
    var words = plain(a.body).split(' ').filter(Boolean).length;
    return Math.max(1, Math.round(words / 220)) + ' min read';
  }
  function articleUrl(a) { return '/news/' + encodeURIComponent(a.slug) + '/'; }
  // search and sharing details for one article (SEO title/description fall back to headline/standfirst)
  function articleMeta(a, origin) {
    origin = origin || 'https://switchvisualsproduction.com';
    var im = list(a.images).filter(function (i) { return i && i.url; })[0];
    var title = a.seo_title || (a.title + ' | Switch News');
    var description = excerpt(a.seo_description || a.dek || plain(a.body), 160);
    var url = origin + articleUrl(a);
    var image = im ? im.url : origin + '/assets/logo-primary.png';
    var ld = { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: excerpt(a.seo_title || a.title, 110), description: description,
      datePublished: a.published_at, dateModified: a.updated_at || a.published_at, mainEntityOfPage: url,
      image: list(a.images).filter(function (i) { return i && i.url; }).map(function (i) { return i.url; }),
      author: { '@type': 'Organization', name: a.byline || 'Switch News Desk' },
      publisher: { '@type': 'Organization', name: 'Switch Visuals Production', logo: { '@type': 'ImageObject', url: origin + '/assets/logo-primary.png' } } };
    return { title: title, description: description, url: url, image: image, jsonld: JSON.stringify(ld).replace(/</g, '\\u003c') };
  }

  // Write-up formatting: paragraphs, "## Subheading", "> pull quote", "- list item", plus **bold**, *italic*, [link](url)
  function bodyBlocks(s, photo) {
    var out = [];
    String(s == null ? '' : s).replace(/\r/g, '').split(/\n\s*\n/).forEach(function (chunk) {
      chunk = chunk.replace(/^\n+|\s+$/g, '');
      if (!chunk.trim()) return;
      var pm = photo && chunk.trim().match(PHOTO_MARK);
      if (pm) { var fig = photo(Number(pm[1])); if (fig) out.push(fig); return; }
      if (/^#{2,3}\s+/.test(chunk)) { out.push('<h3 class="art-sub">' + inline(chunk.replace(/^#{2,3}\s+/, '')) + '</h3>'); return; }
      if (/^>\s?/.test(chunk)) {
        var q = chunk.split('\n').map(function (l) { return l.replace(/^>\s?/, ''); }).join(' ');
        out.push('<blockquote class="art-quote"><p>' + inline(q) + '</p></blockquote>'); return;
      }
      if (/^\s*[-•]\s+/.test(chunk)) {
        out.push('<ul class="art-list">' + chunk.split('\n').filter(function (l) { return l.trim(); }).map(function (l) {
          return '<li>' + inline(l.replace(/^\s*[-•]\s+/, '')) + '</li>';
        }).join('') + '</ul>'); return;
      }
      out.push('<p>' + inline(chunk.trim()).replace(/\n/g, '<br>') + '</p>');
    });
    return out;
  }

  function figure(im, cls, eager) {
    if (!im || !im.url) return '';
    var r = Number(im.ratio) > 0 ? Number(im.ratio) : null;
    return '<figure class="art-fig ' + (cls || '') + '"><img src="' + img(im.url) + '" alt="' + esc(im.caption || '') + '"' +
      (eager ? '' : ' loading="lazy"') + (r ? ' style="aspect-ratio:' + r.toFixed(4) + '"' : '') + '>' +
      (im.caption ? '<figcaption>' + esc(im.caption) + '</figcaption>' : '') + '</figure>';
  }

  var SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 16a3 3 0 0 0-2.4 1.2l-6.7-3.4a3 3 0 0 0 0-1.6l6.7-3.4A3 3 0 1 0 15 7l-6.7 3.4a3 3 0 1 0 0 3.2L15 17a3 3 0 1 0 3-1Z"/></svg>';

  // The newspaper-style article, used for the lead story on /news and on each article's own page
  function articleHtml(a, opts) {
    opts = opts || {};
    var imgs = list(a.images).filter(function (i) { return i && i.url; });
    var links = list(a.links).filter(function (l) { return l && l.url; });
    // Photo 1 is the cover at the top. A line "[photo N]" in the text puts photo N there
    // (photo 1 too, in which case it isn't repeated at the top). Photos not placed in the text go
    // at the end; an article with no photo lines at all spreads them through the story.
    var placed = {};
    var blocks = bodyBlocks(a.body, function (n) {
      var im = imgs[n - 1];
      if (!im || placed[n]) return '';
      placed[n] = true;
      return figure(im, 'inline');
    });
    var usesMarks = PHOTO_MARKS.test(String(a.body || '')); PHOTO_MARKS.lastIndex = 0;
    if (!usesMarks) {
      // one photo after every 3 blocks of text, in order (same spots as before for photos 2 and 3)
      for (var k = 1; k < imgs.length; k++) blocks.splice(Math.min(2 + 4 * (k - 1), blocks.length), 0, figure(imgs[k], 'inline'));
    } else {
      for (var j = 1; j < imgs.length; j++) if (!placed[j + 1]) blocks.push(figure(imgs[j], 'inline'));
    }
    var firstP = blocks.findIndex ? blocks.findIndex(function (b) { return b.indexOf('<p>') === 0; }) : 0;
    if (firstP >= 0 && blocks[firstP]) blocks[firstP] = blocks[firstP].replace('<p>', '<p class="dropcap">');
    var url = articleUrl(a);
    var H = opts.lead ? 'h2' : 'h1';
    return '<article class="art' + (opts.lead ? ' art-lead' : '') + '">' +
      '<header class="art-head">' +
        (a.kicker ? '<span class="art-kicker">' + esc(a.kicker) + '</span>' : '') +
        '<' + H + ' class="art-title">' + (opts.lead ? '<a href="' + url + '">' + esc(a.title) + '</a>' : esc(a.title)) + '</' + H + '>' +
        (a.dek ? '<p class="art-dek">' + esc(a.dek) + '</p>' : '') +
        '<div class="art-meta"><span>By <b>' + esc(a.byline || opts.byline || 'Switch News Desk') + '</b></span>' +
          '<time datetime="' + esc(a.published_at || '') + '">' + longDate(a.published_at) + '</time>' +
          '<span>' + readTime(a) + '</span>' +
          '<button type="button" class="art-share" data-share="' + esc(url) + '" data-title="' + esc(a.title) + '">' + SHARE + 'Share</button>' +
        '</div>' +
      '</header>' +
      (imgs[0] && !placed[1] ? figure(imgs[0], 'lead-fig', true) : '') +
      '<div class="art-body">' + blocks.join('\n') + '</div>' +
      (links.length ? '<aside class="art-links"><h3>Further reading</h3><ul>' + links.map(function (l) {
        return '<li><a ' + linkAttrs(l.url) + '>' + esc(l.label || l.url) + '</a></li>';
      }).join('') + '</ul></aside>' : '') +
      (opts.lead ? '<p class="art-perma"><a href="' + url + '">Open this story on its own page</a></p>' : '') +
    '</article>';
  }

  function igPosts(c) {
    var ig = c.instagram;
    return ig && Array.isArray(ig.posts) ? ig.posts.filter(function (x) { return x && x.url && x.image; }) : null;
  }

  function carousel(articles, posts, title) {
    var items = list(articles).slice(0, 3).map(function (a) { return { kind: 'a', date: a.published_at, a: a }; })
      .concat(list(posts).slice(0, 3).map(function (p) { return { kind: 'i', date: p.date, p: p }; }));
    if (!items.length) return '';
    items.sort(function (x, y) { return (Date.parse(y.date) || 0) - (Date.parse(x.date) || 0); });
    var cards = items.map(function (it) {
      if (it.kind === 'a') {
        var a = it.a, im = list(a.images).filter(function (i) { return i && i.url; })[0];
        return '<a class="car-card" href="' + articleUrl(a) + '">' +
          '<span class="car-img' + (im ? '' : ' empty') + '">' + (im ? '<img src="' + img(im.url) + '" alt="" loading="lazy">' : '<img src="/assets/logomark-white.png" alt="">') + '</span>' +
          '<span class="car-label">' + esc(a.kicker || 'Switch News') + '</span>' +
          '<span class="car-title">' + esc(a.title) + '</span>' +
          '<time>' + longDate(a.published_at) + '</time></a>';
      }
      var p = it.p, cap = excerpt(p.caption, 110);
      return '<a class="car-card ig-card" ' + linkAttrs(p.url) + ' aria-label="Instagram: ' + esc(cap || 'post') + ' (opens Instagram)">' +
        '<span class="car-img"><img src="' + img(p.image) + '" alt="' + esc(p.alt || cap || '') + '" loading="lazy"></span>' +
        '<span class="car-label"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS.instagram + '</svg>Instagram</span>' +
        '<span class="car-title car-cap">' + esc(cap || 'New post') + '</span>' +
        '<time>' + longDate(p.date) + '</time></a>';
    }).join('');
    return '<section class="section tight car-sec" aria-label="' + esc(title) + '"><div class="wrap">' +
      '<div class="car-head"><h2>' + esc(title) + '</h2><div class="car-btns">' +
        '<button type="button" class="car-btn" data-car="-1" aria-label="Previous">←</button>' +
        '<button type="button" class="car-btn" data-car="1" aria-label="Next">→</button></div></div>' +
      '<div class="car-track" tabindex="0" data-autoplay>' + cards + '</div></div></section>';
  }

  function igSection(p, posts) {
    var igUrl = safeUrl(p.instagram_url || 'https://www.instagram.com/switchvisuals_/');
    var grid;
    if (posts === null) {
      grid = '<div class="ig-grid" aria-busy="true">' + new Array(7).join('<span class="ig ig-skel"></span>') + '</div>';
    } else if (!posts.length) {
      grid = '<div class="ig-empty"><p>New posts will appear here soon.</p></div>';
    } else {
      grid = '<div class="ig-grid">' + posts.map(function (x) {
        var cap = excerpt(x.caption, 140), date = shortDate(x.date);
        var bg = /^\d{1,3},\d{1,3},\d{1,3}$/.test(x.color || '') ? ' style="background:rgb(' + x.color + ')"' : '';
        return '<a class="ig" ' + linkAttrs(x.url) + ' aria-label="' + esc((cap || 'Instagram post') + (date ? ', ' + date : '') + ' (opens Instagram)') + '"' + bg + '>' +
          '<img src="' + img(x.image) + '" alt="' + esc(x.alt || cap || 'Instagram post') + '" loading="lazy"' + (x.width && x.height ? ' width="' + Number(x.width) + '" height="' + Number(x.height) + '"' : '') + '>' +
          (IG_BADGE[x.type] ? '<span class="ig-badge">' + IG_BADGE[x.type] + '</span>' : '') +
          '<span class="ig-cap">' + (cap ? '<span>' + esc(cap) + '</span>' : '') + (date ? '<time datetime="' + esc(x.date) + '">' + date + '</time>' : '') + '</span></a>';
      }).join('') + '</div>';
    }
    return '<section class="section ig-sec" id="feed"><div class="wrap">' +
      '<div class="sec-head"><h2>' + esc(p.ig_heading || 'From Instagram') + '</h2>' +
      (p.follow_button ? '<a class="btn red ig-follow" ' + linkAttrs(igUrl) + '><svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS.instagram + '</svg>' + esc(p.follow_button) + '</a>' : '') + '</div>' +
      grid +
      (posts && posts.length && p.more_button ? '<div class="btn-row ig-more"><a class="btn ghost" ' + linkAttrs(igUrl) + '>' + esc(p.more_button) + '</a></div>' : '') +
      '</div></section>';
  }

  function masthead(p, c, asH1) {
    var tag = asH1 ? 'h1' : 'p';
    return '<section class="masthead"><div class="wrap">' +
      '<div class="mast-row"><' + tag + ' class="mast-title">' + esc(p.news_heading || 'Recent Switch News') + '</' + tag + '>' +
      '<span class="mast-date">' + (c.today ? 'Lagos · ' + dayDate(c.today) : 'Lagos') + '</span></div>' +
      (p.intro && asH1 ? '<p class="mast-intro">' + inline(p.intro) + '</p>' : '') +
      '</div></section>\n';
  }

  function news(c) {
    var p = c.updates || {}, arts = c.articles, posts = igPosts(c);
    var body;
    if (!Array.isArray(arts)) {
      body = '<section class="section tight"><div class="wrap"><div class="art-skel" aria-busy="true"><span></span><span></span><span></span><span></span></div></div></section>';
    } else if (!arts.length) {
      body = '<section class="section tight"><div class="wrap"><p class="news-empty">The first stories are on their way.</p></div></section>';
    } else {
      body = '<section class="section tight lead-sec"><div class="wrap">' + articleHtml(arts[0], { lead: true, byline: p.byline_default }) + '</div></section>';
    }
    var rest = Array.isArray(arts) ? arts.slice(1) : [];
    var older = rest.slice(3);
    return masthead(p, c, true) + body +
      carousel(rest, posts || [], p.carousel_heading || 'More from Switch') +
      (older.length ? '<section class="section tight"><div class="wrap"><h2 class="older-h">Earlier stories</h2><ul class="older">' + older.map(function (a) {
        return '<li><time>' + longDate(a.published_at) + '</time><a href="' + articleUrl(a) + '">' + esc(a.title) + '</a></li>';
      }).join('') + '</ul></div></section>' : '') +
      igSection(p, posts);
  }

  function article(c) {
    var p = c.updates || {}, a = c.article;
    var main;
    if (a === undefined) main = '<div class="art-skel" aria-busy="true"><span></span><span></span><span></span><span></span></div>';
    else if (!a) main = '<div class="news-empty"><p>This story isn\'t available. It may have been taken down.</p><a class="btn red" href="/news/">See all news</a></div>';
    else main = articleHtml(a, { byline: p.byline_default });
    var others = list(c.articles).filter(function (x) { return !a || x.slug !== a.slug; });
    return masthead(p, c, false) +
      '<section class="section tight"><div class="wrap"><a class="back-link" href="/news/">← All news</a>' + main + '</div></section>' +
      carousel(others, igPosts(c) || [], 'More from Switch');
  }

  // Privacy policy: same write-up formatting as articles; {email} and {address} fill in from Site-wide settings
  function privacy(c) {
    var p = c.privacy || {}, g = c.global || {};
    var body = String(p.body || '').replace(/\{email\}/g, g.email ? '[' + g.email + '](mailto:' + g.email + ')' : 'our email address')
      .replace(/\{address\}/g, g.address || 'our Lagos office');
    return pageHead(p) +
      '<section class="section tight"><div class="wrap"><div class="legal">' +
      (p.updated ? '<p class="legal-date">Last updated ' + esc(p.updated) + '</p>' : '') +
      bodyBlocks(body).join('\n') + '</div></div></section>';
  }

  var BODIES = { 'home': home, 'what-we-do': whatWeDo, 'about-us': aboutUs, 'book': book, 'news': news, 'article': article, 'contact': contact, 'thanks': thanks, 'privacy': privacy };

  function renderApp(page, content) {
    var g = content.global || {};
    return header(g, page) + '<main id="main">\n' + BODIES[page](content) + '</main>' + footer(g);
  }

  function seo(page, content) {
    if (page === 'article') {
      var a = content.article;
      if (a && a.title) return articleMeta(a);
      return { title: 'Switch News | Switch Visuals Production', description: 'News from Switch Visuals Production.' };
    }
    var key = page === 'thanks' ? 'contact' : page === 'news' ? 'updates' : page;
    var p = content[key] || {};
    if (page === 'thanks') return { title: 'Message sent | Switch Visuals Production', description: 'Thanks for getting in touch.' };
    if (page === 'privacy') return { title: p.seo_title || 'Privacy Policy | Switch Visuals Production', description: p.seo_description || 'How Switch Visuals Production handles personal information.' };
    return { title: p.seo_title || 'Switch Visuals Production', description: p.seo_description || '' };
  }

  var api = { PAGES: PAGES, renderApp: renderApp, seo: seo, versionOf: versionOf, esc: esc, inline: inline, safeUrl: safeUrl, PLATFORM_NAMES: PLATFORM_NAMES, articleHtml: articleHtml, plain: plain, articleMeta: articleMeta };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.SV = api;
})(typeof window !== 'undefined' ? window : this);
