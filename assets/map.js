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
  src('districts', 'districts', 'fill', { 'fill-color': ['match', ['get', 'i'], 0, '#ffd23f', 1, '#53b4d9', 2, '#ee8a5f', 3, '#2fa673', 4, '#b78be8', '#f3d9b1'], 'fill-opacity': .42 }, { filter: ['!=', ['get', 'high'], 1] }),
  src('districts-edge', 'districts', 'line', { 'line-color': '#fff', 'line-width': 2, 'line-dasharray': [3, 2] }, { filter: ['!=', ['get', 'high'], 1] }),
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
  src('traffic', 'traffic', 'line', { 'line-color': ['interpolate', ['linear'], ['get', 'aadt'], 0, '#f3d9b1', 3000, '#f0c04a', 15000, '#e2634f'], 'line-width': ['interpolate', ['linear'], ['get', 'aadt'], 0, 1.5, 3000, 5, 25000, 12] }, { layout: { 'line-cap': 'round' } }),
  src('sewer', 'sewer', 'fill', { 'fill-color': '#b78be8', 'fill-opacity': .4 }),
  src('septic', 'septic', 'circle', { 'circle-color': '#b78be8', 'circle-radius': wide(1, 2.4, 5) }),
  src('table', 'table', 'line', { 'line-color': '#bff0ff', 'line-width': 1.6 }),
  src('wells', 'wells', 'circle', { 'circle-color': BLUE, 'circle-stroke-color': '#14120f', 'circle-stroke-width': 1, 'circle-radius': ['interpolate', ['linear'], ['get', 'ft'], 0, 3, 400, 9, 1000, 16] }),
  src('power', 'power', 'line', { 'line-color': '#ff6f61', 'line-width': 1.8, 'line-dasharray': [5, 2] }),
  src('buildings', 'buildings', 'fill', { 'fill-color': ['match', ['get', 'k'], 'school', '#ffd23f', 'public', '#c9a2f0', 'business', '#ee8a5f', '#f3d9b1'] }, { minzoom: 11 }),
  src('rights', 'rights', 'circle', { 'circle-color': '#9be3ff', 'circle-radius': wide(.7, 1.7, 5), 'circle-opacity': .85 }),
  src('spots', 'spots', 'circle', { 'circle-color': ['match', ['get', 'kind'], 'Bridge', '#14120f', BLUE], 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.6, 'circle-radius': 4 }),
  src('works', 'works', 'circle', { 'circle-color': '#ffd23f', 'circle-stroke-color': '#14120f', 'circle-stroke-width': 2, 'circle-radius': 8 }),
  src('schools', 'schools', 'circle', { 'circle-color': '#ffd23f', 'circle-stroke-color': '#14120f', 'circle-stroke-width': 2, 'circle-radius': 8 }),
  label('n-schools', 'schools', ['get', 'name'], '#fff', { 'text-offset': [0, 1.2], 'text-anchor': 'top', 'text-size': 15 }, 10),
  label('n-table', 'table', ['concat', ['get', 'ft'], ' ft'], '#bff0ff', { 'symbol-placement': 'line' }, 11),
  label('n-water', 'streams', ['get', 'name'], '#a5dcf3', { 'symbol-placement': 'line', 'symbol-spacing': 420, 'text-letter-spacing': .04 }),
  label('n-roads', 'roads', ['get', 'name'], '#fff', { 'symbol-placement': 'line', 'symbol-spacing': 320, 'text-size': 12 }, 14.6),
  { ...label('n-fishing', 'fishing', ['get', 'name'], DARK, {}, 12.5), paint: { 'text-color': DARK } },
  // The property that was clicked
  src('picked-case', 'parcels', 'line', { 'line-color': DARK, 'line-width': 8 }, { filter: ['==', ['get', 'i'], 0], layout: { 'line-join': 'round' } }),
  src('picked', 'parcels', 'line', { 'line-color': '#fff', 'line-width': 4 }, { filter: ['==', ['get', 'i'], 0], layout: { 'line-join': 'round' } }),
  // Unseen copies, so a click finds everything at a spot whichever view is showing
  ...['rock', 'districts', 'wild', 'zoning', 'soils', 'fields', 'channel', 'flood', 'wetlands', 'water', 'fishing', 'public', 'sewer', 'parcels', 'buildings'].map(n => src('hit-' + n, n, 'fill', { 'fill-opacity': 0 })),
  ...['fish', 'streams', 'traffic', 'roads', 'power', 'table'].map(n => src('hit-' + n, n, 'line', { 'line-opacity': 0, 'line-width': 12 })),
  ...['rights', 'septic', 'spots', 'works', 'schools'].map(n => src('hit-' + n, n, 'circle', { 'circle-opacity': 0, 'circle-radius': 6 })),
];

const KEY = {
  buildings: ['Homes and buildings', '#f3d9b1'], business: ['Businesses', '#ee8a5f'], parcels: ['Property lines', '#c9cecb'], power: ['Power lines', '#ff6f61'], water: ['Water', BLUE], wetlands: ['Wetland', '#37a08a'], riverside: ['Riverside woods', '#5b8a45'],
  flood: ['Flood zone', '#5d86e8'], rights: ['Water rights', '#9be3ff'], channel: ['Where the river can move', '#e2634f'], trout: ['Trout water', '#bff0ff'], moose: ['Moose, winter', '#e2634f'], mule: ['Mule deer, winter', '#e0a94f'], turkey: ['Wild turkey', '#b78be8'], pheasant: ['Pheasant', '#8fae5a'],
  home: ['Homes', '#f0c04a'], shop: ['Business', '#e2634f'], work: ['Industry', '#967be0'], open: ['Public', '#2fa673'], school: ['School', '#ffd23f'], district: ['Elementary district', '#fff'],
  traffic: ['Traffic, light to heavy', '#f0c04a'], works: ['Bridge work planned', '#ffd23f'], bridge: ['Bridges', '#fff'], sewer: ['Sewer districts', '#b78be8'],
  wells: ['Wells, bigger is deeper', BLUE], table: ['Water table height', '#bff0ff'], septic: ['Septic systems', '#b78be8'], gravel: ['Young gravel', '#d9cf9a'], young: ['Basin rock', '#c99a4e'], old: ['Old seafloor rock', '#5f7fb0'], ...CROPS,
};
const crops = ['wheat', 'barley', 'alfalfa', 'hay', 'potato', 'peas', 'corn'];
const HIT = LAYERS.map(l => l.id).filter(id => id.startsWith('hit-'));
const BASE = ['streams', 'water', 'roads', 'roads-case', 'n-water', 'n-roads', 'picked-case', 'picked', ...HIT];
const VIEWS = {
  all: { show: ['fields', 'grain', 'fields-edge', 'wetlands', 'fish', 'parcels', 'power', 'buildings', 'spots', 'fishing', 'n-fishing'], key: [...crops, 'wetlands', 'trout'] },
  nature: { at: [-111.338, 45.832], wide: 27000, show: ['wild', 'wetlands', 'fish', 'fishing', 'n-fishing'], key: ['moose', 'mule', 'turkey', 'pheasant', 'trout', 'wetlands', 'riverside'] },
  farms: { show: ['fields', 'grain', 'fields-edge'], key: [...crops, 'fallow'] },
  water: { at: [-111.318, 45.835], wide: 15000, show: ['flood', 'channel', 'wetlands', 'rights'], key: ['water', 'rights', 'wetlands', 'flood', 'channel'], strong: { flood: .5 } },
  zoning: { at: [-111.3465, 45.8555], wide: 6800, show: ['zoning', 'zoning-edge', 'parcels', 'buildings'], key: ['home', 'shop', 'work', 'open', 'parcels'] },
  schools: { at: [-111.3625, 45.84], wide: 29000, show: ['districts', 'districts-edge', 'buildings', 'schools', 'n-schools'], key: ['school', 'district', 'buildings'] },
  infra: { at: [-111.345, 45.835], wide: 24000, show: ['traffic', 'power', 'spots', 'sewer', 'works', 'buildings'], key: ['traffic', 'power', 'bridge', 'works', 'sewer'] },
  under: { at: [-111.3625, 45.84], wide: 28000, show: ['rock', 'rock-edge', 'septic', 'table', 'n-table', 'wells'], key: ['wells', 'table', 'septic', 'gravel', 'young', 'old'] },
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
const choose = name => {
  const v = VIEWS[name], on = new Set([...BASE, ...v.show]);
  for (const l of LAYERS) data.setLayoutProperty(l.id, 'visibility', on.has(l.id) ? 'visible' : 'none');
  for (const id of ['flood']) data.setPaintProperty(id, 'fill-opacity', v.strong?.[id] ?? LAYERS.find(l => l.id === id).paint['fill-opacity']);
  for (const b of buttons) b.setAttribute('aria-pressed', b.dataset.view === name);
  key.replaceChildren(...v.key.map(k => { const li = document.createElement('li'); li.textContent = KEY[k][0]; li.style.setProperty('--c', KEY[k][1]); return li; }));
  close();
};
// Each button also moves to where its subject shows best
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const go = (v, duration = still() ? 0 : 1100) => data.easeTo({ center: v.at ?? HOME, zoom: homeZoom(v.wide), duration });
for (const b of buttons) b.addEventListener('click', () => {
  choose(b.dataset.view); go(VIEWS[b.dataset.view]); place();
  if (+hero.style.getPropertyValue('--v') > 50) hero.dispatchEvent(new CustomEvent('slide', { detail: 40 }));
});

// Click anywhere: every record at that spot, from the wildlife down to the bedrock
const n = v => Number(v).toLocaleString('en-US'), acres = p => p.acres ? `${n(p.acres)} acres` : '';
const upper = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const lower = s => s ? s[0].toLowerCase() + s.slice(1) : s;
const GROUPS = [
  ['This property', '#fff', {
    parcels: p => [p.addr || 'No street address', [acres(p), p.type && p.type.toLowerCase(), p.sub, p.farm && `farm use: ${p.farm}`]],
  }],
  ['Living here', '#8fae5a', {
    wild: null,
    fish: p => [`Fish in ${p.name}`, [p.fish]],
  }],
  ['On the land', '#f0c04a', {
    fields: p => [p.crop || 'Farm field', [lower(p.kind), acres(p)]],
    buildings: p => [p.kind === 'Unclassified' ? 'Building' : p.kind, [p.sqft && `${n(p.sqft)} sq ft footprint`, p.ft && `about ${p.ft} ft tall`]],
    zoning: p => ['Zoning', [p.name, p.by]],
    schools: p => [p.name, [p.kids && `${n(p.kids)} students`]],
    districts: null,
    public: p => ['Public land', [p.owner, acres(p)]],
    fishing: p => [p.name, [acres(p)]],
    traffic: p => [p.road || 'Road', [p.aadt && `${n(p.aadt)} vehicles a day`]],
    roads: p => [p.name || 'Road', [p.mph && `${p.mph} mph`]],
    works: p => ['Planned work', [p.kind, p.year]],
    spots: p => [p.name || p.kind, [p.name && lower(p.kind), p.year && `built ${p.year}`]],
    power: p => ['Power line', [p.kv > 0 && `${p.kv} kV`]],
  }],
  ['Water', BLUE, {
    water: p => [p.name || p.kind, []],
    streams: p => [p.name || p.kind, [p.name && lower(p.kind)]],
    wetlands: p => [p.kind === 'Riparian' ? 'Riverside woods and brush' : p.kind, [acres(p)]],
    flood: p => ['Flood zone ' + p.zone, [lower(p.kind)]],
    channel: p => ['River movement zone', [p.river + ' River']],
    rights: p => ['Water right', [p.use && lower(p.use), p.source && `from ${p.source}`]],
  }],
  ['Below the surface', '#c98a3a', {
    soils: p => ['Soil', [p.soil, p.drain, p.kind && p.kind !== 'Not prime farmland' && lower(p.kind)]],
    septic: () => ['Septic system', []],
    sewer: p => ['Sewer district', [p.name]],
    table: p => ['Water table', [`about ${n(p.ft)} ft above sea level`]],
    rock: p => ['Rock unit', [p.name, p.rock !== lower(p.name) && p.rock, p.age && `${p.age} age`]],
  }],
];
const make = (tag, text, cls) => { const x = document.createElement(tag); if (text) x.textContent = text; if (cls) x.className = cls; return x; };

// The driller's log of the nearest well, drawn as a core
let logs;
const wells = () => logs ||= fetch('/assets/wells.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(() => { logs = null; return []; });
const EARTH = [[/top ?soil|^soil|loam/, '#5b3f2a', 1], [/limestone|dolom/, '#93a7b3'], [/sandstone|conglom/, '#cf9550'], [/shale|claystone|siltstone|mudstone|bentonite/, '#6f7885', 1], [/gravel|cobble|boulder|rock/, '#a79f92'], [/sand/, '#e6cc84'], [/silt/, '#cdb084'], [/clay|gumbo/, '#b4704a']];
const core = async ({ lng, lat }) => {
  const all = await wells(), k = Math.cos(lat * Math.PI / 180);
  let best, d = 2;
  for (const w of all) { const m = Math.hypot((w[1] - lng) * k, w[2] - lat) * 69.05; if (m < d) { d = m; best = w; } }
  if (!best) return null;
  const [id, , , layers, water] = best, box = make('div', '', 'core');
  const head = make('p'), link = make('a', 'State record');
  link.href = `https://mbmggwic.mtech.edu/reports/SiteSummary.asp?gwicid=${id}&reqby=M&`;
  head.append(make('b', `What a driller hit, ${d < .1 ? 'right here' : `${d.toFixed(1)} miles away`}`), ` Well ${id}, ${n(layers.at(-1)[1])} ft deep${water ? `, water at ${water} ft` : ''}. `, link);
  box.append(head);
  for (const [a, b, what] of layers) {
    const said = what.toLowerCase(), hit = EARTH.filter(([re]) => re.test(said)).sort((x, y) => said.search(x[0]) - said.search(y[0]))[0], row = make('div', what);
    row.style.cssText = `--h:${Math.round(Math.min(120, 20 + 3.4 * Math.sqrt(b - a)))}px;--c:${hit?.[1] ?? '#8a7663'};color:${hit?.[2] ? '#fff' : DARK}`;
    row.prepend(make('span', `${a}–${b} ft`)); box.append(row);
  }
  return box;
};

const body = document.getElementById('info-body');
let turn = 0;
const ask = async lngLat => {
  const { x, y } = data.project(lngLat), mine = ++turn, near = data.queryRenderedFeatures([[x - 5, y - 5], [x + 5, y + 5]], { layers: HIT }), exact = data.queryRenderedFeatures([x, y], { layers: HIT });
  let count = 0, picked = 0;
  const parts = [];
  for (const [title, color, say] of GROUPS) {
    const rows = [];
    for (const id of Object.keys(say)) {
      const flat = data.getLayer('hit-' + id).type === 'fill', found = (flat ? exact : near).filter(f => f.layer.id === 'hit-' + id);
      if (!found.length) continue;
      if (id === 'roads' && near.some(f => f.layer.id === 'hit-traffic')) continue;
      const names = [...new Set(found.map(f => f.properties.name))];
      if (id === 'wild') { count += names.length; rows.push(['Animals in range', [names.join(', ')]]); }
      else if (id === 'districts') { count += names.length; rows.push(['School districts', [names.join(', ')]]); }
      else if (id !== 'parcels') { count++; rows.push(say[id](found[0].properties)); }
      if (id !== 'parcels') continue;
      const p = (found.find(f => f.properties.owner) ?? found[0]).properties, { owner, mail } = p;
      count++; picked = p.i; rows.push(say.parcels(p));
      if (owner || mail) rows.push(['Ownership', [owner && (owner === 'private' ? 'private owner' : owner), mail && `tax mail goes to ${mail}`]]);
    }
    const last = title === 'Below the surface';
    if (!rows.length && !last) continue;
    const box = make('section'), ul = make('ul');
    box.style.setProperty('--c', color);
    for (const [head, more] of rows) { const li = make('li'); li.append(make('b', head), ' ', upper(more.filter(Boolean).join(', '))); ul.append(li); }
    box.append(make('h3', title), ul); parts.push(box);
    if (last) core(lngLat).then(c => { if (c && mine === turn) { body.append(c); total.textContent = `${count + 1} records at this spot`; } });
  }
  const total = document.getElementById('info-count');
  total.textContent = `${count} records at this spot`;
  body.replaceChildren(...parts);
  info.hidden = false; info.scrollTop = 0;
  pin.lngLat = lngLat; place(); pick(picked);
  hero.classList.add('exploring');
  // Keep the spot in sight: beside the panel, or above it on a phone
  const h = hero.getBoundingClientRect(), r = info.getBoundingClientRect(), above = r.width > h.width * .7;
  if (above ? y > r.top - h.top - 40 || y < 100 : x < r.right - h.left + 40) {
    const to = above ? [0, (r.top - h.top + 90) / 2 - h.height / 2] : [(r.right - h.left + h.width) / 2 - h.width / 2, y - h.height / 2];
    data.easeTo({ center: lngLat, offset: to, duration: still() ? 0 : 700 });
    data.once('moveend', () => { if (mine === turn) reveal(); });
  } else reveal();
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
