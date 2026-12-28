/* Run with: node --test */
const test = require('node:test'), eq = require('node:assert').deepStrictEqual, read = require('./paste.js');

test('a recipe in Markdown, with chat around it', () => {
  const r = read(`Sure! Here's a quick one for you:

## 🍳 Greek chicken bowl

**Good for:** lunch or dinner
**Calories:** about 1,050 kcal
**Protein:** 62 g | **Carbs:** 90 g

### Ingredients
- 200 g chicken breast
- 80 g rice
- 100 g high-protein yogurt

### Instructions
1. **Cook the rice.** Follow the packet.
2. Air fry the chicken at 190°C for 16 minutes.

**Tip:** Add lemon.

Want me to make another one?`);
  eq(r, [{ name: 'Greek chicken bowl', when: ['lunch', 'dinner'], kcal: 1050, protein: 62, carbs: 90, fat: null, need: ['200 g chicken breast', '80 g rice', '100 g high-protein yogurt'], steps: ['Cook the rice. Follow the packet.', 'Air fry the chicken at 190°C for 16 minutes.'], note: 'Add lemon.', art: 'rice' }]);
});
test('plain text that lost its bullets and numbers', () => {
  const [r] = read('Tomato soup\nAbout 320 kcal, 12 g protein\nIngredients\n400 g tomatoes\n1 onion\nMethod\nChop everything.\nSimmer for 20 minutes.');
  eq([r.name, r.kcal, r.protein, r.need, r.steps, r.art], ['Tomato soup', 320, 12, ['400 g tomatoes', '1 onion'], ['Chop everything.', 'Simmer for 20 minutes.'], 'pot']);
});
test('ingredients on one line, as in the meal plan', () => {
  const [r] = read('Pesto chicken pasta\nYou need: 90 g pasta, 25 g pesto (any kind, not pistachio), 1,5 l water.\n1. Boil the pasta.\n2. Stir in the pesto.\nGood cold too.');
  eq([r.name, r.need, r.steps, r.note], ['Pesto chicken pasta', ['90 g pasta', '25 g pesto (any kind, not pistachio)', '1,5 l water'], ['Boil the pasta.', 'Stir in the pesto.'], 'Good cold too.']);
});
test('several recipes at once', () => {
  const r = read('# Meal plan\n\n### 1. Beef tacos (640 kcal, 45 g protein)\nIngredients:\n- 3 tortillas\nSteps:\n1. Fill them.\n\n---\n### 2. Porridge - 400 kcal, 20 g protein\nIngredients:\n- 50 g oats\nSteps:\n1. Heat it.');
  eq(r.map(x => [x.name, x.kcal, x.protein, x.when, x.steps.length, x.art]), [['Beef tacos', 640, 45, ['lunch', 'dinner'], 1, 'wraps'], ['Porridge', 400, 20, ['breakfast'], 1, 'jar']]);
});
test('no section names, only lists', () => {
  const [r] = read('Cheese omelette\n\n- 3 eggs\n- 30 g cheese\n\n1. Whisk the eggs.\n2. Fry them.');
  eq([r.name, r.need.length, r.steps.length, r.kcal], ['Cheese omelette', 2, 2, 0]);
});
test('calories beside each ingredient do not become the total', () => {
  const [r] = read('## Eggs on rice\nIngredients\n- 3 eggs (210 kcal, 18 g protein)\n- 80 g rice (280 kcal)\nSteps\n1. Cook.\n\nTotal: 490 kcal, 24 g protein');
  eq([r.kcal, r.protein, r.need.length, r.note], [490, 24, 2, '']);
});
test('bold calories are not the name', () => {
  eq(read('## Chicken curry\n**About 700 kcal, 50 g protein**\n### Ingredients\n- rice\n### Steps\n1. Cook.').map(r => [r.name, r.kcal]), [['Chicken curry', 700]]);
  eq(read('**Chicken curry**\n*Calories: 700 kcal*\n\n**Ingredients:**\n- rice\n\n**Steps:**\n1. Cook.').map(r => [r.name, r.kcal]), [['Chicken curry', 700]]);
});
test('the drawing follows the name', () => {
  eq(['Chicken pizza', 'Pizza toast', 'Tomato soup'].map(n => read(n + '\nIngredients\n- 1 egg\nSteps\n1. Cook.')[0].art), ['pizza', 'pizza', 'pot']);
});
test('text without a recipe', () => { eq(read('Thanks, that sounds good!'), []); eq(read(''), []); });
