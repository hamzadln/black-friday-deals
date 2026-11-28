// MARKDOWN — the page.
//
// The deals arrive in their own module, imported after the first paint, so the first load is
// small: the sheet, its rules and the CSS, and the data a moment later. The page keeps its
// state in the URL hash, so a view can be linked to and a shot can be taken of it.

const $ = (id) => document.getElementById(id);

const state = {
  q: '',
  category: '',
  store: '',
  cut: 0,
  sort: 'score',
  open: null,
};

/** The signal: the verdict the source itself gave, and how deep the cut is. */
var SIGNALS = {
  low: { label: 'a true low' },
  strong: { label: 'a strong price' },
  routine: { label: 'a routine sale' },
};

function signal(deal) {
  var cut = Math.round((1 - deal.price / deal.was) * 100);
  var key = deal.signal || 'routine';
  var score = cut + (key === 'low' ? 25 : key === 'strong' ? 8 : 0);
  return { key: key, label: SIGNALS[key].label, cut: cut, score: score };
}

function readHash() {
  const raw = location.hash.replace(/^#/, '');
  if (!raw) return;
  for (const part of raw.split('&')) {
    const [key, value] = part.split('=');
    const v = decodeURIComponent(value ?? '');
    if (key === 'q') state.q = v;
    else if (key === 'category') state.category = v;
    else if (key === 'store') state.store = v;
    else if (key === 'cut') state.cut = Number(v) || 0;
    else if (key === 'sort') state.sort = v;
    else if (key === 'deal') state.open = v;
  }
}

function writeHash() {
  const parts = [];
  if (state.q) parts.push('q=' + encodeURIComponent(state.q));
  if (state.category) parts.push('category=' + encodeURIComponent(state.category));
  if (state.store) parts.push('store=' + encodeURIComponent(state.store));
  if (state.cut) parts.push('cut=' + state.cut);
  if (state.sort !== 'score') parts.push('sort=' + state.sort);
  if (state.open) parts.push('deal=' + encodeURIComponent(state.open));
  const next = '#' + (parts.length ? parts.join('&') : '');
  if (location.hash !== next) history.replaceState(null, '', next);
}

const money = (value) => '$' + Math.round(value).toLocaleString('en-US');

function stamp(iso) {
  const at = new Date(iso);
  const time = at.toISOString().slice(11, 16);
  return at.toISOString().slice(0, 10) + ' ' + time + 'Z';
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

let DEALS = [];

function visible() {
  const query = state.q.trim().toLowerCase();
  const out = [];
  for (const deal of DEALS) {
    if (state.category && deal.category !== state.category) continue;
    if (state.store && deal.store !== state.store) continue;
    if (signal(deal).cut < state.cut) continue;
    if (query) {
      const hay = (deal.title + ' ' + deal.store + ' ' + deal.category + ' ' + (deal.note ?? '')).toLowerCase();
      if (!hay.includes(query)) continue;
    }
    out.push(deal);
  }
  out.sort((a, b) => {
    if (state.sort === 'cut') return signal(b).cut - signal(a).cut;
    if (state.sort === 'price') return a.price - b.price;
    if (state.sort === 'checked') return b.checked.localeCompare(a.checked);
    return signal(b).score - signal(a).score || signal(b).cut - signal(a).cut;
  });
  return out;
}

function renderSheet() {
  const sheet = $('sheet');
  sheet.textContent = '';
  const rows = visible();
  if (rows.length === 0) {
    sheet.appendChild(el('p', 'empty', 'No deal matches that. Loosen the filter and look again.'));
  }
  rows.forEach((deal, index) => {
    const sig = signal(deal);
    const row = el('div', 'deal' + (state.open === deal.id ? ' is-open' : ''));
    row.appendChild(el('span', 'idx', String(index + 1)));

    const middle = el('div');
    middle.appendChild(el('div', 'title', deal.title));
    const meta = el('div', 'meta');
    // The store name is the link: a shopper clicks the shop, not the words.
    const storeLink = el('a', 'store', deal.store);
    storeLink.href = deal.url;
    storeLink.target = '_blank';
    storeLink.rel = 'noopener';
    meta.appendChild(storeLink);
    meta.appendChild(el('span', null, deal.category));
    meta.appendChild(el('span', null, 'checked ' + stamp(deal.checked)));
    middle.appendChild(meta);
    row.appendChild(middle);

    const price = el('div', 'price');
    price.appendChild(document.createTextNode(money(deal.price)));
    price.appendChild(el('span', 'was', money(deal.was)));
    row.appendChild(price);

    row.appendChild(el('div', 'cut', sig.cut + '% off'));

    const signalCell = el('div', 'signal');
    signalCell.appendChild(el('span', 'badge ' + sig.key, sig.label));
    row.appendChild(signalCell);

    if (state.open === deal.id) {
      const evidence = el('div', 'evidence');
      const text = el('div');
      text.appendChild(el('p', null, deal.evidence));
      const sources = el('div', 'sources');
      sources.appendChild(el('div', null, 'product: '));
      const link = el('a', null, 'at ' + deal.store);
      link.href = deal.url;
      link.target = '_blank';
      link.rel = 'noopener';
      sources.lastChild.appendChild(link);
      const read = el('div');
      read.appendChild(document.createTextNode('price read at: '));
      const source = el('a', null, deal.sourceName ?? 'the source');
      source.href = deal.source;
      source.target = '_blank';
      source.rel = 'noopener';
      read.appendChild(source);
      sources.appendChild(read);
      sources.appendChild(el('div', null, 'checked ' + stamp(deal.checked)));
      if (deal.condition) sources.appendChild(el('div', null, 'condition: ' + deal.condition));
      text.appendChild(sources);
      evidence.appendChild(text);
      row.appendChild(evidence);
    }

    row.addEventListener('click', (event) => {
      if (event.target.closest('a')) return;
      state.open = state.open === deal.id ? null : deal.id;
      writeHash();
      renderSheet();
    });
    sheet.appendChild(row);
  });

  const shown = rows.length;
  $('count').textContent = '';
  $('count').appendChild(el('b', null, String(shown)));
  $('count').appendChild(document.createTextNode(' of ' + DEALS.length + ' deals'));
}

function renderTotals() {
  const rows = visible();
  const totals = $('totals');
  totals.textContent = '';
  const lows = rows.filter((deal) => signal(deal).key === 'low').length;
  const stores = new Set(rows.map((deal) => deal.store)).size;
  const average = rows.length
    ? Math.round(rows.reduce((sum, deal) => sum + signal(deal).cut, 0) / rows.length)
    : 0;
  const facts = [
    ['deals shown', String(rows.length)],
    ['true lows', String(lows)],
    ['stores', String(stores)],
    ['average discount', average + '%'],
  ];
  for (const [label, value] of facts) {
    const cell = el('div');
    cell.appendChild(el('b', null, value));
    cell.appendChild(document.createTextNode(label));
    totals.appendChild(cell);
  }
}

function renderLegend() {
  const legend = $('legend');
  legend.textContent = '';
  const keys = [
    ['a true low', 'the source says the price is the lowest it has ever been', 'low'],
    ['a strong price', 'a deep cut off a real price, and nothing more', 'strong'],
    ['a routine sale', 'an inflated list price or a long-running promotion, and marked as one', 'routine'],
  ];
  for (const [name, note, kind] of keys) {
    const key = el('div', 'key');
    key.appendChild(el('span', 'badge ' + kind, name));
    key.appendChild(el('span', null, note));
    legend.appendChild(key);
  }
}

function renderSeason() {
  const season = $('season');
  season.textContent = '';
  const checks = DEALS.map((deal) => deal.checked).sort();
  season.appendChild(el('b', null, 'Black Friday 2026'));
  season.appendChild(document.createTextNode('checked ' + (checks[0] ?? '').slice(0, 10) + ' to ' + (checks[checks.length - 1] ?? '').slice(0, 10)));
  season.appendChild(el('b', null, DEALS.length + ' deals, ' + new Set(DEALS.map((d) => d.store)).size + ' stores'));
}

function renderFoot() {
  $('foot').textContent =
    'Nothing on this sheet was typed from memory: every price was read from the page named beside it, ' +
    'and the links go where the price was read. The score on each deal is its discount, plus 25 when ' +
    'the source calls it a lowest price, so the best cuts and the real lows come first.';
}

function setupControls() {
  const categories = [...new Set(DEALS.map((deal) => deal.category))].sort();
  const stores = [...new Set(DEALS.map((deal) => deal.store))].sort();
  const category = $('category');
  for (const name of categories) {
    const option = el('option', null, name);
    option.value = name;
    category.appendChild(option);
  }
  const store = $('store');
  for (const name of stores) {
    const option = el('option', null, name);
    option.value = name;
    store.appendChild(option);
  }
  category.value = state.category;
  store.value = state.store;
  $('q').value = state.q;
  $('sort').value = state.sort;
  $('cut').value = state.cut;
  $('cut-label').textContent = state.cut ? state.cut + '% or more' : 'any';

  const apply = () => {
    writeHash();
    renderSheet();
    renderTotals();
  };
  $('q').addEventListener('input', (event) => {
    state.q = event.target.value;
    apply();
  });
  category.addEventListener('change', (event) => {
    state.category = event.target.value;
    apply();
  });
  store.addEventListener('change', (event) => {
    state.store = event.target.value;
    apply();
  });
  $('cut').addEventListener('input', (event) => {
    state.cut = Number(event.target.value);
    $('cut-label').textContent = state.cut ? state.cut + '% or more' : 'any';
    apply();
  });
  $('sort').addEventListener('change', (event) => {
    state.sort = event.target.value;
    apply();
  });
}

async function start() {
  readHash();
  renderLegend();
  const module = await import('./data.js');
  DEALS = module.deals;
  renderSeason();
  renderFoot();
  setupControls();
  renderSheet();
  renderTotals();
  writeHash();
}

start();
