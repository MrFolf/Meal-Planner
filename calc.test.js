/* Run with: node --test */
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), count = require('./calc.js');
const MEALS = new Function(fs.readFileSync(__dirname + '/meals.js', 'utf8') + ';return MEALS')();
const weigh = t => count([t]).lines.map(l => [l.name, l.grams]);
const is = (text, name, grams) => { const [l] = count([text]).lines; assert.deepStrictEqual([l.state, l.name, Math.round(l.grams * 10) / 10], ['counted', name, grams], text); };

test('the original meals match their ingredients', () => {
  for (const m of MEALS) { const c = count(m.need); assert.deepStrictEqual([m.id, m.kcal, m.protein, m.carbs, m.fat, c.missing.length], [m.id, c.kcal, c.protein, c.carbs, c.fat, 0]); }
});
test('amounts', () => {
  is('200g chicken breast', 'chicken breast', 200); is('1.5 kg potatoes', 'potato', 1500); is('1,5 l milk', 'milk', 1500); is('1,200 g rice', 'rice', 1200);
  is('½ onion', 'onion', 55); is('1 1/2 tbsp honey', 'honey', 31.5); is('1 tbsp olive oil', 'olive oil', 13.5); is('a banana', 'banana', 118);
  is('2-3 eggs', 'egg', 125); is('2 x 125 g mozzarella', 'mozzarella', 250); is('2 cans of tuna (120 g each, drained)', 'tuna', 240); is('1 tin of tuna in oil (160 g)', 'tuna in oil', 112); is('2 slices of ham', 'ham', 40);
  is('3 cloves of garlic', 'garlic clove', 9); is('100 g tomatoes', 'tomato', 100);
});
test('the right food', () => {
  is('200 g lean beef mince (5% fat)', 'beef mince 5%', 200); is('200 g beef mince (20% fat)', 'beef mince 20%', 200); is('25 g pesto (any kind except pistachio)', 'pesto', 25);
  is('10 g peanut oil', 'oil', 10); is('30 g peanut butter', 'peanut butter', 30); is('20 g mozzarella cheese', 'mozzarella cheese', 20); is('200 g sweet potatoes', 'sweet potato', 200);
  is('180 g chicken breast, sliced', 'chicken breast', 180); is('250 g high-protein yogurt', 'high protein yogurt', 250); is('1 red pepper', 'red pepper', 150); is('100 g whole-wheat pasta', 'whole wheat pasta', 100);
});
test('what cannot be counted is named', () => {
  assert.deepStrictEqual(count(['100 g dragon fruit', 'Olive oil', 'Salt, pepper and paprika', 'Lettuce and tomato', '1 tsp salt', '80 g rice']).missing.map(l => [l.text, l.state]), [['100 g dragon fruit', 'unknown'], ['Olive oil', 'weight']]);
  assert.strictEqual(count([]).any, false);
});
test('numbers from a label', () => {
  const c = count(['200 g Brand X yogurt (per 100 g: 63 kcal, 10 g protein, 4 g carbs, 0.2 g fat)']);
  assert.deepStrictEqual([c.kcal, c.protein, c.carbs, c.fat], [125, 20, 8, 0]);
  const d = count(['1 protein bar (210 kcal, 20 g protein, 18 g carbs, 7 g fat)']);
  assert.deepStrictEqual([d.kcal, d.protein, d.carbs, d.fat, d.missing.length], [210, 20, 18, 7, 0]);
});
