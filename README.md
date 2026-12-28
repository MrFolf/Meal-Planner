# Home-cooked meals

**[Open the app](https://mrfolf.github.io/Meal-Planner/)**

It can be installed on a phone or a computer, and opens without internet after the first visit. Or open `index.html` in a browser. It shows every meal with its calories, protein, ingredients and cooking steps.

| File | What it holds |
|---|---|
| `meals.js` | The original meals |
| `art.js` | The drawings |
| `foods.js` | What foods hold per 100 g, from the USDA nutrient database (release 28), and typical weights of a piece, slice, tablespoon or tin |
| `calc.js` | Works out calories, protein, carbs and fat from the ingredients. `calc.test.js` has its tests |
| `paste.js` | Turns pasted text into recipes. `paste.test.js` has its tests: run `node --test` |
| `me.js` | The profile and the settings: name, picture, weekly goal, themes, accents. `me.test.js` has its tests |
| `app.js` | Search, the recipe, ticks, favorites, and adding or changing meals |
| `sw.js`, `manifest.webmanifest`, `icon-*.png` | What the website needs to be installed and to open without internet |
| `style.css` | The look, based on Little Library |
| `fonts/` | Literata and Hanken Grotesk, with their licenses |

To add a meal, press **Add a meal** and paste a recipe as text, such as an answer from Claude. The whole answer can go in, also with several recipes. **Open files** takes text files with recipes.

Claude can also write a link that opens the app with recipes ready to add: the address of the app, `#add=`, and the recipes as encoded text. **Copy instructions for Claude** in the same window copies the text that teaches it to. On an Android phone with the app installed, text can be sent to it from the Share menu.

Calories, protein, carbs and fat are worked out from the ingredients. Numbers typed by hand, or given in the pasted recipe, stay. For an exact product, write its label in the ingredient: `250 g yogurt (per 100 g: 63 kcal, 10 g protein, 4 g carbs, 0.2 g fat)`.

There is nothing to build. Meals you add or change, your profile and your settings are stored in the browser you use, not in these files. **Back up or restore** in the settings moves them to another device.
