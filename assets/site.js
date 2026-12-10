(()=>{
  const rm = matchMedia('(prefers-reduced-motion: reduce)');
  const bar = document.getElementById('bar');
  const vid = document.getElementById('heroVideo');
  const $ = (q, r=document) => [...r.querySelectorAll(q)];

  // Mobile menu
  const mbtn = document.querySelector('.menu-btn');
  if (mbtn) {
    const setMenu = open => { document.documentElement.classList.toggle('menu-open', open); mbtn.setAttribute('aria-expanded', open); document.body.style.overflow = open ? 'hidden' : ''; };
    mbtn.addEventListener('click', () => setMenu(mbtn.getAttribute('aria-expanded') !== 'true'));
    $('.mnav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  }

  // Simple form check used by contact + quote forms (UI only until a form service is connected)
  const validate = form => {
    let ok = true, first = null;
    form.querySelectorAll('[required]').forEach(el => {
      const v = (el.value || '').trim();
      const bad = !v || (el.type === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) || (el.type === 'number' && +v < 1);
      el.setAttribute('aria-invalid', bad); if (bad) { ok = false; first = first || el; }
    });
    if (first) first.focus();
    return ok;
  };

  const cf = document.getElementById('contactForm');
  if (cf) cf.addEventListener('submit', e => {
    e.preventDefault();
    const ok = validate(cf), note = cf.querySelector('.c-note');
    note.textContent = ok ? 'Online messages are not connected yet. Please call (647) 967-2627 or (416) 464-1572.' : 'Please fill in your name, a valid email and a message.';
  });

  // Quote form: file list, drag and drop, validation
  const qf = document.getElementById('quoteForm');
  if (qf) {
    const input = qf.querySelector('#qFiles'), list = qf.querySelector('.files'), drop = qf.querySelector('.drop');
    const dt = new DataTransfer();
    const fmt = b => b > 1048576 ? (b/1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b/1024)) + ' KB';
    const render = () => {
      list.innerHTML = '';
      [...dt.files].forEach((f, i) => {
        const li = document.createElement('li');
        li.innerHTML = `<b></b><span></span><button type="button" aria-label="Remove file">×</button>`;
        li.querySelector('b').textContent = f.name; li.querySelector('span').textContent = fmt(f.size);
        li.querySelector('button').addEventListener('click', () => { const n = new DataTransfer(); [...dt.files].forEach((g, j) => j !== i && n.items.add(g)); dt.items.clear(); [...n.files].forEach(g => dt.items.add(g)); input.files = dt.files; render(); });
        list.appendChild(li);
      });
    };
    const add = files => { [...files].forEach(f => dt.items.add(f)); input.files = dt.files; render(); };
    input.addEventListener('change', () => add([...input.files]));  // picking again adds to the list
    ['dragenter','dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave','drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', e => add(e.dataTransfer.files));
    qf.addEventListener('submit', e => {
      e.preventDefault();
      const ok = validate(qf), note = qf.querySelector('.q-note');
      note.classList.toggle('ok', ok);
      note.textContent = ok
        ? 'Thank you. Online quote requests are not connected yet in this preview, so nothing was sent. Please call (647) 967-2627 or (416) 464-1572 to send your drawings.'
        : 'Please fill in the required fields marked with *.';
    });
  }

  // Project filters
  const fbar = document.querySelector('.filters');
  if (fbar) fbar.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $('button', fbar).forEach(x => x.setAttribute('aria-pressed', x === b));
    const f = b.dataset.f;
    $('.pod').forEach(p => { p.hidden = f !== 'all' && !(p.dataset.ind || '').split(' ').includes(f); });
    window.ScrollTrigger && ScrollTrigger.refresh();
  });

  // Count-up facts (1988, 30+): starts once well in view, replays on return, always ends exact
  $('[data-count]').forEach(el => {
    const end = +el.dataset.count, from = +(el.dataset.from || 0), suf = el.dataset.suffix || '', final = end + suf;
    let run = 0, armed = true;
    const go = () => {
      const id = ++run, t0 = performance.now(), dur = 1800;
      el.textContent = from + suf;
      const step = () => {
        if (id !== run) return;
        const p = Math.min(1, Math.max(0, (performance.now() - t0) / dur)), k = 1 - Math.pow(1 - p, 3);
        el.textContent = (p < 1 ? Math.round(from + (end - from) * k) : end) + suf;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      setTimeout(() => { if (id === run) el.textContent = final; }, dur + 600);
    };
    new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting && armed) { armed = false; go(); }
      else if (!e.isIntersecting) { armed = true; run++; el.textContent = final; }
    }), {threshold: 1, rootMargin: '0px 0px -15% 0px'}).observe(el);
  });

  // In-page links: smooth scroll in JS
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const id = a.getAttribute('href'); const t = id.length > 1 && document.querySelector(id); if (!t) return;
    e.preventDefault();
    scrollTo({top: t.getBoundingClientRect().top + scrollY - 80, behavior: rm.matches ? 'auto' : 'smooth'});
    history.replaceState(null, '', id);
  });

  // Hero video: start reliably on phones, retry until it plays, pause off-screen
  if (vid) {
    let heroVisible = true, kicked = false;
    vid.muted = true; vid.defaultMuted = true; vid.playsInline = true;
    vid.setAttribute('muted', ''); vid.setAttribute('playsinline', ''); vid.setAttribute('webkit-playsinline', '');
    vid.preload = 'auto';
    const want = () => heroVisible && !rm.matches && document.visibilityState === 'visible';
    const tryPlay = () => {
      if (!want()) { if (!vid.paused) vid.pause(); return; }
      if (vid.paused) { const p = vid.play(); if (p && p.catch) p.catch(() => {}); }
    };
    // Retry on every sign of readiness, and when the page is shown again (Back button, tab switch)
    ['loadedmetadata', 'loadeddata', 'canplay', 'stalled', 'suspend'].forEach(ev => vid.addEventListener(ev, tryPlay));
    window.addEventListener('pageshow', tryPlay);
    window.addEventListener('focus', tryPlay);
    document.addEventListener('visibilitychange', tryPlay);
    // Phones that block autoplay (e.g. Low Power Mode) start on the first touch or scroll
    const onGesture = () => { tryPlay(); if (!vid.paused) ['touchstart', 'pointerdown', 'scroll'].forEach(ev => removeEventListener(ev, onGesture)); };
    ['touchstart', 'pointerdown', 'scroll'].forEach(ev => addEventListener(ev, onGesture, {passive: true}));
    // Watchdog: if nothing is playing after a few seconds, reload the video once and try again
    const check = () => {
      if (!want() || (!vid.paused && vid.currentTime > 0)) return;
      if (!kicked && vid.readyState < 2) { kicked = true; vid.load(); }
      tryPlay();
    };
    [1500, 4000, 8000].forEach(t => setTimeout(check, t));
    rm.addEventListener('change', tryPlay);
    new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; tryPlay(); }).observe(vid);
    if (vid.readyState === 0 && vid.networkState === 3) vid.load();   // no source picked yet: load now
    tryPlay();
  }

  // Floating parts: pointer tilt on desktop
  const floats = $('[data-tilt]');
  if (matchMedia('(pointer:fine)').matches) floats.forEach(f => {
    f.addEventListener('pointermove', e => { if (rm.matches) return; const r = f.getBoundingClientRect(); const x = (e.clientX-r.left)/r.width-.5, y = (e.clientY-r.top)/r.height-.5; f.style.setProperty('--ry', (x*22).toFixed(2)+'deg'); f.style.setProperty('--rx', (-y*16).toFixed(2)+'deg'); });
    f.addEventListener('pointerleave', () => { f.style.setProperty('--ry','0deg'); f.style.setProperty('--rx','0deg'); });
  });

  addEventListener('scroll', () => bar.classList.toggle('solid', scrollY > 40), {passive:true});
  bar.classList.toggle('solid', scrollY > 40);

  const start = () => {
    const G = window.gsap, ST = window.ScrollTrigger;
    if (!G || !ST) {           // GSAP unavailable: hand-rolled fallback
      document.documentElement.classList.remove('gs');
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {rootMargin: '0px 0px -8% 0px'});
      $('.reveal').forEach(el => io.observe(el));
      const items = $('[data-speed]').map(el => ({el, s: +el.dataset.speed, host: el.closest('section')}));
      let vh = innerHeight, ticking = false;
      const update = () => {
        ticking = false;
        if (rm.matches) return;
        const k = innerWidth < 640 ? 0.6 : 1;
        for (const it of items) {
          const r = it.host.getBoundingClientRect();
          if (r.bottom < -200 || r.top > vh + 200) continue;
          const off = -(r.top + r.height / 2 - vh / 2) * it.s * k;
          const base = it.el.classList.contains('near') && innerWidth >= 760 ? ' translateY(-50%)' : '';
          it.el.style.transform = `translate3d(0,${off.toFixed(1)}px,0)${base}`;
        }
        for (const f of floats) { const r = f.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) continue; f.style.setProperty('--sy', (((r.top + r.height/2)/vh - .5) * -14).toFixed(2) + 'deg'); }
      };
      const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
      addEventListener('scroll', req, {passive: true});
      addEventListener('resize', () => { vh = innerHeight; req(); });
      update();
      return;
    }
    G.registerPlugin(ST);
    ST.config({ignoreMobileResize:true});
    G.ticker.lagSmoothing(0);
    G.defaults({ease:'power3.out'});

    // Split home hero title into characters (screen readers get the label)
    const h1 = document.querySelector('.hero h1');
    if (h1) {
      h1.setAttribute('aria-label', 'Techline Manufacturing');
      $('.reveal-line>span', h1).forEach(line => {
        const walk = n => [...n.childNodes].forEach(c => {
          if (c.nodeType === 3) {
            const f = document.createDocumentFragment();
            [...c.textContent].forEach(ch => { const sp = document.createElement('span'); sp.className = 'ch'; sp.setAttribute('aria-hidden','true'); sp.textContent = ch; f.appendChild(sp); });
            c.replaceWith(f);
          } else walk(c);
        });
        walk(line);
      });
    }

    const mm = G.matchMedia();
    mm.add({tab:'(min-width:760px)', ok:'(prefers-reduced-motion: no-preference)'}, ctx => {
      const {tab, ok} = ctx.conditions;
      if (!ok) { G.set('.hero .copy h1, .hero .fade-in, .hero .coords, .phead .fade-in', {autoAlpha:1}); return; }
      const k = tab ? 1 : 0.6;

      if (h1) {
        // HOME HERO intro
        const intro = G.timeline({defaults:{duration:1.1}});
        intro.from('.hero .media', {scale:1.18, duration:1.8, ease:'power2.out'})
          .from('header.bar', {yPercent:-100, duration:.9}, .2)
          .set('.hero .copy h1', {autoAlpha:1}, .3)
          .from('.hero h1 .ch', {yPercent:115, rotation:8, transformOrigin:'0% 100%', stagger:.028, duration:1}, .3)
          .fromTo('.hero .fade-in', {autoAlpha:0, y:24}, {autoAlpha:1, y:0, stagger:.12, duration:.9}, .9)
          .fromTo('.hero .coords', {autoAlpha:0, x:20}, {autoAlpha:1, x:0, duration:.9}, 1.1);
        if (document.querySelector('.ticker')) intro.from('.ticker', {yPercent:100, autoAlpha:0, duration:.8}, 1.2);
        setTimeout(() => { if (intro.progress() < 1) intro.progress(1); }, 3200);
        G.timeline({scrollTrigger:{trigger:'.hero', start:'top top', end:'bottom top', scrub:true, invalidateOnRefresh:true}})
          .fromTo('.hero video', {scale:1}, {scale:1.12, ease:'none', immediateRender:false}, 0)
          .fromTo('.hero .copy', {y:0, opacity:1}, {y:-140*k, opacity:.1, ease:'none', immediateRender:false}, 0)
          .fromTo('.hero .coords', {y:0, opacity:1}, {y:-80, opacity:0, ease:'none', immediateRender:false}, 0);
      }

      // INNER PAGE header intro
      if (document.querySelector('.phead')) {
        const ph = G.timeline();
        ph.from('.phead .bg', {scale:1.15, autoAlpha:0, duration:1.4, ease:'power2.out'})
          .fromTo('.phead .fade-in', {autoAlpha:0, y:30}, {autoAlpha:1, y:0, stagger:.1, duration:.9}, .2);
        setTimeout(() => { if (ph.progress() < 1) ph.progress(1); }, 2600);
      }

      // Header hides on scroll down, returns on scroll up
      const hide = G.to('header.bar', {yPercent:-100, paused:true, duration:.4, ease:'power2.inOut'});
      ST.create({start:300, end:'max', onUpdate:s => document.documentElement.classList.contains('menu-open') ? null : (s.direction === 1 ? hide.play() : hide.reverse()), onLeaveBack:() => hide.reverse()});

      // Ticker speeds up with scroll velocity
      if (document.querySelector('.ticker div')) {
        const tick = G.to('.ticker div', {xPercent:-50, duration:40, ease:'none', repeat:-1});
        ST.create({onUpdate:s => { const v = Math.min(Math.abs(s.getVelocity())/250, 8); G.to(tick, {timeScale:(s.direction||1)*(1+v), duration:.2, overwrite:true}); G.to(tick, {timeScale:1, duration:1.2, delay:.25}); }});
      }

      // Parallax: 2-3 depths per scene
      $('[data-speed]').forEach(el => {
        const sp = +el.dataset.speed, host = el.closest('section'); if (!host) return;
        const amt = () => (innerHeight/2 + Math.min(host.offsetHeight, innerHeight)/2) * sp * k;
        const near = el.classList.contains('near') && tab;
        G.fromTo(el, {y:() => -amt(), yPercent: near ? -50 : 0}, {y:() => amt(), yPercent: near ? -50 : 0, ease:'none', scrollTrigger:{trigger:host, start:'top bottom', end:'bottom top', scrub:true, invalidateOnRefresh:true}});
      });

      // Reveals
      const rev = $('.reveal').filter(el => !el.classList.contains('pod') && !el.closest('.cards') && !el.closest('.depth'));
      if (document.querySelector('.depth .near')) G.from('.depth .near', {autoAlpha:0, duration:1.2, scrollTrigger:{trigger:'.depth', start:'top 70%', once:true}});
      G.set(rev, {autoAlpha:0, y:50});
      ST.batch(rev, {start:'top 88%', once:true, onEnter:b => G.to(b, {autoAlpha:1, y:0, duration:1.1, stagger:.12})});

      // Headings wipe up from a mask
      $('section:not(.hero):not(.phead) h2').forEach(h => G.from(h, {clipPath:'inset(0 0 100% 0)', yPercent:30, duration:1.1, ease:'power4.out', scrollTrigger:{trigger:h, start:'top 88%', once:true}}));

      // Project pods tip up into place
      const pods = $('.pod');
      G.set(pods, {autoAlpha:0, y:140, rotationX:-28, scale:.9, transformPerspective:1100, transformOrigin:'50% 100%'});
      ST.batch(pods, {start:'top 92%', once:true, onEnter:b => G.to(b, {autoAlpha:1, y:0, rotationX:0, scale:1, duration:1.3, stagger:.14, ease:'expo.out'})});

      // Floating parts turn as they pass
      $('[data-tilt]').forEach(f => G.fromTo(f, {'--sy':'9deg'}, {'--sy':'-9deg', ease:'none', scrollTrigger:{trigger:f, start:'top bottom', end:'bottom top', scrub:true}}));

      // Service cards rise in
      const cards = $('.cards .card');
      G.set(cards, {autoAlpha:0, y:60, rotationX:-20, transformPerspective:900, transformOrigin:'50% 0%'});
      ST.batch(cards, {start:'top 90%', once:true, onEnter:b => G.to(b, {autoAlpha:1, y:0, rotationX:0, duration:1, stagger:.1})});

      // Capability images zoom out gently as they scroll
      $('.svc-img img').forEach(img => G.fromTo(img, {scale:1.18}, {scale:1, ease:'none', scrollTrigger:{trigger:img.parentNode, start:'top bottom', end:'bottom top', scrub:true}}));
    });

    // Keep trigger positions true as fonts and lazy images settle
    let rt; const refresh = () => { clearTimeout(rt); rt = setTimeout(() => ST.refresh(), 150); };
    addEventListener('load', refresh);
    document.fonts && document.fonts.ready.then(refresh);
    $('img[loading="lazy"]').forEach(i => i.complete || i.addEventListener('load', refresh, {once:true}));
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
