/* Works out calories, protein, carbs and fat from ingredient lines, with the foods in foods.js.
   A line can bring its own numbers from a label: "250 g yogurt (per 100 g: 63 kcal, 10 g protein, 4 g carbs, 0.2 g fat)". */
const countMeal = (() => {
  const data = typeof module !== 'undefined' ? require('./foods.js') : { FOODS, SEASONING };
  const KEYS = ['kcal', 'protein', 'carbs', 'fat'];
  const single = w => /ies$/.test(w) && w.length > 4 ? w.slice(0, -3) + 'y' : /(?:tomato|potato|mango|radish|peach|sandwich)es$/.test(w) ? w.slice(0, -2) : /leaves$/.test(w) ? 'leaf' : /[^su]s$/.test(w) && w.length > 3 ? w.slice(0, -1) : w;
  const words = s => (s.toLowerCase().replace(/[’']/g, '').match(/[a-zà-ž]+|\d+%/g) || []).map(single);
  const names = [
    ...data.FOODS.flatMap(([list, , kcal, protein, carbs, fat, size = {}]) => list.split(', ').map(n => ({ words: words(n), general: n[0] === '~', name: n.replace('~', ''), per: { kcal, protein, carbs, fat }, size }))),
    ...data.SEASONING.map(n => ({ words: words(n), name: n, free: true })),
  ];
  /* The food is the name with the most words in the text. With a tie, the one said last wins: "peanut oil" is an oil. */
  function food(text) {
    const t = words(text); let best = null;
    for (const n of names) {
      if (!n.words.every(w => t.includes(w))) continue;
      const rank = [n.words.length, n.general ? 0 : 1, Math.max(...n.words.map(w => t.lastIndexOf(w))), n.words.join('').length];
      const d = best ? rank.map((r, i) => r - best.rank[i]).find(x => x) || 0 : 1;
      if (d > 0) best = { ...n, rank };
    }
    return best;
  }
  const PARTS = { '½': .5, '¼': .25, '¾': .75, '⅓': 1 / 3, '⅔': 2 / 3 }, SAID = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, half: .5 };
  const N = '(?:\\d+\\s+\\d\\/\\d|\\d\\/\\d|\\d*\\s?[½¼¾⅓⅔]|\\d{1,3}(?:,\\d{3})+(?!\\d)|\\d+(?:[.,]\\d+)?)';
  function number(s) {
    s = s.trim(); let m;
    if ((m = /^(?:(\d+)\s+)?(\d)\/(\d)$/.exec(s))) return (+m[1] || 0) + m[2] / m[3];
    if ((m = /^(\d*)\s?([½¼¾⅓⅔])$/.exec(s))) return (+m[1] || 0) + PARTS[m[2]];
    return +(/^\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.'));
  }
  const WEIGHT = { kg: 1000, kilo: 1000, g: 1, gr: 1, gram: 1, grams: 1, mg: .001, l: 1000, liter: 1000, litre: 1000, liters: 1000, litres: 1000, dl: 100, cl: 10, ml: 1, oz: 28.35, ounce: 28.35, ounces: 28.35, lb: 453.6, lbs: 453.6, pound: 453.6, pounds: 453.6 };
  const RANGE = `(${N})(?:\\s*(?:-|–|to)\\s*(${N}))?`;
  const heavy = new RegExp(`(?:(${N})\\s*[x×]\\s*)?${RANGE}\\s*(${Object.keys(WEIGHT).sort((a, b) => b.length - a.length).join('|')})\\b(\\s*each)?`, 'i');
  const spoon = new RegExp(`(?:${RANGE}|\\b(a|an|one|two|three|half))\\s*(?:heaped |level |small |big )?(tbsps?|tablespoons?|tsps?|teaspoons?|cups?|handfuls?|pinch(?:es)?|dash(?:es)?)\\b`, 'i');
  const count = new RegExp(`^\\s*(?:${RANGE}|(a|an|one|two|three|four|five|six|half)\\b)`, 'i');
  const mid = (a, b) => b ? (number(a) + number(b)) / 2 : number(a);

  /* Grams in a line, or null when it gives no amount that can be weighed. */
  function grams(text, f) {
    const size = f?.size || {}, m = heavy.exec(text), c = count.exec(text);
    if (m) {
      const each = mid(m[2], m[3]) * WEIGHT[m[4].toLowerCase()];
      /* "2 tins (160 g each)", but "1 tin (160 g)" is the total. */
      const times = m[1] ? number(m[1]) : m[5] && c && c.index + c[0].length <= m.index ? c[1] ? mid(c[1], c[2]) : SAID[c[3].toLowerCase()] : 1;
      return each * times * (size.d && /\b(tins?|cans?)\b/i.test(text) && !/drained/i.test(text) ? size.d : 1);
    }
    const s = spoon.exec(text);
    if (s) {
      const n = s[1] ? mid(s[1], s[2]) : SAID[s[3].toLowerCase()], u = s[4].toLowerCase(), t = size.t || 15;
      return n * (/^(tbs|tablesp)/.test(u) ? t : /^(ts|teasp)/.test(u) ? t / 3 : /^cup/.test(u) ? t * 16 : /^hand/.test(u) ? 30 : 0);
    }
    if (!c) return null;
    const n = c[1] ? mid(c[1], c[2]) : SAID[c[3].toLowerCase()];
    const one = /\b(tins?|cans?)\b/i.test(text) ? size.c || 400 : /\bslices?\b/i.test(text) ? size.s || size.p : size.p || size.s;
    return one ? n * one : null;
  }
  /* Numbers from a label, written in the line itself. */
  function own(text, g) {
    const at = (re) => { const m = re.exec(text); return m ? +(m[1] || m[2]).replace(',', '.') : null; };
    const macro = w => at(new RegExp(`(\\d+(?:[.,]\\d+)?)\\s*g\\s*(?:of\\s+)?(?:${w})\\b|\\b(?:${w})\\s*:?\\s*(\\d+(?:[.,]\\d+)?)`, 'i'));
    const kcal = at(/(\d+(?:[.,]\d+)?)\s*(?:kcal|calories|cals?)\b|\b(?:kcal|calories)\s*:?\s*(\d+(?:[.,]\d+)?)/i);
    if (kcal === null) return null;
    const v = { kcal, protein: macro('protein'), carbs: macro('carbs?|carbohydrates?'), fat: macro('fats?') };
    const per = /(?:per|\/)\s*100\s*(?:g|ml)\b/i.test(text);
    if (per && !g) return null;
    for (const k of KEYS) if (v[k] !== null) v[k] *= per ? g / 100 : 1;
    return v;
  }
  function line(text) {
    const inside = (text.match(/\(([^)]*)\)/g) || []).join(' '), fatty = /(\d+)\s*%/.exec(text), about = /kcal|calories/i.test(inside) ? text.replace(/\(([^)]*)\)/g, ' ') : text;
    const main = text.replace(/\([^)]*\)/g, ' ').split(/,\s|\s(?:with|or|without|except)\s|;/i)[0].replace(/\d+\s*%[^,]*?(?:fat|lean)?\b/gi, ' ') + (fatty ? ` ${+fatty[1]}%` : '');
    const f = food(main), g = grams(about, f), label = own(text, g);
    if (label) {
      const base = f && !f.free && g ? f.per : null;
      for (const k of KEYS) if (label[k] === null) label[k] = base ? base[k] * g / 100 : 0;
      return { text, state: 'counted', name: 'your label', grams: g, ...label };
    }
    if (!f) return { text, state: 'unknown' };
    if (f.free) return { text, state: 'free' };
    /* A little lettuce or salsa changes next to nothing, so it may go without a weight. */
    if (g === null) return { text, state: f.per.kcal <= 40 ? 'free' : 'weight', name: f.name };
    const r = { text, state: 'counted', name: f.name, grams: g };
    for (const k of KEYS) r[k] = f.per[k] * g / 100;
    return r;
  }
  return need => {
    const lines = need.flatMap(t => /\d|½|¼|¾|\b(?:kcal|calories)\b/.test(t) ? [t] : t.split(/,\s*|\s+and\s+|\s*&\s*/i).filter(x => x.trim())).map(line);
    const sum = k => lines.reduce((n, l) => n + (l[k] || 0), 0);
    return { lines, any: lines.some(l => l.state === 'counted'), missing: lines.filter(l => l.state === 'unknown' || l.state === 'weight'),
      kcal: Math.round(sum('kcal') / 5) * 5, protein: Math.round(sum('protein')), carbs: Math.round(sum('carbs')), fat: Math.round(sum('fat')) };
  };
})();
if (typeof module !== 'undefined') module.exports = countMeal;
