var root = document.documentElement;
var body = document.body;
var state = { page: 'home', tag: '' };
var navOf = { home: 'home', about: 'about', cv: 'about', blog: 'blog', post: 'blog', tags: 'blog', picks: 'picks', issue: 'picks', contact: 'contact' };
var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
var header = document.querySelector('[data-header]');
var hero = document.querySelector('[data-hero]');
var lostEl = document.querySelector('[data-lost]');
var lost = null;
var paused = false;
var noticeOpener = null;

function motionOk() {
  return !reduce.matches && !paused;
}

function read(key) {
  try {
    return localStorage.getItem(key);
  } catch (e) {
    return null;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (e) {}
}

function fit(c, cssW, cssH, pixels) {
  var scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(pixels / Math.max(1, cssW * cssH)));
  c.width = Math.round(cssW * scale);
  c.height = Math.round(cssH * scale);
  c.getContext('2d').setTransform(scale, 0, 0, scale, 0, 0);
  return scale;
}

function each(selector, fn, scope) {
  Array.prototype.forEach.call((scope || document).querySelectorAll(selector), fn);
}

function theme() {
  var t = root.getAttribute('data-theme');
  if (t === 'dark' || t === 'light') return t;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function token(name) {
  return getComputedStyle(root).getPropertyValue(name).trim();
}
