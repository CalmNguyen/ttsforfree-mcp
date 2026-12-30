// Builds src/map-data.json: world countries (50m) with Crimea shown as part of Ukraine
// (internationally recognised borders, UNGA resolution 68/262).
import fs from 'node:fs';
import { feature, merge } from 'topojson-client';
import { geoContains } from 'd3-geo';
const topo = JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-50m.json'));
const geoms = topo.objects.countries.geometries;
const ru = geoms.find(g => g.id === '643'), ua = geoms.find(g => g.id === '804');
const crimeaPt = [34.10, 44.95];
const idx = ru.arcs.findIndex(poly => geoContains(feature(topo, { type: 'Polygon', arcs: poly }), crimeaPt));
if (idx < 0) throw new Error('Crimea polygon not found in Russia');
const crimea = { type: 'Polygon', arcs: ru.arcs[idx] };
ru.arcs = ru.arcs.filter((_, i) => i !== idx);
const merged = merge(topo, [ua, crimea]);
const fc = feature(topo, topo.objects.countries);
const uaFeature = { type: 'Feature', id: '804', properties: { name: 'Ukraine' }, geometry: merged };
fc.features = fc.features.map(f => f.id === '804' ? uaFeature : f);
const check = fc.features.filter(f => geoContains(f, crimeaPt)).map(f => f.properties.name);
console.log('Crimea now in:', check);
fs.mkdirSync("src", { recursive: true });
fs.writeFileSync('src/map-data.json', JSON.stringify(fc));
console.log('features', fc.features.length, 'bytes', fs.statSync('src/map-data.json').size);
