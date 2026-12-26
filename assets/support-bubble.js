/* ══════════════════════════════════════════════════════════════════
   CruiseInRide — burbuja de soporte (2026-12-26, la misma de la app)
   Cuando alguien de soporte le escribe a un pasajero con sesión y todavía no
   lo leyó, sale la burbuja redonda (auricular dorado, número rojo) arriba del
   botón de WhatsApp, con un aviso de ~6 s: "Soporte te escribió · Toca para
   abrir el chat" — nunca el texto del mensaje. Tocarla abre el chat de la
   página de Contacto (contact#chat); en Contacto lo abre ahí mismo. Se
   arrastra (mouse y dedo) y se pega al borde más cercano; la × o soltarla en
   la × de abajo la esconde hasta un mensaje de soporte más nuevo. Punto rojo
   en el enlace "Contacto" del encabezado.
   Pregunta GET /auth/web/support/active (Railway directo, token de sesión)
   al cargar, cada 60 s con la pestaña a la vista y al volver a la pestaña.
   Se autoinyecta el CSS. Compartido por todas las páginas (ES y EN).
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__cruiseSupportBubble) return;
  window.__cruiseSupportBubble = true;

  var API = 'https://cruiseapp2-production.up.railway.app';
  var EN = (document.documentElement.lang || 'es').toLowerCase().indexOf('en') === 0;
  var T = EN
    ? { title: 'Support sent you a message', body: 'Tap to open the chat', aria: 'Open the support chat', hide: 'Hide' }
    : { title: 'Soporte te escribió', body: 'Toca para abrir el chat', aria: 'Abrir el chat de soporte', hide: 'Ocultar' };
  var POLL_MS = 60000;
  var TIP_MS = 6000;
  var K_HIDDEN = 'vr_sup_bubble_hidden';   // last_at que se escondió
  var K_TIPPED = 'vr_sup_bubble_tipped';   // last_at cuyo aviso ya salió
  var K_POS = 'vr_sup_bubble_pos';         // {side, y} si la arrastraron

  function token() { try { return localStorage.getItem('vr_at') || ''; } catch (_) { return ''; } }
  function lsGet(k) { try { return localStorage.getItem(k) || ''; } catch (_) { return ''; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (_) {} }
  function ts(s) { var n = Date.parse(s || ''); return isNaN(n) ? 0 : n; }
  function isContact() { return /\/contact(\.html)?$/.test(location.pathname); }
  function isBook() { return document.body && document.body.classList.contains('b2'); }

  var CSS = ''
    + '.sb{position:fixed;left:0;top:0;z-index:1250;width:56px;height:56px;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;will-change:transform;transition:transform .5s cubic-bezier(.3,1.35,.5,1),opacity .22s ease}'
    + '.sb.is-drag{transition:opacity .22s ease}'
    + '.sb.is-off{opacity:0;pointer-events:none}'
    + '.sb__btn{position:absolute;inset:0;border-radius:50%;background:#14141A;border:1.5px solid #E8C547;box-shadow:0 5px 14px rgba(0,0,0,.45);color:#E8C547;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;outline:none;transform:scale(.6);opacity:0;transition:transform .38s cubic-bezier(.3,1.4,.5,1),opacity .25s ease}'
    + '.sb.is-in .sb__btn{transform:scale(1);opacity:1}'
    + '.sb__btn:focus-visible{box-shadow:0 0 0 3px rgba(232,197,71,.45),0 5px 14px rgba(0,0,0,.45)}'
    + '.sb__btn svg{width:28px;height:28px;display:block;pointer-events:none}'
    + '.sb.is-pulse .sb__btn{animation:sbPulse .56s ease}'
    + '@keyframes sbPulse{0%{transform:scale(1)}40%{transform:scale(1.14)}100%{transform:scale(1)}}'
    + '.sb__badge{position:absolute;top:-4px;right:-4px;min-width:21px;height:21px;padding:0 5px;box-sizing:border-box;border-radius:999px;background:#FF3B30;border:2px solid #14141A;color:#fff;font:700 11px/17px Inter,system-ui,sans-serif;text-align:center;pointer-events:none}'
    + '.sb__badge[hidden]{display:none}'
    + '.sb__x{position:absolute;top:-6px;left:-6px;width:22px;height:22px;border-radius:50%;background:#1C1C22;border:1px solid rgba(255,255,255,.22);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;opacity:0;transform:scale(.7);transition:opacity .18s ease,transform .18s ease;pointer-events:none}'
    + '.sb__x svg{width:12px;height:12px}'
    + '.sb.is-tip .sb__x,.sb.is-in:focus-within .sb__x{opacity:1;transform:scale(1);pointer-events:auto}'
    + '@media (hover:hover){.sb.is-in:hover .sb__x{opacity:1;transform:scale(1);pointer-events:auto}}'
    + '.sb.is-drag .sb__x{opacity:0!important;pointer-events:none!important}'
    + '.sb__tip{position:absolute;top:50%;right:calc(100% + 10px);max-width:230px;width:max-content;box-sizing:border-box;padding:9px 14px 10px;border-radius:16px;background:#1C1C22;border:.8px solid rgba(255,255,255,.09);box-shadow:0 5px 14px rgba(0,0,0,.4);cursor:pointer;opacity:0;transform:translate(8px,-50%);transition:opacity .25s ease,transform .3s cubic-bezier(.22,1,.36,1);pointer-events:none;text-align:left}'
    + '.sb.is-left .sb__tip{right:auto;left:calc(100% + 10px);transform:translate(-8px,-50%)}'
    + '.sb.is-tip .sb__tip{opacity:1;transform:translate(0,-50%);pointer-events:auto}'
    + '.sb.is-drag .sb__tip{opacity:0;pointer-events:none}'
    + '.sb__tip b,.sb__tip span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:13px/1.3 Poppins,Inter,system-ui,sans-serif}'
    + '.sb__tip b{font-weight:700;color:#fff}'
    + '.sb__tip span{font-weight:400;color:rgba(255,255,255,.7);margin-top:1px}'
    + '.sb-drop{position:fixed;left:50%;bottom:40px;z-index:1249;width:56px;height:56px;margin-left:-28px;border-radius:50%;background:#1C1C22;border:1px solid rgba(255,255,255,.14);box-shadow:0 5px 14px rgba(0,0,0,.45);color:#fff;display:flex;align-items:center;justify-content:center;opacity:0;transform:scale(.7);transition:opacity .2s ease,transform .26s cubic-bezier(.3,1.4,.5,1),border-color .16s;pointer-events:none}'
    + '.sb-drop svg{width:26px;height:26px}'
    + '.sb-drop.is-on{opacity:1;transform:scale(1)}'
    + '.sb-drop.is-armed{transform:scale(1.14);border:1.5px solid rgba(255,255,255,.55)}'
    /* el punto es un <i> propio: el ::after del enlace ya es su subrayado */
    + '.sb-dot{position:relative}'
    + '.sb-dot__i{position:absolute;top:-2px;right:-10px;width:8px;height:8px;border-radius:50%;background:#FF3B30;box-shadow:0 0 0 2px #000;pointer-events:none;animation:sbDot .3s ease}'
    + '.ch-nav a .sb-dot__i{top:9px;right:4px}'
    + '.ch-burger .sb-dot__i{top:5px;right:3px}'
    + '@media (max-width:768px){.ch-nav a .sb-dot__i{top:10px;right:-4px}}'
    + '@keyframes sbDot{from{transform:scale(0)}to{transform:scale(1)}}'
    + '@media (max-width:640px){.sb{width:52px;height:52px}.sb__btn svg{width:26px;height:26px}}'
    + '@media (prefers-reduced-motion:reduce){.sb,.sb__btn,.sb__tip,.sb-drop{transition:opacity .15s linear}.sb.is-pulse .sb__btn{animation:none}}';

  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
    + '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="12.5" width="4" height="6.5" rx="1.6"/>'
    + '<rect x="17" y="12.5" width="4" height="6.5" rx="1.6"/><path d="M19 19v.4a2.6 2.6 0 0 1-2.6 2.6H13"/></svg>';
  var XICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  var root, btn, badge, tip, drop, state = null, shown = false, tipTimer = 0, pollTimer = 0;
  var side = 'right', userY = null, x = 0, y = 0, inflight = false;

  try {
    var saved = JSON.parse(sessionStorage.getItem(K_POS) || 'null');
    if (saved && (saved.side === 'left' || saved.side === 'right')) { side = saved.side; userY = +saved.y || null; }
  } catch (_) {}

  function build() {
    if (root) return;
    var st = document.createElement('style');
    st.id = 'sb-style';
    st.textContent = CSS;
    document.head.appendChild(st);
    root = document.createElement('div');
    root.className = 'sb is-off';
    root.innerHTML = '<button type="button" class="sb__btn" aria-label="' + T.aria + '">' + ICON + '</button>'
      + '<span class="sb__badge" hidden></span>'
      + '<button type="button" class="sb__x" aria-label="' + T.hide + '">' + XICON + '</button>'
      + '<div class="sb__tip" role="status"><b>' + T.title + '</b><span>' + T.body + '</span></div>';
    btn = root.querySelector('.sb__btn');
    badge = root.querySelector('.sb__badge');
    tip = root.querySelector('.sb__tip');
    drop = document.createElement('div');
    drop.className = 'sb-drop';
    drop.setAttribute('aria-hidden', 'true');
    drop.innerHTML = XICON;
    document.body.appendChild(drop);
    document.body.appendChild(root);
    root.querySelector('.sb__x').addEventListener('click', function (e) { e.stopPropagation(); dismiss(); });
    tip.addEventListener('click', function (e) { e.stopPropagation(); open(); });
    bindDrag();
  }

  /* ── dónde puede estar: nunca encima de WhatsApp ni de la hoja de reservar ── */
  function vw() { return window.innerWidth || document.documentElement.clientWidth; }
  function vh() { return window.innerHeight || document.documentElement.clientHeight; }
  function size() { return root ? root.offsetWidth || 56 : 56; }
  function margin() { return Math.min(28, Math.max(16, vw() * 0.03)); }
  function visible(el) {
    if (!el) return false;
    var cs = getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden';
  }
  function fabReserve() {
    /* WhatsApp (o, en Contacto, la burbuja del chat que lo reemplaza): por
       su bottom de CSS, no por su rect — al acoplarse al pie vuela con
       transform y la burbuja no debe seguirlo. */
    var els = document.querySelectorAll('.wa-fab,.sc-fab'), best = 0;
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!visible(el) || el.classList.contains('wa-fab--docked')) continue;
      var b = parseFloat(getComputedStyle(el).bottom) || 0;
      best = Math.max(best, b + el.offsetHeight + 14);
    }
    return best;
  }
  function mobileBook() { return isBook() && vw() <= 768; }
  function sheetTop() {
    /* La hoja de reservar en el teléfono (o la página que la tapa). */
    var p = document.getElementById('b2-panel'), pg = document.getElementById('b2-page'), top = vh();
    if (p && visible(p)) top = Math.min(top, p.getBoundingClientRect().top);
    if (pg && !pg.hidden && visible(pg)) {
      var r = pg.getBoundingClientRect();
      if (r.height > 0) top = Math.min(top, r.top);
    }
    return top;
  }
  function bounds(s) {
    var S = size(), W = vw(), H = vh(), M = margin();
    var minX = M, maxX = W - M - S;
    var head = document.querySelector('.cruise-header,.b2-top'), minY = 10;
    if (head && visible(head)) minY = Math.max(minY, head.getBoundingClientRect().bottom + 10);
    var reserve = M;
    if (isBook()) {
      if (mobileBook()) {
        var p = document.getElementById('b2-panel');
        if (p && p.classList.contains('is-full')) return null;
        /* encima de la hoja; a la derecha además encima de "ver la ruta" */
        reserve = H - sheetTop() + 14 + (s === 'right' ? 58 : 0);
      } else {
        var pr = document.getElementById('b2-panel');
        if (pr) minX = Math.max(minX, pr.getBoundingClientRect().right + 16);
        if (s === 'right') reserve = 40 + 44 + 14;   // encima de "ver la ruta"
      }
    } else if (s === 'right') {
      reserve = Math.max(reserve, fabReserve());
    }
    var maxY = H - reserve - S;
    if (maxY < minY || maxX < minX) return null;
    return { minX: minX, maxX: maxX, minY: minY, maxY: maxY };
  }

  function place(px, py) {
    x = px; y = py;
    root.style.transform = 'translate3d(' + Math.round(px) + 'px,' + Math.round(py) + 'px,0)';
  }
  function layout() {
    if (!root || !shown || root.classList.contains('is-drag')) return;
    var b = bounds(side);
    if (!b) { root.classList.add('is-off'); return; }
    if (!hiddenBySite()) root.classList.remove('is-off');
    var py = userY == null ? b.maxY : Math.max(b.minY, Math.min(b.maxY, userY));
    root.classList.toggle('is-left', side === 'left');
    place(side === 'left' ? b.minX : b.maxX, py);
  }
  var layoutQueued = false;
  function queueLayout() {
    if (layoutQueued) return;
    layoutQueued = true;
    requestAnimationFrame(function () { layoutQueued = false; layout(); });
  }

  function hiddenBySite() {
    var b = document.body;
    if (!b) return true;
    if (b.classList.contains('ch-open')) return true;          // menú móvil abierto
    if (b.classList.contains('sc-open')) return true;          // chat de Contacto abierto
    var full = document.querySelector('.cam-panel.is-full.is-open');
    return !!full;
  }

  /* ── mostrar / esconder ── */
  function badgeText(n) { return n > 9 ? '9+' : String(n); }
  function wanted() {
    if (!state || !state.has_unread || !state.last_at) return false;
    if (ts(state.last_at) <= ts(lsGet(K_HIDDEN))) return false;
    return true;
  }
  function render() {
    var want = wanted();
    dots(!!(state && state.has_unread));
    if (!want) { hide(); return; }
    build();
    var n = +state.unread_count || 1;
    badge.textContent = badgeText(n);
    badge.hidden = false;
    var fresh = ts(state.last_at) > ts(lsGet(K_TIPPED));
    if (!shown) {
      shown = true;
      root.style.transition = 'none';             // la primera vez aparece en su sitio, sin volar
      layout();
      void root.offsetWidth;
      root.style.transition = '';
      root.classList.toggle('is-off', hiddenBySite() || !bounds(side));
      requestAnimationFrame(function () { root.classList.add('is-in'); });
    } else {
      layout();
      if (fresh) pulse();
    }
    if (fresh && !hiddenBySite()) { lsSet(K_TIPPED, state.last_at); showTip(); }
  }
  function hide() {
    if (!root || !shown) return;
    shown = false;
    hideTip();
    root.classList.remove('is-in');
    root.classList.add('is-off');
  }
  function pulse() {
    root.classList.remove('is-pulse');
    void root.offsetWidth;
    root.classList.add('is-pulse');
  }
  function showTip() {
    clearTimeout(tipTimer);
    root.classList.add('is-tip');
    tipTimer = setTimeout(hideTip, TIP_MS);
  }
  function hideTip() { clearTimeout(tipTimer); if (root) root.classList.remove('is-tip'); }
  function dismiss() {
    if (state && state.last_at) lsSet(K_HIDDEN, state.last_at);
    hide();
  }

  /* punto rojo en "Contacto" (y en las 3 rayitas del teléfono, que lo esconden) */
  function dot(el, on) {
    var i = el.querySelector(':scope > .sb-dot__i');
    if (on && !i) {
      i = document.createElement('i');
      i.className = 'sb-dot__i';
      i.setAttribute('aria-hidden', 'true');
      el.classList.add('sb-dot');
      el.appendChild(i);
    } else if (!on && i) {
      el.removeChild(i);
      el.classList.remove('sb-dot');
    }
  }
  function dots(on) {
    if (on) build();
    var links = document.querySelectorAll('.ch-nav a, .b2-nav a'), i;
    for (i = 0; i < links.length; i++) {
      var h = links[i].getAttribute('href') || '';
      if (/(^|\/)contact(\.html)?(#.*)?$/.test(h)) dot(links[i], on);
    }
    var burger = document.querySelector('.ch-burger');
    if (burger) dot(burger, on);
  }

  /* ── abrir ── */
  function open() {
    hideTip();
    if (isContact() && window.__cruiseSupportChat && window.__cruiseSupportChat.open) {
      window.__cruiseSupportChat.open();
      return;
    }
    location.href = 'contact#chat';
  }

  /* ── arrastrar (mouse y dedo) y pegarse al borde; soltar en la × = esconder ── */
  function bindDrag() {
    var startX = 0, startY = 0, offX = 0, offY = 0, moved = false, down = false, armed = false, pid = null;
    function dropCenter() { return { x: vw() / 2, y: vh() - 40 - 28 }; }
    btn.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      down = true; moved = false; armed = false; pid = e.pointerId;
      startX = e.clientX; startY = e.clientY; offX = e.clientX - x; offY = e.clientY - y;
      try { btn.setPointerCapture(pid); } catch (_) {}
    });
    btn.addEventListener('pointermove', function (e) {
      if (!down || e.pointerId !== pid) return;
      if (!moved && Math.abs(e.clientX - startX) + Math.abs(e.clientY - startY) < 7) return;
      if (!moved) { moved = true; root.classList.add('is-drag'); hideTip(); drop.classList.add('is-on'); }
      var S = size();
      var px = Math.max(0, Math.min(vw() - S, e.clientX - offX));
      var py = Math.max(0, Math.min(vh() - S, e.clientY - offY));
      place(px, py);
      var c = dropCenter(), dx = px + S / 2 - c.x, dy = py + S / 2 - c.y;
      armed = Math.sqrt(dx * dx + dy * dy) < 64;
      drop.classList.toggle('is-armed', armed);
    });
    function end(e) {
      if (!down || (e && e.pointerId !== pid)) return;
      down = false;
      try { btn.releasePointerCapture(pid); } catch (_) {}
      drop.classList.remove('is-on', 'is-armed');
      if (!moved) { return; }                     // un toque: lo maneja click
      root.classList.remove('is-drag');
      if (armed) { dismiss(); return; }
      side = (x + size() / 2) < vw() / 2 ? 'left' : 'right';
      var b = bounds(side);
      if (!b) { side = side === 'left' ? 'right' : 'left'; b = bounds(side); }
      userY = b ? Math.max(b.minY, Math.min(b.maxY, y)) : null;
      try { sessionStorage.setItem(K_POS, JSON.stringify({ side: side, y: userY })); } catch (_) {}
      layout();
    }
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointercancel', end);
    btn.addEventListener('click', function (e) {
      if (moved) { e.preventDefault(); moved = false; return; }
      open();
    });
  }

  /* ── preguntar al servidor ── */
  function poll() {
    var tk = token();
    if (!tk) { state = null; render(); return; }
    if (inflight || document.hidden) return;
    inflight = true;
    fetch(API + '/auth/web/support/active', { headers: { 'Authorization': 'Bearer ' + tk } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && typeof d === 'object') { state = d; render(); }
      })
      .catch(function () {})
      .then(function () { inflight = false; });
  }
  function schedule() {
    clearInterval(pollTimer);
    pollTimer = setInterval(function () { if (!document.hidden) poll(); }, POLL_MS);
  }

  function start() {
    if (!token()) return;
    setTimeout(poll, 900);
    schedule();
    document.addEventListener('visibilitychange', function () { if (!document.hidden) poll(); });
    window.addEventListener('resize', queueLayout);
    window.addEventListener('orientationchange', queueLayout);
    /* El sitio cambia cosas que la mueven o la esconden: menú móvil, chat de
       Contacto (al cerrarlo ya puede estar leído → preguntar otra vez), la
       hoja de reservar que crece o se encoge. */
    var wasOpen = document.body.classList.contains('sc-open');
    new MutationObserver(function () {
      var nowOpen = document.body.classList.contains('sc-open');
      if (wasOpen && !nowOpen) setTimeout(poll, 600);
      wasOpen = nowOpen;
      if (root && shown) {
        root.classList.toggle('is-off', hiddenBySite() || !bounds(side));
        if (hiddenBySite()) hideTip();
        queueLayout();
      }
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(queueLayout);
      ['b2-panel', 'b2-page'].forEach(function (id) { var el = document.getElementById(id); if (el) ro.observe(el); });
    }
    if (isBook()) {
      /* la hoja también cambia de alto con animaciones y páginas internas */
      var bp = document.getElementById('b2-page');
      if (bp) new MutationObserver(queueLayout).observe(bp, { attributes: true, attributeFilter: ['hidden', 'class', 'style'] });
      var pn = document.getElementById('b2-panel');
      if (pn) new MutationObserver(queueLayout).observe(pn, { attributes: true, attributeFilter: ['class', 'style'] });
    }
    window.__cruiseSupportBubbleRefresh = poll;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
