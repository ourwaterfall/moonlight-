/**
 * Cheap runtime counters proving the attack-identity systems actually run (combo poses/tempo/impact/finale,
 * finisher sequences, kit beats, channels, styled beams, kit zones/projectiles, signature sound cues).
 * Plain integer bumps, no allocation in the hot path beyond the first sighting of a key.
 * Read by the headless runtime test; harmless in the browser.
 */
export const runtimeCounters = {
  comboTempo: 0,
  comboPoseFrames: 0,
  specialMotionFrames: 0,
  comboImpact: 0,
  comboFinale: 0,
  finisherSequences: 0,
  finisherSteps: 0,
  finisherStepKinds: {} as Record<string, number>,
  kitBeat: {} as Record<string, number>,
  channelTicks: 0,
  skyfall: 0,
  reflects: 0,
  carry: 0,
  styledBeamDraws: {} as Record<string, number>,
  kitZoneTriggers: {} as Record<string, number>,
  kitProjectileTicks: 0,
  tetherDraws: 0,
  signatureCues: 0,
  signatureIds: {} as Record<string, number>,
  ownedVfx: {} as Record<string, number>,
};

export function bump(map: Record<string, number>, key: string) {
  map[key] = (map[key] ?? 0) + 1;
}

export function resetRuntimeCounters() {
  for (const k of Object.keys(runtimeCounters) as (keyof typeof runtimeCounters)[]) {
    const v = runtimeCounters[k];
    if (typeof v === 'number') (runtimeCounters as Record<string, unknown>)[k] = 0;
    else (runtimeCounters as Record<string, unknown>)[k] = {};
  }
}
