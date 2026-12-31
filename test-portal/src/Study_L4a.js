/**
 * Study guide: Level IV, In-Depth Coffee Knowledge (part 1 of 2).
 * A textbook at about SCA Intermediate / Q Grader level, written to cover the whole
 * subject around every Level IV question, not just the questions themselves.
 * Chapters 1–5 are here; chapters 6–11 are in Study_L4b.gs (function l4b_).
 * Figures are typical ranges from SCA, World Coffee Research and coffee science
 * literature. Where sources disagree, the text says so.
 */

function studyL4_() {
  return {
    title: 'Coffee Science: The Specialist Textbook',
    blurb: 'Genetics, agronomy, processing, green grading, chemistry, roasting, brewing, water, espresso, sensory science and the Coffee Value Assessment.',
    minutes: 120,
    chapters: l4a_().concat(typeof l4b_ === 'function' ? l4b_() : [])
  };
}

function l4a_() {
  return [
    {
      title: 'The coffee plant and its genetics',
      intro: 'Almost every cup of specialty coffee comes from one unusual species with a narrow family tree. Understanding that tree explains why varieties taste different, why disease is such a threat, and why breeders do what they do.',
      sections: [
        {
          title: 'The genus Coffea',
          b: [`
<p>Coffee plants belong to the genus <i>Coffea</i> in the family Rubiaceae (the same family as gardenias and the cinchona tree that gives quinine). Botanists recognize about 130 species, found wild across tropical Africa, Madagascar, the islands of the Indian Ocean, and into Asia and Australia. Only a handful have ever been grown for drinking.</p>
<table><tr><th>Species</th><th>Role</th><th>Notes</th></tr>
<tr><td><i>Coffea arabica</i></td><td>About 55–60% of world production; almost all specialty coffee</td><td>Highland species from Ethiopia and South Sudan. Aromatic, sweet, acidic.</td></tr>
<tr><td><i>Coffea canephora</i> ("robusta")</td><td>Roughly 40% of world production</td><td>Lowland Central and West African species. Vigorous, disease-tolerant, higher caffeine, more bitter. Vietnam, Brazil (where it's called conilon), Uganda and Indonesia grow most of it.</td></tr>
<tr><td><i>Coffea liberica</i></td><td>Small, regional</td><td>Large tree with big cherries. Excelsa, once its own species, is now classed as <i>C. liberica</i> var. <i>dewevrei</i>.</td></tr>
<tr><td><i>Coffea stenophylla</i></td><td>Rediscovered recently</td><td>West African species from Sierra Leone with arabica-like flavor that tolerates noticeably hotter climates. Watched closely as a climate-change option.</td></tr>
<tr><td><i>Coffea eugenioides</i></td><td>Rare, a parent of arabica</td><td>East African species with very little caffeine and a sweet cup.</td></tr></table>
<div class="key"><b>Key terms</b><br><b>Species:</b> a group of plants that interbreed in nature. <b>Variety:</b> a naturally occurring form within a species. <b>Cultivar:</b> a variety selected or bred and kept by people. In coffee, "variety" is used loosely for both.</div>`]
        },
        {
          title: 'How arabica came to be',
          b: [`
<p>Most <i>Coffea</i> species are <b>diploid</b>: each cell carries two sets of chromosomes, 22 in total (2n = 22). Arabica is the exception. It is <b>allotetraploid</b>, with four sets and <b>44 chromosomes</b> (2n = 4x = 44).</p>
<p>"Allo" means the extra sets came from two <i>different</i> species. Arabica formed when <i>C. canephora</i> and <i>C. eugenioides</i> crossed naturally and the hybrid doubled its chromosomes, which made it fertile and stable. Estimates of when this happened vary widely; a large genome study published in 2024 placed it roughly 600,000 years ago, in the forests of today's southwestern Ethiopia and South Sudan.</p>
<h3>Why the doubling matters</h3>
<ul>
<li><b>Self-pollination.</b> Diploid coffees are mostly <b>self-incompatible</b>: a flower needs pollen from a different plant. Arabica is <b>self-fertile</b>, and the large majority of its flowers pollinate themselves.</li>
<li><b>Seeds grow true.</b> Because arabica mostly breeds with itself, a variety planted from seed looks and tastes like its parent. That's how farmers could spread Typica or Bourbon around the world from a few seeds.</li>
<li><b>Very low genetic diversity.</b> Self-pollination and a few historic bottlenecks (below) mean cultivated arabica is remarkably uniform genetically. A disease that beats one tree can beat nearly all of them.</li></ul>
<p>Robusta is the opposite: diploid, self-incompatible, cross-pollinating and genetically diverse, which helps make it tougher.</p>
<details class="reveal"><summary>Check your understanding: why can a robusta farm not be planted from one tree's seeds and stay uniform?</summary><p>Robusta must cross with other plants, so every seed is a new genetic mix. Robusta farms are often grown from cuttings (clones) to keep uniform traits.</p></details>`]
        },
        {
          title: 'The two lineages: Typica and Bourbon',
          b: [`
<p>Arabica was first cultivated in Yemen, across the Red Sea from Ethiopia, by at least the 1400s. Nearly all coffee grown outside Ethiopia and Yemen for the next 250 years traces back to a very small number of Yemeni plants. Two lineages came out of that bottleneck.</p>
<h3>Typica</h3>
<ul>
<li>In the 1600s seeds were carried from Yemen to India (tradition credits a pilgrim, Baba Budan, with smuggling seven seeds).</li>
<li>The Dutch took plants from India to Java in the 1690s, starting Indonesia's coffee industry.</li>
<li>A plant from Java reached the Amsterdam botanical garden in 1706. A descendant was given to King Louis XIV of France in 1714 and kept in Paris.</li>
<li>From the Paris plant, the naval officer Gabriel de Clieu carried a seedling to Martinique in the early 1720s. Its offspring spread through the Caribbean, Central and South America.</li></ul>
<p>Typica is tall, with bronze-tipped young leaves, low yields and an excellent, clean cup.</p>
<h3>Bourbon</h3>
<ul>
<li>Around 1715–1718 the French planted seed from Yemen on the island of Bourbon in the Indian Ocean (today's <b>Réunion</b>). The variety is named after the island.</li>
<li>Bourbon reached Brazil in the mid-1800s and East Africa through French missionaries in the late 1800s (the "French Mission" Bourbons of Kenya and Tanzania).</li></ul>
<p>Bourbon yields roughly 20–30% more than Typica, has green young leaves and a sweet, complex cup. Red, yellow, orange and pink Bourbons are color mutations.</p>
<h3>Ethiopia: the other gene pool</h3>
<p>Ethiopia's forests and gardens hold thousands of genetically diverse arabica types that never went through the Yemen bottleneck. They're often sold as "heirloom" or "landrace." Ethiopia's research center at Jimma (JARC) has selected and released named cultivars from them, such as 74110 and 74112 (numbered for their 1974 collection).</p>`]
        },
        {
          title: 'Mutations, crosses and modern cultivars',
          b: [`
<p>Most varieties you'll see on a bag are Typica or Bourbon descendants: natural mutations, natural crosses, or deliberate breeding.</p>
<table><tr><th>Variety</th><th>Origin</th><th>Notes</th></tr>
<tr><td>Caturra</td><td>Natural dwarf mutation of Bourbon, Brazil (identified 1930s)</td><td>Short, so it can be planted densely and picked easily. High yield. Became the backbone of Latin American replanting.</td></tr>
<tr><td>Villa Sarchi</td><td>Dwarf Bourbon mutation, Costa Rica</td><td>Similar to Caturra; a parent of Sarchimor.</td></tr>
<tr><td>Pacas</td><td>Bourbon mutation, El Salvador (1949)</td><td>Compact; widely planted in El Salvador.</td></tr>
<tr><td>Maragogipe</td><td>Typica mutation, Brazil (1870)</td><td>Giant beans ("elephant beans"), low yield.</td></tr>
<tr><td>Pacamara</td><td>Pacas × Maragogipe, bred in El Salvador (1958)</td><td>Large beans, bold and often savory-fruity cup.</td></tr>
<tr><td>Mundo Novo</td><td>Natural cross of Typica (Sumatra) × Red Bourbon, Brazil</td><td>Vigorous and productive; important in Brazil.</td></tr>
<tr><td>Catuaí</td><td>Mundo Novo × Caturra, bred in Brazil</td><td>Compact, productive; very widely grown in Brazil and Central America.</td></tr>
<tr><td>SL28, SL34</td><td>Selected by Scott Agricultural Laboratories, Kenya (1930s)</td><td>Behind Kenya's intense blackcurrant, citrus character. Susceptible to leaf rust.</td></tr>
<tr><td>Gesha (Geisha)</td><td>Collected near Gesha, Ethiopia in the 1930s; traveled through Kenya, Tanzania and Costa Rica to Panama</td><td>Became famous when Hacienda La Esmeralda's lot won the Best of Panama in 2004. Floral, jasmine, bergamot, tea-like. Not a Typica or Bourbon type.</td></tr></table>
<div class="note">Variety is one of the biggest influences on flavor, but terroir, farming, ripeness, processing and roasting all interact with it. The same variety tastes different on different farms.</div>`]
        },
        {
          title: 'Breeding for disease resistance',
          b: [`
<p>Because arabica is so genetically narrow, breeders looked outside it for resistance to leaf rust.</p>
<h3>The Timor Hybrid</h3>
<p>In the 1920s a natural <b>arabica × robusta</b> hybrid was found on the island of Timor. Unusually, it was tetraploid like arabica, so it could be crossed back into arabica, carrying robusta's resistance genes with it. Nearly every rust-resistant arabica cultivar since owes its resistance to the Timor Hybrid.</p>
<table><tr><th>Group</th><th>Cross</th><th>Examples</th></tr>
<tr><td><b>Catimor</b></td><td>Caturra × Timor Hybrid (first bred in Portugal, 1959)</td><td>Catimor lines, Costa Rica 95, Lempira</td></tr>
<tr><td><b>Sarchimor</b></td><td>Villa Sarchi × Timor Hybrid</td><td>Parainema, Marsellesa, Obatã, IAPAR 59</td></tr>
<tr><td>Colombian cultivars</td><td>Complex crosses using the Timor Hybrid</td><td>Colombia, Castillo (2005), Cenicafé 1</td></tr></table>
<h3>The cup-quality debate</h3>
<p>Early Catimors earned a reputation for a flatter, more astringent cup, partly from the robusta genes and partly because they were grown in conditions chosen for yield. Later selections and better farming closed much of that gap, and some resistant cultivars now score very well. The debate is a good reminder that genetics, farm and processing interact.</p>
<h3>F1 hybrids</h3>
<p>Breeders now cross genetically distant arabica parents (for example, a Sarchimor with a wild Ethiopian type) to make <b>F1 hybrids</b> such as Centroamericano (H1) and Starmaya. First-generation hybrids show <b>hybrid vigor</b>: higher yield, resilience and often excellent cups. Because F1 seeds don't grow true, they're propagated by cloning or special techniques, which makes plants more expensive. World Coffee Research coordinates much of this work.</p>`]
        }
      ],
      check: [
        ['How many chromosomes does a typical diploid Coffea species have?', ['22', '44', '33', '11'], 'Diploids have 2n = 22. Arabica, a tetraploid, has 44.'],
        ['Why do arabica varieties stay true when planted from seed?', ['Arabica mostly pollinates itself', 'Arabica can\'t be crossed with anything', 'Arabica seeds are always cloned', 'Farmers remove all the flowers'], 'Self-pollination keeps offspring like the parent.'],
        ['Which variety became famous after winning the Best of Panama in 2004?', ['Gesha', 'Pacamara', 'Caturra', 'SL28'], 'Hacienda La Esmeralda\'s Gesha.'],
        ['What does an F1 hybrid gain from crossing distant parents?', ['Hybrid vigor: yield, resilience and often quality', 'Seeds that always grow true', 'Lower caffeine only', 'Immunity to every disease'], 'F1s are vigorous but don\'t grow true from seed.']
      ]
    },
    {
      title: 'Growing coffee',
      intro: 'Coffee quality is mostly made, or lost, on the farm. Roasters and baristas can only reveal what\'s already in the seed.',
      sections: [
        {
          title: 'Where coffee grows',
          b: [`
<p>Coffee grows in the <b>Bean Belt</b>, roughly between the Tropics of Cancer and Capricorn. Within that band, quality arabica depends on altitude, temperature, rainfall and soil.</p>
<table><tr><th>Factor</th><th>Arabica</th><th>Robusta</th></tr>
<tr><td>Average temperature</td><td>About 18–22°C (64–72°F)</td><td>About 22–30°C (72–86°F)</td></tr>
<tr><td>Elevation</td><td>Roughly 1,000–2,300 m near the equator; lower farther from it</td><td>Sea level to about 800 m</td></tr>
<tr><td>Rain</td><td>About 1,500–2,000 mm a year, with a dry season to trigger flowering</td><td>More, and more evenly spread</td></tr></table>
<p><b>Latitude and altitude trade off.</b> Near the equator, it's warm even fairly high up, so farms need to be very high (Ethiopia, Colombia, Kenya: often 1,600–2,200 m). Farther from the equator, the same cool conditions occur lower (Hawaii's Kona farms sit at only 200–900 m).</p>
<h3>Why cool conditions make better coffee</h3>
<p>Cooler temperatures slow the cherry's development. A longer maturation lets the seed accumulate more sugars and acids and build a denser structure, which shows up as more complexity, sweetness and acidity in the cup. Shade trees do something similar at lower altitudes, and they protect soil and biodiversity. Cooler highlands also have fewer pests.</p>
<h3>Soil</h3>
<p>Coffee likes deep, well-drained, slightly acidic soils rich in organic matter. Volcanic soils (Central America, Kenya, parts of Colombia, Hawaii) are famous for it.</p>`]
        },
        {
          title: 'From flower to cherry',
          b: [`
<p>After a dry period, a good rain triggers flowering. Arabica's white, jasmine-scented flowers last only a few days. Cherries then take about <b>7–9 months</b> to ripen (robusta about 9–11). Because flowering can happen in waves, one branch can hold green, ripe and overripe cherries at once.</p>
<h3>Anatomy of a cherry</h3>
<table><tr><th>Layer</th><th>Botanical name</th><th>What it is</th></tr>
<tr><td>Skin</td><td>Exocarp</td><td>The colored outer skin</td></tr>
<tr><td>Pulp</td><td>Mesocarp</td><td>Fleshy fruit</td></tr>
<tr><td>Mucilage</td><td>Inner mesocarp</td><td>A slippery, sugary, pectin-rich layer around the parchment. This is what fermentation breaks down in washed coffee.</td></tr>
<tr><td>Parchment</td><td>Endocarp</td><td>A hard, papery hull around each seed</td></tr>
<tr><td>Silverskin</td><td>Spermoderm</td><td>A thin membrane on the seed; becomes chaff in roasting</td></tr>
<tr><td>Bean</td><td>Endosperm (with a tiny embryo)</td><td>The seed's food store: sugars, proteins, lipids, acids. What we roast.</td></tr></table>
<h3>Ripeness and picking</h3>
<p>Only ripe cherries have fully developed sugars. Unripe cherries produce astringent, grassy cups and pale "quaker" beans; overripe ones bring ferment flavors.</p>
<h3>A note on Brix</h3>
<p>You'll often hear producers talk about measuring cherries in degrees <b>Brix</b> with a refractometer. Be careful with what that number means. A refractometer measures how much light bends through a liquid, which reflects the <b>concentration of everything dissolved in it</b>, not sugar specifically. The Brix scale is calibrated to sucrose (1°Bx is equivalent to 1g of sucrose in 100g of solution), so the reading is only a true sugar measurement when sugar is by far the main thing dissolved.</p>
<p>Cherry juice holds acids, minerals and many other solids besides sugar. A cherry that has started to dehydrate on the branch, or one picked overripe, can read high simply because its water is gone and everything in it is more concentrated, even though it doesn't hold more sugar. So a high Brix reading can look like sweetness when it isn't. <b>Brix in cherries is not a reliable measure of quality.</b> Judge ripeness by color, firmness and taste, and judge quality in the cup.</p>
<p>Brix is more useful as a measure of the <b>tree</b> than of the cherry. Measured in the <b>sap</b> (pressed from leaves or young shoots), it gives a quick read on the tree's health: a well-nourished tree that's photosynthesizing well tends to carry more dissolved sugars and minerals in its sap. Producers and agronomists use sap Brix to compare plots and to track how trees respond to fertilizing, pruning, shade or drought. It's still a concentration reading, so it works best compared over time on the same trees, measured the same way (same time of day, same kind of leaf).</p>
<ul><li><b>Selective hand-picking</b>: pickers pass the same trees several times, taking only ripe cherries. Standard for specialty.</li>
<li><b>Strip picking</b>: everything comes off the branch at once, by hand or machine. Cheaper, and it mixes ripeness levels, so the cherries need sorting.</li>
<li><b>Sorting</b> after picking: by hand, and by flotation (unripe, damaged and insect-hollowed cherries float and are skimmed off).</li></ul>`]
        },
        {
          title: 'Pests and diseases',
          b: [`
<table><tr><th>Problem</th><th>Cause</th><th>What it does</th></tr>
<tr><td><b>Coffee leaf rust</b> ("roya")</td><td>The fungus <i>Hemileia vastatrix</i></td><td>Orange, powdery spots on the underside of leaves; the tree drops its leaves and can't feed its cherries. It wiped out Ceylon's (Sri Lanka's) coffee industry in the late 1800s, which turned to tea. It reached Brazil in 1970 and caused a severe epidemic across Central America in 2012–2013. Warmer temperatures let it climb to higher farms.</td></tr>
<tr><td><b>Coffee berry borer</b> ("broca")</td><td>A tiny beetle, <i>Hypothenemus hampei</i></td><td>The female bores into the cherry and lays eggs in the seed; larvae eat the bean. It leaves small round holes in green beans, a defect graders count as insect damage. The world's most damaging coffee pest.</td></tr>
<tr><td><b>Coffee berry disease</b></td><td>The fungus <i>Colletotrichum kahawae</i></td><td>Attacks developing green cherries, mostly at high altitude in Africa (first found in Kenya in 1922).</td></tr>
<tr><td><b>Coffee wilt disease</b></td><td>The fungus <i>Fusarium xylarioides</i></td><td>Blocks the tree's water system and kills it. Major outbreaks hit robusta in Central and East Africa.</td></tr>
<tr><td><b>Antestia bug</b></td><td><i>Antestiopsis</i> species</td><td>Feeding damage in Rwanda, Burundi and nearby countries is linked with the "potato defect," a raw-potato smell in occasional beans.</td></tr>
<tr><td>Nematodes, leaf miners</td><td>Root worms, moth larvae</td><td>Weaken trees and cut yields.</td></tr></table>
<div class="note">Disease pressure, plus rising temperatures that push suitable land uphill, is the main reason breeders work on resistant and climate-tolerant cultivars.</div>`]
        }
      ],
      check: [
        ['A farm near the equator and a farm far from it both grow excellent arabica. Which is likely higher?', ['The one near the equator', 'The one far from it', 'They\'re always the same height', 'Altitude doesn\'t matter'], 'It\'s warmer near the equator, so cool conditions are found higher up.'],
        ['Which layer of the cherry does fermentation remove in a washed process?', ['The mucilage', 'The parchment', 'The silverskin', 'The endosperm'], 'Mucilage is the sticky, pectin-rich layer.'],
        ['Orange powder on the underside of coffee leaves points to:', ['Leaf rust', 'Coffee berry borer', 'Coffee berry disease', 'Nematodes'], 'Hemileia vastatrix.'],
        ['Why do unripe and damaged cherries get skimmed off in flotation?', ['They\'re less dense, so they float', 'They sink fastest', 'They dissolve in water', 'They turn the water red'], 'Ripe, healthy cherries are dense and sink.']
      ]
    },
    {
      title: 'Processing, drying and milling',
      intro: 'Processing turns perishable fruit into a stable, shippable seed. Every step can add flavor or ruin it.',
      sections: [
        {
          title: 'The washed process',
          b: [`
<ol class="steps">
<li><b>Sort and depulp.</b> Ripe cherries go through a pulper that squeezes the seeds out of the skin and pulp. The seeds still wear parchment and mucilage.</li>
<li><b>Ferment.</b> Seeds sit in tanks, either dry or under water, for roughly 12–72 hours depending on temperature and altitude. Naturally present yeasts and bacteria, plus enzymes, break down the pectin-rich mucilage so it can be washed off. The producer tests by feel: when the parchment feels gritty rather than slippery, it's done.</li>
<li><b>Wash.</b> The seeds are washed in channels, where denser (better) seeds sink and lighter ones float and are separated out.</li>
<li><b>Dry</b> to about 10–12% moisture (next section).</li></ol>
<p>Kenya's version adds steps: a first fermentation, washing, often a second fermentation, then soaking under clean water for hours. It's part of why Kenyan coffees taste so clean and vivid.</p>
<p><b>Cup:</b> clean, transparent, bright acidity. The seed's own character and the terroir show most clearly. Washing uses a lot of water, and the wastewater must be treated so it doesn't pollute rivers.</p>`]
        },
        {
          title: 'Natural, honey and pulped natural',
          b: [`
<h3>Natural (dry process)</h3>
<p>Whole cherries dry in the sun on patios or raised beds for about 2–6 weeks and must be turned often so they dry evenly and don't mold or over-ferment. Once dry, the brittle fruit and parchment are hulled off together. Naturals tend to be fruity, sweet and heavy-bodied, sometimes winey. Poorly managed naturals taste of ferment, mold or "barnyard." It's the oldest method and traditional in Ethiopia, Yemen and Brazil.</p>
<h3>Honey and pulped natural</h3>
<p>The skin and pulp are removed, but some or all of the mucilage stays on the parchment while it dries. Nothing to do with bees: the sticky mucilage feels like honey.</p>
<ul><li>In <b>Costa Rica</b> and Central America, honeys are graded by color (white, yellow, red, black). The darker names generally mean more mucilage left on and slower, shadier drying, giving more sweetness and fruit.</li>
<li>Brazil's <b>pulped natural</b> ("cereja descascado") is the same idea, developed there in the 1990s.</li></ul>
<p>Honeys sit between washed and natural: sweet, rounded, with moderate fruit and body.</p>`]
        },
        {
          title: 'Wet-hulling, fermentation and newer processes',
          b: [`
<h3>Wet-hulling (giling basah)</h3>
<p>Common in Sumatra and other parts of Indonesia, where a humid climate makes full drying hard. Coffee is depulped and partly dried, then the parchment is removed while the bean is still at high moisture (often 25–35%). The naked bean then dries further. It's fast, but leaves a characteristic bluish-green bean and a cup with heavy body, low acidity and earthy, herbal, woody or spicy notes. Indonesian semi-washed coffees have this signature.</p>
<h3>All coffee is fermented</h3>
<p>Fermentation isn't a special process reserved for "experimental" lots. <b>All coffee is fermented to some degree.</b> In a washed coffee it happens in the tank; in naturals and honeys the fruit and mucilage ferment as the coffee dries. In most coffee, that fermentation is started by the <b>ambient</b> (wild) yeasts and bacteria already on the cherries, the equipment and in the air. It's uncontrolled, so results can change from batch to batch with the weather, the temperature and whatever microbes happen to be present.</p>
<h3>"Anaerobic" and "aerobic"</h3>
<p>Fermentation is, by definition, a metabolic process that doesn't use oxygen. Every yeast fermentation is anaerobic, so <b>"anaerobic fermentation" is a redundant term</b>. On a coffee label it usually just means the coffee fermented <b>sealed</b>, in a closed tank or bag. When someone calls a fermentation "aerobic," they mean it was <b>unsealed</b> (an open tank or patio), not that the yeast were using oxygen.</p>
<h3>Controlled fermentation</h3>
<p>A controlled fermentation inoculates the coffee with specific, selected yeast strains instead of relying on whatever is in the environment. The point is <b>repeatability</b>: the same strain, under the same conditions, gives a predictable result lot after lot, with fewer ferment defects.</p>
<ul><li>The strains used are <b>developed specifically for coffee</b>. Wine yeasts are not reused here; they're adapted to grape must and would perform very badly on coffee.</li>
<li>A few companies supply the vast majority of commercial coffee yeast strains.</li>
<li><b>Lactic fermentations</b> inoculated with controlled lactic acid bacteria (rather than yeast) are a different matter and have been growing in popularity. They tend to push rounder, creamier, lactic acidity.</li></ul>
<p>Controlled fermentation steers the coffee's own fermentation. It doesn't add anything foreign to the coffee.</p>
<h3>Co-ferments and infusions: a different category</h3>
<p><b>Co-ferments</b> and <b>infusions</b> place an entirely new, foreign ingredient into a delicate equation: fruit, spices, flavorings, or fermented material from something other than coffee, added during fermentation or drying. The flavor comes partly from outside the coffee. That makes them a separate category from controlled fermentation, and many in specialty expect them to be openly disclosed.</p>
<h3>Carbonic maceration</h3>
<p>The term is borrowed from winemaking, and in coffee it's a loose definition. Sometimes it means cherries fermenting in tanks flushed with CO₂. Sometimes it's simply cherries in sealed bags set in the sun: the natural fermentation produces CO₂, which displaces the oxygen and creates an oxygen-free layer.</p>
<h3>Thermal shock and multi-step protocols</h3>
<p>Some producers alternate hot and cold soaks or combine several stages to drive flavor into the bean.</p>
<div class="warn"><b>All of these terms are loose.</b> Each farm and region has its own version, and its own definition, for what sounds like the same process. To truly understand a newer process, learn the <b>producer's</b> definition of what they actually did.</div>`]
        },
        {
          title: 'Drying, resting and dry milling',
          b: [`
<h3>Drying</h3>
<p>Coffee is dried on patios, raised "African" beds (good airflow, even drying) or in mechanical dryers. The target is about <b>10–12% moisture</b>.</p>
<ul><li><b>Too wet</b> (above about 12.5%): mold, ferment and, at worst, ochratoxin A, a mycotoxin.</li>
<li><b>Too dry</b> (below about 9–10%): the bean loses flavor and fades quickly, and roasts unevenly.</li></ul>
<p>Moisture content isn't the whole story. <b>Water activity</b> (a<sub>w</sub>) measures how "available" the water is to microbes and chemical reactions, on a scale from 0 to 1. Green coffee is usually kept below about 0.65–0.70; lower values help it stay fresh longer.</p>
<h3>Resting (reposo)</h3>
<p>Dried coffee rests in its parchment for weeks to a couple of months so moisture evens out through the bean. Parchment protects it during this time.</p>
<h3>Dry milling</h3>
<ol class="steps"><li><b>Hulling:</b> removes parchment (washed and honey) or the whole dried husk (naturals).</li>
<li><b>Polishing</b> (optional): removes silverskin.</li>
<li><b>Size grading:</b> beans pass over perforated screens; sizes are numbered in 64ths of an inch (screen 18 = 18/64").</li>
<li><b>Density sorting:</b> gravity tables separate dense beans from light, often defective, ones.</li>
<li><b>Color sorting:</b> optical machines and hand-sorting remove black, sour and damaged beans.</li>
<li><b>Bagging:</b> traditionally 60–70 kg jute bags; specialty lots usually add a hermetic plastic liner (such as GrainPro) or vacuum packs to protect freshness.</li></ol>
<p>Green coffee is at its best within about a year of harvest. "Past crop" coffee tastes woody, papery and flat.</p>`]
        },
        {
          title: 'Decaffeination',
          b: [`
<p>Caffeine is removed from <b>green</b> coffee, before roasting. All methods soak or steam the beans to open them, extract caffeine, then dry the beans again.</p>
<table><tr><th>Method</th><th>How it works</th></tr>
<tr><td><b>Swiss Water</b></td><td>Beans soak in "green coffee extract," water already saturated with green coffee solubles except caffeine. Only caffeine moves out of the beans; carbon filters capture it and the extract is reused. No added chemicals.</td></tr>
<tr><td><b>Mountain Water</b></td><td>A similar water-only process, run in Mexico.</td></tr>
<tr><td><b>Sugarcane / ethyl acetate (EA)</b></td><td>Ethyl acetate, a compound found naturally in fruit and made here by fermenting sugarcane, dissolves the caffeine. Common in Colombia; often sweet and fruity.</td></tr>
<tr><td><b>CO₂</b></td><td>Liquid or supercritical carbon dioxide under pressure selectively dissolves caffeine. Common at large scale.</td></tr>
<tr><td><b>Methylene chloride</b></td><td>A solvent process (sometimes called the European process). Effective; residues are tightly regulated.</td></tr></table>
<p>Decaf isn't caffeine-free. US practice is to remove at least 97% of caffeine; the EU limits decaf to 0.1% caffeine by dry weight. Decaffeinated beans are darker green-brown and roast faster, so roasters adjust.</p>`]
        }
      ],
      check: [
        ['How does a producer know washed-coffee fermentation is finished?', ['The parchment feels gritty, not slippery', 'The water turns clear', 'The beans float', 'Exactly 24 hours always'], 'Mucilage is gone when the parchment feels gritty.'],
        ['What does water activity tell you that moisture content doesn\'t?', ['How available the water is to microbes and reactions', 'How heavy the bag is', 'The bean\'s caffeine level', 'The roast color'], 'Two coffees with the same moisture can differ in stability.'],
        ['Which decaf method uses green coffee extract and carbon filters?', ['Swiss Water', 'Methylene chloride', 'Ethyl acetate', 'CO₂'], 'Only caffeine moves out, and the extract is reused.'],
        ['A bag says "anaerobic fermentation." What does that most likely tell you?', ['It fermented sealed, in a closed tank or bag', 'It\'s the only coffee on the shelf that was fermented', 'Wine yeast was added', 'Fruit was added to the tank'], 'All fermentation is anaerobic; on a label the word usually just means sealed.'],
        ['What sets a co-ferment apart from a controlled (inoculated) fermentation?', ['A foreign ingredient is added to the coffee', 'It uses yeast developed for coffee', 'It\'s sealed', 'It\'s repeatable'], 'Controlled fermentation steers the coffee\'s own fermentation; a co-ferment adds something from outside.'],
        ['Indonesian coffee with heavy body, low acidity and an earthy, herbal cup likely went through:', ['Wet-hulling', 'Carbonic maceration', 'A Kenyan double fermentation', 'Swiss Water'], 'Giling basah gives that signature.']
      ]
    },
    {
      title: 'Grading green coffee',
      intro: 'Before anyone tastes a coffee, they look at it. Green grading catches defects, checks consistency and predicts how the coffee will roast.',
      sections: [
        {
          title: 'The physical assessment',
          b: [`
<table><tr><th>Measure</th><th>What it tells you</th></tr>
<tr><td><b>Moisture</b></td><td>About 10–12% is the specialty target (grading protocols commonly accept roughly 9–13%). Measured with a calibrated meter.</td></tr>
<tr><td><b>Water activity</b></td><td>Stability and shelf life; lower is more stable.</td></tr>
<tr><td><b>Density</b></td><td>Dense beans (often high-grown) usually mean slower development and more complexity, and they take heat differently in the roaster.</td></tr>
<tr><td><b>Screen size</b></td><td>Bean size in 64ths of an inch. Uniform size roasts evenly. Peaberries are sorted separately.</td></tr>
<tr><td><b>Color</b></td><td>Fresh washed arabica is blue-green to green. Faded, yellowish or white beans suggest age, over-drying or poor storage.</td></tr>
<tr><td><b>Odor</b></td><td>Should be clean and fresh: grassy, hay-like, sweet. Musty, ferment or chemical smells are warning signs.</td></tr></table>
<h3>Size grades you'll see on bags</h3>
<ul><li><b>Kenya:</b> AA (screen 17–18 and up), AB, PB (peaberry), C.</li>
<li><b>Colombia:</b> Supremo (screen 17+), Excelso (about 14–16).</li>
<li><b>Central America:</b> altitude grades like <b>SHB</b> (Strictly Hard Bean) and <b>SHG</b> (Strictly High Grown), based on how high the coffee grew. The thresholds vary by country.</li>
<li><b>Ethiopia:</b> Grades 1–5 by defect count (Grade 1 has the fewest).</li></ul>`]
        },
        {
          title: 'Defects',
          b: [`
<p>In the classic SCA green grading method, a grader inspects a <b>350g</b> sample of green coffee and counts defects. Defects are split into two categories, and several minor defects add up to one "full defect."</p>
<table><tr><th>Category 1 (primary)</th><th>Count as 1 full defect</th></tr>
<tr><td>Full black</td><td>1 bean</td></tr><tr><td>Full sour</td><td>1 bean</td></tr>
<tr><td>Dried cherry / pod</td><td>1</td></tr><tr><td>Fungus damaged</td><td>1 bean</td></tr>
<tr><td>Foreign matter (stones, sticks)</td><td>1</td></tr><tr><td>Severe insect damage</td><td>5 beans</td></tr></table>
<table><tr><th>Category 2 (secondary)</th><th>Count as 1 full defect</th></tr>
<tr><td>Partial black, partial sour</td><td>3 beans</td></tr>
<tr><td>Parchment, floater, immature/unripe, withered, shell, broken/chipped/cut, hull/husk</td><td>5 beans</td></tr>
<tr><td>Slight insect damage</td><td>10 beans</td></tr></table>
<h3>What causes them</h3>
<ul><li><b>Black beans:</b> overripe or dead cherries, or cherries picked off the ground. Dirty, phenolic, ashy.</li>
<li><b>Sour beans:</b> over-fermentation or slow drying. Sour, vinegary, ferment.</li>
<li><b>Insect damage:</b> mostly coffee berry borer; the holes let in mold.</li>
<li><b>Floaters:</b> low-density beans from poor drying or storage.</li>
<li><b>Immature beans:</b> unripe cherries. Grassy, astringent; they become quakers in the roast.</li></ul>
<p>One black or sour bean can taint a whole cup, which is why category 1 defects matter so much.</p>`]
        },
        {
          title: 'Specialty grade and quakers',
          b: [`
<h3>Specialty grade (classic SCA green grading)</h3>
<ul><li><b>Zero</b> category 1 (primary) defects in the 350g sample</li>
<li><b>No more than 5</b> full defects in total</li>
<li><b>Zero quakers</b> in a 100g roasted sample</li>
<li>Moisture within the accepted range, and a cup with distinct positive attributes and no faults</li></ul>
<p>"Premium" grade allows a few more defects and a few quakers.</p>
<h3>Quakers</h3>
<p>A <b>quaker</b> is an unripe or underdeveloped bean that lacks the sugars and amino acids needed to brown. It stays pale tan after roasting while the beans around it turn brown. Because you can't see them in green coffee, quakers are counted in the <b>roasted</b> sample. They taste of peanut, cereal or paper and make the cup astringent. Careful picking of only ripe cherries is the main prevention.</p>
<div class="note">The SCA's newer Coffee Value Assessment (chapter 11) includes its own physical assessment of green coffee that builds on this method.</div>`]
        }
      ],
      check: [
        ['How many category 1 defects does a specialty-grade sample allow?', ['Zero', 'Five', 'One', 'Three'], 'Specialty allows no primary defects.'],
        ['Five broken beans count as how many full defects?', ['One', 'Five', 'Zero; broken beans don\'t count', 'Half of one'], 'Broken/chipped/cut: 5 = 1 full defect.'],
        ['Where are quakers counted?', ['In a roasted sample', 'In the green sample', 'In the cherry before milling', 'In brewed coffee'], 'They only show up after roasting.'],
        ['What does "AA" mean on a Kenyan bag?', ['A large screen size', 'Organic certified', 'Arabica-Arabica blend', 'Altitude above 2,000 m'], 'Kenyan grades are size grades; AA is the largest.']
      ]
    },
    {
      title: 'What\'s in a green bean',
      intro: 'Roasting is chemistry, and green coffee is the raw material. Its composition decides what roasting can create.',
      sections: [
        {
          title: 'Composition of green coffee',
          b: [`
<table><tr><th>Component (% of dry weight, approx.)</th><th>Arabica</th><th>Robusta</th><th>Why it matters</th></tr>
<tr><td>Polysaccharides (cellulose, other fibers)</td><td>45–50%</td><td>45–50%</td><td>The bean's structure. Mostly insoluble; adds body.</td></tr>
<tr><td><b>Sucrose</b></td><td>6–9%</td><td>3–7%</td><td>Fuel for caramelization and Maillard reactions: sweetness, acids, aroma, color. Arabica's higher sugar is a big part of its quality.</td></tr>
<tr><td><b>Lipids</b> (oils)</td><td>15–17%</td><td>About 10%</td><td>Carry aroma, add body, form part of crema.</td></tr>
<tr><td>Proteins and free amino acids</td><td>About 10–13%</td><td>About 10–13%</td><td>Partners for sugars in the Maillard reaction.</td></tr>
<tr><td><b>Chlorogenic acids</b></td><td>About 5.5–8%</td><td>About 7–11%</td><td>The main acids in green coffee; break down in roasting into bitter and astringent compounds.</td></tr>
<tr><td><b>Caffeine</b></td><td>About 1.2%</td><td>About 2.2% (or more)</td><td>Bitter; stimulant; a natural insecticide for the plant.</td></tr>
<tr><td><b>Trigonelline</b></td><td>About 1%</td><td>About 0.7%</td><td>Breaks down into aroma compounds and niacin.</td></tr>
<tr><td>Other organic acids (citric, malic, quinic, phosphoric)</td><td>About 2%</td><td>Less</td><td>Fruit-like acidity.</td></tr>
<tr><td>Minerals</td><td>About 4%</td><td>About 4%</td><td>Mostly potassium.</td></tr>
<tr><td>Water</td><td colspan="2">10–12% of the green bean as sold</td><td>Drives the roast's drying phase.</td></tr></table>
<p>Robusta's higher caffeine and chlorogenic acids and lower sugar and lipids explain much of its harsher, more bitter, rubbery cup.</p>`]
        },
        {
          title: 'The acids in green coffee',
          b: [`
<p>By amount, green coffee's main acids are the <b>chlorogenic acids</b> (CGAs): a family of compounds formed from quinic acid joined with caffeic acid and related acids. They're far more abundant than the fruit acids. CGAs taste somewhat sour and astringent and are strong antioxidants.</p>
<p>Smaller amounts of other acids matter a lot to flavor:</p>
<table><tr><th>Acid</th><th>Taste association</th><th>Notes</th></tr>
<tr><td>Citric</td><td>Lemon, orange, grapefruit</td><td>Higher in high-grown arabica; declines as roast darkens.</td></tr>
<tr><td>Malic</td><td>Green apple, stone fruit</td><td>Also declines with roasting.</td></tr>
<tr><td>Quinic</td><td>Astringent, dry</td><td>Present in green coffee and created as CGAs break down.</td></tr>
<tr><td>Phosphoric</td><td>Sparkling, cola-like</td><td>An inorganic acid; doesn't break down in roasting. Associated with some Kenyan coffees.</td></tr></table>
<p>Light roasts keep more of the green bean's fruit acids; dark roasts replace them with roast-derived bitterness. Chapter 6 follows these acids through the roast.</p>`]
        },
        {
          title: 'Caffeine and trigonelline',
          b: [`
<h3>Caffeine</h3>
<p>Caffeine is an alkaloid. In arabica it's about <b>1.2%</b> of dry weight; robusta has roughly twice as much. The plant uses it as a defense: it's bitter and toxic to many insects. It contributes perhaps 10–15% of brewed coffee's bitterness; most bitterness comes from roast-created compounds.</p>
<p>Caffeine is very heat-stable. It sublimes around 178°C, but in practice very little is lost in roasting. Because beans lose water and mass as they roast, caffeine per gram barely changes between light and dark roasts. That's the science behind "dark roast doesn't have more caffeine."</p>
<p>A typical 12oz drip cup has roughly 150–250 mg of caffeine; a double espresso roughly 100–150 mg, depending on dose and extraction.</p>
<h3>Trigonelline</h3>
<p>Trigonelline is another alkaloid, about 1% of arabica. During roasting it breaks down into <b>nicotinic acid (niacin, vitamin B3)</b> and aromatic compounds such as <b>pyridines and pyrroles</b> that contribute roasty, earthy aromas. Dark roasts convert more of it; a cup of dark-roast coffee supplies a meaningful amount of niacin.</p>`]
        }
      ],
      check: [
        ['Which sugar makes up most of the sugar in green coffee?', ['Sucrose', 'Glucose', 'Lactose', 'Fructose'], 'Sucrose, about 6–9% of arabica.'],
        ['Why does robusta tend to taste harsher than arabica?', ['More caffeine and CGAs, less sugar and lipids', 'It\'s always roasted darker', 'It has more citric acid', 'It\'s grown at higher altitude'], 'Composition, not just roasting.'],
        ['Which acid doesn\'t break down in roasting?', ['Phosphoric', 'Citric', 'Malic', 'Chlorogenic'], 'Phosphoric is inorganic and stable.'],
        ['Why does dark roast have about the same caffeine per gram as light roast?', ['Caffeine is heat-stable, and the bean loses other mass too', 'Dark roasts add caffeine back', 'Light roasts lose caffeine to the air', 'Caffeine turns into sugar'], 'Caffeine barely changes in roasting.']
      ]
    }
  ];
}