// Snowline, live: the last three weeks of snow. Station depths change every day, the satellite picture every four days or more,
// and wind covers only the last 7 days, because that is all the wind file holds.
// Everything is read from line.itogeospatial.com. If any of it is missing, the still picture stays.
import { Map, setWorkerUrl } from '/assets/maplibre/maplibre-gl.mjs';
setWorkerUrl(new URL('/assets/maplibre/maplibre-gl-worker.mjs', location.href).href);

const BASE = 'https://line.itogeospatial.com/snow/', AREA = { w: -112.6, s: 44.55, e: -109, n: 46.35 };
const DAYS = 21;
const $ = id => document.getElementById(id), box = $('snow'), slider = $('snow-day');
const get = async p => { const r = await fetch(BASE + p, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`${p} ${r.status}`); return r; };
const json = async p => (await get(p)).json();
const inside = s => s.lon >= AREA.w && s.lon <= AREA.e && s.lat >= AREA.s && s.lat <= AREA.n;
const merc = lat => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
const say = (iso, opt = { month: 'long', day: 'numeric' }) => new Date(iso + 'T12:00').toLocaleDateString('en-US', opt);
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const points = f => ({ type: 'FeatureCollection', features: f });
const point = (s, properties) => ({ type: 'Feature', properties, geometry: { type: 'Point', coordinates: [s.lon, s.lat] } });

// Six big image panels are shrunk one at a time onto one canvas, so a phone never holds them all
async function snowCanvas(date) {
  const small = innerWidth < 700, cv = document.createElement('canvas'), W = small ? 500 : 900, H = small ? 750 : 1350;
  cv.width = W * 3; cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true });
  const mid = Math.round(H * (merc(AREA.n) - merc(45.45)) / (merc(AREA.n) - merc(AREA.s)));
  for (const [row, y, h] of [[1, 0, mid], [0, mid, H - mid]]) for (let c = 0; c < 3; c++) {
    const blob = await (await get(`api/tile/${date}/latest_r${row}c${c}.webp`)).blob();
    const im = await createImageBitmap(blob, { resizeWidth: W, resizeHeight: h, resizeQuality: 'medium' });
    g.drawImage(im, c * W, y); im.close();
  }
  const d = g.getImageData(0, 0, cv.width, cv.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    // Bare ground is clear in the source. Cloud is gray and spots no satellite saw are dark with stripes: both become one gray, so neither looks like bare ground
    const blue = p[i + 2] - p[i] > 60, a = p[i + 3];
    [p[i], p[i + 1], p[i + 2], p[i + 3]] = blue && a >= 90 ? [222, 240, 249, 255] : !blue && a >= 30 ? [128, 130, 138, 200] : [0, 0, 0, 0];
  }
  g.putImageData(d, 0, 0);
  return cv;
}

// A round distance field, so one image can take any color and a white rim
function disc() {
  const n = 80, d = new ImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) d.data[(y * n + x) * 4 + 3] = Math.max(0, Math.min(255, 255 * (.75 - (Math.hypot(x - 39.5, y - 39.5) - 27) / 16)));
  return d;
}

function arrow() {
  const c = document.createElement('canvas'); c.width = c.height = 48;
  const g = c.getContext('2d'); g.lineWidth = 6; g.lineCap = g.lineJoin = 'round';
  for (const [color, w] of [['#14120f', 11], ['#ff8a5c', 5]]) {
    g.strokeStyle = color; g.lineWidth = w; g.beginPath();
    g.moveTo(24, 42); g.lineTo(24, 8); g.moveTo(12, 20); g.lineTo(24, 8); g.lineTo(36, 20); g.stroke();
  }
  return g.getImageData(0, 0, 48, 48);
}

async function start() {
  const [season, wind, dates, normals] = await Promise.all([
    json('data/snotel_season.json'), json('api/wind/stations_7d.json').catch(() => ({ stations: [] })),
    json('data_10m/dates.json'), json('data/snotel_normals.json').catch(() => null)]);

  const st = season.stations.filter(s => inside(s) && s.history.length).map(s => ({ ...s, by: Object.fromEntries(s.history.map(h => [h.date, h.depth_in])) }));
  // The newest day that most stations have reported
  const all = [...new Set(st.flatMap(s => s.history.slice(-DAYS - 5).map(h => h.date)))].sort();
  const last = all.findLastIndex(d => st.filter(s => s.by[d] != null).length > st.length * .7);
  const days = all.slice(Math.max(0, last - DAYS + 1), last + 1);
  if (days.length < 2) throw new Error('no recent days');

  // Satellite pictures at least four days apart, newest first. Only complete ones that saw half the area or more, and the last one from before the first day
  const listed = dates.dates.filter(p => p <= days.at(-1)), before = listed.filter(p => p <= days[0]).length;
  const tried = await Promise.all(listed.slice(Math.max(0, before - 4)).reverse().map(p => json(`data_10m/${p}/snowline.json`).then(m => ({ p, seen: m.latest.chunks.length === 6 ? m.latest.coverage_pct : 0 })).catch(() => ({ p, seen: 0 }))));
  const passes = [];
  for (const { p } of tried.filter(x => x.seen >= 50)) {
    if (passes.length && new Date(passes.at(-1)) - new Date(p) < 4 * 864e5) continue;
    passes.push(p);
    if (p <= days[0]) break;
  }
  if (!passes.length) passes.push(tried.reduce((x, y) => y.seen > x.seen ? y : x).p);

  const local = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Denver' });
  const gusts = wind.stations.filter(inside).map(s => {
    const by = {};
    for (const [t, , gust, dir] of s.obs) { const d = local.format(new Date(t)); if (gust != null && dir != null && !(by[d]?.gust >= gust)) by[d] = { gust, dir }; }
    return { ...s, by };
  });
  const usual = (s, d) => normals?.normals?.[s.id]?.[d.slice(5)]?.median;

  const map = new Map({
    container: 'snow-map', center: [-110.95, 45.42], zoom: 7.9, minZoom: 6.2, maxZoom: 11.5,
    maxBounds: [AREA.w, AREA.s, AREA.e, AREA.n], dragRotate: false, pitchWithRotate: false, touchPitch: false, cooperativeGestures: true, attributionControl: false,
    locale: { 'CooperativeGesturesHandler.WindowsHelpText': 'Hold Ctrl and scroll to zoom', 'CooperativeGesturesHandler.MacHelpText': 'Hold ⌘ and scroll to zoom', 'CooperativeGesturesHandler.MobileHelpText': 'Use two fingers to move the map' },
    style: { version: 8, sources: { dem: { type: 'raster-dem', encoding: 'terrarium', tileSize: 256, maxzoom: 12, tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'] } },
      layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#5b5a50' } },
        { id: 'relief', type: 'hillshade', source: 'dem', paint: { 'hillshade-exaggeration': .75, 'hillshade-shadow-color': '#1c2a33', 'hillshade-highlight-color': '#ffffff', 'hillshade-accent-color': '#33424a' } }] },
  });
  map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation();
  const [cv] = await Promise.all([snowCanvas(passes[0]), new Promise(r => map.once('load', r))]);
  map.addImage('disc', disc(), { pixelRatio: 2, sdf: true });
  map.addImage('arrow', arrow(), { pixelRatio: 2 });
  const ready = [];
  const addSnow = (p, canvas) => {
    map.addSource('snow-' + p, { type: 'canvas', canvas, animate: false, coordinates: [[AREA.w, AREA.n], [AREA.e, AREA.n], [AREA.e, AREA.s], [AREA.w, AREA.s]] });
    map.addLayer({ id: 'snow-' + p, type: 'raster', source: 'snow-' + p, paint: { 'raster-fade-duration': 0, 'raster-opacity': 0, 'raster-opacity-transition': { duration: 300 } } }, 'relief');
    ready.push(p); ready.sort();
  };
  addSnow(passes[0], cv);
  for (const id of ['wind', 'stations', 'towns']) map.addSource(id, { type: 'geojson', data: points([]) });
  const text = (field, size, more) => ({ 'text-field': field, 'text-font': ['Host Grotesk'], 'text-size': size, ...more });
  map.addLayer({ id: 'towns', type: 'symbol', source: 'towns', layout: text(['get', 'name'], 14), paint: { 'text-color': '#14120f', 'text-halo-color': '#ffffffcc', 'text-halo-width': 1.6 } });
  map.addLayer({ id: 'wind', type: 'symbol', source: 'wind', layout: { 'icon-image': 'arrow', 'icon-rotate': ['get', 'to'], 'icon-size': ['interpolate', ['linear'], ['get', 'gust'], 20, .7, 60, 1.5], 'icon-allow-overlap': true, 'icon-rotation-alignment': 'map' } });
  // Circle and number are one symbol, so crowded stations make way for the deepest and appear on zooming in
  map.addLayer({ id: 'stations', type: 'symbol', source: 'stations', layout: text(['to-string', ['get', 'depth']], 14, { 'icon-image': 'disc', 'icon-size': ['interpolate', ['linear'], ['get', 'depth'], 0, .8, 45, 1.25], 'symbol-sort-key': ['-', 0, ['get', 'depth']], 'icon-padding': 0, 'text-padding': 0, 'text-ignore-placement': true, 'text-allow-overlap': true }), paint: {
    'icon-color': ['interpolate', ['linear'], ['get', 'gain'], 0, '#14120f', 5, '#6d5a1f', 12, '#e0b52f', 20, '#ffd23f'], 'icon-halo-color': '#fff', 'icon-halo-width': 1.4, 'text-color': ['case', ['>', ['get', 'gain'], 9], '#14120f', '#fff'] } });
  map.getSource('towns').setData(points([['Bozeman', 45.68, -111.04], ['Livingston', 45.66, -110.56], ['Big Sky', 45.26, -111.3], ['Cooke City', 45.02, -109.93], ['Red Lodge', 45.19, -109.25], ['Big Timber', 45.83, -109.95], ['Ennis', 45.35, -111.73]].map(([name, lat, lon]) => point({ lat, lon }, { name }))));

  const reads = d => st.filter(s => s.by[d] != null && s.by[days[0]] != null).map(s => ({ s, depth: s.by[d], gain: s.by[d] - s.by[days[0]] }));
  const inch = n => `${Math.round(n)} in`, change = n => n > 0 ? `up ${inch(n)}` : n < 0 ? `down ${inch(-n)}` : 'no change';
  const show = i => {
    const d = days[i], now = reads(d);
    map.getSource('stations').setData(points(now.map(r => point(r.s, { depth: r.depth, gain: Math.max(0, r.gain), id: r.s.id }))));
    // The newest picture taken by this day
    const pic = ready.findLast(p => p <= d);
    for (const p of ready) map.setPaintProperty('snow-' + p, 'raster-opacity', p === pic ? 1 : 0);
    $('snow-pass').textContent = pic ? `Satellite picture: the newest clear look at each spot in the 10 days to ${say(pic)}.` : '';
    const g = gusts.filter(s => s.by[d]).map(s => ({ s, ...s.by[d] })).sort((a, b) => b.gust - a.gust);
    map.getSource('wind').setData(points(g.filter(x => x.gust >= 25).map(x => point(x.s, { gust: x.gust, to: (x.dir + 180) % 360 }))));
    slider.value = i; slider.setAttribute('aria-valuetext', say(d)); $('snow-date').textContent = say(d, { weekday: 'long', month: 'long', day: 'numeric' });
    const pairs = now.map(r => [r.depth, usual(r.s, d)]).filter(p => p[1] > 0);
    const facts = [[inch(mean(now.map(r => r.depth))), `average depth at ${now.length} stations`]];
    if (pairs.length > 5) facts.push([`${Math.round(mean(pairs.map(p => p[0])) / mean(pairs.map(p => p[1])) * 100)}%`, 'of the usual depth for this date']);
    if (g[0]) facts.push([`${Math.round(g[0].gust)} mph`, `strongest gust, ${g[0].s.name}`]);
    else facts.push(['', '']); // keeps the space, so nothing jumps when wind starts
    $('snow-facts').replaceChildren(...facts.map(([a, b]) => { const p = document.createElement('p'), t = document.createElement('b'); t.textContent = a; p.append(t, b); return p; }));
  };
  let timer, touched = false;
  slider.max = days.length - 1;
  slider.addEventListener('input', () => { touched = true; clearInterval(timer); show(+slider.value); });
  map.on('click', 'stations', e => {
    const s = st.find(s => s.id === e.features[0].properties.id), d = days[slider.value], u = usual(s, d);
    $('snow-spot').textContent = `${s.name}: ${inch(s.by[d])} deep, ${change(s.by[d] - s.by[days[0]])} since ${say(days[0])}${u ? `, usually ${inch(u)}` : ''}.`;
  });
  map.on('mousemove', 'stations', () => { map.getCanvas().style.cursor = 'pointer'; });
  map.on('mouseleave', 'stations', () => { map.getCanvas().style.cursor = ''; });
  $('snow-since').textContent = `Deeper than on ${say(days[0])}`;
  $('snow-in').addEventListener('click', () => map.zoomIn()); $('snow-out').addEventListener('click', () => map.zoomOut());

  // Play the three weeks once when it comes into view, then rest on the newest day
  show(days.length - 1);
  map.once('idle', async () => {
    box.classList.add('live');
    // Older pictures load one at a time behind the newest; one that fails is left out
    for (const p of passes.slice(1)) await snowCanvas(p).then(c => addSnow(p, c)).catch(e => console.warn('Snow picture missing:', e.message));
    show(+slider.value);
    if (touched) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const seen = new IntersectionObserver(v => {
      if (!v.some(x => x.isIntersecting)) return;
      seen.disconnect();
      if (touched) return;
      let i = 0; show(0);
      timer = setInterval(() => { show(++i); if (i >= days.length - 1) clearInterval(timer); }, 380);
    }, { threshold: .4 });
    seen.observe(box);
  });
}
start().catch(e => { console.warn('Snowline live view not loaded:', e.message); });
