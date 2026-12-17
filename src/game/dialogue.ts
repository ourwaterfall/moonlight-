import { ArchetypeId, FighterPersonality, SpeechBubble } from './types';

const SPECIFIC_LINES: Partial<Record<ArchetypeId, Partial<Record<SpeechBubble['kind'], string[]>>>> = {
  // The Ascended
  ren_aldarae: {
    chat: ["The sun's up. So am I.", 'You hit hard. Hit harder.', 'Still standing? Good.'],
    taunt: ['Try that again, slower.', 'Is that your best? Show me your best.'],
    evolve: ['Dawnstar!', 'Zenith!', 'Sunheart, full power!'],
    clash: ['Push! PUSH!', "My beam's still going!"],
  },
  kestrel_morrow: {
    chat: ["Feel that? That's static.", 'Grounded? Never.'],
    taunt: ['Too slow, by a whole thunderclap.', 'Blink and you missed it.'],
    evolve: ['Thunderhead!', 'Tempest Crown!', 'Skybreaker!'],
    clash: ['Two storms, one sky!'],
  },
  ashra_veil: {
    chat: ['Kneel, and keep warm.', "The festival isn't over."],
    taunt: ['Burn politely, please.', 'You smell like smoke already.'],
    evolve: ['The lanterns are lit.', 'Blaze Regent!', 'Phoenix, rise!'],
    clash: ['Fire answers fire!'],
  },
  doran_kesh: {
    chat: ['...', 'Mountains do not hurry.'],
    taunt: ['Move me.', 'Hm.'],
    evolve: ['Bedrock.', 'Obsidian.', 'I am the mountain.'],
    clash: ['Stone holds.'],
  },
  nyx_calloran: {
    chat: ['Behind you.', 'Look up. No, the other way.'],
    taunt: ['I was never in front of you.', 'Lights out.'],
    evolve: ['Penumbra.', 'Umbra.', 'Totality.'],
    clash: ['Dark against dark!'],
  },
  talin_frost: {
    chat: ['Breathe. Then strike.', 'Winter is patient.'],
    taunt: ['Your anger melts. My ice does not.', 'Be still.'],
    evolve: ['First frost.', 'The long winter.', 'Absolute zero.'],
    clash: ['Cold meets cold!'],
  },
  mireya_quell: {
    chat: ['Easy, girls. Hunt.', 'The forest remembers.'],
    taunt: ["You're trampling my seedlings.", "Roots don't forgive."],
    evolve: ['Greenheart!', 'Wildbloom!', 'Every forest at once!'],
    clash: ['Bloom through it!'],
  },
  caspian_rook: {
    chat: ['Right on time.', "You're a second late."],
    taunt: ["I've seen how this ends.", 'Tick. Tock.'],
    evolve: ['Wound up!', 'Overclocked!', 'Midnight strikes!'],
    clash: ['Hold the hour!'],
  },
  zahra_kade: {
    chat: ['Catch up!', 'Did you hear that? No? You will.'],
    taunt: ['Too loud? Too fast?', 'Boom.'],
    evolve: ['Subsonic.', 'Supersonic!', 'HYPERSONIC!'],
    clash: ['Louder!'],
  },
  vael_oruun: {
    chat: ['Another world. Another crust.', 'Hold together for me.'],
    taunt: ['Is this the fourth world? No.', 'Crack.'],
    evolve: ['The first world cracks.', 'The second world burns.', 'The third world ends.'],
    clash: ['Worlds collide!'],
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
  // Creatures make sounds, not speeches
  sicklefang_raptor: { chat: ['*Chittering hiss*'], taunt: ['*Chittering hiss*'], clash: ['*Chittering hiss*'] },
  razorgill_piranha: { chat: ['*Teeth clicking under water*'], taunt: ['*Teeth clicking under water*'], clash: ['*Teeth clicking under water*'] },
  pale_crawler: { chat: ['*Joints cracking*'], taunt: ['*Joints cracking*'], clash: ['*Joints cracking*'] },
  crestwing_pterosaur: { chat: ['*Shrill cry from above*'], taunt: ['*Shrill cry from above*'], clash: ['*Shrill cry from above*'] },
  frilled_spitter: { chat: ['*Frill rattle*'], taunt: ['*Frill rattle*'], clash: ['*Frill rattle*'] },
  greyfin_shark: { chat: ['*A fin cuts the water*'], taunt: ['*A fin cuts the water*'], clash: ['*A fin cuts the water*'] },
  stormcoil_eel: { chat: ['*Crackling hum*'], taunt: ['*Crackling hum*'], clash: ['*Crackling hum*'] },
  still_mannequin: { chat: ['*Plaster creaks*'], taunt: ['*Plaster creaks*'], clash: ['*Plaster creaks*'] },
  umbral_wraith: { chat: ['*A cold draught*'], taunt: ['*A cold draught*'], clash: ['*A cold draught*'] },
  spikeback_stegosaur: { chat: ['*Low rumbling grunt*'], taunt: ['*Low rumbling grunt*'], clash: ['*Low rumbling grunt*'] },
  clubtail_ankylosaur: { chat: ['*Armour plates grind*'], taunt: ['*Armour plates grind*'], clash: ['*Armour plates grind*'] },
  anvilhead_shark: { chat: ['*Water parts around a hammer head*'], taunt: ['*Water parts around a hammer head*'], clash: ['*Water parts around a hammer head*'] },
  abyss_angler: { chat: ['*A light sways in the dark*'], taunt: ['*A light sways in the dark*'], clash: ['*A light sways in the dark*'] },
  faceless_stalker: { chat: ['*Static*'], taunt: ['*Static*'], clash: ['*Static*'] },
  the_shrieker: { chat: ['*A scream, far off*'], taunt: ['*A scream, far off*'], clash: ['*A scream, far off*'] },
  trihorn_charger: { chat: ['*Snort and stamp*'], taunt: ['*Snort and stamp*'], clash: ['*Snort and stamp*'] },
  river_sailback: { chat: ['*Splashing in the shallows*'], taunt: ['*Splashing in the shallows*'], clash: ['*Splashing in the shallows*'] },
  deepgrasp_squid: { chat: ['*Wet suckers on stone*'], taunt: ['*Wet suckers on stone*'], clash: ['*Wet suckers on stone*'] },
  bog_mother: { chat: ['*Bubbles rise through the reeds*'], taunt: ['*Bubbles rise through the reeds*'], clash: ['*Bubbles rise through the reeds*'] },
  skin_mimic: { chat: ['*Your own voice, slightly wrong*'], taunt: ['*Your own voice, slightly wrong*'], clash: ['*Your own voice, slightly wrong*'] },
  gravejaw_tyrant: { chat: ['*A roar that shakes the ground*'], taunt: ['*A roar that shakes the ground*'], clash: ['*A roar that shakes the ground*'] },
  tidewyrm_mosasaur: { chat: ['*A wave breaks*'], taunt: ['*A wave breaks*'], clash: ['*A wave breaks*'] },
  megatooth_leviathan: { chat: ['*The water goes very still*'], taunt: ['*The water goes very still*'], clash: ['*The water goes very still*'] },
  endless_night: { chat: ['*Every light flickers*'], taunt: ['*Every light flickers*'], clash: ['*Every light flickers*'] },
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
