function horizon(band, beams, sky) {
  var bctx = band.getContext('2d');
  var ctx = beams.getContext('2d');
  var starSheet = document.createElement('canvas');
  var sctx = starSheet.getContext('2d');
  var portrait = hero.querySelector('.hero-portrait');
  var underLayers = [
    { lane: 40, lw: 110, a: 0.5, floor: 0.04, power: 1.1, blur: 60 },
    { lane: 24, lw: 78, a: 0.62, floor: 0.03, power: 1.2, blur: 42 },
    { lane: 9, lw: 52, a: 0.96, floor: 0.03, power: 1.2, blur: 26 },
    { lane: 1, lw: 17, a: 0.9, floor: 0.5, power: 1, blur: 8 },
  ];
  var glowTones = {};
  var pal = {};
  var dpr = 1;
  var bandScale = 1;
  var w = 0;
  var h = 0;
  var top = 0;
  var R = 0;
  var cx = 0;
  var cy = 0;
  var t0 = 0;
  var span = 0;
  var gx = 0;
  var tg = 0;
  var sg = 0;
  var sigma = 1;
  var glowSigma = 1;
  var reach = 1;
  var u = 1;
  var load = 0.016;
  var parts = [];
  var stars = [];
  var raf = 0;
  var cleared = true;
  var last = 0;
  var visible = true;

  function rnd(min, max) {
    return min + Math.random() * (max - min);
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function readTones() {
    glowTones = {
      hot: token('--tone-hot'),
      body: token('--tone-body'),
      edge: token('--tone-edge'),
      haze: token('--tone-haze'),
      shine: token('--tone-shine'),
      white: token('--tone-white'),
      star: token('--tone-star'),
      near: [token('--tone-near-1'), token('--tone-near-2'), token('--tone-near-3')],
    };
    pal = {
      far: [token('--tone-far-1'), token('--tone-far-2'), token('--tone-far-3')],
      shineGain: parseFloat(token('--hz-shine')),
      stars: token('--hz-stars') === '1',
      under:
        token('--hz-under') === '1'
          ? underLayers.map(function (layer, i) {
              return Object.assign({ tone: token('--tone-under-' + (i + 1)) }, layer);
            })
          : [],
    };
  }

  function pull(s) {
    var d = (s - sg) / sigma;
    return 1 / (1 + d * d);
  }

  function angle(theta) {
    return Math.PI / 2 - theta;
  }

  function arc(g, lane, from, to) {
    g.beginPath();
    g.arc(cx, cy - top, R - lane, angle(from), angle(to), true);
    g.stroke();
  }

  function ramp(tone, a, floor, power, wave) {
    var grad = bctx.createLinearGradient(-80, 0, w + 80, 0);
    for (var i = 0; i <= 32; i++) {
      var x = -80 + ((w + 160) * i) / 32;
      var d = (x - gx) / glowSigma;
      var v = a * (floor + (1 - floor) * Math.pow(1 / (1 + d * d), power));
      if (wave) v *= 0.5 + 0.5 * Math.sin(wave.k * x + wave.p);
      grad.addColorStop(i / 32, 'rgba(' + tone + ',' + clamp(v, 0, 1).toFixed(3) + ')');
    }
    return grad;
  }

  function drawShine(hx, hy) {
    var rad = clamp(w * 0.42, 240, 640);
    var glow = bctx.createRadialGradient(0, 0, 0, 0, 0, rad);
    glow.addColorStop(0, 'rgba(' + glowTones.shine + ',' + pal.shineGain + ')');
    glow.addColorStop(0.3, 'rgba(' + glowTones.shine + ',' + pal.shineGain * 0.45 + ')');
    glow.addColorStop(1, 'rgba(' + glowTones.shine + ',0)');
    bctx.save();
    bctx.translate(hx, hy);
    bctx.rotate(-tg);
    bctx.scale(1, 0.42);
    bctx.fillStyle = glow;
    bctx.fillRect(-rad, -rad, rad * 2, rad * 2);
    bctx.restore();
  }

  function drawFlare(hx, hy) {
    var half = clamp(w * 0.16, 90, 240);
    var core = bctx.createRadialGradient(0, 0, 0, 0, 0, half);
    core.addColorStop(0, 'rgba(' + glowTones.white + ',0.95)');
    core.addColorStop(0.25, 'rgba(' + glowTones.hot + ',0.5)');
    core.addColorStop(1, 'rgba(' + glowTones.hot + ',0)');
    bctx.save();
    bctx.translate(hx, hy);
    bctx.rotate(-tg);
    bctx.scale(1, 0.05);
    bctx.fillStyle = core;
    bctx.fillRect(-half, -half, half * 2, half * 2);
    bctx.restore();
  }

  function softLayers(layers) {
    var far = 4 * h;
    bctx.save();
    bctx.translate(0, -far);
    bctx.shadowOffsetY = far * bandScale;
    layers.forEach(function (l) {
      bctx.strokeStyle = ramp(l.tone, l.a, l.floor, l.power || 1);
      bctx.lineWidth = l.lw * u;
      bctx.shadowColor = 'rgb(' + l.tone + ')';
      bctx.shadowBlur = l.blur * u * bandScale;
      arc(bctx, l.lane * u, t0, t1());
      if (l.twice) arc(bctx, l.lane * u, t0, t1());
    });
    bctx.restore();
  }

  function t1() {
    return t0 + span / R;
  }

  function drawBand() {
    var layers = [
      { lane: 16, lw: 30, tone: glowTones.haze, a: 0.5, floor: 0.2, blur: 60 },
      { lane: 8, lw: 22, tone: glowTones.edge, a: 0.75, floor: 0.25, blur: 26 },
      { lane: 3.5, lw: 15, tone: glowTones.body, a: 1, floor: 0.4, blur: 12, twice: true },
      { lane: 0, lw: 5, tone: glowTones.hot, a: 1, floor: 0.7, blur: 5, twice: true },
    ];
    var tones = [glowTones.hot, glowTones.body, glowTones.body, glowTones.edge, glowTones.body];
    var hx = cx + R * Math.sin(tg);
    var hy = cy + R * Math.cos(tg) - top;
    bctx.clearRect(0, 0, w, h);
    bctx.globalCompositeOperation = 'source-over';
    softLayers(pal.under);
    bctx.globalCompositeOperation = 'lighter';
    drawShine(hx, hy);
    softLayers(layers);
    for (var i = 0; i < 44; i++) {
      var spread = Math.pow(Math.random(), 1.4);
      var lane = (spread * 56 - 8) * u;
      bctx.strokeStyle = ramp(tones[i % tones.length], rnd(0.3, 0.85) * (1 - 0.6 * spread), 0.04, 1.1 + spread, { k: rnd(0.004, 0.02), p: rnd(0, 6.28) });
      bctx.lineWidth = rnd(0.5, 1.6);
      arc(bctx, lane, t0, t1());
    }
    bctx.strokeStyle = ramp(glowTones.hot, 1, 0.75, 1);
    bctx.lineWidth = 2.6 * u;
    arc(bctx, 0, t0, t1());
    drawFlare(hx, hy);
    hero.setAttribute('data-live', '');
  }

  function streak(lane, from, to) {
    var rr = R - lane;
    var n = Math.max(1, Math.ceil(((to - from) * R) / 48));
    ctx.beginPath();
    for (var i = 0; i <= n; i++) {
      var th = from + ((to - from) * i) / n;
      var x = cx + rr * Math.sin(th);
      var y = cy + rr * Math.cos(th) - top;
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.stroke();
  }

  function spawn(p, scattered) {
    var s = Math.random() < 0.8 ? sg + sigma * 0.5 * Math.tan(Math.PI * (Math.random() - 0.5)) : -1;
    if (s < -40 || s > span) s = Math.random() * span;
    var near = pull(s);
    var set;
    if (p.fil) {
      p.travel = rnd(180, 460);
      p.lane = rnd(-5, 5 + 18 * near) * u;
      p.base = rnd(30, 70);
      p.size = rnd(0.7, 1.8);
      p.alpha = rnd(0.3, 0.9) * (0.4 + 0.6 * near);
      p.len = rnd(50, 170) * (0.5 + near);
      set = glowTones.near;
    } else {
      p.travel = rnd(70, 240);
      p.lane = (16 + Math.pow(Math.random(), 1.7) * (26 + 120 * near)) * reach;
      p.base = rnd(24, 60);
      p.size = rnd(0.6, 1.8) * (0.85 + 0.5 * near);
      p.alpha = rnd(0.3, 0.9) * (0.5 + 0.5 * near);
      p.len = 0;
      set = Math.random() < 0.25 + 0.7 * near ? glowTones.near : pal.far;
    }
    p.done = scattered ? Math.random() * p.travel : 0;
    p.s = s - p.travel / 2 + p.done;
    p.tone = set[(Math.random() * set.length) | 0];
    return p;
  }

  function seed() {
    var fil = Math.round(clamp(w * 0.07, 34, 100));
    var loose = Math.round(clamp(w * 0.15, 60, 230));
    parts = [];
    for (var i = 0; i < fil + loose; i++) parts.push(spawn({ fil: i < fil }, true));
    stars = [];
    var m = pal.stars ? Math.round((w * h) / 9000) : 0;
    for (var k = 0; k < m; k++) {
      stars.push({ x: Math.random() * w, y: Math.random() * h * 0.9, r: rnd(0.4, 1.4), p: rnd(0, 6.28), s: rnd(0.4, 1.4) });
    }
  }

  function size() {
    var rem = parseFloat(getComputedStyle(root).fontSize) || 16;
    var box = hero.getBoundingClientRect();
    var pr = portrait.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cleared = true;
    readTones();
    w = hero.clientWidth;
    h = hero.clientHeight;
    var ch = beams.clientHeight;
    top = h - ch;
    bandScale = fit(band, w, ch, 2600000);
    fit(beams, w, ch, 900000);
    fit(starSheet, w, h, 1500000);
    R = Math.max(1.6 * w, 100 * rem);
    cx = 0.46 * w;
    cy = h - 2.25 * rem - R;
    t0 = Math.asin(Math.max(-1, (-80 - cx) / R));
    span = R * (Math.asin(Math.min(1, (w + 80 - cx) / R)) - t0);
    gx = pr.left - box.left + pr.width * 0.52;
    tg = Math.asin(clamp((gx - cx) / R, -1, 1));
    sg = R * (tg - t0);
    sigma = clamp(w * 0.17, 110, 340);
    glowSigma = clamp(w * 0.3, 200, 640);
    reach = clamp(w / 1100, 0.5, 1);
    u = clamp(w / 1280, 0.62, 1.2);
    seed();
    drawBand();
    drawStars();
  }

  function drawStars() {
    sctx.clearRect(0, 0, w, h);
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      sctx.fillStyle = 'rgba(' + glowTones.star + ',' + (0.16 + 0.34 * (0.5 + 0.5 * Math.sin(s.p))).toFixed(3) + ')';
      sctx.beginPath();
      sctx.arc(s.x, s.y, s.r, 0, 6.2832);
      sctx.fill();
    }
    sky.style.backgroundImage = stars.length ? 'url(' + starSheet.toDataURL('image/png') + ')' : 'none';
  }

  function draw(dt) {
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (var k = 0; k < parts.length; k++) {
      var p = parts[k];
      var near = pull(p.s);
      var v = p.base * (1 + 5.5 * near);
      var step = v * dt;
      p.s += step;
      p.done += step;
      if (p.done >= p.travel) {
        spawn(p, false);
        continue;
      }
      var fade = Math.sin((Math.PI * p.done) / p.travel);
      var len = p.len || 5 + v * 0.11;
      var head = t0 + p.s / R;
      var glow = p.alpha * fade;
      ctx.strokeStyle = 'rgba(' + p.tone + ',' + (glow * 0.4).toFixed(3) + ')';
      ctx.lineWidth = p.size * 0.75;
      streak(p.lane, head - len / R, head);
      ctx.strokeStyle = 'rgba(' + p.tone + ',' + glow.toFixed(3) + ')';
      ctx.lineWidth = p.size;
      streak(p.lane, head - (len * 0.38) / R, head);
    }
  }

  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    load = load * 0.95 + dt * 0.05;
    if (load > 0.024 && parts.length > 90) {
      parts.length = Math.round(parts.length * 0.8);
      load = 0.016;
    }
    draw(dt);
    raf = requestAnimationFrame(frame);
  }

  function start() {
    cancelAnimationFrame(raf);
    if (!visible || document.hidden) return;
    if (motionOk()) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    } else if (reduce.matches || cleared) draw(0);
    cleared = false;
  }

  size();
  start();
  window.addEventListener('resize', function () {
    size();
    start();
  });
  document.addEventListener('visibilitychange', start);
  reduce.addEventListener('change', start);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      start();
    }).observe(hero);
  }
  return {
    restart: function () {
      size();
      start();
    },
    sync: start,
  };
}
