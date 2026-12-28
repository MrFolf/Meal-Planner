/* Shows the meals and keeps what you change. The original meals come from meals.js, and only your own meals,
   changes and favorites are stored: privately to your account on claude.ai, or in this browser when opened as a file. */
{
const $ = i => document.getElementById(i);
const KEY = 'meals-v1', TICKS = 'meals-ticks', ME = 'meals-me', PREFS = '_meals', WHEN = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner' };
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const lines = s => s.split('\n').map(x => x.trim()).filter(Boolean);
const int = v => Math.min(9999, Math.max(0, Math.round(+v || 0)));
const some = v => v === null || v === undefined || v === '' ? null : int(v);
const texts = a => Array.isArray(a) ? a.filter(x => typeof x === 'string') : [];
const draw = a => `<svg viewBox="0 0 160 110" aria-hidden="true">${(ART[a] || ART.pot)[1]}</svg>`;
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S3 14.500 3 8.500A4.700 4.700 0 0 1 12 6.500 4.700 4.700 0 0 1 21 8.500C21 14.500 12 20 12 20z"/></svg>';
const narrow = matchMedia('(max-width:860px)');

let saved = new Map(), favs = new Set(), store = null, tab = 'all', shown = '', editing = null, undoFn = null, toastT, ticks = {}, scrolled = 0;
let me = Me.clean(), panel = '', landed = false;
try { me = Me.clean(JSON.parse(localStorage.getItem(ME))); } catch {}
try { const t = JSON.parse(localStorage.getItem(TICKS)); if (t && typeof t === 'object') ticks = t; } catch {}

/* Stored data may be old or damaged, so every field is checked. */
const clean = (id, d) => d.gone ? { id, gone: true } : { id, name: String(d.name || 'Untitled'), when: texts(d.when).filter(w => WHEN[w]), kcal: int(d.kcal), protein: int(d.protein), carbs: some(d.carbs), fat: some(d.fat), art: Object.hasOwn(ART, d.art) ? d.art : 'pot', need: texts(d.need), steps: texts(d.steps), note: String(d.note || ''), added: +d.added || 0 };
const all = () => [...MEALS.map(m => saved.get(m.id) || m), ...[...saved.values()].filter(s => !MEALS.some(m => m.id === s.id)).sort((a, b) => a.added - b.added)].filter(m => !m.gone);
const find = id => all().find(m => m.id === id);

/* Storage */
const local = {
  write() { localStorage.setItem(KEY, JSON.stringify({ meals: [...saved.values()], favs: [...favs] })); },
  async set() { this.write(); }, async del() { this.write(); }, async prefs() { this.write(); localStorage.setItem(ME, JSON.stringify(me)); }
};
function useLocal() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) { saved = new Map(d.meals.map(m => [m.id, clean(m.id, m)])); favs = new Set(texts(d.favs)); } } catch {}
  ready(local);
}
function ready(s) { store = s; $('add').disabled = $('move').disabled = false; dress(); land(); render(); if (panel) drawPanel(); }
/* Puts the chosen colors and parts on the page. */
function dress() {
  const s = me.settings, d = document.documentElement.dataset, put = (k, v) => v ? d[k] = v : delete d[k];
  put('look', s.theme); put('accent', s.accent); put('hidden', s.hidden.join(' ')); put('still', s.motion ? '' : 'yes');
  document.querySelector('[name=theme-color]').content = getComputedStyle(document.body).backgroundColor;
}
/* The first time the meals show, the chosen tab is open and sorted the chosen way. */
function land() { if (landed) return; landed = true; tab = me.settings.home; $('sort').value = me.settings.sort; }
let queue = Promise.resolve(), waiting = 0;
function keep(job) {
  waiting++;
  queue = queue.then(job).catch(() => toast('That change could not be saved. Check your connection and make it again.')).finally(() => waiting--);
}
const put = m => { saved.set(m.id, m); keep(() => store.set(m)); };
const drop = id => { saved.delete(id); keep(() => store.del(id)); };
async function boot() {
  if (!window.claude?.use) return useLocal();
  let db = null, uid = null;
  try { const [d, u] = await Promise.all([claude.use('db'), claude.use('user')]); db = d; uid = u && await u.id(); } catch {}
  if (!db || !uid) return useLocal();
  const path = 'data/users/' + uid;
  const cloud = {
    set: ({ id, ...d }) => db.doc(path + '/' + id).set(d), del: id => db.doc(path + '/' + id).delete(),
    prefs: () => db.doc(path + '/' + PREFS).set({ favs: [...favs], me })
  };
  db.collection(path).onSnapshot(s => {
    if (waiting || (s.metadata?.fromCache && !s.docs.length)) return;
    saved = new Map(); favs = new Set();
    for (const d of s.docs) d.id === PREFS ? favs = new Set(texts(d.data().favs)) : saved.set(d.id, clean(d.id, d.data()));
    const mine = s.docs.find(d => d.id === PREFS)?.data().me;
    /* The copy in this browser only puts the right colors on sooner next time. */
    if (mine) { me = Me.clean(mine); try { localStorage.setItem(ME, JSON.stringify(me)); } catch {} }
    ready(cloud);
  }, () => { if (!store) toast('Your own meals could not be loaded. Reload the page to try again.'); });
}

/* Drawing */
const sizes = m => [m.kcal && `${m.kcal} kcal`, m.protein && `${m.protein} g protein`].filter(Boolean).join(', ') || 'No calories set';
/* Meals saved before the app knew carbs and fat get them from their ingredients. */
function macros(m) { const c = countMeal(m.need); return { carbs: m.carbs ?? (c.any ? c.carbs : null), fat: m.fat ?? (c.any ? c.fat : null) }; }
const inTab = (m, t) => t === 'all' || (t === 'favorites' ? favs.has(m.id) : m.when.includes(t));
function render() { renderMenu(); renderRecipe(); renderMe(); }
function renderMe() { $('face').innerHTML = Me.picture(me); $('who').textContent = Me.name(me); $('where').textContent = Me.status(me, all().length); }
function renderMenu() {
  const list = all(), q = $('q').value.trim().toLowerCase(), sort = $('sort').value;
  $('tabs').innerHTML = Object.entries({ all: 'All', ...WHEN, favorites: 'Favorites' }).map(([k, v]) => `<button data-tab="${k}" aria-pressed="${k === tab}">${v}<span>${list.filter(m => inTab(m, k)).length}</span></button>`).join('');
  const hits = list.filter(m => inTab(m, tab) && q.split(/\s+/).every(w => (m.name + ' ' + m.need.join(' ')).toLowerCase().includes(w)));
  if (sort === 'protein') hits.sort((a, b) => b.protein - a.protein);
  if (sort === 'kcal') hits.sort((a, b) => (a.kcal || 1e9) - (b.kcal || 1e9));
  const early = m => m.when.length === 1 && m.when[0] === 'breakfast';
  const rows = tab === 'all' && sort === 'menu' ? [['Breakfast', hits.filter(early)], ['Lunch and dinner', hits.filter(m => !early(m))]] : [['', hits]];
  const html = rows.filter(r => r[1].length).map(([h, ms]) => `<section class="shelf">${h && `<h2>${h}</h2>`}<div class="row">${ms.map(tile).join('')}</div></section>`).join('');
  $('shelves').innerHTML = html || `<div class="empty"><p>${tab === 'favorites' && !q ? 'No favorites yet. Press the heart on a meal to keep it here.' : q ? 'No meal matches that. Try one ingredient, such as chicken.' : 'No meals here yet.'}</p>${q || tab !== 'all' ? '<button class="cancel" data-all>Show all meals</button>' : ''}</div>`;
  $('back').hidden = !store || !MEALS.some(m => saved.get(m.id)?.gone);
}
const tile = m => `<div class="meal"><button class="pick" data-pick="${esc(m.id)}"${m.id === shown ? ' aria-current="true"' : ''}><span class="stand">${draw(m.art)}</span><span class="tell"><strong>${esc(m.name)}</strong><small>${sizes(m)}</small></span></button><button class="heart" data-fav="${esc(m.id)}" aria-pressed="${favs.has(m.id)}" aria-label="Favorite: ${esc(m.name)}"${store ? '' : ' disabled'}>${HEART}</button></div>`;
function renderRecipe() {
  const m = find(shown), box = $('desk');
  if (!m) { box.innerHTML = '<h2>Pick a meal to see how it’s made.</h2>'; return; }
  const grams = [['protein', m.protein || null], ...Object.entries(macros(m))].filter(([, v]) => v !== null);
  const done = ticks[m.id] || [], fav = favs.has(m.id);
  const list = (a, k) => a.map((t, i) => `<li><label><input type="checkbox" data-tick="${k + i}"${done.includes(k + i) ? ' checked' : ''}><span>${esc(t)}</span></label></li>`).join('');
  box.innerHTML = `<button class="cancel home" data-home>All meals</button><div class="art">${draw(m.art)}</div><h2>${esc(m.name)}</h2>
<p class="facts">${m.kcal ? `<span><b>${m.kcal}</b>kcal</span>` : ''}${grams.map(([k, v]) => `<span><b>${v} g</b>${k}</span>`).join('')}${m.kcal || grams.length ? '' : 'No calories set'}</p>
${m.need.length ? `<section><h3>You need</h3><ul class="ticks">${list(m.need, 'n')}</ul></section>` : ''}${m.steps.length ? `<section><h3>How to make it</h3><ol class="ticks steps">${list(m.steps, 's')}</ol></section>` : ''}
${m.note ? `<p class="note">${esc(m.note)}</p>` : ''}
<div class="acts"><button class="cooked" data-cooked${store ? '' : ' disabled'}>Cooked it</button><button class="cancel fav" data-fav="${esc(m.id)}" aria-pressed="${fav}"${store ? '' : ' disabled'}>${HEART}Favorite</button><button class="cancel" data-edit${store ? '' : ' disabled'}>Change this meal</button><button class="cancel" data-reset${done.length ? '' : ' hidden'}>Clear ticks</button></div>`;
}
/* The address names the open meal, so the phone's back button returns to the menu. */
function route() {
  const id = location.hash.slice(1), was = shown;
  const open = !!find(id);
  if (open && narrow.matches && !document.body.classList.contains('cooking')) scrolled = scrollY;
  shown = open ? id : narrow.matches ? '' : was || all()[0]?.id || '';
  document.body.classList.toggle('cooking', open);
  render();
  if (narrow.matches) scrollTo(0, open ? 0 : scrolled); else if (shown !== was) $('desk').scrollTop = 0;
}
const leave = () => { shown = ''; location.hash = ''; route(); };
const go = id => { if (location.hash.slice(1) === id) route(); else location.hash = id; };
function keepTicks() { try { localStorage.setItem(TICKS, JSON.stringify(ticks)); } catch {} }
function toast(text, undo) {
  $('tt').textContent = text; undoFn = undo; $('undo').hidden = !undo; $('toast').hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, undo ? 8000 : 4000);
}

/* The form */
$('f-when').innerHTML = Object.entries(WHEN).map(([k, v]) => `<label><input type="checkbox" value="${k}"><span>${v}</span></label>`).join('');
$('f-art').innerHTML = Object.entries(ART).map(([k, v]) => `<label title="${v[0]}"><input type="radio" name="art" value="${k}" aria-label="${v[0]}"><span>${draw(k)}</span></label>`).join('');
const NUMBERS = ['kcal', 'protein', 'carbs', 'fat'];
/* Numbers typed by hand stay. The others follow the ingredients. */
let typed = new Set();
const missed = c => c.missing.map(l => l.state === 'weight' ? `${l.text.trim()} (add a weight)` : l.text.trim()).join(', ');
function showCount(fill) {
  const c = countMeal(lines($('f-need').value));
  if (fill && (c.any || !lines($('f-need').value).length)) for (const k of NUMBERS) if (!typed.has(k)) $('f-' + k).value = c.any ? c[k] : '';
  const same = NUMBERS.every(k => $('f-' + k).value === String(c[k]));
  $('f-calc').innerHTML = (c.any ? `<p><strong>From the ingredients:</strong> ${c.kcal} kcal, ${c.protein} g protein, ${c.carbs} g carbs, ${c.fat} g fat</p>` : '')
    + (c.missing.length ? `<p>Not counted: ${esc(missed(c))}</p>` : '')
    + (c.any && !same ? '<button type="button" class="cancel" data-use>Use these numbers</button>' : '')
    + (c.any ? `<ul>${c.lines.filter(l => l.state === 'counted').map(l => `<li><span>${esc(l.text)}</span><b>${Math.round(l.kcal)} kcal, ${Math.round(l.protein)} g protein</b></li>`).join('')}</ul>` : '');
}
$('f-need').oninput = () => showCount(true);
for (const k of NUMBERS) $('f-' + k).oninput = e => { e.target.value ? typed.add(k) : typed.delete(k); showCount(false); };
const draft = () => ({ name: $('f-name').value.trim(), when: [...$('f-when').querySelectorAll(':checked')].map(e => e.value), ...Object.fromEntries(NUMBERS.map(k => [k, $('f-' + k).value])), need: lines($('f-need').value), steps: lines($('f-steps').value), note: $('f-note').value.trim(), art: $('f-art').querySelector(':checked')?.value || 'pot' });
function openForm(id, d) {
  editing = id; $('dh').textContent = id ? 'Change this meal' : 'Add a meal'; $('del').hidden = !id; $('err').hidden = true;
  $('f-name').value = d.name; for (const k of NUMBERS) $('f-' + k).value = d[k] ?? '';
  $('f-need').value = d.need.join('\n'); $('f-steps').value = d.steps.join('\n'); $('f-note').value = d.note;
  $('f-when').querySelectorAll('input').forEach(e => e.checked = d.when.includes(e.value));
  $('f-art').querySelectorAll('input').forEach(e => e.checked = e.value === d.art);
  const c = countMeal(d.need); typed = new Set(NUMBERS.filter(k => $('f-' + k).value !== '' && !(c.any && +$('f-' + k).value === c[k]))); showCount(!id);
  if (!$('dlg').open) $('dlg').showModal(); $('dlg').scrollTop = 0;
}
const BLANK = { name: '', when: ['dinner'], kcal: '', protein: '', carbs: '', fat: '', need: [], steps: [], note: '', art: 'pot' };
const wrong = (text, field) => { $('err').textContent = text; $('err').hidden = false; $(field).focus(); };
$('form').onsubmit = e => {
  e.preventDefault();
  const d = draft();
  if (!d.name) return wrong('Give the meal a name.', 'f-name');
  if (!d.when.length) { wrong('Choose what the meal is good for.', 'f-name'); return $('f-when').querySelector('input').focus(); }
  if (!d.need.length && !d.steps.length) return wrong('Add an ingredient or a step.', 'f-need');
  const old = editing && find(editing), id = editing || newId();
  /* Ticks count lines, so they only stay when the lines did. */
  if (old && JSON.stringify([old.need, old.steps]) !== JSON.stringify([d.need, d.steps])) { delete ticks[id]; keepTicks(); }
  put(clean(id, { ...d, added: old ? old.added : Date.now() }));
  $('dlg').close(); toast(old ? `Saved ${d.name}.` : `Added ${d.name}.`); render(); go(id);
};
$('del').onclick = () => {
  const id = editing, m = find(id), before = saved.get(id), own = !MEALS.some(x => x.id === id);
  own ? drop(id) : put({ id, gone: true });
  $('dlg').close(); leave();
  toast(`Deleted ${m.name}.`, () => { before ? put(before) : drop(id); go(id); render(); });
};

/* Adding by pasting. A recipe with the name of a meal that is already here replaces it. */
const newId = () => 'meal-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const named = name => all().find(m => m.name.toLowerCase() === name.toLowerCase());
const amount = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
let found = [];
function readPaste() {
  const text = $('p-text').value;
  found = readRecipes(text).map(r => {
    const c = countMeal(r.need), own = !!r.kcal, m = { ...r };
    if (c.any) for (const k of NUMBERS) m[k] = own ? m[k] || (m[k] === 0 && k !== 'protein' ? 0 : c[k]) : c[k];
    return { m, say: c.any && !own ? `Worked out from the ingredients.${c.missing.length ? ' Not counted: ' + missed(c) : ''}` : '' };
  });
  const says = found.map(f => f.say); found = found.map(f => f.m);
  $('p-found').innerHTML = found.map((r, i) => `<div class="found">${draw(r.art)}<div><strong>${esc(r.name || 'Recipe without a name')}</strong><small>${sizes(r)}${r.carbs !== null ? `, ${r.carbs} g carbs` : ''}${r.fat !== null ? `, ${r.fat} g fat` : ''}</small>${says[i] ? `<small>${esc(says[i])}</small>` : ''}<small>${amount(r.need.length, 'ingredient')}, ${amount(r.steps.length, 'step')}${named(r.name) ? '. Replaces the one you have.' : ''}</small></div></div>`).join('')
    || (text.trim() ? '<p>No recipe found yet. The text needs a list of ingredients or numbered steps.</p>' : '');
  $('p-add').disabled = !found.length; $('p-add').textContent = found.length > 1 ? `Add ${found.length} meals` : 'Add meal';
}
function openPaste(text) { $('p-say').hidden = true; $('p-text').value = text; readPaste(); if (!$('paste').open) $('paste').showModal(); $('p-text').focus(); }
$('p-text').oninput = readPaste;
const tell = t => { $('p-say').textContent = t; $('p-say').hidden = false; };
$('p-open').onclick = () => $('p-files').click();
$('p-files').onchange = async () => {
  const files = [...$('p-files').files]; $('p-files').value = ''; if (!files.length) return;
  try { $('p-text').value = [$('p-text').value.trim(), ...await Promise.all(files.map(f => f.text()))].filter(Boolean).join('\n\n'); readPaste(); tell(`Opened ${files.length} file${files.length === 1 ? '' : 's'}.`); }
  catch { tell('That file could not be read. Try a text file.'); }
};
/* Recipes can arrive in the address: from a link that Claude wrote (#add=), or from the phone's Share menu (?text=).
   They are only shown in the form, and nothing is added until the reader says so. What follows # is never sent to a server. */
const plain = s => { s = s.replace(/\+/g, ' '); try { return decodeURIComponent(s); } catch { return s.replace(/(%[0-9a-f]{2})+/gi, x => { try { return decodeURIComponent(x); } catch { return ''; } }); } };
function arrive() {
  const link = location.hash.startsWith('#add=') ? plain(location.hash.slice(5)) : '', q = new URLSearchParams(location.search), shared = [q.get('title'), q.get('text')].filter(Boolean).join('\n');
  if (!link && !shared) return;
  history.replaceState(null, '', location.pathname);
  for (const d of document.querySelectorAll('dialog[open]')) d.close();
  openPaste(link || shared);
}
$('p-teach').hidden = !!window.claude?.use;   // the links open the website
$('p-teach').onclick = async () => {
  try { await navigator.clipboard.writeText(TEACH); tell('Copied. Paste it into your instructions for Claude, or into a chat. Claude then ends its recipes with a link that adds them here.'); }
  catch { $('p-text').value = TEACH; $('p-text').select(); tell('Press Ctrl+C to copy the text above.'); }
};
const TEACH = `When you give me one or more recipes, end your answer with one link that adds all of them to my meals app:
[Add to my meals](https://mrfolf.github.io/Meal-Planner/#add=RECIPES)
Replace RECIPES with the recipes as plain text in this layout, with a blank line between recipes:

# Name of the meal
Good for: lunch, dinner
Ingredients
- 90 g pasta
- 180 g chicken breast
Steps
1. Boil the pasta.
2. Stir in the chicken.

Encode that text for a web address: %23 for #, %0A for a new line, %20 for a space, %2C for a comma, %28 and %29 for brackets, %25 for a percent sign, and accented letters as UTF-8. Each recipe is one portion. Give a weight in g or ml for every ingredient, because the app works out the calories from it. Keep the steps short. If there are more than 6 recipes, use one link for every 6.`;
$('pasteform').onsubmit = e => {
  e.preventDefault(); if (!found.length || !store) return;
  /* One paste may name the same meal twice, so each name is looked up as it is added. */
  const undo = found.map((r, i) => {
    const old = r.name && named(r.name), id = old ? old.id : newId(), before = saved.get(id);
    delete ticks[id]; put(clean(id, { ...r, name: r.name || 'New meal', added: old ? old.added : Date.now() + i }));
    return { id, before };
  });
  keepTicks(); $('paste').close(); tab = 'all'; $('q').value = '';
  toast(undo.length > 1 ? `Added ${undo.length} meals.` : `Added ${find(undo[0].id).name}.`, () => {
    for (const { id, before } of undo.reverse()) before ? put(before) : drop(id);
    find(shown) ? render() : leave();
  });
  render(); if (undo.length === 1) go(undo[0].id);
};
$('p-hand').onclick = () => { const r = found[0]; $('paste').close(); openForm(null, r ? { ...r, kcal: r.kcal || '', protein: r.protein || '' } : BLANK); };
$('add').onclick = () => openPaste('');
$('back').onclick = () => { for (const m of MEALS) if (saved.get(m.id)?.gone) drop(m.id); render(); toast('The original meals are back.'); };
$('undo').onclick = () => { $('toast').hidden = true; undoFn?.(); };
$('q').oninput = $('sort').onchange = renderMenu;

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if ('close' in d) b.closest('dialog').close();
  if ('use' in d) { typed.clear(); showCount(true); $('f-kcal').focus(); }
  if (d.pick) go(d.pick);
  if (d.tab) { tab = d.tab; renderMenu(); $('tabs').querySelector(`[data-tab=${tab}]`).focus(); }
  if ('all' in d) { tab = 'all'; $('q').value = ''; renderMenu(); }
  if ('home' in d) location.hash = '';
  if (d.open) openPanel(d.open);
  if (d.visit) { b.closest('dialog').close(); go(d.visit); }
  if ('cooked' in d) cooked();
  if ('edit' in d) { const m = find(shown); openForm(shown, { ...m, ...macros(m), kcal: m.kcal || '', protein: m.protein || '' }); }
  if ('reset' in d) { delete ticks[shown]; keepTicks(); renderRecipe(); }
  if (d.fav && store) {
    const inDesk = $('desk').contains(b);
    favs.has(d.fav) ? favs.delete(d.fav) : favs.add(d.fav); keep(() => store.prefs()); render();
    [...document.querySelectorAll('[data-fav]')].find(x => x.dataset.fav === d.fav && $('desk').contains(x) === inDesk)?.focus();
  }
});
$('desk').addEventListener('change', e => {
  const k = e.target.dataset.tick; if (!k) return;
  const s = new Set(ticks[shown]); e.target.checked ? s.add(k) : s.delete(k);
  s.size ? ticks[shown] = [...s] : delete ticks[shown];
  keepTicks(); $('desk').querySelector('[data-reset]').hidden = !s.size;
});
addEventListener('hashchange', () => { arrive(); route(); }); narrow.addEventListener('change', route);

/* The profile and settings panels. Every change shows and saves at once. */
function drawPanel() {
  const at = document.activeElement?.id;
  if (panel === 'profile') { $('me-panel').innerHTML = Me.drawProfile(me, all(), [...favs].map(find).filter(Boolean), draw); $('nopicture').hidden = !me.profile.picture; }
  else $('set-panel').innerHTML = Me.drawSettings(me);
  if (at?.startsWith('s-')) $(at)?.focus();
}
function openPanel(name) { panel = name; $('picnote').hidden = true; drawPanel(); $(name).showModal(); $(name).scrollTop = 0; }
function choose(name, value) {
  if (!store) return;
  me = Me.set(me, name, value);
  if (name === 'sort') $('sort').value = me.settings.sort;
  dress(); keep(() => store.prefs()); render(); if (panel) drawPanel();
}
for (const p of ['me-panel', 'set-panel']) $(p).addEventListener('change', e => {
  const f = e.target, value = f.type === 'checkbox' ? f.checked : f.value;
  setTimeout(() => choose(f.name, value));   // after Tab has moved to the next field
});
for (const p of ['profile', 'settings']) $(p).addEventListener('close', () => panel = '');
$('upload').onclick = () => $('file').click();
$('nopicture').onclick = () => choose('picture', '');
/* An uploaded picture is cut to a square and made small, so it saves and loads quickly. */
$('file').onchange = async () => {
  const f = $('file').files[0]; $('file').value = ''; if (!f) return;
  try {
    const pic = await createImageBitmap(f), side = Math.min(pic.width, pic.height), c = document.createElement('canvas'); c.width = c.height = 192;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 192, 192); x.imageSmoothingQuality = 'high';
    x.drawImage(pic, (pic.width - side) / 2, (pic.height - side) / 2, side, side, 0, 0, 192, 192);
    $('picnote').hidden = true; choose('picture', c.toDataURL('image/jpeg', .86));
  } catch { $('picnote').textContent = 'That file could not be read as a picture. Try a JPG or PNG.'; $('picnote').hidden = false; }
};
/* Counts the meal as cooked, and clears its ticks for the next time. */
function cooked() {
  const id = shown, line = `${Date.now()} ${id}`, before = ticks[id], again = () => { keepTicks(); keep(() => store.prefs()); render(); };
  me.cooked.push(line); delete ticks[id]; again();
  toast(`${find(id).name} counted as cooked.`, () => { me.cooked = me.cooked.filter(c => c !== line); if (before) ticks[id] = before; again(); });
}
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', dress);

/* Backups. On claude.ai a page may not save files, so only the text is offered there. */
const inClaude = !!window.claude?.use;
const backup = () => JSON.stringify({ app: 'home-cooked-meals', meals: [...saved.values()], favs: [...favs], me });
const say = t => $('mverr').textContent = t;
function restoreFrom(text) {
  let d; try { d = JSON.parse(text); } catch {}
  if (d?.app !== 'home-cooked-meals' || !Array.isArray(d.meals)) return say('That is not a backup from this app.');
  const good = d.meals.filter(m => m && /^[\w-]{1,80}$/.test(m.id) && m.id !== PREFS);
  for (const m of good) { delete ticks[m.id]; put(clean(m.id, m)); }
  for (const f of texts(d.favs)) favs.add(f);
  /* Meals cooked on this device stay counted too. */
  if (d.me) me = Me.clean({ ...d.me, cooked: [...new Set([...me.cooked, ...Me.clean(d.me).cooked])].sort((a, b) => parseInt(a) - parseInt(b)) });
  dress(); keep(() => store.prefs()); keepTicks(); $('mv').close(); $('settings').close(); route(); toast('Your backup is restored.');
}
$('move').onclick = () => { $('mv-text').value = backup(); say(''); $('savefile').hidden = inClaude; $('mv').showModal(); };
$('savefile').onclick = () => {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([backup()], { type: 'application/json' }));
  a.download = 'home-cooked-meals.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3); say('Backup saved to your downloads.');
};
$('openfile').onclick = () => $('backup').click();
$('backup').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (f) restoreFrom(await f.text()); };
$('mv-copy').onclick = async () => { try { await navigator.clipboard.writeText($('mv-text').value); say('Copied.'); } catch { $('mv-text').select(); say('Press Ctrl+C to copy.'); } };
$('mv-paste').onclick = () => restoreFrom($('mv-text').value);
$('mvform').onsubmit = e => e.preventDefault();

/* The website can be installed, and keeps a copy of itself so it opens without internet. A copy opened as a file does neither. */
if ('serviceWorker' in navigator && !inClaude && /^https?:$/.test(location.protocol)) {
  const link = (rel, href) => { const l = document.createElement('link'); l.rel = rel; l.href = href; document.head.append(l); };
  link('manifest', 'manifest.webmanifest'); link('apple-touch-icon', 'icon-192.png');
  const guard = () => navigator.storage?.persist?.().catch(() => {});
  const iphone = /iPhone|iPad/.test(navigator.userAgent) && !matchMedia('(display-mode: standalone)').matches;
  let offer = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; $('app').hidden = $('install').hidden = false; });
  addEventListener('appinstalled', () => { offer = null; $('install').hidden = true; guard(); });
  $('install').onclick = async () => { const o = offer; offer = null; $('install').hidden = true; await o?.prompt(); };
  if (matchMedia('(display-mode: standalone)').matches) guard();
  navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { $('offline').textContent = 'Ready to use without internet.' + (iphone ? ' To install it, press Share in Safari, then Add to Home Screen.' : ''); $('app').hidden = false; }).catch(() => {});
}

/* Keeps an open form when a new version of the page arrives. */
const hot = window.claude?.hot;
hot?.snapshot?.(() => $('dlg').open ? { editing, d: draft() } : $('paste').open ? { text: $('p-text').value } : {});
const restore = d => { if (d?.d) openForm(d.editing, d.d); else if (typeof d?.text === 'string') openPaste(d.text); };
dress();
route();
hot?.ready ? hot.ready(restore) : restore(hot?.data);
arrive();
boot().then(() => { if (location.hash && !document.body.classList.contains('cooking')) route(); });
}
