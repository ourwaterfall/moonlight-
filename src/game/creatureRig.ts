import type { CreatureBody } from './types';

/**
 * Skeleton layout for each creature body. The physics rig poses the same 11 nodes differently per layout
 * (a theropod leans its spine level, a fish lies along the floor), and the creature renderer builds the
 * body from those nodes.
 */
export type CreatureRig = 'theropod' | 'quadruped' | 'flyer' | 'fish' | 'serpent' | 'squid' | 'crawler' | 'humanoid' | 'shroud';

const RIG: Record<CreatureBody, CreatureRig> = {
  raptor: 'theropod', spitter: 'theropod', tyrant: 'theropod', sailback: 'theropod',
  pterosaur: 'flyer',
  stegosaur: 'quadruped', ankylosaur: 'quadruped', triceratops: 'quadruped',
  piranha: 'fish', shark: 'fish', hammerhead: 'fish', megalodon: 'fish', angler: 'fish', mosasaur: 'fish',
  eel: 'serpent',
  squid: 'squid',
  crawler: 'crawler',
  stalker: 'humanoid', mannequin: 'humanoid', shrieker: 'humanoid', mimic: 'humanoid', bog_horror: 'humanoid',
  wraith: 'shroud', night_titan: 'shroud',
};

export function rigOf(body: CreatureBody | undefined): CreatureRig | null {
  return body ? RIG[body] : null;
}

/**
 * Base offsets (head, neck, pelvis) for the horizontal rigs, in unscaled rig units with x toward the
 * facing side. Action poses are layered on top as damped deltas from the humanoid stance.
 */
export const HORIZONTAL_BASE: Partial<Record<CreatureRig, { head: [number, number]; neck: [number, number]; pelvis: [number, number] }>> = {
  theropod: { head: [23, -25], neck: [11, -19], pelvis: [-5, -8] },
  quadruped: { head: [27, -12], neck: [15, -12], pelvis: [-13, -10] },
  crawler: { head: [19, -4], neck: [10, -9], pelvis: [-8, -16] },
  flyer: { head: [22, -32], neck: [9, -24], pelvis: [-6, -12] },
  fish: { head: [27, 18], neck: [12, 19], pelvis: [-8, 19] },
  serpent: { head: [27, 14], neck: [12, 17], pelvis: [-8, 20] },
};
