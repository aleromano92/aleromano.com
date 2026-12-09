var Gargantua = (function () {
  var YD = 0.1;
  var NEAR = 0.078;

  function shape(u) {
    return {
      rh: 1.09 + 0.6 * Math.pow(u, 1.05),
      e: 0.02 + 0.24 * u,
      len: 1.45 + 2.2 * Math.pow(u, 0.9),
      t0: 0.025 + 0.085 * u,
      k: 0.22 + 0.8 * u,
    };
  }

  function field(s, x, y) {
    var halo = Math.sqrt(x * x + (y + s.e) * (y + s.e)) - s.rh;
    var ax = Math.abs(x);
    var disc;
    if (ax <= s.len) {
      var q = 1 - (ax / s.len) * (ax / s.len);
      disc = Math.abs(y - YD) - s.t0 * Math.pow(q, 1.2);
    } else {
      disc = Math.sqrt((ax - s.len) * (ax - s.len) + (y - YD) * (y - YD));
    }
    var h = Math.max(s.k - Math.abs(halo - disc), 0) / s.k;
    return Math.min(halo, disc) - (h * h * s.k) / 4;
  }

  function edge(s, angle) {
    var cos = Math.cos(angle);
    var sin = Math.sin(angle);
    var hi = s.len + 0.5;
    var step = 0.02;
    var r = hi;
    while (r > 0 && field(s, r * cos, YD + r * sin) > 0) r -= step;
    var lo = r;
    hi = r + step;
    for (var i = 0; i < 18; i++) {
      var mid = (lo + hi) / 2;
      if (field(s, mid * cos, YD + mid * sin) > 0) hi = mid;
      else lo = mid;
    }
    return (lo + hi) / 2;
  }

  function angles(n) {
    var list = [];
    for (var i = 0; i < n; i++) {
      var t = i / n;
      var a = t * 4;
      var quad = Math.floor(a);
      var f = a - quad;
      var g = quad % 2 === 0 ? f : 1 - f;
      var bent = 0.3 * g + 0.7 * g * g * g;
      var eased = quad % 2 === 0 ? bent : 1 - bent;
      list.push(((quad + eased) * Math.PI) / 2);
    }
    return list;
  }

  function streamline(u, n) {
    var s = shape(u);
    return angles(n || 240).map(function (angle) {
      var r = edge(s, angle);
      return [r * Math.cos(angle), YD + r * Math.sin(angle)];
    });
  }

  function front(u, n) {
    var len = shape(u).len;
    var pts = [];
    var count = n || 60;
    for (var i = 0; i <= count; i++) {
      var a = Math.PI * (i / count);
      pts.push([-len * Math.cos(a), YD + NEAR * len * Math.sin(a)]);
    }
    return pts;
  }

  return { YD: YD, NEAR: NEAR, shape: shape, streamline: streamline, front: front };
})();

if (typeof module !== 'undefined') module.exports = Gargantua;
