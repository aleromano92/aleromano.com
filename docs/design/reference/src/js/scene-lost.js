function lostScene(section) {
  var stage = section.querySelector('.lost-stage');
  var flow = section.querySelector('.lost-flow');
  var sky = section.querySelector('.lost-sky');
  var far = section.querySelector('.lost-far');
  var code = section.querySelector('.lost-code');
  var record = section.querySelector('[data-stretch]');
  var tilt = (-10 * Math.PI) / 180;
  var path = '/posts/the-page-you-wanted';
  var digits = [];
  var fctx = flow.getContext('2d');
  var sctx = sky.getContext('2d');
  var tones = [token('--tone-hot'), token('--tone-lost-mid'), token('--tone-lost-edge')];
  var starTone = token('--tone-star-far');
  var W = 0;
  var H = 0;
  var bw = 0;
  var bh = 0;
  var sw = 0;
  var sh = 0;
  var rs = 1;
  var hx = 0;
  var hy = 0;
  var lines = [];
  var parts = [];
  var stars = [];
  var falls = [];
  var raf = 0;
  var last = 0;
  var active = false;
  var fallStart = 0;
  var load = 0.016;

  function rnd(min, max) {
    return min + Math.random() * (max - min);
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function resample(pts, closed, count) {
    var total = 0;
    var acc = [0];
    var n = pts.length;
    var segs = closed ? n : n - 1;
    for (var i = 0; i < segs; i++) {
      var a = pts[i];
      var b = pts[(i + 1) % n];
      total += Math.hypot(b[0] - a[0], b[1] - a[1]);
      acc.push(total);
    }
    var out = [];
    var k = 0;
    for (var j = 0; j < count; j++) {
      var d = (total * j) / (closed ? count : count - 1);
      while (k < segs - 1 && acc[k + 1] < d) k++;
      var p = pts[k];
      var q = pts[(k + 1) % n];
      var f = (d - acc[k]) / Math.max(1e-6, acc[k + 1] - acc[k]);
      out.push(p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f);
    }
    return { xy: out, count: count, step: total / count, closed: closed };
  }

  function toPx(pts) {
    return pts.map(function (p) {
      return [sw / 2 + p[0] * rs, sh / 2 + p[1] * rs];
    });
  }

  function build() {
    lines = [];
    for (var i = 0; i < 18; i++) {
      var u = 0.04 + (0.96 * i) / 17;
      var line = resample(toPx(Gargantua.streamline(u, 200)), true, Math.round(200 + 260 * u));
      line.u = u;
      line.dir = -1;
      lines.push(line);
    }
    for (var k = 0; k < 7; k++) {
      var v = 0.08 + (0.92 * k) / 6;
      var front = resample(toPx(Gargantua.front(v, 70)), false, Math.round(90 + 200 * v));
      front.u = v;
      front.dir = 1;
      lines.push(front);
    }
  }

  function spawn(p, scattered) {
    var line = lines[(Math.pow(Math.random(), 1.25) * lines.length) | 0];
    p.line = line;
    p.pos = Math.random() * line.count;
    p.speed = (rs * (0.55 + 1.9 * Math.pow(1 - line.u, 1.4)) * rnd(0.7, 1.3)) / line.step;
    p.len = Math.round(rnd(5, 22) * (0.6 + (1 - line.u)));
    p.life = rnd(1.2, 4.5);
    p.age = scattered ? Math.random() * p.life : 0;
    p.width = rnd(0.6, 1.7);
    p.alpha = rnd(0.25, 0.9);
    p.tone = tones[line.u < 0.3 ? 0 : line.u < 0.65 ? 1 : 2];
    return p;
  }

  function seed() {
    var count = Math.round(clamp(sw * 0.5, 170, 440));
    parts = [];
    for (var i = 0; i < count; i++) parts.push(spawn({}, true));
    stars = [];
    var m = Math.min(260, Math.round((bw * bh) / 3200));
    for (var k = 0; k < m; k++) {
      stars.push({ x: Math.random() * bw, y: Math.random() * bh, r: rnd(0.5, 1.5), a: rnd(0.25, 0.9), v: rnd(3, 11), p: rnd(0, 6.28) });
    }
  }

  function backdrop() {
    var sheet = document.createElement('canvas');
    var g = sheet.getContext('2d');
    var count = Math.min(700, Math.round((W * H) / 3200));
    fit(sheet, W, H, 1600000);
    for (var i = 0; i < count; i++) {
      var x = Math.random() * W;
      var y = Math.random() * H;
      var inside = Math.max(Math.abs(x - hx) / (bw / 2), Math.abs(y - hy) / (bh / 2));
      var keep = clamp((inside - 0.7) / 0.3, 0, 1);
      if (!keep) continue;
      g.fillStyle = 'rgba(' + starTone + ',' + (rnd(0.2, 0.8) * keep).toFixed(3) + ')';
      g.beginPath();
      g.arc(x, y, rnd(0.4, 1.1), 0, 6.2832);
      g.fill();
    }
    far.style.backgroundImage = 'url(' + sheet.toDataURL('image/png') + ')';
  }

  function size() {
    var box = section.getBoundingClientRect();
    var sb = stage.getBoundingClientRect();
    W = section.clientWidth;
    H = section.clientHeight;
    sw = sb.width;
    sh = sb.height;
    if (!W || !sw) return false;
    rs = (sw * 10.6) / 84;
    hx = sb.left - box.left + sw / 2;
    hy = sb.top - box.top + sh / 2;
    bw = sky.clientWidth;
    bh = sky.clientHeight;
    fit(sky, bw, bh, 700000);
    fit(flow, sw, sh, 700000);
    fctx.translate(sw / 2, sh / 2);
    fctx.rotate(tilt);
    fctx.translate(-sw / 2, -sh / 2);
    build();
    seed();
    backdrop();
    return true;
  }

  function drawStar(s, t) {
    var mx = bw / 2;
    var my = bh / 2;
    var dx = s.x - mx;
    var dy = s.y - my;
    var beta = Math.max(0.5, Math.hypot(dx, dy));
    var ring = 1.55 * rs;
    var root = Math.sqrt(beta * beta + 4 * ring * ring);
    var q = beta / ring;
    var gain = clamp((q * q + 2) / (2 * q * Math.sqrt(q * q + 4)) + 0.5, 1, 5);
    var phi = Math.atan2(dy, dx);
    var image = (beta + root) / 2;
    var bend = clamp(((s.r * 0.35) / beta) * Math.pow(image / beta, 2), 0.0004, 0.7);
    var twinkle = 0.7 + 0.3 * Math.sin(s.p + t * 0.0012);
    var edge = clamp(Math.min(s.x, bw - s.x) / (bw * 0.15), 0, 1) * clamp(Math.min(s.y, bh - s.y) / (bh * 0.15), 0, 1);
    var alpha = clamp(s.a * twinkle * Math.sqrt(gain), 0, 1) * edge;
    sctx.strokeStyle = 'rgba(' + starTone + ',' + alpha.toFixed(3) + ')';
    sctx.lineWidth = s.r * 1.3;
    sctx.beginPath();
    if (bend * image < 1.5) {
      var sx = mx + image * Math.cos(phi);
      var sy = my + image * Math.sin(phi);
      sctx.moveTo(sx, sy);
      sctx.lineTo(sx + 0.1, sy);
    } else {
      sctx.arc(mx, my, image, phi - bend, phi + bend);
    }
    sctx.stroke();
    var inner = (root - beta) / 2;
    if (gain > 1.15 && inner > rs * 1.04) {
      sctx.strokeStyle = 'rgba(' + starTone + ',' + (clamp(s.a * (gain - 1), 0, 0.9) * edge).toFixed(3) + ')';
      sctx.lineWidth = s.r;
      sctx.beginPath();
      sctx.arc(mx, my, inner, phi + Math.PI - bend, phi + Math.PI + bend);
      sctx.stroke();
    }
  }

  function drawSky(t, dt) {
    sctx.clearRect(0, 0, bw, bh);
    sctx.lineCap = 'round';
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      s.x -= s.v * dt;
      if (s.x < 0) {
        s.x = bw;
        s.y = Math.random() * bh;
      }
      drawStar(s, t);
    }
  }

  function trail(p, from, to) {
    var line = p.line;
    var started = false;
    fctx.beginPath();
    for (var k = from; k <= to; k++) {
      var idx = p.pos - line.dir * k;
      if (line.closed) idx = ((idx % line.count) + line.count) % line.count;
      else if (idx < 0 || idx > line.count - 1) continue;
      var i = Math.floor(idx) * 2;
      if (started) fctx.lineTo(line.xy[i], line.xy[i + 1]);
      else fctx.moveTo(line.xy[i], line.xy[i + 1]);
      started = true;
    }
    fctx.stroke();
  }

  function drawFlow(dt) {
    fctx.save();
    fctx.setTransform(1, 0, 0, 1, 0, 0);
    fctx.clearRect(0, 0, flow.width, flow.height);
    fctx.restore();
    fctx.globalCompositeOperation = 'lighter';
    fctx.lineCap = 'round';
    fctx.lineJoin = 'round';
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      p.age += dt;
      p.pos += p.line.dir * p.speed * dt;
      if (p.age >= p.life || (!p.line.closed && (p.pos < 0 || p.pos > p.line.count - 1))) {
        spawn(p, false);
        continue;
      }
      var glow = p.alpha * Math.sin((Math.PI * p.age) / p.life);
      fctx.lineWidth = p.width * 0.8;
      fctx.strokeStyle = 'rgba(' + p.tone + ',' + (glow * 0.4).toFixed(3) + ')';
      trail(p, 0, p.len);
      fctx.lineWidth = p.width;
      fctx.strokeStyle = 'rgba(' + p.tone + ',' + glow.toFixed(3) + ')';
      trail(p, 0, Math.max(2, Math.round(p.len * 0.35)));
    }
  }

  function stretch() {
    section.querySelector('[data-stretch-text]').textContent = path;
    record.textContent = '';
    path.split('').forEach(function (ch, i) {
      var f = i / Math.max(1, path.length - 1);
      var span = document.createElement('span');
      span.textContent = ch;
      span.style.letterSpacing = (Math.pow(f, 2.4) * 0.9).toFixed(3) + 'em';
      span.style.opacity = (1 - 0.82 * Math.pow(f, 1.6)).toFixed(3);
      span.style.setProperty('--fall', Math.pow(f, 1.4).toFixed(3));
      record.appendChild(span);
    });
  }

  function spell() {
    var shown = path.length > 30 ? path.slice(0, 29) + '\u2026' : path;
    code.textContent = '';
    digits = shown.split('').map(function (ch) {
      var span = document.createElement('span');
      span.textContent = ch;
      code.appendChild(span);
      return span;
    });
  }

  function prepareFall() {
    var sb = stage.getBoundingClientRect();
    spell();
    falls = digits.map(function (el, i) {
      el.style.transform = '';
      el.style.opacity = '';
      el.style.setProperty('--fall', '0');
      var r = el.getBoundingClientRect();
      var x = r.left + r.width / 2 - (sb.left + sw / 2);
      var y = r.top + r.height / 2 - (sb.top + sh / 2);
      return { el: el, r0: Math.hypot(x, y), a0: Math.atan2(y, x), x0: x, y0: y, delay: 800 + (digits.length - 1 - i) * 70, px: x, py: y };
    });
    code.removeAttribute('data-done');
    section.removeAttribute('data-swallowed');
  }

  function fall(now) {
    var pending = false;
    falls.forEach(function (f) {
      var p = clamp((now - fallStart - f.delay) / 2400, 0, 1);
      if (p < 1) pending = true;
      if (p <= 0) return;
      var end = 0.55 * rs;
      var r = end + (f.r0 - end) * Math.pow(1 - p, 1.7);
      var a = f.a0 + 2.3 * Math.PI * Math.pow(p, 2.1);
      var x = r * Math.cos(a);
      var y = r * Math.sin(a) * (0.55 + 0.45 * (1 - p));
      var heading = Math.atan2(y - f.py, x - f.px);
      var turn = clamp(p / 0.3, 0, 1);
      f.px = x;
      f.py = y;
      var squash = 1 - 0.75 * Math.pow(p, 1.4);
      f.el.style.transform =
        'translate(' + (x - f.x0).toFixed(1) + 'px,' + (y - f.y0).toFixed(1) + 'px) rotate(' + (heading * turn * turn).toFixed(3) + 'rad) scale(' + ((1 + 2.4 * p * p) * squash).toFixed(3) + ',' + (squash * squash).toFixed(3) + ')';
      f.el.style.opacity = clamp((Math.hypot(x, y) - 0.95 * rs) / (0.7 * rs), 0, 1).toFixed(3);
      f.el.style.setProperty('--fall', Math.pow(p, 1.3).toFixed(3));
    });
    if (!pending && !code.hasAttribute('data-done')) {
      code.setAttribute('data-done', '');
      section.setAttribute('data-swallowed', '');
    }
  }

  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    load = load * 0.95 + dt * 0.05;
    if (load > 0.026 && parts.length > 90) {
      parts.length = Math.round(parts.length * 0.75);
      stars.length = Math.round(stars.length * 0.8);
      load = 0.016;
    }
    drawSky(now, dt);
    drawFlow(dt);
    fall(now);
    raf = requestAnimationFrame(frame);
  }

  function play() {
    cancelAnimationFrame(raf);
    if (!active || document.hidden) return;
    if (!size()) return;
    if (!motionOk()) {
      drawSky(0, 0);
      drawFlow(0.016);
      return;
    }
    prepareFall();
    last = performance.now();
    fallStart = last;
    raf = requestAnimationFrame(frame);
  }

  window.addEventListener('resize', play);
  document.addEventListener('visibilitychange', play);
  reduce.addEventListener('change', play);

  stretch();

  return {
    show: function (on) {
      active = on;
      play();
    },
    replay: play,
    from: function (value) {
      path = value || '/posts/the-page-you-wanted';
      stretch();
    },
  };
}
