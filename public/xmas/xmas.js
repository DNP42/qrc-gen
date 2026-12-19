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
    '.dnp-xmas-off .dnp-xmas-snow{display:none}' +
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

  function init() {
    var st = document.createElement('style');
    st.setAttribute('data-dnp-xmas', '');
    st.textContent = css;
    document.head.appendChild(st);
    var root = document.documentElement;
    if (off) root.classList.add('dnp-xmas-off');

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
