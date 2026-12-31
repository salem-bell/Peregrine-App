/**
 * Study guides: Barista Level I, Barista Level II, Coffee Knowledge.
 * Each guide is chapters → sections → blocks. A block is HTML text, or a live block:
 *   { live: 'recipes', type: 'Drink' | 'Prep', cats: [...] }  recipe cards from the app's Recipes tab
 *   { live: 'lineup' }                                         coffee cards from the Coffee Lineup tab
 *   { live: 'eycalc' }                                         extraction calculator
 * check: [question, [RIGHT answer first, then wrong ones], why]. The page shuffles them.
 * Check questions are practice, not the test questions. Keep them different.
 * Leave codes, passwords and POS logins out: the portal opens from a link.
 */

function studyL1_() {
  return {
    title: 'Coffee & Bar Basics',
    blurb: 'What coffee is, how espresso and milk work, the core drinks, and how we take care of guests.',
    minutes: 40,
    chapters: [
      {
        title: 'What coffee is',
        intro: 'Every cup starts on a farm. Knowing the chain from plant to cup helps you make better drinks and talk to guests with confidence.',
        sections: [
          {
            title: 'A seed inside a fruit',
            b: [`
<p>A coffee "bean" isn't a bean. It's the seed of a small red or yellow fruit called a <b>coffee cherry</b>, which grows on a shrub or small tree. Most cherries hold two seeds that grow face to face, which is why a coffee bean has one flat side. When only one seed develops, it grows round; that's called a <b>peaberry</b>.</p>
<p>From the outside in, a cherry has:</p>
<ul>
<li><b>Skin</b> (red, yellow or orange when ripe)</li>
<li><b>Pulp and mucilage</b>: sweet, sticky fruit</li>
<li><b>Parchment</b>: a papery shell around each seed</li>
<li><b>Silverskin</b>: a thin film right on the seed (it comes off as "chaff" in roasting)</li>
<li><b>The seed</b>: what we roast and brew</li>
</ul>
<p>The raw, unroasted seed is called <b>green coffee</b>. Roasting turns it brown and creates almost all of the flavor and aroma you know.</p>
<div class="note"><b>Say it to a guest:</b> "Coffee is actually the seed of a fruit. The cherry around it is sweet, a little like a cranberry."</div>`]
          },
          {
            title: 'Arabica and robusta',
            b: [`
<p>There are more than a hundred kinds (species) of coffee plant, but two matter in the market:</p>
<table><tr><th></th><th>Arabica</th><th>Robusta</th></tr>
<tr><td>Native to</td><td>Ethiopia (and nearby South Sudan)</td><td>Central and West Africa</td></tr>
<tr><td>Grows best</td><td>High elevation, cooler</td><td>Low elevation, hot</td></tr>
<tr><td>Flavor</td><td>Sweeter, more aromatic, more acidity</td><td>More bitter, earthy, heavier</td></tr>
<tr><td>Caffeine</td><td>About 1.2% of the bean</td><td>Roughly twice as much</td></tr>
<tr><td>At Peregrine</td><td>Everything we serve</td><td>Never</td></tr></table>
<p>Specialty coffee is arabica. You'll mostly find robusta in old-school espresso blends and cheap supermarket coffee.</p>
<h3>Why elevation matters</h3>
<p>Higher farms are cooler, so cherries ripen slowly. Slow ripening builds denser seeds with more sugar, more acidity and more complex flavor, and cooler air means fewer pests. Shade trees over a farm can slow ripening in a similar way.</p>
<h3>What "specialty" means</h3>
<p>Only a small slice of the world's coffee (roughly 10–18%) grades as specialty, and the coffee we buy sits near the top of that slice. Specialty coffee is graded for defects in the green beans and scored by trained tasters.</p>`]
          },
          {
            title: 'How the fruit comes off: processing',
            b: [`
<p>After picking, farmers have to remove the fruit and dry the seed. How they do it changes the flavor a lot. These are the three you'll hear most:</p>
<table><tr><th>Process</th><th>What happens</th><th>Tends to taste</th></tr>
<tr><td><b>Washed</b></td><td>Fruit is removed right away; the sticky layer is fermented off in water, then the seed is dried.</td><td>Clean, clear, bright acidity. The "classic" coffee flavor.</td></tr>
<tr><td><b>Natural</b> (dry)</td><td>The whole cherry dries in the sun with the seed inside, then the dry fruit is removed.</td><td>Fruity, sweet, heavier body. Sometimes berry or wine-like.</td></tr>
<tr><td><b>Honey</b></td><td>Skin is removed but some sticky fruit is left on while drying.</td><td>Sweet, in between washed and natural.</td></tr></table>
<details class="reveal"><summary>Think about it: why would a natural taste fruitier?</summary><p>The seed dries for weeks inside the fruit, so fruit sugars and fermentation flavors have time to soak into it.</p></details>`]
          },
          {
            title: 'Myths to bust',
            b: [`
<table><tr><th>Myth</th><th>Truth</th></tr>
<tr><td>Dark roast has more caffeine.</td><td>Caffeine barely changes in roasting. Weighed out the same, light and dark roast have about the same caffeine. Dark roast just tastes "stronger" because it's roasted longer.</td></tr>
<tr><td>Espresso has more caffeine than drip.</td><td>Per ounce, yes. Per drink, usually no: a 12oz drip normally has more caffeine than a double shot.</td></tr>
<tr><td>Bitter means strong.</td><td>Bitterness comes from dark roasting or over-extraction. Strength is how concentrated the coffee is.</td></tr>
<tr><td>Coffee is best straight out of the roaster.</td><td>Fresh beans release CO₂ for days, which makes espresso unstable. We rest our espresso 3–4 weeks.</td></tr></table>
<div class="note"><b>Say it to a guest:</b> "Dark roast has about the same caffeine. If you want more of a kick, add a shot."</div>`]
          }
        ],
        check: [
          ['A guest asks why their bean has one flat side. What do you tell them?', ['Two seeds grow face to face in each cherry', 'The roaster presses them flat', 'Flat beans are robusta', 'It shows the bean is a peaberry'], 'Most cherries hold two seeds growing against each other. A peaberry is the round one that grows alone.'],
          ['Which coffee tends to be cleaner with brighter acidity?', ['A washed coffee', 'A natural coffee', 'A honey coffee', 'A robusta'], 'Washed coffees have the fruit removed before drying, so the cup is clean and clear.'],
          ['Why do high-elevation farms often grow better coffee?', ['Cherries ripen slowly in cooler air and build more sugar', 'There is more caffeine in thin air', 'The sun roasts the cherries on the tree', 'Robusta only grows up high'], 'Slow ripening gives denser seeds with more sugar and acidity.']
        ]
      },
      {
        title: 'Brewing basics',
        intro: 'All brewing does the same job: dissolving flavor out of ground coffee with water.',
        sections: [
          {
            title: 'Extraction in one page',
            b: [`
<p><b>Extraction</b> is how much of the coffee dissolves into the water. Flavors come out in an order:</p>
<ol class="steps"><li><b>Acids</b> first. Stop too early and the cup is sour and thin (<b>under-extracted</b>).</li>
<li><b>Sugars</b> next. This is sweetness and balance.</li>
<li><b>Bitter compounds</b> last. Go too long and bitterness takes over (<b>over-extracted</b>).</li></ol>
<p>You control extraction mostly with <b>grind size</b> and <b>contact time</b>. Finer grind and more time extract more; coarser grind and less time extract less.</p>
<div class="tip"><b>Rule of thumb:</b> the shorter the contact time, the finer the grind. Espresso is the finest and fastest; cold brew is coarse and takes hours.</div>`]
          },
          {
            title: 'Three ways to brew',
            b: [`
<table><tr><th>Method</th><th>How it works</th><th>Examples</th><th>Cup</th></tr>
<tr><td><b>Pressure</b></td><td>Water is forced through a packed puck</td><td>Espresso</td><td>Concentrated, heavy, crema</td></tr>
<tr><td><b>Percolation</b> (drip)</td><td>Water flows through a bed of grounds and a filter</td><td>Curtis batch brew, Origami pour-over</td><td>Clean, clear, shows acidity and aroma</td></tr>
<tr><td><b>Immersion</b></td><td>Grounds steep in water, then get separated</td><td>French press, cold brew</td><td>Fuller body, softer acidity</td></tr></table>
<h3>Our drip coffee</h3>
<p>The Curtis batch brewer uses <b>135g</b> of coffee per batch at grind setting <b>9.5</b>. Pre-weighed portions are refilled to 135g during the opening shift.</p>
<h3>Our hot teas</h3>
<table><tr><th>Tea</th><th>Leaf</th><th>Water</th><th>Steep</th></tr>
<tr><td>Black, Mango Black, Earl Grey</td><td>4g</td><td>12oz boiling, from the <b>kettle</b></td><td><b>4 min</b></td></tr>
<tr><td>Jasmine, Green, Peppermint</td><td>4g</td><td>12oz hot, from the <b>Curtis</b></td><td><b>3 min</b></td></tr></table>
<p>Green teas are delicate: boiling water and long steeps make them bitter, so they get cooler water and less time. Always ask about sweetener.</p>`]
          }
        ],
        check: [
          ['A drip batch tastes sour and thin. Which direction is it off?', ['Under-extracted', 'Over-extracted', 'Too much caffeine', 'Perfectly extracted'], 'Sour and thin means not enough dissolved; acids come out first.'],
          ['Cold brew sits for hours. What grind does it use compared to espresso?', ['Much coarser', 'Much finer', 'The same', 'It uses no grinder'], 'Long contact time needs a coarse grind.'],
          ['A guest orders a hot jasmine tea. Where does the water come from?', ['The Curtis', 'The kettle', 'The steam wand', 'The espresso group'], 'Green teas use the cooler Curtis water for 3 minutes.']
        ]
      },
      {
        title: 'Espresso',
        intro: 'The machine supplies pressure. Everything else is your job.',
        sections: [
          {
            title: 'What espresso is and our recipe',
            b: [`
<p>"Espresso" means "pressed out" in Italian. The machine pushes hot water through a tightly packed puck of finely ground coffee at about <b>9 bar</b>, roughly nine times the air pressure around us. The result is thick and concentrated, strong enough to stand up to milk.</p>
<p>The reddish-brown foam on top is <b>crema</b>: CO₂ and coffee oils. It carries aroma, but thick crema does not mean a good shot. <b>Taste decides.</b></p>
<table><tr><th>Espresso</th><th>Dose in</th><th>Time</th><th>Yield out</th></tr>
<tr><td><b>All espresso</b> (house and single origin)</td><td>{{esp:dose}}g</td><td>{{esp:time}} sec</td><td>{{esp:yield}}</td></tr></table>
<p>Every espresso drink gets one double shot ({{esp:yield}}). Weigh every dose.</p>`]
          },
          {
            title: 'Pulling a shot',
            b: [`
<ol class="steps">
<li><b>Wipe the basket clean and dry.</b> A dry basket lets the coffee seal so water can't run down the edges. Keep portafilters in the group between shots so they stay hot.</li>
<li><b>Grind and weigh the dose.</b> Grind to order; ground coffee loses aroma fast.</li>
<li><b>Distribute and tamp</b> level and firm. Wipe loose grounds off the rim. Don't overfill: the coffee swells when wet.</li>
<li><b>Purge the group</b> to flush old grounds and settle the temperature.</li>
<li><b>Lock in snug.</b> A loose fit leaks and causes channeling.</li>
<li><b>Start the shot and time it.</b></li></ol>
<h3>Reading the shot</h3>
<p>A good shot starts dark and thick, then lightens as it runs. When it turns pale yellow ("blonding"), little flavor is left. We stop by <b>yield ({{esp:yield}})</b>, not by color. If it blonds before {{esp:lo}} seconds or before {{esp:yield}}, it's running too fast.</p>
<h3>Channeling</h3>
<p>If the puck is uneven, water finds a shortcut through the weakest spot. That part over-extracts while the rest under-extracts, so the shot can taste sour and bitter at once. Even distribution and a level tamp prevent it.</p>`]
          },
          {
            title: 'Dialing in',
            b: [`
<p>At Peregrine the dose, yield and machine settings are fixed. <b>Grind size is the only dial.</b></p>
<table><tr><th>The shot is</th><th>It tastes</th><th>Fix</th></tr>
<tr><td>Fast (under {{esp:lo}} sec)</td><td>Sour, thin, watery</td><td>Grind <b>finer</b></td></tr>
<tr><td>Slow (over {{esp:hi}} sec)</td><td>Bitter, dry, harsh</td><td>Grind <b>coarser</b></td></tr>
<tr><td>In time but off</td><td>Sour and bitter at once</td><td>Probably channeling: check distribution and tamp</td></tr></table>
<ol class="steps"><li><b>Check the dose on the scale first.</b> A light dose runs fast; a heavy one runs slow.</li>
<li>Move the grind in small steps, then purge about 5g so the next dose is at the new setting.</li>
<li>Taste every dial-in shot.</li></ol>
<div class="tip"><b>When in doubt,</b> lean slightly under-extracted. Milk balances acidity, but bitterness pushes through.</div>`]
          }
        ],
        check: [
          ['Your shot hits {{esp:yield}} in {{esp:slowEx}} seconds and tastes harsh. What do you do?', ['Check the dose, then grind coarser', 'Check the dose, then grind finer', 'Stop the shot early next time', 'Add more coffee'], 'Slow and bitter means over-extracted; coarser grind speeds it up.'],
          ['What tells you if a shot is good?', ['How it tastes', 'How thick the crema is', 'How dark it looks', 'How loud the grinder is'], 'Crema doesn\'t tell you quality. Taste does.'],
          ['How much espresso goes in every espresso drink?', ['One double shot, {{esp:yield}}', 'One single shot, 0.75oz', 'Two double shots', 'It depends on the cup size'], 'Every espresso drink gets one double shot.']
        ]
      },
      {
        title: 'Milk and the core drinks',
        intro: 'Milk is most of the volume in most of our drinks, so it gets the same care as the shot.',
        sections: [
          {
            title: 'Steaming milk',
            b: [`
<p>Goals: pour only what the drink needs, make tight microfoam with a glossy surface and no visible bubbles, hit the target temperature, and finish milk and shot at the same time.</p>
<table><tr><th>Drink</th><th>Milk temperature</th></tr>
<tr><td>Latte</td><td>145–155F</td></tr><tr><td>Cappuccino</td><td>130–140F</td></tr>
<tr><td>Cortado</td><td>About 130F</td></tr><tr><td>Steamers and hot chocolate ("kid temp")</td><td>120–130F</td></tr></table>
<ol class="steps"><li>Purge the wand into the drip tray.</li>
<li>Set the tip just under the surface, a little off center, wand at a 10–30 degree angle.</li>
<li>Open the steam all the way.</li>
<li>Add air right away while the milk is cool. You want a quiet, steady hiss.</li>
<li>Once you have enough foam, lower the tip slightly and keep the milk spinning until it's hot.</li>
<li>Shut off the steam, then wipe and purge the wand.</li>
<li>Tap out big bubbles and swirl until glossy, then pour.</li></ol>
<div class="warn"><b>Kid temp is a safety rule.</b> Steamers and hot chocolates are always 120–130F so children don't get burned.</div>
<details class="reveal"><summary>Why does milk taste sweeter when it's steamed right?</summary><p>Warmth brings out the milk's natural sugar (lactose). Past about 160F the proteins break down and it starts tasting flat and cooked.</p></details>`]
          },
          {
            title: 'The core drinks',
            b: [`
<p>These cards come straight from the app's recipe list, so they're always current. Tap <b>Quiz me</b> to hide the builds and test yourself.</p>`,
              { live: 'recipes', type: 'Drink', cats: ['Espresso', 'Flavored Lattes', 'Steamers & Hot Chocolate'] },
              `<h3>Syrups in two families</h3>
<table><tr><th>Clear syrups: 32g</th><th>Dark syrups: 40g</th></tr>
<tr><td>Vanilla, lavender, juniper, Honey Simple</td><td>Mocha, brown sugar, caramel, maple, white chocolate</td></tr></table>
<p>Syrup grams are the same hot or iced unless the recipe says otherwise.</p>
<h3>Serving for here</h3>
<table><tr><th>Drink</th><th>Gets</th></tr>
<tr><td>Espresso, cortado, traditional macchiato</td><td>Spoon and a sparkling water</td></tr>
<tr><td>Cappuccino</td><td>Saucer and spoon</td></tr><tr><td>Latte</td><td>Saucer</td></tr></table>`]
          }
        ],
        check: [
          ['A parent orders a hot chocolate for their kid. What temperature?', ['120–130F', '145–155F', '130–140F', 'As hot as the wand goes'], 'Steamers and hot chocolates are always kid temp.'],
          ['Which syrup family gets 40g in a latte?', ['Dark syrups like mocha and caramel', 'Clear syrups like vanilla', 'Every syrup', 'None; all syrups are 20g'], 'Clear syrups are 32g; dark syrups are 40g.'],
          ['A cortado is served for here. What goes with it?', ['A spoon and a sparkling water', 'A saucer only', 'Nothing', 'A saucer and a straw'], 'Espresso, cortado and traditional macchiato get a spoon and sparkling water.']
        ]
      },
      {
        title: 'Hospitality and standards',
        intro: 'Our first priority is hospitality: guests should feel valued and remembered, not just served.',
        sections: [
          {
            title: 'How we serve',
            b: [`
<p>Customer service meets the basic need. <b>Hospitality</b> makes people feel welcome and remembered. We aim for hospitality.</p>
<h3>Steps of service</h3>
<ol class="steps"><li><b>Enter a prepared space.</b> Lights, music and temperature are right. Smile.</li>
<li><b>Greet with the 5ft/10ft rule.</b> Within <b>10 feet</b>, make eye contact or give guests the grace to look around, and let them know you'll be right with them. Within <b>5 feet</b>, smile, say hello and invite them in.</li>
<li><b>Discover why they're here.</b> First visit? What brought them in?</li>
<li><b>Guide them to a great product.</b> Know the menu, name a favorite or best seller, and recommend good local spots too.</li>
<li><b>Engage and delight.</b> Chat while they wait and anticipate needs.</li>
<li><b>Check in</b> for feedback.</li>
<li><b>Farewell.</b> Thank them and use their name when you can.</li></ol>
<h3>Our four promises</h3>
<p><b>Strict Sourcing</b> (we may taste twenty coffees to pick one), <b>Direct Trade</b> (real relationships with growers), <b>Precision Roasting</b> (each batch tailored and cupped) and <b>Dependability</b> (every cup meets the same standard).</p>`]
          },
          {
            title: 'Standards on shift',
            b: [`
<h3>Dress code</h3>
<ul><li><b>Required:</b> closed-toe, closed-heel shoes at all times. Slip-resistant soles are recommended.</li>
<li>Neutral, unpatterned pants (earthy tones ideal); no shorts or short skirts behind the bar.</li>
<li>Collared shirts preferred; approved nicer t-shirts allowed. Subtle graphics only. Shirts cover the belly button.</li>
<li>Aprons are optional. Hair at shoulder length or longer is tied back. Perfume and cologne stay subtle.</li></ul>
<h3>Phones, breaks, drinks</h3>
<ul><li>Personal phones stay off the bar and out of guests' sight during service.</li>
<li>Breaks are optional and scheduled by the Lead around the flow of service. Never leave the bar uncovered.</li>
<li>One shift drink per full shift, made and drunk that shift, rung in as "Shift Drink Discount."</li>
<li>Off shift: 50% off menu items for yourself (retail excluded except coffee beans). Paying for others, the discount covers two items.</li></ul>
<h3>Food safety and allergies</h3>
<ul><li>Everyone needs a Texas food handler certificate by the end of their second week.</li>
<li>Wash hands on arrival, after breaks, after trash or cash, and when switching tasks.</li>
<li>Our milks: whole, half &amp; half, oat, almond, coconut, banana and pistachio. <b>Almond and pistachio are tree nuts.</b> Pitchers and wands are shared, so if a guest asks, tell them exactly what's in the drink and that equipment is shared.</li></ul>
<h3>Attendance</h3>
<p>If you'll be late, call the Lead or Manager before your start time. If you can't work, <b>call</b> the Manager as soon as you know; a text alone isn't a call-out. Swaps need a Lead to check coverage and the Manager's final approval.</p>
<div class="note"><b>When you test:</b> the Level I test is taken within your first 4 shifts.</div>
<div class="note"><b>Level I limit:</b> until you pass Level II, you never open alone, close alone, or count and close the drawer alone. A Level II barista or Lead is always with you.</div>`]
          }
        ],
        check: [
          ['A guest walks in while you\'re finishing a drink about 8 feet away. What do you do?', ['Make eye contact and let them know you\'ll be right with them', 'Ignore them until you\'re done', 'Shout the specials', 'Ask for their order immediately'], 'Within 10 feet you acknowledge; within 5 feet you greet and invite them in.'],
          ['A guest with a tree-nut allergy asks about our milks. Which two are tree nuts?', ['Almond and pistachio', 'Oat and coconut', 'Banana and oat', 'Coconut and almond'], 'Almond and pistachio are tree nuts. Mention that equipment is shared.'],
          ['You wake up sick an hour before your shift. What do you do?', ['Call the Manager right away', 'Text a coworker to cover', 'Text the Manager and go back to sleep', 'Show up and see how it goes'], 'A call-out is a phone call to the Manager, as soon as you know.']
        ]
      }
    ]
  };
}

function studyL2_() {
  return {
    title: 'The Full Menu & Operations',
    blurb: 'Every drink and prep recipe (live from the app), the shift checklists, machine cleaning, side work, the drawer and our policies.',
    minutes: 75,
    chapters: [
      {
        title: 'How to read our recipes',
        intro: 'Level II means you can make anything on the menu and run a shift. It starts with reading a build correctly.',
        sections: [
          {
            title: 'The language of a build',
            b: [`
<ul><li><b>Grams, not pumps.</b> Every syrup is weighed on the scale. 32g and 40g are different drinks.</li>
<li><b>Drops</b> are flavor oils (blood orange, orange, lemon, lime, lavender). A drop is strong; count exactly.</li>
<li><b>"⅔ cup ice"</b> means fill the cup two-thirds with ice before building.</li>
<li><b>Same grams hot or iced</b> unless the recipe says otherwise. A 12oz hot vanilla latte and a 16oz iced one both get 32g.</li>
<li><b>Shaker mix</b> means build in the iced cup, cap with the shaker and shake to combine.</li>
<li><b>Kid temp</b> is 120–130F for every steamer and hot chocolate.</li></ul>
<h3>Syrup families</h3>
<table><tr><th>Clear: 32g</th><th>Dark: 40g</th></tr>
<tr><td>Vanilla, lavender, juniper, Honey Simple</td><td>Mocha, brown sugar, caramel, maple, white chocolate</td></tr></table>
<p>Cortados and cappuccinos only get syrup if the guest asks for it, and less than a latte because the drinks are smaller.</p>
<h3>Espresso</h3>
<table><tr><th></th><th>Dose</th><th>Time</th><th>Yield</th></tr><tr><td>All espresso (house and single origin)</td><td>{{esp:dose}}g</td><td>{{esp:time}} sec</td><td>{{esp:yield}}</td></tr></table>
<div class="note">The menu cards in the next chapters come live from the app's recipe list. If a recipe changes in the app, it changes here and on the test.</div>`]
          }
        ],
        check: [
          ['An iced caramel latte is 16oz. How does its syrup compare to a 12oz hot one?', ['Same grams', 'More syrup because it\'s bigger', 'Less syrup because ice dilutes it', 'Half the syrup'], 'Syrup grams are the same hot or iced.'],
          ['A guest asks for vanilla in a cappuccino. What\'s true?', ['It gets less syrup than a latte', 'It gets 32g like a latte', 'Cappuccinos can\'t be flavored', 'It gets 40g'], 'Small drinks get less syrup, and only when asked.']
        ]
      },
      {
        title: 'The drink menu',
        intro: 'Study the cards by category. Use Quiz me to flip them over and test yourself until you can say each build without looking.',
        sections: [
          {
            title: 'Espresso drinks and lattes',
            b: [{ live: 'recipes', type: 'Drink', cats: ['Espresso', 'Flavored Lattes', 'Signature Lattes'] },
              `<h3>Watch for</h3>
<ul><li><b>Honey Cinnamon:</b> the cinnamon goes into the espresso before you pour.</li>
<li><b>Caramel Macchiato</b> uses two syrups. Know both amounts.</li>
<li>Signature lattes with drops: syrup and drops go in the cup first, then the shot over them.</li></ul>`]
          },
          {
            title: 'Tea, chai and matcha',
            b: [{ live: 'recipes', type: 'Drink', cats: ['Teas & Tea Lattes'] },
              `<h3>Watch for</h3>
<ul><li><b>London Fog</b> is steamed all together with more aeration than a latte.</li>
<li><b>Chai</b> is steamed with extra air. "+Spice" is a set number of shakes; check the card.</li>
<li><b>Colorado vs. Sangre Sunrise:</b> same build, different tea. Colorado uses Mango Black; Sangre uses plain Black.</li>
<li>Hot matcha milk gets steamed hotter than normal.</li></ul>`]
          },
          {
            title: 'Steamers, brewed coffee and pour-over',
            b: [{ live: 'recipes', type: 'Drink', cats: ['Steamers & Hot Chocolate', 'Brewed Coffee'] },
              `<h3>The Origami pour-over</h3>
<p>The pour-over is a percolation brew: water flows through a bed of coffee in a paper filter. Follow the card's dose, water, temperature and pour schedule exactly so the only thing you ever change is the grind.</p>
<ol class="steps"><li>Rinse the paper filter with hot water and dump the rinse water. This removes paper taste and preheats.</li>
<li>Add the coffee and level the bed with a gentle shake.</li>
<li>Tare the scale and have the timer ready.</li>
<li>Pour 80g every 30 seconds in one slow circle from the center out, finishing in the center. The first 80g is the <b>bloom</b>: fresh coffee releases CO₂ that would otherwise push water away.</li>
<li>Let it drain completely. It should finish between 3:00 and 4:00.</li>
<li>For here: swirl, pour half into a 10oz mug, serve with the carafe on a wooden plate.</li></ol>
<table><tr><th>Finishes</th><th>Tastes</th><th>Change</th></tr>
<tr><td>Under 3:00</td><td>Sour or thin</td><td>Grind finer</td></tr>
<tr><td>Over 4:00</td><td>Bitter or dry</td><td>Grind coarser</td></tr></table>
<p>Change only the grind. Keep the dose, water and pours the same, or you won't know what fixed it.</p>`]
          },
          {
            title: 'Lemonades, craft drinks and cream sodas',
            b: [{ live: 'recipes', type: 'Drink', cats: ['Lemonades', 'Craft Drinks', 'Cream Sodas'] },
              `<h3>Watch for</h3>
<ul><li><b>Blue spirulina</b> is in exactly two drinks. Find them on the cards.</li>
<li>Lightning Bolt is a Ginger Beer with a shot; Thunderbolt is its own build; Whiskeybolt is a Thunderbolt with barrel-aged espresso.</li>
<li>Cream sodas: sparkling water (or Spindrift) goes on last so it keeps its fizz.</li></ul>`]
          }
        ],
        check: [
          ['What\'s the only difference between a Colorado Sunrise and a Sangre Sunrise?', ['The tea: Mango Black vs. plain Black', 'The syrup: strawberry vs. raspberry', 'One is hot, one is iced', 'The amount of ice'], 'Same build, different iced tea.'],
          ['A pour-over drains at 4:40 and tastes dry. What do you change next time?', ['Grind coarser and keep everything else the same', 'Use less coffee', 'Pour faster', 'Use hotter water'], 'Slow and bitter means too fine. Change only the grind.'],
          ['Why do we pour a bloom first on a pour-over?', ['Fresh coffee releases CO₂ that would push water away', 'To cool the water down', 'To rinse the filter', 'To make the cup look nicer'], 'Letting the gas escape first gives even extraction.']
        ]
      },
      {
        title: 'Prep recipes',
        intro: 'Prep runs the bar. A bad batch of syrup ruins every drink made with it, so measure exactly and follow the order of steps.',
        sections: [
          {
            title: 'Syrups, concentrates and batches',
            b: [{ live: 'recipes', type: 'Prep' },
              `<h3>Why the steps matter</h3>
<ul><li><b>Chai:</b> spices simmer first; the black tea goes in only after the heat is off. Tea added early over-extracts and turns the whole batch bitter. Strain through a strainer <b>and</b> cheesecloth; sweeteners go in while it's still hot so they dissolve.</li>
<li><b>Caramel (dulce de leche):</b> the pot can foam up and overflow right after the baking soda goes in. Never walk away from it.</li>
<li><b>Simple vs. brown sugar syrup:</b> they look alike but use different water. Check the card each time.</li>
<li><b>Matcha</b> keeps 24 hours only. The opener batches it; the closer dumps it.</li>
<li><b>Cold brew</b> uses the Mahlkönig, a toddy bag and a set brew time, then the bag gets pulled.</li></ul>
<h3>Iced tea batches</h3>
<table><tr><th>Tea</th><th>Leaf</th><th>Steep</th></tr>
<tr><td>Mango Black or Black</td><td>40g loose tea</td><td>6 minutes</td></tr>
<tr><td>Earl Grey</td><td>60g loose tea</td><td>5 minutes</td></tr></table>
<p>Brew in a ½ gal jar with a full kettle of boiling water, strain out the leaves, then top off the jug with cold water.</p>`]
          }
        ],
        check: [
          ['Why does the black tea go into chai only after the heat is off?', ['Tea added early over-extracts and makes the batch bitter', 'Hot tea makes the honey crystallize', 'It saves gas', 'The spices need to cool first'], 'Spices need the simmer; tea needs a short, gentle steep.'],
          ['What\'s the biggest danger when making caramel?', ['It can foam up and overflow after the baking soda', 'It freezes in the fridge', 'It needs a toddy bag', 'It goes bad in an hour'], 'Watch the pot closely and never leave it.'],
          ['How long does batched matcha keep?', ['24 hours', 'One week', 'Two weeks', 'Until it runs out'], 'Opener batches it, closer dumps it.']
        ]
      },
      {
        title: 'Running a shift',
        intro: 'Each shift leaves the bar ready for the next one. These are the lists you\'ll follow on the app\'s checklists.',
        sections: [
          {
            title: 'Opening',
            b: [`
<h3>Arrival to doors (about 30 minutes)</h3>
<ol class="steps"><li>Clock in.</li>
<li><b>Start drip first</b> so it brews while you work: confirm grind 9.5, brew two small batches into one carafe, then start another small batch in the second carafe.</li>
<li>Put pastries in the case and check them against the delivery receipt; take the cart to the milk room.</li>
<li>Unlock the restrooms. Fill the sani-bucket with water and sanitizer.</li>
<li>Count the drawer (<b>$200</b>) and start the register.</li>
<li>Read the closing notes and send the last closer feedback, good and bad.</li>
<li>Turn on the grinders and tamper. Bring syrups out to their spots; rinse and replace the color-coded spouts.</li>
<li><b>Dial in espresso</b> ({{esp:dose}}g, {{esp:time}} sec) and taste it.</li>
<li>Take down the "no trespassing" signs and put the small tables back on the patio.</li>
<li>Lights and music on, open sign on, unlock the door.</li></ol>
<h3>First 90 minutes after open</h3>
<ul><li>Batch matcha.</li><li>Turn on the sanitizer machine; hold "fill" for 30 seconds.</li><li>Check the whiteboard to-do list.</li><li>Refill drip portions to 135g.</li></ul>`]
          },
          {
            title: 'Mid shift and before you clock out',
            b: [`
<h3>Mid shift</h3>
<ul><li>Check the whiteboard and finish what the opener couldn't, within reason.</li>
<li>Take inventory of beverages and syrups and update the whiteboard. Organize and restock the bar fridges.</li>
<li>Make any syrups, teas or coffee needed. Anything you can't finish goes on the to-do list for the closer.</li>
<li>Wash the pastry case and replace the parchment as shelves empty.</li>
<li><b>Start the Cafiza cycle on the empty drip carafe by 1:00pm.</b></li>
<li>Start the day's side work.</li></ul>
<h3>Before you clock out (opener and mid)</h3>
<ul><li>Take out every trash can over half full. Spot sweep inside and out.</li>
<li>Wipe the outside of all fridges. Check the restrooms are clean and stocked.</li>
<li>Clean all dishes from the bus bin and prep.</li>
<li>Refill any single-origin or decaf canisters you used. Restock the bar, Grab &amp; Go and retail coffee.</li>
<li>Spot clean the front door and sliding window glass (Monday side work is the full inside-and-out clean).</li>
<li>Check towels; start laundry if the basket is half full and add "hang-dry towels" to the to-do list.</li>
<li>Split cash tips with the next shift, then check in with them before you leave.</li></ul>`]
          },
          {
            title: 'Closing',
            b: [`
<h3>Before close</h3>
<ul><li>Check the whiteboard.</li>
<li>Make sure <b>both</b> drip carafes have been through the Cafiza rinse.</li>
<li>Finish the day's side work.</li>
<li>Wipe down everything behind the bar. Restock syrups, then rinse the bottles, spouts and tray. Clean the toaster oven trays.</li>
<li><b>One hour before close</b> (5:00pm; Sunday 2:00pm): clean <b>2 of the 3</b> espresso groups. Keep 1 open for service.</li></ul>
<h3>After close (6:05pm; Sunday 3:05pm)</h3>
<ul><li>Unplug the open sign; lock every door, including the to-go window. Signs up; small blue tables inside.</li>
<li>Clean the last group, portafilters, shower screens and steam wands.</li>
<li>All syrups into the fridge. <b>Dump the matcha</b> and clean the bottle.</li>
<li>Wash and sanitize utensils, pitchers and drip mats; scrub the pitcher rinser tray.</li>
<li>Wipe the floor drains and pour hot Curtis water down them. Sweep; mop Mondays and Thursdays or as needed.</li>
<li>Reset tables and chairs. Restock and close the Grab &amp; Go. Trash out, new liners.</li>
<li>Used rags to the laundry; fresh towels out for the opener.</li>
<li><b>Count and close the drawer</b> and put the deposit in the bank bag in the milk storage room.</li>
<li>Dump the sanitizer bucket and run it through the sanitizer. Drain and turn off the dish machine.</li>
<li>Pastry cart to the front bar for the morning delivery. Restrooms wiped, restocked and locked.</li>
<li>Music off, iPad plugged in and off, lights off. Clock out and lock the side door.</li></ul>
<div class="note">Shop hours: Mon–Fri 6am–6pm · Sat 7am–6pm · Sun 7am–3pm.</div>`]
          }
        ],
        check: [
          ['You\'re opening. What do you start first, and why?', ['Drip coffee, so it brews while you do everything else', 'Dialing in espresso', 'The music', 'Counting the drawer'], 'Drip takes time; start it and work while it brews.'],
          ['It\'s a Sunday. When do you clean the first two espresso groups?', ['2:00pm', '5:00pm', '1:00pm', 'After close'], 'One hour before close: 5:00pm weekdays and Saturday, 2:00pm Sunday.'],
          ['Which of these is a closing task, not an opening one?', ['Dump the matcha', 'Batch the matcha', 'Refill drip portions to 135g', 'Read the closing notes'], 'The closer dumps the matcha; the opener batches it.']
        ]
      },
      {
        title: 'Machine cleaning',
        intro: 'Cafiza cleans everything that touches coffee. Rinza cleans everything that touches milk.',
        sections: [
          {
            title: 'Groupheads, portafilters and screens',
            b: [`
<h3>Backflushing the groups</h3>
<ol class="steps"><li>Swap the basket in each portafilter for a <b>blank</b> and add <b>1g Cafiza</b> to each blank.</li>
<li>Lock it in and run the group <b>10 seconds on, 10 seconds off, 5 times</b>.</li>
<li>Remove it, dump the water and rinse the blank.</li>
<li>Lock it back in with the blank only (no Cafiza) and run <b>10 on / 10 off × 5</b> to rinse.</li>
<li>Repeat for each group. Groups 1 and 2 go at 5pm; the last group goes after close.</li></ol>
<h3>Portafilters and baskets</h3>
<p>Baskets go into the Cafiza bucket (hot water + 2–3g Cafiza). As each group finishes, add the rest of the portafilter metal. <b>The rubber handles never touch the water.</b></p>
<h3>Shower screens</h3>
<p>Remove each screen carefully with the flathead, soak screens and screws in the Cafiza bucket for <b>10 minutes</b>, rinse and reassemble.</p>
<details class="reveal"><summary>Why the on/off cycling?</summary><p>Each "off" lets pressure release back through the group, which pulls the cleaning solution up into the parts you can't reach.</p></details>`]
          },
          {
            title: 'Steam wands, drip tray and carafes',
            b: [`
<h3>Steam wands (Rinza)</h3>
<ol class="steps"><li>1 Rinza tablet in a milk pitcher with about 10oz water.</li>
<li>Steam 30–60 seconds, or until it's boiling over.</li>
<li>Let it soak 1–2 minutes.</li>
<li>Dump the water.</li>
<li>Run steam 20 seconds to clear water and chemical.</li>
<li>Wipe the wand.</li></ol>
<h3>Finish</h3>
<p>Wash the three drip tray pieces in the sink. Rinse and dry everything from the Cafiza bucket, reassemble the portafilters and wipe down the machine body.</p>
<h3>Drip carafes (daily)</h3>
<ol class="steps"><li>Drain any coffee left in the pot.</li>
<li>Add 2–3g Cafiza and run the "Rinse," then "Large" setting.</li>
<li>Scrub with the dish scrubber.</li>
<li>Drain and run the "Rinse" cycle again.</li>
<li>Label the pot "clean."</li></ol>
<h3>Weekly deep cleans</h3>
<table><tr><th>Day</th><th>Task</th></tr>
<tr><td>Wednesday</td><td>Grinder deep clean; top of the espresso machine</td></tr>
<tr><td>Thursday</td><td>Curtis drip machine</td></tr>
<tr><td>Sunday</td><td>Steam wand descale (tips soak in Rinza)</td></tr></table>
<div class="warn">A leaking portafilter usually means a worn group gasket. Report any equipment problem that isn't an emergency to the Manager before the end of your shift.</div>`]
          }
        ],
        check: [
          ['Which product goes on the steam wands?', ['Rinza', 'Cafiza', 'Dish soap', 'Sanitizer'], 'Rinza is for milk; Cafiza is for coffee.'],
          ['What must never touch the Cafiza water?', ['The rubber portafilter handles', 'The baskets', 'The shower screens', 'The blanks'], 'Soaking ruins the handles.'],
          ['During the rinse step of a backflush, what\'s in the portafilter?', ['The blank only, no Cafiza', 'A basket with coffee', 'A blank with 1g Cafiza', 'A Rinza tablet'], 'Second round is plain water to rinse out the chemical.']
        ]
      },
      {
        title: 'Weekly side work',
        intro: 'Each day has its own deep-clean tasks, started by the mid and finished by the closer.',
        sections: [
          {
            title: 'Side work by day',
            b: [`
<table><tr><th>Day</th><th>Tasks</th></tr>
<tr><td><b>Monday</b></td><td>Scrub floor drains (covers off) · Door and window glass, inside and out · Deep clean restrooms</td></tr>
<tr><td><b>Tuesday</b></td><td>Storage room fridges (empty and wipe both) · Patio sweep and turf trash · Sugar station</td></tr>
<tr><td><b>Wednesday</b></td><td>Syrup bottles and spouts · Behind-the-bar floor (move equipment, mop) · Grinder deep clean · Top of espresso machine</td></tr>
<tr><td><b>Thursday</b></td><td>Bar fridges inside and out · Curtis drip machine · Back-bar shelves deep clean</td></tr>
<tr><td><b>Friday</b></td><td>Scrub floor drains · Patio · Sugar station</td></tr>
<tr><td><b>Saturday</b></td><td>Retail area: dust shelves, product and the top of the Grab &amp; Go</td></tr>
<tr><td><b>Sunday</b></td><td>Syrup bottles and spouts · Steam wand descale · Sugar station</td></tr></table>
<h3>Patterns that help you remember</h3>
<ul><li><b>Floor drains:</b> Monday and Friday, bookending the week.</li>
<li><b>Sugar station:</b> Tuesday, Friday and Sunday.</li>
<li><b>Syrup bottles:</b> Wednesday and Sunday.</li>
<li><b>Machines midweek:</b> grinder Wednesday, Curtis Thursday; steam wand descale is the Sunday exception.</li></ul>`]
          }
        ],
        check: [
          ['It\'s Thursday. Which machine gets its deep clean?', ['The Curtis drip machine', 'The grinder', 'The steam wands', 'The dish machine'], 'Grinder is Wednesday, Curtis is Thursday, steam wand descale is Sunday.'],
          ['Which two days are the floor drains scrubbed?', ['Monday and Friday', 'Tuesday and Thursday', 'Wednesday and Sunday', 'Saturday only'], 'Monday and Friday.'],
          ['Which day do the storage room fridges get emptied and wiped?', ['Tuesday', 'Thursday', 'Saturday', 'Monday'], 'Storage room fridges are Tuesday; bar fridges are Thursday.']
        ]
      },
      {
        title: 'The drawer and cash',
        intro: 'Level II baristas can count and close the drawer alone. That trust comes with exact steps.',
        sections: [
          {
            title: 'Closing the drawer',
            b: [`
<p>The drawer always starts the day at <b>$200</b>. Log in on the Cashier's profile (your Lead will show you).</p>
<ol class="steps"><li><b>Close open tickets.</b> An open ticket for Amy, Tim or Kahles is not voided: write each amount on a dated sheet labeled "Kahles Tab," which goes with the deposit. Void every other open ticket with the most relevant reason.</li>
<li><b>Close out pending tips</b> for the day.</li>
<li><b>Count and Close → Count Bills.</b> Enter the number of bills in each denomination (four $20s → enter 4).</li>
<li><b>Round to the nearest dollar.</b> Everything above $200 is the deposit. Example: $242.30 rounds to $242, so $42 is the deposit and $200.30 stays.</li>
<li>With the drawer at $200 and the deposit set aside, <b>Print Summary</b>.</li>
<li><b>Wrap the deposit</b> in the summary receipt (with the Kahles Tab sheet if there is one), wrap it again in receipt paper, write the date, your name and the amount, and put it in the bank bag in the milk storage room.</li>
<li>Clock out the Cashier's profile.</li></ol>`]
          },
          {
            title: 'When the count is off, and tips',
            b: [`
<ol class="steps"><li><b>Recount</b> before anything else.</li>
<li>Still off by <b>$5 or less</b> (over or short): write the amount, date, shift and cashier on a note attached to the deposit.</li>
<li>Still off by <b>more than $5</b>: log it <b>and</b> tell the Manager the same day.</li>
<li>If the same register or cashier is off again, the Manager hears about it even under $5.</li></ol>
<div class="warn">Never cover a shortage with tips or your own money so it "comes out even." A hidden shortage can't be fixed.</div>
<h3>Tips</h3>
<p><b>Cash tips</b> come out of the jar at every shift change. When the next shift arrives, the outgoing barista takes what has built up; when they leave, they split anything collected during the overlap with the person still on. <b>Card tips</b> are split automatically by tipped hours. Training shifts 1–4 aren't in the tip pool; 5–8 are. Managers don't share in the tip pool.</p>`]
          }
        ],
        check: [
          ['The drawer counts $251.70. How much is the deposit?', ['$52', '$51.70', '$51', '$251.70'], '$251.70 rounds to $252, so $52 comes out for the deposit and $199.70 stays in the drawer.'],
          ['After a recount you\'re $3 short. What do you do?', ['Attach a note with the amount, date, shift and cashier', 'Call the Manager right away', 'Make it up from tips', 'Nothing'], '$5 or less gets logged on a note with the deposit.'],
          ['An open ticket at close says "Tim." What do you do?', ['Write it on the dated Kahles Tab sheet; don\'t void it', 'Void it', 'Charge it to the shift drink', 'Leave it open'], 'Amy, Tim and Kahles tickets go on the Kahles Tab sheet.']
        ]
      },
      {
        title: 'Hospitality and policy for Level II',
        intro: 'You\'re now someone newer baristas look to. Know the rules as well as the recipes.',
        sections: [
          {
            title: 'What changes at Level II',
            b: [`
<ul><li>You can <b>open and close alone</b> and count the drawer alone.</li>
<li>You'll be paired with Level I baristas, who can't open, close or count the drawer alone. When you work with one, you verify their drawer count.</li>
<li>The Level II test is taken and graded automatically here in the portal. Nobody signs it.</li>
<li>The Level II raise, +$0.50/hr ($10.50 total), comes only when all three are true: you've passed the <b>Level II test</b>, you've passed the <b>Coffee Knowledge test</b>, and a <b>Lead or Manager acknowledges</b> you're proficient on shift.</li>
<li>A Lead or Manager can retest you in person or watch you on shift to decide whether you're ready, even after you pass online.</li></ul>
<h3>Greeting: 5ft/10ft</h3>
<p>Within 10 feet: eye contact, or give them the grace to look around, and let them know you'll be right with them. Within 5 feet: smile, say hello and invite them in.</p>
<h3>Dress code</h3>
<p>Closed-toe, closed-heel shoes are <b>required</b>; slip-resistant soles are recommended. Aprons are optional. Collared shirts are preferred, not required.</p>
<h3>Scheduling</h3>
<p>Arrange a swap with a teammate, send it to a Lead to check coverage and hours, and wait for the Manager's final approval. On a slow shift a Lead may send someone home early or call off a shift; your timecard shows the hours you actually worked.</p>
<h3>Guest reviews</h3>
<p>When a guest has had a great experience, invite them to leave us a review. Never ask them to mention you or a teammate by name, and never offer anything in exchange for a review.</p>`]
          }
        ],
        check: [
          ['Which of these is required by the dress code?', ['Closed-toe, closed-heel shoes', 'An apron', 'A collared shirt', 'Slip-resistant soles'], 'Shoes are required; the others are optional or recommended.'],
          ['You want to swap Saturday with a coworker. Who gives the final OK?', ['The Manager', 'The Lead on shift', 'Your coworker', 'Nobody; just swap'], 'Leads check coverage; the Manager approves.'],
          ['You passed the Level II test online. When does the Level II raise start?', ['After you\'ve also passed Coffee Knowledge and a Lead or Manager acknowledges your proficiency', 'Right away', 'After a Lead signs your test', 'After 30 days'], 'All three: Level II test, Coffee Knowledge test, and a Lead or Manager\'s acknowledgment.'],
          ['A guest loves their drink. What\'s okay to say about reviews?', ['Invite them to leave us a review, without asking them to name you', 'Ask them to mention you by name', 'Offer a free cookie for a review', 'Never mention reviews'], 'Invite reviews from happy guests, but never ask for names and never offer anything for one.']
        ]
      }
    ]
  };
}

function studyCoffee_() {
  return {
    title: 'Knowing Our Coffee',
    blurb: 'Processing, origins, how to read a bag, how to talk to guests, and every coffee on our current lineup.',
    minutes: 35,
    chapters: [
      {
        title: 'Processing in depth',
        intro: 'How the fruit comes off the seed is one of the biggest influences on flavor, after the variety and the farm itself.',
        sections: [
          {
            title: 'Washed, natural, honey and experimental',
            b: [`
<table><tr><th>Process</th><th>What happens</th><th>Flavor tendency</th></tr>
<tr><td><b>Washed</b></td><td>Fruit removed right away; seeds ferment in water to strip the sticky layer, then dry</td><td>Clean, clear acidity, traditional "coffee" flavor</td></tr>
<tr><td><b>Natural</b> (dry)</td><td>Whole cherry dries in the sun with the seed inside</td><td>Fruity, sweet, heavier body</td></tr>
<tr><td><b>Honey</b></td><td>Skin removed, some sticky fruit (mucilage) left on while drying</td><td>Sweet, floral, between washed and natural</td></tr>
<tr><td><b>Controlled fermentation</b></td><td>The coffee is inoculated with selected yeast (or bacteria) developed for coffee, often sealed in tanks or bags, so results are repeatable</td><td>Varies with the strain; often more pronounced fruit</td></tr>
<tr><td><b>Co-ferments and infusions</b></td><td>A foreign ingredient (fruit, spice, flavoring) is added during fermentation or drying</td><td>Intense flavors that partly come from outside the coffee</td></tr></table>
<div class="note"><b>All coffee is fermented.</b> Most is fermented by the wild yeasts already on the fruit, which is uncontrolled. "Anaerobic" on a bag usually just means it fermented sealed. Every farm defines these newer processes a little differently, so check what the producer actually did before describing one to a guest.</div>
<h3>Why process changes flavor</h3>
<p>The fruit and mucilage are full of sugars. The longer they stay in contact with the seed while it ferments and dries, the more fruity, winey flavors develop. Washing removes them early, so the seed's own character (and the farm's) shows more clearly.</p>
<details class="reveal"><summary>A guest says natural coffees taste "funky." Is that bad?</summary><p>Not necessarily. Naturals can taste intensely fruity, even boozy. It's a style. Point them to a washed coffee if they want something cleaner.</p></details>`]
          }
        ],
        check: [
          ['A coffee is described as dried with some sticky fruit left on. Which process?', ['Honey', 'Washed', 'Natural', 'Wet-hulled'], 'Honey: skin off, mucilage on.'],
          ['Which process lets the seed\'s own character show most clearly?', ['Washed', 'Natural', 'Co-ferment', 'Honey'], 'Washing removes the fruit early.']
        ]
      },
      {
        title: 'Origins',
        intro: 'Where coffee grows shapes how it tastes. These are generalizations; farm, variety, process and roast all change the cup.',
        sections: [
          {
            title: 'What to expect from where',
            b: [`
<table><tr><th>Region</th><th>Countries</th><th>Typical flavors</th></tr>
<tr><td><b>East Africa</b></td><td>Ethiopia, Uganda, Burundi, Kenya</td><td>Bright, acidic, fruity, tea-like, citrus, berries</td></tr>
<tr><td><b>South America</b></td><td>Colombia, Panama, Peru</td><td>Balanced, caramel, red fruit, cocoa, brown sugar, medium acidity</td></tr>
<tr><td><b>Central America</b></td><td>Guatemala, Honduras, Costa Rica, El Salvador</td><td>Chocolate, nuts, apple, citrus</td></tr>
<tr><td><b>Brazil</b></td><td>The largest producer</td><td>Nutty, chocolate, low acidity, full body; often the base of espresso blends</td></tr>
<tr><td><b>Asia</b></td><td>India, Sumatra, Vietnam, Papua New Guinea</td><td>Earthy, herbal, floral, baking spice, lower acidity</td></tr></table>
<h3>Matching a guest to a coffee</h3>
<ul><li>"Bright, fruity, tea-like" → start in East Africa.</li>
<li>"Smooth, chocolatey, not acidic" → a Brazil-based blend.</li>
<li>"Balanced, sweet, a little fruit" → Colombia or Central America.</li></ul>
<h3>Elevation</h3>
<p>Higher farms are cooler, so cherries ripen slowly. That tends to produce denser seeds with more sugar, acidity and complexity, and fewer defects.</p>`]
          }
        ],
        check: [
          ['A guest wants something low in acidity with chocolate and nuts. Best place to start?', ['A Brazil-based blend', 'A washed Kenyan', 'An Ethiopian natural', 'A light Burundi'], 'Brazil is nutty, chocolatey and low in acidity.'],
          ['Which region is known for bright, tea-like coffees?', ['East Africa', 'Asia', 'Brazil', 'Central America'], 'Ethiopia and Kenya especially.']
        ]
      },
      {
        title: 'Reading a coffee',
        intro: 'Every coffee comes with the same few facts. Know what each means and you can describe any coffee, including next season\'s.',
        sections: [
          {
            title: 'Single origin, blend, decaf',
            b: [`
<p><b>Single origin</b> comes from one place: one farm, one washing station, or one cooperative or community. It tastes like that place, that process and that season.</p>
<p>A <b>blend</b> combines coffees from more than one origin to hit a flavor and keep it steady all year. Ours often pair a Brazil base with a Central American coffee.</p>
<p><b>Decaf</b> is green coffee with the caffeine removed before roasting. <b>Swiss Water</b> decaf uses only water, no chemical solvents. Decaf isn't caffeine-free; a little remains.</p>`]
          },
          {
            title: 'Who grew it',
            b: [`
<table><tr><th>On the bag</th><th>What it means</th></tr>
<tr><td>A farm and a producer</td><td>One family or estate grew the coffee: a named farm (finca) and the person who runs it.</td></tr>
<tr><td>A washing station</td><td>A mill that buys cherry from many nearby smallholder farmers and processes it. The station operator is named, but didn't grow every cherry.</td></tr>
<tr><td>A cooperative or community</td><td>A group of smallholders who sell together. On these lots, the group is the producer.</td></tr>
<tr><td>An importer or exporter</td><td>Companies that buy, ship and sell green coffee. They are <b>not</b> the producer.</td></tr></table>
<div class="warn"><b>Never guess about sourcing.</b> Don't call a coffee direct trade, single-farm or anything else the bag doesn't say. If you don't know, check the bag or peregrineroasters.com, or tell the guest you'll find out.</div>`]
          }
        ],
        check: [
          ['A bag names an exporter, an importer and a cooperative of 200 farmers. Who\'s the producer?', ['The cooperative', 'The exporter', 'The importer', 'The roaster'], 'Importers and exporters move coffee; they don\'t grow it.'],
          ['What does a washing station do?', ['Buys cherry from nearby farmers and processes it', 'Grows only washed coffee', 'Roasts coffee for export', 'Cleans the roaster'], 'It\'s a mill serving many smallholders.']
        ]
      },
      {
        title: 'Talking to guests',
        intro: 'You don\'t need to lecture. One sentence lands better than five.',
        sections: [
          {
            title: 'Describing a coffee in three steps',
            b: [`
<ol class="steps"><li><b>Where it's from and how it was processed:</b> "a natural from Peru," "a washed Ethiopian."</li>
<li><b>One or two tasting notes</b> from the bag, in plain words.</li>
<li><b>One fact about who grew it</b>, only if the guest wants more.</li></ol>
<p>Example: "This one's a washed Colombian, so it's clean and caramel-sweet. It comes from a small family farm in Huila."</p>
<h3>Tasting notes</h3>
<p>Notes like "cherry" or "chocolate" describe flavors the coffee reminds tasters of. Nothing is added. Notes come from the flavor wheel: start broad (fruity, sweet, nutty) and get specific (citrus, then lemon).</p>`,
              { live: 'wheel' }]
          }
        ],
        check: [
          ['A guest asks if the "blueberry" coffee has blueberry added. What do you say?', ['No; it\'s a flavor the coffee naturally reminds tasters of', 'Yes, a little syrup', 'Only in the latte', 'Yes, it\'s infused'], 'Tasting notes describe the coffee itself.']
        ]
      },
      {
        title: 'Our current lineup',
        intro: 'These cards come live from the Coffee Lineup the Manager keeps up to date. The test asks about these coffees, so learn each one.',
        sections: [
          {
            title: 'The coffees on our menu',
            b: [{ live: 'lineup' }, `<div class="tip">Use <b>Quiz me</b> to hide the details and test yourself: name, notes, origin, process and producer.</div>`]
          }
        ]
      }
    ]
  };
}