// animations.js — motion feel: starfield, damage numbers, banners,
// card flight to the table centre, and the victory star-shower flourish.

export function startStarfield(canvas) {
  const ctx = canvas.getContext('2d');
  let stars = [];
  const resize = () => {
    canvas.width = innerWidth; canvas.height = innerHeight;
    stars = Array.from({ length: 170 }, () => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      r: Math.random() * 1.7 + 0.4, p: Math.random() * Math.PI * 2,
    }));
  };
  resize(); addEventListener('resize', resize);
  (function tick(t) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const s of stars) {
      ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t / 900 + s.p));
      ctx.fillStyle = '#ffeec2';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(tick);
  })(0);
}

// Floating "-7" / "+4 ♥" / "COMBO ×2" above an element.
export function floatText(anchorEl, text, cls = '') {
  const r = anchorEl.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'dmg ' + cls;
  el.textContent = text;
  el.style.left = (r.left + r.width / 2 - 30 + (Math.random() * 36 - 18)) + 'px';
  el.style.top = (r.top + 6) + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1050);
}

export function banner(text) {
  const el = document.getElementById('banner');
  el.textContent = text;
  el.classList.remove('show');
  void el.offsetWidth; // restart the CSS animation
  el.classList.add('show');
}

export function shake(el) {
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
}

// Clone a hand card and fly it to the centre pile, then resolve.
// The real played mini-card is rendered by render-table afterwards.
export function flyToCentre(cardEl) {
  return new Promise((resolve) => {
    if (!cardEl) return resolve();
    const from = cardEl.getBoundingClientRect();
    const centre = document.getElementById('played').getBoundingClientRect();
    const clone = cardEl.cloneNode(true);
    clone.classList.add('flying');
    clone.style.cssText = `position:fixed;left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px;margin:0;`;
    document.body.appendChild(clone);
    cardEl.style.visibility = 'hidden';
    requestAnimationFrame(() => {
      clone.style.transform =
        `translate(${centre.left + centre.width / 2 - from.left - from.width / 2}px,` +
        `${centre.top + centre.height / 2 - from.top - from.height / 2}px) scale(.68) rotate(-4deg)`;
      clone.style.opacity = '0.25';
    });
    setTimeout(() => { clone.remove(); resolve(); }, 470);
  });
}

// Victory flourish: a shower of falling stars.
export function starShower(count = 46) {
  const glyphs = ['✦', '★', '✧', '☀'];
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    el.className = 'spark';
    el.textContent = glyphs[i % glyphs.length];
    el.style.left = Math.random() * 100 + 'vw';
    el.style.top = '-40px';
    el.style.fontSize = (16 + Math.random() * 26) + 'px';
    el.style.animationDelay = (Math.random() * 1.1) + 's';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3800);
  }
}
