/* Turns pasted text, such as an answer from Claude, into meals. One paste can hold several recipes.
   It looks for a name, "Ingredients" or "You need", "Steps" or a numbered list, and calories and protein. */
const readRecipes = (() => {
  const NEED = /^(?:ingredients?|you(?:['’]ll| will)? need|what you(?:['’]ll| will)? need|shopping list|ingrediente)(?:\s*\([^)]*\)|\s+for [^:]*)?\s*(?::\s*(.*))?$/i;
  const STEPS = /^(?:steps?|method|instructions?|directions?|preparation|how to (?:make|cook|prepare)\b[^:]*|cooking steps|recipe steps|(?:mod de )?preparare)(?:\s*\([^)]*\))?\s*(?::\s*(.*))?$/i;
  const NOTE = /^(?:notes?|tips?)\s*(?::\s*(.*))?$/i;
  const FACTS = /^(?:(?:estimated |approximate |total )?(?:nutrition|macros|calories|energy|protein|carbs|carbohydrates|fats?|fibre|fiber|kcal|totals?)\b|per (?:portion|serving)\b)/i;
  const ABOUT = /^(?:good for|best for|meal|serves|servings?|portions?|makes|yield|prep|cook|cooking|total time|time|ready in)\b.*(?::|\d)|^(?:breakfast|lunch|dinner)s?(?:\s*(?:,|and|or|\/)\s*(?:breakfast|lunch|dinner)s?)*$/i;
  const num = s => +s.replace(/[,\s]/g, '');
  const N = '(\\d{1,2}[, ]\\d{3}|\\d+(?:\\.\\d+)?)', RANGE = N + '(?:\\s*(?:-|–|to)\\s*' + N + ')?';
  const pull = (text, tests) => { for (const t of tests) { const m = t.exec(text); if (m) return Math.round(m[2] ? (num(m[1]) + num(m[2])) / 2 : num(m[1])); } return 0; };
  const kcalIn = t => pull(t, [new RegExp(RANGE + '\\s*(?:kcal|calories|cals?)\\b', 'i'), new RegExp('\\b(?:calories|kcal|energy)\\s*(?:\\(kcal\\))?\\s*[:|=]?\\s*(?:about|around|roughly|~|≈)?\\s*' + RANGE, 'i')]);
  const proteinIn = t => pull(t, [new RegExp(RANGE + '\\s*g(?:rams)?\\s*(?:of\\s+)?protein\\b', 'i'), new RegExp('\\bprotein\\s*(?:\\(g\\))?\\s*[:|=]\\s*(?:about|around|roughly|~|≈)?\\s*' + RANGE, 'i')]);

  const macroIn = w => t => { const m = new RegExp(`${N}\\s*g(?:rams)?\\s*(?:of\\s+)?(?:${w})\\b|\\b(?:${w})\\s*(?:\\(g\\))?\\s*[:|=]\\s*(?:about|around|roughly|~|≈)?\\s*${N}`, 'i').exec(t); return m ? Math.round(num(m[1] || m[2])) : null; };
  const carbsIn = macroIn('carbs?|carbohydrates?'), fatIn = macroIn('fats?');

  /* "90 g pasta, 25 g pesto (any, not pistachio)" becomes two ingredients. */
  function split(s) {
    const out = ['']; let deep = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === '(') deep++; if (c === ')') deep = Math.max(0, deep - 1);
      if ((c === ',' && !deep && !/\d,\d/.test(s.slice(i - 1, i + 2))) || c === ';') out.push(''); else out[out.length - 1] += c;
    }
    return out.map(x => x.trim().replace(/\.$/, '')).filter(Boolean);
  }
  function parse(raw) {
    let t = raw.replace(/\u00a0/g, ' ').trim();
    if (!t || /^([-*_=]\s*){3,}$/.test(t) || /^```/.test(t)) return null;
    t = t.replace(/^>\s*/, '');
    const l = { head: false, item: '', text: '' };
    let m = /^#{1,6}\s+(.*)$/.exec(t); if (m) { l.head = true; t = m[1]; }
    m = /^(?:step\s+)?(\d{1,2})[.):]\s+(.*)$/i.exec(t.replace(/^\*\*(?=\d+[.)])/, '')); if (m) { if (!l.head) l.item = 'number'; t = m[2]; }
    else if ((m = /^(?:[-*•‣◦–]|\[[ x]\]|☐)\s+(?:\[[ x]\]\s*)?(.*)$/i.exec(t))) { l.item = 'bullet'; t = m[1]; }
    m = /^\*\*(.+?)\*\*/.exec(t); if (m && !l.item && !/:$/.test(m[1])) l.bold = m[1];
    l.text = t.replace(/\*\*|__|`/g, '').replace(/(^|\s)[*_](\S[^*_]*)[*_](?=\s|[.,!?]|$)/g, '$1$2').replace(/\p{Extended_Pictographic}\ufe0f?/gu, '').replace(/\s+/g, ' ').trim();
    return l.text ? l : null;
  }
  const label = l => NEED.test(l.text) || STEPS.test(l.text) || NOTE.test(l.text) || FACTS.test(l.text);
  const strong = l => (l.head || (l.bold && !kcalIn(l.bold) && !proteinIn(l.bold))) && !label(l) && !ABOUT.test(l.text);
  const plain = l => !l.item && l.text.length < 80 && !/[.:!?,]$|:\s/.test(l.text) && !label(l) && !ABOUT.test(l.text) && !kcalIn(l.text);
  const title = l => (l.bold || l.text).replace(/^(?:recipe|meal)(?:\s*\d+)?\s*:\s*/i, '').replace(/\s*\([^)]*(?:kcal|calories|protein|serv)[^)]*\)/gi, '').replace(/\s*(?:[-–—:|,]\s*)(?:about |~|≈)?\d[\d,. ]*(?:kcal|cal|g\b).*$/i, '').replace(/[:*]+$/, '').trim().slice(0, 120);

  function one(ls, at) {
    const need = [], steps = [], note = []; let part = '', numbered = false, m;
    const body = ls.filter((l, i) => i !== at);
    const typed = body.some(l => NEED.test(l.text));
    for (const l of body) {
      const t = l.text;
      if ((m = NEED.exec(t))) { part = 'need'; if (m[1]) { need.push(...split(m[1])); part = 'after'; } continue; }
      if ((m = STEPS.exec(t))) { part = 'steps'; if (m[1]) steps.push(m[1]); continue; }
      if ((m = NOTE.exec(t))) { part = 'note'; if (m[1]) note.push(m[1]); continue; }
      if (FACTS.test(t)) { if (/:\s*$|^\S+$/.test(t)) part = 'facts'; continue; }
      if (kcalIn(t) && proteinIn(t) && !l.item) continue;
      if (part === 'facts' && l.item !== 'number') continue;
      if (part === 'note') { if (!/\?$/.test(t)) note.push(t); continue; }
      if (l.item === 'number' && (part !== 'need' || need.length)) { steps.push(t); numbered = true; if (part !== 'steps') part = 'steps'; continue; }
      if (part === 'need') { if (!l.item && t.length > 30 && /[.!]$/.test(t)) { steps.push(t); part = 'steps'; } else need.push(t); continue; }
      if (part === 'steps' || part === 'after') {
        if (ABOUT.test(t) && !l.item) continue;
        if (l.item || (!numbered && !/\?$/.test(t))) steps.push(t); else if (!/\?$/.test(t)) note.push(t);
        continue;
      }
      if (l.item === 'bullet' && !typed && !ABOUT.test(t)) need.push(t);
    }
    const facts = ls.filter(l => !need.includes(l.text)).map(l => l.text);
    const rank = [...facts.filter(t => /total/i.test(t)), ...facts.filter(t => kcalIn(t) && proteinIn(t)), ...facts];
    const first = f => { for (const t of rank) { const n = f(t); if (n) return n; } return 0; };
    const maybe = f => rank.map(f).find(n => n !== null) ?? null;
    const name = at < 0 ? '' : title(ls[at]);
    const about = ls.filter((l, i) => i === at || ABOUT.test(l.text)).map(l => l.text).join(' ').toLowerCase();
    const when = ['breakfast', 'lunch', 'dinner'].filter(w => about.includes(w));
    if (!when.length) when.push(...(/\b(oats?|oatmeal|porridge|pancakes?|omelette|scrambled|granola)\b/i.test(name) ? ['breakfast'] : ['lunch', 'dinner']));
    return { name, when, kcal: first(kcalIn), protein: first(proteinIn), carbs: maybe(carbsIn), fat: maybe(fatIn), need, steps, note: note.join('\n'), art: picture(name) };
  }
  const PICTURES = [['pizza', /pizza|calzone/i], ['burger', /burger/i], ['wraps', /wrap|burrito|tortilla|taco|quesadilla|kebab|shaorma|shawarma/i], ['salad', /salad/i], ['pasta', /pasta|spaghetti|noodle|lasagn|penne|macaroni|mac and cheese|carbonara|bolognese/i], ['jar', /oats|oatmeal|porridge|yogh?urt|smoothie|shake|pudding|granola/i], ['rice', /rice|curry|chill?i|risotto|bowl/i], ['toast', /toast|sandwich|egg|bagel|omelette/i]];
  const picture = name => PICTURES.find(p => p[1].test(name))?.[0] || 'pot';

  return text => {
    const ls = text.split(/\r?\n/).map(parse).filter(Boolean);
    const marks = ls.flatMap((l, i) => NEED.test(l.text) ? [i] : []);
    /* The name is the closest heading above the ingredients, or else the closest short line. */
    const nameAbove = (from, to) => {
      for (const test of [strong, plain]) for (let i = to - 1; i >= from; i--) if (test(ls[i])) return i;
      return -1;
    };
    if (!marks.length) marks.push(Math.max(1, ls.findIndex(l => l.item)));
    const names = marks.map((m, k) => nameAbove(k ? marks[k - 1] + 1 : 0, Math.min(m, ls.length)));
    /* A second ingredients list without a name of its own belongs to the recipe before it. */
    const starts = names.flatMap((n, k) => !k || n >= 0 ? [n] : []);
    return starts.map((n, k) => {
      const from = k ? n : 0, part = ls.slice(from, starts[k + 1] ?? ls.length);
      return one(part, n < 0 ? -1 : n - from);
    }).filter(r => r.need.length || r.steps.length);
  };
})();
if (typeof module !== 'undefined') module.exports = readRecipes;
