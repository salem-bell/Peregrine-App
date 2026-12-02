/**
 * Study guide: Level IV, In-Depth Coffee Knowledge (part 2 of 2).
 * Chapters 6–11: roasting, brewing science, water, espresso and grinding,
 * sensory science, cupping and the Coffee Value Assessment.
 * studyL4_() in Study_L4a.gs joins these to part 1.
 */

function l4b_() {
  return [
    {
      title: 'Roasting',
      intro: 'Green coffee tastes like grass and smells like hay. Roasting creates nearly all of the 1,000-plus aroma compounds found in a cup.',
      sections: [
        {
          title: 'Heat and roasters',
          b: [`
<p>Heat reaches the beans three ways:</p>
<ul><li><b>Conduction:</b> contact with hot metal (the drum).</li>
<li><b>Convection:</b> hot air moving through and around the beans. The main heat source in most modern roasters.</li>
<li><b>Radiation:</b> heat radiating from hot surfaces.</li></ul>
<table><tr><th>Roaster type</th><th>How it heats</th></tr>
<tr><td>Drum roaster</td><td>Beans tumble in a rotating drum heated from outside, with hot air drawn through. A mix of conduction and convection. The most common specialty design.</td></tr>
<tr><td>Fluid-bed (air) roaster</td><td>A stream of hot air lifts and roasts the beans. Almost all convection; fast and even.</td></tr></table>
<p>The roaster controls the <b>energy</b> going in (gas or electric power), the <b>airflow</b> (which moves heat and removes smoke and chaff), and on many machines the drum speed. A roast is a plan for how fast the beans heat at each stage.</p>`]
        },
        {
          title: 'The stages of a roast',
          b: [`
<table><tr><th>Stage</th><th>Bean temp (approx.)</th><th>What's happening</th></tr>
<tr><td><b>Charge and turning point</b></td><td>Beans enter a hot drum; probe reading drops, then turns up</td><td>The probe reads cool beans; the lowest point is the "turning point."</td></tr>
<tr><td><b>Drying</b></td><td>Up to about 150–160°C (300–320°F)</td><td>Water evaporates. Beans go from green to pale yellow and smell like hay and bread.</td></tr>
<tr><td><b>Maillard / browning</b></td><td>About 150°C to first crack</td><td>Sugars and amino acids react; color moves from yellow to tan to brown; aromas build fast. Caramelization begins in the later part.</td></tr>
<tr><td><b>First crack</b></td><td>About 196–205°C (385–400°F)</td><td>An audible pop, like popcorn. Steam and CO₂ pressure inside the bean fracture its cell structure. Beans expand and release chaff.</td></tr>
<tr><td><b>Development</b></td><td>From first crack to drop</td><td>Flavors develop and balance. Most specialty light-to-medium roasts end in this window.</td></tr>
<tr><td><b>Second crack</b></td><td>About 224–230°C (435–445°F)</td><td>A quieter, faster crackle as the bean's structure breaks down further. Oils migrate to the surface. Roast flavors take over from origin flavors.</td></tr></table>
<p>Beans lose about 12–20% of their weight (mostly water, plus CO₂ and volatiles), and grow in volume by 50–100%, getting lighter and more porous.</p>`]
        },
        {
          title: 'The chemistry of roasting',
          b: [`
<h3>The Maillard reaction</h3>
<p>A family of reactions between <b>reducing sugars</b> (such as glucose and fructose) and <b>amino acids</b>. Sucrose isn't a reducing sugar itself, but heat splits it into glucose and fructose, which then react. Maillard reactions create brown pigments called <b>melanoidins</b> (color and body) and hundreds of aroma compounds, including nutty, roasty <b>pyrazines</b>. The related <b>Strecker degradation</b> turns amino acids into aldehydes with malty, chocolate and fruity aromas.</p>
<h3>Caramelization</h3>
<p>The heat breakdown of sugars on their own, mainly <b>sucrose</b>, beginning around 160–180°C. It produces caramel-like compounds and furans, color, some bitterness, and <b>acids</b>. Sucrose drops sharply through the roast; very dark roasts have almost none left, which is why they lose sweetness.</p>
<h3>What happens to the acids</h3>
<table><tr><th>Acid</th><th>Through the roast</th></tr>
<tr><td>Chlorogenic acids</td><td>Break down steadily, losing most of their content in dark roasts. Products include quinic and caffeic acids and bitter compounds (lactones and phenylindanes).</td></tr>
<tr><td><b>Acetic and formic</b></td><td><b>Formed</b> as sugars break down early in the roast, peaking around light-medium roasts, then declining as they evaporate in darker roasts.</td></tr>
<tr><td>Citric and malic</td><td>Present in green coffee; decline as roasting continues.</td></tr>
<tr><td>Quinic</td><td>Rises as CGAs break down. Adds astringency and dryness. It also rises when brewed coffee sits on a hot plate, part of why held coffee turns harsh.</td></tr>
<tr><td>Phosphoric</td><td>Stable.</td></tr></table>
<h3>Trigonelline, caffeine and CO₂</h3>
<p>Trigonelline becomes niacin and aromatic pyridines. Caffeine stays nearly unchanged. Large amounts of <b>CO₂</b> form and stay trapped in the bean, released over the following days (degassing).</p>
<details class="reveal"><summary>Put it together: why does a medium roast taste sweeter than a very dark roast of the same coffee?</summary><p>A medium roast has developed caramel and Maillard sweetness but kept some sucrose and fruit acids. A very dark roast has burned through the sucrose, broken down the fruit acids and built up roast-derived bitterness.</p></details>`]
        },
        {
          title: 'Reading a roast profile',
          b: [`
<p>Roasters log bean temperature over time and plot it as a curve.</p>
<table><tr><th>Measure</th><th>Meaning</th></tr>
<tr><td>Charge temperature</td><td>Drum temperature when beans go in.</td></tr>
<tr><td>Turning point</td><td>Lowest probe reading after charge, when the beans start heating the probe again.</td></tr>
<tr><td><b>Rate of rise (RoR)</b></td><td>How fast bean temperature is climbing (degrees per minute). A smoothly declining RoR is generally a goal; a sudden flattening ("stall") or spike can cause flavor problems.</td></tr>
<tr><td>Dry end / yellowing</td><td>End of the drying phase.</td></tr>
<tr><td>First crack</td><td>Start of development.</td></tr>
<tr><td><b>Development time</b> and <b>DTR</b></td><td>Development time is the time from first crack to the end of the roast. <b>Development time ratio</b> is that time as a <b>percentage of total roast time</b>. Many specialty roasts land around 15–25%.</td></tr>
<tr><td>Drop temperature</td><td>Bean temperature when the roast ends.</td></tr>
<tr><td>Color</td><td>Measured by instruments like the Agtron; <b>higher numbers mean lighter</b> roasts.</td></tr>
<tr><td>Weight loss</td><td>Percentage of weight lost; rises with roast degree.</td></tr></table>
<p>Example: a roast of 10:00 with first crack at 8:15 has 1:45 of development, and a DTR of 105 ÷ 600 = 17.5%.</p>
<h3>Roast defects</h3>
<table><tr><th>Defect</th><th>Cause</th><th>Cup</th></tr>
<tr><td>Underdeveloped</td><td>Too little time or heat after first crack</td><td>Grassy, sour, peanut, bready</td></tr>
<tr><td>Baked</td><td>RoR stalled or roast dragged out too long</td><td>Flat, papery, dull, little sweetness</td></tr>
<tr><td>Scorched</td><td>Drum too hot at charge</td><td>Smoky, burnt spots on the bean's face</td></tr>
<tr><td>Tipped</td><td>Too much heat early</td><td>Burnt tips on the bean ends; ashy</td></tr></table>`]
        },
        {
          title: 'After the roast: degassing and staling',
          b: [`
<p>Freshly roasted coffee is full of CO₂. In the first days it escapes quickly, which is why fresh coffee "blooms" in a pour-over and why very fresh espresso is unstable and bubbly. Most filter coffees taste best after resting a few days to a couple of weeks; espresso often benefits from longer. At Peregrine we rest espresso 3–4 weeks.</p>
<h3>Staling</h3>
<p>Coffee goes stale mainly through <b>oxygen</b> (lipids and aroma compounds oxidize), plus <b>moisture</b>, <b>heat</b> and <b>light</b>. Volatile aromas also simply escape. Grinding multiplies surface area, so ground coffee stales in minutes to hours rather than weeks.</p>
<ul><li>Store whole beans airtight, cool, dark and dry.</li>
<li>One-way valves let CO₂ out without letting air in. Nitrogen flushing pushes oxygen out of bags.</li>
<li>Freezing airtight, single-use portions works well; repeated thawing causes condensation.</li></ul>`]
        }
      ],
      check: [
        ['A roast lasts 12:00 and first crack starts at 9:36. What\'s the DTR?', ['20%', '12%', '24%', '80%'], '2:24 of development is 144 seconds; 144 ÷ 720 = 20%.'],
        ['Which reaction joins reducing sugars with amino acids?', ['Maillard', 'Caramelization', 'Strecker only', 'Oxidation'], 'Caramelization involves sugars alone.'],
        ['A roast\'s RoR flattened for two minutes and the coffee tastes flat and papery. Likely defect?', ['Baked', 'Scorched', 'Tipped', 'Quaker'], 'A stall drags the roast out and flattens flavor.'],
        ['On an Agtron scale, a higher number means:', ['A lighter roast', 'A darker roast', 'More caffeine', 'More moisture'], 'Higher reflectance means lighter.']
      ]
    },
    {
      title: 'Brewing science',
      intro: 'Two numbers describe any cup: how strong it is and how much was extracted. Every brewing decision moves one or both.',
      sections: [
        {
          title: 'Strength and extraction',
          b: [`
<p><b>Strength</b> is the concentration of dissolved coffee in the cup, measured as <b>total dissolved solids (TDS)</b>, in percent. A typical filter coffee is about 1.15–1.45% TDS (the rest is water). Espresso runs roughly 8–12%.</p>
<p><b>Extraction yield (EY)</b> is the share of the dry coffee grounds that dissolved into the drink:</p>
<div class="formula">Extraction yield (%) = beverage mass × TDS ÷ dose</div>
<p>Only about 30% of a roasted bean can dissolve at all; the rest is insoluble fiber. Good extraction takes roughly 18–22% of the dose.</p>
<h3>Worked examples</h3>
<ul><li>A pour-over made with 20g of coffee yields 320g of beverage at 1.25% TDS. Dissolved coffee = 320 × 0.0125 = 4.0g. EY = 4.0 ÷ 20 = <b>20%</b>.</li>
<li>An espresso from a 17.5g dose yields 38g at 9.5% TDS. Dissolved = 38 × 0.095 = 3.61g. EY = 3.61 ÷ 17.5 = <b>20.6%</b>.</li></ul>`,
            { live: 'eycalc' },
            `<h3>Brew ratio</h3>
<p>The ratio of coffee to water. Our Origami uses 25g to 400g water, 1:16. More coffee per water raises strength. Ratio also nudges extraction: with more water per gram, there's more solvent to carry solids away, so EY tends to rise slightly.</p>
<h3>Water the grounds keep</h3>
<p>Spent grounds hold on to roughly twice their dry weight in water. So 400g of water over 25g of coffee gives about 350g of brewed coffee. That's why EY uses the <b>beverage</b> mass, not the water you poured.</p>`]
        },
        {
          title: 'The brewing control chart',
          b: [`
<p>The <b>Coffee Brewing Control Chart</b>, developed from research in the 1950s and used by the SCA, plots strength (TDS, up the side) against extraction (EY, across the bottom). Diagonal lines show brew ratios.</p>`,
            { live: 'bcc' },
            `<h3>Reading the chart</h3>
<p>Try the buttons and watch the dot. <b>Grinding finer or coarser</b> slides the cup along its brew-ratio line: extraction and strength move together. <b>More or less coffee</b> jumps it to a different ratio line. <b>Adding water after brewing</b> drops it straight down: weaker, with the same extraction. That's why you fix a sour, weak cup by grinding finer, and a bitter, strong one by grinding coarser or using less coffee.</p>
<ul><li>The SCA's classic target box for filter coffee sits around <b>18–22% EY</b> and about <b>1.15–1.35% TDS</b>. European standards set the strength range somewhat higher.</li>
<li>Below 18%: under-extracted (sour, thin, salty, lacking sweetness). Above 22%: over-extracted (bitter, astringent, hollow, dry).</li>
<li>Below the target strength: weak, watery. Above it: strong, heavy.</li></ul>
<table><tr><th>Change</th><th>Main effect</th></tr>
<tr><td>Grind finer (same ratio)</td><td><b>Raises extraction</b>, and with it strength a little</td></tr>
<tr><td>Grind coarser</td><td>Lowers extraction</td></tr>
<tr><td>More coffee, same water</td><td>Raises strength (and lowers EY slightly)</td></tr>
<tr><td>Add water after brewing</td><td>Lowers strength only; extraction already happened</td></tr></table>
<p>Recent SCA-funded research at UC Davis found that people's preferences spread widely across the chart: some prefer stronger, some lighter, some higher extraction. The chart is a map, not a single "correct" point. Our recipes choose a point on purpose, and our job is to hit it consistently.</p>`]
        },
        {
          title: 'The variables you control',
          b: [`
<table><tr><th>Variable</th><th>Effect on extraction</th></tr>
<tr><td>Grind size</td><td>Finer = more surface area and slower flow = more extraction. The most powerful variable.</td></tr>
<tr><td>Contact time</td><td>Longer = more extraction.</td></tr>
<tr><td>Temperature</td><td>Hotter water dissolves more and faster. SCA recommends about 195–205°F (90.5–96°C) at the grounds.</td></tr>
<tr><td>Agitation</td><td>Stirring or turbulent pouring speeds extraction.</td></tr>
<tr><td>Ratio</td><td>Mainly strength; more water slightly raises EY.</td></tr>
<tr><td>Water chemistry</td><td>Minerals help extract; alkalinity changes perceived acidity (chapter 8).</td></tr>
<tr><td>Filter</td><td>Paper traps oils and fines (clean cup); metal and cloth let more through (heavier body).</td></tr></table>
<h3>Percolation vs. immersion</h3>
<p>In <b>percolation</b> (pour-over, batch brew), fresh water keeps flowing past the grounds, so there's always a concentration difference pulling solids out. That makes it efficient. In <b>immersion</b> (French press, cupping, cold brew), the water gets more concentrated as it steeps, and extraction slows.</p>
<h3>Bypass</h3>
<p>In a batch brewer, <b>bypass</b> is water routed around the grounds and mixed into the coffee. It lowers strength <b>without changing extraction</b>, because that water never touched the coffee. Brewers use bypass to brew a stronger, well-extracted concentrate and then dilute it to the target strength.</p>`]
        },
        {
          title: 'Measuring with a refractometer',
          b: [`
<p>A coffee refractometer measures how much light bends passing through a sample and converts that to TDS.</p>
<ol class="steps"><li>Zero it with distilled water at room temperature.</li>
<li>Take a well-mixed sample of the brew. For espresso, filter it with a syringe filter to remove fine particles and oils.</li>
<li>Let it cool to room temperature; temperature changes the reading.</li>
<li>Read TDS, then calculate EY with the beverage weight and dose.</li></ol>
<p>Readings tell you where a cup sits, but taste still decides. A recipe that measures "in the box" but tastes wrong needs adjusting.</p>`]
        }
      ],
      check: [
        ['30g of coffee gives 450g of brew at 1.30% TDS. What\'s the extraction yield?', ['19.5%', '13%', '22.5%', '1.3%'], '450 × 0.013 = 5.85g; 5.85 ÷ 30 = 19.5%.'],
        ['You add hot water to a strong batch brew after brewing. What changes?', ['Strength only', 'Extraction only', 'Both strength and extraction', 'Neither'], 'Extraction is over; dilution only lowers TDS.'],
        ['Why is percolation more efficient than immersion?', ['Fresh water keeps flowing past the grounds', 'It uses hotter water', 'It uses finer grounds always', 'Paper filters add extraction'], 'A constant concentration difference keeps pulling solids out.'],
        ['Why do you filter an espresso sample before reading TDS?', ['Fine particles and oils distort the reading', 'To cool it faster', 'To remove caffeine', 'It isn\'t needed'], 'Refractometers read dissolved solids only.']
      ]
    },
    {
      title: 'Water',
      intro: 'Brewed coffee is about 98–99% water. Water isn\'t just a solvent; its minerals change what gets extracted and how acidity tastes.',
      sections: [
        {
          title: 'Hardness, alkalinity and pH',
          b: [`
<ul><li><b>Total dissolved solids (TDS)</b> of water: all the minerals dissolved in it, in mg/L (ppm).</li>
<li><b>Hardness</b>: mostly calcium and magnesium. These positively charged ions bind flavor compounds and help pull them out of the coffee. Magnesium is often linked with brighter, fruitier extraction; calcium with heavier body. Hardness also forms scale.</li>
<li><b>Alkalinity</b> (mostly bicarbonate) is the water's <b>buffer</b>: its ability to neutralize acid. A little keeps coffee balanced. Too much flattens acidity and makes coffee taste dull or chalky. Too little lets acidity turn sharp and sour.</li>
<li><b>pH</b> is acidity at a moment; alkalinity is how much acid the water can absorb. They're related but not the same.</li></ul>
<h3>The SCA water standard (target and acceptable range)</h3>
<table><tr><th>Characteristic</th><th>Target</th><th>Acceptable</th></tr>
<tr><td>Odor and color</td><td>Clean, fresh, clear</td><td></td></tr>
<tr><td>Total chlorine</td><td>0 mg/L</td><td></td></tr>
<tr><td><b>TDS</b></td><td><b>150 mg/L</b></td><td>75–250 mg/L</td></tr>
<tr><td>Calcium hardness</td><td>68 mg/L (as CaCO₃)</td><td>17–85 mg/L</td></tr>
<tr><td><b>Total alkalinity</b></td><td><b>40 mg/L</b> (as CaCO₃)</td><td>At or near 40</td></tr>
<tr><td>pH</td><td>7.0</td><td>6.5–7.5</td></tr>
<tr><td>Sodium</td><td>10 mg/L</td><td>At or near 10</td></tr></table>`]
        },
        {
          title: 'Water problems and treatment',
          b: [`
<table><tr><th>Problem</th><th>What happens</th></tr>
<tr><td>Too hard, high alkalinity</td><td>Scale builds in boilers, heating elements and valves; coffee tastes flat and chalky.</td></tr>
<tr><td>Too soft or stripped</td><td>Corrosion of metal parts; under-extracted, sharp or hollow cup.</td></tr>
<tr><td>Chlorine or chloramine</td><td>Medicinal, swimming-pool taints, especially with phenolic compounds.</td></tr>
<tr><td>High chloride</td><td>Corrodes stainless steel even without much hardness.</td></tr></table>
<h3>Treatment options</h3>
<ul><li><b>Carbon filtration</b> removes chlorine, chloramine (with catalytic carbon) and off-odors. Nearly universal.</li>
<li><b>Softeners</b> swap calcium and magnesium for sodium. They prevent scale but raise sodium and don't reduce alkalinity, which can hurt flavor.</li>
<li><b>Reverse osmosis (RO)</b> strips almost everything out. Pure RO water brews <b>flat, hollow, under-extracted</b> coffee because there are no minerals to help extraction, and it's aggressive to metal. RO systems blend back some filtered water or add minerals to reach the target.</li>
<li><b>Remineralization</b>: adding measured minerals to very pure water. Many competition baristas build water from scratch this way.</li></ul>
<p>Distilled water makes poor coffee for the same reason as straight RO.</p>`]
        }
      ],
      check: [
        ['A café\'s coffee tastes dull and chalky, with heavy scale in the brewer. Likely cause?', ['Water too hard with high alkalinity', 'Water with no minerals', 'Too much chlorine', 'Water too cold'], 'High alkalinity flattens acidity; hardness builds scale.'],
        ['What does alkalinity do in brew water?', ['Buffers (neutralizes) acidity', 'Adds sweetness', 'Removes chlorine', 'Lowers the boiling point'], 'It\'s the water\'s acid-neutralizing capacity.'],
        ['Why doesn\'t a water softener alone make ideal coffee water?', ['It adds sodium and leaves alkalinity high', 'It removes all minerals', 'It adds chlorine', 'It makes water acidic'], 'Softeners swap Ca and Mg for Na.']
      ]
    },
    {
      title: 'Espresso and grinding in depth',
      intro: 'Espresso concentrates everything: every variable shows up magnified in a 1.5oz drink.',
      sections: [
        {
          title: 'Defining espresso',
          b: [`
<p>Espresso has no single worldwide definition. The Italian Espresso National Institute's traditional standard is a <b>single</b> shot: about 7g of coffee, water at about 88°C at the group, 9 bar of pressure, 25 seconds, about 25 ml in the cup. Modern specialty espresso is usually a <b>double</b>, with doses of 16–22g and ratios described by weight:</p>
<table><tr><th>Style</th><th>Ratio (dose : yield)</th><th>Character</th></tr>
<tr><td>Ristretto</td><td>About 1:1 to 1:1.5</td><td>Syrupy, intense, sweeter, lower extraction</td></tr>
<tr><td>Normale</td><td>About 1:2</td><td>Balanced; Peregrine always pulls normale</td></tr>
<tr><td>Lungo</td><td>About 1:3 or longer</td><td>Lighter body, higher extraction, can turn bitter</td></tr></table>
<h3>Pressure and temperature</h3>
<p>About <b>9 bar</b> is the standard brew pressure. Many machines add <b>pre-infusion</b> (a low-pressure soak before full pressure) to settle the puck and reduce channeling. Pressure- and flow-profiling machines change pressure during the shot. Brew water usually runs around 90–96°C; lighter roasts often use the hotter end.</p>
<p>Research published in 2020 found that grinding coarser with a smaller dose and lower pressure (so-called "turbo shots") can produce higher, more repeatable extraction, because finer grinds clog and channel. It's a reminder that "finer is always more extraction" stops being true when the puck chokes.</p>`]
        },
        {
          title: 'The puck: fines, permeability and channeling',
          b: [`
<p>Water flows through the puck's tiny gaps. How easily it flows is the puck's <b>permeability</b>, set mostly by grind size, dose and how evenly the coffee is packed.</p>
<h3>Fines</h3>
<p>Every grinder makes a range of particle sizes, including very small <b>fines</b> (well under 100 microns). Fines dissolve quickly, add body, and fill the gaps between larger particles, which <b>slows the flow and raises extraction</b>. During a shot they can <b>migrate</b> downward and pack against the basket, clogging holes or creating uneven flow.</p>
<h3>Channeling</h3>
<p>If one part of the puck is less dense, water rushes through it. That path over-extracts while the rest under-extracts, so the cup is both sour and bitter, and the measured extraction drops. Causes: uneven distribution, a crooked tamp, cracks, overfilled baskets, or a dry, dirty basket edge.</p>
<p>Prevention: weigh the dose, break up clumps and distribute evenly (distribution tools or stirring), tamp level, keep baskets clean and dry, and lock in gently.</p>`]
        },
        {
          title: 'Grinders',
          b: [`
<table><tr><th>Feature</th><th>Effect</th></tr>
<tr><td><b>Flat burrs</b></td><td>Two parallel rings. Often a tighter, more uniform particle distribution: clarity and separation of flavors.</td></tr>
<tr><td><b>Conical burrs</b></td><td>A cone inside a ring. Often a wider spread with more fines: more body and texture. Usually slower and cooler.</td></tr>
<tr><td>Particle distribution</td><td>Espresso grinds are typically bimodal: one peak of fines, one of target-size particles. Burr design and alignment shape both peaks.</td></tr>
<tr><td>Burr wear</td><td>Dull burrs make more fines and less consistent grinds. Burrs are replaced on a schedule based on kilograms ground.</td></tr>
<tr><td>Heat</td><td>Grinding under heavy use warms burrs, which can shift grind size over a rush.</td></tr></table>
<h3>Retention</h3>
<p><b>Retention</b> is ground coffee that stays inside the grinder (in the chute and burr chamber) and ends up in the <b>next</b> dose. It means stale coffee in your shot and inaccurate doses, especially right after a grind change. That's why we purge about 5g after adjusting the grind. Low-retention and single-dose grinders are designed to minimize it.</p>`]
        },
        {
          title: 'How dose, yield and time interact',
          b: [`
<table><tr><th>Change (everything else the same)</th><th>Effect</th></tr>
<tr><td><b>Bigger dose</b>, same grind and yield</td><td>Puck is deeper and more resistant, so the shot runs slower, but the ratio is tighter (less water per gram). <b>Extraction yield usually goes down</b>; strength goes up.</td></tr>
<tr><td>Longer yield, same dose</td><td>More extraction, lower strength. Past a point, mostly bitterness and dilution.</td></tr>
<tr><td>Finer grind</td><td>Slower flow, more extraction, until fines choke the puck and cause channeling.</td></tr>
<tr><td><b>Hotter water</b></td><td><b>Increases extraction</b>.</td></tr></table>
<h3>Ratio and strength</h3>
<p>Two shots can have the same extraction yield and taste very different in strength. If an 18g dose gives 36g (1:2) or 54g (1:3), and both extract 20%, both contain 3.6g of dissolved coffee. In 36g that's 10% TDS; in 54g it's about 6.7%. <b>Less water carries the same solids, so the 1:2 is stronger.</b></p>
<h3>Crema</h3>
<p>Crema is a foam of CO₂ bubbles trapped in an emulsion of coffee oils and dissolved solids. Very fresh coffee (lots of CO₂) and robusta (different proteins and less oil) make thick crema. Stale coffee makes thin crema. So crema thickness tells you about freshness and blend, <b>not</b> whether the shot tastes good.</p>`]
        },
        {
          title: 'Milk science',
          b: [`
<p>Milk is about 87% water, plus lactose (milk sugar, about 5%), fat (about 3.5% in whole milk) and proteins (about 3.3%).</p>
<ul><li><b>Proteins</b> (casein and whey) wrap around air bubbles and stabilize foam. Whey proteins begin to unfold with heat, which helps foam form.</li>
<li><b>Fat</b> makes foam creamier and richer but less voluminous; skim milk foams big and stiff but tastes thin.</li>
<li><b>Lactose</b> tastes sweeter as milk warms, peaking around 130–150°F. Past about 160°F, proteins break down further, the foam weakens and the milk takes on cooked, sulfur notes.</li></ul>
<p>That's why our latte target is 145–155F: sweet, stable foam without cooking the milk. Plant milks rely on added proteins, oils and stabilizers ("barista" blends) to foam and resist curdling in coffee's acidity.</p>`]
        }
      ],
      check: [
        ['Same grind and yield, but the dose goes from 17.5g to 19g. Extraction yield usually:', ['Drops', 'Rises', 'Stays exactly the same', 'Doubles'], 'Tighter ratio, more resistance: lower EY, higher strength.'],
        ['What does grinder retention cause?', ['Stale grounds and dose errors in the next shot', 'Burrs to overheat instantly', 'Thicker crema', 'Lower brew pressure'], 'That\'s why we purge after adjusting.'],
        ['A 20g dose yields 40g at 20% extraction. What\'s the TDS?', ['10%', '20%', '5%', '40%'], '20% of 20g is 4g dissolved; 4 ÷ 40 = 10%.'],
        ['Why does milk taste flat when steamed to 170F?', ['Proteins break down and the milk tastes cooked', 'Lactose freezes', 'The fat disappears', 'It doesn\'t change'], 'Sweetness peaks lower; high heat cooks milk.']
      ]
    },
    {
      title: 'Sensory science',
      intro: 'Tasting is a skill you train, like pulling shots. It starts with knowing what your senses actually detect.',
      sections: [
        {
          title: 'How we taste',
          b: [`
<p>"Flavor" combines three senses:</p>
<ul><li><b>Taste</b> (gustation), on the tongue: the five basic tastes, <b>sweet, sour, salty, bitter and umami</b>.</li>
<li><b>Smell</b> (olfaction): <b>orthonasal</b> (sniffing through the nose; "fragrance" of dry grounds and "aroma" of wet coffee) and <b>retronasal</b> (aromas rising from the mouth to the nose as you sip and swallow). Retronasal smell provides most of what we call flavor: pinch your nose and coffee tastes like bitter, sour water.</li>
<li><b>Touch</b> (somatosensation): <b>mouthfeel</b>, body, temperature and astringency.</li></ul>
<h3>Astringency</h3>
<p>Astringency is a <b>drying, puckering feeling</b>, not a taste. Compounds such as polyphenols bind to proteins in saliva, so the mouth loses its slipperiness. Unripe coffee, under-developed roasts, over-extraction and quinic acid all add it.</p>
<h3>Tasting conditions</h3>
<ul><li><b>Temperature:</b> sweetness and acidity show more clearly as coffee cools; bitterness and some defects too. Taste at several temperatures.</li>
<li><b>Adaptation:</b> senses tire with repeated exposure. Rinse, pause, and reset by smelling your own skin.</li>
<li><b>Suggestion:</b> reading the bag's notes first changes what you taste. Cuppers often taste blind.</li></ul>`]
        },
        {
          title: 'Acidity, sweetness and body',
          b: [`
<p><b>Acidity</b> is the bright, lively quality that makes coffee taste fresh and juicy. <b>Sourness</b> is acidity that tastes sharp, unbalanced or unpleasant. Pleasant acidity usually comes with sweetness; sourness usually points to <b>unripe cherries, underdevelopment in the roast or under-extraction</b>.</p>
<table><tr><th>Acid</th><th>Often described as</th></tr>
<tr><td>Citric</td><td>Lemon, orange, grapefruit; bright</td></tr>
<tr><td>Malic</td><td>Green apple, pear, stone fruit</td></tr>
<tr><td>Tartaric</td><td>Grape, winey</td></tr>
<tr><td>Phosphoric</td><td>Sparkling, effervescent, cola</td></tr>
<tr><td>Lactic</td><td>Soft, creamy, yogurt</td></tr>
<tr><td>Acetic</td><td>Winey at low levels; vinegar at high levels (a sign of over-fermentation)</td></tr></table>
<p><b>Sweetness</b> in brewed coffee comes less from sugar (very little survives roasting and extraction) than from aroma compounds that smell sweet (caramel, vanilla, fruit) and from balance: less bitterness and harsh acidity reads as sweeter.</p>
<p><b>Body and mouthfeel</b> come from oils, fine particles and dissolved melanoidins and fibers: light and tea-like, juicy, round, syrupy, heavy.</p>`]
        },
        {
          title: 'Describing flavor',
          b: [`
<p>The <b>Coffee Taster's Flavor Wheel</b> (SCA and World Coffee Research, 2016) is built on the <b>WCR Sensory Lexicon</b>, which defines over 100 flavor attributes, each with a physical reference (for example, a specific brand of apple juice for "apple"). Using shared references lets tasters around the world mean the same thing by the same word.</p>
<ol class="steps"><li>Start at the center with a broad category: fruity, floral, sweet, nutty/cocoa, spices, roasted, green/vegetative, sour/fermented, other.</li>
<li>Move outward to something more specific: fruity → citrus fruit → lemon.</li>
<li>Stop where you're confident. "Citrus" is better than a wrong "kumquat."</li></ol>
<p>Related attributes sit next to each other, and the wheel's colors hint at the flavor itself. Our own wheel below works the same way, and adds where each flavor tends to come from: the farm, the processing or the roast.</p>`,
            { live: 'wheel' },
            `
<h3>Cup defects and taints</h3>
<table><tr><th>Taint</th><th>Smells/tastes like</th><th>Usual cause</th></tr>
<tr><td>Ferment</td><td>Overripe fruit, vinegar, alcohol</td><td>Over-fermentation, slow drying</td></tr>
<tr><td>Phenolic</td><td>Medicinal, band-aid</td><td>Black beans, microbial contamination</td></tr>
<tr><td>Rio</td><td>Iodine, medicinal</td><td>A compound called TCA, linked with some Brazilian coffees</td></tr>
<tr><td>Potato</td><td>Raw potato, earthy pea</td><td>Linked with antestia bug damage in East-Central Africa</td></tr>
<tr><td>Moldy, musty, earthy</td><td>Damp cellar</td><td>Wet storage, mold</td></tr>
<tr><td>Past crop, baggy</td><td>Woody, papery, burlap</td><td>Old green coffee; jute bag taint</td></tr>
<tr><td>Grassy, peanut</td><td>Hay, raw nuts</td><td>Unripe beans, quakers, underdevelopment</td></tr>
<tr><td>Rubbery</td><td>Burnt rubber</td><td>Often robusta</td></tr></table>`]
        }
      ],
      check: [
        ['You pinch your nose and sip coffee. What mostly disappears?', ['Flavor from retronasal smell', 'Sourness', 'Bitterness', 'Temperature'], 'Basic tastes remain; aroma-driven flavor vanishes.'],
        ['Which acid is often described as green apple?', ['Malic', 'Citric', 'Phosphoric', 'Lactic'], 'Malic: apple, pear, stone fruit.'],
        ['A cup smells like iodine and medicine. Which taint is most likely?', ['Rio', 'Potato', 'Ferment', 'Baggy'], 'Rio is linked with TCA.'],
        ['Why might a cupper avoid reading the bag\'s notes before tasting?', ['Suggestion changes what you taste', 'The notes are always wrong', 'It\'s against the rules to read bags', 'Notes spoil the coffee'], 'Taste blind to stay objective.']
      ]
    },
    {
      title: 'Cupping and the Coffee Value Assessment',
      intro: 'Cupping is how the coffee world evaluates coffee: the same method from farm to roaster, so results can be compared.',
      sections: [
        {
          title: 'How cupping works',
          b: [`
<p>Cupping is a standardized immersion brew. Every sample is roasted, ground and brewed the same way so that differences in the cup come from the coffee. The SCA's long-standing parameters:</p>
<table><tr><th>Step</th><th>Standard</th></tr>
<tr><td>Sample roast</td><td><b>Light to medium-light</b>, roasted <b>within 24 hours</b> of cupping and <b>rested at least 8 hours</b>. Light roasts show origin character and defects instead of hiding them.</td></tr>
<tr><td>Ratio</td><td>8.25g of coffee per 150 ml of water (about 55 g/L)</td></tr>
<tr><td>Grind</td><td>Slightly coarser than paper-filter grind; ground just before cupping</td></tr>
<tr><td>Water</td><td>Clean, odor-free, near the SCA water standard, about 93°C (200°F)</td></tr>
<tr><td>Cups</td><td>Usually 5 cups per sample, to check uniformity</td></tr></table>
<ol class="steps"><li><b>Fragrance:</b> smell the dry grounds.</li>
<li><b>Pour</b> hot water to the rim and start the timer.</li>
<li><b>Break</b> the crust at about 4 minutes with a spoon, smelling the aroma that rises.</li>
<li><b>Skim</b> off the floating grounds and foam.</li>
<li><b>Taste</b> by slurping from a spoon (spraying coffee across the palate and into the retronasal passage) as the coffee cools, evaluating flavor, aftertaste, acidity, sweetness and mouthfeel at several temperatures.</li></ol>
<p>The SCA's current standard <b>SCA-102</b> (Coffee Value Assessment: Sample Preparation and Tasting Mechanics, 2024) sets these mechanics today. Check it for exact current figures.</p>`]
        },
        {
          title: 'The Coffee Value Assessment',
          b: [`
<p>In 2024 the SCA adopted the <b>Coffee Value Assessment (CVA)</b> to replace the 2004 cupping form and protocol. Instead of one score that mixes "how much" with "how good," the CVA separates different kinds of judgment into separate assessments:</p>
<table><tr><th>Assessment</th><th>What it records</th></tr>
<tr><td>Physical</td><td>Green coffee: moisture, defects, size, color and so on</td></tr>
<tr><td><b>Descriptive</b> (SCA-103)</td><td>What's in the cup and <b>how intense</b> it is, without judging quality</td></tr>
<tr><td><b>Affective</b> (SCA-104)</td><td>The cupper's <b>impression of quality</b></td></tr>
<tr><td>Extrinsic</td><td>Information from outside the cup: origin, certifications, process, story</td></tr></table>
<h3>The descriptive assessment</h3>
<ul><li>Intensities of fragrance, aroma, flavor, aftertaste, acidity, sweetness and mouthfeel are marked on a <b>0–15 scale</b>.</li>
<li>Descriptors are captured with <b>CATA</b> lists ("<b>check-all-that-apply</b>"): you tick the flavor categories and attributes you notice (for example, fruity, floral, roasted), rather than writing free text.</li>
<li>A high-intensity acidity isn't "good" or "bad" here; it's just strong.</li></ul>
<h3>The affective assessment</h3>
<ul><li>Each attribute (fragrance, aroma, flavor, aftertaste, acidity, sweetness, mouthfeel and overall) is rated on a <b>9-point hedonic scale</b>, from "extremely low" to "extremely high" quality impression. ("Hedonic" means based on liking.)</li>
<li>Cups that differ from the others (non-uniform) or show defects reduce the score.</li>
<li>The ratings convert to a final score on the familiar 0–100 scale, so 80+ still reads as specialty. The published formula is: score = 0.65625 × (sum of the eight ratings) + 52.75 − 2 × (non-uniform cups) − 4 × (defective cups). With eight ratings of 1 that's 58; with eight ratings of 9 it's 100.</li></ul>
<details class="reveal"><summary>Why separate descriptive and affective?</summary><p>Two cuppers can agree a coffee has intense, winey acidity (descriptive) and still disagree on whether they like it (affective). Keeping the two apart makes the data clearer for buyers with different preferences.</p></details>`]
        },
        {
          title: 'Calibration and triangulation',
          b: [`
<p><b>Calibration</b> means cuppers taste together and compare notes and scores until they use the scales the same way. A cupping team that isn't calibrated produces numbers nobody can trust.</p>
<h3>Triangulation</h3>
<p>A triangulation set is three cups: two of one coffee and one of another. The taster has to find the odd one out by taste and smell alone. Triangulation trains and tests the ability to detect differences, and it's part of professional certification exams such as the Q Arabica Grader program.</p>
<h3>The probability math</h3>
<p>Guessing at random, the chance of picking the odd cup in one set is <b>1 in 3</b>. Each set is independent, so you multiply:</p>
<table><tr><th>Sets in a row</th><th>Chance of guessing them all</th></tr>
<tr><td>1</td><td>1 in 3</td></tr><tr><td>2</td><td>1 in 9</td></tr><tr><td>3</td><td>1 in 27</td></tr>
<tr><td>4</td><td>1 in 81</td></tr><tr><td>5</td><td>1 in 243</td></tr></table>
<p>Keep going and you'll see why passing a full exam of triangulations by luck is essentially impossible.</p>
<h3>Professional programs</h3>
<ul><li><b>Q Arabica Grader</b> (Coffee Quality Institute): a multi-day exam covering cupping, triangulation, olfactory recognition (using aroma kits such as Le Nez du Café's 36 aromas), organic acid identification, green and roasted grading.</li>
<li><b>SCA Coffee Skills Program</b>: Sensory, Green Coffee, Roasting, Brewing and Barista modules at Foundation, Intermediate and Professional levels, plus the CVA for Cuppers course.</li></ul>`]
        }
      ],
      check: [
        ['Why are cupping samples roasted light to medium-light?', ['Light roasts show origin character and defects', 'They brew faster', 'Dark roasts can\'t be ground', 'It\'s cheaper'], 'Darker roasts mask both quality and faults.'],
        ['In the CVA, which assessment records how much a cupper likes each attribute?', ['Affective', 'Descriptive', 'Physical', 'Extrinsic'], 'Affective = impression of quality, on a 9-point hedonic scale.'],
        ['Guessing at random, what\'s the chance of getting 4 triangulation sets in a row right?', ['1 in 81', '1 in 12', '1 in 4', '1 in 64'], '(1/3) × (1/3) × (1/3) × (1/3) = 1/81.'],
        ['A CVA affective form has ratings summing to 56, one non-uniform cup and no defects. Score?', ['87.5', '89.5', '56', '91.5'], '0.65625 × 56 = 36.75; + 52.75 = 89.5; − 2 = 87.5.']
      ]
    }
  ];
}