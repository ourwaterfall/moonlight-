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
  assassin: {
    chat: ['Behind you.', 'Shadows never miss.', 'Silence falls fast.'],
    taunt: ['Quiet now.', 'Bleed in the dark.', 'You swung at smoke!'],
    evolve: ['ECLIPSE CONSUMES MY BLADES!', 'ZERO FRAME—NO ESCAPE!', 'I AM THE VOID PHANTOM!'],
    clash: ['Missed my vital!', 'Fast reflexes—won’t save you!'],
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
  orc_brute: {
    chat: ['WAAAGH! CRUSH!', 'MEAT FOR THE STEW!', 'BIGGER AXE WINS!'],
    taunt: ['TINY BONES GO CRUNCH!', 'KNEEL TO THE WARBOSS!'],
    evolve: ['WAAAGH!! WARBOSS STRONGEST!', 'BLOODTUSK SMASH EVERYTHING!'],
    clash: ['GOOD CLANG! HIT AGAIN!'],
  },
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
  harpy: {
    chat: ['*SHRIEK! Tear the eyes!*', 'Sky belongs to us!'],
    taunt: ['*Diving talon screech!*'],
  },
  ghoul: {
    chat: ['*Gurgle... flesh!*', '*Rasping hiss!*'],
  },
  minotaur: {
    chat: ['*SNORT! HORNS READY!*', 'TRAMPLE THE ARENA!'],
    taunt: ['CRUSHED UNDER HOOVES!'],
  },
  frost_yeti: {
    chat: ['*FROZEN ROAR!*', '*Brrrr-ROAAAR!*'],
    taunt: ['ICE TOMB FOR YOU!'],
  },
  magma_elemental: {
    chat: ['*RUMBLING ERUPTION!*', 'BURN TO SLAG!'],
    taunt: ['*MOLTEN CORE SURGES!*'],
  },
  wendigo: {
    chat: ['*Hollow antler shriek...*', '*STARVING...*'],
    taunt: ['*FROZEN CLAWS FEAST!*'],
  },
  wyvern: {
    chat: ['*SERPENT SCREECH!*', '*Venom drips...*'],
    taunt: ['*Toxic hiss!*'],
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
  elder_golem: {
    chat: ['*RUNES AWAKEN...*', '*EARTH TREMBLES!*'],
    taunt: ['UNSHAKEN AS STONE.'],
  },
  mk_scorpion: {
    chat: ['Vengeance will be mine!', 'Shirai Ryu lives in hellfire!', 'Netherrealm flames obey my command!'],
    taunt: ['GET OVER HERE!', 'Toasty!', 'Feel hellfire sear your soul!'],
    evolve: ['HELLFIRE CONSUMES ALL!', 'SHIRAI RYU UNLEASHED!'],
    clash: ['Steel meets hellfire!', 'Not fast enough to parry!'],
  },
  mk_subzero: {
    chat: ['For the Lin Kuei!', 'This fight will be your last.', 'Cold steel, colder frost.'],
    taunt: ['Feel the chill of absolute zero.', 'Shattered!', 'Frozen solid where you stand!'],
    evolve: ['THE GRANDMASTER AWAKENS!', 'ABSOLUTE ZERO DESCENDS!'],
    clash: ['Ice holds firm!', 'Your strike freezes on my blade!'],
  },
  mk_raiden: {
    chat: ['Earthrealm must stand!', 'By the Elder Gods!', 'Thunder gathers overhead.'],
    taunt: ['Thunder take you!', 'Lightning strikes swift!', 'Heaven’s wrath answers!'],
    evolve: ['THUNDER OF THE ELDER GODS!!', 'EVEN DARKNESS CANNOT STAND AGAINST STORM!'],
    clash: ['Sparks fly across the storm!'],
  },
  mk_liukang: {
    chat: ['Show me what you can do!', 'For the White Lotus!', 'Discipline beats brute force.'],
    taunt: ['Chosen One prevails!', 'Shaolin fire burns eternal!', 'Feel the Bicycle Kick!'],
    evolve: ['THE FIRE GOD RISES!!', 'FLAMES OF EARTHREALM!'],
    clash: ['Clean form—come again!'],
  },
  mk_kitana: {
    chat: ['You will learn respect.', 'Edenia endures!', 'My steel fans never miss.'],
    taunt: ['Too slow for royal steel.', 'A clean slice.', 'Swept away by the gale!'],
    clash: ['Royal steel endures!'],
  },
  mk_shaokahn: {
    chat: ['Kneel before Shao Kahn!', 'Outworld claims this arena!', 'All realms bow to my hammer!'],
    taunt: ['YOU SUCK!', 'IS THAT YOUR BEST?!', 'PATHETIC MORTAL!'],
    evolve: ['OUTWORLD KONQUERS ALL!!', 'NONE SURVIVE ARMAGEDDON!!'],
    clash: ['HAHA! FEEL THE WRATH HAMMER!'],
  },
  mk_shangtsung: {
    chat: ['Your soul is mine!', 'A sorcerer always holds the upper hand.'],
    taunt: ['Delicious vitality!', 'Another soul for the Well!'],
  },
  mk_jade: {
    chat: ['Stay back or taste iron.', 'Kitana commands my glaive!'],
    taunt: ['Too blind to track my shadow!', 'Clean sweep!'],
  },
  mk_scorpion_hellspawn: {
    chat: ['From the deepest pit of Netherrealm!', 'Feel hellfire burn your bones!'],
    taunt: ['BURN IN HELLFIRE!', 'GET OVER HERE!!'],
  },
  mk_sindel: {
    chat: ['Bow to your Empress!', 'Silence before the Queen!'],
    taunt: ['Shattered by my voice!', 'Deafening agony!'],
  },
  mk_shinnok: {
    chat: ['An Elder God walks among insects.', 'The Amulet hungers!'],
    taunt: ['Turn to ash, mortal!', 'Futile resistance!'],
  },
  mk_reptile: {
    chat: ['*Hiss...* Zaterra shall rise!', 'The shadows hide my scales...'],
    taunt: ['Acid melts steel and bone!', '*Guttural hiss!*'],
  },
  mk_noobsaibot: {
    chat: ['We are many; you are one.', 'Darkness claims your shadow!', 'Saibot waits in the dark.'],
    taunt: ['Bi-Han knows no mercy!', 'Dragged into oblivion!', 'Two shadows, zero escape!'],
    evolve: ['SHADOWS SWALLOW THE LIGHT!!', 'BI-HAN UNBOUND—NONE SURVIVE!'],
    clash: ['Even steel fades into black!'],
  },
  mk_kenshi: {
    chat: ['Sento guides every cut.', 'I see more clearly than you know.'],
    taunt: ['Focused mind, sharper blade.', 'Your stance is wide open.'],
  },
  mk_kano: {
    chat: ['Black Dragon rates just went up!', 'Watch the eye, mate!'],
    taunt: ['Right in the kisser!', 'Business is booming!'],
  },
  mk_johnnycage: {
    chat: ['Those were $500 sunglasses!', 'Wait till you see the stunt reel!'],
    taunt: ['YOU GOT CAGED!', 'Take that, critics!'],
  },
  guest_jason: {
    chat: ['*Ki... ki... ki... ma... ma...*', '*Heavy footsteps echo...*'],
    taunt: ['*Silent machete raise.*', '*Relentless grip tightens!*'],
  },
  mk_erronblack: {
    chat: ['Got a bullet with your name on it.', 'High noon in Outworld, partner.'],
    taunt: ['Dead center.', 'Quickest draw in the realm.'],
  },
  mk_fujin: {
    chat: ['Feel the fury of the storm winds!', 'The skies obey my call!'],
    taunt: ['Swept away like autumn leaves!', 'Rise with the gale!'],
  },
  guest_freddy: {
    chat: ['One, two, Freddy is coming for you!', 'Welcome to prime time!'],
    taunt: ['Sweet nightmares, haha!', 'Never sleep again!'],
  },
  nm_pale_butcher: {
    chat: ['*Heavy iron hook scrapes stone...*', 'Fresh meat hangs on the block...'],
    taunt: ['*Wet cleaver chop!*', 'CARVED TO THE MARROW!'],
  },
  nm_weeping_bride: {
    chat: ['Why did you leave me in the dark...?', '*Choking black sobs...*'],
    taunt: ['DROWN WITH ME!', '*Eardrum-shattering shriek!*'],
  },
  nm_hollow_king: {
    chat: ['Every rib shall kneel to the bone.', 'My crown drinks warmth.'],
    taunt: ['JOIN THE OSSUARY!', 'ASHES TO RIBS!'],
    evolve: ['THE ECLIPSE CROWN OPENS!!', 'ALL FLESH TURNS TO ASH!'],
  },
  nm_skin_stealer: {
    chat: ['Your face fits better than mine...', '*Neck snaps sideways with a grin...*'],
    taunt: ['HOLD STILL! JUST ONE CUT!', 'NICE NEW SKIN!'],
  },
  nm_plague_doctor: {
    chat: ['Hold still. The bone-saw is clean.', 'Diagnosis: terminal cowardice.'],
    taunt: ['Amputation complete.', 'Breathe deep the black bile.'],
  },
  nm_abyssal_maiden: {
    chat: ['Do not look inside my broken eye...', '*Porcelain cracks open...*'],
    taunt: ['SLEEP FOREVER!', 'IT HURTS TO WAKE UP!'],
  },
  nm_flesh_weaver: {
    chat: ['*Clacking iron shears...*', 'Needle and sinew, stitch you shut!'],
    taunt: ['A PERFECT SEAM!', 'DON’T WRIGGLE WHILE I SEW!'],
  },
  nm_clockwork_fiend: {
    chat: ['*Rusted gears grind with human screams...*', 'Step inside the iron maiden...'],
    taunt: ['CRUSHED BETWEEN TEETH!', 'THE FURNACE HUNGERS!'],
  },
  nm_marrow_stalker: {
    chat: ['*Wet jaw clicking in the dark...*', '*Spine bones rattle...*'],
    taunt: ['TEAR THE THROAT!', '*RABID SNARL!*'],
  },
  nm_drowned_sailor: {
    chat: ['*Saltwater sloshes inside lungs...*', 'Down to the black trench...'],
    taunt: ['HOOKED TO THE ABYSS!', 'BREATHE BRINE AND ROT!'],
  },
  nm_mirror_wraith: {
    chat: ['Do you recognize the thing behind you?', '*Glass fractures in midair...*'],
    taunt: ['SHATTERED IN TWO!', 'LOOK BEHIND YOU!'],
  },
  nm_ash_widow: {
    chat: ['Even cinders remember pain.', 'Burn in my funeral shroud.'],
    taunt: ['CINDERS AND SCREAMS!', 'REDUCED TO CHARRED BONE!'],
  },
  nm_hungry_maw: {
    chat: ['*Chest ribs part with wet crunch...*', 'SO HUNGRY... FEED THE RIBS...'],
    taunt: ['SWALLOWED WHOLE!', '*DEAFENING TEETH SNAP!*'],
  },
  nm_needle_hag: {
    chat: ['*Giggling through pinned cheeks...*', 'Little pins for little eyes!'],
    taunt: ['SEWN SHUT!', 'BLEED FOR GRANNY!'],
  },
  nm_bell_ringer: {
    chat: ['*Slow funeral bell tolls...*', 'Your hour has already passed.'],
    taunt: ['TOLL FOR THE DEAD!', 'NONE ESCAPE THE GRAVEYARD!'],
  },
  nm_eyeless_choir: {
    chat: ['*Four discordant voices whisper at once...*', 'We see without eyes...'],
    taunt: ['*POLYPHONIC SCREAM!*', 'HEAR YOUR OWN END!'],
  },
  nm_crawl_mother: {
    chat: ['*Eight bone legs skitter overhead...*', 'Stay still for the brood...'],
    taunt: ['WRAPPED IN SINEW!', 'FED TO THE HATCHLINGS!'],
  },
  nm_carrion_angel: {
    chat: ['Do not be afraid. Scream instead.', 'Every eye sees your sins.'],
    taunt: ['CONDEMNED IN BLOOD!', 'THE THORNS DEMAND FLESH!'],
  },
  nm_blood_countess: {
    chat: ['Such warm, hurried heartbeats...', 'Pour crimson rain upon the stone!'],
    taunt: ['EXSANGUINATED!', 'DELICIOUS VINTAGE!'],
  },
  nm_night_stalker: {
    chat: ['Don’t open your eyes.', 'I am already behind the bed...'],
    taunt: ['WAKE UP—IT’S TOO LATE!', 'CONSUMED BY DARKNESS!'],
  },
  nm_void_parasite: {
    chat: ['*Static whispers inside your skull...*', 'Empty vessels belong to us.'],
    taunt: ['MIND HOLLOWED!', 'YOUR SOUL IS STATIC!'],
  },
  nm_dread_leviathan: {
    chat: ['LIGHT DIES HERE.', 'ALL NIGHTMARES ANSWER TO THE ABYSS.'],
    taunt: ['OBLITERATED INTO DREAD!', 'FEAR IS ETERNAL!'],
  },
  dbz_goku: {
    chat: ['I am the hope of the universe!', 'This is going to be a great fight!', 'Whoa—let’s take it up a notch!'],
    taunt: ['KAMEHAMEHA!!', 'You’ve gotten way stronger—let’s keep going!'],
    evolve: ['HAAAAAH!! THIS IS EVEN FURTHER BEYOND!!', 'MY BODY MOVES ON ITS OWN NOW!'],
    clash: ['Alright!! Now you’re talking!', 'Haha! What an impact!'],
  },
  dbz_vegeta: {
    chat: ['Does a machine like yourself ever experience fear?!', 'I am the Prince of all Saiyans!', 'Step aside if you value your pride!'],
    taunt: ['FINAL FLASH!!', 'Know your place, clown!'],
    evolve: ['SURPASSING EVEN GODS!! HAAAAAH!!', 'THIS IS MY OWN DESTRUCTION!!'],
    clash: ['Tch! Not bad at all!', 'My pride won’t yield!'],
  },
  dbz_gohan: {
    chat: ['I won’t hold back anymore...', 'You pushed me too far!'],
    taunt: ['NOW’S MY CHANCE!!', 'Father, lend me your strength!'],
    evolve: ['MY ANGER IS SNAPPPING!!', 'THIS IS MY TRUE POWER—BEAST AWAKENED!!'],
    clash: ['I won’t let you hurt anyone!'],
  },
  dbz_piccolo: {
    chat: ['You’re fighting a Namekian fused with Kami.', 'Watch closely—your opening is gone.'],
    taunt: ['MAKANKOSAPPO!!', 'Nowhere left to run in the Hellzone!'],
    evolve: ['SHENRON’S GIFT UNLOCKED!!', 'FEEL THE PRIDE OF NAMEK!'],
    clash: ['Predictable strike.'],
  },
  dbz_trunks: {
    chat: ['I came back from the future to end this!', 'Don’t underestimate a Saiyan’s blade!'],
    taunt: ['BURNING ATTACK!!', 'Rest in pieces!'],
    evolve: ['EVERYONE’S HOPE IS IN THIS BLADE!!', 'LIGHT OF TOMORROW, SHINE!'],
    clash: ['Steady steel!'],
  },
  dbz_frieza: {
    chat: ['Ohoho! What charming little monkeys.', 'Allow me to show you true terror!'],
    taunt: ['I’LL TURN THIS PLANET TO DUST!!', 'How pathetic—not even worth 5% of my power!'],
    evolve: ['BEHOLD MY EMPEROR EVOLUTION—OHOHOHO!!', 'GOLD AND BLACK REIGN SUPREME!'],
    clash: ['Hmph! Impudent worm!'],
  },
  dbz_cell: {
    chat: ['Behold true perfection!', 'Your techniques are all stored inside my cells.'],
    taunt: ['SOLAR KAMEHAMEHA!!', 'Witness the culmination of the Cell Games!'],
    evolve: ['ZENKAI PERFECTION ACHIEVED!!', 'CELL MAX OVERDRIVE AWAKENS!'],
    clash: ['Fascinating technique—now it is mine!'],
  },
  dbz_buu: {
    chat: ['*Maniacal Majin laughter!*', 'BUU TURN YOU TO CHOCOLATE!'],
    taunt: ['HAHAHA! BOOM!!', '*Thumps chest wildly!*'],
    evolve: ['BUU GET STRONGER!! KEKEKE!!', 'PURE CHAOS AWAKENS!!'],
    clash: ['BOING! HAHAHA!'],
  },
  dbz_broly: {
    chat: ['MY POWER IS RISING... IT’S OVERFLOWING!!', 'KAKAROT!!'],
    taunt: ['WHAT IS A KING TO A GOD?!', 'NOTHING CAN STOP ME!'],
    evolve: ['GRRAAAAAH!! LIMIT BROKEN!!', 'MORE!! MORE POWER!!'],
    clash: ['RAAAAGH!!'],
  },
  dbz_vegito: {
    chat: ['Alright! Call me Super Vegito!', 'Let’s see if you can keep up with both of us!'],
    taunt: ['YOSHA!!', 'FINAL KAMEHAMEHA!!'],
    evolve: ['YOSHAAA!! POTARA OVERDRIVE!!', 'KAIO-KEN TIMES TEN!!'],
    clash: ['Too slow! Let’s dance!'],
  },
  dbz_gogeta: {
    chat: ['I am neither Goku nor Vegeta—I am the one who will defeat you!', 'Every speck of evil vanishes now.'],
    taunt: ['IT’S OVER!', 'STARDUST BREAKER!!'],
    evolve: ['THIS IS THE ULTIMATE FUSION!!', 'TRANSCENDING EVERYTHING!!'],
    clash: ['Clean counter!'],
  },
  dbz_gotenks: {
    chat: ['Tah-dah! The Grim Reaper of Justice is here!', 'Wait till you meet my ghosts!'],
    taunt: ['SUPER GHOST KAMIKAZE!!', 'GALACTIC DONUT!'],
    evolve: ['TAH-DAH!! ULTRA JUSTICE LEVEL UP!!', 'MACK DADDY POWER!!'],
    clash: ['Whoa—nice block!'],
  },
  op_luffy: {
    chat: ['I’m gonna be King of the Pirates!', 'Ooh, strong guys! Let’s fight!'],
    taunt: ['GOMU GOMU NO... BAJRANG GUN!!', 'Shishishi! Too bouncy for ya!'],
    evolve: ['GEAR FIFTH!! MY HEARTBEAT SOUNDS SO FUNNY!!', 'HEAR THE DRUMS OF LIBERATION!!'],
    clash: ['Whoa—that actually hurt!'],
  },
  op_zoro: {
    chat: ['Nothing happened.', 'Scars on the back are a swordsman’s shame.'],
    taunt: ['THREE-SWORD STYLE: PURGATORY ONI GIRI!', 'Did I even get lost on the way here?'],
    evolve: ['KING OF HELL UNLEASHED!!', 'NINE MOUNTAINS AND EIGHT SEAS—NOTHING I CAN’T CUT!!'],
    clash: ['Hmph! Heavy blade!'],
  },
  op_sanji: {
    chat: ['Never waste food—and never kick a lady.', 'Want your face rearranged by black-leg flame?'],
    taunt: ['IFRIT JAMBE: BOEUF BURST!!', 'Order up—extra crispy!'],
    evolve: ['BLUE PLASMA IGNITED!! EXOSKELETON ONLINE!!', 'IFRIT JAMBE FULL POWER!!'],
    clash: ['Tch—almost scuffed my suit!'],
  },
  op_kaido: {
    chat: ['Worororo! Come show me if you can even leave a scar!', 'Only Haki transcends all!'],
    taunt: ['THUNDER BAGUA!!', 'FLAMING DRUM DRAGON WILL TURN YOU TO ASH!!'],
    evolve: ['WORORORO!! WITNESS THE TORCH DRAGON!!', 'SHURON HAKKE AWAKENED!!'],
    clash: ['WORORORO!! NOT BAD!'],
  },
  csm_denji: {
    chat: ['Pull the ripcord and watch me shred!', 'I just want toast with jam—outta my way!'],
    taunt: ['VRRROOOOM!! CHOPPED IN HALF!!', 'HERE COMES CHAINSAW MAN!!'],
    evolve: ['THE HERO OF HELL IS HERE!!', '*DEAFENING DUAL-CHAINSAW ROAR!!*'],
    clash: ['SPARKS EVERYWHERE! AWESOME!'],
  },
  csm_makima: {
    chat: ['A dog shouldn’t bare its fangs at its master.', 'Please answer me politely.'],
    taunt: ['Bang.', 'Kneel before Control.'],
    clash: ['How unruly.'],
  },
  csm_power: {
    chat: ['Bow before the Great Power, President-to-be!', 'I smell delicious blood!'],
    taunt: ['BLOOD HAMMER!!', 'HAHAHA! TREMBLING BEFORE MY GENIUS?!'],
    evolve: ['BOW DOWN!! THE TRUE BLOOD DEVIL AWAKENS!!', 'MY HORNS HAVE GROWN STRONGER!!'],
    clash: ['Hey! Watch the coat!'],
  },
  csm_aki: {
    chat: ['Kon.', 'I’ve made a contract with the Future Devil.'],
    taunt: ['The nail just hit three.', 'Clean Iaido finish.'],
    clash: ['I already saw that swing.'],
  },
  opm_saitama: {
    chat: ['I’m just a guy who’s a hero for fun.', 'Wait—today is bargain day at the market!'],
    taunt: ['Killer Move: Serious Series... Serious Punch.', 'Wait, did it already end in one hit?'],
    evolve: ['Okay, let’s actually try a little.', 'SERIOUS SERIES ACTIVATED!!'],
    clash: ['Huh? You survived that?'],
  },
  opm_genos: {
    chat: ['Target locked. Eliminating threat.', 'Master Saitama is watching—I cannot lose!'],
    taunt: ['INCINERATE!!', 'SPIRAL CORE MAXIMUM OUTPUT!!'],
    evolve: ['BLUE DRAGON CORE ENGAGED!!', 'THUNDER CORE LIMIT RELEASED!!'],
    clash: ['Armor integrity holding!'],
  },
  opm_tatsumaki: {
    chat: ['Don’t lump me in with B-class losers!', 'I’ll twist your entire squad into scrap!'],
    taunt: ['Try floating when gravity breaks!', 'CRUSHED LIKE A CAN!'],
    clash: ['My barrier didn’t even flinch!'],
  },
  opm_garou: {
    chat: ['Hero hunting season is open.', 'Come at me with everything—I’ll copy it all!'],
    taunt: ['WATER STREAM ROCK SMASHING FIST!!', 'COSMIC GAMMA RAY BURST!!'],
    evolve: ['THE LIMITER IS BREAKING!!', 'BEHOLD COSMIC FEAR MODE!!'],
    clash: ['Perfect! Show me your form!'],
  },
  jjk_gojo: {
    chat: ['Nah, I’d win.', 'Don’t worry—you’re weak.'],
    taunt: ['Imaginary Technique: Hollow Purple.', 'Domain Expansion: Unlimited Void.'],
    evolve: ['Throughout Heaven and Earth, I alone am the Honored One.', 'SIX EYES UNSEALED!!'],
    clash: ['Infinity says no touching!'],
  },
  jjk_sukuna: {
    chat: ['Know your place, fool.', 'Show me what cursed strength you actually possess.'],
    taunt: ['Dismantle.', 'Domain Expansion: Malevolent Shrine.'],
    evolve: ['HEIAN CALAMITY RESTORED!!', 'STAND PROUD—YOU ARE STRONG.'],
    clash: ['Amusing insect.'],
  },
  jjk_yuji: {
    chat: ['I don’t care how tough you are—I’m landing this punch!', 'Right here, right now!'],
    taunt: ['BLACK FLASH!!', 'DIVERGENT FIST!!'],
    evolve: ['120% POTENTIAL UNLOCKED!!', 'SOUL-SPLITTING BLACK FLASH!!'],
    clash: ['My knuckles aren’t backing down!'],
  },
  jjk_megumi: {
    chat: ['With this treasure I summon...', 'Step into my shadow.'],
    taunt: ['Divine Dogs—tear in!', 'Domain Expansion: Chimera Shadow Garden!'],
    clash: ['Shadow barrier held!'],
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
