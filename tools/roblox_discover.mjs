// roblox_discover.mjs - search the public catalog for candidate parts and write candidates.json.
// Queries are keyword + subcategory; results keep id, name, creator and asset type for curation.
import fs from 'fs';
const UA = 'render-asset-vendor/1.0 (offline character study)';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const QUERIES = [
  ['Hair', 'curly red hair'], ['Hair', 'long black hair'], ['Hair', 'brown wavy hair'],
  ['Hair', 'blonde hair'], ['Hair', 'hair bun'], ['Hair', 'short hair'], ['Hair', 'ponytail'], ['Hair', 'messy hair'],
  ['Hats', 'flat cap'], ['Hats', 'beanie'], ['Hats', 'beret'], ['Hats', 'straw hat'], ['Hats', 'baseball cap'],
  ['ClassicShirts', 'dress'], ['ClassicShirts', 'vest'], ['ClassicShirts', 'shirt'], ['ClassicShirts', 'jacket'],
  ['ClassicShirts', 'scarf'], ['ClassicShirts', 'sweater'], ['ClassicShirts', 'coat'], ['ClassicShirts', 'overalls'],
  ['ClassicPants', 'trousers'], ['ClassicPants', 'jeans'], ['ClassicPants', 'skirt'], ['ClassicPants', 'boots'],
  ['ClassicFaces', 'smile'], ['ClassicFaces', 'chill'], ['ClassicFaces', 'eyes'],
  ['Hair', 'cap'], ['ClassicShirts', 'white shirt'], ['ClassicPants', 'brown'],
];
const cat = k => k === 'Hats' ? 'Hats' : k.startsWith('Classic') ? 'Clothing' : k;
const subq = k => k.startsWith('Classic') ? `&Subcategory=${k}` : '';
const out = [];
for (const [sub, kw] of QUERIES) {
  const url = `https://catalog.roblox.com/v1/search/items/details?Category=${cat(sub)}${subq(sub)}&Keyword=${encodeURIComponent(kw)}&Limit=10&SortType=3`;
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA } });
    const j = await r.json();
    for (const d of (j.data || [])) out.push({ q: sub, kw, id: d.id, name: d.name, creator: d.creatorName, assetType: d.assetType, price: d.price, taxonomy: (d.taxonomy || []).map(t => t.taxonomyName).join('/') });
  } catch (e) { console.error('fail', sub, kw, e.message); }
  await sleep(180);
}
fs.writeFileSync('assets/roblox/candidates.json', JSON.stringify(out, null, 1));
console.log('candidates', out.length);
