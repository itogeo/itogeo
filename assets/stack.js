// Public records for one part of Bozeman, one sheet per source, floating over the air photo.
// Each sheet shows a real record as it was collected. Names of people are left out.
const SHEETS = await (await fetch('/assets/stack.json')).json();
const stack = document.getElementById('stack'), list = document.getElementById('sheets');
const layers = [stack.querySelector('img')];

for (const s of SHEETS) {
  const img = new Image(1400, 1400);
  img.loading = 'lazy'; img.src = `/assets/img/stack-${s.id}.webp`; img.alt = ''; stack.append(img); layers.push(img);
}
const buttons = SHEETS.map((s, i) => {
  const li = document.createElement('li'), b = document.createElement('button'), n = document.createElement('b'), from = document.createElement('span');
  b.type = 'button'; b.style.setProperty('--c', s.color);
  n.textContent = `${s.count.toLocaleString('en-US')} ${s.name}`; from.textContent = s.how;
  b.append(n, from); li.append(b); list.prepend(li); // top sheet first, like the stack
  b.addEventListener('click', () => { clearInterval(tour); pick(i); });
  return b;
});

const pick = i => {
  buttons.forEach((b, j) => b.setAttribute('aria-pressed', j === i));
  layers.forEach((l, j) => { if (j) l.style.opacity = j - 1 === i ? 1 : .42; });
  document.getElementById('record-from').textContent = SHEETS[i].from;
  document.getElementById('record').textContent = SHEETS[i].raw;
};
new ResizeObserver(() => layers.forEach((l, i) => { l.style.transform = `translateZ(${i * stack.clientWidth * .128}px)`; })).observe(stack);

// Once in view, each source takes a turn. A click stops the tour
let tour;
pick(0);
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const seen = new IntersectionObserver(v => {
    if (!v.some(x => x.isIntersecting)) return;
    seen.disconnect();
    let i = 0;
    tour = setInterval(() => { pick(++i); if (i === SHEETS.length - 1) clearInterval(tour); }, 1800);
  }, { threshold: .4 });
  seen.observe(stack.parentElement);
}
