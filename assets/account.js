/* ── Escudo de contenido (pedido del dueño, 2026-08-14): sin zoom por
   teclado/rueda/gestos, sin copiar/seleccionar fuera de los campos de
   texto, sin clic derecho, sin arrastrar imágenes, y disuasión de
   DevTools (F12, Ctrl+Shift+I/J/C, Ctrl+U, Ctrl+S). Los screenshots NO
   se pueden bloquear desde una web; la consola solo se disuade. ── */
(function () {
  'use strict';
  try {
    var st = document.createElement('style');
    st.textContent =
      'html,body{-webkit-user-select:none;-moz-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:pan-x pan-y}' +
      'input,textarea,select,[contenteditable="true"]{-webkit-user-select:text;-moz-user-select:text;user-select:text}' +
      'img,video{-webkit-user-drag:none}';
    document.head.appendChild(st);
  } catch (_) {}
  function inField(e) { var t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable); }
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('dragstart', function (e) { e.preventDefault(); });
  document.addEventListener('copy', function (e) { if (!inField(e)) e.preventDefault(); });
  document.addEventListener('cut', function (e) { if (!inField(e)) e.preventDefault(); });
  addEventListener('wheel', function (e) { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (n) {
    document.addEventListener(n, function (e) { e.preventDefault(); });
  });
  /* Pinch-zoom en teléfonos: iOS ignora el user-scalable=no del viewport y
     Android a veces deja pasar el primer toque — se corta cualquier gesto de
     dos dedos (tocar y mover). Un dedo solo sigue funcionando normal. */
  document.addEventListener('touchstart', function (e) {
    if (e.touches && e.touches.length > 1) e.preventDefault();
  }, { passive: false });
  document.addEventListener('touchmove', function (e) {
    if (e.touches && e.touches.length > 1) e.preventDefault();
  }, { passive: false });
  document.addEventListener('keydown', function (e) {
    var c = e.ctrlKey || e.metaKey;
    if (c && (e.key === '+' || e.key === '-' || e.key === '=' || e.key === '0')) { e.preventDefault(); return; }
    if (e.key === 'F12') { e.preventDefault(); return; }
    if (c && e.shiftKey && ['I', 'J', 'C', 'K'].indexOf(e.key.toUpperCase()) >= 0) { e.preventDefault(); return; }
    if (c && !e.shiftKey && ['u', 's'].indexOf(e.key.toLowerCase()) >= 0 && !inField(e)) { e.preventDefault(); }
  });
  try {
    console.log('%cCruiseInRide', 'font-size:18px;font-weight:bold;color:#d4af37');
    console.log('%cEsta consola es solo para desarrolladores. El contenido de este sitio está protegido; no pegues aquí código que no entiendas.',
      'font-size:12px;color:#999');
  } catch (_) {}
})();

/* ══════════════════════════════════════════════════════════════════
   CruiseInRide — menú de cuenta de la barra superior (estilo Uber)
   Compartido por index / book / contact / 404 / auth / profile (ES y EN).
   Si hay sesión (vr_at) sustituye "Iniciar sesión / Registrarse" por el
   avatar con el panel desplegable. Se autoinyecta el CSS.
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var EN = (document.documentElement.lang || 'es').toLowerCase().indexOf('en') === 0;
  var BASE = EN ? '../en/' : '';
  var WA = 'https://wa.me/18019091813';

  var T = EN ? {
    help: 'Help', wallet: 'Wallet', activity: 'Activity',
    cash: 'Cruise Cash', manage: 'Manage account', promos: 'Promotions',
    legal: 'Legal', signout: 'Sign out', account: 'Account',
    promoTitle: 'Promotions', promoLabel: 'Promo Code', promoPh: 'Enter a promo',
    apply: 'Apply', seePrices: 'See prices', close: 'Close',
    promoOk: 'Promo code saved. It will be applied to your next ride.',
    promoBad: 'Enter a promo code.',
    legalSoon: 'The legal documents will be available soon.'
  } : {
    help: 'Ayuda', wallet: 'Cartera', activity: 'Actividad',
    cash: 'Saldo Cruise', manage: 'Gestionar cuenta', promos: 'Promociones',
    legal: 'Legal', signout: 'Cerrar sesión', account: 'Cuenta',
    promoTitle: 'Promociones', promoLabel: 'Código promocional', promoPh: 'Escribe un código',
    apply: 'Aplicar', seePrices: 'Ver precios', close: 'Cerrar',
    promoOk: 'Código guardado. Se aplicará en tu próximo viaje.',
    promoBad: 'Escribe un código promocional.',
    legalSoon: 'Los documentos legales estarán disponibles en breve.'
  };

  function user() {
    try { var u = localStorage.getItem('vr_au'); return u ? JSON.parse(u) : null; } catch (_) { return null; }
  }
  /* La copia local (vr_photo_local) manda: la deja la subida más reciente hecha
     en este navegador, con cache-buster, así el cambio se ve al instante aunque
     el backend devuelva siempre la misma URL (que el navegador cachea). */
  /* Solo se aceptan URLs https:// o data:image/: cualquier otra cosa que llegue
     del backend o de localStorage se descarta y se muestran las iniciales. */
  function safePhoto(p) {
    p = String(p || '');
    return (/^https:\/\//i.test(p) || /^data:image\//i.test(p)) ? p : '';
  }
  function photoOf(u) {
    try { var l = localStorage.getItem('vr_photo_local'); if (l) return safePhoto(l); } catch (_) {}
    return safePhoto(u && (u.photo_url || u.avatar_url || u.photo));
  }
  function token() {
    try { return localStorage.getItem('vr_at') || ''; } catch (_) { return ''; }
  }
  function fullName(u) {
    if (!u) return T.account;
    var n = [u.first_name, u.last_name].filter(Boolean).join(' ').trim();
    return n || u.name || u.full_name || u.email || u.phone || T.account;
  }
  function initial(u) {
    var n = fullName(u);
    return (n || 'C').trim().charAt(0).toUpperCase();
  }

  /* ── estilos (minimalista: superficies planas, bordes finos, dorado solo
        como acento; sin relieves claymórficos) ── */
  var CSS = ''
    + '.cam-avatar{position:relative;width:40px;height:40px;padding:0;flex-shrink:0;border-radius:50%;border:1px solid rgba(212,175,55,.4);background:#14171c;color:#f5d77a;font:600 15px/1 Inter,system-ui,sans-serif;display:flex;align-items:center;justify-content:center;cursor:pointer;overflow:hidden;transition:border-color 160ms}'
    + '.cam-avatar:hover{border-color:rgba(212,175,55,.8)}'
    + '.cam-avatar img{width:100%;height:100%;object-fit:cover}'
    + '.cam-wrap{position:relative;display:flex;align-items:center}'
    + '.cam-panel{position:fixed;top:72px;right:12px;width:300px;max-width:calc(100vw - 24px);background:#0e1116;border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:20px;z-index:9000;opacity:0;visibility:hidden;transform:translateY(-10px);transform-origin:top right;transition:opacity 280ms ease,transform 300ms cubic-bezier(.22,.61,.36,1),visibility 300ms;box-shadow:0 18px 44px rgba(0,0,0,.55);font-family:Inter,system-ui,sans-serif}'
    + '.cam-panel.is-open{opacity:1;visibility:visible;transform:none}'
    + '.cam-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px}'
    + '.cam-name{margin:0;font:700 18px/1.2 Cinzel,Georgia,serif;color:#fff;letter-spacing:.2px;word-break:break-word}'
    + '.cam-face{flex:0 0 auto;width:44px;height:44px;border-radius:50%;background:#14171c;border:1px solid rgba(212,175,55,.35);color:#f5d77a;display:flex;align-items:center;justify-content:center;font:600 17px/1 Inter,system-ui,sans-serif;overflow:hidden}'
    + '.cam-face img{width:100%;height:100%;object-fit:cover}'
    + '.cam-tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:16px}'
    + '.cam-tile{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:14px 6px;background:none;border:1px solid rgba(255,255,255,.08);border-radius:12px;color:#eceef2;font:500 12px/1 Inter,system-ui,sans-serif;text-decoration:none;cursor:pointer;transition:border-color 160ms}'
    + '.cam-tile:hover{border-color:rgba(212,175,55,.5)}'
    + '.cam-tile svg{color:#f5d77a}'
    + '.cam-cash{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:13px 2px;background:none;border-top:1px solid rgba(255,255,255,.07);margin-bottom:0}'
    + '.cam-cash span{font:500 14px/1 Inter,system-ui,sans-serif;color:rgba(236,238,242,.75)}'
    + '.cam-cash b{font:600 15px/1 Inter,system-ui,sans-serif;color:#fff}'
    + '.cam-row{display:flex;align-items:center;gap:14px;width:100%;padding:13px 2px;background:none;border:none;border-top:1px solid rgba(255,255,255,.07);color:#eceef2;font:500 14px/1 Inter,system-ui,sans-serif;text-align:left;text-decoration:none;cursor:pointer;transition:color 160ms}'
    + '.cam-row:hover{color:#f5d77a}'
    + '.cam-row svg{flex:0 0 auto;color:#f5d77a;opacity:.9}'
    + '.cam-out{display:block;width:100%;margin-top:0;padding:13px 2px;background:none;border:none;border-top:1px solid rgba(255,255,255,.07);border-radius:0;color:#ff6b6b;font:500 14px/1 Inter,system-ui,sans-serif;text-align:left;cursor:pointer;transition:color 160ms}'
    + '.cam-out:hover{color:#ff8585}'
    + '.cam-promo{position:fixed;inset:0;z-index:9500;display:none;align-items:center;justify-content:center;padding:22px;background:rgba(0,0,0,.66)}'
    + '.cam-promo.is-open{display:flex}'
    + '.cam-promo__box{width:100%;max-width:360px;background:#0e1116;border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:24px;font-family:Inter,system-ui,sans-serif;box-shadow:0 18px 44px rgba(0,0,0,.55)}'
    + '.cam-promo__title{margin:0 0 16px;font:700 18px/1.2 Cinzel,Georgia,serif;color:#fff}'
    + '.cam-promo__label{display:block;margin:0 0 8px;font:500 13px/1 Inter,system-ui,sans-serif;color:rgba(236,238,242,.75)}'
    + '.cam-promo__input{width:100%;padding:13px 14px;background:none;border:1px solid rgba(255,255,255,.12);border-radius:10px;color:#fff;font:500 15px/1 Inter,system-ui,sans-serif;outline:none;transition:border-color 160ms}'
    + '.cam-promo__input:focus{border-color:rgba(212,175,55,.6)}'
    + '.cam-promo__input::placeholder{color:rgba(236,238,242,.35)}'
    + '.cam-promo__msg{min-height:18px;margin:8px 2px 0;font:500 12px/1.4 Inter,system-ui,sans-serif;color:#ff6b6b}'
    + '.cam-promo__msg.is-ok{color:#7ddc9a}'
    + '.cam-promo__apply{margin-top:12px;padding:12px 24px;background:none;border:1px solid rgba(255,255,255,.15);border-radius:999px;color:#eceef2;font:600 14px/1 Inter,system-ui,sans-serif;cursor:pointer;transition:border-color 160ms,color 160ms}'
    + '.cam-promo__apply:hover{border-color:rgba(212,175,55,.6);color:#f5d77a}'
    + '.cam-promo__go{display:block;width:100%;margin-top:16px;padding:14px;border:none;border-radius:12px;background:#d4af37;color:#1a1405;font:700 14px/1 Inter,system-ui,sans-serif;text-align:center;text-decoration:none;cursor:pointer;transition:background 160ms}'
    + '.cam-promo__go:hover{background:#f5d77a}'
    + '.cam-promo__close{display:block;width:100%;margin-top:10px;padding:12px;background:none;border:none;color:rgba(255,255,255,.6);font:600 13px/1 Inter,system-ui,sans-serif;text-decoration:underline;cursor:pointer}'
    + '@media (max-width:520px){.cam-panel{position:fixed;top:0;bottom:auto;right:0;left:0;width:auto;max-width:none;border-radius:0 0 26px 26px;transform:translateY(-16px);transform-origin:top center}.cam-panel.is-open{transform:none}}'
    /* pastilla Actividad + flechita junto al avatar (como la referencia, solo escritorio) */
    + '.cam-activity{display:inline-flex;align-items:center;gap:8px;margin-right:12px;padding:9px 16px;border-radius:999px;background:none;border:1px solid rgba(255,255,255,.15);color:#eceef2;font:600 13px/1 Inter,system-ui,sans-serif;text-decoration:none;transition:border-color 160ms,color 160ms}'
    + '.cam-activity:hover{border-color:rgba(212,175,55,.5);color:#f5d77a}'
    + '.cam-activity svg{color:#f5d77a}'
    + '.cam-chevbtn{display:flex;align-items:center;background:none;border:none;color:#eceef2;cursor:pointer;padding:4px 2px;margin-left:2px}'
    + '.cam-chevbtn:hover{color:#f5d77a}'
    + '@media (max-width:768px){.cam-activity,.cam-chevbtn{display:none}}'
    /* panel a pantalla completa (menú de las 3 rayitas en reservar) */
    + '.cam-panel.is-full{position:fixed;inset:0;top:0;bottom:0;left:0;right:0;width:auto;max-width:none;height:100dvh;border-radius:0;transform:translateY(-10px);overflow-y:auto;z-index:99999;padding:26px 22px 34px}'
    + '.cam-close{position:absolute;top:18px;right:18px;width:40px;height:40px;border-radius:50%;background:none;border:1px solid rgba(255,255,255,.15);color:#fff;font:600 16px/1 Inter,system-ui,sans-serif;cursor:pointer;display:none;align-items:center;justify-content:center}'
    + '.cam-panel.is-full .cam-close{display:flex}';

  function injectCSS() {
    if (document.getElementById('cam-style')) return;
    var s = document.createElement('style');
    s.id = 'cam-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ─────────────────────────── iconos ─────────────────────────── */
  var ICO = {
    help: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.4"/><path d="M14.5 9.5l3-3M9.5 9.5l-3-3M14.5 14.5l3 3M9.5 14.5l-3 3"/></svg>',
    wallet: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 7a2 2 0 012-2h11a2 2 0 012 2v1"/><rect x="3" y="7" width="18" height="12" rx="2.5"/><circle cx="17" cy="13" r="1.4" fill="currentColor" stroke="none"/></svg>',
    activity: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3h12a1 1 0 011 1v17l-7-4-7 4V4a1 1 0 011-1z"/></svg>',
    manage: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c0-3.6 3.4-6 7.5-6s7.5 2.4 7.5 6"/></svg>',
    promos: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M20.6 12.4l-8.2 8.2a2 2 0 01-2.8 0l-6.2-6.2a2 2 0 01-.6-1.4V4.5A1.5 1.5 0 014.3 3h8.5a2 2 0 011.4.6l6.4 6.4a2 2 0 010 2.4z"/><circle cx="7.8" cy="7.8" r="1.3" fill="currentColor" stroke="none"/></svg>',
    legal: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><circle cx="12" cy="7.8" r="1.1" fill="currentColor" stroke="none"/></svg>'
  };

  /* ─────────────────────────── panel ─────────────────────────── */
  function buildPanel(u) {
    var photo = photoOf(u);
    var face = photo ? '<img src="' + esc(photo) + '" alt="">' : initial(u);
    return ''
      + '<div class="cam-panel" data-cam-panel role="menu">'
      + '  <div class="cam-head">'
      + '    <h2 class="cam-name">' + esc(fullName(u)) + '</h2>'
      + '    <span class="cam-face">' + face + '</span>'
      + '  </div>'
      + '  <div class="cam-tiles">'
      + '    <a class="cam-tile" href="' + BASE + 'contact">' + ICO.help + T.help + '</a>'
      + '    <a class="cam-tile" href="' + BASE + 'wallet">' + ICO.wallet + T.wallet + '</a>'
      + '    <a class="cam-tile" href="' + BASE + 'profile">' + ICO.activity + T.activity + '</a>'
      + '  </div>'
      + '  <a class="cam-row" href="' + BASE + 'account">' + ICO.manage + T.manage + '</a>'
      + '  <a class="cam-row" href="' + BASE + 'account#legal">' + ICO.legal + T.legal + '</a>'
      + '  <button type="button" class="cam-out" data-cam-signout>' + T.signout + '</button>'
      + '</div>';
  }

  function buildPromo() {
    return ''
      + '<div class="cam-promo" data-cam-promo>'
      + '  <div class="cam-promo__box" role="dialog" aria-modal="true">'
      + '    <h2 class="cam-promo__title">' + T.promoTitle + '</h2>'
      + '    <label class="cam-promo__label" for="camPromoInput">' + T.promoLabel + '</label>'
      + '    <input id="camPromoInput" class="cam-promo__input" type="text" placeholder="' + T.promoPh + '" data-cam-promo-input autocomplete="off">'
      + '    <p class="cam-promo__msg" data-cam-promo-msg></p>'
      + '    <button type="button" class="cam-promo__apply" data-cam-promo-apply>' + T.apply + '</button>'
      + '    <a class="cam-promo__go" href="' + BASE + 'book">' + T.seePrices + '</a>'
      + '    <button type="button" class="cam-promo__close" data-cam-promo-close>' + T.close + '</button>'
      + '  </div>'
      + '</div>';
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ─────────────────────────── arranque ─────────────────────────── */
  function init() {
    var actions = document.querySelector('.ch-actions');
    if (!actions) return;
    if (!token()) return; // sin sesión: se queda "Iniciar sesión / Registrarse"

    injectCSS();

    var u = user();
    var login = actions.querySelector('.ch-login');
    var signup = actions.querySelector('.ch-signup');
    if (login) login.remove();
    if (signup) signup.remove();

    /* En el menú móvil (.ch-nav) el botón CTA sigue diciendo Registrarse/Sign up;
       si hay sesión debe llevar al perfil y decir Perfil/Profile. */
    document.querySelectorAll('.ch-nav__cta').forEach(function (cta) {
      var txt = (cta.textContent || '').trim();
      if (/^(Registrarse|Sign up)$/i.test(txt)) {
        cta.textContent = EN ? 'Profile' : 'Perfil';
        cta.setAttribute('href', BASE + 'account');
      }
    });

    var wrap = document.createElement('div');
    wrap.className = 'cam-wrap';
    var photo = photoOf(u);
    wrap.innerHTML = ''
      /* pastilla Actividad (escritorio), como la referencia */
      + '<a class="cam-activity" href="' + BASE + 'profile"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M6 3h12a1 1 0 011 1v17l-7-4-7 4V4a1 1 0 011-1z"/></svg>' + T.activity + '</a>'
      + '<button type="button" class="cam-avatar" data-cam-toggle aria-haspopup="true" aria-expanded="false" aria-label="' + T.account + '">'
      + (photo ? '<img src="' + esc(photo) + '" alt="">' : initial(u))
      + '</button>'
      /* flechita que también abre el panel */
      + '<button type="button" class="cam-chevbtn" data-cam-chev aria-label="' + T.account + '"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button>'
      + buildPanel(u);

    var burger = actions.querySelector('.ch-burger');
    if (burger) actions.insertBefore(wrap, burger); else actions.appendChild(wrap);

    document.body.insertAdjacentHTML('beforeend', buildPromo());

    var panel = wrap.querySelector('[data-cam-panel]');
    var toggle = wrap.querySelector('[data-cam-toggle]');
    var promo = document.querySelector('[data-cam-promo]');

    function open(v) {
      if (v) {
        /* position:fixed anclado al avatar: se calcula una sola vez al abrir,
           así el panel nunca "salta" si la página se mueve debajo; en móvil
           (sábana inferior) y en pantalla completa manda el CSS */
        if (panel.classList.contains('is-full') || window.innerWidth <= 520) {
          panel.style.top = ''; panel.style.right = '';
        } else {
          var r = toggle.getBoundingClientRect();
          panel.style.top = (r.bottom + 10) + 'px';
          panel.style.right = Math.max(12, window.innerWidth - r.right) + 'px';
        }
      }
      panel.classList.toggle('is-open', v);
      if (!v) panel.classList.remove('is-full');
      toggle.setAttribute('aria-expanded', v ? 'true' : 'false');
    }

    toggle.addEventListener('click', function (e) {
      e.stopPropagation();
      open(!panel.classList.contains('is-open'));
    });
    var chev = wrap.querySelector('[data-cam-chev]');
    if (chev) chev.addEventListener('click', function (e) {
      e.stopPropagation();
      open(!panel.classList.contains('is-open'));
    });
    /* ✕ para el modo pantalla completa */
    var closeX = document.createElement('button');
    closeX.type = 'button'; closeX.className = 'cam-close'; closeX.textContent = '✕';
    closeX.setAttribute('aria-label', T.close);
    closeX.addEventListener('click', function () { open(false); });
    panel.appendChild(closeX);
    /* en la página de reservar, las 3 rayitas abren este panel a pantalla
       completa (como la referencia) en vez del menú normal */
    var isBook = /\/book(\.html)?$/.test(location.pathname.replace(/\/(pickup|dropoff)$/, ''));
    if (isBook && burger) {
      burger.onclick = null; burger.removeAttribute('onclick');
      burger.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        document.body.classList.remove('ch-open');
        panel.classList.add('is-full');
        open(true);
      });
    }
    document.addEventListener('click', function (e) {
      if (!wrap.contains(e.target)) open(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { open(false); if (promo) promo.classList.remove('is-open'); }
    });
    /* al scrollear la página el panel se cierra con su animación de salida;
       el scroll dentro del propio panel (modo pantalla completa) no lo cierra,
       y al redimensionar/girar se cierra para no quedar mal posicionado */
    addEventListener('scroll', function (e) {
      if (!panel.classList.contains('is-open')) return;
      if (e.target && e.target.nodeType === 1 && panel.contains(e.target)) return;
      open(false);
    }, { passive: true, capture: true });
    /* en móvil el scroll con inercia a veces no dispara 'scroll' hasta el final:
       el gesto táctil fuera del panel lo cierra al instante */
    addEventListener('touchmove', function (e) {
      if (!panel.classList.contains('is-open')) return;
      if (e.target && e.target.nodeType === 1 && panel.contains(e.target)) return;
      open(false);
    }, { passive: true, capture: true });
    /* la rueda/trackpad cierra también (el scroll suave estilo Zoox usa
       scrollTo por frames; con 'wheel' se cierra al primer giro) */
    addEventListener('wheel', function () {
      if (panel.classList.contains('is-open')) open(false);
    }, { passive: true, capture: true });
    addEventListener('resize', function () { open(false); }, { passive: true });

    var signout = panel.querySelector('[data-cam-signout]');
    if (signout) signout.addEventListener('click', function () {
      /* cierra todo rastro de la sesión: cualquier clave vr_* (vr_at, vr_au,
         vr_photo_local, vr_promo, vr_active_booking, etc.) */
      try {
        var del = [];
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (k && k.indexOf('vr_') === 0) del.push(k);
        }
        del.forEach(function (k) { localStorage.removeItem(k); });
      } catch (_) {}
      location.href = BASE || './';
    });

    /* Refresco en vivo del avatar: cuando cualquier página sube una foto emite
       'vr:photo-updated' (misma pestaña) y el cambio de vr_photo_local dispara
       'storage' en las demás pestañas abiertas. */
    function refreshPhoto(src) {
      if (!src) return;
      [wrap.querySelector('.cam-avatar'), panel.querySelector('.cam-face')].forEach(function (el) {
        if (!el) return;
        var img = document.createElement('img');
        img.src = src; img.alt = '';
        el.textContent = '';
        el.appendChild(img);
      });
    }
    window.addEventListener('vr:photo-updated', function (e) {
      refreshPhoto((e.detail && e.detail.src) || photoOf(user()));
    });
    window.addEventListener('storage', function (e) {
      if (e.key === 'vr_photo_local' && e.newValue) refreshPhoto(e.newValue);
    });

    var promosBtn = panel.querySelector('[data-cam-promos]');
    if (promosBtn && promo) {
      var input = promo.querySelector('[data-cam-promo-input]');
      var msg = promo.querySelector('[data-cam-promo-msg]');
      promosBtn.addEventListener('click', function () {
        open(false);
        promo.classList.add('is-open');
        if (msg) { msg.textContent = ''; msg.classList.remove('is-ok'); }
        if (input) setTimeout(function () { input.focus(); }, 60);
      });
      promo.addEventListener('click', function (e) {
        if (e.target === promo) promo.classList.remove('is-open');
      });
      var closeBtn = promo.querySelector('[data-cam-promo-close]');
      if (closeBtn) closeBtn.addEventListener('click', function () { promo.classList.remove('is-open'); });
      var applyBtn = promo.querySelector('[data-cam-promo-apply]');
      if (applyBtn) applyBtn.addEventListener('click', function () {
        var code = (input ? input.value : '').trim().toUpperCase();
        if (!code) { msg.textContent = T.promoBad; msg.classList.remove('is-ok'); return; }
        try { localStorage.setItem('vr_promo', code); } catch (_) {}
        msg.textContent = T.promoOk;
        msg.classList.add('is-ok');
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* ════════════════════════════════════════════════════════════════════
   Banner de cookies / consentimiento (ES/EN)
   Aparece una sola vez; guarda la decisión en localStorage. Si el usuario
   acepta, los scripts no esenciales (analytics, publicidad) pueden leer
   'cir_cookie_consent' antes de cargarse. Las cookies esenciales (sesión,
   seguridad, preferencias) no requieren consentimiento.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var KEY = 'cir_cookie_consent';
  try { if (localStorage.getItem(KEY)) return; } catch (_) { return; }

  var EN = (document.documentElement.lang || 'es').toLowerCase().indexOf('en') === 0;
  var T = EN ? {
    msg: 'We use cookies to keep you signed in and improve your experience. You can accept or reject non-essential ones.',
    accept: 'Accept',
    reject: 'Reject',
    more: 'Privacy'
  } : {
    msg: 'Usamos cookies para mantener tu sesión y mejorar tu experiencia. Puedes aceptar o rechazar las no esenciales.',
    accept: 'Aceptar',
    reject: 'Rechazar',
    more: 'Privacidad'
  };

  var CSS = ''
    + '.cir-cookie{position:fixed;left:0;right:0;bottom:0;z-index:10000;padding:18px 20px 20px;font-family:Inter,system-ui,sans-serif;color:#eceef2;}'
    + '.cir-cookie__box{max-width:900px;margin:0 auto;background:rgba(14,17,22,.92);border-radius:20px;box-shadow:0 -10px 40px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.04);padding:18px 20px;display:flex;gap:18px;align-items:center;justify-content:space-between;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);}'
    + '.cir-cookie__icon{flex:0 0 auto;width:52px;height:52px;display:flex;align-items:center;justify-content:center;color:#f5d77a;}'
    + '.cir-cookie__icon svg{width:44px;height:44px;}'
    + '.cir-cookie__body{flex:1;min-width:0;}'
    + '.cir-cookie__title{margin:0 0 4px;font:700 15px/1.3 Inter,system-ui,sans-serif;color:#fff;}'
    + '.cir-cookie__text{margin:0;font-size:13px;line-height:1.5;color:rgba(236,238,242,.8);}'
    + '.cir-cookie__text a{color:#f5d77a;text-decoration:underline;transition:color .15s;}'
    + '.cir-cookie__text a:hover{color:#fff;}'
    + '.cir-cookie__btns{flex:0 0 auto;display:flex;gap:10px;flex-wrap:wrap;}'
    + '.cir-cookie__btn{padding:11px 20px;border-radius:999px;border:1px solid rgba(255,255,255,.16);background:transparent;color:#eceef2;font:600 13px/1 Inter,system-ui,sans-serif;cursor:pointer;transition:all .18s;}'
    + '.cir-cookie__btn:hover{border-color:rgba(212,175,55,.7);color:#f5d77a;background:rgba(212,175,55,.08);}'
    + '.cir-cookie__btn--gold{background:linear-gradient(145deg,#f2d577,#d4af37 55%,#b8922c);color:#241c05;border:none;font-weight:700;box-shadow:0 4px 14px rgba(212,175,55,.25);}'
    + '.cir-cookie__btn--gold:hover{color:#241c05;filter:brightness(1.08);background:linear-gradient(145deg,#f5d77a,#d4af37 55%,#b8922c);}'
    + '@media(max-width:720px){.cir-cookie{padding:0;}.cir-cookie__box{flex-direction:column;align-items:flex-start;gap:14px;max-width:none;margin:0;border-radius:0;padding:18px;}.cir-cookie__btns{width:100%;justify-content:flex-end;}}';

  var st = document.createElement('style');
  st.textContent = CSS;
  document.head.appendChild(st);

  var iconSVG = '<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 21c4.97 0 9-4.03 9-9 0-.55-.45-1-1-1h-.5c-.83 0-1.5-.67-1.5-1.5v-.5c0-.83-.67-1.5-1.5-1.5h-.5c-.55 0-1-.45-1-1v-.5c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.5c0 .55-.45 1-1 1h-.5c-.83 0-1.5.67-1.5 1.5v.5c0 .55-.45 1-1 1h-.5c-.55 0-1 .45-1 1 0 4.97 4.03 9 9 9z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9" cy="10" r="1.1" fill="currentColor"/><circle cx="15" cy="11" r="1.1" fill="currentColor"/><circle cx="12" cy="15" r="1.1" fill="currentColor"/><circle cx="16" cy="16" r="1.1" fill="currentColor"/></svg>';
  var title = EN ? 'Your privacy matters' : 'Tu privacidad importa';

  var wrap = document.createElement('div');
  wrap.className = 'cir-cookie';
  wrap.innerHTML = ''
    + '<div class="cir-cookie__box">'
    + '  <div class="cir-cookie__icon">' + iconSVG + '</div>'
    + '  <div class="cir-cookie__body">'
    + '    <p class="cir-cookie__title">' + title + '</p>'
    + '    <p class="cir-cookie__text">' + T.msg + ' <a href="' + (EN ? 'en/privacy' : 'privacy') + '.html">' + T.more + '</a>.</p>'
    + '  </div>'
    + '  <div class="cir-cookie__btns">'
    + '    <button type="button" class="cir-cookie__btn" data-cookie-reject>' + T.reject + '</button>'
    + '    <button type="button" class="cir-cookie__btn cir-cookie__btn--gold" data-cookie-accept>' + T.accept + '</button>'
    + '  </div>'
    + '</div>';
  document.body.appendChild(wrap);

  /* Animación de entrada */
  wrap.style.opacity = '0';
  wrap.style.transform = 'translateY(24px)';
  requestAnimationFrame(function () {
    wrap.style.transition = 'transform .45s cubic-bezier(.22,1,.36,1), opacity .35s ease';
    wrap.style.opacity = '1';
    wrap.style.transform = 'translateY(0)';
  });

  function close(value) {
    try { localStorage.setItem(KEY, value); } catch (_) {}
    wrap.style.transition = 'transform .35s ease, opacity .35s ease';
    wrap.style.transform = 'translateY(110%)';
    wrap.style.opacity = '0';
    setTimeout(function () { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }, 360);
  }

  wrap.querySelector('[data-cookie-accept]').addEventListener('click', function () { close('accepted'); });
  wrap.querySelector('[data-cookie-reject]').addEventListener('click', function () { close('rejected'); });
})();

/* ════════════════════════════════════════════════════════════════════
   Popup de bienvenida: $10 de descuento en el primer viaje (2026-11-07;
   antes 2 viajes gratis de hasta 5 millas / 30% de miembros)
   Solo en la página de inicio, una vez por sesión.
   Al aceptar guarda el correo y redirige a registro.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  /* Oferta retirada (dueño 2026-12-22, "quita la oferta de 10$ off"): la ventana ya no sale. */
  return;
  var CLOSED = 'cir_promo_popup_closed';
  try {
    if (sessionStorage.getItem(CLOSED) || localStorage.getItem(CLOSED) || localStorage.getItem('vr_at')) return;
  } catch (_) { return; }

  var path = location.pathname;
  /* /en/ también es inicio: antes solo contaba '/', así que el popup en inglés
     (con su texto y su logo ../) nunca salía en la portada EN */
  var isHome = /\/index\.html$/.test(path) || path === '/' || /^\/en\/?$/.test(path) || /\/cruisewebsite\/?$/.test(path) || /\/cruisewebsite\/index\.html$/.test(path);
  if (!isHome) return;

  var EN = (document.documentElement.lang || 'es').toLowerCase().indexOf('en') === 0;
  var T = EN ? {
    pretitle: 'Get',
    title: '$10 OFF',
    subtitle: 'your first ride',
    text: 'Sign up and the discount will be applied automatically to your first ride.',
    email: 'Your email address',
    cta: 'Get $10 off',
    no: 'No, thanks'
  } : {
    pretitle: 'Obtén',
    title: '$10 OFF',
    subtitle: 'en tu primer viaje',
    text: 'Regístrate y el descuento se aplicará automáticamente a tu primer viaje.',
    email: 'Tu correo electrónico',
    cta: 'Obtener $10 de descuento',
    no: 'No, gracias'
  };

  var logoSrc = EN ? '../assets/media/logo-icon.png' : 'assets/media/logo-icon.png';

  var CSS = ''
    + '.cir-promo-overlay{position:fixed;inset:0;z-index:20000;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(0,0,0,.55);opacity:0;transition:opacity .55s ease;}'
    + '.cir-promo-overlay.is-open{opacity:1;}'
    + '.cir-promo{position:relative;width:100%;max-width:460px;box-sizing:border-box;background:rgba(14,17,22,.88);border:1px solid rgba(255,255,255,.08);border-radius:24px;padding:52px 36px;text-align:center;box-shadow:0 28px 80px rgba(0,0,0,.45);color:#eceef2;font-family:Inter,system-ui,sans-serif;backdrop-filter:blur(24px);-webkit-backdrop-filter:blur(24px);opacity:0;transform:translateY(40px) scale(.9);transition:opacity .65s ease,transform .65s cubic-bezier(.16,1,.3,1);}'
    + '.cir-promo-overlay.is-open .cir-promo{opacity:1;transform:translateY(0) scale(1);}'
    + '.cir-promo__close{position:absolute;top:14px;right:18px;width:36px;height:36px;border:none;background:none;color:rgba(236,238,242,.55);font-size:24px;line-height:1;cursor:pointer;transition:color .15s;}'
    + '.cir-promo__close:hover{color:#fff;}'
    + '.cir-promo__logo{height:88px;width:auto;margin:0 auto 24px;display:block;}'
    + '.cir-promo__pretitle{margin:0 0 2px;font:600 13px/1 Inter,system-ui,sans-serif;color:#999;text-transform:uppercase;letter-spacing:1.5px;}'
    + '.cir-promo__title{margin:0;font:800 42px/1 Cinzel,Georgia,serif;color:#fff;letter-spacing:-1px;}'
    + '.cir-promo__subtitle{margin:8px 0 0;font:700 16px/1 Inter,system-ui,sans-serif;color:#f5d77a;text-transform:uppercase;letter-spacing:.5px;}'
    + '.cir-promo__text{margin:18px 0 24px;font-size:14px;line-height:1.5;color:rgba(236,238,242,.75);}'
    + '.cir-promo__input{width:100%;padding:14px 16px;margin-bottom:16px;background:rgba(23,25,31,.85);border:none;border-radius:14px;color:#fff;font:500 14px/1 Inter,system-ui,sans-serif;outline:none;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);}'
    + '.cir-promo__input:focus{box-shadow:inset 0 0 0 1px rgba(212,175,55,.5);}'
    + '.cir-promo__cta{display:block;width:100%;padding:16px 20px;border:none;border-radius:16px;background:linear-gradient(145deg,#f2d577,#d4af37 55%,#b8922c);color:#241c05;font:800 16px/1 Inter,system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 18px rgba(212,175,55,.25);transition:filter .15s;}'
    + '.cir-promo__cta:hover{filter:brightness(1.08);}'
    + '.cir-promo__no{display:block;width:100%;margin-top:16px;padding:8px;border:none;background:none;color:rgba(236,238,242,.55);font:500 13px/1 Inter,system-ui,sans-serif;cursor:pointer;transition:color .15s;}'
    + '.cir-promo__no:hover{color:#fff;}'
    + '@media(max-width:480px){.cir-promo{max-width:320px;padding:34px 20px;border-radius:18px;}.cir-promo__title{font-size:30px;}.cir-promo__subtitle{font-size:13px;}.cir-promo__text{font-size:13px;margin:14px 0 18px;}.cir-promo__logo{height:56px;margin-bottom:16px;}.cir-promo__input{padding:12px 14px;margin-bottom:12px;font-size:13px;}.cir-promo__cta{padding:13px 16px;font-size:14px;}.cir-promo__pretitle{font-size:11px;}}';

  var st = document.createElement('style');
  st.textContent = CSS;
  document.head.appendChild(st);

  var overlay = document.createElement('div');
  overlay.className = 'cir-promo-overlay';
  overlay.innerHTML = ''
    + '<div class="cir-promo">'
    + '  <button type="button" class="cir-promo__close" aria-label="Cerrar">×</button>'
    + '  <img src="' + logoSrc + '" alt="CruiseInRide" class="cir-promo__logo">'
    + '  <p class="cir-promo__pretitle">' + T.pretitle + '</p>'
    + '  <h2 class="cir-promo__title">' + T.title + '</h2>'
    + '  <p class="cir-promo__subtitle">' + T.subtitle + '</p>'
    + '  <p class="cir-promo__text">' + T.text + '</p>'
    + '  <input type="email" class="cir-promo__input" placeholder="' + T.email + '" autocomplete="email">'
    + '  <button type="button" class="cir-promo__cta">' + T.cta + '</button>'
    + '  <button type="button" class="cir-promo__no">' + T.no + '</button>'
    + '</div>';

  function lockScroll() {
    try {
      var y = window.scrollY || window.pageYOffset || 0;
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.top = '-' + y + 'px';
      document.body.style.left = '0';
      document.body.style.right = '0';
      document.body.setAttribute('data-cir-scroll-y', String(y));
    } catch (_) {}
  }
  function unlockScroll() {
    try {
      var y = parseInt(document.body.getAttribute('data-cir-scroll-y') || '0', 10) || 0;
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.left = '';
      document.body.style.right = '';
      document.body.removeAttribute('data-cir-scroll-y');
      window.scrollTo(0, y);
    } catch (_) {}
  }

  function hide() {
    try { sessionStorage.setItem(CLOSED, '1'); } catch (_) {}
    overlay.classList.remove('is-open');
    setTimeout(function () {
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      unlockScroll();
    }, 400);
  }

  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) hide();
  });

  setTimeout(function () {
    lockScroll();
    document.body.appendChild(overlay);
    /* Forzar reflow para que la transición de entrada sí se ejecute */
    void overlay.offsetWidth;
    overlay.classList.add('is-open');
  }, 4000);

  var cta = overlay.querySelector('.cir-promo__cta');
  var no = overlay.querySelector('.cir-promo__no');
  var closeX = overlay.querySelector('.cir-promo__close');
  var input = overlay.querySelector('.cir-promo__input');

  cta.addEventListener('click', function () {
    var email = input ? input.value.trim() : '';
    try {
      if (email) localStorage.setItem('vr_promo_email', email);
      localStorage.setItem('vr_promo', 'FIRST10');
    } catch (_) {}
    /* relativo a la portada de su idioma: / → /auth, /en/ → /en/auth
       (el 'en/auth' de antes, visto desde /en/, iba a /en/en/auth) */
    location.href = 'auth';
  });

  no.addEventListener('click', hide);
  closeX.addEventListener('click', hide);
})();

/* Header como el de home: transparente arriba, glass sedoso al hacer scroll.
   En las páginas de cuenta no se carga home.js, así que la clase ch-scrolled
   nunca llegaba y el menú/header quedaba sin fondo. */
(function () {
  'use strict';
  var header = document.querySelector('.cruise-header');
  if (!header) return;
  var onScroll = function () {
    header.classList.toggle('ch-scrolled', window.scrollY > 50);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
})();
