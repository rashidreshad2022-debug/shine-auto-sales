/* 3D scenes made from the dealership's own photos.
   Hero: a real walk-around (six photos of one car) that turns with scroll or drag.
   Services: photo panels and cut-out cars placed at different depths, moved by a shared camera. */
(function () {
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ss(a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }

  /* ---------- hero ---------- */
  var hero = document.querySelector('.hero'), spin = document.querySelector('[data-spin]'), heroOn = false;
  if (hero && spin) {
    var frames = [].slice.call(spin.querySelectorAll('.view')), stages = [].slice.call(document.querySelectorAll('.hero-stage')), N = frames.length;
    var pos = calm ? 0 : -1, drag = 0, hold = null, prog = 0, mx = 0, sx = 0;
    spin.addEventListener('pointerdown', function (e) { hold = e.clientX; spin.setPointerCapture(e.pointerId); spin.classList.add('is-drag'); });
    spin.addEventListener('pointermove', function (e) { if (hold !== null) { drag += (e.clientX - hold) / (spin.clientWidth * .3); hold = e.clientX; } });
    ['pointerup', 'pointercancel'].forEach(function (n) { spin.addEventListener(n, function () { hold = null; spin.classList.remove('is-drag'); drag = Math.round(drag); }); });
    if (!calm) addEventListener('pointermove', function (e) { mx = e.clientX / innerWidth - .5; }, { passive: true });
    new IntersectionObserver(function (e) { heroOn = e[0].isIntersecting; kick(); }).observe(hero);
  }
  function drawHero(dt) {
    var r = hero.getBoundingClientRect(), span = r.height - innerHeight, p = span > 0 ? clamp(-r.top / span, 0, 1) : 0;
    prog += (p - prog) * (calm ? 1 : 1 - Math.exp(-dt * 8)); sx += (mx - sx) * .06;
    var want = (prog < .5 ? ss(.08, .42, prog) * 2 : 2 + ss(.58, .92, prog)) + drag;
    pos += (want - pos) * (calm ? 1 : 1 - Math.exp(-dt * (hold === null ? 5 : 14)));
    var base = Math.floor(pos), u = pos - base;
    frames.forEach(function (f, i) {
      var isA = ((base % N) + N) % N === i, isB = (((base + 1) % N) + N) % N === i, o = isA ? 1 - ss(.5, .72, u) : isB ? ss(.3, .54, u) : 0;
      f.style.opacity = o; f.style.visibility = o < .01 ? 'hidden' : 'visible'; if (o < .01) return;
      var a = isA ? u * 40 : (u - 1) * 40, blur = Math.sin(Math.PI * u) * 5;
      f.style.transform = 'translate(-50%,0) rotateY(' + (a + sx * 9).toFixed(2) + 'deg)'; f.style.filter = blur > .25 ? 'blur(' + blur.toFixed(1) + 'px)' : 'none';
    });
    stages.forEach(function (el, n) { var c = n / (stages.length - 1), o = clamp(1 - (Math.abs(prog - c) - .13) / .1, 0, 1); el.style.opacity = o; el.style.transform = 'translate3d(0,' + (c - prog) * 90 + 'px,0)'; el.style.visibility = o < .02 ? 'hidden' : 'visible'; });
    hero.style.setProperty('--p', prog.toFixed(3));
  }

  /* ---------- service scenes ---------- */
  var scenes = [].slice.call(document.querySelectorAll('[data-real]')).map(function (el, i) {
    var s = { el: el, cam: el.querySelector('.rx-cam'), kind: el.dataset.real, on: false, tx: 0, ty: 0, x: 0, y: 0, spin: 0, vel: 0, from: null, ph: i * 1.7 };
    var zone = el.closest('.svc, .banner') || el;
    if (!calm) { zone.addEventListener('pointermove', function (e) { var r = zone.getBoundingClientRect(); s.tx = (e.clientX - r.left) / r.width - .5; s.ty = (e.clientY - r.top) / r.height - .5; }); zone.addEventListener('pointerleave', function () { s.tx = s.ty = 0; }); }
    el.addEventListener('pointerdown', function (e) { s.from = e.clientX; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', function (e) { if (s.from !== null) { s.vel = (e.clientX - s.from) * .16; s.from = e.clientX; } });
    ['pointerup', 'pointercancel'].forEach(function (n) { el.addEventListener(n, function () { s.from = null; }); });
    new IntersectionObserver(function (e) { s.on = e[0].isIntersecting; kick(); }, { rootMargin: '80px' }).observe(el);
    s.cars = [].slice.call(el.querySelectorAll('[data-orbit]')); s.wheel = el.querySelector('.rx-wheel img'); s.pay = el.querySelector('[data-pay]'); s.term = el.querySelector('[data-term]'); s.fill = el.querySelector('[data-fill]');
    return s;
  });
  function pay(n) { var r = .08 / 12; return 15000 * r / (1 - Math.pow(1 + r, -n)); }
  function drawScene(s, t) {
    s.x += (s.tx - s.x) * .07; s.y += (s.ty - s.y) * .07; s.spin = clamp(s.spin + s.vel, -38, 38); s.vel *= .88; if (s.from === null) s.spin *= .97;
    s.cam.style.transform = 'rotateX(' + (3 - s.y * 9).toFixed(2) + 'deg) rotateY(' + (Math.sin(t * .55 + s.ph) * 5 + s.x * 20 + s.spin).toFixed(2) + 'deg)';
    if (s.cars.length) { // two cars trade places
      var q = t / 5.5, n = Math.floor(q), f = ss(0, .42, q - n), w = s.el.clientWidth;
      s.cars.forEach(function (c, i) { var a = (n + f + i) * Math.PI + .5, z = Math.sin(a); c.style.transform = 'translate3d(' + (Math.cos(a) * w * .21).toFixed(1) + 'px,' + (-(1 - z) * w * .012).toFixed(1) + 'px,' + (z * 130 + 40).toFixed(1) + 'px)'; c.style.zIndex = z > 0 ? 3 : 2; c.style.filter = 'brightness(' + (.86 + z * .14).toFixed(2) + ')'; });
    }
    if (s.wheel) { var k = Math.sin(t * .7); s.wheel.style.transform = 'rotate(' + (k * 150).toFixed(1) + 'deg)'; s.wheel.parentNode.style.setProperty('--roll', (k * 26).toFixed(1) + 'px'); }
    if (s.pay) { var m = 48 + Math.round(18 - 18 * Math.cos(t * .5)); if (m !== s.m) { s.m = m; s.pay.textContent = '$' + pay(m).toFixed(2); s.term.textContent = m; s.fill.style.width = (m - 36) / 60 * 100 + '%'; } }
  }

  var busy = false, last = 0;
  function kick() { if (!busy) { busy = true; requestAnimationFrame(loop); } }
  function loop(now) {
    busy = false; var dt = Math.min(.05, (now - last) / 1000), any = heroOn; last = now;
    if (heroOn) drawHero(dt);
    scenes.forEach(function (s) { if (s.on) { any = true; drawScene(s, calm ? 1 : now / 1000); } });
    if (any && !document.hidden) kick();
  }
  document.addEventListener('visibilitychange', kick);
})();
