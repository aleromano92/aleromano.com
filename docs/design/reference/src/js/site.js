function parseHash() {
  var m = /^#(home|blog|tags|post|picks|issue|about|cv|contact|lost)$/.exec(location.hash);
  if (!m) return false;
  state.page = m[1];
  return true;
}

function syncHeader() {
  var overScene = state.page === 'home' || state.page === 'lost';
  header.toggleAttribute('data-over', overScene && window.scrollY < 8);
}

function syncSpy() {
  var line = header.offsetHeight + 32;
  var current = '';
  var last = '';
  each('.page-post .prose h2[id], [data-spy]', function (h) {
    if (h.offsetParent === null) return;
    last = h.id;
    if (h.getBoundingClientRect().top <= line) current = h.id;
  });
  if (last && window.innerHeight + window.scrollY >= root.scrollHeight - 2) current = last;
  each('.toc a', function (a) {
    if (current && a.getAttribute('data-scroll') === current) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
}

function render() {
  body.setAttribute('data-page', state.page);
  each('main', function (m) {
    m.removeAttribute('id');
    m.removeAttribute('tabindex');
  });
  var current = document.querySelector('.page-' + state.page);
  current.id = 'content';
  current.setAttribute('tabindex', '-1');
  each('[data-page-select]', function (el) {
    el.value = state.page;
  });
  each('[data-set-theme]', function (b) {
    b.setAttribute('aria-pressed', String(b.getAttribute('data-set-theme') === theme()));
  });
  each('[data-toggle-motion]', function (b) {
    b.setAttribute('aria-pressed', String(paused));
  });
  each('.nav a', function (a) {
    if (a.getAttribute('data-nav') === navOf[state.page]) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  each('.cta', function (f) {
    f.classList.toggle('cta-bare', state.page === 'contact');
  });
  syncHeader();
  syncSpy();
  filterPosts();
  if (lost) lost.show(state.page === 'lost');
}

function filterPosts() {
  var tag = state.tag;
  var shown = 0;
  each('[data-post-list] > li', function (li) {
    var on = !tag || li.getAttribute('data-tags').indexOf('|' + tag + '|') !== -1;
    li.hidden = !on;
    if (on) shown += 1;
  });
  each('[data-blog-title]', function (el) {
    el.textContent = tag ? 'Posts about \u201c' + tag + '\u201d' : 'Blog';
  });
  each('[data-blog-label]', function (el) {
    el.textContent = shown + (shown === 1 ? ' post' : ' posts');
  });
  each('[data-blog-lede]', function (el) {
    el.hidden = !!tag;
  });
  each('[data-empty]', function (el) {
    el.hidden = shown > 0;
  });
  each('.chips .chip', function (c) {
    if (c.getAttribute('data-tag') === tag) c.setAttribute('aria-current', 'true');
    else c.removeAttribute('aria-current');
  });
}

function menuOpen() {
  return document.getElementById('site-menu').hasAttribute('data-open');
}

function setMenu(open) {
  document.getElementById('site-menu').toggleAttribute('data-open', open);
  root.toggleAttribute('data-menu-open', open);
  each('.menu-btn', function (b) {
    b.setAttribute('aria-expanded', String(open));
    b.textContent = open ? 'Close' : 'Menu';
  });
}

function closeMenu() {
  setMenu(false);
}

function closeNotice() {
  notice.hidden = true;
  if (noticeOpener) noticeOpener.focus();
  noticeOpener = null;
}

function setMotion(off) {
  paused = off;
  write('proto2-motion', off ? 'off' : 'on');
  root.toggleAttribute('data-motion-off', off);
  render();
  sky.sync();
}

function change(page, then) {
  function apply() {
    var target = then && document.getElementById(then);
    state.page = page;
    render();
    if (location.hash !== '#' + page) location.hash = page;
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }
  if (page === state.page) return apply();
  if (document.startViewTransition && motionOk()) document.startViewTransition(apply);
  else apply();
}

function setTheme(t, origin) {
  function apply() {
    root.setAttribute('data-theme', t);
    write('proto2-theme', t);
    render();
    sky.restart();
  }
  if (!origin || !document.startViewTransition || !motionOk()) return apply();
  var r = origin.getBoundingClientRect();
  root.style.setProperty('--vx', r.left + r.width / 2 + 'px');
  root.style.setProperty('--vy', r.top + r.height / 2 + 'px');
  root.setAttribute('data-vt', 'theme');
  document.startViewTransition(apply).finished.then(
    function () {
      root.removeAttribute('data-vt');
    },
    function () {
      root.removeAttribute('data-vt');
    }
  );
}

function replay() {
  window.scrollTo(0, 0);
  if (state.page === 'lost') return lost.replay();
  each('.w > span, .kicker, .lede, .hero .actions, .hero-portrait, .hero-ring, .hero-band', function (el) {
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
  });
}

document.addEventListener('click', function (e) {
  var el = e.target.closest(
    '[data-skip],[data-go],[data-tag],[data-contact],[data-scroll],[data-noop],[data-open-notice],[data-close],[data-zoom],[data-ai-run],[data-set-theme],[data-toggle-theme],[data-toggle-motion],[data-replay],.menu-btn'
  );
  if (menuOpen() && !e.target.closest('[data-header]')) closeMenu();
  if (e.target.matches('dialog')) {
    var box = e.target.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) e.target.close();
  }
  if (!el) return;
  if (el.hasAttribute('data-skip')) {
    e.preventDefault();
    var main = document.getElementById('content');
    main.focus({ preventScroll: true });
    main.scrollIntoView({ block: 'start' });
  } else if (el.hasAttribute('data-scroll')) {
    e.preventDefault();
    var target = document.getElementById(el.getAttribute('data-scroll'));
    if (target) target.scrollIntoView({ behavior: motionOk() ? 'smooth' : 'auto', block: 'start' });
  } else if (el.hasAttribute('data-go')) {
    e.preventDefault();
    closeMenu();
    if (el.getAttribute('data-go') === 'lost') lost.from(el.getAttribute('data-lost-path'));
    if (el.getAttribute('data-go') === 'blog') state.tag = '';
    change(el.getAttribute('data-go'), el.getAttribute('data-then'));
  } else if (el.hasAttribute('data-tag')) {
    e.preventDefault();
    state.tag = el.getAttribute('data-tag');
    change('blog');
  } else if (el.hasAttribute('data-contact')) {
    e.preventDefault();
    contact.open(el.getAttribute('data-contact'), el.getAttribute('data-contact-title'));
  } else if (el.hasAttribute('data-noop')) {
    e.preventDefault();
  } else if (el.hasAttribute('data-open-notice')) {
    e.preventDefault();
    noticeOpener = el;
    notice.hidden = false;
    notice.querySelector('[data-close]').focus();
  } else if (el.hasAttribute('data-close')) {
    if (el.closest('dialog')) el.closest('dialog').close();
    else closeNotice();
  } else if (el.hasAttribute('data-toggle-motion')) {
    setMotion(!paused);
  } else if (el.hasAttribute('data-zoom')) {
    zoom(el);
  } else if (el.hasAttribute('data-ai-run')) {
    ai(el.getAttribute('data-ai-run'));
  } else if (el.hasAttribute('data-set-theme')) {
    setTheme(el.getAttribute('data-set-theme'), el);
  } else if (el.hasAttribute('data-toggle-theme')) {
    setTheme(theme() === 'dark' ? 'light' : 'dark', el);
  } else if (el.hasAttribute('data-replay')) {
    replay();
  } else {
    setMenu(!menuOpen());
  }
});

document.addEventListener('keydown', function (e) {
  if (e.key !== 'Escape') return;
  if (menuOpen()) {
    closeMenu();
    document.querySelector('.menu-btn').focus();
  } else if (!notice.hidden) {
    closeNotice();
  }
});

each('[data-page-select]', function (el) {
  el.addEventListener('change', function () {
    if (el.value === 'lost') lost.from('');
    if (el.value === 'blog') state.tag = '';
    change(el.value);
  });
});

window.addEventListener('hashchange', function () {
  if (parseHash()) render();
});
window.addEventListener(
  'scroll',
  function () {
    syncHeader();
    syncSpy();
  },
  { passive: true }
);
window.addEventListener('resize', syncHeader);

var sky = horizon(document.querySelector('.hero-band'), document.querySelector('.hero-canvas'), document.querySelector('.hero-stars'));
lost = lostScene(lostEl);

var notice = document.querySelector('[data-notice]');
var zoomer = document.querySelector('[data-zoomer]');
var sheet = document.querySelector('[data-sheet]');
var sheetTimer = 0;
var aiSamples = {
  'TL;DR':
    'AI writes almost all the code on this site, so the review moved from reading every line to building deterministic gates: CI, coverage, mutation testing, architectural fitness functions, performance budgets and property-based tests.\n\nThe gates found real bugs that had been there all along, starting with a failing test that had never failed CI.',
  'Key Points':
    '\u2022 A failing test had never failed CI, because the pipeline only built and deployed.\n\u2022 Coverage is not strength: one file had 75% line coverage and a 46% mutation score.\n\u2022 One extra assertion killed the surviving mutant without covering a single new line.\n\u2022 Deterministic gates are what let an agent change the code safely.',
  'Translate to Italian':
    'Qualche tempo fa ho scritto di come ho reso il mio sito facilmente digeribile dagli agenti che navigano il web: endpoint markdown, llms.txt, dati strutturati.\n\nQuesta volta mi sono concentrato sulla mia Developer eXperience: permettere a me (o meglio, a un agente) di scrivere pi\u00f9 codice senza introdurre regressioni.',
};

function zoom(el) {
  var img = zoomer.querySelector('[data-zoom-img]');
  var source = el.querySelector('img');
  img.src = el.getAttribute('data-zoom');
  img.alt = source ? source.alt : '';
  zoomer.querySelector('[data-zoom-caption]').textContent = el.getAttribute('data-caption') || '';
  zoomer.showModal();
}

function ai(kind) {
  var bodyEl = sheet.querySelector('[data-sheet-body]');
  var words = (aiSamples[kind] || '').split(/(\s+)/);
  var i = 0;
  clearInterval(sheetTimer);
  sheet.querySelector('[data-sheet-title]').textContent = kind;
  bodyEl.textContent = motionOk() ? '' : words.join('');
  if (!sheet.open) sheet.showModal();
  if (!motionOk()) return;
  sheetTimer = setInterval(function () {
    i += 2;
    bodyEl.textContent = words.slice(0, i).join('');
    if (i >= words.length) clearInterval(sheetTimer);
  }, 45);
}

var contact = (function (form) {
  var fields = form.querySelector('[data-fields]');
  var status = form.querySelector('[data-status]');
  var submit = form.querySelector('[data-submit]');
  var title = form.querySelector('[data-post-title]');

  function reason() {
    var picked = form.querySelector('input[name="reason"]:checked');
    return picked ? picked.value : '';
  }

  function say(kind, text) {
    status.hidden = !text;
    status.setAttribute('data-kind', kind);
    status.textContent = text;
  }

  function view() {
    var r = reason();
    each(
      '[data-helper]',
      function (el) {
        el.hidden = el.getAttribute('data-helper') !== (r || 'none');
      },
      form
    );
    fields.disabled = !r;
    fields.hidden = r === 'problems';
    title.hidden = r !== 'blogpost';
    flag(form.elements.email, '');
    say('', '');
  }

  form.addEventListener('change', function (e) {
    if (e.target.name === 'reason') view();
  });

  function flag(field, text) {
    var note = form.querySelector('[data-field-error]');
    note.hidden = !text;
    note.textContent = text;
    if (text) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  }

  form.addEventListener('input', function (e) {
    if (e.target.hasAttribute('aria-invalid')) flag(e.target, '');
  });

  form.addEventListener('submit', function (e) {
    var email = form.elements.email;
    e.preventDefault();
    if (/\.con$/i.test(email.value)) {
      flag(email, "That email address doesn't look right. Please double-check it.");
      email.focus();
      return;
    }
    submit.disabled = true;
    submit.textContent = 'Submitting...';
    setTimeout(function () {
      submit.disabled = false;
      submit.textContent = 'Submit';
      form.reset();
      view();
      say('success', 'Your message has been sent successfully!');
      status.focus();
    }, 900);
  });

  return {
    open: function (value, postTitle) {
      each(
        'input[name="reason"]',
        function (input) {
          input.checked = input.value === value;
        },
        form
      );
      form.elements.title.value = postTitle || '';
      view();
      change('contact');
    },
  };
})(document.querySelector('[data-contact-form]'));

each('[data-spot]', function (card) {
  card.addEventListener('pointermove', function (e) {
    var r = card.getBoundingClientRect();
    card.style.setProperty('--mx', e.clientX - r.left + 'px');
    card.style.setProperty('--my', e.clientY - r.top + 'px');
  });
});

function runTerm(term) {
  var cmd = term.querySelector('[data-type]');
  var text = cmd.getAttribute('data-type');
  var i = 0;
  term.setAttribute('data-armed', '');
  cmd.textContent = '';
  (function type() {
    i += 1;
    cmd.textContent = text.slice(0, i);
    if (i < text.length) return setTimeout(type, 36 + Math.random() * 44);
    setTimeout(function () {
      each(
        '.log li',
        function (li, k) {
          setTimeout(function () {
            li.classList.add('on');
          }, k * 120);
        },
        term
      );
    }, 280);
  })();
}

if ('IntersectionObserver' in window) {
  var once = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        once.unobserve(entry.target);
        if (motionOk()) runTerm(entry.target);
      });
    },
    { threshold: 0.6 }
  );
  each('[data-term]', function (el) {
    once.observe(el);
  });
}

if ('ResizeObserver' in window) {
  var tall = new ResizeObserver(function (entries) {
    entries.forEach(function (entry) {
      entry.target.style.setProperty('--self-h', entry.target.offsetHeight + 'px');
    });
  });
  each('[data-tall-sticky]', function (el) {
    tall.observe(el);
  });
}

each('[data-ticker] .ticker-track', function (track) {
  var list = track.firstElementChild;
  for (var i = 0; i < 3; i++) {
    var copy = list.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    copy.removeAttribute('aria-label');
    track.appendChild(copy);
  }
});

paused = read('proto2-motion') === 'off';
root.toggleAttribute('data-motion-off', paused);

parseHash();
render();
sky.restart();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(sky.restart);
