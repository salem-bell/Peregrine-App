/**
 * Peregrine Coffee Roasters · Certification Tests (Level I, Level II, Lead)
 * Updated Dec 2, 2026: the espresso spec (dose, time, yield) is read from the app's "Espresso" recipe too.
 * Updated Nov 20, 2026. Recipe questions now read the live "Recipes" tab in the
 * Peregrine Team app sheet (RECIPE_SOURCE below), so when a recipe changes in the
 * app, the test changes with it. Questions without a recipe behind them (shift
 * tasks, cleaning, side work, drawer, espresso and drip specs) are fixed below.
 * Paste this whole file into Code.gs (Extensions → Apps Script from the results Sheet).
 *
 * Levels I and II: multiple choice, graded here on Google's server. The FIRST option
 * of every question is the correct one; options are shuffled before they are sent,
 * so the answer key never reaches the barista's screen.
 * A question with a 4th part ({ r: ..., a: ... }) is LINKED: its right answer is
 * built from the Recipes tab each time, and its listed options become the wrong
 * answers (the old right answer included, if the recipe has changed). If a linked
 * recipe can't be found or read, the question falls back to its listed options and
 * a warning goes to Apps Script › Executions.
 * Lead (Level III): written answers, saved to the Sheet for the Manager to score
 * with 13K Scoring Rubric. Only reachable with ?level=3 on the link.
 * Coffee Knowledge (Level II and up): fixed questions below, plus questions built
 * from the "Coffee Lineup" tab. Reachable with ?level=coffee on the link.
 *
 * STUDY GUIDES (Study_Basics.gs, Study_Lead.gs, Study_L4a.gs, Study_L4b.gs): every test
 * has a study guide, and the portal opens on it. Nobody but a Manager can start a test
 * until they've read every section of its guide and answered its chapter checks once.
 * Progress is saved on the "Study Progress" tab of this sheet (made automatically).
 * To let someone skip a guide, put their name in that tab with a date under Completed.
 */

var TESTS = {
 "1": {
  "title": "Barista Level I",
  "pass": 12,
  "q": [
   ["Coffee knowledge", "A coffee \"bean\" is actually:", [
     "Seed of a cherry", "Legume, like a bean", "Nut of the coffee tree", "Dried flower bud"]],
   ["Coffee knowledge", "Same dose of light roast and dark roast. Which has more caffeine?", [
     "About the same", "Dark roast, by a lot", "Light roast, by a lot", "Depends on the milk"]],
   ["Coffee knowledge", "Arabica coffee is native to:", [
     "Ethiopia", "Yemen", "Brazil", "Colombia"]],
   ["Coffee knowledge", "Which species has roughly twice the caffeine of Arabica?", [
     "Robusta", "Liberica", "Geisha", "Bourbon"]],
   ["Coffee knowledge", "Washed vs. natural process:", [
     "Washed: fruit off before drying, clean · Natural: dried in the cherry, fruity",
     "Washed: dried in the cherry, fruity · Natural: fruit off before drying, clean",
     "Washed: fruit off before drying, fruity · Natural: dried in the cherry, clean",
     "Washed: rinsed after roasting, clean · Natural: never rinsed, fruity"]],
   ["Coffee knowledge", "About how much pressure does an espresso machine brew at?", [
     "9 bar", "1 bar", "3 bar", "15 bar"]],
   ["Coffee knowledge", "French press · Curtis batch brew · espresso are:", [
     "Immersion · Percolation · Pressure",
     "Percolation · Immersion · Pressure",
     "Immersion · Pressure · Percolation",
     "Pressure · Percolation · Immersion"]],
   ["On bar", "Drip coffee: grind setting and portion per batch:", [
     "9.5 · 135g", "11 · 135g", "9.5 · 150g", "11 · 150g"]],
   ["On bar", "Espresso recipe (house and single origin):", [
     "18g · 26–30 sec · 1.5oz", "17.5g · 20–24 sec · 1.5oz", "18g · 20–24 sec · 1.5oz", "17.5g · 26–30 sec · 1.5oz"],
    { r: 'Espresso', a: function (g) { var e = espFrom_(g); return e.dose + 'g · ' + e.time + ' sec · ' + e.yield; } }],
   ["On bar", "A shot runs in 14 seconds and tastes sour. What's happening and what do you do?", [
     "Running fast; check the dose, then grind finer",
     "Running fast; check the dose, then grind coarser",
     "Running slow; check the dose, then grind finer",
     "Running slow; check the dose, then grind coarser"]],
   ["On bar", "Milk temperature for a latte:", [
     "145–155F", "120–130F", "130–140F", "160–170F"],
    { r: 'Latte', a: function (g) { return g('Latte', /\((\d+–\d+F)\)/); } }],
   ["On bar", "Syrup in a hot brown sugar latte and a hot vanilla latte:", [
     "Brown sugar 40g · Vanilla 32g", "Brown sugar 32g · Vanilla 32g", "Brown sugar 40g · Vanilla 40g", "Brown sugar 32g · Vanilla 40g"],
    { r: 'Brown Sugar Latte, Vanilla Latte', a: function (g) {
      return 'Brown sugar ' + g('Brown Sugar Latte', /(\d+)g brown sugar/i) + 'g · Vanilla ' + g('Vanilla Latte', /(\d+)g vanilla/i) + 'g'; } }],
   ["On bar", "Hot black tea and hot green tea:", [
     "Black: kettle water, 4 min · Green: Curtis water, 3 min",
     "Black: Curtis water, 4 min · Green: kettle water, 3 min",
     "Black: kettle water, 3 min · Green: Curtis water, 4 min",
     "Black: Curtis water, 3 min · Green: kettle water, 4 min"],
    { r: 'Hot Tea (Black…), Hot Tea (Jasmine…)', a: function (g) {
      var b = 'Hot Tea (Black', gr = 'Hot Tea (Jasmine';
      return 'Black: ' + g(b, /from the (kettle|Curtis)/i) + ' water, ' + g(b, /Steep (\d+) min/i, 'steps') + ' min · Green: ' +
        g(gr, /from the (kettle|Curtis)/i) + ' water, ' + g(gr, /Steep (\d+) min/i, 'steps') + ' min'; } }],
   ["On bar", "Steamers and hot chocolates are steamed to:", [
     "120–130F, kid temp", "130–140F, kid temp", "145–155F, latte temp", "110–120F, kid temp"],
    { r: 'Steamer', a: function (g) { return g('Steamer', /(\d+–\d+F)/, 'notes') + ', kid temp'; } }],
   ["Hospitality", "The 5ft/10ft rule:", [
     "10ft: acknowledge them · 5ft: smile, say hello, invite in",
     "10ft: smile, say hello, invite in · 5ft: acknowledge them",
     "10ft: ask what brought them in · 5ft: take the order",
     "10ft: wave them up · 5ft: recommend a best seller"]]
  ]
 },
 "2": {
  "title": "Barista Level II",
  "pass": 24,
  "q": [
   ["Drink builds", "A shot with an 18g dose hits 1.5oz in 23 seconds and tastes sour and thin. What do you do?", [
     "Check the dose, then grind finer", "Nothing; that time is in range", "Check the dose, then grind coarser", "Pull a longer yield"],
    { r: 'Espresso',
      p: function (g) { var e = espFrom_(g); return 'A shot with ' + (/^(8|11|18)(\D|$)/.test(e.dose) ? 'an ' : 'a ') + e.dose + 'g dose hits ' + e.yield + ' in ' + e.fastEx + ' seconds and tastes sour and thin. What do you do?'; },
      a: function (g) { espFrom_(g); return 'Check the dose, then grind finer'; } }],
   ["Drink builds", "For here, which of these drinks is served with sparkling water?", [
     "Cortado", "Cappuccino", "Latte", "Americano"]],
   ["Drink builds", "Syrup in a flavored cappuccino:", [
     "12g", "10g", "15g", "20g"],
    { r: 'Cappuccino', a: function (g) { return g('Cappuccino', /(\d+)g syrup/i, 'notes') + 'g'; } }],
   ["Drink builds", "Cortado build:", [
     "4oz · 2oz milk · ~130F", "4oz · 2oz milk · 130–140F", "6oz · 4oz milk · ~130F", "6oz · 4oz milk · 130–140F"],
    { r: 'Cortado', a: function (g) {
      return g('Cortado', /([\d.]+oz)/, 'size') + ' · ' + g('Cortado', /([\d.]+oz) steamed milk/i) + ' milk · ' + g('Cortado', /\(([^)]*F)\)/); } }],
   ["Drink builds", "Café au lait:", [
     "⅔ brewed coffee, steamed milk to fill", "⅓ brewed coffee, steamed milk to fill", "⅔ espresso, steamed milk to fill", "⅓ espresso, steamed milk to fill"],
    { r: 'Café au Lait', a: function (g) { return g('Café au Lait', /^(\S+) brewed coffee/im) + ' brewed coffee, steamed milk to fill'; } }],
   ["Drink builds", "8oz hot chocolate build:", [
     "15g mocha + 5g vanilla", "15g mocha + 8g vanilla", "20g mocha + 5g vanilla", "20g mocha + 8g vanilla"],
    { r: 'Hot Chocolate', a: function (g) {
      return g('Hot Chocolate', /8oz:[\s\S]*?(\d+)g mocha/i) + 'g mocha + ' + g('Hot Chocolate', /8oz:[\s\S]*?(\d+)g vanilla/i) + 'g vanilla'; } }],
   ["Drink builds", "Syrup in an 8oz vs. a 12oz steamer:", [
     "20g / 25g", "15g / 20g", "25g / 32g", "20g / 32g"],
    { r: 'Steamer', a: function (g) { return g('Steamer', /8oz:\s*(\d+)g/i) + 'g / ' + g('Steamer', /12oz:\s*(\d+)g/i) + 'g'; } }],
   ["Drink builds", "Caramel Macchiato build:", [
     "25g caramel + 20g vanilla", "20g caramel + 25g vanilla", "25g caramel + 15g vanilla", "40g caramel + 10g vanilla"],
    { r: 'Caramel Macchiato', a: function (g) {
      return g('Caramel Macchiato', /(\d+)g caramel/i) + 'g caramel + ' + g('Caramel Macchiato', /(\d+)g vanilla/i) + 'g vanilla'; } }],
   ["Drink builds", "Maple Orange Cinnamon latte build:", [
     "40g maple + 2 drops orange + cinnamon", "32g maple + 2 drops orange + cinnamon", "40g maple + 3 drops orange + cinnamon", "32g maple + 3 drops orange + cinnamon"],
    { r: 'Maple Orange Cinnamon Latte', a: function (g) {
      var n = 'Maple Orange Cinnamon Latte';
      return g(n, /(\d+)g maple/i) + 'g maple + ' + g(n, /(\d+ drops?) orange/i) + ' orange + cinnamon'; } }],
   ["Drink builds", "Hot London Fog build:", [
     "⅔ cold Earl Grey · ⅓ half & half · 20g lavender + 20g vanilla",
     "⅔ cold Earl Grey · ⅓ whole milk · 20g lavender + 20g vanilla",
     "⅓ cold Earl Grey · ⅔ half & half · 20g lavender + 20g vanilla",
     "⅔ cold Earl Grey · ⅓ half & half · 32g lavender + 10g vanilla"],
    { r: 'London Fog', a: function (g) {
      var n = 'London Fog';
      return g(n, /^(\S+ cold Earl Grey)$/im) + ' · ' + g(n, /^(\S+ half & half)$/im) + ' · ' +
        g(n, /(\d+)g lavender/i) + 'g lavender + ' + g(n, /(\d+)g vanilla/i) + 'g vanilla'; } }],
   ["Drink builds", "The two drinks that use blue spirulina:", [
     "Blue Coconut Lemonade · Coconut Cream Soda", "Blue Coconut Lemonade · Matcha Lemonade", "Lavender Lemonade · Coconut Cream Soda", "Lavender Lemonade · Matcha Lemonade"],
    { r: 'any recipe with spirulina',
      p: function (g) { var n = g.find(/spirulina/i, 'Drink').length; return n === 2 ? 'The two drinks that use blue spirulina:' : 'The ' + n + ' drinks that use blue spirulina:'; },
      a: function (g) { var f = g.find(/spirulina/i, 'Drink'); if (f.length < 1) throw new Error('No drink uses spirulina'); return f.join(' · '); } }],
   ["Drink builds", "Colorado Sunrise build:", [
     "⅔ cup ice + 60g strawberry, Mango Black tea, shaken", "⅔ cup ice + 60g strawberry, Black tea, shaken",
     "⅔ cup ice + 80g strawberry, Mango Black tea, shaken", "⅔ cup ice + 80g strawberry, Black tea, shaken"],
    { r: 'Colorado Sunrise', a: function (g) {
      var n = 'Colorado Sunrise';
      return g(n, /Fill the cup (\S+) with ice/i, 'steps') + ' cup ice + ' + g(n, /(\d+)g strawberry/i) + 'g strawberry, ' +
        g(n, /^(.+?) iced tea/im) + ' tea, shaken'; } }],
   ["Drink builds", "Hot chai build:", [
     "⅔ chai concentrate · ⅓ milk · steamed with extra air · +Spice = 3 shakes",
     "⅓ chai concentrate · ⅔ milk · steamed with extra air · +Spice = 3 shakes",
     "⅔ chai concentrate · ⅓ milk · steamed with no extra air · +Spice = 3 shakes",
     "⅔ chai concentrate · ⅓ milk · steamed with extra air · +Spice = 1 shake"],
    { r: 'Chai', a: function (g) {
      var s = g('Chai', /(\d+) shakes?/i, 'notes');
      return g('Chai', /^(\S+) chai concentrate/im) + ' chai concentrate · ' + g('Chai', /^(\S+) milk/im) + ' milk · steamed with extra air · +Spice = ' +
        s + (s === '1' ? ' shake' : ' shakes'); } }],
   ["Brew bar", "Origami pour-over recipe:", [
     "25g coffee · 400g water (1:16) · 197F · 3:00–4:00",
     "25g coffee · 400g water (1:16) · 204F · 3:00–4:00",
     "22g coffee · 400g water (1:18) · 204F · 2:30–3:30",
     "25g coffee · 400g water (1:16) · 212F · 2:30–3:30"],
    { r: 'Origami Pour-Over', a: function (g) {
      var n = 'Origami Pour-Over', t = g.m(n, /between (\d:\d\d) and (\d:\d\d)/i, 'steps');
      return g(n, /(\d+)g coffee/i) + 'g coffee · ' + g(n, /(\d+)g water/i) + 'g water (' + g(n, /\((1:\d+)\)/, 'size') + ') · ' +
        g(n, /at (\d+F)/i) + ' · ' + t[1] + '–' + t[2]; } }],
   ["Brew bar", "An Origami pour-over finishes at 2:40 and tastes sour and thin. What do you change?", [
     "Grind finer; keep dose, water and pours the same",
     "Grind coarser; keep dose, water and pours the same",
     "Use more coffee; keep grind, water and pours the same",
     "Pour slower; keep dose, grind and water the same"]],
   ["Prep", "Chai concentrate: when does the black tea go in?", [
     "After the heat is off; steep 15 min", "After the heat is off; steep 30 min", "At the boil; simmer for 15 min", "At the start; simmer for 30 min"],
    { r: 'Chai Concentrate', a: function (g) { return 'After the heat is off; steep ' + g('Chai Concentrate', /black tea and steep (\d+) min/i, 'steps') + ' min'; } }],
   ["Prep", "Chai sweeteners added while hot:", [
     "975g brown sugar · 255g honey · 150g vanilla", "975g brown sugar · 150g honey · 255g vanilla",
     "650g brown sugar · 170g honey · 100g vanilla", "975g white sugar · 255g honey · 150g vanilla"],
    { r: 'Chai Concentrate', a: function (g) {
      var n = 'Chai Concentrate';
      return g(n, /([\d,]+)g brown sugar/i) + 'g brown sugar · ' + g(n, /([\d,]+)g honey/i) + 'g honey · ' + g(n, /([\d,]+)g vanilla/i) + 'g vanilla'; } }],
   ["Prep", "Caramel syrup is cooked:", [
     "220–260F, until reduced by about half", "220–260F, until reduced by about a third", "260–300F, until reduced by about half", "260–300F, until reduced by about a third"],
    { r: 'Caramel Syrup (Dulce de Leche)', a: function (g) {
      var n = 'Caramel Syrup';
      return g(n, /(\d+–\d+F)/, 'steps') + ', until reduced by about ' + g(n, /reduces to about (a third|a quarter|half|\w+)/i, 'steps'); } }],
   ["Prep", "Cold brew:", [
     "1,900g hot · 17,000g cold · setting 11 · 4 hrs", "1,900g hot · 17,000g cold · setting 11 · 12 hrs",
     "1,900g hot · 17,000g cold · setting 9.5 · 4 hrs", "1,900g hot · 17,000g cold · setting 9.5 · 12 hrs"],
    { r: 'Cold Brew (Prep)', a: function (g) {
      var n = 'Prep:Cold Brew';
      return g(n, /([\d,]+)g hot water/i) + 'g hot · ' + g(n, /([\d,]+)g cold water/i) + 'g cold · setting ' + g(n, /setting ([\d.]+)/i, 'steps') +
        ' · ' + g(n, /Brew (\d+) hours?/i, 'steps') + ' hrs'; } }],
   ["Prep", "Simple syrup (½ gal) uses 1,300g sugar and:", [
     "1,050g warm water", "550g warm + 500g cold", "1,300g warm water", "800g warm + 250g cold"],
    { r: 'Simple Syrup',
      p: function (g) { return 'Simple syrup (½ gal) uses ' + g('Simple Syrup', /([\d,]+)g white sugar/i) + 'g sugar and:'; },
      a: function (g) {
        var w = g('Simple Syrup', /([\d,]+)g warm water/i), c = g.has('Simple Syrup', /([\d,]+)g cold water/i) ? g('Simple Syrup', /([\d,]+)g cold water/i) : '';
        return c ? w + 'g warm + ' + c + 'g cold' : w + 'g warm water'; } }],
   ["Prep", "Mocha syrup is 680g white sugar, 680g brown sugar and 25g vanilla, plus:", [
     "800g water · 300g cocoa", "800g water · 250g cocoa", "900g water · 300g cocoa", "900g water · 250g cocoa"],
    { r: 'Mocha Syrup',
      p: function (g) { var n = 'Mocha Syrup';
        return 'Mocha syrup is ' + g(n, /([\d,]+)g white sugar/i) + 'g white sugar, ' + g(n, /([\d,]+)g brown sugar/i) + 'g brown sugar and ' + g(n, /([\d,]+)g vanilla/i) + 'g vanilla, plus:'; },
      a: function (g) { return g('Mocha Syrup', /([\d,]+)g water/i) + 'g water · ' + g('Mocha Syrup', /([\d,]+)g cocoa/i) + 'g cocoa'; } }],
   ["Prep", "Iced tea steep: Mango Black / Black, then Earl Grey:", [
     "6 min · 5 min", "5 min · 6 min", "6 min · 4 min", "5 min · 5 min"]],
   ["Prep", "Batched matcha:", [
     "30g matcha · 150g warm · 275g cold", "30g matcha · 275g warm · 150g cold", "25g matcha · 150g warm · 275g cold", "30g matcha · 150g warm · 300g cold"],
    { r: 'Batched Matcha', a: function (g) {
      var n = 'Batched Matcha';
      return g(n, /(\d+)g matcha/i) + 'g matcha · ' + g(n, /(\d+)g warm/i) + 'g warm · ' + g(n, /(\d+)g cold/i) + 'g cold'; } }],
   ["Shift tasks", "Which is NOT an opening-shift task?", [
     "Dump the matcha", "Clean the front door glass", "Refill single-origin canisters", "Check in with the next shift"]],
   ["Shift tasks", "By what time should the mid start the Cafiza cycle on the empty drip carafe?", [
     "1:00pm", "11:00am", "12:00pm", "2:00pm"]],
   ["Shift tasks", "Weekday closer: when do groups get cleaned, and how many? Sunday start?", [
     "5:00pm · 2 of 3 groups · Sunday 2:00pm", "4:30pm · all 3 groups · Sunday 2:00pm", "4:30pm · 2 of 3 groups · Sunday 1:00pm", "5:00pm · all 3 groups · Sunday 1:00pm"]],
   ["Machine cleaning", "Grouphead backflush:", [
     "1g Cafiza · 10 on / 10 off ×5, then blank ×5", "1g Cafiza · 20 on / 10 off ×5, then blank ×5",
     "2g Cafiza · 10 on / 10 off ×5, then blank ×5", "1g Cafiza · 10 on / 10 off ×3, then blank ×3"]],
   ["Machine cleaning", "Steam wand Rinza clean:", [
     "1 tablet · ~10oz water · steam 30–60 sec · soak 1–2 min", "1 tablet · ~10oz water · steam 30–60 sec · soak 5 min",
     "2 tablets · ~10oz water · steam 30–60 sec · soak 1–2 min", "2 tablets · ~10oz water · steam 30–60 sec · soak 5 min"]],
   ["Weekly side work", "Grinder deep clean · steam wand descale · storage room fridges:", [
     "Wednesday · Sunday · Tuesday", "Wednesday · Thursday · Tuesday", "Thursday · Sunday · Tuesday", "Thursday · Wednesday · Tuesday"]],
   ["Drawer", "After a recount, the drawer is still $4 short at close. What do you do?", [
     "Attach a note: amount, date, shift, cashier",
     "Notify the Manager the same day, no note",
     "Cover it with cash tips so it comes out even",
     "Nothing; under $5 doesn't need writing down"]]
  ]
 },
 "3": {
  "title": "Lead (Level III)",
  "written": true,
  "q": [
   ["Supervision & judgment", "During a rush, you notice a barista running undialed espresso shots to save time. What do you do in the moment, and what do you address after the rush?"],
   ["Supervision & judgment", "A teammate seems to be having a rough day: short with guests, slower than usual, visibly stressed. How do you handle it during the shift?"],
   ["Supervision & judgment", "Two baristas are in a visible disagreement during a shift (not a safety issue, just tension). What's your first move, and your next move if it doesn't resolve?"],
   ["Supervision & judgment", "You're mid-shift and short-staffed because someone called out. Walk through your first three decisions."],
   ["Supervision & judgment", "A trainee makes the same mistake for the second time this week after you corrected them the first time. What do you do?"],
   ["Supervision & judgment", "What's the difference between something you handle completely on your own and something you flag to the Manager, even if you already resolved it?"],
   ["Supervision & judgment", "A guest complains that a barista was rude to them, but you didn't see it. How do you handle it in the moment, and what do you do afterward?"],
   ["Training & onboarding", "Beyond \"they've been here X weeks,\" what tells you a barista is ready to sit for the Level II test?"],
   ["Training & onboarding", "A trainee's latte milk is clearly over-textured and too hot. How do you correct it in the moment, and what would you flag for later coaching?"],
   ["Training & onboarding", "A barista has passed the Level II and Coffee Knowledge tests in the portal. What do you look for before you acknowledge their proficiency, and what does that acknowledgment mean for your responsibility?"],
   ["Training & onboarding", "A new hire is still struggling with the backflush and machine clean after a full week. What's your plan?"],
   ["Quality control", "Describe what an over-extracted espresso shot looks and tastes like, and what you'd check first to fix it."],
   ["Quality control", "Mid-shift, the drip coffee tastes weak and watery. What do you check, in order?"],
   ["Quality control", "A barista hands out a latte that's technically in spec but sloppy in presentation. Do you let it go? Why or why not?"],
   ["Quality control", "How do you decide when a drink should be remade before the guest has to ask?"],
   ["Cash handling & POS", "At close, the drawer is $8 short. What do you do?"],
   ["Cash handling & POS", "The drawer is $2 over. Does this go to the Manager right away? Why or why not?"],
   ["Cash handling & POS", "A barista voids a transaction and you're not sure why. How do you check it?"],
   ["Cash handling & POS", "A guest's card is declined but they insist they paid and want their drink. What do you do?"],
   ["Scheduling & communication", "Two baristas want to swap upcoming shifts. What's your role in approving it?"],
   ["Scheduling & communication", "A barista calls out sick 90 minutes before their shift. Walk through what you do."],
   ["Culture & guest recovery", "You give a guest the wrong drink and don't realize until they're at the door. What do you do?"],
   ["Culture & guest recovery", "A regular is upset about a price increase and vents to you at the counter. How do you handle it within your guest-recovery authority?"],
   ["Process development", "The closing checklist is missing a step that has caused problems twice this month. What do you do?"],
   ["Scheduling rules", "It's Sunday afternoon. The only barista available to close with you is Level I, and you need to leave at 2pm. What do you do?"]
  ]
 }
};

/* ------------------------------------------------------------------------------
 * COFFEE KNOWLEDGE TEST
 * To update for a new release, edit only the "Coffee Lineup" tab:
 *   Active   = checked while the coffee is on the menu
 *   Featured = checked to also ask the producer's name
 * Each active coffee gets one question, rotating down the tab: tasting notes,
 * then origin, then process. Wrong answers come from the other active coffees.
 * The fixed questions below rarely need changing. FIRST option = correct answer.
 * Don't edit the Lineup while someone is mid-test; their answers could be
 * graded against the new list.
 * ---------------------------------------------------------------------------- */
var COFFEE = {
  key: 'coffee',
  title: 'Coffee Knowledge',
  passPct: 0.8,
  lineupTab: 'Coffee Lineup',
  fixed: [
    ["Processing", "Honey process means:", [
      "Skin removed, some sticky fruit left on while drying",
      "Whole cherry dried with the seed inside",
      "Fruit removed, seeds fermented in water, then dried",
      "Honey added to the fermentation tank"]],
    ["Processing", "Compared with washed coffees, naturals tend to taste:", [
      "Fruitier, with a heavier body",
      "Cleaner, with brighter acidity",
      "Earthier, with lower sweetness",
      "The same; process doesn't change flavor"]],
    ["Origins", "A guest wants something bright, fruity and tea-like. Which origin region is the best place to start?", [
      "East Africa",
      "Brazil",
      "Asia",
      "Central America"]],
    ["Origins", "Higher-elevation farms tend to produce coffee that is:", [
      "Denser, sweeter and more acidic, because cherries ripen slowly",
      "Lower in acidity, because the air is thinner",
      "Higher in caffeine, because of stronger sun",
      "More bitter, because cherries ripen faster"]],
    ["Reading a coffee", "Single origin vs. blend:", [
      "Single origin: one farm, station or co-op · Blend: coffees from more than one origin",
      "Single origin: one roast level · Blend: several roast levels",
      "Single origin: one variety · Blend: several varieties from one farm",
      "Single origin: one country · Blend: always includes Brazil"]],
    ["Reading a coffee", "A bag lists a growers' association of 300 smallholders, an exporter and an importer. Who counts as the producer?", [
      "The growers' association",
      "The exporter",
      "The importer",
      "Whichever company's name is largest on the bag"]],
    ["Reading a coffee", "A washing station is:", [
      "A mill that buys cherry from nearby farmers and processes it",
      "A farm that grows only washed coffee",
      "The importer's warehouse where green coffee is cleaned",
      "The roastery's area for rinsing equipment"]],
    ["With guests", "A guest wants the least acidic coffee we have. The best place to start is:", [
      "A Brazil-based blend",
      "A washed Ethiopian",
      "A light-roasted Kenyan",
      "Any natural-process single origin"]]
  ],
  // Used only when the lineup doesn't have enough different processes for wrong answers.
  processPad: ["Washed", "Natural", "Honey", "Semi-washed", "Anaerobic natural"]
};

function norm_(v) { return String(v == null ? '' : v).trim().toLowerCase(); }
function isOn_(v) { return v === true || /^(true|yes|y|x|1)$/i.test(String(v).trim()); }
function countries_(c) { return norm_(c.country).split(/\s*(?:,|&|\band\b)\s*/).filter(String); }

function lineup_() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(COFFEE.lineupTab);
  if (!sh) throw new Error('Missing the "' + COFFEE.lineupTab + '" tab.');
  var rows = sh.getDataRange().getValues().slice(1);
  return rows.filter(function (r) { return isOn_(r[0]) && String(r[2]).trim(); }).map(function (r) {
    return {
      featured: isOn_(r[1]), name: String(r[2]).trim(), type: String(r[3]).trim(),
      country: String(r[4]).trim(), origin: String(r[5]).trim(), producer: String(r[6]).trim(),
      process: String(r[7]).trim(), notes: String(r[8]).trim(),
      variety: String(r[9] || '').trim(), altitude: String(r[10] || '').trim(), harvest: String(r[11] || '').trim(),
      decaf: String(r[12] || '').trim(), why: String(r[13] || '').trim()
    };
  });
}

/** Picks 3 wrong answers for coffee i, starting with the next coffee down the tab. */
function wrong_(list, i, field, rule, strict) {
  var right = norm_(list[i][field]), out = [], seen = {};
  seen[right] = true;
  function tryAdd(v, c) {
    var k = norm_(v);
    if (!k || seen[k] || out.length >= 3) return;
    if (rule && !rule(k, c)) return;
    seen[k] = true; out.push(String(v).trim());
  }
  function pass() { for (var s = 1; s < list.length; s++) { var c = list[(i + s) % list.length]; tryAdd(c[field], c); } }
  pass();
  if (field === 'process') COFFEE.processPad.forEach(function (p) { tryAdd(p, null); });
  if (field === 'decaf') LEVEL4.decafPad.forEach(function (p) { tryAdd(p, null); });
  if (!strict) { rule = null; pass(); }
  if (out.length < 3) throw new Error('The Coffee Lineup needs at least 4 active coffees.');
  return out;
}

function buildCoffeeTest_() {
  var list = lineup_(), q = [];
  // ONE question per coffee, so no question can give away another. The kind
  // rotates down the tab; producer questions are only for Featured coffees.
  // Origin, process and producer questions name the coffee by its tasting
  // notes, because names like "Nestor's ..." or "Ethiopia: ..." give the answer away.
  function ref(c) { return 'the coffee with notes of ' + c.notes; }
  var kinds = ['notes', 'flavor', 'origin', 'process', 'producer'];
  list.forEach(function (c, i) {
    if (!c.notes) return;
    for (var t = 0; t < kinds.length; t++) {
      var kind = kinds[(i + t) % kinds.length], made = null;
      try {
        if (kind === 'notes') {
          made = ["Our coffees", "Which coffee lists these tasting notes: " + c.notes + "?", [c.name].concat(wrong_(list, i, 'name'))];
        } else if (kind === 'flavor') {
          made = ["Our coffees", "What are the tasting notes of " + c.name + "?", [c.notes].concat(wrong_(list, i, 'notes'))];
        } else if (kind === 'origin' && c.origin) {
          made = ["Our coffees", "Where is " + ref(c) + " from?", [c.origin].concat(wrong_(list, i, 'origin', apart_(c.origin)))];
        } else if (kind === 'process' && c.process) {
          made = ["Our coffees", "How was " + ref(c) + " processed?", [c.process].concat(wrong_(list, i, 'process', apart_(c.process)))];
        } else if (kind === 'producer' && c.featured && c.producer) {
          made = ["Our coffees", "Who produced " + ref(c) + "?", [c.producer].concat(wrong_(list, i, 'producer', apart_(c.producer)))];
        }
      } catch (err) { made = null; }
      if (made) { q.push(made); break; }
    }
  });
  q = mix_(fixedQs_('coffee', COFFEE.fixed).concat(q), list.map(function (c) { return c.name + c.notes; }).join('|'));
  return { title: COFFEE.title, pass: Math.ceil(q.length * COFFEE.passPct), q: q, dynamic: true };
}

/** Shuffles questions in an order fixed by the seed text, so the test someone
 *  is given and the test they're graded on always match. */
function mix_(arr, seedText) {
  var h = 2166136261;
  for (var k = 0; k < seedText.length; k++) { h ^= seedText.charCodeAt(k); h = Math.imul(h, 16777619); }
  var rnd = function () { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}

/* ------------------------------------------------------------------------------
 * LEVEL IV PHASE 1: IN-DEPTH COFFEE KNOWLEDGE (invitation only, ?level=4)
 * 40 hard general questions at about SCA Intermediate / Q Grader level.
 * lineupMax adds questions from the Coffee Lineup tab; it's 0 so the test is
 * about coffee in general. Raise it to mix some lineup questions back in.
 * 90% to pass. FIRST option = correct answer.
 * ---------------------------------------------------------------------------- */
var LEVEL4 = {
  key: '4',
  title: 'Level IV Coffee Knowledge',
  passPct: 0.9,
  lineupMax: 0,
  decafPad: ['Swiss Water', 'Sugarcane (ethyl acetate)', 'CO2', 'Methylene chloride'],
  fixed: [
    ["Green coffee & genetics", "Coffea arabica is:", [
      "Allotetraploid (44 chromosomes) and mostly self-pollinating",
      "Diploid (22 chromosomes) and self-incompatible",
      "Triploid (33 chromosomes) and sterile",
      "Diploid (22 chromosomes) and mostly self-pollinating"]],
    ["Green coffee & genetics", "Arabica arose from a natural cross between:", [
      "C. canephora and C. eugenioides",
      "C. liberica and C. canephora",
      "C. eugenioides and C. racemosa",
      "C. stenophylla and C. liberica"]],
    ["Green coffee & genetics", "The Bourbon variety takes its name from:", [
      "Île Bourbon (now Réunion), where the French planted seed from Yemen",
      "Bourbon County, Kentucky, where it was first catalogued",
      "The French royal family's estates in Martinique",
      "A Jamaican estate that first exported it"]],
    ["Green coffee & genetics", "Catimor and Sarchimor get their leaf rust resistance from:", [
      "The Timor Hybrid, a natural arabica × robusta cross",
      "Ethiopian landraces collected in the 1960s",
      "Laurina, a low-caffeine Bourbon mutation",
      "Mundo Novo, a Typica × Bourbon cross"]],
    ["Green coffee & genetics", "Coffee leaf rust is caused by:", [
      "Hemileia vastatrix",
      "Hypothenemus hampei",
      "Colletotrichum kahawae",
      "Fusarium xylarioides"]],
    ["Green coffee & genetics", "Green beans with small, round holes in them usually show damage from:", [
      "Coffee berry borer",
      "Over-fermentation",
      "Drying too fast in direct sun",
      "Leaf rust"]],
    ["Green coffee & genetics", "Target moisture content for specialty green coffee is about:", [
      "10–12%", "4–6%", "14–16%", "18–20%"]],
    ["Green coffee & genetics", "In SCA grading, a quaker is:", [
      "An unripe bean that stays pale after roasting, counted in the roasted sample",
      "A bean with insect holes, counted in the green sample",
      "A fully black, over-fermented bean",
      "A broken bean smaller than screen 14"]],
    ["Green coffee & genetics", "Brazil's pulped natural process is closest to:", [
      "Honey: skin off, mucilage left on during drying",
      "Washed: mucilage fermented off before drying",
      "Natural: whole cherry dried intact",
      "Wet-hulled: parchment removed while still wet"]],
    ["Green coffee & genetics", "Wet-hulling (giling basah), typical of Sumatra, means:", [
      "Parchment is removed while the bean is still at high moisture, then the bean dries further",
      "Cherries are fermented underwater for several days",
      "Dried cherries are rehydrated before hulling",
      "Beans are washed again after hulling to remove silverskin"]],

    ["Chemistry & roasting", "By amount, the main acids in green coffee are:", [
      "Chlorogenic acids", "Citric and malic acids", "Phosphoric and lactic acids", "Quinic and tartaric acids"]],
    ["Chemistry & roasting", "Which acids form during roasting as sugars break down?", [
      "Acetic and formic", "Citric and malic", "Chlorogenic and quinic", "Phosphoric and lactic"]],
    ["Chemistry & roasting", "Caramelization in the roast mainly consumes:", [
      "Sucrose", "Caffeine", "Cellulose", "Lipids"]],
    ["Chemistry & roasting", "The Maillard reaction is between:", [
      "Reducing sugars and amino acids",
      "Sucrose and lipids",
      "Chlorogenic acids and caffeine",
      "Cellulose and water"]],
    ["Chemistry & roasting", "First crack is caused mainly by:", [
      "Steam and CO2 pressure fracturing the bean's cell structure",
      "Oils migrating to the surface and igniting",
      "Sugars caramelizing and shrinking the bean",
      "The silverskin separating from the bean"]],
    ["Chemistry & roasting", "During roasting, trigonelline breaks down into:", [
      "Niacin (vitamin B3) and aromatic pyridines",
      "Caffeine and CO2",
      "Chlorogenic acids",
      "Acetic acid and water"]],
    ["Chemistry & roasting", "Caffeine is roughly what share of arabica's dry weight?", [
      "About 1.2%", "About 0.2%", "About 5%", "About 10%"]],
    ["Chemistry & roasting", "Development time ratio (DTR) is:", [
      "Time after first crack as a percentage of total roast time",
      "Time from charge to turning point",
      "Time between first and second crack",
      "Drying phase time divided by Maillard phase time"]],

    ["Brewing & water", "Extraction yield is calculated as:", [
      "Beverage mass × TDS ÷ dose",
      "Dose × TDS ÷ beverage mass",
      "TDS ÷ brew ratio",
      "Beverage mass ÷ dose × 100"]],
    ["Brewing & water", "A 400g brew at 1.30% TDS from 25g of coffee has an extraction yield of about:", [
      "20.8%", "16.0%", "1.3%", "26.0%"]],
    ["Brewing & water", "A 36g espresso at 9.0% TDS from an 18g dose has an extraction yield of about:", [
      "18%", "9%", "20%", "36%"]],
    ["Brewing & water", "SCA's target total dissolved solids for brew water is about:", [
      "150 mg/L", "0 mg/L (distilled is best)", "500 mg/L", "15 mg/L"]],
    ["Brewing & water", "SCA's target alkalinity for brew water is about:", [
      "40 mg/L as CaCO3", "0 mg/L", "150 mg/L as CaCO3", "300 mg/L as CaCO3"]],
    ["Brewing & water", "Coffee brewed with reverse-osmosis water and no added minerals tends to taste:", [
      "Flat and hollow, because the water pulls out less flavor",
      "Sharper and more complex",
      "Saltier and heavier",
      "Exactly like coffee brewed with tap water"]],
    ["Brewing & water", "On the brewing control chart, grinding finer at the same ratio mainly:", [
      "Raises extraction",
      "Lowers extraction",
      "Lowers strength only",
      "Changes nothing, because ratio sets both"]],
    ["Brewing & water", "Bypass on a batch brewer is:", [
      "Water added around the grounds to lower strength without changing extraction",
      "Coffee that drips through before the bloom",
      "A second brew cycle on the same grounds",
      "Water that overflows the brew basket"]],

    ["Espresso & grinding", "In espresso, fines mainly:", [
      "Slow the flow, raise extraction, and can migrate and clog the basket",
      "Speed up the flow and lower extraction",
      "Only change how the crema looks",
      "Stay on top of the puck and have no effect"]],
    ["Espresso & grinding", "Grinder retention is:", [
      "Grounds that stay inside the grinder and end up in the next dose",
      "How long a grinder holds its setting",
      "The burrs' ability to keep a consistent particle size",
      "The amount of coffee left in the hopper"]],
    ["Espresso & grinding", "Raising brew water temperature generally:", [
      "Increases extraction",
      "Decreases extraction",
      "Has no effect on extraction",
      "Increases strength but lowers extraction"]],
    ["Espresso & grinding", "At the same extraction, a 1:2 espresso tastes stronger than a 1:3 because:", [
      "Less water carries those dissolved solids, so TDS is higher",
      "It extracts more caffeine",
      "It runs at a higher pressure",
      "It contains more crema"]],
    ["Espresso & grinding", "Same grind, same yield, bigger dose. Extraction yield usually:", [
      "Goes down", "Goes up", "Stays the same", "Doubles"]],
    ["Espresso & grinding", "Thick crema mostly tells you:", [
      "The coffee is fresh (CO2) or contains robusta, not that it tastes good",
      "The shot is well extracted",
      "The milk will texture better",
      "The roast is light"]],

    ["Sensory & cupping", "In the SCA Coffee Value Assessment descriptive form, intensities are rated on a:", [
      "0–15 scale", "1–9 scale", "0–100 scale", "1–5 scale"]],
    ["Sensory & cupping", "Affective (quality) scores in the Coffee Value Assessment use a:", [
      "9-point hedonic scale", "15-point intensity scale", "100-point scale", "Pass/fail check"]],
    ["Sensory & cupping", "CATA on the Coffee Value Assessment forms stands for:", [
      "Check-all-that-apply descriptor lists",
      "Cup attribute tasting analysis",
      "Calibrated aroma and taste assessment",
      "Coffee acidity tolerance average"]],
    ["Sensory & cupping", "Which SCA standard covers sample preparation and cupping mechanics?", [
      "SCA-102", "SCA-103", "SCA-104", "SCA-101"]],
    ["Sensory & cupping", "Guessing at random, the chance of getting all 6 triangulation sets right is about:", [
      "1 in 729", "1 in 18", "1 in 216", "1 in 64"]],
    ["Sensory & cupping", "Astringency is:", [
      "A drying, puckering feeling in the mouth, not a taste",
      "One of the five basic tastes",
      "Another word for bitterness",
      "A type of acidity"]],
    ["Sensory & cupping", "In cupping, sourness rather than pleasant acidity usually points to:", [
      "Unripe cherry, under-development in the roast, or under-extraction",
      "Over-roasting",
      "Hard brew water",
      "A natural process"]],
    ["Sensory & cupping", "The SCA cupping sample roast should be:", [
      "Light to medium-light, roasted within 24 hours and rested at least 8",
      "Medium-dark, rested 2 weeks",
      "As dark as the coffee will be sold",
      "Any roast level, as long as it's fresh"]]
  ]
};

/** Rule that skips wrong answers containing, or contained in, the right answer. */
function apart_(right) { var r = norm_(right); return function (k) { return k.indexOf(r) < 0 && r.indexOf(k) < 0; }; }
function tokens_(v) { return norm_(v).split(/\s*(?:,|&|\(|\)|\band\b)\s*/).filter(String); }
function shares_(a, b) { var t = tokens_(b); return tokens_(a).some(function (x) { return t.indexOf(x) >= 0; }); }

/** Lineup questions for Level IV, from whichever columns have enough data. */
function level4Lineup_(list) {
  function enough(field) {
    var seen = {};
    list.forEach(function (c) { if (c[field]) seen[norm_(c[field])] = true; });
    return Object.keys(seen).length >= 4;
  }
  function safe(fn) { try { return fn(); } catch (err) { return null; } }
  var pools = { why: [], variety: [], altitude: [], harvest: [], decaf: [], producer: [] };
  list.forEach(function (c, i) {
    if (c.why) pools.why.push(safe(function () {
      return ["Our lineup", "Which coffee is this? \"" + c.why + "\"", [c.name].concat(wrong_(list, i, 'name'))]; }));
    if (c.variety && !list.some(function (o, j) { return j !== i && o.variety && shares_(o.variety, c.variety); })) {
      pools.variety.push(safe(function () {
        return ["Our lineup", "Which coffee on our menu lists this variety: " + c.variety + "?", [c.name].concat(wrong_(list, i, 'name', function (k, o) {
          return !o || !o.variety || !shares_(o.variety, c.variety); }, true))]; }));
    }
    if (c.altitude && enough('altitude')) pools.altitude.push(safe(function () {
      return ["Our lineup", "At what altitude is " + c.name + " grown?", [c.altitude].concat(wrong_(list, i, 'altitude', null, true))]; }));
    if (c.harvest && enough('harvest')) pools.harvest.push(safe(function () {
      return ["Our lineup", "When is " + c.name + " harvested?", [c.harvest].concat(wrong_(list, i, 'harvest', null, true))]; }));
    if (c.decaf) pools.decaf.push(safe(function () {
      return ["Our lineup", "How is " + c.name + " decaffeinated?", [c.decaf].concat(wrong_(list, i, 'decaf', null, true))]; }));
    if (c.producer) pools.producer.push(safe(function () {
      return ["Our lineup", "Who produces " + c.name + "?", [c.producer].concat(wrong_(list, i, 'producer', apart_(c.producer)))]; }));
  });
  // Take questions in turn from each pool until there are enough.
  var order = ['why', 'variety', 'altitude', 'harvest', 'decaf', 'producer'], out = [], more = true;
  Object.keys(pools).forEach(function (k) { pools[k] = pools[k].filter(Boolean); });
  while (out.length < LEVEL4.lineupMax && more) {
    more = false;
    order.forEach(function (k) { if (pools[k].length && out.length < LEVEL4.lineupMax) { out.push(pools[k].shift()); more = true; } });
  }
  return out;
}

function buildLevel4_() {
  var q = fixedQs_('4', LEVEL4.fixed).concat(level4Lineup_(lineup_()));
  return { title: LEVEL4.title, pass: Math.ceil(q.length * LEVEL4.passPct), q: q, dynamic: true };
}

/* ------------------------------------------------------------------------------
 * RECIPE LINK – questions built from the Peregrine Team app's "Recipes" tab
 * The app sheet is the source of truth for drink builds and prep recipes. Change a
 * recipe in the app (Recipes › edit) and the Level I and II questions that use it
 * change too, within RECIPE_SOURCE.cacheSecs. Only recipes marked Active are read.
 * Recipe names are matched ignoring capitals; a name also matches a recipe that
 * starts with it ("Hot Tea (Black" finds "Hot Tea (Black, Mango Black, Earl Grey)").
 * "Prep:Cold Brew" picks the Prep recipe when a Drink has the same name.
 * Don't change a linked recipe while someone is mid-test; their answer could be
 * graded against the new recipe.
 * ---------------------------------------------------------------------------- */
var RECIPE_SOURCE = {
  sheetId: '1U7DjMrpCFido4bXj6vy-gcjd08JdIF0z7DbIMjRZBww',   // Peregrine Team – Richardson
  tab: 'Recipes',
  cacheSecs: 300
};

/** Active recipes from the app, as a list, cached for a few minutes. Null if unreadable. */
function recipes_() {
  var c = CacheService.getScriptCache(), hit = c.get('RECIPES');
  if (hit) return JSON.parse(hit);
  var out = [];
  try {
    var sh = SpreadsheetApp.openById(RECIPE_SOURCE.sheetId).getSheetByName(RECIPE_SOURCE.tab);
    if (!sh) throw new Error('No "' + RECIPE_SOURCE.tab + '" tab');
    sh.getDataRange().getValues().slice(1).forEach(function (r) {
      var n = String(r[0] || '').trim();
      if (!n || !isOn_(r[10])) return;
      out.push({ name: n, type: String(r[1] || '').trim(), cat: String(r[2] || '').trim(), size: String(r[3] || ''),
        serve: String(r[4] || ''), keeps: String(r[5] || ''), ing: String(r[6] || ''), steps: String(r[7] || ''),
        notes: String(r[8] || ''), order: Number(r[9]) || 999, who: String(r[11] || '').trim() });
    });
  } catch (e) {
    console.warn('Couldn\'t read the app\'s Recipes tab, so linked questions use their listed answers: ' + e);
    return null;
  }
  try { c.put('RECIPES', JSON.stringify(out), RECIPE_SOURCE.cacheSecs); } catch (e) {}
  return out;
}

/** g(name, regex, field) returns the regex's first group from that recipe's
 *  ingredients (or 'steps', 'notes', 'size'), and throws if it isn't there. */
function finder_(list) {
  function rec(name) {
    var type = '', m = String(name).match(/^(Drink|Prep):(.*)$/i);
    if (m) { type = norm_(m[1]); name = m[2]; }
    var k = norm_(name), pool = list.filter(function (x) { return !type || norm_(x.type) === type; });
    var hit = pool.filter(function (x) { return norm_(x.name) === k; })[0] ||
              pool.filter(function (x) { return norm_(x.name).indexOf(k) === 0; })[0];
    if (!hit) throw new Error('No active recipe "' + name + '"');
    return hit;
  }
  function m(name, re, field) {
    var x = rec(name), text = x[field || 'ing'], r = String(text).match(re);
    if (!r) throw new Error('"' + x.name + '" ' + (field || 'ingredients') + ' don\'t match ' + re);
    return r;
  }
  function g(name, re, field) { var r = m(name, re, field); return String(r[1] !== undefined ? r[1] : r[0]).trim(); }
  g.m = m;
  g.has = function (name, re, field) { try { m(name, re, field); return true; } catch (e) { return false; } };
  g.find = function (re, type) {
    return list.filter(function (x) { return (!type || norm_(x.type) === norm_(type)) && re.test(x.ing); }).map(function (x) { return x.name; });
  };
  return g;
}

/** Wrong answers for a linked question: its listed options first (the old right
 *  answer last), then number-tweaked versions of the right answer if still short. */
function pickWrong_(right, opts) {
  var out = [], seen = {};
  seen[norm_(right)] = true;
  opts.slice(1).concat(opts[0]).concat(variants_(right)).forEach(function (v) {
    var k = norm_(v);
    if (!k || seen[k] || out.length >= 3) return;
    seen[k] = true; out.push(String(v));
  });
  if (out.length < 3) throw new Error('Not enough wrong answers for "' + right + '"');
  return out;
}

/** Copies of s with one number nudged up or down. */
function variants_(s) {
  var out = [], re = /\d[\d,]*(?:\.\d+)?/g, m;
  while ((m = re.exec(s))) {
    var raw = m[0], n = parseFloat(raw.replace(/,/g, '')), dec = (raw.split('.')[1] || '').length;
    var step = n <= 10 ? 1 : n <= 100 ? 5 : n <= 1000 ? 50 : 100;
    [step, -step, 2 * step].forEach(function (d) {
      var v = n + d;
      if (v <= 0) return;
      var txt = v.toFixed(dec);
      if (raw.indexOf(',') >= 0 || v >= 1000) txt = txt.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      out.push(s.slice(0, m.index) + txt + s.slice(m.index + raw.length));
    });
  }
  return out;
}

/** The test with every linked question rebuilt from the current recipes. */
function linked_(T) {
  if (!T.q.some(function (x) { return x[3]; })) return T;
  var list = recipes_(), g = list ? finder_(list) : null;
  var q = T.q.map(function (x) {
    if (!x[3] || !g) return x.slice(0, 3);
    try {
      var right = x[3].a(g), prompt = x[3].p ? x[3].p(g) : x[1];
      return [x[0], prompt, [right].concat(pickWrong_(right, x[2]))];
    } catch (e) {
      console.warn(T.title + ' · "' + x[1] + '" (recipe: ' + x[3].r + ') uses its listed answers: ' + e.message);
      return x.slice(0, 3);
    }
  });
  return { title: T.title, pass: T.pass, q: q };
}

/** Run this from the Apps Script editor to see every linked question as it will appear. */
function checkRecipeLinks() {
  CacheService.getScriptCache().remove('RECIPES');
  ['1', '2'].forEach(function (lv) {
    var T = TESTS[lv], L = linked_(T);
    T.q.forEach(function (x, i) {
      if (!x[3]) return;
      var now = L.q[i];
      console.log(T.title + ' Q' + (i + 1) + ': ' + now[1] + '\n  ✓ ' + now[2][0] + (now[2][0] !== x[2][0] ? '   (changed from: ' + x[2][0] + ')' : '') +
        '\n  ✗ ' + now[2].slice(1).join('  |  '));
    });
  });
}

/* ------------------------------------------------------------------------------
 * ESPRESSO SPEC – read from the app's "Espresso" drink recipe (Recipes tab)
 * Ingredients say the dose ("18g espresso"), Steps say the time ("26–30 sec"),
 * Size says the yield ("1.5oz"). Change the recipe in the app and the test
 * questions and study guides follow. Guides use these tokens in their text:
 *   {{esp:dose}} {{esp:time}} {{esp:lo}} {{esp:hi}} {{esp:yield}} {{esp:fastEx}} {{esp:slowEx}}
 * If the recipe can't be read, ESPRESSO_FALLBACK is used (and a warning is logged).
 * ---------------------------------------------------------------------------- */
var ESPRESSO_FALLBACK = { dose: '18', lo: 26, hi: 30, yield: '1.5oz' };

/** The spec from a recipe finder; throws if the Espresso recipe doesn't say all three. */
function espFrom_(g) {
  var n = 'Drink:Espresso', t = g.m(n, /(\d+)\s*[–-]\s*(\d+)\s*sec/i, 'steps');
  return espDone_({ dose: g(n, /([\d.]+)\s*g\s+espresso/i), lo: +t[1], hi: +t[2], yield: g(n, /([\d.]+\s*oz)/i, 'size') });
}
function espDone_(e) {
  e.time = e.lo + '–' + e.hi;
  e.fastEx = Math.max(1, e.lo - 3);   // an example time that's too fast
  e.slowEx = e.hi + 5;                // an example time that's too slow
  return e;
}
/** The spec for the study guides: from the recipe, or the fallback. */
function espresso_() {
  var list = recipes_();
  if (list) { try { return espFrom_(finder_(list)); } catch (e) { console.warn('Espresso spec uses ESPRESSO_FALLBACK: ' + e.message); } }
  var f = ESPRESSO_FALLBACK;
  return espDone_({ dose: f.dose, lo: f.lo, hi: f.hi, yield: f.yield });
}
/** Fills the {{esp:…}} tokens in a guide. */
function espFill_(G) {
  var e = espresso_();
  return JSON.parse(JSON.stringify(G).replace(/\{\{esp:(\w+)\}\}/g, function (m, k) { return e[k] != null ? String(e[k]) : m; }));
}

/** Returns the test for a level key: "1", "2", "3", "4" or "coffee". */
function getDef_(level) {
  level = String(level);
  if (TESTS[level]) return linked_(sheetTest_(level, TESTS[level]));
  if (level === COFFEE.key) return buildCoffeeTest_();
  if (level === LEVEL4.key) return buildLevel4_();
  return null;
}

function doGet(e) {
  // The Peregrine Team app's test editor (TestEdit.gs there) asks for two things, with a lead's or manager's signed pass:
  // do=fill makes the Test questions, Study guides and Study checks tabs the first time; do=fresh shows an edit right away.
  if (e && e.parameter && e.parameter.do) return appAsk_(String(e.parameter.do), e.parameter.t);
  var t = HtmlService.createTemplateFromFile('Index');
  var lv = (e && e.parameter && e.parameter.level) || '';
  t.level = (TESTS[lv] || lv === COFFEE.key || lv === LEVEL4.key || lv === 'manual') ? lv : '';
  t.view = (e && e.parameter && e.parameter.view === 'resources') ? 'resources' : '';
  // Opened from the Peregrine Team app's Training tab: a signed pass says who this is.
  var tk = (e && e.parameter && e.parameter.t) || '', who = tk ? ticket_(tk) : null;
  t.ticket = who ? tk : '';
  t.tname = who ? who.n : '';
  t.tbad = tk && !who ? '1' : '';
  return t.evaluate()
    .setTitle('Peregrine Training')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function appAsk_(what, tk) {
  var out = { ok: false }, who = tk ? ticket_(tk) : null;
  try {
    if (!who || !/^(lead|manager)$/i.test(String(who.r || ''))) throw new Error('Not allowed');
    if (what === 'fill') {
      var lock = LockService.getScriptLock();
      lock.waitLock(25000);
      try { setupContent(); } finally { lock.releaseLock(); }
    } else if (what === 'fresh') freshContent_();
    else throw new Error('Unknown request');
    out.ok = true;
  } catch (err) { out.error = String(err && err.message || err); }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
function freshContent_() {
  PROWS_ = {};
  CacheService.getScriptCache().removeAll(Object.keys(CONTENT_TABS).map(function (k) { return 'PC:' + k; }));
}

/* ------------------------------------------------------------------------------
 * A TEST THAT CHANGES WHILE SOMEONE IS TAKING IT
 * Questions can be edited in the app at any time (and recipes and the lineup change
 * too). Each test handed out is kept for 6 hours under a fingerprint of its wording,
 * and graded against exactly those questions when it comes back.
 * ---------------------------------------------------------------------------- */
function keepTest_(level, T) {
  var body = JSON.stringify({ title: T.title, pass: T.pass, written: T.written, dynamic: T.dynamic, q: T.q.map(function (x) { return x.slice(0, 3); }) });
  var v = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, body, Utilities.Charset.UTF_8)).replace(/=+$/, '');
  try { CacheService.getScriptCache().put('TAKEN:' + level + ':' + v, body, 21600); } catch (e) { console.warn('keepTest: ' + e); }
  return v;
}
function takenTest_(level, v) {
  var hit = v ? CacheService.getScriptCache().get('TAKEN:' + String(level) + ':' + String(v)) : null;
  return hit ? JSON.parse(hit) : null;
}

function shuffle_(a) {
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

/* ------------------------------------------------------------------------------
 * WHO SEES WHICH TEST – the same rules as the Peregrine Team app
 * Access is read from the app's own sheets (APP_SHEETS below): its Tests tab and
 * its Users tab. Change access in the app (Tests › Access) and it applies here too.
 * For each test the app row says, in order:
 *   - Managers can take every test.
 *   - "Not allowed (names)": never shown to these people.
 *   - "Also allowed (names)": shown to these people, and they skip "Must have passed first".
 *   - "Who sees it": Everyone / Leads and managers / Managers / Only people picked.
 *   - "Must have passed first": a "Pass" on that test's results tab in this sheet.
 * A test is matched to its app row by the ?level= in the row's link.
 * If the app sheets can't be read, or a test has no app row, the old rules apply:
 *   Level III needs a Level II pass; Level IV needs a Lead pass and a passing latest
 *   Coffee Knowledge attempt; the optional "Test Access" tab (Name | Level III |
 *   Level IV checkboxes) still opens either one for someone.
 * Names match ignoring capitals and extra spaces.
 * ---------------------------------------------------------------------------- */
var APP_SHEETS = [
  '1U7DjMrpCFido4bXj6vy-gcjd08JdIF0z7DbIMjRZBww',   // Peregrine Team – Richardson
  '1wOrYCfKe60Nids0Jzc8Xiokk86BEdbBkp8aix4txOCM'    // Peregrine Team – Westcliffe
];

function who_(n) { return String(n == null ? '' : n).replace(/\s+/g, ' ').trim().toLowerCase(); }
function names_(v) { return String(v || '').split(/\s*[,;\n]\s*/).map(who_).filter(String); }

/** The app's people and test rules, read once a minute at most. */
function appRules_() {
  var c = CacheService.getScriptCache(), hit = c.get('APP_RULES');
  if (hit) return JSON.parse(hit);
  var out = { ok: false, people: {}, tests: {} };
  APP_SHEETS.forEach(function (id) {
    try {
      var book = SpreadsheetApp.openById(id), users = book.getSheetByName('Users'), tests = book.getSheetByName('Tests');
      if (users) users.getDataRange().getValues().slice(1).forEach(function (r) {
        var n = who_(r[0]); if (!n || !isOn_(r[3]) || out.people[n]) return;
        out.people[n] = String(r[1] || 'Staff').trim();
      });
      if (tests) tests.getDataRange().getValues().slice(1).forEach(function (r) {
        var m = String(r[1] || '').match(/[?&]level=([\w-]+)/); if (!String(r[0]).trim() || !m || out.tests[m[1]]) return;
        out.tests[m[1]] = { name: String(r[0]).trim(), tab: String(r[2] || '').trim(), need: String(r[3] || '').trim(), who: String(r[4] || 'Everyone').trim(), allow: names_(r[6]), block: names_(r[7]) };
      });
      out.ok = true;
    } catch (e) { console.warn('Couldn\'t read the app sheet ' + id + ': ' + e); }
  });
  // "Must have passed first" names a test; find that test's results tab.
  Object.keys(out.tests).forEach(function (k) {
    var t = out.tests[k]; if (!t.need) return;
    Object.keys(out.tests).forEach(function (j) { if (out.tests[j].name === t.need) t.needTab = out.tests[j].tab || out.tests[j].name; });
    if (!t.needTab) t.needTab = t.need;
  });
  try { c.put('APP_RULES', JSON.stringify(out), 60); } catch (e) {}
  return out;
}

function rowsFor_(tab, name) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(tab);
  if (!sh) return [];
  var me = who_(name);
  return sh.getDataRange().getValues().slice(1).filter(function (r) { return who_(r[1]) === me; });
}
function passed_(tab, name) {
  return rowsFor_(tab, name).some(function (r) { return /^pass$/i.test(String(r[4]).trim()); });
}
function latestPassed_(tab, name) {
  var rows = rowsFor_(tab, name);
  if (!rows.length) return false;
  rows.sort(function (a, b) { return new Date(a[0]) - new Date(b[0]); });
  return /^pass$/i.test(String(rows[rows.length - 1][4]).trim());
}
function granted_(name, col) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Test Access');
  if (!sh) return false;
  var me = who_(name);
  return sh.getDataRange().getValues().slice(1).some(function (r) { return who_(r[0]) === me && isOn_(r[col]); });
}
/** The rules this portal used before it followed the app. */
function oldRule_(name, level) {
  if (level === '3') return granted_(name, 1) || passed_(TESTS['2'].title, name);
  if (level === '4') return granted_(name, 2) || (passed_(TESTS['3'].title, name) && latestPassed_(COFFEE.title, name));
  return true;
}
function eligible_(name, level) {
  level = String(level);
  if (level === 'manual') return true;
  var A = appRules_(), t = A.tests[level];
  if (!A.ok || !t) return oldRule_(name, level);
  var me = who_(name), role = A.people[me] || '';
  if (/^manager$/i.test(role)) return true;
  if (t.block.indexOf(me) >= 0) return false;
  if (t.allow.indexOf(me) >= 0) return true;
  if (/only/i.test(t.who)) return false;
  if (/^manager/i.test(t.who)) return false;
  if (/lead/i.test(t.who) && !/^lead$/i.test(role)) return false;      // someone not in the app counts as staff
  return !t.need || passed_(t.needTab, name);
}

/** The tests this person may take, for the menu after the name page. */
function getMenu(name) {
  if (who_(name).split(' ').length < 2) throw new Error('Enter your first and last name.');
  var open = ['1', '2', COFFEE.key, '3', LEVEL4.key].filter(function (l) { return eligible_(name, l); });
  var mgr = isManager_(name), study = {};
  open.forEach(function (l) {
    var G = guide_(l); if (!G) return;
    var need = required_(G), p = progress_(name, l), got = need.filter(function (id) { return p.done[id]; }).length;
    study[l] = { title: G.title, blurb: G.blurb || '', minutes: G.minutes || 0, done: got, total: need.length, complete: !!p.completed, started: got > 0 };
  });
  var retake = {};
  open.forEach(function (l) {
    if (!RETAKE_DAYS[l]) return;
    var nx = nextAttempt_(name, l);
    retake[l] = { days: RETAKE_DAYS[l], next: nx ? nx.toISOString() : '', label: nx ? when_(nx) : '' };
  });
  var ms = appManual_(name), mm = { acked: ms.acked, gates: ms.gates && !mgr };
  var lvl = null, alerts = [], inApp = false;
  if (typeof myLevel_ === 'function') {
    try { inApp = !!person_(name); lvl = myLevel_(name); } catch (e) { console.warn('level: ' + e); }
    try { alerts = myRecipeAlerts_(name); } catch (e) { console.warn('recipe alerts: ' + e); }
  }
  return { open: open, study: study, manager: mgr, role: role_(name), titles: shownTitles_(), retake: retake, manual: mm, level: lvl, recipeAlerts: alerts, inApp: inApp };
}
/** Names people see for two tests. Their results tabs keep the old titles, so past results still count. */
var SHOWN_ = { '3': 'Lead assessment', '4': 'Specialist: Coffee Knowledge' };
function shownTitles_() { var t = titles_(); Object.keys(SHOWN_).forEach(function (k) { t[k] = SHOWN_[k]; }); return t; }
/** The titles results and study progress are saved under: don't change these. */
function titles_() {
  var t = {}; ['1', '2', '3'].forEach(function (k) { t[k] = TESTS[k].title; });
  t[COFFEE.key] = COFFEE.title; t[LEVEL4.key] = LEVEL4.title; t.manual = 'Employee Manual';
  return t;
}

function getTest(arg) {
  var level = (arg && typeof arg === 'object') ? arg.level : arg;
  var name = (arg && typeof arg === 'object') ? arg.name : '';
  if (!eligible_(name, level)) throw new Error('This test isn\'t open for you yet.');
  if (!manualOk_(name)) throw new Error('Read and sign the Employee Manual in the Peregrine Team app (Training › Manual) first. It unlocks the tests.');
  if (!studied_(name, level)) throw new Error('Finish the study guide for this test first. It unlocks the test.');
  waitCheck_(name, level);
  var T = getDef_(level);
  if (!T) throw new Error('Unknown test');
  return {
    level: String(level),
    v: keepTest_(String(level), T),
    title: SHOWN_[String(level)] || T.title,
    written: !!T.written,
    pass: T.pass || null,
    q: T.q.map(function (x) {
      return T.written ? { s: x[0], p: x[1] } : { s: x[0], p: x[1], o: shuffle_(x[2].slice()) };
    })
  };
}

function clean_(v, max) {
  v = String(v == null ? '' : v).replace(/\r/g, '').trim().slice(0, max || 120);
  if (!max) v = v.replace(/\s+/g, ' ');
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function sheetFor_(T, head) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(T.title);
  if (!sh) {
    sh = ss.insertSheet(T.title);
    sh.appendRow(head);
    sh.setFrozenRows(1);
    sh.setFrozenColumns(2);
    sh.getRange(1, 1, 1, head.length).setFontWeight('bold').setWrap(true).setVerticalAlignment('top');
    return sh;
  }
  // Past results are never changed or moved. If the questions have changed since the
  // last header row, a new header row goes in first, so new answers sit under the
  // questions they answered and older rows keep their own header above them.
  if (!T.dynamic) {
    var last = sh.getLastRow(), colA = last ? sh.getRange(1, 1, last, 1).getValues() : [], at = 0;
    for (var r = colA.length; r >= 1; r--) { if (String(colA[r - 1][0]) === head[0]) { at = r; break; } }
    var cur = at ? sh.getRange(at, 1, 1, Math.max(head.length, sh.getLastColumn())).getValues()[0].map(String) : [];
    var same = cur.length >= head.length && head.every(function (h, i) { return cur[i] === String(h); }) && cur.slice(head.length).every(function (c) { return c === ''; });
    if (!same) {
      sh.appendRow(head);
      sh.getRange(sh.getLastRow(), 1, 1, head.length).setFontWeight('bold').setWrap(true).setVerticalAlignment('top').setBackground('#efe9df');
    }
  }
  return sh;
}

/** Grades multiple choice on the server, or stores written answers. Records one row. */
function submit(payload) {
  var T = takenTest_(payload && payload.level, payload && payload.v) || getDef_(payload && payload.level);
  if (!T) throw new Error('Unknown test');
  var name = clean_(payload.name);
  if (name.split(' ').length < 2) throw new Error('Enter your first and last name.');
  if (!eligible_(name, payload.level)) throw new Error('This test isn\'t open for you yet.');
  if (!manualOk_(name)) throw new Error('Read and sign the Employee Manual first.');
  if (!studied_(name, payload.level)) throw new Error('Finish the study guide for this test first.');
  waitCheck_(name, payload.level);
  var ans = Array.isArray(payload.answers) ? payload.answers : [];
  if (ans.length !== T.q.length) throw new Error(payload.v ? 'This test was changed since you opened it. Close it and open it again; the answers that still fit are kept.' : 'Answer every question before submitting.');

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    waitCheck_(name, payload.level);
    if (T.written) {
      var texts = ans.map(function (a) { return clean_(a, 3000); });
      if (texts.some(function (a) { return a.replace(/^'/, '').length < 3; })) throw new Error('Answer every question before submitting.');
      var headW = ['Submitted', 'Name', 'Status', 'Questions at Meets Standard or higher (of ' + T.q.length + ')', 'Result', 'Evaluator notes'];
      T.q.forEach(function (x, i) { headW.push('Q' + (i + 1) + ': ' + x[1]); });
      var shW = sheetFor_(T, headW);
      shW.appendRow([new Date(), name, 'Needs scoring', '', '', ''].concat(texts));
      shW.getRange(shW.getLastRow(), 7, 1, texts.length).setWrap(true).setVerticalAlignment('top');
      return { written: true, n: T.q.length };
    }

    var score = 0, missed = [], cells = [];
    T.q.forEach(function (x, i) {
      var a = String(ans[i] == null ? '' : ans[i]);
      var ok = a === x[2][0];
      if (ok) score++; else missed.push(i + 1);
      // Coffee questions change with the lineup, so each cell also records its question.
      cells.push((ok ? '✓ ' : '✗ ') + (T.dynamic ? clean_(x[1] + ' → ' + a, 300) : clean_(a)));
    });
    var passed = score >= T.pass;
    var head = ['Submitted', 'Name', 'Score', 'Out of', 'Result', 'Missed questions'];
    T.q.forEach(function (x, i) { head.push(T.dynamic ? 'Q' + (i + 1) : 'Q' + (i + 1) + ': ' + x[1]); });
    sheetFor_(T, head).appendRow([new Date(), name, score, T.q.length, passed ? 'Pass' : 'Not yet', missed.join(', ')].concat(cells));
    return {
      score: score, n: T.q.length, pass: passed, need: T.pass,
      missed: missed.map(function (k) { return { k: k, p: T.q[k - 1][1] }; })
    };
  } finally {
    lock.releaseLock();
  }
}


/* ------------------------------------------------------------------------------
 * STUDY GUIDES – the textbook part of the portal
 * Guide content lives in the Study_*.gs files (one function per guide). This part
 * serves it to the page, saves each person's progress, and decides when the test
 * unlocks: every section read AND every chapter check answered correctly, once.
 * Live blocks in a guide pull from the app's Recipes tab or this sheet's Coffee
 * Lineup tab when the guide opens, so the menu pages are always current.
 * ---------------------------------------------------------------------------- */
var STUDY_TAB = 'Study Progress';

/** The guide for a test, with an id on every chapter and section. */
function guide_(level) {
  var makers = {
    '1': typeof studyL1_ === 'function' ? studyL1_ : null,
    '2': typeof studyL2_ === 'function' ? studyL2_ : null,
    'coffee': typeof studyCoffee_ === 'function' ? studyCoffee_ : null,
    '3': typeof studyLead_ === 'function' ? studyLead_ : null,
    '4': typeof studyL4_ === 'function' ? studyL4_ : null
  };
  var make = makers[String(level)];
  if (!make) return null;
  var G = espFill_(sheetGuide_(String(level), make()));
  G.chapters.forEach(function (c, i) {
    c.id = c.id || 'c' + (i + 1);
    c.sections.forEach(function (x, j) { x.id = x.id || c.id + 's' + (j + 1); });
  });
  return G;
}
/** The guide exactly as written in the Study files (used to fill the Study guides tab). */
function codeGuide_(level) {
  var m = { '1': typeof studyL1_ === 'function' ? studyL1_ : null, '2': typeof studyL2_ === 'function' ? studyL2_ : null, 'coffee': typeof studyCoffee_ === 'function' ? studyCoffee_ : null, '3': typeof studyLead_ === 'function' ? studyLead_ : null, '4': typeof studyL4_ === 'function' ? studyL4_ : null }[String(level)];
  return m ? m() : null;
}
/** Everything that has to be done to finish a guide: each section, and each chapter check. */
function required_(G) {
  var out = [];
  G.chapters.forEach(function (c) {
    c.sections.forEach(function (x) { out.push(x.id); });
    if (c.check && c.check.length) out.push(c.id + 'q');
  });
  return out;
}
function studySheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(STUDY_TAB);
  if (!sh) {
    sh = ss.insertSheet(STUDY_TAB);
    sh.appendRow(['Name', 'Guide', 'Done', 'Completed', 'Last studied']);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, 5).setFontWeight('bold');
    sh.setColumnWidth(3, 320);
  }
  return sh;
}
function guideTitle_(level) {
  var t = titles_()[String(level)] || String(level);
  return t;
}
/** This person's progress on one guide: { done: {id: true}, completed: date or '', row }. */
function progress_(name, level) {
  var sh = studySheet_(), rows = sh.getDataRange().getValues(), me = who_(name), g = guideTitle_(level);
  for (var i = 1; i < rows.length; i++) {
    if (who_(rows[i][0]) === me && String(rows[i][1]).trim() === g) {
      var done = {};
      String(rows[i][2] || '').split(',').map(function (x) { return x.trim(); }).filter(String).forEach(function (id) { done[id] = true; });
      return { done: done, completed: rows[i][3] ? rows[i][3] : '', row: i + 1 };
    }
  }
  return { done: {}, completed: '', row: 0 };
}
function isManager_(name) {
  var A = appRules_();
  return !!(A.ok && /^manager$/i.test(A.people[who_(name)] || ''));
}
/** True once the guide has been finished (or for Managers, who can test any time). */
function studied_(name, level) {
  if (!guide_(level)) return true;
  if (isManager_(name)) return true;
  return !!progress_(name, level).completed;
}

/** The whole guide for the page, plus this person's progress and any live data it shows. */
function getStudy(arg) {
  var name = clean_(arg && arg.name), level = String(arg && arg.level);
  if (name.split(' ').length < 2) throw new Error('Enter your first and last name.');
  if (!eligible_(name, level)) throw new Error('This guide isn\'t open for you yet.');
  var G = guide_(level);
  if (!G) throw new Error('No study guide for this test yet.');
  var p = progress_(name, level), live = {};
  var uses = JSON.stringify(G.chapters);
  if (uses.indexOf('"recipes"') >= 0) {
    var R = recipes_() || [];
    live.recipes = R.filter(function (r) { return !r.who || /everyone/i.test(r.who); })
      .sort(function (a, b) { return a.order - b.order; })
      .map(function (r) { return { name: r.name, type: r.type, cat: r.cat, size: r.size, serve: r.serve, keeps: r.keeps, ing: r.ing, steps: r.steps, notes: r.notes }; });
  }
  if (uses.indexOf('"lineup"') >= 0) {
    try { live.lineup = lineup_(); } catch (e) { live.lineup = []; }
  }
  return {
    level: level,
    title: G.title,
    blurb: G.blurb || '',
    testTitle: SHOWN_[String(level)] || guideTitle_(level),
    chapters: G.chapters.map(function (c) {
      return {
        id: c.id, title: c.title, intro: c.intro || '',
        sections: c.sections.map(function (x) { return { id: x.id, title: x.title, b: x.b }; }),
        check: (c.check || []).map(function (q) {
          var right = q[1][0], opts = shuffle_(q[1].slice());
          return { p: q[0], o: opts, a: opts.indexOf(right), why: q[2] || '' };
        })
      };
    }),
    done: Object.keys(p.done),
    required: required_(G).length,
    complete: !!p.completed,
    manager: isManager_(name),
    live: live
  };
}

/** Marks one section (or one chapter check, id ending in "q") as done. */
function saveStudy(arg) {
  var name = clean_(arg && arg.name), level = String(arg && arg.level), id = String(arg && arg.id || '');
  if (name.split(' ').length < 2) throw new Error('Enter your first and last name.');
  if (!eligible_(name, level)) throw new Error('This guide isn\'t open for you yet.');
  var G = guide_(level);
  if (!G) throw new Error('No study guide for this test yet.');
  var need = required_(G);
  if (need.indexOf(id) < 0) throw new Error('Unknown section');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = studySheet_(), p = progress_(name, level);
    p.done[id] = true;
    var got = need.filter(function (k) { return p.done[k]; }).length, complete = !!p.completed || got === need.length;
    var row = [name, guideTitle_(level), Object.keys(p.done).join(', '), p.completed || (complete ? new Date() : ''), new Date()];
    if (p.row) sh.getRange(p.row, 1, 1, 5).setValues([row]);
    else sh.appendRow(row);
    return { done: got, total: need.length, complete: complete };
  } finally {
    lock.releaseLock();
  }
}

/** Run from the editor to check every guide builds, and see its size. */
function checkGuides() {
  ['manual', '1', '2', 'coffee', '3', '4'].forEach(function (l) {
    var G = guide_(l);
    if (!G) { console.log(l + ': no guide'); return; }
    var words = JSON.stringify(G.chapters).replace(/<[^>]+>/g, ' ').split(/\s+/).length;
    console.log(guideTitle_(l) + ' · ' + G.title + ': ' + G.chapters.length + ' chapters, ' + required_(G).length + ' steps to finish, about ' + words + ' words');
  });
}


/* ------------------------------------------------------------------------------
 * ONE ATTEMPT PER WEEK – Level II and Level IV
 * After someone submits one of these tests, they can't start or submit it again
 * until RETAKE_DAYS have passed since that attempt, pass or not. Managers are
 * exempt. Counted from the attempts on the test's results tab in this sheet, so
 * deleting someone's row there clears their wait.
 * ---------------------------------------------------------------------------- */
var RETAKE_DAYS = { '2': 7, '4': 7 };

/** When this person can next take the test, or null if they can now. */
function nextAttempt_(name, level) {
  level = String(level);
  var days = RETAKE_DAYS[level];
  if (!days || isManager_(name)) return null;
  var last = null;
  rowsFor_(titles_()[level], name).forEach(function (r) {
    var d = r[0] instanceof Date ? r[0] : new Date(r[0]);
    if (!isNaN(d) && (!last || d > last)) last = d;
  });
  if (!last) return null;
  var next = new Date(last.getTime() + days * 86400000);
  return next > new Date() ? next : null;
}
function when_(d) {
  return Utilities.formatDate(d, Session.getScriptTimeZone(), "EEEE, MMM d 'at' h:mm a");
}
function waitCheck_(name, level) {
  var nx = nextAttempt_(name, level);
  if (nx) throw new Error('This test can be taken once a week. You can take it again ' + when_(nx) + '.');
}


/* ------------------------------------------------------------------------------
 * EMPLOYEE MANUAL – read it, then sign
 * The manual (Study_Manual.gs) is read like a study guide. Once every section and
 * check is done, the person signs; the signature goes on the "Manual Acknowledgments"
 * tab with the manual's version. Raising MANUAL_VERSION asks everyone to sign again.
 * MANUAL_GATES_TESTS: while true, nobody but a Manager can start a test until
 * they've signed the current manual.
 * ---------------------------------------------------------------------------- */
var MANUAL_TAB = 'Manual Acknowledgments';
var MANUAL_GATES_TESTS = true;

function ackSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(MANUAL_TAB);
  if (!sh) {
    sh = ss.insertSheet(MANUAL_TAB);
    sh.appendRow(['Name', 'Signed as', 'Manual version', 'Acknowledged']);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, 4).setFontWeight('bold');
  }
  return sh;
}
/** The date this person signed the current manual, or null. */
function manualAck_(name) {
  if (typeof MANUAL_VERSION === 'undefined') return null;
  var me = who_(name), rows = ackSheet_().getDataRange().getValues(), hit = null;
  for (var i = 1; i < rows.length; i++) {
    if (who_(rows[i][0]) === me && String(rows[i][2]).trim() === MANUAL_VERSION) {
      var d = rows[i][3] instanceof Date ? rows[i][3] : new Date(rows[i][3]);
      hit = isNaN(d) ? new Date() : d;
    }
  }
  return hit;
}
/** The Employee Manual is read and signed in the Peregrine Team app (Training › Manual). This reads the app sheet's
    Manual acks tab and Settings (Manual version, Lock tests until the manual is signed). Cached a minute per person. */
function appManual_(name) {
  var c = CacheService.getScriptCache(), k = 'MAN:' + who_(name), hit = c.get(k);
  if (hit) return JSON.parse(hit);
  var out = { acked: true, gates: false };
  try {
    var book = SpreadsheetApp.openById(APP_SHEETS[0]), set = {};
    var rawVer = null;
    book.getSheetByName('Settings').getDataRange().getValues().forEach(function (r) { set[String(r[0]).trim()] = String(r[1]).trim(); if (String(r[0]).trim() === 'Manual version') rawVer = r[1]; });
    var ver = manVer_(rawVer || set['Manual version']) || '2026-11', sh = book.getSheetByName('Manual acks');
    out.gates = !/^off$/i.test(set['Lock tests until the manual is signed'] || 'On');
    out.acked = !!(sh && sh.getDataRange().getValues().slice(1).some(function (r) { return who_(r[0]) === who_(name) && manVer_(r[1]) === ver; }));
  } catch (e) { console.warn('manual check: ' + e); out = { acked: true, gates: false }; }
  try { c.put(k, JSON.stringify(out), 60); } catch (e) {}
  return out;
}
/** A manual version as plain text (Sheets turns "2026-11" into a date; dates and their text become yyyy-MM). */
function manVer_(v) {
  if (v instanceof Date && !isNaN(v)) return Utilities.formatDate(v, 'UTC', 'yyyy-MM');
  var t = String(v == null ? '' : v).trim();
  if (/^[A-Z][a-z]{2} [A-Z][a-z]{2} \d{1,2} \d{4}/.test(t) && !isNaN(Date.parse(t))) return Utilities.formatDate(new Date(Date.parse(t)), 'UTC', 'yyyy-MM');
  return t;
}
function manualOk_(name) {
  if (isManager_(name)) return true;
  var m = appManual_(name);
  return !m.gates || m.acked;
}
/** Signs the manual. Only after every section and check is done. */
function ackManual(arg) {
  var name = clean_(arg && arg.name), sig = clean_(arg && arg.signature);
  if (name.split(' ').length < 2) throw new Error('Enter your first and last name.');
  if (who_(sig) !== who_(name)) throw new Error('Type your full name exactly as you signed in: ' + name);
  if (!arg.agree) throw new Error('Check the box to agree.');
  if (!progress_(name, 'manual').completed) throw new Error('Finish every section of the manual first.');
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (!manualAck_(name)) ackSheet_().appendRow([name, sig, MANUAL_VERSION, new Date()]);
  } finally { lock.releaseLock(); }
  return { acked: true, ackedOn: when_(manualAck_(name) || new Date()) };
}

/* ------------------------------------------------------------------------------
 * RESOURCES – every reference doc as a searchable, interactive page
 * Content lives in Resources.gs, Resources_Ops.gs and Resources_Ops2.gs. Resources
 * marked who: 'lead' are only sent to Leads and Managers (by the app's Users tab).
 * ---------------------------------------------------------------------------- */
function role_(name) { var A = appRules_(); return (A.ok && A.people[who_(name)]) || 'Staff'; }

function getResources(arg) {
  var name = clean_(arg && arg.name);
  if (name.split(' ').length < 2) throw new Error('Enter your first and last name.');
  var lead = /^(lead|manager)$/i.test(role_(name));
  var list = (typeof resources_ === 'function' ? resources_() : []).filter(function (r) { return r.who !== 'lead' || lead; });
  var live = {}, uses = JSON.stringify(list);
  if (uses.indexOf('"recipes"') >= 0) {
    live.recipes = (recipes_() || []).filter(function (r) { return !r.who || /everyone/i.test(r.who); })
      .sort(function (a, b) { return a.order - b.order; })
      .map(function (r) { return { name: r.name, type: r.type, cat: r.cat, size: r.size, serve: r.serve, keeps: r.keeps, ing: r.ing, steps: r.steps, notes: r.notes }; });
  }
  if (typeof SIDEWORK !== 'undefined') live.sidework = SIDEWORK;
  var M = guide_('manual');
  return {
    resources: list.map(function (r) { return { id: r.id, title: r.title, icon: r.icon || '❏', blurb: r.blurb || '', lead: r.who === 'lead', sections: r.sections }; }),
    manual: M ? { title: M.title, chapters: M.chapters.map(function (c) { return { title: c.title, sections: c.sections }; }) } : null,
    live: live
  };
}


/* ------------------------------------------------------------------------------
 * PEREGRINE TEAM APP SIGN-IN
 * The app's Training tab opens this portal inside the app with ?t=<pass>. The pass
 * is signed by the app's server with a secret both sides share, and lasts 12 hours.
 * Run setupTraining() once: it makes the secret and prints it. Paste it into the app
 * sheets (Richardson and Westcliffe) at Settings › Training service secret.
 * ---------------------------------------------------------------------------- */
function ticket_(t) {
  try {
    var secret = PropertiesService.getScriptProperties().getProperty('APP_TICKET_SECRET');
    if (!secret) return null;
    var parts = String(t).split('.'); if (parts.length !== 2) return null;
    var sig = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(parts[0], secret, Utilities.Charset.UTF_8)).replace(/=+$/, '');
    if (sig !== parts[1]) return null;
    var pad = parts[0] + '==='.slice((parts[0].length + 3) % 4);
    var o = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(pad)).getDataAsString());
    if (!o.n || !o.e || o.e * 1000 < Date.now()) return null;
    return o;
  } catch (e) { return null; }
}
function setupTraining() {
  var p = PropertiesService.getScriptProperties(), s = p.getProperty('APP_TICKET_SECRET');
  if (!s) { s = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''); p.setProperty('APP_TICKET_SECRET', s); }
  console.log('Paste this into Settings › Training service secret in BOTH app sheets (Richardson and Westcliffe):\n\n' + s);
}


/* ======================================================================================
   EDITABLE TESTS AND STUDY GUIDES (tabs in this results sheet)
   setupContent() fills the Test questions, Study guides and Study checks tabs from the code, once (the app runs it
   the first time someone opens Training › Edit). After that the tabs are what counts: edit them in the app
   (Training › Edit, shown right away) or by hand here (shown within about 5 minutes). A tab with no rows
   for a test or guide falls back to the code. Formatting for guide text is on the Formatting tab.
   Recipe-linked questions (marked in their row) still take their right answer from the app's Recipes.
   ====================================================================================== */
var CONTENT_TABS = {
  'Test questions': ['Test (1, 2, coffee, 3, 4)', 'ID (do not edit)', 'Section', 'Question', 'Right answer', 'Wrong answer 1', 'Wrong answer 2', 'Wrong answer 3', 'Recipe-linked', 'Order', 'Active'],
  'Study guides': ['Guide (1, 2, coffee, 3, 4)', 'Chapter', 'Chapter intro (first row of a chapter)', 'Section', 'Text (see Formatting tab)', 'Order', 'Active'],
  'Study checks': ['Guide (1, 2, coffee, 3, 4)', 'Chapter', 'Question', 'Right answer', 'Wrong answer 1', 'Wrong answer 2', 'Wrong answer 3', 'Why (shown after)', 'Active']
};
function pInline_(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; })
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<i>$2</i>');
}
/** The sheet formatting → the HTML the app shows. */
function pMd_(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n'),
    out = [];
  let list = null,
    para = [],
    table = null;
  const flushPara = () => {
    if (para.length) out.push('<p>' + para.map(pInline_).join('<br>') + '</p>');
    para = [];
  };
  const flushList = () => {
    if (list) out.push('<' + list.tag + (list.cls ? ' class="' + list.cls + '"' : '') + '>' + list.items.map((x) => '<li>' + pInline_(x) + '</li>').join('') + '</' + list.tag + '>');
    list = null;
  };
  const flushTable = () => {
    if (table) {
      out.push('<table>' + table.map((r, i) => '<tr>' + r.map((c) => (i ? '<td>' : '<th>') + pInline_(c) + (i ? '</td>' : '</th>')).join('') + '</tr>').join('') + '</table>');
      table = null;
    }
  };
  const flush = () => {
    flushPara();
    flushList();
    flushTable();
  };
  const addItem = (tag, cls, txt) => {
    flushPara();
    flushTable();
    if (!list || list.tag !== tag || list.cls !== cls) {
      flushList();
      list = { tag, cls, items: [] };
    }
    list.items.push(txt);
  };
  lines.forEach((raw) => {
    const l = raw.trim();
    let m;
    if (!l) return flush();
    if ((m = l.match(/^##\s+(.*)$/))) {
      flush();
      return out.push('<h3>' + pInline_(m[1]) + '</h3>');
    }
    if ((m = l.match(/^\[\s?\]\s+(.*)$/))) return addItem('ul', 'tick', m[1]);
    if ((m = l.match(/^[-•]\s+(.*)$/))) return addItem('ul', '', m[1]);
    if ((m = l.match(/^\d+[.)]\s+(.*)$/))) return addItem('ol', 'steps', m[1]);
    if ((m = l.match(/^(Note|Tip|Warning|Key):\s*(.*)$/i))) {
      flush();
      const k = m[1].toLowerCase();
      return out.push('<div class="' + (k === 'key' ? 'key' : k === 'warning' ? 'warn' : k) + '">' + pInline_(m[2]) + '</div>');
    }
    if ((m = l.match(/^\?\?\s*(.*?)\s*\|\s*(.*)$/))) {
      flush();
      return out.push('<details class="reveal"><summary>' + pInline_(m[1]) + '</summary><p>' + pInline_(m[2]) + '</p></details>');
    }
    if (/^\|.*\|$/.test(l)) {
      flushPara();
      flushList();
      const cells = l.slice(1, -1).split('|').map((c) => c.trim());
      if (cells.every((c) => /^:?-{2,}:?$/.test(c))) return; // a |---|---| divider line
      (table = table || []).push(cells);
      return;
    }
    if ((m = l.match(/^\{\{\s*(eycalc|bcc|wheel|lineup|recipes)\s*(.*?)\s*\}\}$/i))) {
      flush();
      return out.push('{{live:' + m[1].toLowerCase() + ':' + m[2] + '}}');
    }
    if ((m = l.match(/^Formula:\s*(.*)$/i))) {
      flush();
      return out.push('<div class="formula">' + pInline_(m[1]) + '</div>');
    }
    flushList();
    flushTable();
    para.push(l);
  });
  flush();
  // live blocks become their own entries so the app can make them interactive
  const html = out.join('');
  return html.split(/(\{\{live:[^}]+\}\})/).filter(Boolean).map((p) => {
    const m = p.match(/^\{\{live:(\w+):?(.*)\}\}$/);
    if (!m) return p;
    if (m[1] !== 'recipes') return { live: m[1] };
    var spec = m[2].split(':'), o = { live: 'recipes' };
    if (spec[0].trim()) o.type = spec[0].trim();
    if (spec[1] && spec[1].trim()) o.cats = spec[1].split(',').map(function (x) { return x.trim(); }).filter(String);
    return o;
  });
}
/** HTML (as written in TrainingContent.gs) → the sheet formatting. Used once, to fill the tabs. */
function pToMd_(html) {
  let h = String(html || '').replace(/\r/g, '').replace(/\n\s*/g, ' ');
  const txt = (s) =>
    String(s)
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<(b|strong)>(.*?)<\/\1>/gi, '**$2**')
      .replace(/<(i|em)>(.*?)<\/\1>/gi, '*$2*')
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, ' ')
      .trim();
  const out = [];
  const re = /<(h3|p|ul|ol|table|div|details)([^>]*)>([\s\S]*?)<\/\1>/gi;
  let m;
  while ((m = re.exec(h))) {
    const tag = m[1].toLowerCase(),
      attrs = m[2],
      inner = m[3];
    if (tag === 'h3') out.push('## ' + txt(inner));
    else if (tag === 'p') out.push(txt(inner));
    else if (tag === 'ul' || tag === 'ol') {
      const pre = /tick/.test(attrs) ? '[ ] ' : tag === 'ol' ? null : '- ';
      const items = [],
        li = /<li[^>]*>([\s\S]*?)<\/li>/gi;
      let x,
        n = 0;
      while ((x = li.exec(inner))) items.push((pre || ++n + '. ') + txt(x[1]).replace(/\n+/g, ' '));
      out.push(items.join('\n'));
    } else if (tag === 'table') {
      const rows = [],
        tr = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
      let x;
      while ((x = tr.exec(inner))) {
        const cells = [],
          td = /<t[hd]([^>]*)>([\s\S]*?)<\/t[hd]>/gi;
        let y;
        while ((y = td.exec(x[1]))) {
          cells.push(txt(y[2]).replace(/\n+/g, ' ').replace(/\|/g, '/'));
          for (let k = Number((y[1].match(/colspan="(\d+)"/) || [])[1]) || 1; k > 1; k--) cells.push('');
        }
        rows.push('| ' + cells.join(' | ') + ' |');
      }
      out.push(rows.join('\n'));
    } else if (tag === 'div') {
      const k = (attrs.match(/class="(\w+)"/) || [])[1] || 'note';
      out.push((k === 'warn' ? 'Warning' : k === 'tip' ? 'Tip' : k === 'key' ? 'Key' : k === 'formula' ? 'Formula' : 'Note') + ': ' + txt(inner.trim()).replace(/\s*\n\s*/g, /<br/i.test(inner) ? ' · ' : ' '));
    } else if (tag === 'details') {
      const s = (inner.match(/<summary>([\s\S]*?)<\/summary>/i) || [])[1] || '';
      out.push('?? ' + txt(s) + ' | ' + txt(inner.replace(/<summary>[\s\S]*?<\/summary>/i, '')).replace(/\n+/g, ' '));
    }
  }
  return out.join('\n\n');
}

function pOn_(v) { return v === '' || v === null || v === undefined || isOn_(v); }
var PROWS_ = {}; // rows already read in this run (a big guide tab doesn't fit in the cache)
function pRows_(name) {
  if (!PROWS_[name]) PROWS_[name] = pRead_(name);
  return PROWS_[name];
}
function pRead_(name) {
  var c = CacheService.getScriptCache(), k = 'PC:' + name, hit = c.get(k);
  if (hit) { try { return JSON.parse(hit); } catch (e) {} }
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name), out = [];
  if (sh && sh.getLastRow() > 1) out = sh.getRange(2, 1, sh.getLastRow() - 1, CONTENT_TABS[name].length).getValues().map(function (r) { return r.map(function (x) { return x instanceof Date ? String(x) : x; }); });
  try { var t = JSON.stringify(out); if (t.length < 95000) c.put(k, t, 300); } catch (e) {}
  return out;
}
function pKey_(v) { return String(v == null ? '' : v).trim().toLowerCase(); }

/** A test with its questions from the Test questions tab (or the code when the tab has none for it). */
function sheetTest_(level, T) {
  var rows = pRows_('Test questions').filter(function (r) { return pKey_(r[0]) === level && String(r[3]).trim() && pOn_(r[10]); })
    .sort(function (a, b) { return (Number(a[9]) || 0) - (Number(b[9]) || 0); });
  if (!rows.length) return T;
  var links = {};
  T.q.forEach(function (x, i) { if (x[3]) links[level + '-' + (i + 1)] = x[3]; });
  var q = rows.map(function (r) {
    if (T.written) return [String(r[2]).trim(), String(r[3]).trim()];
    var x = [String(r[2]).trim(), String(r[3]).trim(), [r[4], r[5], r[6], r[7]].map(function (v) { return String(v).trim(); }).filter(String)];
    var L = links[String(r[1]).trim()];
    if (L && /^yes/i.test(String(r[8]).trim())) x.push(L); // "Off: …" = someone unlinked it, so its own right answer counts
    return x;
  }).filter(function (x) { return T.written || x[2].length >= 2; });
  return { title: T.title, written: T.written, pass: q.length === T.q.length ? T.pass : Math.ceil(q.length * 0.8), q: q };
}
function fixedQs_(key, fallback) {
  var rows = pRows_('Test questions').filter(function (r) { return pKey_(r[0]) === key && String(r[3]).trim() && pOn_(r[10]); })
    .sort(function (a, b) { return (Number(a[9]) || 0) - (Number(b[9]) || 0); });
  if (!rows.length) return fallback;
  return rows.map(function (r) { return [String(r[2]).trim(), String(r[3]).trim(), [r[4], r[5], r[6], r[7]].map(function (v) { return String(v).trim(); }).filter(String)]; })
    .filter(function (x) { return x[2].length >= 2; });
}
/** A study guide built from the Study guides and Study checks tabs, keeping the code's title and blurb. */
function sheetGuide_(level, G) {
  var rows = pRows_('Study guides').filter(function (r) { return pKey_(r[0]) === level && String(r[1]).trim() && String(r[3]).trim() && pOn_(r[6]); })
    .sort(function (a, b) { return (Number(a[5]) || 0) - (Number(b[5]) || 0); });
  if (!rows.length) return G;
  var chapters = [];
  rows.forEach(function (r) {
    var t = String(r[1]).trim(), c = chapters.filter(function (x) { return x.title === t; })[0];
    if (!c) { c = { title: t, intro: '', sections: [], check: [] }; chapters.push(c); }
    if (String(r[2]).trim()) c.intro = String(r[2]).trim();
    c.sections.push({ title: String(r[3]).trim(), b: pMd_(r[4]) });
  });
  pRows_('Study checks').filter(function (r) { return pKey_(r[0]) === level && String(r[2]).trim() && String(r[3]).trim() && pOn_(r[8]); }).forEach(function (r) {
    var c = chapters.filter(function (x) { return x.title === String(r[1]).trim(); })[0];
    if (c) c.check.push([String(r[2]).trim(), [r[3], r[4], r[5], r[6]].map(function (v) { return String(v).trim(); }).filter(String), String(r[7] || '')]);
  });
  return { title: G.title, blurb: G.blurb, minutes: G.minutes, chapters: chapters };
}
function liveTok_(b) {
  if (b.live === 'recipes') return '{{recipes ' + (b.type || '') + (b.cats ? ': ' + b.cats.join(', ') : '') + '}}';
  return '{{' + b.live + '}}';
}
/** Run once from the editor: makes the tabs and fills them from the code (only tabs that are empty). */
function setupContent() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(CONTENT_TABS).forEach(function (n) {
    var sh = ss.getSheetByName(n);
    if (!sh) { sh = ss.insertSheet(n); sh.appendRow(CONTENT_TABS[n]); sh.setFrozenRows(1); sh.getRange(1, 1, 1, CONTENT_TABS[n].length).setFontWeight('bold'); }
  });
  var put = function (n, rows) {
    var sh = ss.getSheetByName(n);
    if (sh.getLastRow() > 1 || !rows.length) return;
    // everything but Order and Active is plain text, or Sheets turns "18%" into 0.18 and "1:00pm" into a time
    CONTENT_TABS[n].forEach(function (h, i) { if (!/^(Order|Active)$/.test(h)) sh.getRange(2, i + 1, Math.max(rows.length, sh.getMaxRows() - 1), 1).setNumberFormat('@'); });
    sh.getRange(2, 1, rows.length, rows[0].length).setValues(rows).setWrap(true).setVerticalAlignment('top');
  };
  var tq = [];
  ['1', '2', '3'].forEach(function (l) {
    TESTS[l].q.forEach(function (x, i) { tq.push([l, l + '-' + (i + 1), x[0], x[1], x[2] ? x[2][0] : '', x[2] ? x[2][1] || '' : '', x[2] ? x[2][2] || '' : '', x[2] ? x[2][3] || '' : '', x[3] ? 'Yes: ' + x[3].r : '', i + 1, true]); });
  });
  COFFEE.fixed.forEach(function (x, i) { tq.push(['coffee', 'coffee-' + (i + 1), x[0], x[1], x[2][0], x[2][1] || '', x[2][2] || '', x[2][3] || '', '', i + 1, true]); });
  LEVEL4.fixed.forEach(function (x, i) { tq.push(['4', '4-' + (i + 1), x[0], x[1], x[2][0], x[2][1] || '', x[2][2] || '', x[2][3] || '', '', i + 1, true]); });
  put('Test questions', tq);
  var sg = [], sc = [], n = 0;
  ['1', '2', 'coffee', '3', '4'].forEach(function (l) {
    var G = codeGuide_(l); if (!G) return;
    G.chapters.forEach(function (c) {
      c.sections.forEach(function (s, si) {
        var text = s.b.map(function (b) { return typeof b === 'string' ? pToMd_(b) : liveTok_(b); }).filter(String).join('\n\n');
        sg.push([l, c.title, si === 0 ? c.intro || '' : '', s.title, text, ++n, true]);
      });
      (c.check || []).forEach(function (q) { sc.push([l, c.title, q[0], q[1][0], q[1][1] || '', q[1][2] || '', q[1][3] || '', q[2] || '', true]); });
    });
  });
  put('Study guides', sg);
  put('Study checks', sc);
  var f = ss.getSheetByName('Formatting') || ss.insertSheet('Formatting');
  f.clear();
  var help = [['How to format the Text column (Study guides tab)'], [''], ['## Heading'], ['- bullet'], ['1. numbered step'], ['[ ] tap-to-check item'], ['**bold**  and  *italic*'],
    ['Note: …   Tip: …   Warning: …   Key: …   Formula: …   (each makes a box)'], ['| a | b |   a table row; the first row is the header'], ['?? Question | Answer   tap to reveal'],
    ['A blank line starts a new paragraph.'], [''], ['Interactive blocks, each on its own line:'],
    ['{{recipes Drink: Espresso, Flavored Lattes}}   recipe cards from the app (type, then categories)'], ['{{recipes Prep}}   every prep recipe'],
    ['{{lineup}}   the coffees on the Coffee Lineup tab'], ['{{eycalc}}   extraction calculator'], ['{{bcc}}   brewing control chart'], ['{{wheel}}   flavor wheel'],
    [''], ['Changes show within about 5 minutes. A guide or test with no rows here uses the built-in version.']];
  f.getRange(1, 1, help.length, 1).setValues(help);
  f.getRange(1, 1).setFontWeight('bold').setFontSize(13);
  f.setColumnWidth(1, 760);
  freshContent_();
  console.log('Content tabs ready: ' + tq.length + ' test questions, ' + sg.length + ' guide sections, ' + sc.length + ' guide checks.');
}