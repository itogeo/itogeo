// The front page map: an aerial photo and the same ground as data, moving together.
// The two still pictures underneath stay in place until both maps have drawn, or for good if they cannot.
import { Map, setWorkerUrl } from '/assets/maplibre/maplibre-gl.mjs';
setWorkerUrl(new URL('/assets/maplibre/maplibre-gl-worker.mjs', location.href).href);

const hero = document.querySelector('.hero'), info = document.getElementById('info');
const AREA = [-111.5, 45.735, -111.225, 45.945], HOME = [-111.358, 45.8395], WIDE = 14500;
const homeZoom = (wide = WIDE) => Math.log2(40075016.7 * Math.max(innerWidth, hero.clientHeight * 1.6) / (512 * wide));

const BLUE = '#53b4d9', DARK = '#14120f';
const src = (id, layer, type, paint, more = {}) => ({ id, type, source: 'place', 'source-layer': layer, paint, ...more });
const wide = (a, b, c) => ['interpolate', ['exponential', 1.6], ['zoom'], 11, a, 14, b, 17, c];
const label = (id, layer, field, color, more = {}, minzoom = 12) => ({
  id, type: 'symbol', source: 'place', 'source-layer': layer, minzoom,
  layout: { 'text-field': field, 'text-font': ['Host Grotesk'], 'text-size': 13, 'text-padding': 12, ...more },
  paint: { 'text-color': color, 'text-halo-color': DARK, 'text-halo-width': 1.6 },
});

// Crops, from the USDA's 2025 satellite estimate for each field
const CROPS = { wheat: ['Wheat', '#f0c04a'], barley: ['Barley and oats', '#c98a3a'], alfalfa: ['Alfalfa', '#2fa673'], hay: ['Hay and pasture', '#8fae5a'], potato: ['Potatoes', '#b78be8'], peas: ['Dry peas', '#a9e6c4'], corn: ['Corn', '#f2703d'], canola: ['Canola', '#fff27a'], fallow: ['Resting', '#8a7663'] };
const crop = ['match', ['get', 'c'], ...Object.entries(CROPS).flatMap(([k, v]) => [k, v[1]]), '#8fae5a'];

const LAYERS = [
  src('rock', 'rock', 'fill', { 'fill-color': ['get', 'color'], 'fill-opacity': .72 }),
  src('rock-edge', 'rock', 'line', { 'line-color': '#14120f', 'line-width': 1.2 }),
  src('wild', 'wild', 'fill', { 'fill-color': ['match', ['get', 'k'], 'moose', '#e2634f', 'mule', '#e0a94f', 'turkey', '#b78be8', '#8fae5a'], 'fill-opacity': ['match', ['get', 'k'], 'moose', .5, .34] }, { filter: ['in', ['get', 'k'], ['literal', ['moose', 'mule', 'turkey', 'pheasant']]] }),
  src('zoning', 'zoning', 'fill', { 'fill-color': ['match', ['get', 'k'], 'home', '#f0c04a', 'shop', '#e2634f', 'work', '#967be0', '#2fa673'], 'fill-opacity': .66 }),
  src('zoning-edge', 'zoning', 'line', { 'line-color': '#14120f', 'line-width': 1.2 }),
  src('fields', 'fields', 'fill', { 'fill-color': crop, 'fill-opacity': ['match', ['get', 't'], 'D', .55, .95] }),
  src('fields-edge', 'fields', 'line', { 'line-color': '#14120f', 'line-opacity': ['match', ['get', 't'], 'D', .25, .8], 'line-width': wide(.6, 1.6, 3) }),
  // The photo's light and dark over the crop colors, so tracks and sprinkler rings stay visible
  { id: 'grain', type: 'raster', source: 'usgs', paint: { 'raster-saturation': -1, 'raster-contrast': .7, 'raster-opacity': .2 } },
  src('channel', 'channel', 'fill', { 'fill-color': '#e2634f', 'fill-opacity': .4 }),
  src('flood', 'flood', 'fill', { 'fill-color': '#5d86e8', 'fill-opacity': .2 }),
  src('wetlands', 'wetlands', 'fill', { 'fill-color': ['match', ['get', 'kind'], 'Freshwater Emergent Wetland', '#37a08a', 'Freshwater Scrub-Shrub Wetland', '#2c8f86', 'Freshwater Forested Wetland', '#1f6d6b', '#5b8a45'], 'fill-opacity': .68 }),
  src('streams', 'streams', 'line', { 'line-color': BLUE, 'line-width': wide(.5, 1.5, 5), 'line-opacity': .9 }),
  src('fish', 'fish', 'line', { 'line-color': '#bff0ff', 'line-width': wide(1.4, 3.4, 8) }, { filter: ['==', ['get', 'trout'], 1] }),
  src('water', 'water', 'fill', { 'fill-color': BLUE }),
  src('fishing', 'fishing', 'fill', { 'fill-color': '#ff9d5c', 'fill-opacity': .8 }),
  src('parcels', 'parcels', 'line', { 'line-color': '#fff', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 11, .12, 14, .36], 'line-width': wide(.3, .8, 1.6) }),
  src('roads-case', 'roads', 'line', { 'line-color': '#101314', 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 11, ['match', ['get', 'c'], 'main', 3, 1], 14, ['match', ['get', 'c'], 'main', 8, 3.4], 17, ['match', ['get', 'c'], 'main', 26, 13]] }, { layout: { 'line-cap': 'round', 'line-join': 'round' } }),
  src('roads', 'roads', 'line', { 'line-color': ['match', ['get', 'c'], 'main', '#fff', '#c9cecb'], 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 11, ['match', ['get', 'c'], 'main', 1.8, .5], 14, ['match', ['get', 'c'], 'main', 4.6, 1.5], 17, ['match', ['get', 'c'], 'main', 18, 8]] }, { layout: { 'line-cap': 'round', 'line-join': 'round' } }),
  src('traffic', 'traffic', 'line', { 'line-color': ['interpolate', ['linear'], ['get', 'aadt'], 0, '#f3d9b1', 3000, '#f0c04a', 15000, '#ffb020'], 'line-width': ['interpolate', ['linear'], ['get', 'aadt'], 0, 1.5, 3000, 5, 25000, 12] }, { layout: { 'line-cap': 'round' } }),
  src('table', 'table', 'line', { 'line-color': '#bff0ff', 'line-width': 1.6 }),
  src('wells', 'wells', 'circle', { 'circle-color': BLUE, 'circle-stroke-color': '#14120f', 'circle-stroke-width': 1, 'circle-radius': ['interpolate', ['linear'], ['get', 'ft'], 0, 3, 400, 9, 1000, 16] }),
  // A railroad the way paper maps draw one: a line with ties across it
  src('rail', 'rail', 'line', { 'line-color': '#14120f', 'line-width': wide(3, 6, 12) }),
  src('rail-line', 'rail', 'line', { 'line-color': '#fff', 'line-width': wide(1, 1.8, 4) }),
  src('rail-ties', 'rail', 'line', { 'line-color': '#fff', 'line-width': wide(4, 9, 18), 'line-dasharray': [.22, 1.1] }),
  src('power-case', 'power', 'line', { 'line-color': '#14120f', 'line-width': wide(3, 5.5, 9) }),
  src('power', 'power', 'line', { 'line-color': '#ff6f61', 'line-width': wide(1.6, 3, 5) }),
  src('buildings', 'buildings', 'fill', { 'fill-color': ['match', ['get', 'k'], 'school', '#ffd23f', 'public', '#c9a2f0', 'business', '#ee8a5f', '#f3d9b1'] }, { minzoom: 11 }),
  src('rights', 'rights', 'circle', { 'circle-color': '#9be3ff', 'circle-radius': wide(.7, 1.7, 5), 'circle-opacity': .85 }),
  src('spots', 'spots', 'circle', { 'circle-color': ['match', ['get', 'kind'], 'Bridge', '#14120f', BLUE], 'circle-stroke-color': '#fff', 'circle-stroke-width': 2, 'circle-radius': wide(3, 5, 9) }),
  src('works', 'works', 'circle', { 'circle-color': '#ffd23f', 'circle-stroke-color': '#14120f', 'circle-stroke-width': 2, 'circle-radius': 8 }),
  src('schools', 'schools', 'circle', { 'circle-color': '#ffd23f', 'circle-stroke-color': '#14120f', 'circle-stroke-width': 2, 'circle-radius': 8 }),
  label('n-schools', 'schools', ['get', 'name'], '#fff', { 'text-offset': [0, 1.2], 'text-anchor': 'top', 'text-size': 15 }, 10),
  label('n-power', 'power', ['concat', ['to-string', ['get', 'kv']], ' kV'], '#ffb3aa', { 'symbol-placement': 'line', 'symbol-spacing': 360 }, 11),
  label('n-table', 'table', ['concat', ['get', 'ft'], ' ft'], '#bff0ff', { 'symbol-placement': 'line' }, 11),
  label('n-water', 'streams', ['get', 'name'], '#a5dcf3', { 'symbol-placement': 'line', 'symbol-spacing': 420, 'text-letter-spacing': .04 }),
  label('n-roads', 'roads', ['get', 'name'], '#fff', { 'symbol-placement': 'line', 'symbol-spacing': 320, 'text-size': 12 }, 14.6),
  { ...label('n-fishing', 'fishing', ['get', 'name'], DARK, {}, 12.5), paint: { 'text-color': DARK } },
  // The property that was clicked
  src('picked-case', 'parcels', 'line', { 'line-color': DARK, 'line-width': 8 }, { filter: ['==', ['get', 'i'], 0], layout: { 'line-join': 'round' } }),
  src('picked', 'parcels', 'line', { 'line-color': '#fff', 'line-width': 4 }, { filter: ['==', ['get', 'i'], 0], layout: { 'line-join': 'round' } }),
  // Unseen copies, so a click finds everything at a spot whichever view is showing
  ...['rock', 'wild', 'zoning', 'soils', 'fields', 'channel', 'flood', 'wetlands', 'water', 'fishing', 'public', 'sewer', 'parcels', 'buildings'].map(n => src('hit-' + n, n, 'fill', { 'fill-opacity': 0 })),
  ...['fish', 'streams', 'traffic', 'roads', 'power', 'rail', 'table'].map(n => src('hit-' + n, n, 'line', { 'line-opacity': 0, 'line-width': 12 })),
  ...['rights', 'spots', 'works', 'schools'].map(n => src('hit-' + n, n, 'circle', { 'circle-opacity': 0, 'circle-radius': 6 })),
];

const KEY = {
  wetlands: ['Wetland', '#37a08a'], flood: ['Flood zone', '#5d86e8'], rights: ['Water rights', '#9be3ff'], channel: ['Where the river can move', '#e2634f'],
  trout: ['Trout water', '#bff0ff'], moose: ['Moose, winter', '#e2634f'], mule: ['Mule deer, winter', '#e0a94f'], turkey: ['Wild turkey', '#b78be8'], pheasant: ['Pheasant', '#8fae5a'],
  home: ['Homes', '#f0c04a'], shop: ['Business', '#e2634f'], work: ['Industry', '#967be0'], open: ['Public', '#2fa673'], school: ['School', '#ffd23f'],
  power: ['Power line', '#ff6f61'], rail: ['Railroad', '#fff', 'ties'], traffic: ['Traffic, wider is busier', '#f0c04a'], bridge: ['Bridges', '#fff', 'ring'], works: ['Planned bridge work', '#ffd23f', 'dot'],
  wells: ['Wells, bigger is deeper', BLUE], table: ['Water table', '#bff0ff'], gravel: ['Young gravel', '#d9cf9a'], young: ['Basin rock', '#c99a4e'], old: ['Old seafloor rock', '#5f7fb0'], ...CROPS,
};
const HIT = LAYERS.map(l => l.id).filter(id => id.startsWith('hit-'));
const BASE = ['streams', 'water', 'roads', 'roads-case', 'n-water', 'n-roads', 'picked-case', 'picked', ...HIT];
const LINES = ['rail', 'rail-line', 'rail-ties', 'power-case', 'power', 'n-power'];
// at and wide: where the button moves the map. tell: what a click says first in that view
const VIEWS = {
  all: { show: ['fields', 'grain', 'fields-edge', 'wetlands', 'fish', 'parcels', 'buildings', ...LINES, 'spots'], key: ['wheat', 'alfalfa', 'wetlands', 'power', 'rail', 'bridge'], tell: [] },
  farms: { show: ['fields', 'grain', 'fields-edge'], key: ['wheat', 'barley', 'alfalfa', 'hay', 'potato', 'peas'], tell: ['fields', 'soils', 'rights'] },
  nature: { at: [-111.338, 45.832], wide: 27000, show: ['wild', 'wetlands', 'fish', 'fishing', 'n-fishing'], key: ['moose', 'mule', 'turkey', 'pheasant', 'trout', 'wetlands'], tell: ['wild', 'fish', 'fishing', 'wetlands'] },
  water: { at: [-111.318, 45.835], wide: 15000, show: ['flood', 'channel', 'wetlands', 'rights'], key: ['rights', 'wetlands', 'flood', 'channel'], strong: { flood: .5 }, tell: ['flood', 'channel', 'rights', 'wetlands', 'streams'] },
  town: { at: [-111.3465, 45.8555], wide: 6800, show: ['zoning', 'zoning-edge', 'parcels', 'buildings', ...LINES, 'schools', 'n-schools'], key: ['home', 'shop', 'work', 'open', 'school'], tell: ['schools', 'zoning', 'buildings', 'power'] },
  infra: { at: [-111.345, 45.845], wide: 17000, show: ['traffic', ...LINES, 'spots', 'works', 'buildings'], key: ['traffic', 'power', 'rail', 'bridge', 'works'], tell: ['works', 'spots', 'power', 'rail', 'traffic', 'sewer'] },
  under: { at: [-111.3625, 45.84], wide: 28000, show: ['rock', 'rock-edge', 'table', 'n-table', 'wells'], key: ['wells', 'table', 'gravel', 'young', 'old'], tell: ['rock', 'soils', 'table'] },
};

const options = (container, style) => ({
  container, style, center: HOME, zoom: homeZoom(), minZoom: 10.6, maxZoom: 17.4, maxBounds: AREA,
  dragRotate: false, pitchWithRotate: false, touchPitch: false, cooperativeGestures: true, attributionControl: false,
  locale: { 'CooperativeGesturesHandler.WindowsHelpText': 'Hold Ctrl and scroll to zoom', 'CooperativeGesturesHandler.MacHelpText': 'Hold ⌘ and scroll to zoom', 'CooperativeGesturesHandler.MobileHelpText': 'Use two fingers to move the map' },
});
const USGS = { type: 'raster', tileSize: 256, maxzoom: 16, bounds: AREA, tiles: ['https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}'] };
const photo = new Map(options('photo-map', {
  version: 8,
  sources: { usgs: USGS },
  layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#4b4a3d' } }, { id: 'usgs', type: 'raster', source: 'usgs' }],
}));
const data = new Map(options('data-map', {
  version: 8,
  sources: {
    place: { type: 'vector', tiles: [location.origin + '/assets/tiles/manhattan/{z}/{x}/{y}.pbf'], minzoom: 10, maxzoom: 14, bounds: AREA },
    usgs: USGS,
  },
  // The same photo, dark and gray, so the land still shows between the data
  layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#1b1d1d' } }, { id: 'usgs', type: 'raster', source: 'usgs', paint: { 'raster-saturation': -1, 'raster-brightness-max': .42, 'raster-contrast': .15 } }, ...LAYERS],
}));
for (const m of [photo, data]) { m.touchZoomRotate.disableRotation(); m.keyboard.disableRotation(); }

// Keep the two in step
let busy = false;
const follow = (a, b) => a.on('move', e => {
  if (busy) return;
  busy = true;
  b.jumpTo({ center: a.getCenter(), zoom: a.getZoom() });
  busy = false;
  if (e.originalEvent) hero.classList.add('exploring');
});
follow(photo, data); follow(data, photo);

const pick = i => { for (const id of ['picked-case', 'picked']) data.setFilter(id, ['==', ['get', 'i'], i]); };
const close = () => { info.hidden = true; pick(0); };

// View buttons
const buttons = [...document.querySelectorAll('[data-view]')], key = document.getElementById('key');
let view = 'all';
const choose = name => {
  view = name;
  const v = VIEWS[name], on = new Set([...BASE, ...v.show]);
  for (const l of LAYERS) data.setLayoutProperty(l.id, 'visibility', on.has(l.id) ? 'visible' : 'none');
  for (const id of ['flood']) data.setPaintProperty(id, 'fill-opacity', v.strong?.[id] ?? LAYERS.find(l => l.id === id).paint['fill-opacity']);
  for (const b of buttons) b.setAttribute('aria-pressed', b.dataset.view === name);
  key.replaceChildren(...v.key.map(k => { const li = document.createElement('li'); li.textContent = KEY[k][0]; li.style.setProperty('--c', KEY[k][1]); li.className = KEY[k][2] ?? ''; return li; }));
  close();
};
// Each button also moves to where its subject shows best
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const go = (v, duration = still() ? 0 : 1100) => data.easeTo({ center: v.at ?? HOME, zoom: homeZoom(v.wide), duration });
for (const b of buttons) b.addEventListener('click', () => {
  choose(b.dataset.view); go(VIEWS[b.dataset.view]); place();
  if (+hero.style.getPropertyValue('--v') > 50) hero.dispatchEvent(new CustomEvent('slide', { detail: 40 }));
});

// Click anywhere: a block of ground comes out, with the photo on top and what a driller hit underneath
const n = v => Number(v).toLocaleString('en-US'), acres = p => p.acres ? `${n(p.acres)} acres` : '';
const upper = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const lower = s => s ? s[0].toLowerCase() + s.slice(1) : s;
const SAY = {
  fish: p => [`Fish in ${p.name}`, [p.fish]],
  fishing: p => [p.name, [acres(p)]],
  fields: p => [p.crop || 'Farm field', [lower(p.kind), acres(p)]],
  buildings: p => [p.kind === 'Unclassified' ? 'Building' : p.kind, [p.sqft && `${n(p.sqft)} sq ft`]],
  zoning: p => ['Zoning', [p.name, p.by]],
  schools: p => [p.name, [p.kids && `${n(p.kids)} students`]],
  public: p => ['Public land', [acres(p)]],
  roads: p => [p.name || 'Road', []],
  power: p => ['Power line', [p.kv > 0 && `${p.kv} kV`]],
  rail: p => ['Railroad', [p.owner, p.main && 'main line']],
  traffic: p => [p.road || 'Road', [p.aadt && `${n(p.aadt)} vehicles a day`]],
  spots: p => [p.name || p.kind, [p.name && lower(p.kind), p.year && `built ${p.year}`]],
  works: p => ['Planned work', [p.kind, p.year]],
  sewer: p => ['Sewer district', [p.name]],
  water: p => [p.name || p.kind, []],
  streams: p => [p.name || p.kind, []],
  wetlands: p => [p.kind === 'Riparian' ? 'Riverside woods' : 'Wetland', [acres(p)]],
  flood: p => ['Flood zone ' + p.zone, [lower(p.kind)]],
  channel: p => ['River movement zone', [p.river + ' River']],
  rights: p => ['Water right', [p.use && lower(p.use), p.source && `from ${lower(p.source)}`]],
  soils: p => ['Soil', [p.soil, p.drain]],
  table: p => ['Water table', [`about ${n(p.ft)} ft above sea level`]],
  rock: p => ['Rock unit', [p.name, p.age && `${p.age} age`]],
};
const make = (tag, text, cls) => { const x = document.createElement(tag); if (text) x.textContent = text; if (cls) x.className = cls; return x; };
const draw = (tag, at, ...inside) => { const x = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in at) x.setAttribute(k, at[k]); x.append(...inside); return x; };

let logs;
const wells = () => logs ||= fetch('/assets/wells.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(() => { logs = null; return []; });
// What the driller wrote first decides the color and the word shown
const EARTH = [[/top ?soil|\bsoils?\b|loam/, '#6b4a31', 'Soil'], [/limestone|dolom/, '#93a7b3', 'Limestone'], [/sandstone|conglom/, '#cf9550', 'Sandstone'], [/shale|claystone|siltstone|mudstone|bentonite/, '#6f7885', 'Shale'], [/gravel|cobble/, '#a79f92', 'Gravel'], [/boulder|rock/, '#8b8f8c', 'Rock'], [/sand/, '#e6cc84', 'Sand'], [/silt/, '#cdb084', 'Silt'], [/clay|gumbo/, '#b4704a', 'Clay']];
const nearest = async ({ lng, lat }) => {
  const k = Math.cos(lat * Math.PI / 180);
  let best = null, away = 2;
  for (const w of await wells()) { const m = Math.hypot((w[1] - lng) * k, w[2] - lat) * 69.05; if (m < away) { away = m; best = w; } }
  if (!best) return null;
  const beds = [];
  for (const [a, b, what] of best[3]) {
    const said = what.toLowerCase(), hit = EARTH.filter(([re]) => re.test(said)).sort((x, y) => said.search(x[0]) - said.search(y[0]))[0], last = beds.at(-1);
    const bed = { a, b, name: hit?.[2] ?? 'Other', color: hit?.[1] ?? '#5d564c' };
    if (last?.name === bed.name) last.b = b; else beds.push(bed);
  }
  if (beds.length > 9) beds.splice(8, 99, { a: beds[8].a, b: beds.at(-1).b, name: `${beds.length - 8} more`, color: '#5d564c' });
  return { id: best[0], water: best[4], away, beds };
};

const block = ({ lng, lat }, beds, water, living, surface) => {
  const A = 92, B = 46, T = 92, deep = beds.at(-1).b - beds[0].a;
  let y = T;
  for (const d of beds) { d.y = y; d.h = 23 + 110 * (d.b - d.a) / deep; y += d.h; }
  const svg = draw('svg', { viewBox: `0 0 360 ${Math.ceil(y + B + 4)}`, role: 'img', 'aria-label': `A block of ground. On top: ${surface[0]}. Below: ${beds.map(d => `${d.name} ${d.a} to ${d.b} feet`).join(', ')}` });
  const face = (d, right) => right ? `${A},${d.y + B} ${2 * A},${d.y} ${2 * A},${d.y + d.h} ${A},${d.y + d.h + B}` : `0,${d.y} ${A},${d.y + B} ${A},${d.y + d.h + B} 0,${d.y + d.h}`;
  const words = (at, head, more) => { const x = draw('text', { x: 2 * A + 14, y: at }, draw('tspan', { class: 'b' }, head)); if (more) x.append(draw('tspan', { dx: head ? 7 : 0 }, more)); return x; };
  beds.map((d, i) => {
    const g = draw('g', { class: 'bed', style: `--from:${T - d.y}px;--i:${i}` }, draw('polygon', { points: face(d), fill: d.color }), draw('polygon', { points: face(d, 1), fill: d.color }), draw('polygon', { points: face(d, 1), fill: '#000', opacity: .22 }), words(d.y + d.h / 2 + 5, d.name, `${d.a}–${d.b} ft`));
    return g;
  }).reverse().forEach(g => svg.append(g)); // the top layer is drawn last, so the rest slide out from under it
  const wet = water && beds.find(d => water >= d.a && water <= d.b);
  if (wet) { const w = wet.y + wet.h * (water - wet.a) / (wet.b - wet.a || 1); svg.append(draw('polyline', { class: 'wet', points: `0,${w} ${A},${w + B} ${2 * A},${w}` })); }
  // The aerial photo around the spot, laid flat on top
  const N = 2 ** 15, s = Math.sin(lat * Math.PI / 180), fx = (lng + 180) / 360 * N - .5, fy = (.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * N - .5;
  const top = draw('g', { transform: `matrix(${A} ${-B} ${A} ${B} 0 ${T})`, 'clip-path': 'url(#square)' }, draw('rect', { width: 1, height: 1, fill: '#6f7350' }));
  for (const i of [0, 1]) for (const j of [0, 1]) { const X = Math.floor(fx) + i, Y = Math.floor(fy) + j; top.append(draw('image', { href: USGS.tiles[0].replace('{z}', 15).replace('{x}', X).replace('{y}', Y), x: X - fx, y: Y - fy, width: 1.004, height: 1.004, preserveAspectRatio: 'none' })); }
  svg.append(draw('clipPath', { id: 'square' }, draw('rect', { width: 1, height: 1 })), top, draw('ellipse', { class: 'here', cx: A, cy: T, rx: 9, ry: 4.5 }));
  svg.append(words(18, living[0]), words(35, '', living[1]), words(63, surface[0]), words(80, '', surface[1]));
  return svg;
};

const body = document.getElementById('info-body'), title = document.getElementById('info-title');
let turn = 0;
const ask = async lngLat => {
  const { x, y } = data.project(lngLat), mine = ++turn, near = data.queryRenderedFeatures([[x - 5, y - 5], [x + 5, y + 5]], { layers: HIT }), exact = data.queryRenderedFeatures([x, y], { layers: HIT });
  const all = id => (data.getLayer('hit-' + id).type === 'fill' ? exact : near).filter(f => f.layer.id === 'hit-' + id).map(f => f.properties);
  const lots = all('parcels'), lot = lots.find(p => p.owner) ?? lots[0], open = all('public')[0], road = all('roads')[0];
  title.textContent = lot?.addr || lot?.sub || road?.name || (lot ? 'No street address' : 'This spot');
  const owner = open ? open.owner : lot?.owner && (lot.owner === 'private' ? 'private owner' : lot.owner);
  const parts = [make('p', [lot && acres(lot), upper([owner, lot?.mail && `tax mail goes to ${lot.mail}`].filter(Boolean).join(', '))].filter(Boolean).join('. '))];

  const kinds = [...new Set(all('wild').map(p => p.name.replace(' in winter', '')))];
  const on = ['buildings', 'fields', 'water', 'wetlands', 'public', 'roads'].find(id => all(id).length), surface = on ? SAY[on](all(on)[0]) : ['Open ground', []];
  const told = VIEWS[view].tell.filter(id => id !== on).flatMap(id => id === 'wild' ? (kinds.length ? [['Animals in range', [upper(kinds.join(', ').toLowerCase())]]] : []) : all(id).slice(0, 1).map(SAY[id])).slice(0, 2);
  for (const [head, more] of told) { const row = make('p', '', 'told'); row.append(make('b', head), ' ', more.filter(Boolean).join(', ')); parts.push(row); }
  body.replaceChildren(...parts);
  info.hidden = false; info.scrollTop = 0;
  pin.lngLat = lngLat; place(); pick(lot?.i ?? 0);
  hero.classList.add('exploring');

  // Keep the spot in sight: beside the panel, or above it on a phone
  const h = hero.getBoundingClientRect(), r = info.getBoundingClientRect(), above = getComputedStyle(info).getPropertyValue('--above') === '1', edge = info.offsetTop;
  if (above ? y > edge - 40 || y < 100 : x < r.right - h.left + 40) {
    const to = above ? [0, (edge + 90) / 2 - h.height / 2] : [(r.right - h.left + h.width) / 2 - h.width / 2, y - h.height / 2];
    data.easeTo({ center: lngLat, offset: to, duration: still() ? 0 : 700 });
    data.once('moveend', () => { if (mine === turn) reveal(); });
  } else reveal();

  const living = kinds.length && view !== 'nature' ? [upper(kinds.slice(0, 2).join(', ').toLowerCase()), kinds.length > 2 ? `and ${kinds.length - 2} more in range` : 'in range'] : ['', ''];
  const well = await nearest(lngLat);
  if (mine !== turn) return;
  const foot = make('p', '', 'foot');
  if (well) {
    const link = make('a', 'driller’s log');
    link.href = `https://mbmggwic.mtech.edu/reports/SiteSummary.asp?gwicid=${well.id}&reqby=M&`;
    if (well.water) foot.append(make('b', `Water at ${n(well.water)} ft`), '. ');
    foot.append('Layers from a ', link, well.away < .1 ? ' right here.' : ` ${well.away.toFixed(1)} miles away.`);
    body.append(block(lngLat, well.beds, well.water, living, [surface[0], surface[1].filter(Boolean).join(', ')]));
  } else foot.append('No driller’s log within two miles.');
  body.append(foot);
};
// Pull the photo back if it covers the property that was clicked
const reveal = () => {
  const at = data.project(pin.lngLat).x / hero.clientWidth * 100;
  if (parseFloat(getComputedStyle(hero).getPropertyValue('--v')) > at - 12) hero.dispatchEvent(new CustomEvent('slide', { detail: Math.max(4, at - 32) }));
};
const dot = document.getElementById('pin'), pin = { lngLat: null }, dig = document.getElementById('dig'), START = [-111.3445, 45.8349];
const place = () => {
  const s = data.project(START);
  dig.style.transform = `translate(${s.x}px,${s.y}px)`;
  dot.hidden = info.hidden || !pin.lngLat;
  if (dot.hidden) return;
  const p = data.project(pin.lngLat);
  dot.style.transform = `translate(${p.x}px,${p.y}px)`;
};
photo.on('click', e => ask(e.lngLat)); data.on('click', e => ask(e.lngLat)); data.on('move', place);
dig.addEventListener('click', () => ask({ lng: START[0], lat: START[1] }));
info.querySelector('button').addEventListener('click', () => { close(); place(); });

document.getElementById('in').addEventListener('click', () => { hero.classList.add('exploring'); data.zoomIn(); });
document.getElementById('out').addEventListener('click', () => { hero.classList.add('exploring'); data.zoomOut(); });
document.getElementById('home').addEventListener('click', () => {
  hero.classList.remove('exploring'); choose('all'); place();
  data.easeTo({ center: HOME, zoom: homeZoom(), duration: still() ? 0 : 700 });
});
addEventListener('resize', () => { if (!hero.classList.contains('exploring')) data.jumpTo({ center: HOME, zoom: homeZoom() }); place(); });

// Swap each still picture for its map as soon as that map has drawn
data.once('idle', () => { choose('all'); place(); hero.classList.add('data-live'); });
photo.once('idle', () => { if (photo.areTilesLoaded()) hero.classList.add('photo-live'); });
