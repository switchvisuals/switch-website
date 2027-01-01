(function () {
  'use strict';
  var cfg = window.SV_CONFIG, SCHEMA = window.SV_SCHEMA;
  var API = cfg.supabaseUrl, KEY = cfg.supabaseKey;
  var SESSION_KEY = 'sv-admin-session';
  var $ = function (s, r) { return (r || document).querySelector(s); };

  var state = { session: null, content: {}, saved: {}, current: 'home', previewReady: false, previewPath: null, view: 'desktop' };

  /* ---------------- utilities ---------------- */
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c != null) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function stable(v) {
    if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + stable(v[k]); }).join(',') + '}';
    return JSON.stringify(v === undefined ? null : v);
  }
  function isDirty(key) { return state.content[key] !== undefined && stable(state.content[key]) !== state.saved[key]; }
  function dirtyKeys() { return SCHEMA.map(function (p) { return p.key; }).filter(isDirty); }
  function page(key) { return SCHEMA.filter(function (p) { return p.key === key; })[0]; }
  function fmtDate(iso) {
    try { return new Date(iso).toLocaleString('en-GB', { timeZone: 'Africa/Lagos', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
    catch (e) { return iso; }
  }
  function toast(msg, kind) {
    var t = $('#toast');
    t.textContent = msg; t.className = 'toast show' + (kind ? ' ' + kind : '');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.className = 'toast'; }, kind === 'error' ? 7000 : 3500);
  }

  /* ---------------- auth ---------------- */
  function saveSession(s) {
    state.session = s;
    try { if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s)); else localStorage.removeItem(SESSION_KEY); } catch (e) {}
  }
  function sessionFrom(r) {
    return { access_token: r.access_token, refresh_token: r.refresh_token, expires_at: Math.floor(Date.now() / 1000) + (r.expires_in || 3600), email: r.user && r.user.email,
      must_change: !!(r.user && r.user.user_metadata && r.user.user_metadata.must_change) };
  }
  function authCall(grant, body) {
    return fetch(API + '/auth/v1/token?grant_type=' + grant, {
      method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    }).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok) throw new Error(j.error_description || j.msg || j.message || 'Sign-in failed');
        return j;
      });
    });
  }
  function refresh() {
    if (!state.session || !state.session.refresh_token) return Promise.reject(new Error('signed out'));
    return authCall('refresh_token', { refresh_token: state.session.refresh_token }).then(function (j) { saveSession(sessionFrom(j)); });
  }
  function ensureFresh() {
    if (!state.session) return Promise.reject(new Error('signed out'));
    if (state.session.expires_at - 90 > Date.now() / 1000) return Promise.resolve();
    return refresh();
  }
  // fetch with editor credentials; refreshes the session and retries once on 401
  function api(path, opts, retried) {
    opts = opts || {};
    return ensureFresh().then(function () {
      var headers = Object.assign({ apikey: KEY, Authorization: 'Bearer ' + state.session.access_token }, opts.headers || {});
      return fetch(API + path, Object.assign({}, opts, { headers: headers }));
    }).then(function (r) {
      if (r.status === 401 && !retried) return refresh().then(function () { return api(path, opts, true); });
      return r;
    });
  }
  function signOut() {
    if ((dirtyKeys().length || (draftDirty() && news.editingId)) && !confirm('You have unsaved changes. Sign out anyway?')) return;
    var s = state.session;
    saveSession(null);
    if (s) fetch(API + '/auth/v1/logout', { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + s.access_token } }).catch(function () {});
    location.reload();
  }

  /* ---------------- login screen ---------------- */
  function showLogin(msg) {
    $('#shell').hidden = true; $('#login').hidden = false;
    var err = $('#login-error'); err.textContent = msg || ''; err.hidden = !msg;
    setTimeout(function () { $('#login-email').focus(); }, 30);
  }
  $('#login-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = $('#login-btn'); btn.disabled = true; btn.textContent = 'Signing in…';
    $('#login-error').hidden = true;
    authCall('password', { email: $('#login-email').value.trim(), password: $('#login-password').value })
      .then(function (j) { saveSession(sessionFrom(j)); return start(); })
      .catch(function (err) {
        btn.disabled = false; btn.textContent = 'Sign in';
        var m = /invalid/i.test(err.message) ? 'That email and password don\'t match.' : err.message;
        showLogin(m === 'Failed to fetch' ? 'Couldn\'t reach the server. Check your connection and try again.' : m);
      })
      .then(function () { btn.disabled = false; btn.textContent = 'Sign in'; });
  });

  /* ---------------- start ---------------- */
  function start() {
    return api('/rest/v1/rpc/site_editor_role', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (role) {
        if (role !== 'super' && role !== 'chief' && role !== 'news') { saveSession(null); throw new Error('This account can sign in, but it isn\'t allowed to edit the website.'); }
        state.role = role;
        document.body.classList.toggle('role-news', role !== 'super');
        return api('/rest/v1/site_content?select=key,data,updated_at');
      })
      .then(function (r) { if (!r.ok) throw new Error('Couldn\'t load the website content (' + r.status + ').'); return r.json(); })
      .then(function (rows) {
        state.content = {}; state.saved = {}; state.updated = {};
        rows.forEach(function (row) { state.content[row.key] = row.data; state.saved[row.key] = stable(row.data); state.updated[row.key] = row.updated_at; });
        var missing = SCHEMA.filter(function (p) { return !state.content[p.key]; });
        if (missing.length) throw new Error('Some pages have no content yet: ' + missing.map(function (p) { return p.label; }).join(', ') + '.');
        return Promise.all([loadFeed(), loadArticles()]).then(function () {
        $('#login').hidden = true; $('#shell').hidden = false;
        $('#who').textContent = state.session.email + (state.role === 'news' ? ' (news desk)' : state.role === 'chief' ? ' (news approver)' : '');
        var fromHash = location.hash.slice(1);
        if (state.role !== 'super') open('newsdesk');
        else open(page(fromHash) || fromHash === 'newsdesk' || fromHash === 'subscribers' ? fromHash : 'home');
        if (state.session.must_change) passwordDialog(true);
        });
      })
      .catch(function (err) { showLogin(err.message); });
  }

  /* ---------------- Instagram feed (Updates page) ---------------- */
  function loadFeed() {
    return api('/rest/v1/site_instagram?select=username,posts,fetched_at,last_error,source_url&id=eq.1')
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (rows) { state.instagram = rows[0] || { posts: [] }; drawFeedStatus(); })
      .catch(function () { state.instagram = state.instagram || { posts: [] }; });
  }
  function refreshFeed(quiet) {
    var btn = $('#feed-refresh');
    if (btn) { btn.disabled = true; btn.textContent = 'Refreshing…'; }
    return api('/functions/v1/instagram-sync?force=1', { method: 'POST' })
      .then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (j) {
        return loadFeed().then(function () {
          sendPreview('#feed');
          if (j.ok && j.count != null) toast('Instagram feed updated: ' + j.count + ' posts.', 'ok');
          else if (j.ok && j.skipped) { if (!quiet) toast('Already up to date (refreshed in the last 5 minutes).'); }
          else toast('Couldn\'t refresh the feed: ' + (j.error || 'unknown error'), 'error');
        });
      })
      .catch(function () { toast('Couldn\'t reach the feed service. Try again in a minute.', 'error'); })
      .then(function () { if (btn) { btn.disabled = false; btn.textContent = 'Refresh now'; } });
  }
  function drawFeedStatus() {
    var box = $('#feed-status');
    if (!box) return;
    var ig = state.instagram || {}, n = (ig.posts || []).length, saved = state.content.updates && JSON.parse(state.saved.updates || '{}').feed_url;
    var msg;
    if (!saved) msg = 'Not connected yet. Paste your Behold feed link above and save.';
    else if (ig.last_error) msg = 'Last refresh failed: ' + ig.last_error;
    else if (!ig.fetched_at) msg = 'Connected. Posts will appear after the first refresh.';
    else msg = 'Showing ' + n + ' post' + (n === 1 ? '' : 's') + '. Last refreshed ' + fmtDate(ig.fetched_at) + '. It refreshes itself every few hours.';
    box.textContent = msg;
    box.classList.toggle('err', !!(saved && ig.last_error));
  }

  /* ---------------- navigation ---------------- */
  function renderNav() {
    var nav = $('#pages'); nav.innerHTML = '';
    var sel = $('#page-select'); sel.innerHTML = '';
    visiblePages().forEach(function (p) {
      var d = p.key === 'newsdesk' ? draftDirty() : isDirty(p.key);
      nav.appendChild(h('button', { type: 'button', class: 'nav-item' + (p.key === state.current ? ' on' : ''), 'aria-current': p.key === state.current ? 'page' : null, onclick: function () { open(p.key); } },
        [h('span', { text: navLabel(p) }), d ? h('span', { class: 'dot', title: 'Unsaved changes', 'aria-label': 'unsaved changes' }) : null]));
      sel.appendChild(h('option', { value: p.key, selected: p.key === state.current, text: navLabel(p) + (d ? ' •' : '') }));
    });
  }
  $('#page-select').addEventListener('change', function (e) { open(e.target.value); });

  function visiblePages() { return state.role === 'super' ? SCHEMA.concat([NEWSDESK, SUBSCRIBERS]) : [NEWSDESK]; }
  function open(key) {
    if (state.current === 'newsdesk' && key !== 'newsdesk' && draftDirty() && !confirm('Leave the article you\'re writing? ' + (news.editingId ? 'Your edits will be lost.' : 'Your draft is kept on this device.'))) { renderNav(); return; }
    if (state.role !== 'super') key = 'newsdesk';
    state.current = key;
    if (location.hash.slice(1) !== key) history.replaceState(null, '', '#' + key);
    renderNav();
    if (key === 'newsdesk') { if (news.mode !== 'form') news.mode = 'list'; openNewsDesk(); $('#editor').scrollTop = 0; return; }
    if (key === 'subscribers') { openSubscribers(); $('#editor').scrollTop = 0; return; }
    renderEditor();
    var p = page(key);
    $('#view-live').href = p.path;
    setPreviewPath(p.path);
    updateStatus();
    $('#editor').scrollTop = 0;
  }

  /* ---------------- editor ---------------- */
  function renderEditor() {
    var p = page(state.current), data = state.content[p.key];
    var root = $('#editor'); root.innerHTML = '';
    root.appendChild(h('div', { class: 'ed-head' }, [
      h('h1', { text: p.label }),
      h('p', { class: 'muted', text: p.note || ('Edits show in the preview as you type. Nothing goes live until you press Save.') }),
      state.updated[p.key] ? h('p', { class: 'muted small', text: 'Last saved ' + fmtDate(state.updated[p.key]) }) : null,
      h('div', { class: 'ed-actions' }, [
        h('button', { type: 'button', class: 'btn-ghost sm', onclick: openHistory }, ['Earlier versions']),
        h('a', { class: 'btn-ghost sm', href: p.path, target: '_blank', rel: 'noopener' }, ['View live page']),
        h('button', { type: 'button', class: 'btn-ghost sm', onclick: signOut }, ['Sign out'])
      ])
    ]));
    p.sections.forEach(function (sec) {
      var body = h('div', { class: 'sec-body' });
      var head = h('div', { class: 'sec-head' }, [h('h2', { text: sec.title })]);
      if (sec.toggle) {
        var tid = 't-' + sec.toggle;
        var cb = h('input', { type: 'checkbox', id: tid, role: 'switch' });
        cb.checked = data[sec.toggle] !== false;
        var syncHidden = function () { body.classList.toggle('off', !cb.checked); };
        cb.addEventListener('change', function () { data[sec.toggle] = cb.checked; syncHidden(); changed(sec); });
        head.appendChild(h('label', { class: 'switch', for: tid }, [cb, h('span', { class: 'track', 'aria-hidden': 'true' }), h('span', { text: 'Show on page' })]));
        syncHidden();
      }
      var card = h('section', { class: 'sec' }, [head, sec.hint ? h('p', { class: 'hint', text: sec.hint }) : null, body]);
      sec.fields.forEach(function (f) { body.appendChild(field(data, f, sec)); });
      card.addEventListener('focusin', function () { focusSection(sec); });
      root.appendChild(card);
    });
  }

  var fid = 0;
  function field(obj, f, sec, after) {
    var id = 'f' + (++fid);
    var label = h('label', { for: id, class: 'lbl', text: f.label + (f.required ? '' : '') });
    var hint = f.hint ? h('p', { class: 'hint', text: f.hint }) : null;
    var wrap = h('div', { class: 'field field-' + f.type });

    if (f.type === 'text' || f.type === 'url') {
      var inp = h('input', { id: id, type: 'text', inputmode: f.type === 'url' ? 'url' : null, spellcheck: f.type === 'url' ? 'false' : null, placeholder: f.type === 'url' ? 'https://' : null });
      inp.value = obj[f.k] == null ? '' : obj[f.k];
      inp.addEventListener('input', function () { obj[f.k] = inp.value; counter && counter(); changed(sec); validate(wrap, f, inp.value); });
      var counter = f.max ? countFor(inp, f.max, wrap) : null;
      wrap.append(label, inp); if (hint) wrap.append(hint); if (counter) counter();
      validate(wrap, f, inp.value);
      return wrap;
    }
    if (f.type === 'textarea' || f.type === 'rich') {
      var ta = h('textarea', { id: id, rows: f.rows || (f.type === 'rich' ? 3 : 2) });
      ta.value = obj[f.k] == null ? '' : obj[f.k];
      ta.addEventListener('input', function () { obj[f.k] = ta.value; counter2 && counter2(); changed(sec); validate(wrap, f, ta.value); });
      var counter2 = f.max ? countFor(ta, f.max, wrap) : null;
      wrap.append(label);
      if (f.type === 'rich') wrap.append(toolbar(ta));
      wrap.append(ta);
      if (hint) wrap.append(hint);
      if (f.type === 'rich' && !hint) wrap.append(h('p', { class: 'hint', text: 'Select words, then use B, I or Link.' }));
      if (counter2) counter2();
      validate(wrap, f, ta.value);
      return wrap;
    }
    if (f.type === 'select') {
      var s = h('select', { id: id });
      f.options.forEach(function (o) { s.appendChild(h('option', { value: o[0], text: o[1], selected: obj[f.k] === o[0] })); });
      s.addEventListener('change', function () { obj[f.k] = s.value; changed(sec, true); });
      wrap.append(label, s);
      return wrap;
    }
    if (f.type === 'image') return imageField(obj, f, sec, id, label, wrap, after);
    if (f.type === 'list') return listField(obj, f, sec, label, hint, wrap);
    if (f.type === 'feedstatus') {
      wrap.append(h('p', { class: 'lbl', text: f.label }), h('p', { id: 'feed-status', class: 'feed-status' }),
        h('button', { id: 'feed-refresh', type: 'button', class: 'btn-sm', onclick: function () {
          if (isDirty('updates')) { toast('Save your changes first, then refresh.'); return; }
          refreshFeed(false);
        } }, ['Refresh now']));
      setTimeout(drawFeedStatus, 0);
      return wrap;
    }
    return wrap;
  }

  function validate(wrap, f, v) {
    var bad = f.required && !String(v || '').trim();
    wrap.classList.toggle('invalid', !!bad);
    var m = wrap.querySelector('.err');
    if (bad && !m) wrap.appendChild(h('p', { class: 'err', text: 'This can\'t be empty.' }));
    if (!bad && m) m.remove();
  }
  function countFor(inp, max, wrap) {
    var c = h('span', { class: 'count' });
    wrap.appendChild(c);
    return function () { var n = inp.value.length; c.textContent = n + ' / ' + max; c.classList.toggle('over', n > max); };
  }

  function toolbar(ta) {
    function wrapSel(before, after, ph) {
      var s = ta.selectionStart, e = ta.selectionEnd, v = ta.value, sel = v.slice(s, e) || ph;
      ta.value = v.slice(0, s) + before + sel + after + v.slice(e);
      ta.focus(); ta.setSelectionRange(s + before.length, s + before.length + sel.length);
      ta.dispatchEvent(new Event('input'));
    }
    return h('div', { class: 'tb', role: 'toolbar', 'aria-label': 'Formatting' }, [
      h('button', { type: 'button', title: 'Bold', 'aria-label': 'Bold', onclick: function () { wrapSel('**', '**', 'bold text'); } }, [h('b', { text: 'B' })]),
      h('button', { type: 'button', title: 'Italic', 'aria-label': 'Italic', onclick: function () { wrapSel('*', '*', 'italic text'); } }, [h('i', { text: 'I' })]),
      h('button', { type: 'button', title: 'Link', onclick: function () {
        var url = prompt('Link address (e.g. https://… or /contact/)');
        if (url) wrapSel('[', '](' + url.trim() + ')', 'link text');
      } }, ['Link'])
    ]);
  }

  /* ---------- image field ---------- */
  function imageField(obj, f, sec, id, label, wrap, after) {
    var pic = h('img', { alt: '', class: 'thumb' });
    var empty = h('div', { class: 'thumb empty', text: 'No image' });
    var status = h('span', { class: 'muted small', 'aria-live': 'polite' });
    var file = h('input', { id: id, type: 'file', accept: 'image/jpeg,image/png,image/webp', class: 'sr' });
    var btn = h('button', { type: 'button', class: 'btn-sm', onclick: function () { file.click(); } }, ['Upload new image']);
    function show() {
      var has = !!obj[f.k];
      pic.hidden = !has; empty.hidden = has;
      if (has) pic.src = obj[f.k];
      btn.textContent = has ? 'Replace image' : 'Upload image';
    }
    file.addEventListener('change', function () {
      var fl = file.files[0]; file.value = '';
      if (!fl) return;
      if (!/^image\/(jpeg|png|webp)$/.test(fl.type)) { toast('Use a JPG, PNG or WebP image.', 'error'); return; }
      btn.disabled = true; status.textContent = 'Uploading…';
      uploadImage(fl, f.folder).then(function (res) {
        obj[f.k] = res.url;
        if (f.ratioKey) obj[f.ratioKey] = Math.round(res.ratio * 10000) / 10000;
        show(); status.textContent = f.folder === 'news' ? 'Uploaded.' : 'Uploaded. Save to publish it.';
        if (after) after();
        if (f.folder !== 'news') changed(sec, true);
      }).catch(function (err) {
        status.textContent = '';
        toast('Image upload failed: ' + err.message, 'error');
      }).then(function () { btn.disabled = false; });
    });
    show();
    wrap.append(label, h('div', { class: 'img-row' }, [pic, empty, h('div', { class: 'img-actions' }, [btn, h('span', { class: 'muted small', text: 'JPG or PNG. Large photos are resized for you.' }), status])]), file);
    return wrap;
  }

  function loadImage(fileObj) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(fileObj), im = new Image();
      im.onload = function () { res(im); };
      im.onerror = function () { rej(new Error('That file couldn\'t be read as an image.')); };
      im.src = url;
    });
  }
  function uploadImage(fileObj, folder) {
    return loadImage(fileObj).then(function (im) {
      var w = im.naturalWidth, hgt = im.naturalHeight, ratio = w / hgt;
      var max = 2400, scale = Math.min(1, max / Math.max(w, hgt));
      var keepPng = fileObj.type === 'image/png' && fileObj.size < 1500000;
      var blobP;
      if (scale === 1 && (keepPng || (fileObj.type === 'image/jpeg' && fileObj.size < 900000))) blobP = Promise.resolve(fileObj);
      else blobP = new Promise(function (res) {
        var c = document.createElement('canvas');
        c.width = Math.round(w * scale); c.height = Math.round(hgt * scale);
        var ctx = c.getContext('2d');
        if (!keepPng) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); }
        ctx.drawImage(im, 0, 0, c.width, c.height);
        c.toBlob(res, keepPng ? 'image/png' : 'image/jpeg', 0.85);
      });
      return blobP.then(function (blob) {
        var ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/webp' ? 'webp' : 'jpg';
        var base = fileObj.name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'image';
        var path = (folder || 'uploads') + '/' + Date.now().toString(36) + '-' + base + '.' + ext;
        return api('/storage/v1/object/' + cfg.bucket + '/' + path, {
          method: 'POST', headers: { 'Content-Type': blob.type, 'x-upsert': 'false', 'Cache-Control': 'max-age=31536000' }, body: blob
        }).then(function (r) {
          if (!r.ok) return r.text().then(function (t) { throw new Error(r.status === 403 ? 'this account isn\'t allowed to upload' : (t || r.status)); });
          return { url: API + '/storage/v1/object/public/' + cfg.bucket + '/' + path, ratio: ratio };
        });
      });
    });
  }

  /* ---------- list field ---------- */
  function listField(obj, f, sec, label, hint, wrap) {
    if (!Array.isArray(obj[f.k])) obj[f.k] = [];
    var arr = obj[f.k];
    var box = h('div', { class: 'list' + (f.compact ? ' compact' : '') });
    function titleOf(it, i) {
      var t = it[f.titleKey];
      if (f.titleMap) f.titleMap.forEach(function (o) { if (o[0] === t) t = o[1]; });
      return t ? String(t) : 'New ' + f.itemName;
    }
    function draw(focusIndex) {
      box.innerHTML = '';
      arr.forEach(function (it, i) {
        var titleEl = h('span', { class: 'it-title', text: titleOf(it, i) });
        var thumb = f.thumbKey ? h('img', { class: 'it-thumb', src: it[f.thumbKey] || null, alt: '', hidden: !it[f.thumbKey] }) : null;
        var tools = h('div', { class: 'it-tools' }, [
          h('button', { type: 'button', class: 'icon', title: 'Move up', 'aria-label': 'Move ' + titleOf(it) + ' up', disabled: i === 0, onclick: function () { move(i, -1); } }, ['↑']),
          h('button', { type: 'button', class: 'icon', title: 'Move down', 'aria-label': 'Move ' + titleOf(it) + ' down', disabled: i === arr.length - 1, onclick: function () { move(i, 1); } }, ['↓']),
          h('button', { type: 'button', class: 'icon del', title: 'Remove', 'aria-label': 'Remove ' + titleOf(it), onclick: function () {
            if (!confirm('Remove "' + titleOf(it) + '"? You can undo by not saving, or from Earlier versions.')) return;
            arr.splice(i, 1); draw(); changed(sec, true);
          } }, ['✕'])
        ]);
        var bodyEl = h('div', { class: 'it-body' });
        f.item.forEach(function (sf) {
          var fe = field(it, sf, sec, function () { if (thumb && it[f.thumbKey]) { thumb.src = it[f.thumbKey]; thumb.hidden = false; } });
          if (sf.k === f.titleKey) {
            fe.addEventListener('input', function () { titleEl.textContent = titleOf(it); });
            fe.addEventListener('change', function () { titleEl.textContent = titleOf(it); });
          }
          bodyEl.appendChild(fe);
        });
        var item = h('div', { class: 'it' }, [h('div', { class: 'it-head' }, [h('span', { class: 'it-n', text: String(i + 1) }), thumb, titleEl, tools]), bodyEl]);
        box.appendChild(item);
        if (focusIndex === i) setTimeout(function () { var x = item.querySelector('input,textarea,select,button.btn-sm'); if (x) x.focus(); item.scrollIntoView({ block: 'nearest' }); }, 0);
      });
    }
    function move(i, d) {
      var t = arr[i]; arr[i] = arr[i + d]; arr[i + d] = t;
      draw(); changed(sec, true);
    }
    var add = h('button', { type: 'button', class: 'btn-add', onclick: function () { arr.push(clone(f.blank)); draw(arr.length - 1); changed(sec, true); } }, ['+ Add ' + f.itemName]);
    draw();
    wrap.append(label); if (hint) wrap.append(hint); wrap.append(box, add);
    return wrap;
  }

  /* ---------------- change tracking + preview ---------------- */
  var pending = null;
  function changed(sec, now) {
    renderNavDots();
    updateStatus();
    clearTimeout(pending);
    pending = setTimeout(function () { sendPreview(sec && sec.anchor); }, now ? 0 : 200);
  }
  function renderNavDots() {
    var dirty = dirtyKeys();
    var vp = visiblePages();
    document.querySelectorAll('#pages .nav-item').forEach(function (b, i) {
      var k = vp[i].key, has = k === 'newsdesk' ? draftDirty() : dirty.indexOf(k) >= 0, dot = b.querySelector('.dot');
      if (has && !dot) b.appendChild(h('span', { class: 'dot', title: 'Unsaved changes', 'aria-label': 'unsaved changes' }));
      if (!has && dot) dot.remove();
    });
    Array.prototype.forEach.call($('#page-select').options, function (o, i) { var k = vp[i].key; o.textContent = navLabel(vp[i]) + ((k === 'newsdesk' ? draftDirty() : dirty.indexOf(k) >= 0) ? ' •' : ''); });
  }
  function updateStatus() {
    var d = dirtyKeys();
    var save = $('#save');
    save.disabled = !d.length;
    $('#status').textContent = d.length ? (d.length === 1 ? 'Unsaved changes on ' + page(d[0]).label : 'Unsaved changes on ' + d.length + ' pages') : draftDirty() ? 'Article not published yet' : 'All changes saved';
    $('#status').classList.toggle('dirty', !!d.length || draftDirty());
    $('#discard').hidden = !d.length;
    save.hidden = state.role !== 'super';
    $('#history-btn').hidden = state.current === 'newsdesk' || state.current === 'subscribers';
  }

  function setPreviewPath(path) {
    if (state.previewPath === path) { sendPreview(); return; }
    state.previewPath = path; state.previewReady = false;
    $('#preview-frame').src = path + '?sv-preview=1';
  }
  var lastAnchor = null;
  function focusSection(sec) {
    if (sec.previewPath && sec.previewPath !== state.previewPath) { setPreviewPath(sec.previewPath); lastAnchor = null; return; }
    if (state.current === 'newsdesk' || state.current === 'subscribers') return;
    if (!sec.previewPath && state.previewPath !== page(state.current).path) { setPreviewPath(page(state.current).path); lastAnchor = null; return; }
    if (sec.anchor && sec.anchor !== lastAnchor) { lastAnchor = sec.anchor; sendPreview(sec.anchor); }
  }
  function sendPreview(anchor) {
    var fr = $('#preview-frame');
    if (!state.previewReady || !fr.contentWindow) return;
    var content = Object.assign({}, state.content, { instagram: state.instagram || { posts: [] }, articles: previewArticles(), today: lagosToday() });
    if (state.previewPath === '/news/article/') { content.article = previewArticle(); if (content.article) content.articles = content.articles.filter(function (a) { return a.slug !== content.article.slug; }); }
    fr.contentWindow.postMessage({ type: 'sv-preview', content: content, scrollTo: anchor || null }, location.origin);
  }
  window.addEventListener('message', function (e) {
    if (e.origin !== location.origin || !e.data || e.data.type !== 'sv-ready') return;
    state.previewReady = true; sendPreview(lastAnchor);
  });

  /* ---------------- save / discard ---------------- */
  function problems() {
    var out = [];
    dirtyKeys().forEach(function (k) {
      page(k).sections.forEach(function (sec) {
        (function walk(obj, fields) {
          fields.forEach(function (f) {
            if (f.required && !String(obj[f.k] || '').trim()) out.push(page(k).label + ': ' + f.label);
            if (f.type === 'list') (obj[f.k] || []).forEach(function (it) { walk(it, f.item); });
          });
        })(state.content[k], sec.fields);
      });
    });
    return out;
  }
  function save() {
    var keys = dirtyKeys();
    if (!keys.length) return;
    var probs = problems();
    if (probs.length) { toast('Fill in before saving: ' + probs.slice(0, 3).join('; ') + (probs.length > 3 ? '…' : ''), 'error'); return; }
    var btn = $('#save'); btn.disabled = true; btn.textContent = 'Saving…';
    var rows = keys.map(function (k) { return { key: k, data: state.content[k] }; });
    api('/rest/v1/site_content?on_conflict=key', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify(rows)
    }).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (j) {
        if (!r.ok || !Array.isArray(j) || j.length !== rows.length) {
          throw new Error(r.status === 401 || r.status === 403 ? 'Your account isn\'t allowed to save.' : (j && j.message) || ('Server said ' + r.status));
        }
        var oldFeed = state.saved.updates ? JSON.parse(state.saved.updates).feed_url : '';
        j.forEach(function (row) { state.saved[row.key] = stable(row.data); state.updated[row.key] = row.updated_at; });
        var newFeed = state.saved.updates ? JSON.parse(state.saved.updates).feed_url : '';
        if (newFeed && newFeed !== oldFeed) setTimeout(function () { refreshFeed(true); }, 300);
        drawFeedStatus();
      });
    }).then(function () {
      try { localStorage.removeItem('sv-content-v1'); } catch (e) {}
      renderNavDots(); updateStatus();
      var lastSaved = document.querySelector('.ed-head .small');
      if (lastSaved) lastSaved.textContent = 'Last saved ' + fmtDate(state.updated[state.current] || new Date().toISOString());
      toast('Saved. It\'s live on the website now.', 'ok');
    }).catch(function (err) {
      toast('Not saved: ' + (err.message === 'signed out' ? 'you were signed out. Sign in again in a new tab, then save here.' : err.message), 'error');
    }).then(function () { btn.textContent = 'Save changes'; updateStatus(); });
  }
  $('#save').addEventListener('click', save);
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if (!$('#shell').hidden) save(); }
  });
  $('#discard').addEventListener('click', function () {
    var d = dirtyKeys();
    if (!d.length || !confirm('Throw away unsaved changes on ' + d.map(function (k) { return page(k).label; }).join(', ') + '?')) return;
    d.forEach(function (k) { state.content[k] = JSON.parse(state.saved[k]); });
    open(state.current); sendPreview();
  });
  window.addEventListener('beforeunload', function (e) { if (dirtyKeys().length || (draftDirty() && news.editingId)) { e.preventDefault(); e.returnValue = ''; } });
  $('#signout').addEventListener('click', signOut);

  /* ---------------- history ---------------- */
  function openHistory() {
    var key = state.current, list = $('#history-list');
    $('#history-title').textContent = 'Earlier versions: ' + page(key).label;
    list.innerHTML = '<p class="muted">Loading…</p>';
    $('#history').hidden = false; $('#history-close').focus();
    api('/rest/v1/site_content_history?select=id,saved_at,data&key=eq.' + encodeURIComponent(key) + '&order=saved_at.desc&limit=30')
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (rows) {
        list.innerHTML = '';
        if (!rows.length) { list.appendChild(h('p', { class: 'muted', text: 'No earlier versions yet. Each time you save, the version before it is kept here.' })); return; }
        rows.forEach(function (row) {
          list.appendChild(h('div', { class: 'hist' }, [
            h('span', { text: 'Saved ' + fmtDate(row.saved_at) }),
            h('button', { type: 'button', class: 'btn-sm', onclick: function () {
              if (isDirty(key) && !confirm('This replaces your unsaved changes on ' + page(key).label + '. Continue?')) return;
              state.content[key] = clone(row.data);
              $('#history').hidden = true;
              open(key); sendPreview();
              toast('Loaded the version from ' + fmtDate(row.saved_at) + '. Check the preview, then Save to put it live.');
            } }, ['Load this version'])
          ]));
        });
      })
      .catch(function () { list.innerHTML = ''; list.appendChild(h('p', { class: 'err', text: 'Couldn\'t load earlier versions.' })); });
  }
  $('#history-btn').addEventListener('click', openHistory);
  $('#history-close').addEventListener('click', function () { $('#history').hidden = true; });
  $('#history').addEventListener('click', function (e) { if (e.target.id === 'history') $('#history').hidden = true; });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') $('#history').hidden = true; });

  /* ---------------- preview controls ---------------- */
  document.querySelectorAll('[data-view]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.view = b.getAttribute('data-view');
      document.querySelectorAll('[data-view]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      $('#preview-stage').className = 'stage ' + state.view;
    });
  });
  document.querySelectorAll('[data-pane]').forEach(function (b) {
    b.addEventListener('click', function () {
      var pane = b.getAttribute('data-pane');
      document.querySelectorAll('[data-pane]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      $('#shell').setAttribute('data-pane', pane);
      if (pane === 'preview') sendPreview();
    });
  });

  /* ================= Newsletter subscribers (super admin) ================= */
  var SUBSCRIBERS = { key: 'subscribers', label: 'Subscribers', path: '/' };
  var subs = { list: null, error: '' };
  function loadSubscribers() {
    return api('/rest/v1/site_subscribers?select=id,email,source,created_at&order=created_at.desc')
      .then(function (r) { if (!r.ok) throw new Error('Could not load subscribers (' + r.status + ').'); return r.json(); })
      .then(function (rows) { subs.list = rows; subs.error = ''; })
      .catch(function (e) { subs.error = e.message || 'Could not load subscribers.'; });
  }
  function openSubscribers() {
    setPreviewPath('/');
    $('#view-live').href = '/';
    updateStatus();
    if (!subs.list) { renderSubscribers(); loadSubscribers().then(function () { if (state.current === 'subscribers') renderSubscribers(); }); return; }
    renderSubscribers();
  }
  function csvCell(v) {
    v = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(v)) v = "'" + v;
    return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  }
  function downloadSubscribers() {
    var rows = [['Email', 'Signed up', 'Signed up on page']].concat((subs.list || []).map(function (r) { return [r.email, fmtDate(r.created_at), r.source || '']; }));
    var blob = new Blob(['\ufeff' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var a = h('a', { href: URL.createObjectURL(blob), download: 'switch-subscribers-' + new Date().toISOString().slice(0, 10) + '.csv' });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }
  function removeSubscriber(r) {
    if (!confirm('Remove ' + r.email + ' from the mailing list? Do this when someone asks to unsubscribe. It can\'t be undone.')) return;
    api('/rest/v1/site_subscribers?id=eq.' + encodeURIComponent(r.id), { method: 'DELETE', headers: { Prefer: 'return=representation' } })
      .then(function (res) { if (!res.ok) throw new Error(); return res.json(); })
      .then(function (gone) {
        if (!gone.length) throw new Error();
        subs.list = subs.list.filter(function (x) { return x.id !== r.id; });
        toast(r.email + ' removed.'); renderSubscribers();
      })
      .catch(function () { toast('Couldn\'t remove ' + r.email + '. Try again.', 'error'); });
  }
  function renderSubscribers() {
    var root = $('#editor'); root.innerHTML = '';
    var list = subs.list || [];
    root.appendChild(h('div', { class: 'ed-head' }, [
      h('h1', { text: 'Subscribers' }),
      h('p', { class: 'muted', text: 'People who signed up with the "' + ((state.content.global || {}).newsletter_heading || 'newsletter') + '" box in the footer. Download the list to import into your email tool. Change the box\'s wording under Site-wide.' }),
      h('div', { class: 'nd-actions' }, [
        h('button', { type: 'button', class: 'btn-primary', disabled: !list.length, onclick: downloadSubscribers }, ['Download list (CSV)']),
        h('button', { type: 'button', class: 'btn-ghost sm dark', onclick: function () { subs.list = null; openSubscribers(); } }, ['Refresh'])
      ])
    ]));
    var box = h('section', { class: 'sec' }, [h('div', { class: 'sec-head' }, [h('h2', { text: subs.list ? 'Mailing list (' + list.length + ')' : 'Mailing list' })])]);
    if (subs.error) box.appendChild(h('p', { class: 'muted err-text', text: subs.error }));
    else if (!subs.list) box.appendChild(h('p', { class: 'muted', text: 'Loading…' }));
    else if (!list.length) box.appendChild(h('p', { class: 'muted', text: 'No one has signed up yet.' }));
    list.forEach(function (r) {
      box.appendChild(h('div', { class: 'sub-row' }, [
        h('div', { class: 'nd-info' }, [h('b', { text: r.email }), h('span', { class: 'muted small', text: fmtDate(r.created_at) + (r.source ? ' · on ' + r.source : '') })]),
        h('button', { type: 'button', class: 'btn-sm danger', onclick: function () { removeSubscriber(r); } }, ['Remove'])
      ]));
    });
    root.appendChild(box);
  }

  /* ================= News desk ================= */
  var NEWSDESK = { key: 'newsdesk', label: 'News desk', path: '/news/' };
  var news = { list: [], mode: 'list', draft: null, editingId: null, savedDraft: null, busy: false };
  var DRAFT_KEY = 'sv-news-draft';

  var MAX_PHOTOS = 10;
  var MARK_RE = /^\[(?:photo|picture)\s*(\d{1,2})\]$/gim;
  function photoLine(n) { return '[photo ' + n + ']'; }
  // renumber "[photo N]" lines after photos are removed or reordered; map(n) returns the new number or 0 to drop the line
  function renumberMarks(body, map) {
    return String(body || '').replace(MARK_RE, function (m, n) { var k = map(Number(n)); return k ? photoLine(k) : '\u0000'; })
      .replace(/\n*\u0000\n*/g, '\n\n').replace(/^\n+/, '').replace(/\n{3,}/g, '\n\n');
  }
  function placedPhotos(body) {
    var on = {}; String(body || '').replace(MARK_RE, function (m, n) { on[Number(n)] = true; return m; }); return on;
  }
  // put "[photo n]" after the paragraph the cursor is in (so text is never split)
  function insertPhotoMark(n) {
    var ta = news.bodyTa, d = news.draft; if (!ta || !d) return;
    var v = ta.value, at = news.bodyCaret != null ? Math.min(news.bodyCaret, v.length) : v.length;
    var end = v.indexOf('\n\n', at); if (end < 0) end = v.length;
    var before = v.slice(0, end).replace(/\s+$/, ''), after = v.slice(end).replace(/^\s+/, '');
    var line = photoLine(n);
    ta.value = (before ? before + '\n\n' : '') + line + (after ? '\n\n' + after : '');
    var pos = (before ? before.length + 2 : 0) + line.length;
    ta.focus(); ta.setSelectionRange(pos, pos); news.bodyCaret = pos;
    ta.dispatchEvent(new Event('input'));
    toast('Photo ' + n + ' placed in the text. Move the ' + line + ' line to move the photo.', 'ok');
  }

  function blankDraft() {
    return { kicker: '', title: '', dek: '', byline: '', body: '', seo_title: '', seo_description: '', when: 'now', publish_local: '',
      images: [],
      links: [{ label: '', url: '' }, { label: '', url: '' }, { label: '', url: '' }] };
  }
  function draftFrom(a, usePending) {
    var d = blankDraft(), pend = usePending && a.pending ? a.pending : null, src = pend ? pend.content : a;
    ['kicker', 'title', 'dek', 'byline', 'body', 'seo_title', 'seo_description'].forEach(function (k) { d[k] = src[k] || ''; });
    var st = stateOf(a), t = null;
    if (st === 'scheduled') t = (pend && pend.publish_at) || a.published_at;
    if (st === 'review' || st === 'returned') t = a.requested_publish_at;
    if (t) { d.when = 'schedule'; d.publish_local = toLocalInput(t); }
    d.images = (src.images || []).filter(function (im) { return im && im.url; }).slice(0, MAX_PHOTOS)
      .map(function (im) { return { url: im.url, caption: im.caption || '', ratio: im.ratio || null }; });
    (src.links || []).slice(0, 3).forEach(function (l, i) { d.links[i] = { label: l.label || '', url: l.url || '' }; });
    return d;
  }
  function payload(d) {
    return { kicker: d.kicker.trim(), title: d.title.trim(), dek: d.dek.trim(), byline: d.byline.trim(), body: d.body,
      seo_title: (d.seo_title || '').trim(), seo_description: (d.seo_description || '').trim(),
      images: d.images.filter(function (i) { return i.url; }),
      links: d.links.filter(function (l) { return l.url.trim(); }).map(function (l) { return { label: l.label.trim(), url: l.url.trim() }; }) };
  }
  function draftDirty() { return news.mode === 'form' && news.draft && stable(news.draft) !== news.savedDraft; }
  // can approve, send back and delete News desk articles (KG and news approvers)
  function isSuper() { return state.role === 'super' || state.role === 'chief'; }
  function stateOf(a) {
    if (a.status === 'hidden' || a.status === 'review' || a.status === 'returned') return a.status;
    return Date.parse(a.published_at) > Date.now() ? 'scheduled' : 'live';
  }
  function isApproved(a) { var st = stateOf(a); return st === 'live' || st === 'scheduled'; }
  // waiting for the super admin: a new article, or changes to an approved one
  function waiting(a) { return stateOf(a) === 'review' || (isApproved(a) && !!a.pending); }
  function navLabel(p) {
    if (p.key !== 'newsdesk' || !isSuper()) return p.label;
    var n = (news.list || []).filter(waiting).length;
    return n ? p.label + ' (' + n + ' to approve)' : p.label;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  // <input type=datetime-local> works in the device's own time (Lagos for the team)
  function toLocalInput(iso) {
    var d = new Date(iso); if (isNaN(d)) return '';
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function whenText(iso) {
    try { return new Date(iso).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
    catch (e) { return iso; }
  }

  function loadArticles() {
    function get(path) { return api(path).then(function (r) { return r.ok ? r.json() : []; }); }
    return Promise.all([get('/rest/v1/site_articles?select=*&order=published_at.desc'), get('/rest/v1/site_article_pending?select=*')])
      .then(function (res) {
        var pend = {}; (res[1] || []).forEach(function (x) { pend[x.article_id] = x; });
        news.list = (res[0] || []).map(function (a) { a.pending = pend[a.id] || null; return a; });
        if (state.role) renderNav();
      })
      .catch(function () { news.list = news.list || []; });
  }
  function rpc(name, body) {
    return api('/rest/v1/rpc/' + name, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) {
        return r.json().catch(function () { return null; }).then(function (j) {
          if (!r.ok) throw new Error((j && (j.message || j.hint)) || ('Server said ' + r.status));
          return j;
        });
      });
  }
  function articlePath(a) { return '/news/' + a.slug + '/'; }

  function openNewsDesk(mode) {
    if (mode) news.mode = mode;
    var root = $('#editor'); root.innerHTML = '';
    if (news.mode === 'form') renderArticleForm(root); else renderArticleList(root);
    setPreviewPath(news.mode === 'form' ? '/news/article/' : '/news/');
    $('#view-live').href = '/news/';
    updateStatus();
  }

  function renderArticleList(root) {
    var by = function (st) { return news.list.filter(function (a) { return stateOf(a) === st; }); };
    var live = by('live'), hidden = by('hidden'), returned = by('returned');
    var sched = by('scheduled').sort(function (x, y) { return Date.parse(x.published_at) - Date.parse(y.published_at); });
    var waitingList = news.list.filter(waiting).sort(function (x, y) { return Date.parse(x.submitted_at || (x.pending && x.pending.at) || 0) - Date.parse(y.submitted_at || (y.pending && y.pending.at) || 0); });
    root.appendChild(h('div', { class: 'ed-head' }, [
      h('h1', { text: 'News desk' }),
      h('p', { class: 'muted', text: isSuper()
        ? 'Articles from writers wait here for your approval before they go on the website. Your own articles publish straight away. The newest live article leads the News page; the next three go in the carousel.'
        : 'Write articles and submit them for review. KG or Tolu approves them before they go on the website, and also approves any changes to published articles. You can hide an article to take it off the website.' }),
      h('div', { class: 'nd-actions' }, [
        h('button', { type: 'button', class: 'btn-primary', onclick: function () { startArticle(null); } }, ['+ Write a new article']),
        h('a', { class: 'btn-ghost sm dark', href: '/news/', target: '_blank', rel: 'noopener' }, ['View News page'])
      ]),
      h('div', { class: 'ed-actions' }, [h('button', { type: 'button', class: 'btn-ghost sm', onclick: function () { passwordDialog(false); } }, ['Change password']), h('button', { type: 'button', class: 'btn-ghost sm', onclick: signOut }, ['Sign out'])])
    ]));
    if (isSuper()) {
      root.appendChild(listBlock('Waiting for your approval', waitingList, 'Nothing waiting. You\'re all caught up.', 'wait'));
      if (returned.length) root.appendChild(listBlock('Sent back to the writer', returned, ''));
    } else {
      if (returned.length) root.appendChild(listBlock('Sent back to you: please make the changes and resubmit', returned, ''));
      var mine = by('review');
      if (mine.length) root.appendChild(listBlock('Waiting for approval', mine, ''));
    }
    if (sched.length) root.appendChild(listBlock('Scheduled', sched, ''));
    root.appendChild(listBlock('Live on the website', live, 'No articles yet. Write the first one.'));
    if (hidden.length || isSuper()) root.appendChild(listBlock(isSuper() ? 'Hidden, waiting for you to delete or bring back' : 'Hidden, waiting for deletion', hidden, 'Nothing hidden.'));
  }

  var BADGES = { live: ['live', 'Live'], scheduled: ['sched', 'Scheduled'], hidden: ['hid', 'Hidden'], review: ['rev', 'Waiting for approval'], returned: ['ret', 'Sent back'] };
  function listBlock(title, rows, emptyText, kind) {
    var box = h('section', { class: 'sec' }, [h('div', { class: 'sec-head' }, [h('h2', { text: title + ' (' + rows.length + ')' })])]);
    if (!rows.length) { box.appendChild(h('p', { class: 'muted', text: emptyText })); return box; }
    rows.forEach(function (a) {
      var im = (a.images || [])[0];
      var acts = [], st = stateOf(a), sup = isSuper();
      var btn = function (label, fn, cls) { acts.push(h('button', { type: 'button', class: 'btn-sm' + (cls ? ' ' + cls : ''), onclick: fn }, [label])); };
      if (kind === 'wait') {
        btn(st === 'review' ? 'Review' : 'Review changes', function () { startArticle(a, true); }, 'go');
        if (st !== 'review') acts.push(h('a', { class: 'btn-sm', href: articlePath(a), target: '_blank', rel: 'noopener' }, ['View live version']));
      } else if (st === 'review' || st === 'returned') {
        if (sup) btn('Review', function () { startArticle(a, true); });
        else btn(st === 'returned' ? 'Make changes' : 'Edit', function () { startArticle(a); });
        btn(sup ? 'Hide' : 'Withdraw', function () { act('hide', a); }, 'warn');
      } else if (st === 'live') {
        acts.push(h('a', { class: 'btn-sm', href: articlePath(a), target: '_blank', rel: 'noopener' }, ['View']));
        btn(!sup && a.pending ? 'Edit your changes' : 'Edit', function () { startArticle(a); });
        btn('Hide', function () { act('hide', a); }, 'warn');
      } else if (st === 'scheduled') {
        btn(!sup && a.pending ? 'Edit your changes' : 'Edit or reschedule', function () { startArticle(a); });
        if (sup) btn('Publish now', function () { act('publishnow', a); });
        btn('Hide', function () { act('hide', a); }, 'warn');
      } else if (sup) {
        btn('Bring back', function () { act('unhide', a); });
        btn('Delete for good', function () { act('delete', a); }, 'danger');
      }
      var when = st === 'scheduled' ? 'Goes live ' + whenText(a.published_at)
        : (st === 'review' || st === 'returned') ? 'Sent ' + fmtDate(a.submitted_at || a.created_at) + (a.requested_publish_at ? ' · asks to go live ' + whenText(a.requested_publish_at) : '')
        : fmtDate(a.published_at);
      var info = [
        h('b', { text: a.pending && (kind === 'wait' || !sup) ? (a.pending.content.title || a.title) : a.title }),
        h('span', { class: 'muted small', text: when + (a.created_by_email ? ' · by ' + a.created_by_email : '') +
          (a.status === 'hidden' && a.hidden_by_email ? ' · hidden by ' + a.hidden_by_email : '') }),
        h('span', { class: 'badges' }, [
          h('span', { class: 'badge ' + BADGES[st][0], text: BADGES[st][1] }),
          a.pending && isApproved(a) ? h('span', { class: 'badge rev', text: 'Changes waiting for approval' + (sup && a.pending.by_email ? ' · from ' + a.pending.by_email : '') }) : null
        ])
      ];
      if (a.review_note && (st === 'returned' || isApproved(a))) {
        var noteKids = [h('b', { text: st === 'returned' ? 'Note from the editor: ' : 'Changes not approved: ' }), document.createTextNode(a.review_note)];
        if (isApproved(a) && !sup) noteKids.push(h('button', { type: 'button', class: 'link', onclick: function () { dismissNote(a); } }, ['Dismiss']));
        info.push(h('p', { class: 'nd-note' }, noteKids));
      }
      box.appendChild(h('div', { class: 'nd-row' }, [
        im ? h('img', { class: 'nd-thumb', src: im.url, alt: '' }) : h('span', { class: 'nd-thumb empty' }),
        h('div', { class: 'nd-info' }, info),
        h('div', { class: 'nd-btns' }, acts)
      ]));
    });
    return box;
  }
  function dismissNote(a) {
    rpc('news_dismiss_note', { p_id: a.id }).then(loadArticles).then(function () { openNewsDesk('list'); })
      .catch(function (err) { toast('Couldn\'t do that: ' + err.message, 'error'); });
  }

  function act(kind, a) {
    if (kind === 'publishnow') {
      if (!confirm('Publish "' + a.title + '" now instead of ' + whenText(a.published_at) + '?')) return;
      var p = Object.assign(payload(draftFrom(a)), { publish_at: new Date().toISOString() });
      rpc('news_update', { p_id: a.id, p: p }).then(function () { toast('Published. It\'s live now.', 'ok'); return loadArticles(); })
        .then(function () { openNewsDesk('list'); sendPreview(); })
        .catch(function (err) { toast('Couldn\'t do that: ' + err.message, 'error'); });
      return;
    }
    var q = {
      hide: (stateOf(a) === 'review' || stateOf(a) === 'returned')
        ? (isSuper() ? 'Hide "' + a.title + '"? It won\'t be published. You can bring it back or delete it later.' : 'Withdraw "' + a.title + '"? It won\'t be published, and KG or Tolu can delete it.')
        : 'Hide "' + a.title + '"?\n\nIt comes off the website straight away. ' + (isSuper() ? 'You can bring it back or delete it later.' : 'Only KG or Tolu can delete it for good or bring it back.'),
      unhide: 'Put "' + a.title + '" back on the website?',
      'delete': 'Delete "' + a.title + '" for good?\n\nThis can\'t be undone.'
    }[kind];
    if (!confirm(q)) return;
    rpc('news_' + kind, { p_id: a.id }).then(function () {
      toast({ hide: 'Hidden. It\'s off the website.', unhide: a.approved_at ? 'It\'s back on the website.' : 'Brought back. It\'s waiting for your approval again.', 'delete': 'Deleted for good.' }[kind], 'ok');
      return loadArticles();
    }).then(function () { openNewsDesk('list'); sendPreview(); })
      .catch(function (err) { toast('Couldn\'t do that: ' + err.message, 'error'); });
  }

  function startArticle(a, review) {
    news.editingId = a ? a.id : null;
    news.reviewing = !!(a && review && isSuper());
    news.bodyCaret = null;
    if (a) news.draft = draftFrom(a, !!a.pending && (news.reviewing || !isSuper()));
    else {
      var saved = null;
      try { saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); } catch (e) {}
      news.draft = saved && saved.title !== undefined ? saved : blankDraft();
      if (saved && (saved.title || saved.body)) setTimeout(function () { toast('Picked up your unpublished draft.'); }, 50);
    }
    news.savedDraft = a ? stable(news.draft) : stable(blankDraft());
    news.editing = a || null;
    openNewsDesk('form');
    $('#editor').scrollTop = 0;
  }

  function draftChanged(now) {
    if (news.snippet) news.snippet();
    if (!news.editingId) { try { localStorage.setItem(DRAFT_KEY, JSON.stringify(news.draft)); } catch (e) {} }
    renderNavDots(); updateStatus();
    clearTimeout(pending);
    pending = setTimeout(function () { sendPreview(); }, now ? 0 : 200);
  }

  function renderArticleForm(root) {
    var d = news.draft, sec = { anchor: null };
    var editing = !!news.editingId;
    root.appendChild(h('div', { class: 'ed-head' }, [
      h('button', { type: 'button', class: 'link', onclick: function () {
        if (draftDirty() && editing && !confirm('Leave without saving your edits?')) return;
        news.draft = null; openNewsDesk('list');
      } }, ['← All articles']),
      h('h1', { text: formTitle() }),
      h('p', { class: 'muted', text: formIntro() }),
      news.editing && news.editing.review_note && (stateOf(news.editing) === 'returned' || isApproved(news.editing))
        ? h('p', { class: 'nd-note' }, [h('b', { text: stateOf(news.editing) === 'returned' ? 'Note from the editor: ' : 'Last changes not approved: ' }), document.createTextNode(news.editing.review_note)]) : null
    ]));
    function section(title, hint, fields) {
      var body = h('div', { class: 'sec-body' });
      fields.forEach(function (x) { body.appendChild(x); });
      return h('section', { class: 'sec' }, [h('div', { class: 'sec-head' }, [h('h2', { text: title })]), hint ? h('p', { class: 'hint', text: hint }) : null, body]);
    }
    function txt(obj, k, label, opts) {
      opts = opts || {};
      var id = 'n' + (++fid);
      var el = opts.rows ? h('textarea', { id: id, rows: opts.rows }) : h('input', { id: id, type: 'text', placeholder: opts.placeholder || null, inputmode: opts.url ? 'url' : null, spellcheck: opts.url ? 'false' : null });
      el.value = obj[k] || '';
      if (opts.max) el.maxLength = opts.max;
      var wrap = h('div', { class: 'field' + (opts.big ? ' field-big' : '') });
      el.addEventListener('input', function () { obj[k] = el.value; validate(wrap, { required: opts.required }, el.value); draftChanged(); });
      wrap.append(h('label', { for: id, class: 'lbl', text: label }));
      if (opts.toolbar) {
        news.bodyTa = el;
        ['keyup', 'click', 'select', 'input'].forEach(function (ev) { el.addEventListener(ev, function () { news.bodyCaret = el.selectionEnd; }); });
        wrap.append(articleToolbar(el));
      }
      wrap.append(el);
      if (opts.hint) wrap.append(h('p', { class: 'hint', text: opts.hint }));
      if (opts.required) validate(wrap, { required: true }, el.value);
      return wrap;
    }
    root.appendChild(section('Headline', null, [
      txt(d, 'kicker', 'Small red label above the headline (optional)', { placeholder: 'e.g. Premiere, Announcement', max: 60 }),
      txt(d, 'title', 'Headline', { required: true, max: 200, big: true }),
      txt(d, 'dek', 'Standfirst: one or two sentences under the headline (optional)', { rows: 2, max: 400 }),
      txt(d, 'byline', 'Byline (optional)', { placeholder: (state.content.updates || {}).byline_default || 'Switch News Desk', max: 120 })
    ]));
    root.appendChild(section('Write-up', 'Leave an empty line between paragraphs. The first letter of the story becomes a large drop cap.', [
      txt(d, 'body', 'Article text', { rows: 16, required: true, toolbar: true, max: 40000,
        hint: 'Buttons: B bold · I italic · Link · Subheading · Quote (a large pull quote) · List · Photo (puts a photo after the paragraph you\'re in).' })
    ]));
    var onPage = placedPhotos(d.body);
    function redraw() { openNewsDesk('form'); draftChanged(true); }
    function move(i, dir) {
      var j = i + dir; if (j < 0 || j >= d.images.length) return;
      var t = d.images[i]; d.images[i] = d.images[j]; d.images[j] = t;
      d.body = renumberMarks(d.body, function (n) { return n === i + 1 ? j + 1 : n === j + 1 ? i + 1 : n; });
      redraw();
    }
    var picFields = d.images.map(function (im, i) {
      var n = i + 1, wrap = h('div', { class: 'pic-slot' });
      var where = n === 1 && !onPage[1] ? 'Cover: shown at the top, in the carousel and in link previews'
        : onPage[n] ? 'In the text, where the ' + photoLine(n) + ' line is' : 'Not placed yet: shows at the end of the article';
      var label = h('p', { class: 'lbl' }, [h('span', { text: 'Photo ' + n }), h('span', { class: 'pic-where' + (onPage[n] || n === 1 ? ' on' : ''), text: where })]);
      var f = { k: 'url', type: 'image', ratioKey: 'ratio', folder: 'news' };
      var imgWrap = h('div', { class: 'field' });
      imageField(im, f, sec, 'pic' + i + '-' + (++fid), label, imgWrap, function () { draftChanged(true); });
      var tools = h('div', { class: 'pic-tools' }, [
        h('button', { type: 'button', class: 'btn-sm', onclick: function () { insertPhotoMark(n); openNewsDesk('form'); } }, [onPage[n] ? 'Put in text again' : 'Put in text']),
        h('button', { type: 'button', class: 'btn-sm', disabled: i === 0, title: 'Move up', 'aria-label': 'Move photo ' + n + ' up', onclick: function () { move(i, -1); } }, ['\u2191']),
        h('button', { type: 'button', class: 'btn-sm', disabled: i === d.images.length - 1, title: 'Move down', 'aria-label': 'Move photo ' + n + ' down', onclick: function () { move(i, 1); } }, ['\u2193']),
        h('button', { type: 'button', class: 'link', onclick: function () {
          if (onPage[n] && !confirm('Remove photo ' + n + '? Its place in the text goes too, and later photos are renumbered.')) return;
          d.images.splice(i, 1);
          d.body = renumberMarks(d.body, function (k) { return k === n ? 0 : k > n ? k - 1 : k; });
          redraw();
        } }, ['Remove'])
      ]);
      wrap.append(imgWrap, txt(im, 'caption', 'Caption (optional)', { max: 300 }), tools);
      return wrap;
    });
    if (d.images.length < MAX_PHOTOS) {
      var fresh = { url: '', caption: '', ratio: null }, addWrap = h('div', { class: 'field' });
      imageField(fresh, { k: 'url', type: 'image', ratioKey: 'ratio', folder: 'news' }, sec, 'picnew-' + (++fid),
        h('p', { class: 'lbl', text: d.images.length ? 'Add photo ' + (d.images.length + 1) : 'Add the cover photo' }), addWrap,
        function () { if (fresh.url) { d.images.push(fresh); redraw(); } });
      picFields.push(h('div', { class: 'pic-slot pic-add' }, [addWrap]));
    }
    // the Photo button in the text toolbar lists these
    news.photoCount = d.images.length;
    root.appendChild(section('Photos (' + d.images.length + ' of ' + MAX_PHOTOS + ', optional)',
      'Photo 1 is the cover. To put a photo inside the story, click in the paragraph it should follow, then press Put in text (or use the Photo button above the text). A line like ' + photoLine(2) + ' appears: move that line to move the photo. Photos you don\'t place appear at the end. Large photos are resized for you.', picFields));
    var linkFields = d.links.map(function (l, i) {
      return h('div', { class: 'link-slot' }, [
        txt(l, 'label', 'Link ' + (i + 1) + ' text', { placeholder: 'e.g. Watch the trailer', max: 120 }),
        txt(l, 'url', 'Link ' + (i + 1) + ' address', { placeholder: 'https://', url: true })
      ]);
    });
    root.appendChild(section('Links (up to 3, optional)', 'Shown in a "Further reading" box at the end of the article.', linkFields));
    // search and sharing
    var snipT = h('span', { class: 'snip-t' }), snipU = h('span', { class: 'snip-u' }), snipD = h('span', { class: 'snip-d' });
    function snippet() {
      var t = (d.seo_title || '').trim() || ((d.title || 'Your headline') + ' | Switch News');
      var ds = (d.seo_description || '').trim() || (d.dek || '').trim() || (d.body || '').replace(/[*#>\[\]]/g, '').replace(/\(https?:[^)]*\)/g, '').replace(/\s+/g, ' ').trim();
      snipT.textContent = t.length > 65 ? t.slice(0, 64) + '…' : t;
      snipU.textContent = 'switchvisualsproduction.com › news › ' + ((news.editing && news.editing.slug) || 'your-headline');
      snipD.textContent = ds.length > 160 ? ds.slice(0, 159) + '…' : ds || 'The standfirst or first lines of the story appear here.';
    }
    news.snippet = snippet;
    function counted(k, label, max, rows) {
      var w = txt(d, k, label, { rows: rows, placeholder: k === 'seo_title' ? 'Leave empty to use the headline' : 'Leave empty to use the standfirst', max: max + 40 });
      var el = w.querySelector('input,textarea'), c = h('span', { class: 'count' });
      function upd() { var n = el.value.length; c.textContent = n + ' / ' + max; c.classList.toggle('over', n > max); snippet(); }
      el.addEventListener('input', upd); w.appendChild(c); upd();
      return w;
    }
    var seoFields = [counted('seo_title', 'Search title (optional)', 60), counted('seo_description', 'Search description (optional)', 155, 3),
      h('div', { class: 'snip', 'aria-label': 'How it may look on Google' }, [h('span', { class: 'snip-k', text: 'Google preview' }), snipU, snipT, snipD])];
    root.appendChild(section('Search and sharing (SEO)', 'How this article shows on Google and when its link is shared. Each article also gets its own page link, publish date and structured data for Google News.', seoFields));
    // when it goes live
    var released = editing && news.editing && stateOf(news.editing) === 'live';
    var unapproved = !news.editing || !isApproved(news.editing);
    var writerSched = writerMode() && editing && stateOf(news.editing) === 'scheduled';
    var whenBody;
    if (released) {
      whenBody = [h('p', { class: 'muted', text: 'Live since ' + whenText(news.editing.published_at) + '. The date of a published article stays as it is.' })];
    } else {
      if (writerSched) d.when = 'schedule';
      var dt = h('input', { type: 'datetime-local', id: 'nd-when', min: toLocalInput(new Date(Date.now() + 60000).toISOString()) });
      dt.value = d.publish_local || '';
      var rNow = h('input', { type: 'radio', name: 'nd-when', value: 'now' }), rLater = h('input', { type: 'radio', name: 'nd-when', value: 'schedule' });
      rNow.checked = d.when !== 'schedule'; rLater.checked = d.when === 'schedule';
      var dtWrap = h('div', { class: 'field', hidden: d.when !== 'schedule' }, [h('label', { class: 'lbl', for: 'nd-when', text: 'Go live on (your device\'s time, Lagos for the team)' }), dt]);
      function syncWhen() {
        d.when = rLater.checked ? 'schedule' : 'now'; dtWrap.hidden = !rLater.checked;
        if (rLater.checked && !dt.value) { dt.value = toLocalInput(new Date(Date.now() + 86400000).toISOString().slice(0, 13) + ':00:00Z'); }
        d.publish_local = dt.value; setGoLabel(); draftChanged(true);
      }
      rNow.addEventListener('change', syncWhen); rLater.addEventListener('change', syncWhen);
      dt.addEventListener('input', function () { d.publish_local = dt.value; setGoLabel(); draftChanged(); });
      var nowText = writerMode() ? 'As soon as it\'s approved' : news.reviewing ? 'As soon as I approve it' : editing && !unapproved ? 'Publish now' : 'Publish as soon as I press the button';
      var laterText = writerMode() ? (writerSched ? 'Keep it scheduled (you can change the time)' : 'At a set date and time (after approval)') : editing && !unapproved ? 'Keep it scheduled' : 'Schedule for later';
      whenBody = [h('div', { class: 'radios' }, [
        writerSched ? null : h('label', { class: 'radio' }, [rNow, h('span', { text: nowText })]),
        h('label', { class: 'radio' }, [rLater, h('span', { text: laterText })])
      ]), dtWrap];
    }
    root.appendChild(section('When it goes live', null, whenBody));
    var go = h('button', { type: 'button', class: 'btn-primary', id: 'nd-publish', onclick: publish });
    function setGoLabel() {
      if (news.reviewing) go.textContent = released ? 'Approve changes' : d.when === 'schedule' ? 'Approve and schedule' : 'Approve and publish';
      else if (writerMode()) go.textContent = !editing ? 'Submit for review' : isApproved(news.editing) ? (news.editing.pending ? 'Update changes for review' : 'Save changes') : 'Resubmit for review';
      else go.textContent = editing ? (released || d.when === 'schedule' ? 'Save changes' : 'Save and publish now') : (d.when === 'schedule' ? 'Schedule article' : 'Publish article');
    }
    setGoLabel();
    var sendBack = news.reviewing ? h('button', { type: 'button', class: 'btn-sm danger', onclick: sendBackArticle }, [news.editing && isApproved(news.editing) ? 'Don\'t approve changes' : 'Send back to writer']) : null;
    root.appendChild(h('div', { class: 'nd-actions end' }, [go, sendBack,
      h('button', { type: 'button', class: 'btn-ghost sm dark', onclick: function () {
        if (!editing && (d.title || d.body) && !confirm('Throw away this draft?')) return;
        if (!editing) { try { localStorage.removeItem(DRAFT_KEY); } catch (e) {} }
        news.draft = null; openNewsDesk('list');
      } }, [editing ? 'Cancel' : 'Discard draft'])]));
  }

  function writerMode() { return !isSuper(); }
  function formTitle() {
    var a = news.editing;
    if (news.reviewing) return a && isApproved(a) ? 'Review changes' : 'Review article';
    if (!a) return 'New article';
    return stateOf(a) === 'returned' ? 'Make changes and resubmit' : 'Edit article';
  }
  function formIntro() {
    var a = news.editing;
    if (news.reviewing) return a && isApproved(a)
      ? 'These are the changes ' + ((a.pending && a.pending.by_email) || 'the writer') + ' wants to make. The live article stays as it is until you approve. You can adjust anything before approving.'
      : 'Check the article in the preview. You can fix anything yourself before approving, or send it back with a note.';
    if (writerMode()) {
      if (!a) return 'The preview shows exactly how it will look. When you submit, KG or Tolu reviews it before it goes on the website. Your draft is kept on this device until you submit.';
      if (isApproved(a)) return a.pending
        ? 'You have changes waiting for approval. Edit them here; the article on the website stays as it is until they\'re approved.'
        : 'Small fixes (typos, a few words) go live straight away. Bigger changes, or new pictures or links, go to KG or Tolu for approval first, and the website keeps the current version until then.';
      return 'The preview shows your changes. Resubmit and KG or Tolu will review it again.';
    }
    return a ? 'The preview shows your changes. They go live when you press Save changes.' : 'The preview shows exactly how it will look. Your draft is kept on this device until you publish or schedule it.';
  }

  function articleToolbar(ta) {
    function wrapSel(before, after, ph) {
      var s = ta.selectionStart, e = ta.selectionEnd, v = ta.value, sel = v.slice(s, e) || ph;
      ta.value = v.slice(0, s) + before + sel + after + v.slice(e);
      ta.focus(); ta.setSelectionRange(s + before.length, s + before.length + sel.length);
      ta.dispatchEvent(new Event('input'));
    }
    function block(prefix, ph) {
      var s = ta.selectionStart, e = ta.selectionEnd, v = ta.value;
      var sel = v.slice(s, e) || ph;
      var lines = sel.split('\n').map(function (l) { return prefix + l.replace(/^(##\s|>\s?|-\s)/, ''); }).join('\n');
      var before = v.slice(0, s), after = v.slice(e);
      var pre = before && !/\n\n$/.test(before) ? (/\n$/.test(before) ? '\n' : '\n\n') : '';
      var post = after && !/^\n\n/.test(after) ? (/^\n/.test(after) ? '\n' : '\n\n') : '';
      ta.value = before + pre + lines + post + after;
      ta.focus(); var start = (before + pre).length; ta.setSelectionRange(start, start + lines.length);
      ta.dispatchEvent(new Event('input'));
    }
    return h('div', { class: 'tb', role: 'toolbar', 'aria-label': 'Formatting' }, [
      h('button', { type: 'button', title: 'Bold', 'aria-label': 'Bold', onclick: function () { wrapSel('**', '**', 'bold text'); } }, [h('b', { text: 'B' })]),
      h('button', { type: 'button', title: 'Italic', 'aria-label': 'Italic', onclick: function () { wrapSel('*', '*', 'italic text'); } }, [h('i', { text: 'I' })]),
      h('button', { type: 'button', title: 'Link', onclick: function () {
        var url = prompt('Link address (https://…)');
        if (url) wrapSel('[', '](' + url.trim() + ')', 'link text');
      } }, ['Link']),
      h('button', { type: 'button', title: 'Subheading', onclick: function () { block('## ', 'Subheading'); } }, ['Subheading']),
      h('button', { type: 'button', title: 'Pull quote', onclick: function () { block('> ', 'A line worth quoting'); } }, ['Quote']),
      h('button', { type: 'button', title: 'Bulleted list', onclick: function () { block('- ', 'List item'); } }, ['List']),
      h('button', { type: 'button', title: 'Put a photo after this paragraph', onclick: function () {
        var c = news.photoCount || 0;
        if (!c) { toast('Add photos in the Photos section below first.', 'error'); return; }
        var n = c === 1 ? 1 : Number(prompt('Which photo? (1 to ' + c + ')', String(Math.min(c, 2))));
        if (!n) return;
        if (n < 1 || n > c || n !== Math.floor(n)) { toast('Pick a photo number from 1 to ' + c + '.', 'error'); return; }
        news.bodyCaret = ta.selectionEnd; insertPhotoMark(n); openNewsDesk('form');
      } }, ['Photo'])
    ]);
  }

  function publish() {
    var d = news.draft, p = payload(d), editing = !!news.editingId;
    if (!p.title) { toast('Add a headline first.', 'error'); return; }
    if (!p.body.trim()) { toast('Add the article text first.', 'error'); return; }
    var badLink = p.links.filter(function (l) { return !/^https?:\/\/\S+$/i.test(l.url); })[0];
    if (badLink) { toast('Links must start with https:// (' + badLink.url + ')', 'error'); return; }
    var released = editing && news.editing && stateOf(news.editing) === 'live';
    var writer = writerMode(), reviewing = news.reviewing;
    var when = null;
    if (!released) {
      if (d.when === 'schedule' || (writer && editing && stateOf(news.editing) === 'scheduled')) {
        var t = d.publish_local ? new Date(d.publish_local) : null;
        if (!t || isNaN(t)) { toast('Pick the date and time it should go live.', 'error'); return; }
        if (t.getTime() < Date.now() + 60000) { toast('Pick a time in the future, or choose Publish now.', 'error'); return; }
        when = t;
        p.publish_at = t.toISOString();
      } else if (editing || reviewing) p.publish_at = new Date().toISOString();
    }
    var msg;
    if (writer) msg = !editing ? 'Submit "' + p.title + '" to KG or Tolu for review?' + (when ? ' You asked for it to go live ' + whenText(when.toISOString()) + '.' : '') : null;
    else if (reviewing) msg = released ? 'Approve these changes? They go live straight away.' : when ? 'Approve "' + p.title + '" and schedule it for ' + whenText(when.toISOString()) + '?' : 'Approve "' + p.title + '" and publish it now?';
    else msg = when ? 'Schedule "' + p.title + '" to go live ' + whenText(when.toISOString()) + '?' :
      (!released ? 'Publish "' + p.title + '" now? It goes live on the News page straight away.' : null);
    if (msg && !confirm(msg)) return;
    var label0 = $('#nd-publish').textContent;
    var btn = $('#nd-publish'); btn.disabled = true; btn.textContent = 'Saving…';
    var wasApproved = editing && isApproved(news.editing);
    (reviewing ? rpc('news_approve', { p_id: news.editingId, p: p }) : editing ? rpc('news_update', { p_id: news.editingId, p: p }) : rpc('news_create', { p: p }))
      .then(function (row) {
        if (!editing) { try { localStorage.removeItem(DRAFT_KEY); } catch (e) {} }
        news.draft = null; news.editingId = null; news.reviewing = false;
        if (writer) {
          var id = row && row.id;
          return loadArticles().then(function () {
            var now = news.list.filter(function (x) { return x.id === id; })[0];
            if (!wasApproved) toast('Sent to KG or Tolu for review. You\'ll see it under "Waiting for approval".', 'ok');
            else if (now && now.pending) toast('That\'s more than a small fix, so it\'s gone to KG or Tolu for approval. The live article stays as it is until then.', 'ok');
            else toast('Fixed. It\'s live at ' + location.host + '/news/' + row.slug + '/', 'ok');
          });
        }
        var live = Date.parse(row.published_at) <= Date.now() + 5000;
        toast((reviewing ? 'Approved. ' : '') + (live ? (editing ? 'Saved. ' : 'Published. ') + 'It\'s live at ' + location.host + '/news/' + row.slug + '/' :
          'Scheduled. It goes live ' + whenText(row.published_at) + ' at ' + location.host + '/news/' + row.slug + '/'), 'ok');
        return loadArticles();
      })
      .then(function () { openNewsDesk('list'); })
      .catch(function (err) {
        toast((reviewing ? 'Not approved: ' : writer ? 'Not sent: ' : editing ? 'Not saved: ' : 'Not published: ') + err.message, 'error');
        btn.disabled = false; btn.textContent = label0;
      });
  }

  function sendBackArticle() {
    var a = news.editing; if (!a) return;
    var changes = isApproved(a);
    var note = prompt(changes ? 'Why aren\'t these changes approved? The writer sees this note. The live article stays as it is.' : 'Note to the writer: what should they change?');
    if (note == null) return;
    if (!note.trim()) { toast('Add a short note so the writer knows what to change.', 'error'); return; }
    rpc('news_return', { p_id: a.id, p_note: note.trim() }).then(function () {
      toast(changes ? 'Changes not approved. The writer will see your note.' : 'Sent back to the writer with your note.', 'ok');
      news.draft = null; news.editingId = null; news.reviewing = false;
      return loadArticles();
    }).then(function () { openNewsDesk('list'); })
      .catch(function (err) { toast('Couldn\'t do that: ' + err.message, 'error'); });
  }

  function previewArticles() {
    return news.list.filter(function (a) { return stateOf(a) === 'live'; });
  }
  function lagosToday() {
    try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()) + 'T12:00:00Z'; }
    catch (e) { return new Date().toISOString().slice(0, 10) + 'T12:00:00Z'; }
  }
  function previewArticle() {
    if (!news.draft) return undefined;
    var p = payload(news.draft);
    var base = news.editing || {};
    var when = news.draft.when === 'schedule' && news.draft.publish_local && !isNaN(new Date(news.draft.publish_local)) ? new Date(news.draft.publish_local).toISOString() : null;
    return Object.assign({ slug: base.slug || 'preview', published_at: when || base.published_at || new Date().toISOString() }, p,
      { title: p.title || 'Your headline goes here', body: p.body || 'Start writing and the article appears here.' });
  }

  /* ---------------- password ---------------- */
  function passwordDialog(forced) {
    var old = $('#pw-dialog'); if (old) old.remove();
    var p1 = h('input', { type: 'password', id: 'pw1', autocomplete: 'new-password' });
    var p2 = h('input', { type: 'password', id: 'pw2', autocomplete: 'new-password' });
    var err = h('p', { class: 'err', role: 'alert', hidden: true });
    var btn = h('button', { type: 'submit', class: 'btn-primary' }, ['Save new password']);
    var form = h('form', { class: 'login-card pw-card' }, [
      h('h2', { text: forced ? 'Choose your own password' : 'Change password' }),
      h('p', { class: 'muted', text: forced ? 'You signed in with a temporary password. Set your own before you carry on.' : 'At least 8 characters.' }),
      h('label', { class: 'lbl', for: 'pw1', text: 'New password' }), p1,
      h('label', { class: 'lbl', for: 'pw2', text: 'Type it again' }), p2, err, btn,
      forced ? null : h('button', { type: 'button', class: 'link', onclick: function () { box.remove(); } }, ['Cancel'])
    ]);
    var box = h('div', { id: 'pw-dialog', class: 'drawer-bg pw-bg', role: 'dialog', 'aria-modal': 'true' }, [form]);
    form.addEventListener('submit', function (e) {
      e.preventDefault(); err.hidden = true;
      if (p1.value.length < 8) { err.textContent = 'Use at least 8 characters.'; err.hidden = false; return; }
      if (p1.value !== p2.value) { err.textContent = 'The two passwords don\'t match.'; err.hidden = false; return; }
      btn.disabled = true; btn.textContent = 'Saving…';
      api('/auth/v1/user', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: p1.value, data: { must_change: false } }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok) throw new Error(/same/i.test(j.msg || j.message || j.error_code || '') ? 'Pick a password different from the temporary one.' : (j.msg || j.message || 'Couldn\'t save it.'));
        }); })
        .then(function () { state.session.must_change = false; saveSession(state.session); box.remove(); toast('Password saved.', 'ok'); })
        .catch(function (x) { err.textContent = x.message; err.hidden = false; btn.disabled = false; btn.textContent = 'Save new password'; });
    });
    document.body.appendChild(box);
    setTimeout(function () { p1.focus(); }, 30);
  }
  $('#chpw').addEventListener('click', function () { passwordDialog(false); });

  /* ---------------- boot ---------------- */
  try { state.session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { state.session = null; }
  if (state.session) start(); else showLogin();
})();
