/* The profile and the settings: what may be chosen, and how their panels are drawn. */
const Me = (() => {
  /* The colors for each are in style.css. No theme means the light or dark one that fits the device. */
  const THEMES = { sage: 'Sage', sky: 'Sky', rose: 'Rose', lavender: 'Lavender', forest: 'Forest', midnight: 'Midnight', mocha: 'Mocha', plum: 'Plum' }, LIGHT = 4;
  const ACCENTS = ['green', 'teal', 'blue', 'purple', 'rose', 'amber'];
  const PICTURES = ['🦉', '🦊', '🐱', '🐻', '🐉', '🐙', '🌿', '🍄', '🌙', '☕', '🍕', '🍳'];
  const HOMES = { all: 'All', breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', favorites: 'Favorites' };
  const SORTS = { menu: 'Menu order', protein: 'Most protein', kcal: 'Fewest calories' };
  const PARTS = { numbers: 'Calories and protein', about: 'Note about portions' };
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const uploaded = p => p.length < 200000 && /^data:image\/(jpeg|png);base64,[\w+/=]+$/.test(p);

  /* Saved data may be old or damaged, so anything that doesn't fit falls back to the usual. */
  function clean(o) {
    const p = o?.profile || {}, s = o?.settings || {}, one = (v, list, usual) => typeof v === 'string' && Object.hasOwn(list, v) ? v : usual;
    return {
      profile: {
        name: typeof p.name === 'string' ? p.name.trim().slice(0, 40) : '',
        picture: typeof p.picture === 'string' && (PICTURES.includes(p.picture) || uploaded(p.picture)) ? p.picture : '',
        goal: Math.min(100, Math.max(0, Math.round(+p.goal || 0)))
      },
      settings: {
        theme: one(s.theme, THEMES, ''), accent: ACCENTS.includes(s.accent) ? s.accent : '', home: one(s.home, HOMES, 'all'), sort: one(s.sort, SORTS, 'menu'),
        motion: s.motion !== false, hidden: Object.keys(PARTS).filter(k => Array.isArray(s.hidden) && s.hidden.includes(k))
      },
      /* Each time a meal was cooked, as "time id". */
      cooked: Array.isArray(o?.cooked) ? o.cooked.filter(c => typeof c === 'string' && /^\d{1,15} [\w-]{1,80}$/.test(c)).slice(-3000) : []
    };
  }
  /* Changes one thing, named as its field in the panel is. */
  function set(me, name, value) {
    const { profile, settings } = me, part = name.replace('show-', '');
    if (part !== name) settings.hidden = settings.hidden.filter(h => h !== part).concat(value ? [] : part);
    else if (name in profile) profile[name] = value;
    else if (name in settings) settings[name] = value;
    return clean(me);
  }
  /* Weeks start on Monday. */
  function thisWeek(me, now = new Date()) {
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getDay() + 6) % 7);
    return me.cooked.filter(c => parseInt(c) >= +monday).length;
  }

  const meals = n => `${n} meal${n === 1 ? '' : 's'}`;
  const name = me => me.profile.name || 'My kitchen';
  const picture = me => { const p = me.profile.picture; return p.startsWith('data:') ? `<img src="${esc(p)}" alt="">` : p || '⌂'; };
  const status = (me, count) => me.profile.goal ? `${thisWeek(me)} of ${me.profile.goal} this week` : meals(count);
  const on = b => b ? ' checked' : '';
  const choices = (field, list, now) => `<select id="s-${field}" name="${field}">${Object.entries(list).map(([k, v]) => `<option value="${k}"${k === now ? ' selected' : ''}>${v}</option>`).join('')}</select>`;
  const tick = (field, label, b) => `<label class="tick"><input type="checkbox" id="s-${field}" name="${field}"${on(b)}><span>${label}</span></label>`;

  function drawProfile(me, list, favorites, draw) {
    const { profile: p } = me, week = thisWeek(me), strong = list.filter(m => m.protein);
    const total = (v, label) => `<div><strong>${v}</strong><span>${label}</span></div>`;
    return `<div class="me-head"><span class="avatar big">${picture(me)}</span><div><h2 id="meh">${esc(name(me))}</h2>${p.goal
      ? `<p>${week} of ${meals(p.goal)} cooked this week${week >= p.goal ? '. You did it!' : ''}</p><div class="progress"><i style="width:${Math.min(100, week / p.goal * 100)}%"></i></div>`
      : `<p>${meals(week)} cooked this week. Set a goal below to track it.</p>`}</div></div>
<div class="totals">${total(list.length, 'Meals saved')}${total(me.cooked.length, 'Times cooked')}${total(strong.length ? Math.round(strong.reduce((a, m) => a + m.protein, 0) / strong.length) + ' g' : '–', 'Protein per meal')}</div>
<section><h3>Favorites</h3>${favorites.length ? `<ol class="top">${favorites.slice(0, 3).map(m => `<li><button type="button" data-visit="${esc(m.id)}">${draw(m.art)}<span>${esc(m.name)}</span></button></li>`).join('')}</ol>` : '<p>Press the heart on a meal, and it shows here.</p>'}</section>
<div class="two"><label>Your name<input id="s-name" name="name" maxlength="40" autocomplete="off" value="${esc(p.name)}"></label><label>Meals to cook each week<input id="s-goal" name="goal" type="number" min="0" max="100" inputmode="numeric" value="${p.goal || ''}"></label></div>
<fieldset><legend>Picture</legend><div class="pictures">${PICTURES.map((e, i) => `<label><input type="radio" id="s-pic-${i}" name="picture" value="${e}"${on(p.picture === e)}><span>${e}</span></label>`).join('')}</div></fieldset>`;
  }
  function drawSettings(me) {
    const s = me.settings;
    const theme = ([k, v]) => `<label class="theme"><input type="radio" id="s-theme-${k}" name="theme" value="${k}"${on(k === s.theme)}><span data-look="${k}"><i></i><b></b><em>${v}</em></span></label>`;
    const all = Object.entries(THEMES);
    return `<fieldset><legend>Light themes</legend><div class="themes">${all.slice(0, LIGHT).map(theme).join('')}</div></fieldset>
<fieldset><legend>Dark themes</legend><div class="themes">${all.slice(LIGHT).map(theme).join('')}</div></fieldset>
<div class="pills"><label><input type="radio" id="s-theme-auto" name="theme" value=""${on(!s.theme)}><span class="own">Match my device (Sage or Forest)</span></label></div>
<fieldset><legend>Accent color</legend><div class="pills"><label><input type="radio" id="s-accent-own" name="accent" value=""${on(!s.accent)}><span class="own">From theme</span></label>${ACCENTS.map(a => `<label title="${a}"><input type="radio" id="s-accent-${a}" name="accent" value="${a}" aria-label="${a}"${on(s.accent === a)}><span class="dot ${a}"></span></label>`).join('')}</div></fieldset>
<div class="two"><label>Open first${choices('home', HOMES, s.home)}</label><label>Sort meals by${choices('sort', SORTS, s.sort)}</label></div>
<fieldset><legend>Show on the page</legend><div class="toggles">${Object.entries(PARTS).map(([k, v]) => tick('show-' + k, v, !s.hidden.includes(k))).join('')}</div></fieldset>
<fieldset><legend>Movement</legend><div class="toggles">${tick('motion', 'Play animations', s.motion)}</div></fieldset>`;
  }
  return { clean, set, thisWeek, name, picture, status, drawProfile, drawSettings };
})();
if (typeof module !== 'undefined') module.exports = Me;
