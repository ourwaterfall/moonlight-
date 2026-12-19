import { ARCHETYPES } from './archetypes';
import { ASCENDED_FORMS } from './archetypesAscended';
import { ArchetypeId, EvolutionStageDef, Fighter, SpecialAttackDef, StatusEffectType } from './types';

/**
 * Evolution paths. Every fighter has three stages (STAGE 2, STAGE 3, FINAL). Each stage upgrades one of the
 * fighter's own specials into an empowered version (same style, so the move keeps its identity, but with
 * more damage, a stronger status and an extra choreographed closing beat at stage 2+), and adds a passive
 * perk. The ultimate is always the last entry of a fighter's effective specials.
 */

interface StageSeed {
  name: string;
  title: string;
  perk: string;
  aura: string;
  passive?: StatusEffectType;
  onHit?: StatusEffectType;
  lifesteal?: number;
  upgradeName: string;
}

const STAGE_BASE = [
  { stage: 1 as const, stageLabel: 'STAGE 2' as const, hp: 0.25, dmg: 1.18, spd: 1.06, scale: 1.03 },
  { stage: 2 as const, stageLabel: 'STAGE 3' as const, hp: 0.5, dmg: 1.36, spd: 1.12, scale: 1.06 },
  { stage: 3 as const, stageLabel: 'FINAL' as const, hp: 0.85, dmg: 1.6, spd: 1.2, scale: 1.09 },
];

const S = (
  name: string,
  title: string,
  perk: string,
  aura: string,
  upgradeName: string,
  extra: Partial<Pick<StageSeed, 'passive' | 'onHit' | 'lifesteal'>> = {}
): StageSeed => ({ name, title, perk, aura, upgradeName, ...extra });

const SEEDS: Partial<Record<ArchetypeId, [StageSeed, StageSeed, StageSeed]>> = {
  // ==================== ELDRITCH & HORROR ====================
  azathoth: [
    S('Azathoth, Stirring', 'The Pipers Falter', 'Chaos Bleed: hits daze', '#f0abfc', 'Chorus of Pipers: Discordant Choir', { onHit: 'daze' }),
    S('Azathoth, Seething', 'Nuclear Chaos', 'Boiling Core: unstoppable', '#e879f9', 'Reality Tear: Torn Firmament', { passive: 'unstoppable' }),
    S('Azathoth, Daemon Sultan', 'Centre of All Things', 'Unmaking: burn + lifesteal', '#fdf4ff', 'Chaos Nova: Primordial Nova', { onHit: 'burn', lifesteal: 0.12, passive: 'regen' }),
  ],
  nyarlathotep: [
    S('Nyarlathotep, Masked', 'The Black Pharaoh', 'Thousand Faces: hits curse', '#fbbf24', 'Mask Swap: Mask of War', { onHit: 'curse' }),
    S('Nyarlathotep, Herald', 'Soul and Messenger', 'Whispering Shadow: haste', '#a855f7', 'Whispers of Madness: Unbearable Truth', { passive: 'haste' }),
    S('Nyarlathotep, Unmasked', 'The Crawling Chaos', 'Faceless: fear + lifesteal', '#7c3aed', 'Grasp of the Black Pharaoh: Thousand Arms', { onHit: 'fear', lifesteal: 0.12 }),
  ],
  cthulhu: [
    S('Cthulhu, Dreaming', 'Asleep Beneath the Sea', 'Deep Pressure: hits cripple', '#4ade80', 'Tentacle Embrace: Crushing Deep', { onHit: 'cripple' }),
    S('Cthulhu, Stirring', 'The Stars Align', 'Tidal Bulk: unstoppable', '#22c55e', "R'lyeh Tide: Black Flood", { passive: 'unstoppable' }),
    S('Cthulhu, Awakened', 'Great Old One', 'Sunken King: regen + nightmare', '#bbf7d0', 'Wing Buffet: Hurricane Wings', { passive: 'regen', onHit: 'nightmare' }),
  ],
  valak: [
    S('Valak, Serpent Herald', 'Caller of Snakes', 'Venom Fangs: hits poison', '#f59e0b', 'Twin Dragon Breath: Blazing Venom', { onHit: 'poison' }),
    S('Valak, Gold-Finder', 'Keeper of Hidden Hoards', 'Gilded Wings: haste', '#facc15', 'Serpent Swarm: Nest of Vipers', { passive: 'haste' }),
    S('Valak, Great President', 'Lord of Thirty-Eight Legions', 'Grimoire Seal: curse + lifesteal', '#fde68a', 'Curse of Buried Gold: Dragon Hoard', { onHit: 'curse', lifesteal: 0.1 }),
  ],
  grinmaw: [
    S('Grinmaw, Ringmaster', 'Tent of Teeth', 'Razor Confetti: hits bleed', '#c084fc', 'Jack-in-the-Box: Double Crank', { onHit: 'bleed' }),
    S('Grinmaw, Calliope', 'The Tune That Follows', 'Showtime: haste', '#facc15', 'Confetti Blades: Ticker-Tape Storm', { passive: 'haste' }),
    S('Grinmaw, Last Clown Standing', 'Grin Without End', 'Encore: daze + lifesteal', '#fde047', 'Hypno-Lantern: Spiral of Sleep', { onHit: 'daze', lifesteal: 0.1 }),
  ],
  hook_abbot: [
    S('The Hook Abbot, Flagellant', 'Bearer of the Bell', 'Barbed Faith: hits bleed', '#ea580c', 'Hooks from Below: Many Hooks', { onHit: 'bleed' }),
    S('The Hook Abbot, Confessor', 'Ringer of Penance', 'Iron Vow: unstoppable', '#f97316', 'Bell of Penance: Leaden Toll', { passive: 'unstoppable' }),
    S('The Hook Abbot, Iron Saint', 'Halo of Rust', 'Absolution: cripple + lifesteal', '#fdba74', 'Penance Brand: Stigmata', { onHit: 'cripple', lifesteal: 0.12 }),
  ],
  somnus: [
    S('Somnus, Drowsing', 'Moth of Midnight', 'Lull: hits slow to sleep', '#c4b5fd', 'Sleep Fog: Lavender Haze', { onHit: 'daze' }),
    S('Somnus, Dream-Eater', 'Silk-Winged Hunger', 'Night Flight: haste', '#a78bfa', 'Dream Drag: Bottomless Dream', { passive: 'haste' }),
    S('Somnus, Endless Night', 'The Last Lullaby', 'Never Wake: nightmare + lifesteal', '#ede9fe', 'Moth Swarm: Eclipse of Moths', { onHit: 'nightmare', lifesteal: 0.12 }),
  ],
  mirelle: [
    S('Mirelle, Rising Water', 'Girl in the Well', 'Cold Water: hits frostbite', '#2dd4bf', 'Rising-Water Lash: Torrent', { onHit: 'frostbite' }),
    S('Mirelle, Reedbound', 'Mother of Reeds', 'Still Pond: regenerates', '#14b8a6', 'Reed Binding: Drowning Hair', { passive: 'regen' }),
    S('Mirelle, the Deep Well', 'Queen Below the Water', 'Undertow: cripple + lifesteal', '#99f6e4', 'Well Ambush: Bottomless Well', { onHit: 'cripple', lifesteal: 0.1 }),
  ],
  marsh_butcher: [
    S('The Marsh Butcher, Wading', 'Out of the Reeds', 'Rusty Hook: hits bleed', '#84cc16', 'Relentless: Unstoppable Stride', { onHit: 'bleed' }),
    S('The Marsh Butcher, Mud-Born', 'Cannot Be Kept Down', 'Bog Hide: unstoppable', '#65a30d', 'Billhook Hurl: Long Chain', { passive: 'unstoppable' }),
    S('The Marsh Butcher, Legend of the Bog', 'Every Campfire Story', 'Harvest Moon: hemorrhage + lifesteal', '#bef264', 'Lantern Out: Total Dark', { onHit: 'hemorrhage', lifesteal: 0.12 }),
  ],
  assimilant: [
    S('Assimilant, Budding', 'Something Learning', 'Barbed Nodes: hits poison', '#22d3ee', 'Tendril Burst: Thicket', { onHit: 'poison' }),
    S('Assimilant, Mimic', 'Wearing Your Shape', 'Cellular Haste: haste', '#67e8f9', 'Mimicry: Perfect Copy', { passive: 'haste' }),
    S('Assimilant, Hive', 'All Become One', 'Absorption: lifesteal + regen', '#a5f3fc', 'Split: Brood', { lifesteal: 0.18, passive: 'regen' }),
  ],
  // ==================== ORIGINAL ANIME-STYLE FIGHTERS ====================
  aurel_vane: [
    S("Suzu Kiriha, Updraft", "Wind at Her Back", "Tailwind: haste aura", '#fdba74', "Kite-Spar Vault: High Wire", { passive: "haste" }),
    S("Suzu Kiriha, Lantern Night", "Festival Runner", "Paper Heat: hits burn", '#fb923c', "Lantern Barrage: Five Lanterns", { onHit: "burn" }),
    S("Suzu Kiriha, Sky Courier", "Every Rooftop Hers", "Gale Rider: haste + lifesteal", '#ffedd5', "Updraft Ribbon: Typhoon Ribbon", { passive: "haste", lifesteal: 0.1 }),
  ],
  veyran_korr: [
    S("Bastion Okoro, Shift Lead", "Overtime", "Hot Rivets: hits burn", '#fdba74', "Rivet Driver Rush: Double Drive", { onHit: "burn" }),
    S("Bastion Okoro, Foreman", "Steam Pressure", "Hard Hat: unstoppable", '#f97316', "Hot Rivet Spray: Full Magazine", { passive: "unstoppable" }),
    S("Bastion Okoro, Yard Master", "The Dock Holds", "Pneumatic Core: armour break + regen", '#ffedd5', "Hydraulic Press: Twin Press", { onHit: "armor_break", passive: "regen" }),
  ],
  calen_vey: [
    S("Mina Calder, Fresh Ink", "First Page", "Wet Ink: hits bleed", '#fca5a5', "Pause Stroke: Double Pause", { onHit: "bleed" }),
    S("Mina Calder, Steady Hand", "Second Draft", "Flow: regen", '#ef4444', "Ink Tide: Twin Tide", { passive: "regen" }),
    S("Mina Calder, Master Hand", "The Last Page", "Seal of Mastery: haste + lifesteal", '#fee2e2', "Seal Stamp: Grand Seal", { passive: "haste", lifesteal: 0.1 }),
  ],
  zuri_en: [
    S("Oduya Reedsong, Tuned", "Clear Tone", "Ringing: hits silence", '#fde68a', "Bell Chain Lash: Double Chain", { onHit: "silence" }),
    S("Oduya Reedsong, Bell Tower", "Morning Peal", "Harmony: regen", '#fcd34d', "Resonant Peal: Deep Peal", { passive: "regen" }),
    S("Oduya Reedsong, Grand Carillon", "Mountain Voice", "Resonance: unstoppable + lifesteal", '#fef9c3', "Echo Bells: Five Bells", { passive: "unstoppable", lifesteal: 0.1 }),
  ],
  serakai: [
    S("Ilse Varga, Calibrated", "Precise Orbits", "Lens Flare: hits blind", '#fde047', "Planet Shot: Binary Planets", { onHit: "blind" }),
    S("Ilse Varga, Observatory", "Night Shift", "Clockwork Poise: haste", '#facc15', "Gear Ring Halo: Quad Rings", { passive: "haste" }),
    S("Ilse Varga, Grand Orrery", "All Planets Aligned", "Perfect Model: lifesteal + cripple", '#fef9c3', "Gravity Lens: Twin Lenses", { onHit: "cripple", lifesteal: 0.1 }),
  ],
  myx_4: [
    S("Thistle, Sprouted", "Green Fury", "Thorns: hits bleed", '#d9f99d', "Briar Lash: Double Lash", { onHit: "bleed" }),
    S("Thistle, Bramble Crown", "Wild Hedge", "Photosynthesis: regen", '#a3e635', "Seedpod Decoy: Seed Swarm", { passive: "regen" }),
    S("Thistle, Old Growth", "The Garden Wakes", "Root Network: lifesteal + poison", '#ecfccb', "Bramble Cyclone: Thornstorm", { onHit: "poison", lifesteal: 0.12 }),
  ],
  gumori: [
    S("Pell Haddock, Shore Leave", "Salty", "Ballast: hits daze", '#7dd3fc', "Buoy Bounce: Pinball Pier", { onHit: "daze" }),
    S("Pell Haddock, Bosun", "Rope Burn", "Sea Legs: regen", '#38bdf8', "Barnacle Toss: Full Hold", { passive: "regen" }),
    S("Pell Haddock, Harbor King", "Calm After the Storm", "Ocean Lungs: unstoppable + lifesteal", '#e0f2fe', "Second Wind: Third Wind", { passive: "unstoppable", lifesteal: 0.12 }),
  ],
  tala_voss: [
    S("Sable Aranda, Night Watch", "First Light", "Glare: hits blind", '#fde68a', "Beacon Draw: Long Beam", { onHit: "blind" }),
    S("Sable Aranda, Storm Keeper", "Foghorn", "Steady Lamp: haste", '#fbbf24', "Fog Lamp: Pea-Souper", { passive: "haste" }),
    S("Sable Aranda, The Great Light", "Guiding Every Ship", "Beacon: armour break + unstoppable", '#fef3c7', "Lighthouse Sweep: Full Rotation", { onHit: "armor_break", passive: "unstoppable" }),
  ],
  axi_9: [
    S("Juno Halcyon, Rookie Jammer", "Fresh Wheels", "Spark Wheels: hits shock", '#86efac', "Jammer Heel: Triple Heel", { onHit: "shock" }),
    S("Juno Halcyon, Pivot Captain", "Lead Jammer", "Momentum: haste", '#4ade80', "Pivot Block: Spin Out", { passive: "haste" }),
    S("Juno Halcyon, League Legend", "Final Lap Forever", "Track Queen: regen + armour break", '#dcfce7', "Ring Toss Fan: Nine Hoops", { passive: "regen", onHit: "armor_break" }),
  ],
  brakka_orr: [
    S("Tavish Greyholm, Morning Shift", "Still Got It", "Granite Hands: hits knock down", '#fde68a', "Chisel Rush: Quarry Cart", { onHit: "knockdown" }),
    S("Tavish Greyholm, Master Mason", "Cornerstone", "Bedrock: unstoppable", '#fcd34d', "Keystone Drop: Arch Builder", { passive: "unstoppable" }),
    S("Tavish Greyholm, Mountain-Shaper", "Seventy Years of Stone", "Patience: regen + lifesteal", '#fef9c3', "Stone Song: Landslide", { passive: "regen", lifesteal: 0.1 }),
  ],
  rillo_venn: [
    S("Lark Mendez, Corner Act", "First Crowd", "Misdirection: haste", '#fecaca', "Pick a Card: Full Deck", { passive: "haste" }),
    S("Lark Mendez, Headliner", "Sold Out", "Dazzle: hits daze", '#fca5a5', "Ring Trick: Chain of Rings", { onHit: "daze" }),
    S("Lark Mendez, Grand Illusionist", "The Prestige of the Street", "Encore: regen + burn", '#fee2e2', "Grand Reveal: Double Reveal", { passive: "regen", onHit: "burn" }),
  ],
  oryx_ten: [
    S("Abbess Noor, First Vigil", "Quiet Hours", "Hush: hits silence", '#99f6e4', "Hush: Deeper Hush", { onHit: "silence" }),
    S("Abbess Noor, Lamp-Bearer", "Night Prayer", "Serenity: haste", '#5eead4', "Snuffing Lamp: Two Lamps", { passive: "haste" }),
    S("Abbess Noor, The Silent Lamp", "Ten Thousand Vigils", "Grace: armour break + regen", '#ccfbf1', "Quiet Step: Unseen Step", { onHit: "armor_break", passive: "regen" }),
  ],
  solenne_arc: [
    S("Solenne Arc, Split-Light", "Seven Edges", "Glare: hits blind", '#ddd6fe', "Spectrum Lance: Twin Prism", { onHit: "blind" }),
    S("Solenne Arc, Halo Form", "Living Prism", "Refraction: haste aura", '#c4b5fd', "Refraction Rush: Fourfold", { passive: "haste" }),
    S("Solenne Arc, White Light", "Every Color at Once", "Radiance: regen + lifesteal", '#f5f3ff', "Rainbow Bulwark: Aurora Shell", { passive: "regen", lifesteal: 0.1 }),
  ],
  gorrin_vale: [
    S("Gorrin Vale, Surf-Bound", "High Tide", "Wet Footing: hits slow", '#67e8f9', "Riptide Rush: Double Current", { onHit: "cripple" }),
    S("Gorrin Vale, Stormsurge", "Whitecap Aura", "Swell: unstoppable", '#22d3ee', "Undertow Palm: Rip Tide", { passive: "unstoppable" }),
    S("Gorrin Vale, Ocean Unbound", "Tide Without End", "Undertow: lifesteal + regen", '#cffafe', "Geyser Uppercut: Twin Spout", { passive: "regen", lifesteal: 0.12 }),
  ],
  imani_okafor: [
    S("Imani Okafor, En Pointe", "Lighter Than Air", "Float: hits shear wind", '#f9a8d4', "Heavy Step: Double Weight", { onHit: "wind_shear" }),
    S("Imani Okafor, Orbit Form", "Bent Light", "Low Gravity: haste", '#f472b6', "Float Lock: Zero-G Field", { passive: "haste" }),
    S("Imani Okafor, Event Horizon", "Nothing Escapes", "Singularity: lifesteal + cripple", '#fdf2f8', "Orbit Rush: Triple Fall", { onHit: "cripple", lifesteal: 0.1 }),
  ],
  ryota_hanabira: [
    S("Ryota Hanabira, Lit Fuse", "First Spark", "Sparkler: hits burn", '#fde047', "Roman Candle Jabs: Double Stream", { onHit: "burn" }),
    S("Ryota Hanabira, Festival Form", "Sky Blossom", "Powder Rush: haste", '#fbbf24', "Starburst Rush: Chain Pop", { passive: "haste" }),
    S("Ryota Hanabira, Grand Finale", "The Whole Show", "Showstopper: lifesteal + daze", '#fef9c3', "Chrysanthemum Shell: Triple Bloom", { onHit: "daze", lifesteal: 0.1 }),
  ],
  vessa_thorne: [
    S("Vessa Thorne, First Plate", "Forged in Aura", "Iron Will: armour break on hit", '#fca5a5', "Aura Pike Throw: Twin Pikes", { onHit: "armor_break" }),
    S("Vessa Thorne, Full Harness", "Walking Fortress", "Plated: unstoppable", '#f87171', "Bastion Charge: Siege Ram", { passive: "unstoppable" }),
    S("Vessa Thorne, Sovereign Armor", "Unbroken Knight", "Ringing Steel: regen + lifesteal", '#fee2e2', "Clash Ring: Echoing Steel", { passive: "regen", lifesteal: 0.1 }),
  ],
  tomo_brask: [
    S("Tomo Brask, Taped Up", "Market Scrapper", "Grit: hits daze", '#bfdbfe', "Shoulder Tackle: Double Tackle", { onHit: "daze" }),
    S("Tomo Brask, Block Captain", "Local Legend", "Second Wind: regen", '#93c5fd', "Trash-Lid Toss: Ricochet", { passive: "regen" }),
    S("Tomo Brask, Undisputed", "Champ of the Market", "Heart: haste + lifesteal", '#dbeafe', "Haymaker Hook: Lights Out", { passive: "haste", lifesteal: 0.08 }),
  ],
  shiori_kagenui: [
    S("Shiori Kagenui, Night Route", "Silent Delivery", "Edge: hits bleed", '#fca5a5', "Smoke Bomb: Double Smoke", { onHit: "bleed" }),
    S("Shiori Kagenui, Shadow Courier", "Never Seen", "Fleet Foot: haste", '#f87171', "Wire Trap: Web of Wire", { passive: "haste" }),
    S("Shiori Kagenui, Head of the Post", "Every Letter Arrives", "Precision: lifesteal + root", '#fee2e2', "Shadow Stitch: Triple Stitch", { onHit: "root", lifesteal: 0.08 }),
  ],
  ilya_marsh: [
    S("Ilya Marsh, Second Year", "Forms Remembered", "Clean Cuts: hits bleed", '#bfdbfe', "Rising Dawn Cut: Twin Rise", { onHit: "bleed" }),
    S("Ilya Marsh, Senior Student", "Dojo Captain", "Footwork: haste", '#93c5fd', "Corridor Dash: Long Hall", { passive: "haste" }),
    S("Ilya Marsh, Master's Heir", "The School Lives On", "Discipline: regen + lifesteal", '#dbeafe', "Drilled Counter: Perfect Form", { passive: "regen", lifesteal: 0.08 }),
  ],
  pip_sprocket: [
    S("Pip Sprocket, Prototype 2", "Back to the Garage", "Static: hits shock", '#99f6e4', "Go, Biscuit!: Biscuit and Crumb", { onHit: "shock" }),
    S("Pip Sprocket, Junior Inventor", "Patent Pending", "Spring Shoes: haste", '#5eead4', "Spring Trap: Super Spring", { passive: "haste" }),
    S("Pip Sprocket, Boy Genius", "Blue Ribbon", "Overclocked Pack: regen + shock", '#ccfbf1', "Bubble Shield: Mega Bubble", { passive: "regen", onHit: "shock" }),
  ],
  yuna_hollowell: [
    S("Yuna Hollowell, Shrine Initiate", "Fox-Touched", "Spirit Sight: hits mark", '#fed7aa', "Fox Guide: Two Tails", { onHit: "mark" }),
    S("Yuna Hollowell, Gate Warden", "Keeper of the Path", "Light Step: haste", '#fdba74', "Arrow Rain: Downpour", { passive: "haste" }),
    S("Yuna Hollowell, Nine-Tail Priestess", "Shrine Ascendant", "Blessing: regen + lifesteal", '#fff7ed', "Step-Back Shot: Gale Arrow", { passive: "regen", lifesteal: 0.08 }),
  ],
  vesper_kain: [
    S("Vesper Kain, Umbral Blade", "Veiled Challenger", "Eclipse Edge: hits bleed", '#a78bfa', "Eclipse Lunge: Twin Mote", { onHit: "bleed" }),
    S("Vesper Kain, Dusk Phantom", "Shadow of Noon", "Night Step: haste", '#c084fc', "Dusk Riposte: Double Shadow", { passive: "haste" }),
    S("Vesper Kain, Lord of Total Eclipse", "Zero-Light Duelist", "Penumbra Drain: hemorrhage + lifesteal", '#e9d5ff', "Veil Step: Abyssal Cut", { onHit: "hemorrhage", lifesteal: 0.1 }),
  ],
  caligo_vey: [
    S("Caligo Vey, Silvered Prism", "First Reflection", "Glint Edge: hits blind", '#67e8f9', "Fracture Double: Twin Decoy", { onHit: "blind" }),
    S("Caligo Vey, Glass Strategist", "Infinite Angles", "Mirror Tempo: haste", '#38bdf8', "Refractive Salvo: Fan Barrage", { passive: "haste" }),
    S("Caligo Vey, Sovereign Mirror", "Lord of Broken Light", "Shatter Armor: armor break + regen", '#bae6fd', "Looking-Glass Aegis: Diamond Ward", { onHit: "armor_break", passive: "regen" }),
  ],
  eryx_vanta: [
    S("Eryx Vanta, Dark Perihelion", "Tilted Star", "Gravity Drag: hits cripple", '#c084fc', "Black-Orbit Ring: Six Shards", { onHit: "cripple" }),
    S("Eryx Vanta, Black-Hole Choir", "Crushing Meridian", "Event Surge: haste", '#e879f9', "Gravity Shear: Deep Well", { passive: "haste" }),
    S("Eryx Vanta, Apex Singularity", "Devourer of Orbits", "Void Silence: silence + lifesteal", '#f5d0fe', "Aphelion Beam: Twin Star-Ray", { onHit: "silence", lifesteal: 0.1 }),
  ],
  ygrette_mourne: [
    S("Ygrette Mourne, Crimson Spool", "First Stitch", "Hex Thread: hits curse", '#fb7185', "Velvet Stitch-Snare: Wide Hem", { onHit: "curse" }),
    S("Ygrette Mourne, Mourning Loom", "Velvet Matron", "Silk Glide: haste", '#f43f5e', "Bodkin Volleys: Seven Pins", { passive: "haste" }),
    S("Ygrette Mourne, Grand Hex-Weaver", "Shroud of Sorrows", "Vein Thread: soul drain + lifesteal", '#fecdd3', "Deceptive Curtsy: Blood Ribbon", { onHit: "soul_drain", lifesteal: 0.12 }),
  ],
  dreadmarshal_odran: [
    S("Dreadmarshal Odran, Iron Vanguard", "Ash-Tempered", "Siege Impact: hits break armor", '#fb923c', "Ash-Forged Charge: Siege Ram", { onHit: "armor_break" }),
    S("Dreadmarshal Odran, Soot Commander", "Banner of Ruin", "Bulwark: unstoppable", '#ea580c', "Cinder Gauntlet Breaker: Twin Quake", { passive: "unstoppable" }),
    S("Dreadmarshal Odran, Eternal Citadel", "Living Fortress", "Forge Fire: hellfire + regen", '#fed7aa', "War-Banner Decree: Furnace Banner", { onHit: "hellfire", passive: "regen" }),
  ],
  kharza_briar_maw: [
    S("Kharza, Root-Scarred", "Bramble Tracker", "Barbed Claws: hits bleed", '#a3e635', "Living Briar Lash: Twin Tendril", { onHit: "bleed" }),
    S("Kharza, Thorned Huntress", "Wildwood Stalker", "Predator Pace: haste", '#84cc16', "Bramble Snare: Deep Roots", { passive: "haste" }),
    S("Kharza, Queen of Living Roots", "Apex Briar-Maw", "Sap Thirst: poison + lifesteal", '#d9f99d', "Thorn-Maw Pounce: Savage Leap", { onHit: "poison", lifesteal: 0.12 }),
  ],
  thessel: [
    S("Thessel, Stoked Boiler", "Waking Iron", "Kiln Heat: hits burn", '#2dd4bf', "Rib-Kiln Vent: Deep Blast", { onHit: "burn" }),
    S("Thessel, Furnace Colossus", "Weeping Steel", "Iron Frame: unstoppable", '#14b8a6', "Grief Engine Drop: Seismic Crater", { passive: "unstoppable" }),
    S("Thessel, The Pale Inferno", "Bottomless Kiln", "Soul Cinder: soul drain + regen", '#99f6e4', "Boiler Tether: Heavy Chain", { onHit: "soul_drain", passive: "regen" }),
  ],
  nm_nerezza_coil: [
    S("Nerezza Coil, Muted Chime", "Drifting Shroud", "Bronze Hum: hits silence", '#a5b4fc', "Toll of Silence: Double Wave", { onHit: "silence" }),
    S("Nerezza Coil, Choir of Bells", "Hollow Ringing", "Mist Form: haste", '#818cf8', "Phantom Chime Swarm: Six Bells", { passive: "haste" }),
    S("Nerezza Coil, Sovereign of Silence", "Final Requiem", "Dread Toll: nightmare + lifesteal", '#e0e7ff', "Burial Drift: Abyssal Peal", { onHit: "nightmare", lifesteal: 0.1 }),
  ],
  nm_sable_noct: [
    S("Sable Noct, Wick-Drinker", "Cold Ambush", "Frost Touch: hits frostbite", '#38bdf8', "Cold-Lantern Lure: Deep Fog", { onHit: "frostbite" }),
    S("Sable Noct, Long-Limbed Shade", "Gutter Phantom", "Shadow Gait: haste", '#0ea5e9', "Gutter-Limb Impale: Twin Reach", { passive: "haste" }),
    S("Sable Noct, Devourer of Dawn", "Zero-Warmth Terror", "Cold Hunger: shadow bind + lifesteal", '#bae6fd', "Snuff the Wick: Pitch Black", { onHit: "shadow_bind", lifesteal: 0.14 }),
  ],
  morvane: [
    S("Morvane, Obsidian Vassal", "Shifting Crown", "Royal Ruin: hits cripple", '#f59e0b', "Shifting Crown Edict: Twelve Shards", { onHit: "cripple" }),
    S("Morvane, Void Regent", "Black Regalia", "Sovereign Poise: unstoppable", '#d97706', "Obsidian Monolith: Six Spires", { passive: "unstoppable" }),
    S("Morvane, The Hollow Absolute", "King of Nothing", "Void Tithe: curse + regen", '#fde68a', "Void-Vassal Tether: Soul Chains", { onHit: "curse", passive: "regen" }),
  ],
  vhal_tern: [
    S("Vhal Tern, Cinder Sentinel", "Broken Pinion", "Cold Steel: hits armor break", '#cbd5e1', "Emberless Lunge: Pale Streak", { onHit: "armor_break" }),
    S("Vhal Tern, Wingless Duellist", "Severed Choir", "Ashen Reflex: haste", '#94a3b8', "Torn Pinion Volley: Eight Blades", { passive: "haste" }),
    S("Vhal Tern, Archon of Dead Ash", "Final Verdict", "Gray Sever: bleed + lifesteal", '#f8fafc', "Fallen Archon Riposte: Cross Sever", { onHit: "bleed", lifesteal: 0.1 }),
  ],
  orryx_mal: [
    S("Orryx Mal, Charred Warlord", "Smoldering Blade", "Ash Edge: hits burn", '#f43f5e', "Black-Cinder Cleave: Twin Arc", { onHit: "burn" }),
    S("Orryx Mal, Crimson-Ash Sovereign", "Calamity Unchained", "Imperial Tempo: haste", '#e11d48', "Calamity Flash-Step: Sky Split", { passive: "haste" }),
    S("Orryx Mal, Avatar of Black Cinders", "End of Thrones", "Sovereign Blaze: hellfire + lifesteal", '#fda4af', "Ash-Crown Roar: Abyssal Gale", { onHit: "hellfire", lifesteal: 0.12 }),
  ],
  trex_tyrant: [
    S("Tyrant Rex, Alpha", "Apex Predator", "Crushing Jaws: armor break", '#f97316', "Bone Crush: Heavy Bite", { onHit: "armor_break" }),
    S("Tyrant Rex, Primordial", "Ancient Terror", "Apex Presence: unstoppable", '#ea580c', "Jaws of Doom: Colossal Snap", { passive: "unstoppable" }),
    S("Tyrant Rex, Extinction", "Cretaceous End", "Devourer: lifesteal + regen", '#fed7aa', "Prehistoric Quake: Shatter", { onHit: "hemorrhage", lifesteal: 0.15 }),
  ],
  raptor_pack: [
    S("Shadow Raptor, Stalker", "Pack Hunter", "Sickle Claws: bleed", '#2dd4bf', "Ambush Pounce: Quick Pounce", { onHit: "bleed" }),
    S("Shadow Raptor, Alpha Stride", "Shadow Hunter", "Agile Step: haste", '#14b8a6', "Pack Shred: Double Shred", { passive: "haste" }),
    S("Shadow Raptor, Apex Shadow", "Pack Lord", "Predator Pace: lifesteal", '#5eead4', "Blind-Spot Dart: Swift Strike", { onHit: "bleed", lifesteal: 0.1 }),
  ],
  triceratops_titan: [
    S("Titan Crest, Armored", "Shield Wall", "Horns: armor break", '#e2e8f0', "Tri-Horn Gore: Double Gore", { onHit: "armor_break" }),
    S("Titan Crest, Juggernaut", "Locomotive", "Unstoppable Charge: unstoppable", '#cbd5e1', "Titan Charge: Freight Train", { passive: "unstoppable" }),
    S("Titan Crest, Extinction Wall", "Living Fortress", "Mountain Weight: knockdown + regen", '#f8fafc', "Colossal Stomp: Quake", { onHit: "knockdown", passive: "regen" }),
  ],
  spinosaurus_dread: [
    S("River Dreadnought, Sail-Backed", "River Terror", "Cruel Snap: cripple", '#38bdf8', "River Snap: Deep Bite", { onHit: "cripple" }),
    S("River Dreadnought, Apex Fin", "Swamp Lord", "Amphibious: haste", '#0284c7', "Tail Torrent: Whirlpool", { passive: "haste" }),
    S("River Dreadnought, Abyss Jaws", "Flood Sovereign", "Drowning Tide: hemorrhage + lifesteal", '#bae6fd', "Amphibious Ambush: Sudden Strike", { onHit: "hemorrhage", lifesteal: 0.12 }),
  ],
  megalodon_shark: [
    S("Abyssal Megalodon, Hunter", "Deep-Sea Terror", "Razor Teeth: hemorrhage", '#60a5fa', "Abyssal Maw: Deep Snap", { onHit: "hemorrhage" }),
    S("Abyssal Megalodon, Trench Lord", "Ocean Sovereign", "Depth Armour: unstoppable", '#3b82f6', "Ocean Toss: Deep Hurl", { passive: "unstoppable" }),
    S("Abyssal Megalodon, World Shark", "Colossal Apex", "Oceanic Abyss: lifesteal + regen", '#93c5fd', "Tidal Fin Sweep: Oceanic Cleave", { onHit: "hemorrhage", lifesteal: 0.15 }),
  ],
  dunkleosteus_armor: [
    S("Armored Terror Fish, Plated", "Bone Juggernaut", "Heavy Beak: armor break", '#38bdf8', "Beak Shear: Plate Cutter", { onHit: "armor_break" }),
    S("Armored Terror Fish, Bastion", "Living Tank", "Carapace: unstoppable", '#0284c7', "Plated Bulwark: Iron Shell", { passive: "unstoppable" }),
    S("Armored Terror Fish, Devonian King", "Ancient Juggernaut", "Crushing Armor: armor break + regen", '#bae6fd', "Devonian Crusher: Twin Plate", { onHit: "armor_break", passive: "regen" }),
  ],
  trench_leviathan: [
    S("Trench Leviathan, Coiled", "Abyssal Serpent", "Constrict: cripple", '#06b6d4', "Serpentine Snare: Deep Coil", { onHit: "cripple" }),
    S("Trench Leviathan, Trench King", "Deep Abyss", "Pressure Guard: unstoppable", '#0891b2', "Trench Gravity: Crushing Void", { passive: "unstoppable" }),
    S("Trench Leviathan, World Serpent", "End of Oceans", "Abyssal Weight: cripple + lifesteal", '#67e8f9', "Abyssal Quake: Trench Shatter", { onHit: "cripple", lifesteal: 0.15 }),
  ],
  angler_horror: [
    S("Deep-Sea Lantern Horror, Luring", "Abyssal Light", "Bioluminescence: blind", '#38bdf8', "Blinding Lure: Flash", { onHit: "blind" }),
    S("Deep-Sea Lantern Horror, Deep Stalker", "Darkness Fiend", "Shadow Step: haste", '#0284c7', "Abyssal Blink: Ghost Lure", { passive: "haste" }),
    S("Deep-Sea Lantern Horror, Sovereign of the Trench", "Eternal Dark", "Lure Terror: blind + lifesteal", '#bae6fd', "Lure Trap: Deep Snare", { onHit: "blind", lifesteal: 0.1 }),
  ],
  wendigo_stalker: [
    S("Flesh-Eater Wendigo, Starved", "Winter Stalker", "Frostbite Claws: frostbite", '#f87171', "Starved Frenzy: Ravaging Slash", { onHit: "frostbite" }),
    S("Flesh-Eater Wendigo, Feral Antler", "Blizzard Nightmare", "Gale Force: unstoppable", '#ef4444', "Wailing Blizzard: Ice Storm", { passive: "unstoppable" }),
    S("Flesh-Eater Wendigo, Absolute Hunger", "Winter Itself", "Endless Hunger: hemorrhage + lifesteal", '#fecaca', "Shadow Blizzard: Gale Strike", { onHit: "hemorrhage", lifesteal: 0.14 }),
  ],
  skinwalker_fiend: [
    S("Mimic Entity, Shifting", "Phase Stalker", "Soul Mirror: curse", '#a855f7', "Phase Shift: Double Facade", { onHit: "curse" }),
    S("Mimic Entity, Doppelgänger", "False Shape", "Mirror Step: haste", '#9333ea', "Identity Theft: Mimic Strike", { passive: "haste" }),
    S("Mimic Entity, True Faceless", "Unknown Horror", "Abyssal Reflection: silence + lifesteal", '#f3e8ff', "Shapeshift Rift: Void Facade", { onHit: "silence", lifesteal: 0.12 }),
  ],
  nightmare_phantasm: [
    S("Nightmare Phantasm, Drifting", "Sleep Wraith", "Drowsy Shroud: sleep", '#f43f5e', "Sleep Paralysis Fog: Deep Slumber", { onHit: "sleep" }),
    S("Nightmare Phantasm, Dread Spectre", "Paralysis Ghost", "Night Terror: haste", '#e11d48', "Night Terror Stare: Dread Glare", { passive: "haste" }),
    S("Nightmare Phantasm, Absolute Dread", "Waking Nightmare", "Eternal Sleep: sleep + lifesteal", '#ffe4e6', "Stasis Dream: Timeless Sleep", { onHit: "sleep", lifesteal: 0.12 }),
  ],
  void_stalker: [
    S("Abyssal Void Stalker, Shadow", "Dimension Fiend", "Void Claws: silence", '#a855f7', "Void Step: Shadow Strike", { onHit: "silence" }),
    S("Abyssal Void Stalker, Null Stalker", "Abyssal Assassin", "Dimension Walk: unstoppable", '#9333ea', "Singularity Well: Black Hole", { passive: "unstoppable" }),
    S("Abyssal Void Stalker, Lord of the Void", "End of Dimensions", "Null Void: hemorrhage + lifesteal", '#e9d5ff', "Dimensional Cleave: Rift Cut", { onHit: "hemorrhage", lifesteal: 0.15 }),
  ],
};


function upgradeSpecial(base: SpecialAttackDef, stageIdx: number, seed: StageSeed): SpecialAttackDef {
  const mult = 1.2 + stageIdx * 0.14;
  return {
    ...base,
    id: `evo${stageIdx + 1}_${base.id}`,
    name: seed.upgradeName,
    description: `${base.description} (evolved: harder hitting${stageIdx >= 1 ? ', with an empowered closing burst' : ''})`,
    damage: Math.round(base.damage * mult),
    cooldown: Math.max(3.5, Math.round(base.cooldown * (0.92 - stageIdx * 0.04) * 10) / 10),
    knockbackX: Math.round(base.knockbackX * 1.12),
    statusDuration: base.status ? (base.statusDuration ?? 2.4) + 0.4 * (stageIdx + 1) : undefined,
    accentColor: seed.aura,
    unblockable: base.unblockable || stageIdx >= 2,
    evolved: true,
  };
}

/** The Ascended power up through forms: smaller stat jumps than evolutions, since they transform every fight. */
const FORM_BASE = [
  { stage: 1 as const, stageLabel: 'STAGE 2' as const, hp: 0.1, dmg: 1.08, spd: 1.04, scale: 1.02 },
  { stage: 2 as const, stageLabel: 'STAGE 3' as const, hp: 0.2, dmg: 1.16, spd: 1.08, scale: 1.04 },
  { stage: 3 as const, stageLabel: 'FINAL' as const, hp: 0.3, dmg: 1.26, spd: 1.12, scale: 1.06 },
];

function buildPath(id: ArchetypeId): EvolutionStageDef[] {
  const def = ARCHETYPES[id];
  const forms = (ASCENDED_FORMS as Partial<Record<ArchetypeId, typeof ASCENDED_FORMS['ren_aldarae']>>)[id];
  if (forms) {
    return forms.map((form, i) => {
      const base = FORM_BASE[i];
      const upgradeIdx = Math.min(i, def.specials.length - 1);
      return {
        stage: base.stage,
        stageLabel: base.stageLabel,
        name: form.name,
        title: form.title,
        hpBonusMult: base.hp,
        damageMult: base.dmg,
        speedMult: base.spd,
        scaleMult: base.scale,
        glowColor: form.aura,
        auraColor: form.aura,
        hairColor: form.hair,
        perkLabel: form.perk,
        passiveStatus: form.passive,
        onHitStatus: form.onHit,
        lifestealRatio: form.lifesteal,
        unlockedSpecial: upgradeSpecial(def.specials[upgradeIdx], i, { name: form.name, title: form.title, perk: form.perk, aura: form.aura, upgradeName: form.upgradeName }),
        upgradesIndex: upgradeIdx,
      };
    });
  }
  const seeds = SEEDS[id] ?? [
    S(`${def.name}, Awakened`, `${def.title} Unbound`, 'A focused surge sharpens the fighter’s defining technique.', def.auraColor, `${def.specials[0].name}: Awakened`),
    S(`${def.name}, Unbound`, `${def.title} Ascendant`, 'A deeper reserve of strength empowers the fighter’s next technique.', def.glowColor, `${def.specials[1].name}: Unbound`),
    S(`${def.name}, Apex`, `${def.title} Perfected`, 'The fighter reaches the peak of their original discipline.', def.primaryColor, `${def.specials[2].name}: Apex`),
  ];
  return seeds.map((seed, i) => {
    const base = STAGE_BASE[i];
    const upgradeIdx = Math.min(i, def.specials.length - 1);
    return {
      stage: base.stage,
      stageLabel: base.stageLabel,
      name: seed.name,
      title: seed.title,
      hpBonusMult: base.hp,
      damageMult: base.dmg,
      speedMult: base.spd,
      scaleMult: base.scale,
      glowColor: seed.aura,
      auraColor: seed.aura,
      perkLabel: seed.perk,
      passiveStatus: seed.passive,
      onHitStatus: seed.onHit,
      lifestealRatio: seed.lifesteal,
      unlockedSpecial: upgradeSpecial(def.specials[upgradeIdx], i, seed),
      upgradesIndex: upgradeIdx,
    };
  });
}

/** Every fighter has a three-stage evolution path; Ascended fighters use their authored transformation forms. */
export const EVOLUTION_PATHS: Partial<Record<ArchetypeId, EvolutionStageDef[]>> = Object.fromEntries(
  (Object.keys(ARCHETYPES) as ArchetypeId[]).map((id) => [id, buildPath(id)]).filter(([, path]) => (path as EvolutionStageDef[]).length > 0)
) as Partial<Record<ArchetypeId, EvolutionStageDef[]>>;

export function getEvolutionStages(archetypeId: ArchetypeId): EvolutionStageDef[] {
  return EVOLUTION_PATHS[archetypeId] ?? [];
}

export function getActiveEvolutionDef(archetypeId: ArchetypeId, stage: 0 | 1 | 2 | 3): EvolutionStageDef | null {
  if (stage <= 0) return null;
  const stages = EVOLUTION_PATHS[archetypeId];
  if (!stages || stages.length === 0) return null;
  return stages[Math.min(stage, stages.length) - 1] ?? null;
}

export function getNextEvolutionDef(archetypeId: ArchetypeId, stage: 0 | 1 | 2 | 3): EvolutionStageDef | null {
  const stages = EVOLUTION_PATHS[archetypeId];
  if (!stages || stage >= stages.length) return null;
  return stages[stage] ?? null;
}

export function getFighterDisplayName(fighter: Fighter): string {
  const evo = getActiveEvolutionDef(fighter.archetypeId, fighter.evolutionStage);
  return evo ? evo.name : ARCHETYPES[fighter.archetypeId].name;
}

const effectiveCache = new Map<string, SpecialAttackDef[]>();

/**
 * Base specials with evolution upgrades applied in place, followed by the ultimate as the final entry.
 * Cached per (archetype, stage) because physics, AI and rendering call this every frame.
 */
export function getSpecialsForStage(archetypeId: ArchetypeId, stage: number): SpecialAttackDef[] {
  const key = `${archetypeId}:${stage}`;
  const hit = effectiveCache.get(key);
  if (hit) return hit;
  const def = ARCHETYPES[archetypeId];
  const list = def.specials.slice();
  const stages = EVOLUTION_PATHS[archetypeId] ?? [];
  for (const st of stages.slice(0, Math.max(0, stage))) {
    if (st.upgradesIndex !== undefined && st.upgradesIndex < list.length) list[st.upgradesIndex] = st.unlockedSpecial;
    else list.push(st.unlockedSpecial);
  }
  list.push(def.ultimate);
  effectiveCache.set(key, list);
  return list;
}

export function getFighterEffectiveSpecials(fighter: Fighter): SpecialAttackDef[] {
  return getSpecialsForStage(fighter.archetypeId, fighter.evolutionStage);
}

export function getUltimateIndex(fighter: Fighter): number {
  return getFighterEffectiveSpecials(fighter).length - 1;
}

export function getFighterScaleMultiplier(fighter: Fighter): number {
  const evo = getActiveEvolutionDef(fighter.archetypeId, fighter.evolutionStage);
  return evo ? evo.scaleMult : 1;
}

export function getFighterDamageMultiplier(fighter: Fighter): number {
  const evo = getActiveEvolutionDef(fighter.archetypeId, fighter.evolutionStage);
  return (fighter.damageMultiplier ?? 1) * (evo ? evo.damageMult : 1);
}

export function getFighterSpeedMultiplier(fighter: Fighter): number {
  const evo = getActiveEvolutionDef(fighter.archetypeId, fighter.evolutionStage);
  return evo ? evo.speedMult : 1;
}
