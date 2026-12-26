(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches, money = function (n) { return '$' + Math.round(n).toLocaleString('en-CA'); };

  /* menu + header */
  var burger = $('.burger'), top = $('.top');
  burger.addEventListener('click', function () { var o = document.body.classList.toggle('menu'); burger.setAttribute('aria-expanded', o); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('menu')) burger.click(); });
  var onS = function () { top.classList.toggle('stuck', scrollY > 40); }; addEventListener('scroll', onS, { passive: true }); onS();

  /* today's hours, in the dealership's own time zone */
  (function () {
    var p = {}; new Intl.DateTimeFormat('en-US', { timeZone: 'America/Toronto', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    var t = +p.hour + p.minute / 60, close = p.weekday === 'Sun' ? 0 : p.weekday === 'Sat' ? 17 : 19;
    var s = !close ? 'Closed today (Sunday)' : 'Today 10:00 AM – ' + (close - 12) + ':00 PM';
    $$('[data-today]').forEach(function (el) { el.textContent = s; el.classList.toggle('open', !!close && t >= 10 && t < close); });
  })();

  /* 3D tilt */
  if (!calm && matchMedia('(hover: hover)').matches) $$('.tilt').forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, k = r.width > 500 ? 5 : 11;
      el.style.setProperty('--ry', (x - .5) * k + 'deg'); el.style.setProperty('--rx', (.5 - y) * k + 'deg'); el.style.setProperty('--gx', x * 100 + '%'); el.style.setProperty('--gy', y * 100 + '%');
    });
    el.addEventListener('pointerleave', function () { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); });
  });

  /* coverflow */
  $$('[data-flow]').forEach(function (box) {
    var cards = $$('.card', box), at = 0, cur = 0, start = null, moved = 0, raf;
    function draw() {
      var w = cards[0].offsetWidth;
      cards.forEach(function (c, i) {
        var o = i - cur, a = Math.abs(o), s = Math.sign(o), m = Math.min(a, 1);
        c.style.transform = 'translate(-50%,0) translateX(' + (s * (m * w * .82 + Math.max(0, a - 1) * w * .5)) + 'px) translateZ(' + (-m * 190 - Math.max(0, a - 1) * 110) + 'px) rotateY(' + (-s * m * 42) + 'deg)';
        c.style.zIndex = 50 - Math.round(a * 2); c.style.opacity = a > 3.6 ? 0 : 1; c.style.setProperty('--dim', Math.min(.62, a * .26)); c.style.pointerEvents = a > 3.6 ? 'none' : '';
        c.tabIndex = Math.round(a) === 0 ? 0 : -1;
      });
    }
    function run() { cur += (at - cur) * .13; if (Math.abs(at - cur) < .002) { cur = at; draw(); raf = 0; return; } draw(); raf = requestAnimationFrame(run); }
    function go(n) { at = Math.max(0, Math.min(cards.length - 1, n)); if (calm) { cur = at; draw(); } else if (!raf) raf = requestAnimationFrame(run); }
    var nav = box.parentNode; $('[data-prev]', nav).onclick = function () { go(Math.round(at) - 1); }; $('[data-next]', nav).onclick = function () { go(Math.round(at) + 1); };
    box.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') go(Math.round(at) - 1); if (e.key === 'ArrowRight') go(Math.round(at) + 1); });
    box.addEventListener('dragstart', function (e) { e.preventDefault(); });
    box.addEventListener('pointerdown', function (e) { start = { x: e.clientX, at: at }; moved = 0; });
    addEventListener('pointermove', function (e) { if (!start) return; moved = e.clientX - start.x; go(start.at - moved / (cards[0].offsetWidth * .7)); });
    ['pointerup', 'pointercancel'].forEach(function (n) { addEventListener(n, function () { if (start) { start = null; go(Math.round(at)); } }); });
    cards.forEach(function (c, i) { c.addEventListener('click', function (e) { if (Math.abs(moved) > 6) e.preventDefault(); else if (Math.round(cur) !== i) { e.preventDefault(); go(i); } }); });
    addEventListener('resize', draw); at = cur = 2; draw(); box.classList.add('ready');
  });

  /* background video loads only when it is near the screen */
  $$('video[data-lazy]').forEach(function (v) { if (calm) return; new IntersectionObserver(function (e) { if (e[0].isIntersecting) { if (!v.src) v.src = v.getAttribute('src-later'); v.play().catch(function () {}); } else v.pause(); }, { rootMargin: '200px' }).observe(v); });

  /* inventory */
  var ff = $('[data-filters]');
  if (ff) {
    var wrap = $('[data-cards]'), all = $$('.card', wrap), sort = $('[data-sort]'), qs = new URLSearchParams(location.search);
    qs.forEach(function (v, k) { var el = ff.elements[k]; if (!el || !v) return; if (el.tagName === 'SELECT') { var o = [].slice.call(el.options).find(function (o) { return o.text.toLowerCase() === v.toLowerCase(); }); if (!o) { o = new Option(v, v); el.add(o); } el.value = o.value; } else el.value = v; });
    var apply = function () {
      var g = function (n) { return ff.elements[n].value; }, q = g('q').toLowerCase().split(/\s+/).filter(Boolean), mp = +g('max'), mk = +g('maxkm'), n = 0;
      $('[data-pv]').textContent = mp >= 40000 ? 'Any' : money(mp); $('[data-kv]').textContent = mk >= 300000 ? 'Any' : mk.toLocaleString('en-CA') + ' km';
      all.forEach(function (c) {
        var d = c.dataset, hay = (d.text + ' ' + d.body + ' ' + d.drive + ' ' + d.trans).toLowerCase();
        var ok = (!g('make') || d.make.toLowerCase() === g('make').toLowerCase()) && (!g('body') || d.body === g('body')) && (!g('trans') || d.trans === g('trans')) && (!g('drive') || d.drive === g('drive')) && (mp >= 40000 || +d.price <= mp) && (mk >= 300000 || +d.km <= mk) && q.every(function (w) { return hay.indexOf(w) > -1; });
        c.hidden = !ok; n += ok;
      });
      $('[data-count]').textContent = n + (n === 1 ? ' vehicle' : ' vehicles'); $('[data-none]').hidden = n > 0;
    };
    ff.addEventListener('input', apply); ff.addEventListener('reset', function () { setTimeout(apply); }); ff.addEventListener('submit', function (e) { e.preventDefault(); });
    sort.addEventListener('change', function () { var k = sort.value.replace('-', ''), s = sort.value[0] === '-' ? -1 : 1; (k ? all.slice().sort(function (a, b) { return s * (a.dataset[k] - b.dataset[k]); }) : all).forEach(function (c) { wrap.appendChild(c); }); });
    apply();
  }

  /* gallery */
  $$('[data-gallery]').forEach(function (g) { var im = $('.shot img', g), bs = $$('.thumbs button', g); bs.forEach(function (b) { b.onclick = function () { im.src = b.dataset.src; bs.forEach(function (x) { x.removeAttribute('aria-current'); }); b.setAttribute('aria-current', 'true'); }; }); });

  /* loan calculator */
  $$('[data-calc]').forEach(function (c) {
    function run() {
      var v = function (n) { return Math.max(0, parseFloat(c.elements[n].value) || 0); }, P = Math.max(0, v('price') - v('down')), r = v('rate') / 1200, n = Math.round(v('term'));
      var m = n ? (r ? P * r / (1 - Math.pow(1 + r, -n)) : P / n) : 0, t = m * n;
      $('[data-m]', c).textContent = n ? '$' + m.toFixed(2).replace(/\B(?=(\d{3})+\.)/g, ',') : '–'; $('[data-i]', c).textContent = n ? money(t - P) : '–'; $('[data-t]', c).textContent = n ? money(t) : '–';
      $('[data-bar]', c).style.width = (t ? P / t * 100 : 100) + '%';
    }
    c.addEventListener('input', run); c.addEventListener('submit', function (e) { e.preventDefault(); }); run();
  });

  /* forms */
  $$('[data-form]').forEach(function (fm) {
    var st = $('.form-status', fm), steps = $$('.step', fm), at = 0;
    function show() {
      steps.forEach(function (s, i) { s.hidden = i !== at; }); $$('.step-bar li', fm).forEach(function (l, i) { l.classList.toggle('on', i === at); l.classList.toggle('done', i < at); });
      $('[data-back]', fm).hidden = !at; $('[data-fwd]', fm).hidden = at === steps.length - 1; $('[data-send]', fm).hidden = at < steps.length - 1;
    }
    function valid(root) { var bad = $$('input,select,textarea', root).find(function (e) { return !e.checkValidity(); }); if (bad) bad.reportValidity(); return !bad; }
    if (steps.length) {
      show();
      $('[data-fwd]', fm).onclick = function () { if (valid(steps[at])) { at++; show(); fm.scrollIntoView({ block: 'start' }); } };
      $('[data-back]', fm).onclick = function () { at--; show(); fm.scrollIntoView({ block: 'start' }); };
    }
    fm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (steps.length && at < steps.length - 1) { $('[data-fwd]', fm).click(); return; }
      if (!valid(steps.length ? steps[at] : fm)) return;
      var subject = fm.dataset.form, data = {}; new FormData(fm).forEach(function (v, k) { if (String(v).trim()) data[k] = v; });
      if (SHINE.endpoint) {
        st.textContent = 'Sending…';
        fetch(SHINE.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(Object.assign({ subject: subject }, data)) })
          .then(function (r) { if (!r.ok) throw 0; st.textContent = 'Sent. We will get back to you soon.'; fm.reset(); if (steps.length) { at = 0; show(); } })
          .catch(function () { st.textContent = 'That did not go through. Please call (416) 699-9444 or try again.'; });
      } else {
        st.textContent = 'This is a design preview, so nothing was sent. Please call (416) 699-9444.';
      }
    });
  });
})();
