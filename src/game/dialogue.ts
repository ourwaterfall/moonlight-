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
  // ==================== ANIME-INSPIRED ORIGINALS ====================
  aurel_vane: {
    chat: ['Whoa—you look seriously tough! Wanna spar?', 'No holding back this round!', 'Haha, my blood is already pumping!'],
    taunt: ['You’ve got great footwork—let’s go again!', 'Don’t blink—I’m speeding up!'],
    evolve: ['THIS HEAT FEELS INCREDIBLE!', 'SUNCREST RESONANCE—FULL OUTPUT!'],
    clash: ['Yes! That hit rattled my boots!', 'Keep pushing harder!'],
  },
  veyran_korr: {
    chat: ['Step aside if you intend to waste my time.', 'Every scar only sharpens my edge.', 'Watch closely and learn what true discipline looks like.'],
    taunt: ['Was that supposed to rattle my armor?', 'Beneath my standard. Try harder.'],
    evolve: ['MY CROWN DOES NOT BOW TO LIMITS!', 'WITNESS THE VANGUARD AT APEX!'],
    clash: ['Finally—something sturdy enough to test me!', 'You dare push back?!'],
  },
  calen_vey: {
    chat: ['I’d rather keep the peace... unless you force my hand.', 'Read the opening. Wait for the rhythm.', 'Stay behind me if this gets loud.'],
    taunt: ['You left your guard open for a half-second.', 'Don’t make me stop holding back.'],
    evolve: ['NO MORE HESITATION!', 'EVERY LESSON LEADS TO THIS STRIKE!'],
    clash: ['Measured steel holds the line.', 'My stance won’t crack!'],
  },
  zuri_en: {
    chat: ['Breathe. Let the stone floor steady your feet.', 'A loud fighter telegraphs twice.', 'Listen to the chime between heartbeats.'],
    taunt: ['Wasted motion. You swung three inches wide.', 'Your guard cracked before my arm moved.'],
    evolve: ['THE WEIGHTED MANTLE DROPS!', 'JADE HARMONY—AWAKENED!'],
    clash: ['Interesting angle.', 'Your balance is better than it looked.'],
  },
  serakai: {
    chat: ['How quaint. You actually brought steel to a star-storm.', 'Try not to scuff my prism-plate.', 'Kneel neatly and I may aim above the ribs.'],
    taunt: ['I didn’t even raise my second hand.', 'Pity. I expected fireworks, not dust.'],
    evolve: ['POLISHED TO IMPERIAL PERFECTION!', 'LET THE GILDED STAR CONSUME YOU!'],
    clash: ['Impudent little spark!', 'How dare you scratch that enamel?!'],
  },
  myx_4: {
    chat: ['Scanning footwork... fascinating flaws.', 'Your technique tastes sharp. Do it again.', 'Every exchange completes my chassis.'],
    taunt: ['Data logged. That trick won’t land twice.', 'Perfection isn’t built—it’s taken.'],
    evolve: ['CHITIN RECOMPILED! NEXT PROTOCOL!', 'MYX-4 CORE REACHES OMEGA!'],
    clash: ['Delicious impact force!', 'Keep swinging—feed my lattice!'],
  },
  gumori: {
    chat: ['Hehehe! Bounce bounce bounce!', 'Ooooh, shiny weapon! Can I squish it?', 'Hit me harder, that tickled!'],
    taunt: ['Pop! Right behind you!', 'Haha, melted straight through it!'],
    evolve: ['PUFFY-WUFFY TIME IS OVER! HEHEHE!', 'PINK VAPOR EVERYWHERE!!'],
    clash: ['Boing! That bounced right off!', 'Squishy beats spiky!'],
  },
  tala_voss: {
    chat: ['No speeches. Let’s end this clean.', 'I didn’t cross a fractured timeline to lose.', 'Keep your eyes on the broadsword.'],
    taunt: ['Too slow by half a second.', 'Threat closed. Moving on.'],
    evolve: ['HOPE SHARPENS THE EDGE!', 'TIMELINE SEVERED—FULL CHARGE!'],
    clash: ['Heavy swing—good.', 'Locked blades won’t stop me!'],
  },
  axi_9: {
    chat: ['Reactor at 100%. No fatigue, no mistakes.', 'You’ll tire out long before I do.', 'Pick up the pace, I haven’t broken a sweat.'],
    taunt: ['Predictable arc. Zero residual error.', 'Next time try aiming where I’ll actually be.'],
    evolve: ['PERPETUAL CYCLE OVERCLOCKED!', 'SINGULARITY OUTPUT—ONLINE!'],
    clash: ['Cute spark.', 'Your guard’s already wearing thin!'],
  },
  brakka_orr: {
    chat: ['RAAARGH—LOUDER!!', 'THE CHAINS ITCH! BREAK THEM!', 'STAND STILL SO I CAN CRUSH YOU!'],
    taunt: ['TINY! TOO FRAGILE!', 'MORE!! HIT ME WITH EVERYTHING!'],
    evolve: ['SHACKLES SNAPPED!! OVERLOAD!!', 'THE ARENA BREAKS FIRST!!'],
    clash: ['YES!! BREAK MY KNUCKLES!!', 'NOT ENOUGH WEIGHT!!'],
  },
  rillo_venn: {
    chat: ['Front-row seats, everyone—the star is here!', 'Watch the flips! Don’t miss the wink!', 'Ready for thirty-six signature moves?!'],
    taunt: ['Ta-da!! Bet you didn’t catch that one!', 'Ooh, applause! Wait—that was just you hitting the mat!'],
    evolve: ['ENCORE!! STAGE LIGHTS TO MAX!!', 'STARLIGHT SHOWMAN—DEBUT!!'],
    clash: ['Whoa, sparky! Let’s make it flashy!', 'Missed my hair by an inch!'],
  },
  oryx_ten: {
    chat: ['*Yawns* Make this quick. My nap isn’t finished.', 'Are you done warming up yet?', 'If you bore me, I’ll simply erase the ring.'],
    taunt: ['How noisy for someone so fragile.', 'Careful. One flick is usually plenty.'],
    evolve: ['*OPENS BOTH EYES*', 'VERY WELL. WITNESS AN ARBITER AWAKE.'],
    clash: ['Hmm. Slightly sturdier than dust.', 'Not bad. For a mortal frame.'],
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
