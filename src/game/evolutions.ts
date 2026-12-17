import { ARCHETYPES } from './archetypes';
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

const SEEDS: Record<ArchetypeId, [StageSeed, StageSeed, StageSeed]> = {
  ronin: [
    S('Ronin of the Mist', 'Unsheathed', 'Bleeding Edge: strikes cause bleed', '#7dd3fc', 'Iaido Flash: Twin Draw', { onHit: 'bleed' }),
    S('Ronin of the Gale', 'Wind-Cutter', 'Gale Step: haste aura', '#38bdf8', 'Crescent Gale: Storm Arc', { passive: 'haste' }),
    S('Sword Saint', 'Edge of Heaven', 'Mushin: lifesteal on every cut', '#e0f2fe', 'Still Water: Mirror Lake', { lifesteal: 0.12, onHit: 'hemorrhage' }),
  ],
  valkyrie: [
    S('Shieldmaiden', 'Dawnward', 'Burning Spear: hits burn', '#fbbf24', 'Aegis Charge: Sun Ram', { onHit: 'burn' }),
    S('Wing-Captain', 'Sky Marshal', 'Wings of Steel: unstoppable surge', '#f59e0b', 'Sunflare Slam: Noon Strike', { passive: 'unstoppable' }),
    S('Valkyrie Ascendant', 'Chooser of the Fallen', 'Radiant Ward: regenerates', '#fef08a', 'Radiant Bastion: Golden Hall', { passive: 'regen', onHit: 'blind' }),
  ],
  titan: [
    S('Ironclad Titan', 'Forge-Born', 'Seismic Weight: hits break armour', '#fb7185', 'Earthshaker: Fault Line', { onHit: 'armor_break' }),
    S('Volcanic Titan', 'Magma-Veined', 'Molten Core: unstoppable', '#f43f5e', 'Whirlwind Cleave: Firestorm', { passive: 'unstoppable' }),
    S('Titan Primordial', 'Mountain That Walks', 'Tectonic Wrath: knockdown on hit', '#fda4af', 'Colossus Toss: Skybreaker', { onHit: 'knockdown', lifesteal: 0.08 }),
  ],
  sniper: [
    S('Ghost Marksman', 'Cloaked Optics', 'Tracer Rounds: hits mark targets', '#22d3ee', 'Railbeam: Overcharge', { onHit: 'mark' }),
    S('Spectre Marksman', 'Phase Scope', 'Reflex Servo: haste', '#67e8f9', 'Backflip Scatter: Flechette', { passive: 'haste' }),
    S('Apex Deadeye', 'One Shot, One Ending', 'Armour-Piercing: hits break armour', '#a5f3fc', 'Arc Mine: Cluster Net', { onHit: 'armor_break' }),
  ],
  monk: [
    S('Storm Adept', 'Charged Palms', 'Static Fists: hits shock', '#60a5fa', 'Lightning Palm: Forked Chain', { onHit: 'shock' }),
    S('Thunder Ascetic', 'Rider of Clouds', 'Cloudstep: haste', '#38bdf8', 'Thunderclap Dash: Sky Ladder', { passive: 'haste' }),
    S('Avatar of the Storm', 'Heaven\'s Drum', 'Stormheart: regenerates and stuns', '#bfdbfe', 'Sky Uppercut: Heaven Gate', { passive: 'regen', onHit: 'stun' }),
  ],
  reaper: [
    S('Grave Reaper', 'Soul Collector', 'Soul Tithe: lifesteal', '#34d399', 'Crimson Reap: Harvest Moon', { lifesteal: 0.1 }),
    S('Dread Reaper', 'Ossuary Lord', 'Death Mark: hits mark', '#10b981', 'Bone Eruption: Catacomb', { onHit: 'mark' }),
    S('Reaper Eternal', 'The End of All Things', 'Final Hour: curse on hit', '#6ee7b7', 'Soul Wisps: Choir of the Dead', { onHit: 'curse', lifesteal: 0.16 }),
  ],
  barbarian: [
    S('Blooded Raider', 'Axe-Sworn', 'Battle Fury: rage', '#dc2626', 'Blood Frenzy: Red Tide', { passive: 'rage' }),
    S('Warchief Unbound', 'Skull-Taker', 'Cleaving Hunger: lifesteal', '#ef4444', 'Hurled Axe: Twin Tomahawks', { lifesteal: 0.12 }),
    S('Ragnarok Incarnate', 'End of Winters', 'Unbreakable: unstoppable + bleed', '#fca5a5', 'Avalanche Leap: Mountain Fall', { passive: 'unstoppable', onHit: 'bleed' }),
  ],
  paladin: [
    S('Sun Knight', 'Oathsworn', 'Searing Light: hits burn', '#fde047', 'Holy Smite: Twin Pillars', { onHit: 'burn' }),
    S('Lightbringer', 'Hand of Dawn', 'Blessed Aura: regenerates', '#facc15', 'Sanctuary: Hallowed Ground', { passive: 'regen' }),
    S('Saint of Noon', 'Unconquered Sun', 'Judgement: blind on hit', '#fef9c3', 'Crusader Ram: Solar Charge', { onHit: 'blind', passive: 'unstoppable' }),
  ],
  executioner: [
    S('Grim Headsman', 'Block-Keeper', 'Blood Price: bleed on hit', '#dc2626', 'Guillotine Drop: Double Drop', { onHit: 'bleed' }),
    S('Lord High Executioner', 'Sentence Bearer', 'Iron Will: unstoppable', '#b91c1c', 'Iron Sweep: Reaping Arc', { passive: 'unstoppable' }),
    S('The Last Verdict', 'Death Warrant', 'Cripple: crippling strikes + lifesteal', '#f87171', 'Condemned Hook: Gallows Chain', { onHit: 'cripple', lifesteal: 0.1 }),
  ],
  warden: [
    S('Gate Warden', 'Wallbreaker', 'Rampart: knockdown on hit', '#94a3b8', 'Citadel Quake: Bastion Line', { onHit: 'knockdown' }),
    S('Bastion Lord', 'Keep-Holder', 'Stone Skin: regenerates', '#cbd5e1', 'Gatekeeper Sweep: Iron Ring', { passive: 'regen' }),
    S('Citadel Eternal', 'The Unbroken Wall', 'Fortress: unstoppable', '#e2e8f0', 'Rampart Vault: Siege Leap', { passive: 'unstoppable', onHit: 'stun' }),
  ],
  pyromancer: [
    S('Ember Magus', 'Kindled', 'Scorch: hits burn', '#fb923c', 'Fireball Barrage: Quintuple', { onHit: 'burn' }),
    S('Inferno Magus', 'Wildfire', 'Heat Haze: haste', '#f97316', 'Meteor Call: Twin Stars', { passive: 'haste' }),
    S('Phoenix Archmage', 'Reborn in Flame', 'Phoenix Heart: regenerates + hellfire', '#fde047', 'Flame Jet: Dragon\'s Breath', { passive: 'regen', onHit: 'hellfire' }),
  ],
  frost_mage: [
    S('Rime Arcanist', 'Hoarfrost', 'Frostbite: hits chill', '#7dd3fc', 'Frost Nova: Glacier Ring', { onHit: 'frostbite' }),
    S('Glacial Archon', 'Winter\'s Voice', 'Ice Armour: regenerates', '#38bdf8', 'Ice Lance: Spear of Winter', { passive: 'regen' }),
    S('Avatar of Winter', 'The Long Night', 'Deep Freeze: freeze on hit', '#e0f2fe', 'Blizzard: White Death', { onHit: 'freeze' }),
  ],
  druid: [
    S('Thorn Druid', 'Briarheart', 'Thorns: hits poison', '#4ade80', 'Vine Snare: Strangler Fig', { onHit: 'poison' }),
    S('Elder Druid', 'Oak-Speaker', 'Photosynthesis: regenerates', '#22c55e', 'Bloom of Renewal: Spring Rite', { passive: 'regen' }),
    S('Heart of the Wild', 'The Green Itself', 'Rooting Blows: root on hit', '#86efac', 'Seed Barrage: Spore Storm', { onHit: 'root', lifesteal: 0.08 }),
  ],
  engineer: [
    S('Master Tinker', 'Overclocked', 'Arc Wrench: hits shock', '#facc15', 'Shock Mine: Chain Mines', { onHit: 'shock' }),
    S('Chief Engineer', 'Steam & Steel', 'Pneumatics: haste', '#fde047', 'Tesla Coil: Dual Coil', { passive: 'haste' }),
    S('Mechanist Prime', 'Clockwork Genius', 'Plated Rig: unstoppable', '#fbbf24', 'Overdrive: Redline', { passive: 'unstoppable', onHit: 'stun' }),
  ],
  shaman: [
    S('Storm Shaman', 'Thunder-Called', 'Spirit Spark: hits shock', '#a78bfa', 'Storm Totem: Twin Totems', { onHit: 'shock' }),
    S('Elder Shaman', 'Voice of Ancestors', 'Ancestral Ward: regenerates', '#c4b5fd', 'Thunderhead: Rolling Thunder', { passive: 'regen' }),
    S('Spirit Sovereign', 'Walker Between Worlds', 'Ghost Step: haste + daze on hit', '#ddd6fe', 'Ancestral Mend: Great Council', { passive: 'haste', onHit: 'daze' }),
  ],
  vampire: [
    S('Blood Count', 'Thirsting', 'Hemophage: lifesteal', '#f43f5e', 'Crimson Drain: Deep Drink', { lifesteal: 0.12 }),
    S('Night Sovereign', 'Bat-Crowned', 'Bleeding Dark: bleed on hit', '#e11d48', 'Night Swarm: Black Cloud', { onHit: 'bleed' }),
    S('Elder Vampire', 'Lord of Red Moons', 'Undying: regenerates', '#fb7185', 'Mistform: Red Fog', { passive: 'regen', lifesteal: 0.18 }),
  ],
  werewolf: [
    S('Feral Lycan', 'Moon-Touched', 'Rending Claws: bleed', '#f87171', 'Pounce: Double Pounce', { onHit: 'bleed' }),
    S('Alpha Lycan', 'Pack Leader', 'Blood Scent: rage', '#ef4444', 'Shred Frenzy: Moon Frenzy', { passive: 'rage' }),
    S('Moonbeast', 'Eclipse Hunter', 'Apex Predator: lifesteal + haste', '#fca5a5', 'Moon Howl: Terror Howl', { lifesteal: 0.14, passive: 'haste' }),
  ],
  gargoyle: [
    S('Granite Sentinel', 'Spire-Warden', 'Stone Fists: stun on hit', '#a8a29e', 'Petrifying Stare: Medusa Gaze', { onHit: 'stun' }),
    S('Basalt Sentinel', 'Belfry Guardian', 'Living Stone: regenerates', '#d6d3d1', 'Spire Dive: Steeple Fall', { passive: 'regen' }),
    S('Obsidian Colossus', 'Cathedral Incarnate', 'Monolith: unstoppable', '#e7e5e4', 'Wing Gust: Tempest Wings', { passive: 'unstoppable' }),
  ],
  minotaur: [
    S('Bronze Minotaur', 'Maze-Born', 'Gore: bleed on hit', '#f59e0b', 'Stampede: Iron Horns', { onHit: 'bleed' }),
    S('Labyrinth Lord', 'Horned King', 'Bull Rage: rage', '#d97706', 'Labyrinth Quake: Faultmaze', { passive: 'rage' }),
    S('Minotaur Tyrant', 'The Maze Itself', 'Juggernaut: unstoppable + cripple', '#fbbf24', 'Horn Toss: Sky Gore', { passive: 'unstoppable', onHit: 'cripple' }),
  ],
  magma_elemental: [
    S('Molten Colossus', 'Lava-Veined', 'Searing Touch: burn', '#f97316', 'Eruption: Twin Geysers', { onHit: 'burn' }),
    S('Volcano Colossus', 'Ash-Crowned', 'Obsidian Shell: regenerates', '#ea580c', 'Core Vent: Pyroclasm', { passive: 'regen' }),
    S('Primordial Caldera', 'Heart of the World', 'Hellcore: hellfire on hit', '#fbbf24', 'Molten Boulder: Lava Bomb', { onHit: 'hellfire', passive: 'unstoppable' }),
  ],
  hydra: [
    S('Five-Headed Hydra', 'Marsh Terror', 'Venom Fangs: poison', '#84cc16', 'Venom Barrage: Five Mouths', { onHit: 'poison' }),
    S('Seven-Headed Hydra', 'Fen Sovereign', 'Regrowth: regenerates', '#a3e635', 'Triple Breath: Acid Torrent', { passive: 'regen' }),
    S('Nine-Headed Hydra', 'The Undying Swamp', 'Corrosion: acid on hit', '#bef264', 'Regrowth: Endless Heads', { onHit: 'acid', lifesteal: 0.1 }),
  ],
  void_behemoth: [
    S('Void Watcher', 'Eye of Night', 'Withering Gaze: curse', '#c084fc', 'Disintegration Ray: Wide Beam', { onHit: 'curse' }),
    S('Void Overseer', 'All-Seeing', 'Null Shell: regenerates', '#a855f7', 'Singularity: Collapse', { passive: 'regen' }),
    S('Void Sovereign', 'The Outer Eye', 'Unmaking: silence on hit', '#d8b4fe', 'Lesser Eyes: Swarm of Eyes', { onHit: 'silence', lifesteal: 0.08 }),
  ],
  lich_dragon: [
    S('Bone Wyrm', 'Grave-Wing', 'Chill of the Grave: frostbite', '#7dd3fc', 'Grave Frost Breath: Glacier Breath', { onHit: 'frostbite' }),
    S('Frost Wyrm', 'Phylactery-Bound', 'Undeath: regenerates', '#38bdf8', 'Ossuary Spikes: Bone Forest', { passive: 'regen' }),
    S('Elder Lich Wyrm', 'Winter Without End', 'Soul Frost: lifesteal + freeze', '#e0f2fe', 'Frostwyrm Dive: Avalanche', { lifesteal: 0.12, onHit: 'freeze' }),
  ],
  kraken_spawn: [
    S('Trench Kraken', 'Deep-Born', 'Barbed Suckers: bleed', '#0ea5e9', 'Coil Crush: Death Grip', { onHit: 'bleed' }),
    S('Abyssal Leviathan', 'Wreck-Maker', 'Pressure Hide: regenerates', '#38bdf8', 'Trench Hook: Twin Hooks', { passive: 'regen' }),
    S('Kraken Primeval', 'The Hungry Sea', 'Undertow: root on hit', '#22d3ee', 'Brine Tempest: Typhoon', { onHit: 'root', passive: 'unstoppable' }),
  ],
  abyss_demon: [
    S('Pit Fiend', 'Brimstone', 'Hellfire Claws: hellfire', '#f97316', 'Hellfire Breath: Black Flame', { onHit: 'hellfire' }),
    S('Abyss Lord', 'Throne of Ash', 'Infernal Hide: regenerates', '#ef4444', 'Black Meteor: Meteor Pair', { passive: 'regen' }),
    S('Arch-Fiend Ascendant', 'Unmaker of Worlds', 'Damnation: lifesteal + curse', '#dc2626', 'Infernal Dive: Fallen Star', { lifesteal: 0.14, onHit: 'curse' }),
  ],
  nm_weeping_bride: [
    S('The Grieving Bride', 'Black-Veiled', 'Weeping Wounds: nightmare', '#e11d48', 'Lament: Funeral Dirge', { onHit: 'nightmare' }),
    S('The Drowned Bride', 'Bride of the Tide', 'Spectral Form: haste', '#f43f5e', 'Widow Harvest: Wedding Night', { passive: 'haste' }),
    S('The Eternal Bride', 'Never Unwed', 'Soul Bond: lifesteal + fear', '#fda4af', 'Veil Drift: Last Dance', { lifesteal: 0.14, onHit: 'fear' }),
  ],
  nm_flesh_weaver: [
    S('The Seamstress', 'Needle-Fingered', 'Stitch: cripple', '#be185d', 'Sinew Hook: Twin Hooks', { onHit: 'cripple' }),
    S('The Tailor', 'Cocoon Maker', 'Patchwork: regenerates', '#9d174d', 'Tendril Impale: Pincushion', { passive: 'regen' }),
    S('The Grand Weaver', 'Loom of Flesh', 'Silk Bind: root on hit', '#f472b6', 'Bone Cocoon: Ossuary Cage', { onHit: 'root', lifesteal: 0.1 }),
  ],
  nm_clockwork_fiend: [
    S('The Rusted Fiend', 'Gear-Grinder', 'Serrated Gears: bleed', '#78716c', 'Iron Maw Trap: Twin Jaws', { onHit: 'bleed' }),
    S('The Brass Fiend', 'Pressure Engine', 'Riveted Hull: unstoppable', '#a8a29e', 'Maddening Lens: Burning Lens', { passive: 'unstoppable' }),
    S('The Perfect Machine', 'Infernal Clockwork', 'Overpressure: armour break', '#fbbf24', 'Gear Grinder: Saw Storm', { onHit: 'armor_break', passive: 'regen' }),
  ],
  nm_hungry_maw: [
    S('The Gnawing Maw', 'Ever-Chewing', 'Gnash: bleed', '#a21caf', 'Possession: Puppet Strings', { onHit: 'bleed' }),
    S('The Ravenous Maw', 'Gut of the Deep', 'Gorge: lifesteal', '#86198f', 'Devouring Lunge: Second Helping', { lifesteal: 0.14 }),
    S('The Endless Maw', 'Hunger Unending', 'Digest: acid on hit', '#d946ef', 'Bile Geyser: Flood of Bile', { onHit: 'acid', passive: 'regen' }),
  ],
  umbra: [
    S('Umbra, Veilwalker', 'Second Shadow', 'Void Edge: shadow bind on hit', '#a78bfa', 'Hollow Twin: Twin Echoes', { onHit: 'shadow_bind' }),
    S('Umbra, Riftblade', 'Between the Seconds', 'Phase Step: haste', '#8b5cf6', 'Umbral Drop: Collapsing Star', { passive: 'haste' }),
    S('Umbra, the Hollow Night', 'Where Light Ends', 'Eclipse: lifesteal + blind', '#c4b5fd', 'Riftgate: Abyssal Gate', { lifesteal: 0.12, onHit: 'blind' }),
  ],
  harrow: [
    S('Harrow, Mark-Taker', 'Long Chain', 'Barbed Tip: bleed', '#2dd4bf', 'Tether Spear: Barbed Tether', { onHit: 'bleed' }),
    S('Harrow, Dune Stalker', 'Salt-Wind Hunter', 'Hunter\'s Pace: haste', '#14b8a6', 'Weighted Bola: Triple Bola', { passive: 'haste' }),
    S('Harrow, Apex Hunter', 'No Mark Escapes', 'Kill Instinct: mark on hit + lifesteal', '#5eead4', 'Harpoon Vault: Skewer Ride', { onHit: 'mark', lifesteal: 0.1 }),
  ],
  rime: [
    S('Rime, Glassblade', 'Frost-Forged', 'Chill Edge: frostbite', '#67e8f9', 'Glass Riposte: Mirror Guard', { onHit: 'frostbite' }),
    S('Rime, Winter Fencer', 'Black Ice', 'Ice Skates: haste', '#22d3ee', 'Skating Lunge: Glacier Line', { passive: 'haste' }),
    S('Rime, the White Duchess', 'Absolute Elegance', 'Glass Heart: freeze on hit', '#e0f2fe', 'Shardstorm: Diamond Dust', { onHit: 'freeze', lifesteal: 0.08 }),
  ],
  zephyra: [
    S('Zephyra, Breezefan', 'Wind-Kissed', 'Cutting Wind: wind shear', '#6ee7b7', 'Whirling Crane: Typhoon Crane', { onHit: 'wind_shear' }),
    S('Zephyra, Stormfan', 'Eye of the Gale', 'Tailwind: haste', '#34d399', 'Cutting Gale: Twin Gales', { passive: 'haste' }),
    S('Zephyra, Sky Empress', 'Queen of Four Winds', 'Petal Edge: bleed + regen', '#a7f3d0', 'Updraft Waltz: Sky Ballet', { onHit: 'bleed', passive: 'regen' }),
  ],
  seren: [
    S('Seren, Dialkeeper', 'Second Hand', 'Slow Seconds: daze on hit', '#5eead4', 'Stasis Field: Frozen Minute', { onHit: 'daze' }),
    S('Seren, Hourwarden', 'Keeper of Hours', 'Borrowed Time: regenerates', '#99f6e4', 'Rewind: Long Rewind', { passive: 'regen' }),
    S('Seren, the Last Hour', 'Beyond Time', 'Timeless: haste + suspension on hit', '#fde68a', 'Quickening: Time Dilation', { passive: 'haste', onHit: 'tele_hold' }),
  ],
  vharos: [
    S('Vharos, Crowned in Ash', 'Sorcerer-King', 'Soul Tax: curse on hit', '#facc15', 'Soul Orb Volley: Orb Crown', { onHit: 'curse' }),
    S('Vharos, Deathless', 'Emperor of the Drowned', 'Phylactery Throne: regenerates', '#c084fc', 'Throne of Gravity: Collapse', { passive: 'regen' }),
    S('Vharos, God-Emperor', 'All Shall Kneel', 'Dominion: lifesteal + weakness', '#fde047', 'Wraith Legion: Imperial Guard', { lifesteal: 0.14, onHit: 'weakness', passive: 'unstoppable' }),
  ],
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
  // ==================== ANIME-INSPIRED ORIGINALS ====================
  aurel_vane: [
    S('Aurel Vane, Dawn-Sworn', 'Amber Kineticist', 'Sun-Iron Momentum: haste aura', '#fbbf24', 'Vaulting Pole Lash: Sky Spire', { passive: 'haste' }),
    S('Aurel Vane, Star-Crowned', 'Radiant Gale', 'Solar Knuckles: hits burn', '#facc15', 'Dawn-Palm Volley: Five Suns', { onHit: 'burn' }),
    S('Aurel Vane, Zenith Ascendant', 'Unbound Horizon', 'Pure Instinct: haste + lifesteal', '#fef08a', 'Sunchord Resonance: Apex Lance', { passive: 'haste', lifesteal: 0.12, onHit: 'stun' }),
  ],
  veyran_korr: [
    S('Veyran Korr, Iron Prince', 'Rival-Breaker', 'Royal Fury: battle rage', '#818cf8', 'Sovereign Gauntlet: Crown Crusher', { passive: 'rage' }),
    S('Veyran Korr, Cobalt Regent', 'Storm of Pride', 'Shattering Blows: armour break on hit', '#6366f1', 'Starfall Salvo: Indigo Meteor', { onHit: 'armor_break' }),
    S('Veyran Korr, Astral Sovereign', 'No Equal Alive', 'Pride Unbroken: unstoppable + shock', '#c7d2fe', 'Royal Gravity Crush: Throne Fall', { passive: 'unstoppable', onHit: 'shock' }),
  ],
  calen_vey: [
    S('Calen Vey, Vow-Keeper', 'Focused Sabre', 'Awakening Pulse: hits shear wind', '#34d399', "Scholar's Flash-Step: Quiet Edge", { onHit: 'wind_shear' }),
    S('Calen Vey, Hidden Tempest', 'Dormant Storm', 'Second Wind: regenerates aura', '#10b981', 'Latent Surge Wave: Twin Tide', { passive: 'regen' }),
    S('Calen Vey, Awakened Sage', 'True Potential', 'White-Gold Resonance: haste + lifesteal', '#a7f3d0', 'Emergent Gale: Zenith Gale', { passive: 'haste', lifesteal: 0.1, onHit: 'armor_break' }),
  ],
  zuri_en: [
    S('Zuri En, Mantle-Shed', 'Unweighted Ascetic', 'Sonic Guard: hits silence', '#4ade80', 'Coiled Arm Lash: Serpent Whip', { onHit: 'silence' }),
    S('Zuri En, Twin-Chime', 'Monastic Tactician', 'Meditative Flesh: regenerates', '#22c55e', 'Spiral Drill Lance: Twin Bore', { passive: 'regen' }),
    S('Zuri En, World Resonator', 'Heart of Jade', 'Ancient Harmony: unstoppable + lifesteal', '#bbf7d0', 'Tri-Echo Split: Five Shadows', { passive: 'unstoppable', lifesteal: 0.1, onHit: 'armor_break' }),
  ],
  serakai: [
    S('Serakai, Second Form', 'Amethyst Regalia', 'Cruel Precision: hits bleed', '#e879f9', 'Pinpoint Star-Ray: Crimson Barrage', { onHit: 'bleed' }),
    S('Serakai, Polished Tyrant', 'True Pale Form', 'Imperial Poise: haste aura', '#d946ef', 'Orbiting Razor Halo: Quad Disc', { passive: 'haste' }),
    S('Serakai, Gilded Emperor', 'Golden Star', 'Cold Perfection: curse + lifesteal', '#fae8ff', 'Imperial Tele-Grip: Star Crush', { onHit: 'curse', lifesteal: 0.12 }),
  ],
  myx_4: [
    S('MYX-4, Second Stage', 'Chitin Evolved', 'Bio-Siphon: lifesteal', '#a3e635', 'Bio-Stinger Drain: Deep Siphon', { lifesteal: 0.12 }),
    S('MYX-4, Winged Frame', 'Apex Prototype', 'Neural Overclock: haste', '#84cc16', 'Chimera Replicate: Hive Matrix', { passive: 'haste' }),
    S('MYX-4, Perfected Omega', 'Flawless Specimen', 'Bio-Static: regenerates + acid', '#ecfccb', 'Lattice Cyclone: Plasma Tempest', { passive: 'regen', onHit: 'acid', lifesteal: 0.14 }),
  ],
  gumori: [
    S('Gumori, Balloon-Born', 'Hyper-Elastic', 'Gummy Rebound: hits daze', '#f472b6', 'Rubber Meteor Bounce: Pinball Chaos', { onHit: 'daze' }),
    S('Gumori, Condensed', 'Sharp-Witted Phantom', 'Pink Vapor: rapid regeneration', '#ec4899', 'Sweet-Hex Volley: Sugar Storm', { passive: 'regen' }),
    S('Gumori, Unfettered', 'Pure Mischief', 'Boundless Sponge: unstoppable + lifesteal', '#fbcfe8', 'Pink Vapor Reform: Double Mirage', { passive: 'unstoppable', lifesteal: 0.14 }),
  ],
  tala_voss: [
    S('Tala Voss, Edge-Tempered', 'Storm Courier', 'Clean Cut: hits bleed', '#38bdf8', 'Rift Flash-Draw: Twin Sever', { onHit: 'bleed' }),
    S('Tala Voss, Rift-Walker', 'Second Timeline', 'Slipstream Step: haste', '#0ea5e9', 'Chrono Stasis Seal: Frozen Second', { passive: 'haste' }),
    S('Tala Voss, Sovereign Blade', 'Hope of Broken Worlds', 'Hope-Forged Edge: armour break + burn', '#bae6fd', 'Silver-Edge Rain: Skyfall Choir', { onHit: 'armor_break', passive: 'unstoppable' }),
  ],
  axi_9: [
    S('Axi-9, Overclocked', 'Zero-Decay Core', 'Voltage Kick: hits shock', '#22d3ee', 'Zero-Decay Impulse: Triple Heel', { onHit: 'shock' }),
    S('Axi-9, Perpetual Matrix', 'No Fatigue', 'Infinite Capacitor: haste', '#06b6d4', 'Photon Barrier Counter: Prism Shell', { passive: 'haste' }),
    S('Axi-9, Singularity Frame', 'Absolute Efficiency', 'Precision Reactor: regen + armour break', '#cffafe', 'Arcing Photon Fan: Nine-Ring Halo', { passive: 'regen', onHit: 'armor_break' }),
  ],
  brakka_orr: [
    S('Brakka Orr, Unshackled', 'Snapped Chains', 'Boiling Rage: passive rage', '#22c55e', 'Shackle-Breaker Stampede: Colosseum Wreck', { passive: 'rage' }),
    S('Brakka Orr, Savage Hulk', 'Emerald Storm', 'Seismic Muscle: unstoppable', '#16a34a', 'Crater Wall-Slam: Bedrock Splitter', { passive: 'unstoppable' }),
    S('Brakka Orr, Cataclysm Born', 'Unbounded Titan', 'World-Cracker: knockdown + lifesteal', '#bbf7d0', 'Overload Roar: Sky-Shattering Howl', { onHit: 'knockdown', lifesteal: 0.12, passive: 'unstoppable' }),
  ],
  rillo_venn: [
    S('Rillo Venn, Stage-Stealer', 'High-Wire Rogue', 'Flashy Footwork: haste', '#f0abfc', 'Phantom Sprite Tag: Sextet Party', { passive: 'haste' }),
    S('Rillo Venn, Turbo Acrobat', 'Encore Ready', 'Dizzying Tricks: hits daze', '#e879f9', 'Spinning Kite-Ring: Ring Prison', { onHit: 'daze' }),
    S('Rillo Venn, Starlight Showman', 'Grand Finale', 'Hyper-Stage: regen + burn', '#fae8ff', 'Showoff Meteor Drop: Comet Encore', { passive: 'regen', onHit: 'burn' }),
  ],
  oryx_ten: [
    S('Oryx Ten, Stirring', 'Half-Awake Arbiter', 'Withering Scorn: hits curse', '#a855f7', 'Flick of Dismissal: World Flick', { onHit: 'curse' }),
    S('Oryx Ten, Keen-Eyed', 'Focus Engaged', 'Astral Poise: haste', '#9333ea', 'Sphere of Ruin: Gravity Collapse', { passive: 'haste' }),
    S('Oryx Ten, Fully Awakened', 'Balance Unmade', 'Annihilating Touch: armour break + regen', '#e9d5ff', 'Drowsy Sidestep: Instant Void', { onHit: 'armor_break', passive: 'regen' }),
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

function buildPath(id: ArchetypeId): EvolutionStageDef[] {
  const def = ARCHETYPES[id];
  return SEEDS[id].map((seed, i) => {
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

export const EVOLUTION_PATHS: Record<ArchetypeId, EvolutionStageDef[]> = Object.fromEntries(
  (Object.keys(ARCHETYPES) as ArchetypeId[]).map((id) => [id, buildPath(id)])
) as Record<ArchetypeId, EvolutionStageDef[]>;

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
