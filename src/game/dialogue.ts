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
  // Eldritch & Horror
  azathoth: {
    chat: ['*A thin flute plays on and on*', '*The light boils and gibbers*', '*Something vast turns in its sleep*'],
    taunt: ['*The pipers play faster*', '*A star goes out*'],
    evolve: ['*THE PIPERS FALTER*', '*THE NUCLEUS SWELLS*', '*THE SULTAN ALMOST WAKES*'],
    clash: ['*Chaos meets steel and laughs*'],
  },
  nyarlathotep: {
    chat: ['Which face shall I wear for you?', 'I bring messages no one wants.', 'Listen. Closer.'],
    taunt: ['You saw something, didn\'t you?', 'Another mind, unspooled.', 'I have worn kings. You are nothing.'],
    evolve: ['A new mask. A worse one.', 'Behold the herald.', 'No more masks.'],
    clash: ['You strike a shadow.', 'Amusing.'],
  },
  cthulhu: {
    chat: ['*Deep, wet breathing*', '*The sea rises in answer*', '*A dream presses on your mind*'],
    taunt: ['*The tide takes you*', '*Sleep, small thing*'],
    evolve: ['*THE STARS ARE RIGHT*', '*THE CITY RISES*', '*THE DREAMER WAKES*'],
    clash: ['*Scales shrug off the blow*'],
  },
  valak: {
    chat: ['My serpents are hungry.', 'I know where the gold is buried.', 'Left head or right head? Both bite.'],
    taunt: ['Coiled and caught!', 'Touch my treasure and wither.', 'Hiss!'],
    evolve: ['The grimoire opens!', 'My legions stir!', 'Bow to the Great President!'],
    clash: ['Scales and steel!', 'My dragon bites back!'],
  },
  grinmaw: {
    chat: ['Step right up!', 'Smile! Mine is stitched on.', 'Hear the calliope? It plays for you.'],
    taunt: ['What a show!', 'And the crowd goes silent!', 'Honk honk!'],
    evolve: ['The tent grows bigger!', 'Encore! ENCORE!', 'Nobody leaves the carnival!'],
    clash: ['Ooh, a heckler!', 'Juggle THIS!'],
  },
  hook_abbot: {
    chat: ['Confess.', 'The bell tolls for the unrepentant.', 'Every chain is a prayer.'],
    taunt: ['Penance is paid in iron.', 'Absolved.', 'Kneel in your chains.'],
    evolve: ['The halo burns!', 'The litany deepens!', 'I am the bell!'],
    clash: ['Iron does not yield.', 'Your sin rings hollow.'],
  },
  somnus: {
    chat: ['Shhh. Close your eyes.', 'Your eyelids are heavy.', 'Dream with me.'],
    taunt: ['Sweet dreams.', 'You will not wake.', 'Hush now.'],
    evolve: ['The night lengthens.', 'More moths, more dreams.', 'Endless night.'],
    clash: ['You fight in your sleep.'],
  },
  mirelle: {
    chat: ['It is so cold down here.', 'Come see my well.', '*drip... drip...*'],
    taunt: ['Down you go.', 'The water remembers.', 'See yourself in the water.'],
    evolve: ['The well overflows!', 'The reeds rise!', 'Deeper. Deeper.'],
    clash: ['You only splash.', 'Water cannot be cut.'],
  },
  marsh_butcher: {
    chat: ['*Heavy, wet footsteps*', '*The lantern sways*', '*Chains drag through the mud*'],
    taunt: ['*Wipes the billhook on the sack*', '*Silent stare*'],
    evolve: ['*RISES FROM THE BOG*', '*THE LANTERN BURNS GREEN*', '*THE HARVEST BEGINS*'],
    clash: ['*Does not stop walking*'],
  },
  assimilant: {
    chat: ['*Wet clicking*', '*Cyan nodes pulse in rhythm*', 'L-learning... you.'],
    taunt: ['*Absorbs the scraps*', 'Y-your shape. Mine now.'],
    evolve: ['*SPLITS AND RECOMBINES*', 'MORE. SHAPES.', '*ONE HIVE*'],
    clash: ['*Tendrils wrap the blade*', 'C-copying...'],
  },
  // ==================== ORIGINAL ANIME-STYLE FIGHTERS ====================
  aurel_vane: {
    chat: ["Package for you! It's a kick.", "Feel that wind? That's my ride."],
    taunt: ["Catch me if you can!", "Up here!"],
    evolve: ["THE WIND'S PICKING UP!", "FESTIVAL NIGHT!"],
    clash: ["Whoa, nice!", "Blown away!"],
  },
  veyran_korr: {
    chat: ["Shift starts now.", "Hold still. Rivets go in straight."],
    taunt: ["Built to last.", "That all the pressure you've got?"],
    evolve: ["FULL STEAM!", "THE YARD NEVER CLOSES!"],
    clash: ["Clang!", "Solid."],
  },
  calen_vey: {
    chat: ["One stroke at a time.", "Hold still. I'm writing."],
    taunt: ["Your form has a blot in it.", "Smudged."],
    evolve: ["THE FINAL PAGE!", "INK AND STEEL!"],
    clash: ["A clean line.", "Sealed."],
  },
  zuri_en: {
    chat: ["Listen. The bells are already ringing.", "Every fight has a rhythm."],
    taunt: ["Out of tune.", "Hear that? Your footing."],
    evolve: ["EVERY BELL AT ONCE!", "THE MOUNTAIN SINGS!"],
    clash: ["A fine note.", "Rung out."],
  },
  serakai: {
    chat: ["I've already calculated where you'll be.", "Mind the planets."],
    taunt: ["Off by a degree. Fatal.", "Orbit decaying, I see."],
    evolve: ["ALIGNMENT!", "THE ORRERY TURNS!"],
    clash: ["As predicted.", "Eclipsed."],
  },
  myx_4: {
    chat: ["*rustling leaves*", "Grow. Grow! GROW!"],
    taunt: ["Thorny, huh?", "*hisses like a hedge*"],
    evolve: ["THE GARDEN WAKES!", "OVERGROWTH!"],
    clash: ["Ouch—thorns!", "Pricked!"],
  },
  gumori: {
    chat: ["Easy now, friend. Last call.", "Ahoy! Fancy a dance?"],
    taunt: ["Ha! Bounced!", "Man overboard!"],
    evolve: ["HERE COMES THE TIDE!", "ALL HANDS!"],
    clash: ["Ooh, that rocked the boat!", "Ahoy!"],
  },
  tala_voss: {
    chat: ["Keep to the light.", "Storm's coming in."],
    taunt: ["Lost in the fog?", "Can't see? That's the point."],
    evolve: ["LIGHT THE GREAT LAMP!", "THE BEACON BURNS!"],
    clash: ["Steady.", "Lights out."],
  },
  axi_9: {
    chat: ["Final lap, let's go!", "Keep up or get lapped."],
    taunt: ["Eat my wheel dust!", "Pivot, spin, gone!"],
    evolve: ["JAM TIME!", "FULL SPEED!"],
    clash: ["Ooh, contact!", "Jammed!"],
  },
  brakka_orr: {
    chat: ["Mind your feet, youngster.", "Stone doesn't hurry. Neither do I."],
    taunt: ["I've split harder heads than yours.", "Back in my day..."],
    evolve: ["THE MOUNTAIN MOVES!", "SEVENTY YEARS OF STONE!"],
    clash: ["Solid as granite.", "Set."],
  },
  rillo_venn: {
    chat: ["Pick a card, any card!", "Nothing up my sleeves..."],
    taunt: ["Ta-da!", "Was this your card?"],
    evolve: ["AND FOR MY NEXT TRICK!", "THE GRAND ILLUSION!"],
    clash: ["Presto!", "Gone!"],
  },
  oryx_ten: {
    chat: ["...", "*a lamp flickers softly*"],
    taunt: ["*raises one finger to her lips*", "*shakes her head slowly*"],
    evolve: ["*every lamp rises at once*", "*the silence deepens*"],
    clash: ["*a calm nod*", "*the lamp dims*"],
  },
  solenne_arc: {
    chat: ["Which color do you want to lose to?", "Light always finds a way through."],
    taunt: ["Too slow for light.", "Blink and you missed seven cuts."],
    evolve: ["FULL SPECTRUM!", "SPLIT THE LIGHT!"],
    clash: ["Bright, isn't it?", "Refracted!"],
  },
  gorrin_vale: {
    chat: ["The tide doesn't stop. Neither do I.", "You're standing in my current."],
    taunt: ["Too dry. Try again.", "Here comes the wave!"],
    evolve: ["HIGH TIDE!", "THE OCEAN ANSWERS!"],
    clash: ["Good hit! Again!", "Swept you!"],
  },
  imani_okafor: {
    chat: ["Gravity is just a suggestion.", "Shall we dance?"],
    taunt: ["Feeling heavy?", "Up you go."],
    evolve: ["EVENT HORIZON!", "NOTHING STAYS DOWN—OR UP!"],
    clash: ["Graceful!", "Down you come!"],
  },
  ryota_hanabira: {
    chat: ["Hope you like fireworks!", "Light the fuse!"],
    taunt: ["Pop pop POP!", "That was just the opening act."],
    evolve: ["GRAND FINALE!", "LIGHT UP THE SKY!"],
    clash: ["Kaboom!", "Ooh, sparks!"],
  },
  vessa_thorne: {
    chat: ["My armor is whatever I make it.", "Hold the line."],
    taunt: ["That rang nicely.", "Is that all your steel?"],
    evolve: ["ARMOR, LOCK!", "SOVEREIGN PLATE!"],
    clash: ["Steel on steel.", "You will not pass."],
  },
  tomo_brask: {
    chat: ["Let's settle this the old way.", "I've got deliveries after this."],
    taunt: ["Keep your guard up!", "That all you got?"],
    evolve: ["NOT DONE YET!", "ONE MORE ROUND!"],
    clash: ["Nice one!", "Ow—okay, my turn!"],
  },
  shiori_kagenui: {
    chat: ["Delivery for you.", "Sign here. With your guard."],
    taunt: ["Missed me.", "Watch your step."],
    evolve: ["NO ADDRESS IS TOO FAR.", "SPECIAL DELIVERY!"],
    clash: ["Signed and sealed.", "Too slow."],
  },
  ilya_marsh: {
    chat: ["Again. From the first form.", "I practiced this a thousand times."],
    taunt: ["Your stance is open.", "Sloppy."],
    evolve: ["THE SCHOOL LIVES!", "EVERY FORM!"],
    clash: ["Good form!", "Parried!"],
  },
  pip_sprocket: {
    chat: ["This is going in my science report!", "Biscuit, stay!"],
    taunt: ["Ha! It worked!", "Wait—that wasn't supposed to happen."],
    evolve: ["UPGRADE INSTALLED!", "VERSION 3.0!"],
    clash: ["Data collected!", "Ow ow ow!"],
  },
  yuna_hollowell: {
    chat: ["The fox says you're open on the left.", "Breathe, draw, release."],
    taunt: ["Too close. Step back.", "The wind is on my side."],
    evolve: ["THE GATE OPENS!", "NINE TAILS!"],
    clash: ["A clean hit.", "Guided true."],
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
