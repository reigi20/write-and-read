/**
 * FILE: db/seed-dev.ts - fills a DEVELOPMENT database with demo users, works and chapters
 * (`npm run db:seed`). Never run it in production: the passwords are public.
 */
// Demo data for local development: `npm run db:seed`
// Demo accounts (password for all of them: password123):
//   liam@example.com, noah@example.com, mateo@example.com, lucas@example.com, ethan@example.com
//   ana@example.com, clara@example.com, elena@example.com, maya@example.com, sofia@example.com
//   lucia@example.com (reader: publishes nothing, follows three writers, has no avatar on purpose)
import bcrypt from "bcryptjs";
import { config } from "../config.js";
import { migrate } from "./migrate.js";
import { pool } from "./pool.js";

if (config.isProd) {
  console.error("Refusing to seed demo data in production.");
  process.exit(1);
}

const USERS = [
  {
    username: "liam",
    display: "Liam Vance",
    avatar: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798739549/boy1.jpg",
  },
  {
    username: "noah",
    display: "Noah Mercer",
    avatar: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798739549/boy2.jpg",
  },
  {
    username: "mateo",
    display: "Mateo Cruz",
    avatar: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798739549/boy3.jpg",
  },
  {
    username: "lucas",
    display: "Lucas Hale",
    avatar: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798739549/boy4.jpg",
  },
  {
    username: "ethan",
    display: "Ethan Brooks",
    avatar: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798739550/boy5.jpg",
  },
  {
    username: "ana",
    display: "Ana Vidal",
    avatar: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798739550/girl1.jpg",
  },
  {
    username: "clara",
    display: "Clara Thorne",
    avatar: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798739550/girl2.jpg",
  },
  {
    username: "elena",
    display: "Elena Rostova",
    avatar: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798739550/girl3.jpg",
  },
  {
    username: "maya",
    display: "Maya Lin",
    avatar: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798739549/girl4.jpg",
  },
  {
    username: "sofia",
    display: "Sofia Ortega",
    avatar: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798739549/girl5.jpg",
  },
  // A pure reader with no picture: shows the initial-letter fallback of <Avatar>.
  { username: "lucia", display: "Lucía Ortega", avatar: null as string | null },
];

const works = [
  // bookcover1: Golden dragon over volcanic lava rivers
  {
    author: "liam",
    title: "Wings of the Caldera",
    genre: "Fantasy",
    tags: ["dragons", "volcano", "adventure"],
    paid: true,
    cover: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798837641/bookcover1.jpg",
    synopsis:
      "When the magma rivers of the Ashen Peaks begin to cool, the last golden dragon descends from the storm clouds to awaken the heart of the mountain.",
    chapters: [
      {
        title: "Chapter 1: Smoke on the Horizon",
        content:
          "The sky above the caldera turned the color of tarnished brass. Down in the valley, the forge-keepers stopped hammering as a shadow vast enough to swallow the ridge drifted through the sulfuric clouds.\n\nGolden scales caught the dying sunlight, shimmering like molten coin above the rivers of fire.",
      },
      {
        title: "Chapter 2: The Magma Crossing",
        content:
          "Crossing the Obsidian Bridge was suicide in daylight, let alone while the dragon circled the peaks. Kael tightened the straps of his heat-cloak and watched the creature bank sharply toward the northern vent.\n\nWhatever it was searching for lay buried beneath three centuries of cooled basalt.",
      },
      {
        title: "Chapter 3: The Ember Oath",
        content:
          "The beast landed on the opposite spire, its roar vibrating through the soles of Kael's boots. Instead of fire, it exhaled a steady stream of warm golden ash that settled over the ancient runes carved into the cliffside.\n\nOne by one, the forgotten glyphs began to glow.",
      },
      {
        title: "Chapter 4: Before the Eruption",
        content:
          "Draft notes: Kael discovers the dragon is not attacking the valley—it is keeping the core from fracturing. Decide whether the council believes him before the solstice.",
      },
    ],
  },
  // bookcover2: Black dragon with glowing ember chest roaring on a lava cliff
  {
    author: "noah",
    title: "Cinderfang",
    genre: "Fantasy",
    tags: ["dragons", "dark-fantasy", "fire"],
    paid: true,
    cover: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798837641/bookcover2.jpg",
    synopsis:
      "Forged in the deepest rift of the world, a black-scaled dragon breaks its ancient chains to reclaim the ruined throne of obsidian.",
    chapters: [
      {
        title: "Chapter 1: The Cracking of Obsidian",
        content:
          "Beneath the lava-scarred plateau, something had been breathing in the dark for a thousand years. Every tremor sent cracks spider-webbing across the cliff edge until the rock finally gave way.\n\nFrom the fissure rose a silhouette darker than soot, its chest burning like a dying star.",
      },
      {
        title: "Chapter 2: Sparks in the Gale",
        content:
          "The watchtowers sounded their iron bells too late. The black dragon braced its claws against the jagged ledge and loosed a torrent of flame into the ash-choked sky.\n\nThe fire did not burn outward—it pulled the surrounding heat inward, feeding the furnace beneath its ribs.",
      },
      {
        title: "Chapter 3: Ash and Crown",
        content:
          "No knight in the realm carried steel tempered to withstand a roar that shattered stone. Lyra lowered her visor, gripping the cold hilt of her ancestors' blade as the dragon turned its molten eyes downward.",
      },
      {
        title: "Chapter 4: The Pact of Soot",
        content:
          "Draft notes: Explore the origin of the dragon's ember core and why it spared the northern garrison.",
      },
    ],
  },
  // bookcover3: Close-up of a green dragon's golden eye
  {
    author: "ana",
    title: "The Emerald Gaze",
    genre: "Fantasy",
    tags: ["dragons", "magic", "mystery"],
    paid: false,
    cover: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798837641/bookcover3.jpg",
    synopsis:
      "Anyone who meets the golden eye of the forest wyrm sees not their future, but the one truth they have spent their life running from.",
    chapters: [
      {
        title: "Chapter 1: Scales Like Moss",
        content:
          "At first, Mara thought it was a ridge of ancient granite draped in ivy. Only when the stone blinked—a slow, heavy sweep of scaled lids—did she realize the entire ravine was alive.\n\nA slit of obsidian opened within a sea of liquid gold, locking onto her.",
      },
      {
        title: "Chapter 2: Reflections in Amber",
        content:
          "She could not look away. Inside the dragon's iris, memories she had locked away years ago flickered like fireflies in a jar. Every lie she had told the guild stood bare in the green light.",
      },
      {
        title: "Chapter 3: The Price of Sight",
        content:
          "To leave the ravine untouched, travelers had to offer a secret worth keeping. Mara unclasped the silver locket at her throat and placed it among the moss-covered horns.",
      },
      {
        title: "Chapter 4: Waking the Wyrm",
        content:
          "Draft notes: Describe the dragon's voice echoing inside Mara's mind as she leaves the canopy.",
      },
    ],
  },
  // bookcover4: Grey dragon perched atop a mountain castle
  {
    author: "clara",
    title: "Warden of the High Keep",
    genre: "Fantasy",
    tags: ["dragons", "castle", "royalty"],
    paid: true,
    cover: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798837641/bookcover4.jpg",
    synopsis:
      "For three generations, the Citadel of Mist has never fallen—not because of its stone walls, but because of the silver dragon that sleeps upon its towers.",
    chapters: [
      {
        title: "Chapter 1: Wings Over the Battlements",
        content:
          "Morning fog clung to the stone bridge as the guards changed shifts. High above the central spire, the grey dragon shifted its weight, dislodging a shower of pebbles and startling a flock of ravens into the clouds.\n\nAs long as its wings framed the keep, no army dared cross the valley.",
      },
      {
        title: "Chapter 2: The Last Keeper",
        content:
          "Young Prince Dorian was the only one allowed onto the upper ramparts without a spear. He carried a basket of salt-cured meat and a quiet warning: the southern lords were marching with siege engines.",
      },
      {
        title: "Chapter 3: Storm Over the Ridge",
        content:
          "Sunlight broke through the overcast sky in sharp silver shafts. The warden stretched its leathery wings to their full span, casting the entire courtyard into sudden twilight.",
      },
      {
        title: "Chapter 4: The Empty Perch",
        content:
          "Draft notes: One morning the castle wakes up and the dragon is gone. Only a single scale remains on the bridge.",
      },
    ],
  },
  // bookcover5: Hooded wizard in a blue robe reading a glowing spellbook in a stone library
  {
    author: "mateo",
    title: "The Archivist of Blue Fire",
    genre: "Fantasy",
    tags: ["magic", "wizard", "library"],
    paid: true,
    cover: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798837642/bookcover5.jpg",
    synopsis:
      "Deep beneath the academy, a rogue scholar opens a forbidden grimoire whose floating pages rewrite the laws of arcane energy.",
    chapters: [
      {
        title: "Chapter 1: Candlelight and Dust",
        content:
          "The lower vaults smelled of damp limestone and centuries-old vellum. Rowan pulled his blue hood closer, listening to the distant chime of the midnight bell before breaking the wax seal on the iron-bound codex.",
      },
      {
        title: "Chapter 2: Loose Pages",
        content:
          "The moment the cover lifted, ribbons of pale azure smoke curled upward. Three parchment sheets tore themselves free from the spine, orbiting Rowan's shoulders like moths drawn to a lantern.\n\nThe ink on them was still wet, forming sentences in a language he shouldn't have been able to read.",
      },
      {
        title: "Chapter 3: The Sigil Awakes",
        content:
          "The geometric star etched onto the leather binding flared bright enough to illuminate the arched alcoves. Somewhere above, heavy footsteps hurried down the spiral staircase.",
      },
      {
        title: "Chapter 4: Forbidden Marginalia",
        content:
          "Draft notes: Rowan realizes the handwriting in the margins belongs to his missing mentor.",
      },
    ],
  },
  // bookcover6: Sorceress standing before a giant glowing celestial zodiac astrolabe
  {
    author: "elena",
    title: "Clockwork of the Stars",
    genre: "Fantasy",
    tags: ["magic", "astrology", "destiny"],
    paid: false,
    cover: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798837643/bookcover6.jpg",
    synopsis:
      "An observatory mage discovers that the brass astrolabe governing the constellations is missing a single gear—and the night sky is beginning to slip.",
    chapters: [
      {
        title: "Chapter 1: The Brass Horizon",
        content:
          "Every night at dusk, Nadia aligned the brass telescopes beneath the open dome. The great zodiac wheel hummed behind her, its golden cogs turning in silent harmony with the drifting nebulae.",
      },
      {
        title: "Chapter 2: A Fraction of a Degree",
        content:
          "Tonight, the alignment was wrong. Nadia raised her palms, channeling starlight between her fingertips to steady the outer ring, but the constellations kept sliding out of their engraved houses.",
      },
      {
        title: "Chapter 3: The Thirteenth House",
        content:
          "Sparks of golden dust swirled around the stone floor mosaic as a hidden gear clicked into place. For the first time in four hundred years, the observatory pointed toward a star that wasn't on any chart.",
      },
      {
        title: "Chapter 4: Eclipse Protocol",
        content:
          "Draft notes: Nadia must travel to the sunken foundry to forge a replacement pin before the new moon.",
      },
    ],
  },
  // bookcover7: Witch in a purple cloak brewing a glowing cosmic potion with a raven
  {
    author: "sofia",
    title: "Violet Alchemist",
    genre: "Fantasy",
    tags: ["magic", "witch", "potions"],
    paid: true,
    cover: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798837644/bookcover7.jpg",
    synopsis:
      "In a candlelit apothecary tucked behind the old cathedral, a young witch bottles pieces of the night sky to cure a kingdom's waking nightmares.",
    chapters: [
      {
        title: "Chapter 1: Crushed Lavender and Star-Dust",
        content:
          "The raven hopped onto the stack of leather journals and tilted its head as Selene lifted the silver spoon. A single drop of luminous violet fell into the glass flask, erupting into tiny swirling galaxies.",
      },
      {
        title: "Chapter 2: Crystals in the Window",
        content:
          "Amethyst prisms hanging over the leaded glass caught the pale moonlight, casting long purple shadows across the parchment diagrams. She had only until the candles burned down to stabilize the mixture.",
      },
      {
        title: "Chapter 3: A Knock After Curfew",
        content:
          "When the iron knocker struck the door three times, the potion flared bright lavender. The raven let out a low warning croak—no ordinary villager came seeking a sleeping draught at this hour.",
      },
      {
        title: "Chapter 4: The Empty Vial",
        content:
          "Draft notes: Reveal who the midnight visitor is and what memory they want erased.",
      },
    ],
  },
  // bookcover8: Ancient glowing leather spellbook floating on a stone pedestal in ruins
  {
    author: "lucas",
    title: "The Pedestal of Runes",
    genre: "Fantasy",
    tags: ["magic", "ruins", "artifact"],
    paid: false,
    cover: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798837642/bookcover8.jpg",
    synopsis:
      "Hidden inside a vine-choked abbey, an ancient tome hovers above its stone altar, waiting for someone brave enough to break its silence.",
    chapters: [
      {
        title: "Chapter 1: Autumn in the Cloister",
        content:
          "Golden leaves drifted through the shattered Gothic arches, swirling around a carved stone pedestal that time had forgotten. Hovering two inches above the slab was a heavy leather grimoire, its gilded edges humming softly.",
      },
      {
        title: "Chapter 2: The Warmth of Old Ink",
        content:
          "Julian reached out a gloved hand. Before his fingers touched the iron clasp, sparks of amber light leapt across the gap, warming the crisp autumn air.",
      },
      {
        title: "Chapter 3: Pages Without End",
        content:
          "The rune-stamped edges pulsed like a slow heartbeat. Whoever had left this book in the ruined chapel hadn't hidden it to protect the world from the book—they had hidden it to protect the book from the world.",
      },
      {
        title: "Chapter 4: The First Word",
        content:
          "Draft notes: Julian speaks the first syllable aloud and the vines around the windows instantly bloom.",
      },
    ],
  },
  // bookcover9: Enchanted forest stream with glowing blue spirits and mushrooms
  {
    author: "maya",
    title: "Lanterns of the Hollow Stream",
    genre: "Fantasy",
    tags: ["forest", "spirits", "nature"],
    paid: false,
    cover: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798837642/bookcover9.jpg",
    synopsis:
      "Follow the winding creek past the bioluminescent mushrooms, where gentle woodland spirits guide lost travelers back to the world they remember.",
    chapters: [
      {
        title: "Chapter 1: Glowing Roots",
        content:
          "By twilight, the woods ceased to belong to maps. Tiny strings of golden moss illuminated the overhanging branches while translucent blue spirits drifted silently above the mossy roots.",
      },
      {
        title: "Chapter 2: The Whispering Brook",
        content:
          "Tessa stepped from stone to stone along the shallow stream, careful not to brush the spotted caps of the glowing mushrooms. Every ripple reflected lights that weren't hanging in the trees above.",
      },
      {
        title: "Chapter 3: A Silent Invitation",
        content:
          "One small spirit drifted closer, hovering just beyond her outstretched fingers before darting deeper into the misty bend of the trail. Tessa knew better than to follow—yet her boots moved on their own.",
      },
      {
        title: "Chapter 4: Beyond the Canopy",
        content:
          "Draft notes: The spirits lead Tessa to a forgotten doorway carved into the trunk of an elder oak.",
      },
    ],
  },
  // bookcover10: Majestic stag with glowing antlers in a sunlit forest stream
  {
    author: "ethan",
    title: "Crown of Morning Light",
    genre: "Fantasy",
    tags: ["forest", "nature", "myth"],
    paid: false,
    cover: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798837643/bookcover10.jpg",
    synopsis:
      "When a hunter tracks the legendary sunlit stag into the heart of the old-growth woods, he must choose between his village's survival and the magic of the valley.",
    chapters: [
      {
        title: "Chapter 1: Golden Shafts",
        content:
          "Beams of morning sun sliced through the dense green canopy, turning the mist into ribbons of silk. Owen held his breath behind the fern bank as the stag stepped gracefully into the bubbling brook.",
      },
      {
        title: "Chapter 2: Antlers of Dawn",
        content:
          "The creature's antlers shimmered faintly, as though carved from pale sunlight rather than bone. Where its hooves touched the mossy bank, tiny wildflowers seemed to straighten toward the sky.",
      },
      {
        title: "Chapter 3: The Unstrung Bow",
        content:
          "The stag paused and looked straight through the foliage at Owen. There was no fear in its dark eyes—only the quiet patience of something that had watched seasons turn for centuries.",
      },
      {
        title: "Chapter 4: The Empty Quiver",
        content:
          "Draft notes: Owen returns to the village empty-handed and must explain why the valley must be protected.",
      },
    ],
  },
  // bookcover11: Colossal ancient tree with waterfalls, bridges, and stone ruins
  {
    author: "liam",
    title: "Roots of the Sanctuary",
    genre: "Fantasy",
    tags: ["forest", "worldbuilding", "adventure"],
    paid: true,
    cover: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798837643/bookcover11.jpg",
    synopsis:
      "Suspended between twin waterfalls, a sprawling city of stone arches and wooden bridges thrives within the tangled roots of the oldest tree on earth.",
    chapters: [
      {
        title: "Chapter 1: The Twin Bridges",
        content:
          "From the cliff trail, the Great Tree looked like a mountain draped in emerald leaves. Two arched wooden bridges spanned the misty chasm, leading travelers toward stone stairways woven right into the ancient bark.",
      },
      {
        title: "Chapter 2: Waterfalls and Lanterns",
        content:
          "The constant roar of cascading water drowned out the chatter of the marketplace. Golden lanterns blinked to life among the ruined archways as afternoon sunlight filtered softly through the canopy.",
      },
      {
        title: "Chapter 3: Beneath the Bark",
        content:
          "Legends claimed the roots reached all the way down to the subterranean rivers. Somewhere in the hollow beneath the central staircase lay the seed-vault that kept the entire continent green.",
      },
      {
        title: "Chapter 4: The Blighted Branch",
        content:
          "Draft notes: A courier arrives with news that a single bough on the western side has turned to grey ash.",
      },
    ],
  },
  // bookcover12: Giant circular ring space station orbiting Earth
  {
    author: "noah",
    title: "Ringworld Horizon",
    genre: "Science fiction",
    tags: ["space", "orbit", "future"],
    paid: true,
    cover: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798837644/bookcover12.jpg",
    synopsis:
      "Aboard humanity's largest orbital ring, an engineer uncovers a flaw in the solar array that threatens to drop the station out of Earth's embrace.",
    chapters: [
      {
        title: "Chapter 1: Blue Marble Below",
        content:
          "From the shuttle cockpit, the Orbital Ring looked like a silver halo bolted around the blue curve of Earth. Three escort craft peeled off in tight formation as Maya cleared the outer docking beacon.",
      },
      {
        title: "Chapter 2: Spin Gravity",
        content:
          "Inside Sector Four, the hum of the rotation engines was so constant nobody heard it anymore. Only when the bulkhead vibrated twice out of rhythm did Chief Engineer Cole drop his tablet.",
      },
      {
        title: "Chapter 3: Solar Drift",
        content:
          "The western array was losing two percent efficiency every hour. If they couldn't recalibrate the stabilizers before the station crossed into Earth's shadow, the backup batteries wouldn't hold.",
      },
      {
        title: "Chapter 4: Tether Break",
        content:
          "Draft notes: Cole suits up for an emergency spacewalk along the outer hull as a micrometeor swarm approaches.",
      },
    ],
  },
  // bookcover13: Sleek spacecraft entering a swirling cosmic wormhole
  {
    author: "elena",
    title: "Through the Nebula Gate",
    genre: "Science fiction",
    tags: ["space", "wormhole", "exploration"],
    paid: true,
    cover: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798837646/bookcover13.jpg",
    synopsis:
      "When a deep-space scout ship triggers an unmapped anomaly, its pilot has ninety seconds to decide whether to turn back or ride the vortex into another galaxy.",
    chapters: [
      {
        title: "Chapter 1: Violet Turbulence",
        content:
          "The sensors screamed as the vortex bloomed ahead of the bow. Swirls of violet plasma and golden starlight twisted into a funnel wider than any planet the ship had ever charted.",
      },
      {
        title: "Chapter 2: Full Thrusters",
        content:
          "Twin blue exhaust plumes flared bright against the void. Pilot Vance braced his shoulders against the harness as the hull began to sing under the gravitational shear.",
      },
      {
        title: "Chapter 3: Event Horizon",
        content:
          "Communication with command dissolved into rhythmic static. In the sudden quiet of the cockpit, the stars ahead stretched into long silver needles—and then vanished entirely.",
      },
      {
        title: "Chapter 4: Unknown Sky",
        content:
          "Draft notes: The ship emerges into a star system with no record in the galactic database.",
      },
    ],
  },
  // bookcover14: Martian colony with glass biodomes, solar panels, and a rover
  {
    author: "mateo",
    title: "Green Domes of Ares",
    genre: "Science fiction",
    tags: ["mars", "colony", "survival"],
    paid: false,
    cover: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798837645/bookcover14.jpg",
    synopsis:
      "On the dusty rim of Valles Marineris, two botanists race to save the colony's primary biodome before the seasonal dust storm blots out the sun for months.",
    chapters: [
      {
        title: "Chapter 1: Red Dust, Green Leaves",
        content:
          "The six-wheeled rover kicked up plumes of rust-colored silt as it rolled down the canyon track. Ahead, the geodesic glass dome glowed warmly against the barren Martian afternoon, filled with rows of thriving citrus trees.",
      },
      {
        title: "Chapter 2: Two Moons Over the Ridge",
        content:
          "Phobos and Deimos hung low in the dusty pink sky. Outside the airlock, the two astronauts compared pressure readings on a rugged tablet while the distant solar panels pivoted slowly to catch the last light.",
      },
      {
        title: "Chapter 3: Hairline Fracture",
        content:
          "Alert chime seventeen was the one everyone dreaded. A micro-fracture had appeared in Panel B-4 of the eastern greenhouse, leaking precious humidity into the thin red air.",
      },
      {
        title: "Chapter 4: Dust Wall",
        content:
          "Draft notes: Satellite imagery shows a continental storm approaching twelve hours ahead of schedule.",
      },
    ],
  },
  // bookcover15: Two astronauts gazing at a massive sci-fi tower beneath a ringed gas giant
  {
    author: "lucas",
    title: "Spire of the Ringed Giant",
    genre: "Science fiction",
    tags: ["space", "mystery", "aliens"],
    paid: true,
    cover: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798837645/bookcover15.jpg",
    synopsis:
      "Landing on an uncharted moon orbiting a ringed gas giant, two explorers find a towering obsidian citadel that is still broadcasting a welcoming signal.",
    chapters: [
      {
        title: "Chapter 1: The Horizon Spire",
        content:
          "They crested the dusty ridge and froze in unison. Rising from the canyon floor was a sleek metallic tower tall enough to pierce the thin haze, silhouetted against the sweeping rings of the gas giant above.",
      },
      {
        title: "Chapter 2: Radio Silence",
        content:
          "\"Tell me our maps are corrupted,\" murmured Commander Reyes over the suit comm. Dr. Chen didn't answer; her visor was tilted upward, tracking a faint blue beacon pulsing from the spire's apex.",
      },
      {
        title: "Chapter 3: Footprints in the Silt",
        content:
          "As they descended the rocky slope, the dust grew strangely uniform—smooth as poured glass, with zero signs of meteorite craters anywhere near the structure's base.",
      },
      {
        title: "Chapter 4: The Open Door",
        content:
          "Draft notes: Describe the interior acoustics and the first hologram that activates when they step inside.",
      },
    ],
  },
  // bookcover16: Dragon on a cliff overlooking a floating fantasy castle with waterfalls and airships
  {
    author: "clara",
    title: "Sky-Keep and Scale",
    genre: "Fantasy",
    tags: ["dragons", "sky-island", "airships"],
    paid: true,
    cover: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798837646/bookcover16.jpg",
    synopsis:
      "High above the cloud sea, floating citadels trade by airship while a lone guardian dragon watches over the fragile truce between sky and stone.",
    chapters: [
      {
        title: "Chapter 1: Floating Bastions",
        content:
          "White spires rose into the morning clouds, surrounded by satellite islets kept aloft by ancient wind-stones. Waterfalls tumbled off the cliff edges, dissolving into mist long before reaching the earth below.",
      },
      {
        title: "Chapter 2: Airships on the Approach",
        content:
          "Two slender dirigibles drifted past the central keep, their sails catching the warm sunrise. From the opposite precipice, a dark-scaled dragon watched them silently, its wings half-folded against the breeze.",
      },
      {
        title: "Chapter 3: The Messenger's Flare",
        content:
          "A streak of emerald smoke shot up from the lower gatehouse. The truce held for now, but the courier aboard the lead airship carried orders that would test the dragon's patience.",
      },
      {
        title: "Chapter 4: Below the Clouds",
        content:
          "Draft notes: The protagonist falls from the lower bridge and discovers what actually lies beneath the cloud sea.",
      },
    ],
  },
  // bookcover17: Steampunk celestial inventor in goggles adjusting glowing star globes and brass gears
  {
    author: "sofia",
    title: "The Starlight Mechanist",
    genre: "Fantasy",
    tags: ["steampunk", "magic", "invention"],
    paid: false,
    cover: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798837646/bookcover17.jpg",
    synopsis:
      "In a cluttered attic observatory, a brilliant artificer builds brass orreries powered by bottled constellations—until his newest creation begins to draw its own maps.",
    chapters: [
      {
        title: "Chapter 1: Brass and Constellations",
        content:
          "Arthur adjusted his leather-strapped goggles and lifted the glowing blue orb with gloved fingers. Around his workbench, tiny brass gears lay scattered across hand-drawn star charts glistening with spilled lamp oil.",
      },
      {
        title: "Chapter 2: The Hanging Spheres",
        content:
          "Overhead, twin armillary spheres rotated lazily from iron chains, casting warm golden constellations across the bookshelves. He needed just one more ounce of tension on the mainspring to synchronize the cycle.",
      },
      {
        title: "Chapter 3: Off the Chart",
        content:
          "As the blue sphere clicked into the brass cradle, the ink lines on the parchment beneath his palms began to drift. The machine wasn't showing tonight's sky—it was showing the sky a century from now.",
      },
      {
        title: "Chapter 4: The Clockmaker's Guild",
        content:
          "Draft notes: Two guild inspectors arrive at dawn demanding to see Arthur's unlicensed star-capture license.",
      },
    ],
  },
  // bookcover18: Magical nighttime forest with twin moons and glowing purple/teal flora
  {
    author: "ana",
    title: "Under Two Moons",
    genre: "Fantasy",
    tags: ["forest", "night", "magic"],
    paid: false,
    cover: "https://res.cloudinary.com/tzxqhpqr/image/upload/v1798837648/bookcover18.jpg",
    synopsis:
      "Only when the twin moons align over the bioluminescent grove does the silver creek run backward, carrying whispered letters between two separate worlds.",
    chapters: [
      {
        title: "Chapter 1: Twin Silver Lights",
        content:
          "Both moons stood bright and full above the clearing, turning the canopy into a tapestry of indigo, violet, and teal. Hanging vines swayed gently in the cool breeze, dripping faint specks of luminescence into the water.",
      },
      {
        title: "Chapter 2: The Glowing Bank",
        content:
          "Lyra knelt beside a cluster of translucent mushrooms that hummed softly at her approach. She folded the parchment note into a tiny paper boat and set it carefully upon the glowing creek.",
      },
      {
        title: "Chapter 3: Upstream Current",
        content:
          "Against every rule of gravity, the water reversed direction. The little boat drifted steadily upstream, disappearing beneath the arching roots into the mist where the twin reflections met.",
      },
      {
        title: "Chapter 4: A Reply at Dawn",
        content:
          "Draft notes: The next morning, a paper boat made of unfamiliar silver leaf rests on the muddy bank.",
      },
    ],
  },
];

async function main() {
  await migrate({ log: () => {} });
  const client = await pool.connect();
  try {
    const existing = await client.query(
      `SELECT 1 FROM users WHERE lower(email) = 'ana@example.com'`,
    );
    if ((existing.rowCount ?? 0) > 0) {
      console.log("Demo data is already there, nothing to do.");
      return;
    }
    await client.query("BEGIN");

    const hash = await bcrypt.hash("password123", config.bcryptRounds);
    const userIds: Record<string, number> = {};

    for (const u of USERS) {
      const { rows } = await client.query(
        `INSERT INTO users (username, email, password_hash, display_name, avatar_url)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [u.username, `${u.username}@example.com`, hash, u.display, u.avatar],
      );
      userIds[u.username] = rows[0].id;
    }

    const workIds: number[] = [];
    for (const [wi, w] of works.entries()) {
      // Older works first, so "Most recent" and the dates on screen look natural.
      const daysAgo = works.length - wi + 3;
      const genre = await client.query(
        "SELECT id FROM genres WHERE name = $1",
        [w.genre],
      );
      const { rows } = await client.query(
        `INSERT INTO works (author_id, genre_id, title, synopsis, cover_url, created_at)
         VALUES ($1, $2, $3, $4, $5, now() - make_interval(days => $6::int))
         RETURNING id`,
        [userIds[w.author], genre.rows[0].id, w.title, w.synopsis, w.cover, daysAgo],
      );
      const workId = rows[0].id;
      workIds.push(workId);

      for (const tagName of w.tags) {
        const tag = await client.query(
          `INSERT INTO tags (name) VALUES ($1) ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
          [tagName],
        );
        await client.query(
          "INSERT INTO work_tags (work_id, tag_id) VALUES ($1, $2)",
          [workId, tag.rows[0].id],
        );
      }

      // Chapters 1-2 free and published; chapter 3 paid (0.99 EUR) when monetized; chapter 4 is a draft.
      const meta = [
        { n: 1, paid: false, status: "published" },
        { n: 2, paid: false, status: "published" },
        { n: 3, paid: w.paid, status: "published" },
        { n: 4, paid: false, status: "draft" },
      ];

      for (const [idx, c] of meta.entries()) {
        const chData = w.chapters[idx];
        await client.query(
          `INSERT INTO chapters (work_id, chapter_number, title, content, status, is_paid, price_cents, published_at)
           VALUES ($1, $2, $3, $4, $5::varchar, $6, $7,
                   CASE WHEN $5::varchar = 'published' THEN now() - make_interval(days => $8::int) END)`,
          [
            workId,
            c.n,
            chData.title,
            chData.content,
            c.status,
            c.paid,
            c.paid ? 99 : null,
            daysAgo - (c.n - 1),
          ],
        );
      }
    }

    // Social activity: likes and follows distributed across the users.
    // Every work gets a different number of likes (1 to 7) so "Most liked" has a real order.
    const usernames = USERS.map((u) => u.username);
    for (const [i, workId] of workIds.entries()) {
      const author = works[i].author;
      const likeTotal = 1 + ((i * 5) % 7);
      for (let k = 1; k <= likeTotal; k++) {
        const liker = usernames[(i + k) % usernames.length];
        if (liker === author) continue;
        await client.query(
          "INSERT INTO work_likes (user_id, work_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
          [userIds[liker], workId],
        );
      }
    }

    const followPairs: [string, string][] = [
      ["ana", "liam"],
      ["ana", "noah"],
      ["ana", "clara"],
      ["sofia", "elena"],
      ["sofia", "maya"],
      ["lucas", "noah"],
      ["lucas", "mateo"],
      ["ethan", "liam"],
      ["ethan", "ana"],
      ["maya", "clara"],
      ["elena", "sofia"],
      ["clara", "lucas"],
      ["lucia", "ana"],
      ["lucia", "clara"],
      ["lucia", "liam"],
    ];

    for (const [follower, followed] of followPairs) {
      await client.query(
        "INSERT INTO follows (follower_id, followed_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
        [userIds[follower], userIds[followed]],
      );
    }

    // Comments on published chapters [work index, chapter number, commenter, text].
    // Each one also creates the "new comment" notification for the work's author (never for yourself),
    // the same thing comment.service does when a comment is posted through the API.
    const COMMENTS: [number, number, string, string][] = [
      [0, 1, "ana", "That brass-coloured sky is a perfect opening image. I could see the whole valley."],
      [0, 2, "lucia", "The Obsidian Bridge scene had me holding my breath."],
      [0, 1, "noah", "Great pacing. Waiting for the next chapter!"],
      [1, 1, "clara", "A thousand years of breathing in the dark. Chills."],
      [1, 2, "lucia", "I love that the fire pulls heat inward instead of burning outward."],
      [2, 1, "liam", "Mistaking a dragon for a ridge of granite is such a good hook."],
      [2, 2, "lucia", "The memories in the iris are beautifully written."],
      [3, 1, "lucas", "The ravens scattering into the clouds is a lovely detail."],
      [4, 2, "sofia", "Ink that is still wet on a torn page. Fantastic image."],
      [5, 1, "maya", "The idea of a missing gear in the sky is so original."],
      [6, 1, "ethan", "Star-dust in lavender: I want to visit this apothecary."],
      [8, 2, "lucia", "Such a calm, cosy chapter. The glowing mushrooms made my day."],
      [11, 1, "mateo", "The orbital ring from the shuttle window is a great first scene."],
      [13, 1, "ana", "Martian citrus trees! I did not expect that and I love it."],
      [17, 1, "lucia", "Two moons and a creek that runs backwards. Please write more."],
    ];
    for (const [i, chapterNo, commenter, text] of COMMENTS) {
      const chapter = await client.query(
        "SELECT id FROM chapters WHERE work_id = $1 AND chapter_number = $2",
        [workIds[i], chapterNo],
      );
      const comment = await client.query(
        `INSERT INTO comments (chapter_id, user_id, content, created_at)
         VALUES ($1, $2, $3, now() - make_interval(hours => $4::int))
         RETURNING id`,
        [chapter.rows[0].id, userIds[commenter], text, 5 + chapterNo],
      );
      if (works[i].author !== commenter) {
        await client.query(
          `INSERT INTO notifications (user_id, type, chapter_id, comment_id)
           VALUES ($1, 'new_comment', $2, $3)`,
          [userIds[works[i].author], chapter.rows[0].id, comment.rows[0].id],
        );
      }
    }

    await client.query("COMMIT");
    console.log(
      `Seeded ${USERS.length} users, ${works.length} works and ${COMMENTS.length} comments. Log in with any account (e.g. lucia@example.com / password123)`,
    );
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

main()
  .then(() => pool.end())
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });