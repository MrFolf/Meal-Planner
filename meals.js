/* The meals that come with the app. To change one for good, edit it here.
   when: breakfast, lunch, dinner. art: a drawing from art.js. Weights are raw or dry, for one portion.
   kcal, protein, carbs and fat are what calc.js works out from need. calc.test.js checks that they still match. */
const MEALS = [
  { id: 'egg-cheese-toast', name: 'Soft scrambled egg and cheese toast', when: ['breakfast'], kcal: 445, protein: 28, carbs: 30, fat: 22, art: 'toast',
    need: ['3 eggs', '2 slices of bread', '1 slice of American cheese', 'Salt and pepper'],
    steps: [
      'Toast the bread and put it on a plate.',
      'Crack the eggs into a bowl, add salt and pepper, and whisk with a fork.',
      'Pour the eggs into a non-stick pan on low heat. Stir slowly for 2 to 3 minutes.',
      'Take the pan off the heat while the eggs are still glossy and a bit loose.',
      'Tear the cheese into the eggs, stir until it melts, and spoon everything onto the toast.'],
    note: 'Soft eggs carry a small salmonella risk, so use fresh ones with clean, uncracked shells.' },
  { id: 'overnight-oats', name: 'Overnight yogurt oats', when: ['breakfast'], kcal: 490, protein: 37, carbs: 67, fat: 7, art: 'jar',
    need: ['50 g oats', '250 g high-protein yogurt', '100 ml milk', '1 banana'],
    steps: [
      'In the evening, put the oats, yogurt and milk in a jar or a bowl with a lid.',
      'Stir well, close it and leave it in the fridge overnight.',
      'In the morning, stir again and slice the banana on top. Add a splash of milk if it is too thick.'],
    note: 'Make it the night before.' },
  { id: 'tuna-salad', name: 'Tuna salad', when: ['lunch'], kcal: 270, protein: 33, carbs: 2, fat: 14, art: 'salad',
    need: ['1 tin of tuna in oil (160 g)', 'Lettuce', '20 g light mayo', 'Salt, pepper and any spices you like'],
    steps: [
      'Open the tin and drain off all the oil.',
      'Put the tuna in a bowl and mix in the mayo, salt, pepper and spices.',
      'Tear the lettuce into a bowl and put the tuna on top.'],
    note: 'This one is light, so add fruit or yogurt for a bigger meal.' },
  { id: 'pesto-chicken-pasta', name: 'Pesto chicken pasta', when: ['lunch', 'dinner'], kcal: 655, protein: 53, carbs: 65, fat: 17, art: 'pasta',
    need: ['90 g pasta', '180 g chicken breast', '25 g pesto (any kind except pistachio)', 'Salt, pepper and garlic powder'],
    steps: [
      'Season the chicken with salt, pepper and garlic powder. Air fry at 190°C for 14 to 18 minutes, turning it halfway, until it reaches 74°C inside.',
      'Meanwhile, boil the pasta in salted water for the time on the packet.',
      'Save a few spoonfuls of the pasta water, then drain the pasta and put it back in the pot, off the heat.',
      'Stir in the pesto and a splash of the saved water until the pasta is coated.',
      'Slice the chicken and mix it in.'],
    note: '' },
  { id: 'chicken-wraps', name: 'Chicken wraps', when: ['lunch', 'dinner'], kcal: 785, protein: 64, carbs: 59, fat: 29, art: 'wraps',
    need: ['2 wraps', '200 g chicken breast', '2 slices of American cheese', 'Lettuce', 'Salsa', '50 g plain yogurt', 'Garlic powder, paprika and salt'],
    steps: [
      'Season the chicken with paprika, garlic powder and salt. Air fry at 190°C for 14 to 18 minutes, turning it halfway, until it reaches 74°C inside.',
      'In a small bowl, mix the yogurt with a pinch of garlic powder, paprika and salt. Use unflavoured yogurt here, not a sweet one.',
      'Warm the wraps for a few seconds in a dry pan.',
      'Slice the chicken. On each wrap, put 1 slice of cheese, then half the chicken, lettuce, salsa and yogurt sauce.',
      'Fold in the sides and roll it up. For a crispy outside, toast it in the dry pan for a minute on each side.'],
    note: 'The calories and protein are for both wraps.' },
  { id: 'cheesy-beef-rice', name: 'Cheesy beef rice', when: ['lunch', 'dinner'], kcal: 670, protein: 50, carbs: 75, fat: 16, art: 'rice',
    need: ['80 g rice', '180 g lean beef mince (5% fat)', '150 g tomato passata', '1 slice of American cheese', 'Chilli powder, paprika, garlic powder and salt'],
    steps: [
      'Rinse the rice and cook it for the time on the packet.',
      'Meanwhile, put the mince in a hot non-stick pan. Break it up and cook for 5 to 7 minutes, until no pink is left.',
      'Add the spices and salt to the mince and stir for 30 seconds.',
      'Pour in the passata and simmer for about 5 minutes, until thick.',
      'Turn off the heat, stir in the cheese until it melts, and spoon it over the rice.'],
    note: '' },
  { id: 'burger-and-fries', name: 'Burger and fries', when: ['dinner'], kcal: 805, protein: 61, carbs: 72, fat: 27, art: 'burger',
    need: ['200 g lean beef mince', '1 burger bun', '2 slices of American cheese', 'Lettuce and tomato', '20 g light burger sauce', '250 g potatoes', 'Salt, pepper and paprika'],
    steps: [
      'Cut the potatoes into fries, pat them dry, and season with salt and paprika.',
      'Air fry them at 200°C for about 20 minutes, shaking them halfway.',
      'Meanwhile, shape the mince into 2 thin patties and season the outside with salt and pepper.',
      'When the fries have about 8 minutes left, cook the patties in a hot non-stick pan for 3 to 4 minutes a side, until they reach 71°C inside. Put a slice of cheese on each for the last minute.',
      'Toast the bun. Spread the sauce on the bottom half, then add lettuce, tomato, both patties and the top.'],
    note: 'The fries are optional. Without them, the meal is about 610 kcal.' },
];
