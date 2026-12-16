import { ArchetypeId, FighterPersonality, SpeechBubble } from './types';

const SPECIFIC_LINES: Partial<Record<ArchetypeId, Partial<Record<SpeechBubble['kind'], string[]>>>> = {
  ronin: {
    chat: ['A single clean cut.', 'Show me your steel.', 'Every breath decides the duel.', 'No wasted motion.'],
    taunt: ['Hesitation is fatal.', 'Your form is scattered.', 'Read the edge—too slow!'],
    evolve: ['My blade awakens!', 'One with the steel—none survive!', 'Storms gather along this edge!'],
    clash: ['A worthy edge!', 'Sparks answer sparks!', 'Clean iron!'],
  },
  valkyrie: {
    chat: ['Stand behind my aegis!', 'Steel and sunlight!', 'Hold fast—Valhalla watches!'],
    taunt: ['Shields unbroken!', 'Kneel before the Valkyrie!'],
    evolve: ['Wings of Valhalla, descend!', 'Radiance shields the bold!', 'Golden lightning answers my spear!'],
    clash: ['Clang of iron!', 'Try harder against my aegis!', 'Shield holds!'],
  },
  pyromancer: {
    chat: ['Everything burns bright!', 'More cinders! Haha!', 'Feel the hearth roar!'],
    taunt: ['Reduced to ash!', 'Spark, blaze, vanish!'],
    evolve: ['THE SUN BOWS TO MY FLAME!', 'BRIGHTER! HOTTER!', 'SUPERNOVA UNLEASHED!'],
    clash: ['Fire meets steel—guess which melts!'],
  },
  titan: {
    chat: ['SMASH!', 'TINY WARRIORS CRACK!', 'GROUND SHAKES FOR ME!'],
    taunt: ['PUNY! HAHAHA!', 'FLATTENED LIKE PEBBLES!'],
    evolve: ['MOUNTAIN AWAKENS!!', 'NONE SURVIVE TITAN WRATH!', 'STONE AND THUNDER REIGN!'],
    clash: ['HARDER! HIT HARDER!', 'EARTH SHAKES!'],
  },
  sniper: {
    chat: ['Target locked.', 'Calculating windage...', 'One round is plenty.'],
    taunt: ['Direct hit confirmed.', 'Never even saw the muzzle.'],
  },
  monk: {
    chat: ['Strike like thunder!', 'Focus your chi!', 'Calm mind, blinding fists!'],
    taunt: ['Lightning answers the swift!', 'Feel the gale!', 'A thousand strikes in one breath!'],
    evolve: ['THE STORM AWAKENS WITHIN!', 'ASCENDING TO HEAVENLY THUNDER!', 'CELESTIAL CHI OVERFLOWS!'],
    clash: ['Crisp guard!', 'Thunder rings out!'],
  },
  reaper: {
    chat: ['Your soul flickers...', 'Harvest time.', 'Hear the bell toll?'],
    taunt: ['Another spirit reaped.', 'Cold grave awaits.', 'Your pulse slows already!'],
    evolve: ['THE GRAVE OPENS WIDE!!', 'THANATOS CLAIMS THE ARENA!', 'ALL MORTALS WITHER BEFORE DEATH!'],
    clash: ['Steel cannot cut a ghost!'],
  },
  paladin: {
    chat: ['By sunlit oath!', 'Evil breaks upon my shield!', 'Stand firm in the light!'],
    taunt: ['Judged by sacred fire!', 'The dawn claims another foe!'],
    evolve: ['RADIANCE OF THE ARCHON AWAKENS!', 'SERAPHIC LIGHT—SMITE THEM ALL!', 'BY HOLY FIRE I ASCEND!'],
    clash: ['My faith never cracks!', 'Sunfire answers iron!'],
  },
  vampire: {
    chat: ['Such sweet crimson...', 'Night favors the bold.', 'Your pulse races deliciously.'],
    taunt: ['Delicious vitality!', 'Drain every last drop!', 'Night belongs to my fang!'],
    evolve: ['BLOOD MOON RISES!!', 'NOSFERATU ASCENDS!', 'IMMORTAL HUNGER UNLEASHED!'],
    clash: ['Sharper than a stake? Hardly!'],
  },
  // Monster chatter & roars
  werewolf: {
    chat: ['*AWOOOOOO!*', '*Blood scent...*', '*Silver cannot bind me!*'],
    taunt: ['*Tears armor apart!*', '*Prey down!*'],
    evolve: ['*BLOOD MOON HOWL!!*', '*FENRIR UNCHAINED!!*'],
    clash: ['*Fangs scrape steel!*'],
  },
  gargoyle: {
    chat: ['*Grinding stone screech!*'],
    taunt: ['*Turn to stone!*'],
  },
  minotaur: {
    chat: ['*SNORT! HORNS READY!*', 'TRAMPLE THE ARENA!'],
    taunt: ['CRUSHED UNDER HOOVES!'],
  },
  magma_elemental: {
    chat: ['*RUMBLING ERUPTION!*', 'BURN TO SLAG!'],
    taunt: ['*MOLTEN CORE SURGES!*'],
  },
  hydra: {
    chat: ['*THREE-HEADED ROAR!*', '*HISS! SNARL! SNAP!*'],
    taunt: ['CUT ONE, TWO GROW BACK!'],
  },
  void_behemoth: {
    chat: ['WE SEE ALL.', 'MORTAL FLESH IS FRAGILE.'],
    taunt: ['DISINTEGRATE.'],
  },
  lich_dragon: {
    chat: ['*ANCIENT FROST ROAR!*', 'WINTER CONSUMES ALL!'],
    taunt: ['SHATTER INTO ICE!'],
  },
  kraken_spawn: {
    chat: ['*ABYSSAL GURGLE!*', '*Tentacles lash!*'],
    taunt: ['DRAGGED TO THE DEEP!'],
  },
  abyss_demon: {
    chat: ['HELLFIRE CLAIMS THIS PIT!', 'KNEEL TO THE ABYSS!', 'SCREAM FOR THE FLAMES!'],
    taunt: ['ASH AND DAMNATION!', 'BURN TO CINDERS!'],
    evolve: ['THE PIT OPENS WIDE!!', 'ARCHDUKE OF HELLFIRE AWAKENS!!'],
    clash: ['INFERNAL IRON RINGS!'],
  },
  nm_weeping_bride: {
    chat: ['Why did you leave me in the dark...?', '*Choking black sobs...*'],
    taunt: ['DROWN WITH ME!', '*Eardrum-shattering shriek!*'],
  },
  nm_flesh_weaver: {
    chat: ['*Clacking iron shears...*', 'Needle and sinew, stitch you shut!'],
    taunt: ['A PERFECT SEAM!', 'DON’T WRIGGLE WHILE I SEW!'],
  },
  nm_clockwork_fiend: {
    chat: ['*Rusted gears grind with human screams...*', 'Step inside the iron maiden...'],
    taunt: ['CRUSHED BETWEEN TEETH!', 'THE FURNACE HUNGERS!'],
  },
  nm_hungry_maw: {
    chat: ['*Chest ribs part with wet crunch...*', 'SO HUNGRY... FEED THE RIBS...'],
    taunt: ['SWALLOWED WHOLE!', '*DEAFENING TEETH SNAP!*'],
  },
  umbra: {
    chat: ['...', 'The shadow moves first.', 'You fight my echo. I am already behind you.'],
    taunt: ['Too slow for the hollow.', 'Swallowed by the rift.', 'You never saw the cut.'],
    evolve: ['The veil tears open.', 'Every shadow is mine now.', 'Darkness without end.'],
    clash: ['An echo answers.', 'Steel in the void.'],
  },
  harrow: {
    chat: ['Mark located.', 'Every chain has an end. Yours is here.', 'The salt flats taught me patience.'],
    taunt: ['Reeled in.', 'Another trophy for the belt.', 'You can run. The chain is longer.'],
    evolve: ['The hunt sharpens!', 'No mark escapes me!', 'Apex of the hunt!'],
    clash: ['Good grip.', 'Chain holds!'],
  },
  rime: {
    chat: ['En garde.', 'Footwork, darling.', 'Cold hands, steady point.'],
    taunt: ['Touché.', 'Frozen in your tracks.', 'Shattered so prettily.'],
    evolve: ['Winter answers my blade!', 'Black ice, white steel!', 'Absolute elegance!'],
    clash: ['Parried!', 'Ice does not bend.'],
  },
  zephyra: {
    chat: ['Dance with me!', 'Feel the breeze?', 'The wind leads, I follow.'],
    taunt: ['Swept away!', 'Petals and blades!', 'Too heavy to fly, hmm?'],
    evolve: ['The four winds rise!', 'Typhoon season!', 'Queen of the sky!'],
    clash: ['Ooh, sharp!', 'Fan meets steel!'],
  },
  seren: {
    chat: ['Every second is borrowed.', 'I have seen how this ends.', 'Patience. The hour turns.'],
    taunt: ['Out of time.', 'Too late, by a heartbeat.', 'The sand runs out.'],
    evolve: ['The clock obeys!', 'Beyond the last hour!', 'Time itself kneels!'],
    clash: ['Anticipated.', 'A second too early.'],
  },
  vharos: {
    chat: ['Kneel.', 'My empire drowned. I did not.', 'Your souls will light my crown.'],
    taunt: ['Insects at the throne.', 'Bow, or be bowed.', 'Another soul for the orbs.'],
    evolve: ['THE EMPIRE RISES!', 'Deathless and eternal!', 'ALL SHALL KNEEL!'],
    clash: ['You dare strike an emperor?', 'Impudent steel!'],
  },
};

const PERSONALITY_LINES: Record<FighterPersonality, Record<SpeechBubble['kind'], string[]>> = {
  cowardly: {
    chat: ['Keep your distance!', 'Why is everyone so angry?!', "I didn't sign up for this!"],
    beg: ['Wait! Please spare me!', 'Mercy! I surrender!', 'No! Put the weapon down!'],
    flee: ['Gotta get out of here!', 'Too close! Back up!', 'Help!!'],
    taunt: ['Phew, I actually landed one!'],
    evolve: ['Wait—I’m actually getting stronger?!', 'Look out now!!'],
    clash: ['Whoa!! Too close!', 'My arms are shaking!'],
  },
  proud: {
    chat: ['Come face me cleanly!', 'For glory and steel!', 'Show me real skill!'],
    beg: ['Impossible... stay back!'],
    flee: ['Reforming my stance!'],
    taunt: ['Another victory earned!', 'None stand before us!'],
    evolve: ['ASCENDED TO A HIGHER FORM!!', 'WITNESS TRUE AWAKENING!'],
    clash: ['A worthy clash!', 'Steel answers steel!'],
  },
  chaotic: {
    chat: ['Hahaha! More chaos!', 'Watch this trick!', "Let's light it up!"],
    beg: ['Whoa hey—truce?!', 'Wait, stop swinging!'],
    flee: ['See ya, suckers!', 'Catch me if you can!'],
    taunt: ['Boom! Didn’t see that coming!', 'Haha! Look at them fly!'],
    evolve: ['OH YEAH!! LEVEL UP TIME!!', 'UNLIMITED CHAOS UNLOCKED!'],
    clash: ['CLANG!! Haha, do it again!', 'Sparks everywhere!'],
  },
  stoic: {
    chat: ['Focus.', 'Watch their footwork.', 'Hold the perimeter.'],
    beg: ['I yield... enough.'],
    flee: ['Resetting distance.'],
    taunt: ['Threat neutralized.', 'Clean finish.'],
    evolve: ['Limitation shattered.', 'Full potential engaged.'],
    clash: ['Solid defense.', 'Locked blades.'],
  },
  feral: {
    chat: ['*SNARL!*', 'CRUSH THEM ALL!', 'MORE BLOOD!'],
    beg: ['*Whimpers and cowers!*'],
    flee: ['*Hisses and backs away!*'],
    taunt: ['FRESH MEAT!', 'WEAKLING!'],
    evolve: ['*APEX ROAR!!*', 'BLOOD BOILS OVER!!'],
    clash: ['*METALLIC SNARL!*', 'TEETH AND IRON!'],
  },
};

export function pickDialogueLine(
  archetypeId: ArchetypeId,
  personality: FighterPersonality,
  kind: SpeechBubble['kind'],
  rng: () => number = Math.random
): string {
  const specific = SPECIFIC_LINES[archetypeId]?.[kind];
  if (specific && specific.length > 0 && rng() < 0.92) {
    return specific[Math.floor(rng() * specific.length)];
  }
  const pool = PERSONALITY_LINES[personality][kind];
  return pool[Math.floor(rng() * pool.length)];
}
