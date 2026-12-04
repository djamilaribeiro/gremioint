/* efeitos.js — só visual. Não lê nem altera dados, formulários ou chamadas ao Supabase. */
(() => {
  const $ = s => document.querySelector(s);
  const login = $('#login'), view = $('#view'), nav = $('#nav');
  const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* data de jornal: "Quinta-feira, 4 de dezembro" */
  const d = new Date();
  const dia = d.toLocaleDateString('pt-BR', { weekday: 'long' });
  const resto = d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
  document.querySelectorAll('.data-hoje').forEach(el => {
    el.innerHTML = `<b>${dia[0].toUpperCase() + dia.slice(1)}</b>, ${resto}`;
  });

  /* risco de caneta do menu do tamanho exato da palavra */
  if (nav) new MutationObserver(() => {
    nav.querySelectorAll('a').forEach(a => {
      const r = document.createRange(); const t = [...a.childNodes].find(n => n.nodeType === 3 && n.textContent.trim());
      if (!t) return; r.selectNodeContents(t);
      a.style.setProperty('--w', Math.ceil(r.getBoundingClientRect().width + 6) + 'px');
    });
  }).observe(nav, { childList: true });

  /* entrada da página ao trocar de módulo (só quando o título muda, para não piscar a cada re-render) */
  if (view && !calmo) {
    const SEL = '.lead,.stats,.tabs,.barra,.filtros,.cal-head,.cal,.chart,.tbl,.card,.item,.nota';
    let ultimo = '', tm = 0;
    new MutationObserver(() => {
      const h = view.querySelector('h1'), t = h ? h.textContent : '';
      if (!t || t === ultimo) return;
      ultimo = t;
      view.querySelectorAll(SEL).forEach((el, i) => el.style.setProperty('--i', Math.min(i, 16)));
      view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter');
      clearTimeout(tm); tm = setTimeout(() => view.classList.remove('enter'), 1600);
    }).observe(view, { childList: true });
  }

  /* login: ondas de voz deitadas num chão até o horizonte, como no site (só enquanto a capa está aberta) */
  const cv = $('#ondas');
  if (!cv || !login) return;
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, raf = 0, mx = .5, my = .5, tmx = .5, tmy = .5, t0 = performance.now();
  const tam = () => {
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  addEventListener('resize', tam, { passive: true });
  addEventListener('pointermove', e => {
    if (!login.classList.contains('show')) return;
    tmx = e.clientX / innerWidth; tmy = e.clientY / innerHeight;
    login.style.setProperty('--px', (tmx * 2 - 1).toFixed(3));
    login.style.setProperty('--py', (tmy * 2 - 1).toFixed(3));
  }, { passive: true });

  /* voz: soma de senos com envelope, cada fileira com uma "frase" diferente */
  const voz = (x, z, t) => {
    const env = Math.max(0, Math.sin(x * 2.1 + z * 1.7 + t * .25)) ** 2 * (.55 + .45 * Math.sin(x * .7 - t * .18 + z));
    return env * (Math.sin(x * 9 + t * 1.6 + z * 3) * .6 + Math.sin(x * 23 - t * 2.3 + z * 5) * .4);
  };

  function quadro(agora) {
    raf = 0;
    if (!login.classList.contains('show')) return;
    if (!W) tam();
    const t = calmo ? 0 : (agora - t0) / 1000;
    mx += (tmx - mx) * .05; my += (tmy - my) * .05;
    ctx.clearRect(0, 0, W, H);
    const hz = H * .5, cx = W * (.5 + (mx - .5) * .06), F = 9, LINHAS = W < 700 ? 22 : 34;
    ctx.lineCap = 'round';
    for (let i = LINHAS - 1; i >= 0; i--) {
      const z = 1.2 + i * .62, esc = F / z;                 /* fileira mais longe = menor e mais perto do horizonte */
      const y0 = hz + esc * H * .055;
      const perto = 1 - i / LINHAS;
      const a = (.07 + .5 * perto ** 1.6) * Math.min(1, (y0 - hz) / 40);
      if (a <= .01) continue;
      ctx.beginPath();
      const passos = 120;
      for (let k = 0; k <= passos; k++) {
        const u = k / passos * 2 - 1;                        /* -1..1 no mundo */
        const x = cx + u * W * esc * .16;
        const amp = voz(u * 3, i * .37, t) * esc * H * .012;
        const y = y0 - amp;
        k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      const luz = Math.max(0, 1 - Math.abs((y0 / H) - my) * 3) * .35;
      ctx.strokeStyle = `rgba(${246},${Math.round(190 + 20 * luz)},${Math.round(60 + 40 * luz)},${Math.min(.85, a + luz * perto)})`;
      ctx.lineWidth = Math.max(.6, esc * .22);
      ctx.stroke();
    }
    /* névoa quente no horizonte */
    const g = ctx.createLinearGradient(0, hz - 40, 0, hz + 120);
    g.addColorStop(0, 'rgba(26,20,26,0)'); g.addColorStop(.35, 'rgba(244,131,21,.07)'); g.addColorStop(1, 'rgba(26,20,26,0)');
    ctx.fillStyle = g; ctx.fillRect(0, hz - 40, W, 160);
    if (!calmo && !document.hidden) raf = requestAnimationFrame(quadro);
  }
  const ligar = () => { if (!raf && login.classList.contains('show')) raf = requestAnimationFrame(quadro); };
  new MutationObserver(ligar).observe(login, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', ligar);
  addEventListener('resize', () => { if (calmo) ligar(); });
  ligar();
})();
