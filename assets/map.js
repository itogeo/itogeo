// The front page map: an aerial photo and the same ground as data, moving together.
// The two still pictures underneath stay in place until both maps have drawn, or for good if they cannot.
import { Map, setWorkerUrl } from '/assets/maplibre/maplibre-gl.mjs';
setWorkerUrl(new URL('/assets/maplibre/maplibre-gl-worker.mjs', location.href).href);

const hero = document.querySelector('.hero'), info = document.getElementById('info');
const AREA = [-111.86, 45.255, -111.585, 45.475], HOME = [-111.733, 45.347];
const homeZoom = () => Math.log2(40075016.7 * Math.max(innerWidth, hero.clientHeight * 1.6) / (512 * 7400));

const BLUE = '#53b4d9', DARK = '#14120f';
const src = (id, layer, type, paint, more = {}) => ({ id, type, source: 'ennis', 'source-layer': layer, paint, ...more });
const wide = (a, b, c) => ['interpolate', ['exponential', 1.6], ['zoom'], 11, a, 14, b, 17, c];
const label = (id, layer, field, color, more = {}, minzoom = 12) => ({
  id, type: 'symbol', source: 'ennis', 'source-layer': layer, minzoom,
  layout: { 'text-field': field, 'text-font': ['Host Grotesk'], 'text-size': 13, 'text-padding': 12, ...more },
  paint: { 'text-color': color, 'text-halo-color': DARK, 'text-halo-width': 1.6 },
});

const LAYERS = [
  src('contours', 'contours', 'line', { 'line-color': '#fff', 'line-opacity': ['case', ['==', ['%', ['round', ['/', ['get', 'ft'], 100]], 5], 0], .16, .07], 'line-width': .8 }),
  src('winter', 'winter', 'fill', { 'fill-color': ['match', ['get', 'k'], 'elk', '#d9895b', '#e0c25e'], 'fill-opacity': .3 }),
  src('soils', 'soils', 'fill', { 'fill-color': ['match', ['get', 'k'], 'p', '#e0a63f', '#8f6b3c'], 'fill-opacity': .5 }),
  src('public', 'public', 'fill', { 'fill-color': '#b9a06a', 'fill-opacity': .2 }),
  src('easements', 'easements', 'fill', { 'fill-color': '#e58fb0', 'fill-opacity': .16 }),
  src('fields', 'fields', 'fill', { 'fill-color': ['match', ['get', 't'], 'P', '#b5cf4e', 'S', '#93b547', '#6f9440'], 'fill-opacity': .62 }),
  src('fields-edge', 'fields', 'line', { 'line-color': '#d7ea85', 'line-opacity': .5, 'line-width': 1 }),
  src('flood', 'flood', 'fill', { 'fill-color': '#5d86e8', 'fill-opacity': .2 }),
  src('wetlands', 'wetlands', 'fill', { 'fill-color': ['match', ['get', 'kind'], 'Freshwater Emergent Wetland', '#37a08a', 'Freshwater Scrub-Shrub Wetland', '#2c8f86', 'Freshwater Forested Wetland', '#1f6d6b', '#5b8a45'], 'fill-opacity': .68 }),
  src('streams', 'streams', 'line', { 'line-color': BLUE, 'line-width': wide(.5, 1.5, 5), 'line-opacity': .9 }),
  src('water', 'water', 'fill', { 'fill-color': BLUE }),
  src('fishing', 'fishing', 'fill', { 'fill-color': '#ff9d5c', 'fill-opacity': .8 }),
  src('parcels', 'parcels', 'line', { 'line-color': '#fff', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 11, .12, 14, .36], 'line-width': wide(.3, .8, 1.6) }),
  src('parcels-hit', 'parcels', 'fill', { 'fill-color': '#000', 'fill-opacity': 0 }),
  src('public-edge', 'public', 'line', { 'line-color': '#e2cd98', 'line-opacity': .7, 'line-width': 1.2 }),
  src('easements-edge', 'easements', 'line', { 'line-color': '#f0a5c1', 'line-width': 1.6, 'line-dasharray': [3, 2] }),
  src('roads-case', 'roads', 'line', { 'line-color': '#101314', 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 11, ['match', ['get', 'c'], 'main', 3, 1], 14, ['match', ['get', 'c'], 'main', 8, 3.4], 17, ['match', ['get', 'c'], 'main', 26, 13]] }, { layout: { 'line-cap': 'round', 'line-join': 'round' } }),
  src('roads', 'roads', 'line', { 'line-color': ['match', ['get', 'c'], 'main', '#fff', '#c9cecb'], 'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 11, ['match', ['get', 'c'], 'main', 1.8, .5], 14, ['match', ['get', 'c'], 'main', 4.6, 1.5], 17, ['match', ['get', 'c'], 'main', 18, 8]] }, { layout: { 'line-cap': 'round', 'line-join': 'round' } }),
  src('power', 'power', 'line', { 'line-color': '#ff6f61', 'line-width': 1.8, 'line-dasharray': [5, 2] }),
  src('buildings', 'buildings', 'fill', { 'fill-color': ['match', ['get', 'k'], 'school', '#ffd23f', 'public', '#c9a2f0', 'business', '#ee8a5f', '#f3d9b1'] }, { minzoom: 11 }),
  src('rights', 'rights', 'circle', { 'circle-color': '#9be3ff', 'circle-radius': wide(.7, 1.7, 5), 'circle-opacity': .85 }),
  src('spots', 'spots', 'circle', { 'circle-color': ['match', ['get', 'kind'], 'Bridge', '#14120f', BLUE], 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.6, 'circle-radius': 4 }),
  label('n-water', 'streams', ['get', 'name'], '#a5dcf3', { 'symbol-placement': 'line', 'symbol-spacing': 420, 'text-letter-spacing': .04 }),
  label('n-roads', 'roads', ['get', 'name'], '#fff', { 'symbol-placement': 'line', 'symbol-spacing': 320, 'text-size': 12 }, 14.6),
  label('n-contours', 'contours', ['concat', ['get', 'ft'], ' ft'], '#a9afad', { 'symbol-placement': 'line', 'symbol-spacing': 500, 'text-size': 11 }, 13.5),
  { ...label('n-fishing', 'fishing', ['get', 'name'], DARK, {}, 12.5), paint: { 'text-color': DARK } },
];

const KEY = {
  fields: ['Farm fields', '#93b547'], buildings: ['Homes and buildings', '#f3d9b1'], business: ['Businesses', '#ee8a5f'], school: ['Schools', '#ffd23f'], civic: ['Public buildings', '#c9a2f0'],
  parcels: ['Property lines', '#8d9294'], roads: ['Roads', '#fff'], power: ['Power lines', '#ff6f61'], water: ['Water', BLUE], wetlands: ['Wetland', '#37a08a'], riverside: ['Riverside woods', '#5b8a45'],
  flood: ['Flood zone', '#5d86e8'], public: ['Public land', '#b9a06a'], easements: ['Conservation easements', '#e58fb0'], rights: ['Water rights', '#9be3ff'],
  prime: ['Prime farmland', '#e0a63f'], other: ['Other important farmland', '#8f6b3c'], elk: ['Elk winter range', '#d9895b'], deer: ['Mule deer winter range', '#e0c25e'], fishing: ['Fishing access', '#ff9d5c'],
};
const BASE = ['contours', 'streams', 'water', 'roads', 'roads-case', 'n-water', 'n-roads', 'n-contours', 'parcels-hit'];
const VIEWS = {
  all: { show: LAYERS.map(l => l.id).filter(id => !['winter', 'soils'].includes(id)), key: ['fields', 'buildings', 'business', 'school', 'civic', 'parcels', 'roads', 'power', 'water', 'wetlands', 'flood', 'public', 'easements', 'fishing', 'rights'] },
  build: { show: ['flood', 'wetlands', 'parcels', 'buildings'], key: ['flood', 'wetlands', 'riverside', 'water'], strong: { flood: .5 } },
  farm: { show: ['soils', 'fields-edge', 'fields', 'rights'], key: ['fields', 'prime', 'other', 'rights', 'water'] },
  protect: { show: ['public', 'public-edge', 'easements', 'easements-edge', 'fishing', 'n-fishing'], key: ['public', 'easements', 'fishing', 'water'], strong: { public: .42, easements: .45 } },
  wild: { show: ['winter', 'wetlands', 'buildings'], key: ['elk', 'deer', 'wetlands', 'riverside', 'water'] },
  built: { show: ['buildings', 'parcels', 'power', 'spots'], key: ['buildings', 'business', 'school', 'civic', 'parcels', 'roads', 'power'] },
};

const options = (container, style) => ({
  container, style, center: HOME, zoom: homeZoom(), minZoom: 10.6, maxZoom: 17.4, maxBounds: AREA,
  dragRotate: false, pitchWithRotate: false, touchPitch: false, cooperativeGestures: true, attributionControl: false,
  locale: { 'CooperativeGesturesHandler.WindowsHelpText': 'Hold Ctrl and scroll to zoom', 'CooperativeGesturesHandler.MacHelpText': 'Hold ⌘ and scroll to zoom', 'CooperativeGesturesHandler.MobileHelpText': 'Use two fingers to move the map' },
});
const photo = new Map(options('photo-map', {
  version: 8,
  sources: { usgs: { type: 'raster', tileSize: 256, maxzoom: 16, bounds: AREA, tiles: ['https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}'] } },
  layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#4b4a3d' } }, { id: 'usgs', type: 'raster', source: 'usgs' }],
}));
const data = new Map(options('data-map', {
  version: 8,
  sources: {
    ennis: { type: 'vector', tiles: [location.origin + '/assets/tiles/ennis/{z}/{x}/{y}.pbf'], minzoom: 10, maxzoom: 14, bounds: AREA },
    terrain: { type: 'image', url: '/assets/img/ennis-terrain.webp', coordinates: [[AREA[0], AREA[3]], [AREA[2], AREA[3]], [AREA[2], AREA[1]], [AREA[0], AREA[1]]] },
  },
  layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#1f2223' } }, { id: 'terrain', type: 'raster', source: 'terrain' }, ...LAYERS],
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

// Question buttons
const buttons = [...document.querySelectorAll('[data-view]')], key = document.getElementById('key');
const choose = name => {
  const v = VIEWS[name], on = new Set([...BASE, ...v.show]);
  for (const l of LAYERS) data.setLayoutProperty(l.id, 'visibility', on.has(l.id) ? 'visible' : 'none');
  for (const id of ['flood', 'public', 'easements']) data.setPaintProperty(id, 'fill-opacity', v.strong?.[id] ?? LAYERS.find(l => l.id === id).paint['fill-opacity']);
  for (const b of buttons) b.setAttribute('aria-pressed', b.dataset.view === name);
  key.replaceChildren(...v.key.map(k => { const li = document.createElement('li'); li.textContent = KEY[k][0]; li.style.setProperty('--c', KEY[k][1]); return li; }));
  info.hidden = true;
};
for (const b of buttons) b.addEventListener('click', () => {
  choose(b.dataset.view);
  if (+hero.style.getPropertyValue('--v') > 60) hero.dispatchEvent(new CustomEvent('slide', { detail: 40 }));
});

// Click anywhere: everything the map knows about that spot
const n = v => Number(v).toLocaleString('en-US'), acres = p => p.acres ? `${n(p.acres)} acres` : '';
const lower = s => s ? s[0].toLowerCase() + s.slice(1) : s;
const SAY = {
  buildings: p => [p.kind === 'Unclassified' ? 'Building' : p.kind, [p.sqft && `${n(p.sqft)} sq ft footprint`, p.ft && `about ${p.ft} ft tall`]],
  spots: p => [p.name || p.kind, [p.name && lower(p.kind), p.year && `built ${p.year}`]],
  rights: p => ['Water right', [p.use && lower(p.use), p.source && `from ${p.source}`]],
  roads: p => [p.name || 'Road', [p.mph && `${p.mph} mph`]],
  power: p => ['Power line', [p.kv > 0 && `${p.kv} kV`]],
  fishing: p => [p.name, [acres(p)]],
  water: p => [p.name || p.kind, []],
  streams: p => [p.name || p.kind, [p.name && lower(p.kind)]],
  fields: p => ['Farm field', [lower(p.kind), acres(p)]],
  soils: p => [p.kind, [p.soil]],
  wetlands: p => [p.kind, [acres(p)]],
  flood: p => ['Flood zone ' + p.zone, [lower(p.kind)]],
  winter: p => [p.kind, []],
  easements: p => ['Conservation easement', [p.holder, acres(p), p.year]],
  public: p => ['Public land', [p.owner, acres(p)]],
  'parcels-hit': p => ['Property', [acres(p), p.type && p.type.toLowerCase(), p.sub, p.farm && `farm use: ${p.farm}`]],
};
const list = info.querySelector('ul');
const ask = e => {
  const { x, y } = data.project(e.lngLat), seen = new Set(), rows = [];
  const found = data.queryRenderedFeatures([[x - 4, y - 4], [x + 4, y + 4]], { layers: Object.keys(SAY).filter(id => !['fields', 'soils', 'wetlands', 'flood', 'winter', 'easements', 'public', 'parcels-hit', 'buildings', 'water', 'fishing'].includes(id)) })
    .concat(data.queryRenderedFeatures([x, y], { layers: Object.keys(SAY) }));
  for (const id of Object.keys(SAY)) {
    const f = found.find(f => f.layer.id === id);
    if (!f || seen.has(id)) continue;
    seen.add(id);
    const [title, more] = SAY[id](f.properties), li = document.createElement('li'), b = document.createElement('b');
    b.textContent = title;
    li.append(b, ' ', more.filter(Boolean).join(', '));
    rows.push(li);
  }
  if (!rows.length) { info.hidden = true; return; }
  list.replaceChildren(...rows);
  info.hidden = false;
  pin.lngLat = e.lngLat; place();
  hero.classList.add('exploring');
};
const dot = document.getElementById('pin'), pin = { lngLat: null };
const place = () => {
  dot.hidden = info.hidden || !pin.lngLat;
  if (dot.hidden) return;
  const p = data.project(pin.lngLat);
  dot.style.transform = `translate(${p.x}px,${p.y}px)`;
};
photo.on('click', ask); data.on('click', ask); data.on('move', place);
info.querySelector('button').addEventListener('click', () => { info.hidden = true; place(); });

document.getElementById('in').addEventListener('click', () => { hero.classList.add('exploring'); data.zoomIn(); });
document.getElementById('out').addEventListener('click', () => { hero.classList.add('exploring'); data.zoomOut(); });
document.getElementById('home').addEventListener('click', () => {
  hero.classList.remove('exploring'); info.hidden = true; place(); choose('all');
  data.easeTo({ center: HOME, zoom: homeZoom(), duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 700 });
});
addEventListener('resize', () => { if (!hero.classList.contains('exploring')) data.jumpTo({ center: HOME, zoom: homeZoom() }); });

// Swap each still picture for its map as soon as that map has drawn
data.once('idle', () => { choose('all'); hero.classList.add('data-live'); });
photo.once('idle', () => { if (photo.areTilesLoaded()) hero.classList.add('photo-live'); });
