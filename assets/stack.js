// Public records for one part of Bozeman, one sheet per source, that drop together into one map.
// Each sheet shows a real record as it was collected. Names of people are left out.
const SHEETS = await (await fetch('/assets/stack.json')).json();
const stack = document.getElementById('stack'), list = document.getElementById('sheets'), join = document.getElementById('join');
const record = document.querySelector('.record'), layers = [stack.querySelector('img')];

for (const s of SHEETS) {
  const img = new Image(1400, 1400);
  img.loading = 'lazy'; img.src = `/assets/img/stack-${s.id}.webp`; img.alt = ''; stack.append(img); layers.push(img);
}
const buttons = SHEETS.map((s, i) => {
  const li = document.createElement('li'), b = document.createElement('button'), n = document.createElement('b'), from = document.createElement('span');
  b.type = 'button'; b.style.setProperty('--c', s.color);
  n.textContent = `${s.count.toLocaleString('en-US')} ${s.name}`; from.textContent = s.how;
  b.append(n, from); li.append(b); list.prepend(li); // top sheet first, like the stack
  b.addEventListener('click', () => { stop(); if (+join.value > 60) glide(0, 900); pick(i); });
  return b;
});

let picked = -1, raf = 0;
const pick = i => {
  picked = i;
  buttons.forEach((b, j) => b.setAttribute('aria-pressed', j === i));
  document.getElementById('record-from').textContent = SHEETS[i].from;
  document.getElementById('record').textContent = SHEETS[i].raw;
  place(+join.value);
};
const place = v => {
  const k = 1 - v / 100, size = stack.clientWidth;
  join.value = v;
  stack.style.transform = `translateY(${k * 29}%) rotateX(${k * 62}deg) rotateZ(${k * -42}deg) scale(${1 - k * .27})`;
  layers.forEach((l, i) => {
    l.style.transform = `translateZ(${i * k * size * .128}px)`;
    // Apart, the chosen sheet is bright. Together, the big color sheets go quiet so the detail reads
    if (i) l.style.opacity = v > 50 ? SHEETS[i - 1].flat : i - 1 === picked ? 1 : .42;
  });
  record.classList.toggle('gone', v > 50);
};
const stop = () => { cancelAnimationFrame(raf); raf = 0; clearInterval(tour); };
const glide = (to, ms, then) => {
  const from = +join.value, t0 = performance.now();
  const step = t => {
    const p = Math.min(1, (t - t0) / ms), e = p < .5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
    place(from + (to - from) * e);
    if (p < 1) raf = requestAnimationFrame(step); else then?.();
  };
  raf = requestAnimationFrame(step);
};
join.addEventListener('input', () => { stop(); place(+join.value); });
new ResizeObserver(() => place(+join.value)).observe(stack);

// Once in view: each source in turn, then all of them together
let tour;
place(0); pick(0);
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const seen = new IntersectionObserver(v => {
    if (!v.some(x => x.isIntersecting)) return;
    seen.disconnect();
    let i = 0;
    tour = setInterval(() => { if (++i < SHEETS.length) return pick(i); clearInterval(tour); glide(100, 2200); }, 1500);
  }, { threshold: .4 });
  seen.observe(stack.parentElement);
}
