/* Christmas decoration. Self-expiring: active 2026-12-01 to 2027-01-06 23:59 local time.
   Remove early: delete this file and its one <script> include. Test: ?xmas-test=YYYY-MM-DD */
(function () {
  'use strict';
  var START = '2026-12-01', END = '2027-01-06';
  var today = new Date(), iso;
  try {
    var q = /[?&]xmas-test=(\d{4}-\d{2}-\d{2})(?:&|#|$)/.exec(location.search);
    if (q) iso = q[1];
  } catch (e) {}
  if (!iso) {
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    iso = today.getFullYear() + '-' + p(today.getMonth() + 1) + '-' + p(today.getDate());
  }
  if (iso < START || iso > END) return;
  if (window.__dnpXmas) return;
  window.__dnpXmas = true;

  var KEY = 'dnp-xmas-off';
  function stored() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function store(v) { try { if (v) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch (e) {} }
  var off = stored();
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var phone = window.matchMedia && matchMedia('(max-width: 640px)').matches;

  var css =
    '.dnp-xmas-snow{position:fixed;top:0;left:0;width:100%;height:100%;overflow:hidden;pointer-events:none;z-index:900;contain:strict}' +
    '.dnp-xmas-flake{position:absolute;top:-12px;border-radius:50%;background:#fff;opacity:.55;will-change:transform;animation:dnp-xmas-fall linear infinite}' +
    '@keyframes dnp-xmas-fall{from{transform:translate3d(0,-12px,0)}to{transform:translate3d(var(--dx,20px),calc(100vh + 24px),0)}}' +
    '.dnp-xmas-off .dnp-xmas-snow,.dnp-xmas-off .dnp-xmas-garland{display:none}' +
    '.dnp-xmas-garland{position:absolute;top:0;left:0;right:0;height:6px;pointer-events:none;z-index:899;' +
    'background:radial-gradient(circle at 12px 3px,#d63a3a 0 2.5px,transparent 3px) 0 0/48px 6px repeat-x,' +
    'radial-gradient(circle at 24px 3px,#f5c542 0 2.5px,transparent 3px) 0 0/48px 6px repeat-x,' +
    'radial-gradient(circle at 36px 3px,#2fa866 0 2.5px,transparent 3px) 0 0/48px 6px repeat-x,' +
    'linear-gradient(#2fa866,#2fa866) 0 2px/100% 2px no-repeat;opacity:.85}' +
    '.dnp-xmas-toggle{position:fixed;left:12px;bottom:12px;width:36px;height:36px;padding:0;border:1px solid rgba(255,255,255,.35);border-radius:50%;' +
    'background:rgba(20,20,30,.72);color:#fff;font:16px/1 sans-serif;cursor:pointer;z-index:901;display:inline-flex;align-items:center;justify-content:center;opacity:.8}' +
    '.dnp-xmas-toggle:hover,.dnp-xmas-toggle:focus-visible{opacity:1}' +
    '.dnp-xmas-toggle:focus-visible{outline:2px solid #f5c542;outline-offset:2px}' +
    '.dnp-xmas-toggle svg{width:18px;height:18px;display:block}' +
    '.dnp-xmas-off .dnp-xmas-toggle svg{opacity:.45}' +
    '@media print{.dnp-xmas-snow,.dnp-xmas-garland,.dnp-xmas-toggle{display:none!important}}';

  var ORN_Z = 898;
  /* Hanging hats and gifts. Inline SVG only. Hidden with the snow toggle, still under reduced motion. */
  var ORN_PAL = { red: '#d63a3a', dark: '#a82727', green: '#2fa866', gold: '#f5c542', white: '#fff', thread: '#d9b64a', wrap: '#d63a3a' };
  var ORN_OAK = { red: '#8e2a22', dark: '#6e1d17', green: '#4f6b3a', gold: '#c9a24a', white: '#efe6d2', thread: '#b8923a', wrap: '#b08a5a' };
  function ornHat(P) {
    return '<svg viewBox="0 0 32 34" width="100%" height="100%" aria-hidden="true" focusable="false">' +
      '<path d="M16 5Q11 16 5 26L27 26Q22 15 16 5Z" fill="' + P.red + '"/>' +
      '<rect x="3" y="24" width="26" height="7" rx="3.5" fill="' + P.white + '"/>' +
      '<circle cx="16" cy="5" r="3.6" fill="' + P.white + '"/></svg>';
  }
  function ornBox(x, y, w, h, P, body, lid, rib) {
    var cx = x + w / 2, ly = Math.max(3, h * 0.28);
    return '<rect x="' + x + '" y="' + (y + ly - 1) + '" width="' + w + '" height="' + (h - ly + 1) + '" rx="1.5" fill="' + body + '"/>' +
      '<rect x="' + (x - 1.5) + '" y="' + y + '" width="' + (w + 3) + '" height="' + ly + '" rx="1.5" fill="' + lid + '"/>' +
      '<rect x="' + (cx - 2) + '" y="' + y + '" width="4" height="' + h + '" fill="' + rib + '"/>' +
      '<path d="M' + cx + ' ' + (y + 1) + 'C' + (cx - 9) + ' ' + (y - 9) + ' ' + (cx - 12) + ' ' + (y - 1) + ' ' + cx + ' ' + (y + 1) + 'Z" fill="' + rib + '"/>' +
      '<path d="M' + cx + ' ' + (y + 1) + 'C' + (cx + 9) + ' ' + (y - 9) + ' ' + (cx + 12) + ' ' + (y - 1) + ' ' + cx + ' ' + (y + 1) + 'Z" fill="' + rib + '"/>' +
      '<circle cx="' + cx + '" cy="' + (y + 0.5) + '" r="2" fill="' + rib + '"/>';
  }
  function ornGift(P) {
    return '<svg viewBox="0 0 32 34" width="100%" height="100%" aria-hidden="true" focusable="false">' + ornBox(4, 9, 24, 23, P, P.wrap, P.dark, P.gold) + '</svg>';
  }
  function ornPile(P) {
    var g = P.green2 || P.green;
    return '<svg viewBox="0 0 90 72" width="100%" height="100%" aria-hidden="true" focusable="false">' +
      ornBox(4, 34, 44, 36, P, P.wrap, P.dark, P.gold) +
      ornBox(50, 46, 34, 24, P, g, P.green2 ? P.green : '#1f7a4d', P.white === '#fff' ? P.gold : P.white) +
      ornBox(13, 14, 26, 18, P, P.gold === '#f5c542' ? '#f2f2f2' : P.white, P.red, P.red) + '</svg>';
  }
  var ornCss =
    '.dnp-xmas-orn,.dnp-xmas-pile{position:fixed;pointer-events:none;contain:layout style;transition:opacity .35s}' +
    '.dnp-xmas-orn{top:0;left:0;right:0;height:0;z-index:' + ORN_Z + '}' +
    '.dnp-xmas-pile{right:10px;bottom:0;width:80px;height:64px;z-index:' + ORN_Z + '}' +
    '.dnp-xmas-away{opacity:0}' +
    '.dnp-xmas-orn[hidden],.dnp-xmas-pile[hidden]{display:none}' +
    '.dnp-xmas-oi{position:absolute;top:0;width:0}' +
    '.dnp-xmas-sw{position:absolute;top:0;left:0;transform-origin:50% 0;margin-left:calc(var(--s) / -2);width:var(--s);animation:dnp-xmas-sway var(--d) ease-in-out var(--dl) infinite alternate}' +
    '.dnp-xmas-th{display:block;width:1px;margin:0 auto;height:var(--l);background:var(--th);opacity:.85}' +
    '.dnp-xmas-ob{display:block;width:var(--s);height:var(--s)}' +
    '@keyframes dnp-xmas-sway{from{transform:rotate(calc(var(--a) * -1))}to{transform:rotate(var(--a))}}' +
    '@media (prefers-reduced-motion:reduce){.dnp-xmas-sw{animation:none}}' +
    '@media (max-width:640px){.dnp-xmas-pile{display:none}}' +
    '.dnp-xmas-off .dnp-xmas-orn,.dnp-xmas-off .dnp-xmas-pile{display:none}' +
    '@media print{.dnp-xmas-orn,.dnp-xmas-pile{display:none!important}}';
  function ornaments(parent, P) {
    var ph = window.matchMedia && matchMedia('(max-width:640px)').matches;
    var items = ph
      ? [[1.5, 'h', 26, 22], [92, 'h', 70, 24], [96.5, 'g', 28, 22]]
      : [[2, 'h', 34, 34], [5.5, 'g', 70, 30], [9, 'h', 28, 32], [91.5, 'g', 44, 32], [95, 'h', 82, 36], [98.5, 'g', 30, 30]];
    var wrap = document.createElement('div');
    wrap.className = 'dnp-xmas-orn';
    wrap.setAttribute('aria-hidden', 'true');
    var html = '';
    for (var i = 0; i < items.length; i++) {
      var it = items[i], s = it[3];
      html += '<div class="dnp-xmas-oi" style="left:' + it[0] + '%"><div class="dnp-xmas-sw" style="--s:' + s + 'px;--l:' + it[2] + 'px;--th:' + P.thread +
        ';--a:' + (2 + (i % 3)) + 'deg;--d:' + (3.2 + (i * 0.7) % 2.4).toFixed(1) + 's;--dl:-' + ((i * 1.3) % 4).toFixed(1) + 's"><i class="dnp-xmas-th"></i><span class="dnp-xmas-ob">' +
        (it[1] === 'h' ? ornHat(P) : ornGift(P)) + '</span></div></div>';
    }
    wrap.innerHTML = html;
    parent.appendChild(wrap);
    var pile = document.createElement('div');
    pile.className = 'dnp-xmas-pile';
    pile.setAttribute('aria-hidden', 'true');
    pile.innerHTML = ornPile(P);
    parent.appendChild(pile);
    var away = false;
    function chk() {
      var a = (window.pageYOffset || 0) > 90;
      if (a !== away) { away = a; wrap.classList.toggle('dnp-xmas-away', a); }
    }
    window.addEventListener('scroll', chk, { passive: true });
    chk();
    return [wrap, pile];
  }

  function init() {
    var st = document.createElement('style');
    st.setAttribute('data-dnp-xmas', '');
    st.textContent = css + ornCss;
    document.head.appendChild(st);
    var root = document.documentElement;
    if (off) root.classList.add('dnp-xmas-off');
    ornaments(root, ORN_PAL);

    var g = document.createElement('div');
    g.className = 'dnp-xmas-garland';
    g.setAttribute('aria-hidden', 'true');
    root.appendChild(g);

    var snow = null;
    if (!reduce) {
      snow = document.createElement('div');
      snow.className = 'dnp-xmas-snow';
      snow.setAttribute('aria-hidden', 'true');
      var n = phone ? 20 : 40;
      for (var i = 0; i < n; i++) {
        var f = document.createElement('i');
        var s = 3 + Math.random() * 4;
        f.className = 'dnp-xmas-flake';
        f.style.cssText = 'left:' + (Math.random() * 100).toFixed(1) + '%;width:' + s.toFixed(1) + 'px;height:' + s.toFixed(1) +
          'px;animation-duration:' + (9 + Math.random() * 10).toFixed(1) + 's;animation-delay:-' + (Math.random() * 18).toFixed(1) +
          's;opacity:' + (0.35 + Math.random() * 0.35).toFixed(2) + ';--dx:' + (Math.random() * 60 - 30).toFixed(0) + 'px';
        snow.appendChild(f);
      }
      root.appendChild(snow);
    }

    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'dnp-xmas-toggle';
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2v20M4.2 7l15.6 10M19.8 7L4.2 17"/></svg>';
    function sync() {
      var l = (root.lang || 'en').slice(0, 2), L = { sl: ['Vklopi sneg', 'Izklopi sneg'], es: ['Activar la nieve', 'Desactivar la nieve'] }[l] || ['Turn snow on', 'Turn snow off'];
      b.setAttribute('aria-label', off ? L[0] : L[1]);
      b.setAttribute('aria-pressed', off ? 'false' : 'true');
      root.classList.toggle('dnp-xmas-off', off);
    }
    b.addEventListener('click', function () { off = !off; store(off); sync(); });
    sync();
    root.appendChild(b);
  }

  if (document.body) init();
  else document.addEventListener('DOMContentLoaded', init);
})();
