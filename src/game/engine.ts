import { activeCombo, pickComboChain } from './comboChains';
import { AiCommand, checkFfaVictory, checkTeamVictory, decideFighterAi, findNearestEnemy, isAiLocked, isHostile } from './ai';
import { getFighterAiProfile } from './aiProfiles';
import { ARCHETYPES } from './archetypes';
import {
  BOSS_BATTLES,
  computeBossStars,
  getUnitCost,
  loadBossProgress,
  saveBossProgress,
} from './bossBattles';
import { renderFullCharacter, renderSpeechBubble } from './characterRenderer';
import {
  evaluateAerialShotBonus,
  evaluateContextualStrikeModifiers,
  getGrappleHoldAnchor,
  pickContextualGrappleSubAction,
  pickContextualThrowType,
} from './combatMechanics';
import { pickDialogueLine } from './dialogue';
import {
  getActiveEvolutionDef,
  getEvolutionStages,
  getFighterDamageMultiplier,
  getFighterDisplayName,
  getFighterEffectiveSpecials,
  getFighterScaleMultiplier,
  getFighterSpeedMultiplier,
  getNextEvolutionDef,
} from './evolutions';
import { computeMissionStars, loadMissionProgress, MISSIONS, saveMissionProgress } from './missions';
import {
  applyImpulseToFighter,
  ArenaBounds,
  createFighter,
  enterRagdoll,
  getFighterInjuryStage,
  getFighterRadius,
  getInjuryPowerMultiplier,
  getInjurySpeedMultiplier,
  NODE_HAND_R,
  NODE_HEAD,
  NODE_PELVIS,
  resolveFighterBodyCollisions,
  resolveHit,
  stepFighterPhysics,
} from './physics';
import { sound } from './sound';
import { isLowQuality, isPhoneDevice, particleKeepEvery, maxCanvasDpr, maxCanvasPixels, maxCorpses, maxHazards, maxLiveFighters, maxProjectiles, onQualityChange } from './quality';
import { recordCrash } from './crashLog';
import { advanceTeamDeathmatchOnKo, cloneTeamDeathmatchSnapshot, createTeamDeathmatchState, TeamDeathmatchState } from './teamDeathmatch';
import { drawHorrorParticle, drawHorrorProjectile, drawHorrorZone, drawMadnessOverlay } from './horrorVfx';
import { BeatVfx, getChoreography, getChoreographyForSpecial, SpecialBeatSpec } from './specialChoreography';
import { FINISHER_SEQUENCES, PendingFinisherStep, runFinisherStep } from './finishers';
import { playFinaleFx, playImpactFx } from './comboKits';
import { KitHost, moveKitProjectile, runKitBeat, spawnSkyfall, tickChannel, tickKitFighter, tryReflect } from './attackKit';
import { drawKitZone, drawStyledBeam, tickKitZone, triggerKitZone } from './kitZones';
import { runtimeCounters } from './runtimeCounters';
import { closeBeatAtRuntime, isCloseIdentity, isShotSpecial, NATIVE_PROJECTILE_STYLES } from './combatIdentity';
import { chestOf, handPoint, hasLineOfSight, solveAim } from './aim';
import { drawTideWater } from './tideWater';
import { AscHost, drawAscendedAura, drawClashBeam, runAscendedBeat, teleportFighter, tickClashBeam } from './ascendedKit';
import { drawKitParticle, drawKitProjectile, KIT_GROUND_PROJECTILES, KIT_TETHERED_PROJECTILES, skyfallImpact, tickKitProjectile } from './kitProjectiles';
import {
  Afterimage,
  ArchetypeId,
  BloodSplatter,
  Fighter,
  FloatingNumber,
  GamePhase,
  HazardZone,
  HudSnapshot,
  LightBloom,
  LightningBolt,
  Particle,
  Projectile,
  ShockwaveRing,
  SlashEffect,
  SpecialAttackDef,
  SpeechBubble,
  STATUS_EFFECT_LIST,
  STATUS_META,
  StatusEffectType,
  TEAM_META,
  TeamId,
  TeamSummary,
  ToolMode,
} from './types';

interface GroundDecal {
  x: number;
  y: number;
  radius: number;
  color: string;
  alpha: number;
}

interface AmbientEmber {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
}

interface StarburstEffect {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
  rays: number;
  rotation: number;
}

interface LightPillarEffect {
  active: boolean;
  x: number;
  bottomY: number;
  width: number;
  height: number;
  color: string;
  life: number;
  maxLife: number;
}

/** Muzzle speeds of ranged basic shots, px/s. */
const RANGED_SPEED: Partial<Record<Projectile['kind'], number>> = {
  scatter: 900, rifle_round: 1000, bullet: 900, bolt: 780, arrow: 700, wind_bolt: 780, ice_lance: 640, fireball: 560,
  soul_skull: 560, spark_orb: 560, purple_orb: 560, green_orb: 560, shadow_ball: 560, force_ball: 540, acid_orb: 500,
  acid_flask: 480, sand_grenade: 480, soul_wisp: 400, pebble: 600, slime_glob: 480, venom_glob: 560, web_net: 580,
  spore_pod: 450, eyebeam_bolt: 780, boulder: 520, feather_dart: 740, razor_glaive: 680, spirit_slash: 720, shuriken: 760,
};
/** Ranged basics thrown in an arc. */
const LOBBED_KINDS: ReadonlySet<Projectile['kind']> = new Set<Projectile['kind']>(['acid_flask', 'sand_grenade', 'slime_glob', 'spore_pod', 'boulder']);

export class SandboxEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private backdropCache: HTMLCanvasElement | null = null;
  private backdropCacheKey = '';
  private bgImage: HTMLImageElement | null = null;
  private bgLoaded = false;
  private specialChargeBoost = new Map<number, number>();

  public phase: GamePhase = 'title';
  public simPaused = false;
  public timeScale = 1.0;
  public matchMode = false;
  public ffaMode = false;
  public goreEnabled = true;
  public speechEnabled = true;
  /** Mid-fight evolutions (XP fills, a pillar of light comes down and the fighter evolves). Off by default. */
  public autoEvolve = false;
  public arenaTheme: 'colosseum' | 'studio' = 'studio';
  public winnerTeam: TeamId | null = null;
  public winnerName: string | null = null;
  public totalKills = 0;

  // Fight Missions campaign state
  public activeMissionId: string | null = null;
  public activeMissionTitle: string | null = null;
  public activeMissionObjective: string | null = null;
  private activeMissionFfa = false;
  public missionReinforcementArchetype: ArchetypeId | null = null;
  public missionReinforcementsLeft = 0;
  public missionVictory: boolean | null = null;
  public missionElapsed = 0;
  public missionStars = 0;
  private missionInitialCrimsonHp = 0;
  private lastMissionSquad: ArchetypeId[] | null = null;

  // Boss Battles state (player spawns own team with limits vs empowered bosses)
  public activeBossBattleId: string | null = null;
  public bossBattleTitle: string | null = null;
  public bossBattleDifficulty: string | null = null;
  public bossBattleStarted = false;
  public bossUnitsUsed = 0;
  public bossUnitsMax = 0;
  public bossBudgetSpent = 0;
  public bossBudgetTotal = 0;
  public bossVictory: boolean | null = null;
  private bossInitialCrimsonHp = 0;
  private spawnedBossSquadStack: { fighterId: number; cost: number }[] = [];

  // Team Deathmatch (1-at-a-time 3v3 relay elimination) state
  private teamDeathmatchState: TeamDeathmatchState | null = null;
  private tdmPlayerRoster: ArchetypeId[] = [];
  private tdmEnemyRoster: ArchetypeId[] = [];
  private tdmTransitionDelay = 0;

  // User sandbox tool state
  public selectedTeam: TeamId = 'crimson';
  public selectedArchetype: ArchetypeId = 'ren_aldarae';
  public toolMode: ToolMode = 'spawn';
  public inspectedFighterId: number | null = null;
  public dockCollapsed = false;

  private fighters: Fighter[] = [];
  private projectiles: Projectile[] = [];
  private hazards: HazardZone[] = [];
  private groundDecals: GroundDecal[] = [];
  private bloodDecals: BloodSplatter[] = [];
  private speechBubbles: SpeechBubble[] = [];
  private ambientEmbers: AmbientEmber[] = [];

  // Pooled zero-GC VFX buffers
  private particles: Particle[] = [];
  private particleCursor = 0;
  private slashes: SlashEffect[] = [];
  private slashCursor = 0;
  private rings: ShockwaveRing[] = [];
  private ringCursor = 0;
  private bolts: LightningBolt[] = [];
  private boltCursor = 0;
  private floaters: FloatingNumber[] = [];
  private floaterCursor = 0;
  private blooms: LightBloom[] = [];
  private bloomCursor = 0;
  private afterimages: Afterimage[] = [];
  private afterimageCursor = 0;
  private starbursts: StarburstEffect[] = [];
  private starburstCursor = 0;
  private pillars: LightPillarEffect[] = [];
  private pillarCursor = 0;
  private flashes: { active: boolean; x: number; y: number; color: string; life: number; maxLife: number; scale: number; rot: number }[] = [];
  private flashCursor = 0;

  private nextProjId = 1;
  private nextHazardId = 1;
  private nextBubbleId = 1;
  private breakerActiveIds = new Set<number>();

  // Juice & Timing
  private hitstopTimer = 0;
  /** Simulation clock (seconds of simulated time), used by the AI for reaction delays and rhythms. */
  private simClock = 0;
  private lastHitstopEnd = -1;

  /**
   * Hitstop is global (it pauses every fighter), so keep it short and intentional: capped at 120ms, and
   * a hit landing right after another freeze only gets a fraction, so crowded fights never chain-freeze.
   */
  private addHitstop(seconds: number) {
    if (!Number.isFinite(seconds) || seconds <= 0) return;
    let t = Math.min(0.12, seconds);
    if (this.hitstopTimer > 0 || this.simClock - this.lastHitstopEnd < 0.3) t *= 0.35;
    if (t < 0.012) return;
    this.hitstopTimer = Math.max(this.hitstopTimer, t);
  }
  private cinematicTimer = 0;
  private cinematicMaxTimer = 0.75;
  private cinematicColor = '#ffffff';
  private cinematicFocusX = 0;
  private cinematicFocusY = 0;
  private slowmoTimer = 0;
  private pendingStrikes: { attackerId: number; targetId: number; delay: number; damage: number; kbX: number; kbY: number; rag: number; color: string; range: number }[] = [];
  private cachedAiCmds = new Map<number, AiCommand>();
  private dominoCooldowns = new Map<string, number>();
  private finisherBanner: { text: string; sub: string; color: string; life: number; maxLife: number } | null = null;
  private trauma = 0;
  private finisherQueue: PendingFinisherStep[] = [];
  /** Seconds of eldritch madness screen distortion (chromatic jitter) left. */
  private madnessTimer = 0;
  private reflectingDamage = false;
  private titleTourTime = 0;
  private matchEndDelay = 0;
  private hudSyncTimer = 0;
  private rafId: number | null = null;
  private lastTime = 0;
  private pausedFrameRendered = false;
  private resizeObserver: ResizeObserver | null = null;

  // Pointer interaction
  private pointerX = 0;
  private pointerY = 0;
  private pointerInside = false;
  private grabbedFighterId: number | null = null;
  private grabHistory: { x: number; y: number; t: number }[] = [];

  private onHudUpdate: (snap: HudSnapshot) => void;
  private onPhaseChange: (phase: GamePhase) => void;
  /** Called when the arena loop hits repeated frame errors and stops itself; the UI shows a recover button. */
  public onFault: (() => void) | null = null;
  public faulted = false;
  private lowQuality = false;
  private particleSkip = 0;
  /** Keep one cosmetic particle in N (quality tier; 4 on budget phones). */
  private particleKeep = 1;
  private resizeTimer: ReturnType<typeof setTimeout> | null = null;
  private lastResizeAt = 0;
  private detachListeners: (() => void)[] = [];

  constructor(
    canvas: HTMLCanvasElement,
    onHudUpdate: (snap: HudSnapshot) => void,
    onPhaseChange: (phase: GamePhase) => void
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.onHudUpdate = onHudUpdate;
    this.onPhaseChange = onPhaseChange;

    this.attachContextLossHandlers();
    this.applyQuality();
    this.detachListeners.push(onQualityChange(() => this.applyQuality()));
    this.initPools();
    this.initAmbientEmbers();
    if (!this.lowQuality) this.loadBackgroundArt();
    this.handleResize();

    this.resizeObserver = new ResizeObserver(() => this.scheduleResize());
    if (canvas.parentElement) {
      this.resizeObserver.observe(canvas.parentElement);
    }

    // Seed an epic live showcase skirmish in the title backdrop
    this.seedDemoShowcase();
  }

  /** Apply the device quality tier: canvas density, blur shadows, particle density, photo backdrop. */
  private applyQuality() {
    this.lowQuality = isLowQuality();
    this.particleKeep = particleKeepEvery();
    this.installShadowGuard();
    if (!this.lowQuality && !this.bgImage) this.loadBackgroundArt();
    if (this.lowQuality && this.bgImage) {
      // Release the decoded photo backdrop on low-end devices
      this.bgImage.src = '';
      this.bgImage = null;
      this.bgLoaded = false;
    }
    this.dpr = -1; // force a resize with the new density cap
    this.backdropCacheKey = '';
    if (this.canvas.parentElement) this.handleResize();
  }

  private shadowGuardInstalled = false;
  /** Canvas blur shadows are the most expensive draw op on phones; the low tier turns every one into a no-op. */
  private installShadowGuard() {
    if (this.shadowGuardInstalled) return;
    const ctx = this.ctx as CanvasRenderingContext2D;
    const proto = Object.getPrototypeOf(ctx);
    const desc = proto ? Object.getOwnPropertyDescriptor(proto, 'shadowBlur') : undefined;
    if (!desc || typeof desc.set !== 'function' || typeof desc.get !== 'function') return;
    const engine = this;
    try {
      Object.defineProperty(ctx, 'shadowBlur', {
        configurable: true,
        get() {
          return desc.get!.call(this);
        },
        set(v: number) {
          desc.set!.call(this, engine.lowQuality || !Number.isFinite(v) ? 0 : v);
        },
      });
      // CSS filters (blur, drop-shadow) are as costly as blur shadows on weak mobile GPUs: no-op them on low too
      const fdesc = proto ? Object.getOwnPropertyDescriptor(proto, 'filter') : undefined;
      if (fdesc && typeof fdesc.set === 'function' && typeof fdesc.get === 'function') {
        Object.defineProperty(ctx, 'filter', {
          configurable: true,
          get() {
            return fdesc.get!.call(this);
          },
          set(v: string) {
            fdesc.set!.call(this, engine.lowQuality ? 'none' : v);
          },
        });
      }
      this.shadowGuardInstalled = true;
    } catch {
      /* some contexts are non-extensible; shadows then stay as drawn */
    }
  }

  /** Coalesce resize bursts (mobile URL bar slide, rotation) so the canvas is reallocated at most every 150ms. */
  private scheduleResize() {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastResizeAt > 150 && this.resizeTimer === null) {
      this.lastResizeAt = now;
      this.handleResize();
      return;
    }
    if (this.resizeTimer !== null) clearTimeout(this.resizeTimer);
    this.resizeTimer = setTimeout(() => {
      this.resizeTimer = null;
      this.lastResizeAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
      this.handleResize();
    }, 160);
  }

  /** Restart the arena after the loop stopped itself on repeated errors. */
  public recoverFromFault() {
    this.faulted = false;
    this.frameErrorCount = 0;
    try {
      for (let i = 0; i < 64; i++) this.ctx.restore();
      this.resetContextState();
      this.clearArena();
      this.sanitizeWorld();
    } catch (err) {
      console.error('Arena recover failed:', err);
    }
    this.backdropCacheKey = '';
    this.pausedFrameRendered = false;
    this.wakeLoop();
  }

  private loadBackgroundArt() {
    if (typeof Image === 'undefined') return;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      this.bgLoaded = true;
      this.backdropCacheKey = '';
      this.wakeLoop();
    };
    img.src = `${(import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/'}src/assets/images/grand_battleground_arena_1797120338052.jpg`;
    this.bgImage = img;
  }

  private initPools() {
    this.flashes = Array.from({ length: 48 }, () => ({ active: false, x: 0, y: 0, color: '#fff', life: 0, maxLife: 0.12, scale: 1, rot: 0 }));
    this.particles = Array.from({ length: 620 }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 2,
      color: '#fff',
      alpha: 1,
      life: 0,
      maxLife: 1,
      gravity: 0,
      drag: 0.98,
      kind: 'spark',
      angle: 0,
      spin: 0,
    }));

    this.slashes = Array.from({ length: 72 }, () => ({
      active: false,
      x: 0,
      y: 0,
      radius: 40,
      startAngle: 0,
      endAngle: 1,
      color: '#fff',
      life: 0,
      maxLife: 0.2,
      thickness: 8,
      facing: 1,
    }));

    this.rings = Array.from({ length: 52 }, () => ({
      active: false,
      x: 0,
      y: 0,
      radius: 10,
      maxRadius: 100,
      color: '#fff',
      life: 0,
      maxLife: 0.35,
      width: 4,
    }));

    this.bolts = Array.from({ length: 34 }, () => ({
      active: false,
      points: [],
      color: '#60a5fa',
      life: 0,
      maxLife: 0.16,
      width: 3,
    }));

    this.floaters = Array.from({ length: 84 }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: -50,
      text: '',
      color: '#fff',
      scale: 1,
      life: 0,
      maxLife: 0.75,
    }));

    this.blooms = Array.from({ length: 44 }, () => ({
      active: false,
      x: 0,
      y: 0,
      radius: 80,
      color: '#fbbf24',
      life: 0,
      maxLife: 0.25,
      intensity: 0.7,
    }));

    this.afterimages = Array.from({ length: 64 }, () => ({
      active: false,
      points: [],
      color: '#38bdf8',
      life: 0,
      maxLife: 0.26,
      scale: 1,
    }));

    this.starbursts = Array.from({ length: 42 }, () => ({
      active: false,
      x: 0,
      y: 0,
      radius: 90,
      color: '#fef08a',
      life: 0,
      maxLife: 0.22,
      rays: 10,
      rotation: 0,
    }));

    this.pillars = Array.from({ length: 16 }, () => ({
      active: false,
      x: 0,
      bottomY: 600,
      width: 68,
      height: 520,
      color: '#38bdf8',
      life: 0,
      maxLife: 0.48,
    }));
  }

  private initAmbientEmbers() {
    this.ambientEmbers = Array.from({ length: 42 }, () => ({
      x: Math.random() * 1440,
      y: Math.random() * 900,
      vx: (Math.random() - 0.5) * 18,
      vy: -12 - Math.random() * 24,
      size: 1 + Math.random() * 2.2,
      alpha: 0.18 + Math.random() * 0.45,
    }));
  }

  public setDockCollapsed(collapsed: boolean) {
    if (this.dockCollapsed === collapsed) return;
    this.dockCollapsed = collapsed;
    this.backdropCacheKey = '';
    this.pausedFrameRendered = false;
    this.wakeLoop();
  }

  public getViewScale(): number {
    const scaleW = this.width < 760 ? this.width / 740 : 1;
    const scaleH = this.height < 580 ? this.height / 580 : 1;
    return Math.max(0.48, Math.min(1, scaleW, scaleH));
  }

  public getBounds(): ArenaBounds {
    const s = this.getViewScale();
    const worldW = this.width / s;
    const worldH = this.height / s;
    const isNarrow = this.width < 640;
    const isShortLandscape = !isNarrow && this.height < 560;
    const padX = isNarrow ? 12 : isShortLandscape ? 20 : 44;

    const hasBanner =
      this.activeMissionId !== null ||
      this.activeBossBattleId !== null ||
      this.teamDeathmatchState !== null;
    // The playing HUD is a single compact pill (top-left); keep only a slim strip clear above the arena
    const topReserve = this.phase === 'playing' ? (hasBanner ? (isNarrow ? 104 : 84) : 50) : 52;

    const bottomDockReserve = this.phase === 'playing' ? (isNarrow ? 18 : 26) : 36;

    return {
      left: padX,
      right: Math.max(padX + 260, worldW - padX),
      top: topReserve / s,
      floorY: Math.max((topReserve + 180) / s, worldH - bottomDockReserve / s),
    };
  }

  public handleResize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const newW = Math.max(320, Math.floor(rect.width));
    const newH = Math.max(240, Math.floor(rect.height));
    let newDpr = Math.min(window.devicePixelRatio || 1, maxCanvasDpr());
    const pxCap = maxCanvasPixels();
    if (newW * newH * newDpr * newDpr > pxCap) newDpr = Math.max(0.6, Math.sqrt(pxCap / (newW * newH)));
    newDpr = Math.round(newDpr * 100) / 100;
    if (newW === this.width && newH === this.height && newDpr === this.dpr) return;

    this.width = newW;
    this.height = newH;
    this.dpr = newDpr;

    this.canvas.width = Math.min(4096, Math.floor(this.width * this.dpr));
    this.canvas.height = Math.min(4096, Math.floor(this.height * this.dpr));
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.backdropCacheKey = '';
    this.pausedFrameRendered = false;
    this.wakeLoop();
  }

  public modalSuspended = false;

  public setSimPaused(paused: boolean) {
    this.simPaused = paused;
    this.pausedFrameRendered = false;
    this.wakeLoop();
  }

  public setModalSuspended(suspended: boolean) {
    this.modalSuspended = suspended;
    this.pausedFrameRendered = false;
    if (!suspended) {
      this.wakeLoop();
    }
  }

  public wakeLoop() {
    this.pausedFrameRendered = false;
    if (this.rafId === null) {
      this.startLoop();
    }
  }

  public startLoop() {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    const tick = (now: number) => {
      try {
        const rawDt = Math.max(0.001, (now - this.lastTime) / 1000);
        this.lastTime = now;
        const dt = Math.min(rawDt, 0.05);
        const isIdlePaused =
          this.modalSuspended ||
          this.phase === 'paused' ||
          (this.simPaused && this.phase === 'playing' && this.grabbedFighterId === null);
        if (isIdlePaused && this.pausedFrameRendered) {
          this.rafId = null;
          return;
        }
        if (!this.modalSuspended) {
          this.update(dt);
          this.sanitizeWorld();
        }
        this.render();
        this.frameErrorCount = 0;
        this.pausedFrameRendered = isIdlePaused;
      } catch (err) {
        this.frameErrorCount++;
        if (this.frameErrorCount <= 5) console.error('Arena frame error:', err);
        if (this.frameErrorCount === 1) recordCrash('frame-error', err);
        if (this.frameErrorCount > 90) {
          // Persistent failure: stop the loop and let the UI offer a recover button (never auto-reload the page)
          this.faulted = true;
          this.rafId = null;
          recordCrash('arena-fault', `Arena loop stopped after repeated frame errors: ${(err as Error)?.message ?? err}`, (err as Error)?.stack);
          try {
            this.onFault?.();
          } catch {
            /* UI callback must not throw into the loop */
          }
          return;
        }
        // Unwind any save() left open by the failed frame so transforms/alpha/compositing
        // cannot compound frame after frame (the cause of the white-out / black-out screens).
        for (let i = 0; i < 64; i++) this.ctx.restore();
        this.resetContextState();
        this.sanitizeWorld();
        this.backdropCacheKey = '';
      }
      this.rafId = requestAnimationFrame(tick);
    };
    if (this.faulted) return;
    this.rafId = requestAnimationFrame(tick);
  }

  private frameErrorCount = 0;

  /** Restore the 2D context to a clean known state (identity transform, opaque, normal blending). */
  private resetContextState() {
    const ctx = this.ctx;
    if (typeof ctx.setTransform === 'function') ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    if ('filter' in ctx) (ctx as CanvasRenderingContext2D & { filter: string }).filter = 'none';
    ctx.lineWidth = 1;
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);
  }

  /** Remove anything whose physics went non-finite (NaN/Infinity), which otherwise blanks the whole canvas. */
  private sanitizeWorld() {
    const ok = (n: number) => Number.isFinite(n);
    const before = this.fighters.length;
    // In-place compaction: this runs every frame, so it must not allocate a new array or closures
    let w = 0;
    for (let i = 0; i < before; i++) {
      const f = this.fighters[i];
      let good = ok(f.x) && ok(f.y) && ok(f.vx) && ok(f.vy) && ok(f.hp);
      if (good) {
        for (let k = 0; k < f.nodes.length; k++) {
          const n = f.nodes[k];
          if (!ok(n.x) || !ok(n.y) || !ok(n.oldX) || !ok(n.oldY)) {
            good = false;
            break;
          }
        }
      }
      if (!good) continue;
      for (let k = 0; k < f.capeNodes.length; k++) {
        const c = f.capeNodes[k];
        if (!ok(c.x) || !ok(c.y)) {
          c.x = f.x; c.y = f.y; c.oldX = f.x; c.oldY = f.y;
        }
      }
      for (let k = 0; k < f.weaponTrail.length; k++) {
        const p = f.weaponTrail[k];
        if (!ok(p.x) || !ok(p.y)) {
          f.weaponTrail.length = 0;
          break;
        }
      }
      this.fighters[w++] = f;
    }
    this.fighters.length = w;
    if (this.fighters.length !== before) {
      console.warn(`Removed ${before - this.fighters.length} fighter(s) with corrupted physics`);
      this.pausedFrameRendered = false;
    }
    if (!ok(this.trauma)) this.trauma = 0;
    if (!ok(this.madnessTimer)) this.madnessTimer = 0;
    if (!ok(this.cinematicFocusX) || !ok(this.cinematicFocusY)) {
      this.cinematicFocusX = 0;
      this.cinematicFocusY = 0;
      this.cinematicTimer = 0;
    }
    if (!ok(this.cinematicTimer)) this.cinematicTimer = 0;
    if (!ok(this.slowmoTimer)) this.slowmoTimer = 0;
  }

  private attachContextLossHandlers() {
    if (typeof this.canvas.addEventListener !== 'function') return;
    const onLost = (e: Event) => {
      e.preventDefault();
      recordCrash('context-lost', 'Canvas context lost (GPU memory pressure or driver reset)');
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    };
    const onRestored = () => {
      this.backdropCacheKey = '';
      this.pausedFrameRendered = false;
      this.resetContextState();
      this.wakeLoop();
    };
    this.canvas.addEventListener('contextlost', onLost);
    this.canvas.addEventListener('contextrestored', onRestored);
    this.detachListeners.push(() => {
      this.canvas.removeEventListener?.('contextlost', onLost);
      this.canvas.removeEventListener?.('contextrestored', onRestored);
    });
    if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        this.lastTime = performance.now();
        this.backdropCacheKey = '';
        this.pausedFrameRendered = false;
        this.wakeLoop();
      } else if (this.rafId !== null) {
        // Hidden tab: stop drawing entirely so background tabs hold no GPU work
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    this.detachListeners.push(() => document.removeEventListener('visibilitychange', onVisibility));
  }

  public destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.resizeObserver?.disconnect();
    if (this.resizeTimer !== null) clearTimeout(this.resizeTimer);
    this.resizeTimer = null;
    for (const off of this.detachListeners) off();
    this.detachListeners = [];
    this.onFault = null;
  }

  public setPhase(phase: GamePhase) {
    this.phase = phase;
    document.body.dataset.state = phase;
    this.onPhaseChange(phase);
    this.wakeLoop();
    this.emitHud();
  }

  public setArenaTheme(theme: 'colosseum' | 'studio') {
    if (this.arenaTheme === theme) return;
    this.arenaTheme = theme;
    this.backdropCacheKey = '';
    this.pausedFrameRendered = false;
    this.wakeLoop();
    this.emitHud();
  }

  public enterArena(preset: 'duel' | 'skirmish' | 'empty' = 'skirmish', fromUserGesture = true) {
    if (fromUserGesture) sound.unlock();
    this.simPaused = false;
    this.winnerTeam = null;
    this.winnerName = null;
    this.matchEndDelay = 0;
    this.matchMode = false;
    this.ffaMode = false;
    this.setPhase('playing');
    if (preset === 'empty') {
      this.clearArena();
    } else if (preset === 'duel') {
      this.loadPreset('duel', false);
    } else {
      this.loadPreset('clash', false);
    }
  }

  public seedDemoShowcase() {
    this.clearArena();
    const b = this.getBounds();
    const mid = (b.left + b.right) * 0.5;
    const xScale = Math.min(1, (b.right - b.left) / 960);
    this.spawnFighter('ren_aldarae', 'crimson', mid - 220 * xScale, b.floorY - 80, 1);
    this.spawnFighter('aurel_vane', 'crimson', mid - 330 * xScale, b.floorY - 80, 1);
    this.spawnFighter('nyx_calloran', 'azure', mid + 210 * xScale, b.floorY - 80, -1);
    this.spawnFighter('sicklefang_raptor', 'azure', mid + 320 * xScale, b.floorY - 80, -1);
  }

  public clearMissionState() {
    this.activeMissionId = null;
    this.activeMissionTitle = null;
    this.activeMissionObjective = null;
    this.activeMissionFfa = false;
    this.missionReinforcementArchetype = null;
    this.missionReinforcementsLeft = 0;
    this.missionVictory = null;
    this.missionElapsed = 0;
    this.missionStars = 0;
    this.missionInitialCrimsonHp = 0;
    this.lastMissionSquad = null;
    this.clearBossBattleState();
    this.clearTeamDeathmatchState();
  }

  public clearTeamDeathmatchState() {
    this.teamDeathmatchState = null;
    this.tdmTransitionDelay = 0;
  }

  public get isTeamDeathmatchActive(): boolean {
    return this.teamDeathmatchState !== null;
  }

  public startTeamDeathmatch(
    playerRoster: ArchetypeId[],
    enemyRoster: ArchetypeId[],
    fromUserGesture = true
  ) {
    const pCopy = playerRoster.slice(0, 3);
    const eCopy = enemyRoster.slice(0, 3);
    if (pCopy.length === 0 || eCopy.length === 0) return;
    if (fromUserGesture) sound.unlock();

    this.clearArena();
    this.tdmPlayerRoster = pCopy;
    this.tdmEnemyRoster = eCopy;
    this.teamDeathmatchState = createTeamDeathmatchState(pCopy, eCopy);
    this.tdmTransitionDelay = 0;

    this.simPaused = false;
    this.matchMode = true;
    this.ffaMode = false;
    this.selectedTeam = 'crimson';
    this.selectedArchetype = pCopy[0];
    this.toolMode = 'spawn';
    this.setPhase('playing');

    const b = this.getBounds();
    const span = b.right - b.left;
    const y = b.floorY - 90;
    const pX = b.left + Math.max(120, span * 0.26);
    const eX = b.right - Math.max(120, span * 0.26);

    const pFighter = this.spawnFighter(pCopy[0], 'crimson', pX, y, 1);
    const eFighter = this.spawnFighter(eCopy[0], 'azure', eX, y, -1);

    const pSlot = this.teamDeathmatchState.playerTeam[0];
    pSlot.fighterId = pFighter.id;
    pSlot.maxHp = pFighter.maxHp;
    pSlot.hp = pFighter.hp;

    const eSlot = this.teamDeathmatchState.enemyTeam[0];
    eSlot.fighterId = eFighter.id;
    eSlot.maxHp = eFighter.maxHp;
    eSlot.hp = eFighter.hp;

    this.spawnRing(pFighter.x, pFighter.y - 16, 95, TEAM_META.crimson.color, 0.38, 4.5);
    this.spawnRing(eFighter.x, eFighter.y - 16, 95, TEAM_META.azure.color, 0.38, 4.5);
    this.spawnBloom(pFighter.x, pFighter.y - 20, 120, TEAM_META.crimson.color, 0.32, 0.75);
    this.spawnBloom(eFighter.x, eFighter.y - 20, 120, TEAM_META.azure.color, 0.32, 0.75);
    this.finisherBanner = {
      text: 'TEAM DEATHMATCH · ROUND 1',
      sub: `${ARCHETYPES[pCopy[0]].name} vs ${ARCHETYPES[eCopy[0]].name}`,
      color: '#fbbf24',
      life: 0,
      maxLife: 2.0,
    };
    sound.playBreakerBlow();
    this.pausedFrameRendered = false;
    this.wakeLoop();
    this.emitHud();
  }

  public restartTeamDeathmatch() {
    if (this.tdmPlayerRoster.length === 0 || this.tdmEnemyRoster.length === 0) return;
    this.startTeamDeathmatch(this.tdmPlayerRoster, this.tdmEnemyRoster, true);
  }

  public clearBossBattleState() {
    this.activeBossBattleId = null;
    this.bossBattleTitle = null;
    this.bossBattleDifficulty = null;
    this.bossBattleStarted = false;
    this.bossUnitsUsed = 0;
    this.bossUnitsMax = 0;
    this.bossBudgetSpent = 0;
    this.bossBudgetTotal = 0;
    this.bossVictory = null;
    this.bossInitialCrimsonHp = 0;
    this.spawnedBossSquadStack = [];
  }

  public startBossBattle(bossBattleId: string, fromUserGesture = true) {
    const def = BOSS_BATTLES.find((b) => b.id === bossBattleId);
    if (!def) return;
    if (fromUserGesture) sound.unlock();

    this.clearArena();
    this.simPaused = true;
    this.matchMode = true;
    this.ffaMode = false;
    this.activeBossBattleId = def.id;
    this.bossBattleTitle = def.title;
    this.bossBattleDifficulty = def.difficulty;
    this.bossBattleStarted = false;
    this.bossUnitsUsed = 0;
    this.bossUnitsMax = def.maxUnits;
    this.bossBudgetSpent = 0;
    this.bossBudgetTotal = def.budget;
    this.bossVictory = null;
    this.bossInitialCrimsonHp = 0;
    this.missionElapsed = 0;
    this.missionStars = 0;
    this.spawnedBossSquadStack = [];

    this.selectedTeam = 'crimson';
    this.toolMode = 'spawn';
    this.setPhase('playing');

    const b = this.getBounds();
    const mid = (b.left + b.right) * 0.5;
    const xScale = Math.min(1, (b.right - b.left) / 980);
    const y = b.floorY - 90;

    for (const spec of def.bosses) {
      const f = this.spawnFighter(spec.archetypeId, spec.team, mid + spec.offsetX * xScale, y, -1);
      f.isBoss = spec.isBoss;
      f.damageMultiplier = spec.damageMultiplier;
      f.maxHp = Math.round(f.maxHp * spec.hpMultiplier);
      f.hp = f.maxHp;
      f.displayHp = f.maxHp;
      if (spec.isBoss) {
        f.guardMeter = 100;
      }
    }

    this.pausedFrameRendered = false;
    this.wakeLoop();
    this.emitHud();
  }

  public beginBossFight() {
    if (!this.activeBossBattleId) return;
    const crimsonAlive = this.fighters.filter((f) => f.team === 'crimson' && f.action !== 'dead').length;
    if (crimsonAlive === 0) {
      const b = this.getBounds();
      this.spawnFloater((b.left + b.right) * 0.35, b.floorY - 120, 'SPAWN YOUR TEAM FIRST!', '#fbbf24', 1.1);
      this.pausedFrameRendered = false;
      this.wakeLoop();
      return;
    }
    this.bossBattleStarted = true;
    this.simPaused = false;
    sound.playBreakerBlow();
    this.pausedFrameRendered = false;
    this.wakeLoop();
    this.emitHud();
  }

  public refundLastBossUnit() {
    if (!this.activeBossBattleId || this.bossBattleStarted) return;
    const last = this.spawnedBossSquadStack.pop();
    if (!last) return;
    const idx = this.fighters.findIndex((f) => f.id === last.fighterId);
    if (idx !== -1) {
      const removed = this.fighters[idx];
      this.bossInitialCrimsonHp = Math.max(0, this.bossInitialCrimsonHp - removed.maxHp);
      this.fighters.splice(idx, 1);
    }
    this.bossUnitsUsed = Math.max(0, this.bossUnitsUsed - 1);
    this.bossBudgetSpent = Math.max(0, this.bossBudgetSpent - last.cost);
    this.pausedFrameRendered = false;
    this.wakeLoop();
    this.emitHud();
  }

  public clearBossTeam() {
    if (!this.activeBossBattleId || this.bossBattleStarted) return;
    this.fighters = this.fighters.filter((f) => f.team !== 'crimson');
    this.spawnedBossSquadStack = [];
    this.bossUnitsUsed = 0;
    this.bossBudgetSpent = 0;
    this.bossInitialCrimsonHp = 0;
    this.pausedFrameRendered = false;
    this.wakeLoop();
    this.emitHud();
  }

  public startMission(missionId: string, fromUserGesture = true, customSquad?: ArchetypeId[]) {
    const mission = MISSIONS.find((m) => m.id === missionId);
    if (!mission) return;
    if (fromUserGesture) sound.unlock();

    const squadToDeploy =
      customSquad && customSquad.length > 0
        ? [...customSquad]
        : this.activeMissionId === missionId && this.lastMissionSquad && this.lastMissionSquad.length > 0
          ? [...this.lastMissionSquad]
          : null;

    this.clearArena();
    this.lastMissionSquad = squadToDeploy;
    this.simPaused = false;
    this.matchMode = true;
    this.ffaMode = !!mission.ffa;
    this.activeMissionId = mission.id;
    this.activeMissionTitle = mission.title;
    this.activeMissionObjective = mission.objective;
    this.activeMissionFfa = !!mission.ffa;
    this.missionReinforcementArchetype = mission.reinforcementArchetype;
    this.missionReinforcementsLeft = squadToDeploy ? 0 : mission.reinforcements;
    this.missionVictory = null;
    this.missionElapsed = 0;
    this.missionStars = 0;

    this.selectedTeam = 'crimson';
    this.selectedArchetype = squadToDeploy ? squadToDeploy[0] : mission.reinforcementArchetype;
    this.toolMode = 'spawn';
    this.setPhase('playing');

    const b = this.getBounds();
    const mid = (b.left + b.right) * 0.5;
    const xScale = Math.min(1, (b.right - b.left) / 980);
    const y = b.floorY - 90;
    let initialCrimsonHp = 0;

    if (squadToDeploy) {
      const span = Math.min(340, Math.max(120, (b.right - b.left) * 0.34));
      const stepX = squadToDeploy.length > 1 ? span / (squadToDeploy.length - 1) : 0;
      for (let i = 0; i < squadToDeploy.length; i++) {
        const spawnX = mid - 130 * xScale - i * Math.min(68, stepX);
        const f = this.spawnFighter(squadToDeploy[i], 'crimson', spawnX, y - (i % 2) * 14, 1);
        initialCrimsonHp += f.maxHp;
      }
      for (const u of mission.units) {
        if (u.team === 'crimson') continue;
        const facing: 1 | -1 = u.offsetX < 0 ? 1 : -1;
        const offset = Math.max(85, Math.abs(u.offsetX)) * xScale * (u.offsetX < 0 ? -1 : 1);
        const f = this.spawnFighter(u.archetypeId, u.team, mid + Math.abs(offset), y, facing);
        if (u.hpMultiplier && u.hpMultiplier !== 1) {
          f.maxHp = Math.round(f.maxHp * u.hpMultiplier);
          f.hp = f.maxHp;
          f.displayHp = f.maxHp;
        }
      }
    } else {
      for (const u of mission.units) {
        const facing: 1 | -1 = u.offsetX < 0 ? 1 : -1;
        const f = this.spawnFighter(u.archetypeId, u.team, mid + u.offsetX * xScale, y, facing);
        if (u.hpMultiplier && u.hpMultiplier !== 1) {
          f.maxHp = Math.round(f.maxHp * u.hpMultiplier);
          f.hp = f.maxHp;
          f.displayHp = f.maxHp;
        }
        if (u.team === 'crimson') {
          initialCrimsonHp += f.maxHp;
        }
      }
    }

    this.missionInitialCrimsonHp = Math.max(1, initialCrimsonHp);
    this.emitHud();
  }

  public loadPreset(
    preset:
      | 'duel'
      | 'clash'
      | 'legends_5v5'
      | 'shadow_court'
      | 'nightmare_legion'
      | 'chaos'
      | 'ffa_brawl'
      | 'titan_raid'
      | 'champion_uprising'
      | 'creature_horde'
      | 'boss_creatures',
    enableMatchMode = this.matchMode
  ) {
    this.clearArena();
    this.winnerTeam = null;
    this.winnerName = null;
    this.matchEndDelay = 0;
    this.matchMode = enableMatchMode;
    this.ffaMode = preset === 'ffa_brawl';
    const b = this.getBounds();
    const mid = (b.left + b.right) * 0.5;
    const xScale = Math.min(1, (b.right - b.left) / 980);
    const y = b.floorY - 90;
    const line = (ids: ArchetypeId[], team: TeamId, side: 1 | -1, start = 150, gap = 80) => {
      ids.forEach((id, i) => this.spawnFighter(id, team, mid - side * (start + i * gap) * xScale, y, side));
    };

    if (preset === 'duel') {
      line(['ren_aldarae'], 'crimson', 1, 200);
      line(['nyx_calloran'], 'azure', -1, 200);
    } else if (preset === 'clash') {
      line(['gorrin_vale', 'aurel_vane', 'ryota_hanabira'], 'crimson', 1, 190, 85);
      line(['solenne_arc', 'imani_okafor', 'yuna_hollowell'], 'azure', -1, 190, 85);
    } else if (preset === 'legends_5v5') {
      line(['ren_aldarae', 'kestrel_morrow', 'talin_frost', 'zahra_kade', 'mireya_quell'], 'crimson', 1, 135, 75);
      line(['nyx_calloran', 'ashra_veil', 'caspian_rook', 'doran_kesh', 'vessa_thorne'], 'azure', -1, 135, 75);
    } else if (preset === 'shadow_court') {
      line(['nyx_calloran', 'shiori_kagenui', 'calen_vey'], 'crimson', 1, 170, 90);
      line(['nyarlathotep', 'somnus', 'grinmaw'], 'amber', -1, 170, 90);
    } else if (preset === 'chaos' || preset === 'ffa_brawl') {
      this.spawnFighter('tomo_brask', 'crimson', b.left + 130 * xScale, y, 1);
      this.spawnFighter('pip_sprocket', 'crimson', b.left + 210 * xScale, y, 1);
      this.spawnFighter('vessa_thorne', 'azure', mid - 120 * xScale, y, 1);
      this.spawnFighter('yuna_hollowell', 'azure', mid - 200 * xScale, y, 1);
      this.spawnFighter('valak', 'emerald', mid + 120 * xScale, y, -1);
      this.spawnFighter('myx_4', 'emerald', mid + 200 * xScale, y, -1);
      this.spawnFighter('brakka_orr', 'amber', b.right - 130 * xScale, y, -1);
      this.spawnFighter('zuri_en', 'amber', b.right - 210 * xScale, y, -1);
    } else if (preset === 'titan_raid') {
      const boss = this.spawnFighter('gravejaw_tyrant', 'amber', mid + 220 * xScale, y - 30, -1);
      boss.maxHp = Math.round(boss.maxHp * 1.2);
      boss.hp = boss.maxHp;
      boss.displayHp = boss.maxHp;
      line(['vessa_thorne', 'aurel_vane', 'ryota_hanabira', 'talin_frost'], 'crimson', 1, 160, 74);
    } else if (preset === 'champion_uprising') {
      line(['ren_aldarae', 'kestrel_morrow', 'gorrin_vale', 'yuna_hollowell'], 'crimson', 1, 150, 75);
      const boss = this.spawnFighter('vael_oruun', 'azure', mid + 220 * xScale, y - 20, -1);
      boss.maxHp = Math.round(boss.maxHp * 1.3);
      boss.hp = boss.maxHp;
      boss.displayHp = boss.maxHp;
    } else if (preset === 'creature_horde') {
      line(['vessa_thorne', 'gorrin_vale', 'yuna_hollowell'], 'azure', 1, 160, 90);
      line(['trihorn_charger', 'sicklefang_raptor', 'sicklefang_raptor', 'sicklefang_raptor', 'crestwing_pterosaur'], 'emerald', -1, 140, 70);
    } else if (preset === 'boss_creatures') {
      this.spawnFighter('gravejaw_tyrant', 'emerald', mid - 260 * xScale, y - 20, 1);
      this.spawnFighter('deepgrasp_squid', 'azure', mid - 140 * xScale, y - 10, 1);
      this.spawnFighter('tidewyrm_mosasaur', 'crimson', mid + 150 * xScale, y - 10, -1);
      this.spawnFighter('bog_mother', 'amber', mid + 270 * xScale, y - 20, -1);
    } else if (preset === 'nightmare_legion') {
      line(['faceless_stalker', 'umbral_wraith', 'pale_crawler', 'the_shrieker'], 'crimson', 1, 140, 85);
      line(['oryx_ten', 'zuri_en', 'tala_voss', 'solenne_arc'], 'azure', -1, 140, 85);
    }
    this.emitHud();
  }

  public clearArena() {
    this.finisherQueue = [];
    this.pendingStrikes = [];
    this.cachedAiCmds.clear();
    this.dominoCooldowns.clear();
    this.fighters = [];
    this.projectiles = [];
    this.hazards = [];
    this.groundDecals = [];
    this.bloodDecals = [];
    this.speechBubbles = [];
    for (const p of this.particles) p.active = false;
    for (const s of this.slashes) s.active = false;
    for (const r of this.rings) r.active = false;
    for (const b of this.bolts) b.active = false;
    for (const f of this.floaters) f.active = false;
    for (const bl of this.blooms) bl.active = false;
    for (const a of this.afterimages) a.active = false;
    for (const sb of this.starbursts) sb.active = false;
    for (const pl of this.pillars) pl.active = false;
    for (const fl of this.flashes) fl.active = false;
    this.inspectedFighterId = null;
    this.grabbedFighterId = null;
    this.winnerTeam = null;
    this.winnerName = null;
    this.totalKills = 0;
    this.matchEndDelay = 0;
    this.clearMissionState();
    this.pausedFrameRendered = false;
    this.wakeLoop();
    this.emitHud();
  }

  /** Shown by the UI as a short toast (spawn cap reached and similar notices). */
  public onNotice: ((text: string) => void) | null = null;

  /** Sandbox spawn from the player's tap, respecting the per-device cap on live fighters. */
  /** Live bodies counted against the cap: creatures count, swarm critters take half a slot. */
  public liveCapLoad(): number {
    let load = 0;
    for (const f of this.fighters) if (f.action !== 'dead') load += ARCHETYPES[f.archetypeId].capWeight ?? 1;
    return load;
  }

  public userSpawnAt(x: number, y: number): boolean {
    const cap = maxLiveFighters();
    const alive = this.liveCapLoad();
    const weight = ARCHETYPES[this.selectedArchetype]?.capWeight ?? 1;
    if (alive + weight > cap + 1e-6) {
      this.spawnFloater(x, y - 24, `MAX ${cap} FIGHTERS`, '#f87171', 0.95);
      try {
        this.onNotice?.(
          isPhoneDevice()
            ? `Phones are limited to ${cap} fighters at once so the game doesn't run out of memory.`
            : `The arena holds up to ${cap} fighters at once.`
        );
      } catch {
        /* UI callback must not throw into the engine */
      }
      this.wakeLoop();
      return false;
    }
    this.spawnFighter(this.selectedArchetype, this.selectedTeam, x, y);
    return true;
  }

  /** A compact copy of the sandbox lineup (who, team, where), saved so a killed tab can restore its arena. */
  public getArenaSnapshot(): { fighters: { a: ArchetypeId; team: TeamId; x: number }[]; ffa: boolean; match: boolean } | null {
    if (this.phase !== 'playing' && this.phase !== 'paused') return null;
    if (this.activeMissionId !== null || this.activeBossBattleId !== null || this.teamDeathmatchState !== null) return null;
    const fighters = this.fighters.filter((f) => f.action !== 'dead').slice(0, 40).map((f) => ({ a: f.archetypeId, team: f.team, x: Math.round(f.x) }));
    if (!fighters.length) return null;
    return { fighters, ffa: this.ffaMode, match: this.matchMode };
  }

  public restoreArenaSnapshot(snap: { fighters: { a: ArchetypeId; team: TeamId; x: number }[]; ffa?: boolean; match?: boolean }) {
    this.enterArena('empty');
    const b = this.getBounds();
    const cap = maxLiveFighters();
    let load = 0;
    snap.fighters.forEach((f) => {
      if (!ARCHETYPES[f.a]) return;
      const w = ARCHETYPES[f.a].capWeight ?? 1;
      if (load + w > cap + 1e-6) return;
      load += w;
      const x = Number.isFinite(f.x) ? f.x : (b.left + b.right) / 2;
      this.spawnFighter(f.a, f.team, x, b.floorY - 90);
    });
    this.ffaMode = !!snap.ffa;
    this.matchMode = !!snap.match;
    this.emitHud();
  }

  public spawnFighter(
    archetypeId: ArchetypeId,
    team: TeamId,
    x: number,
    y: number,
    facing?: 1 | -1
  ): Fighter {
    const b = this.getBounds();
    const def = ARCHETYPES[archetypeId];
    const clampedX = Math.max(b.left + 32, Math.min(b.right - 32, x));
    const clampedY = Math.max(b.top + 60, Math.min(b.floorY - 34 * def.scale, y));
    const autoFacing: 1 | -1 = facing ?? (clampedX > (b.left + b.right) * 0.5 ? -1 : 1);
    const f = createFighter(archetypeId, team, clampedX, clampedY, autoFacing);
    f.squashX = 0.82;
    f.squashY = 1.22;
    if (this.simPaused) {
      // Snap initial pose & feet cleanly when placing while paused
      stepFighterPhysics(f, 0.001, b, false);
    }
    this.fighters.push(f);

    if (this.phase === 'playing' && !this.simPaused && Math.random() < 0.45) {
      this.speakLine(f, 'chat');
    }

    if (!this.simPaused) {
      // Spawn burst ring
      this.spawnRing(clampedX, clampedY, 52, TEAM_META[team].color, 0.28, 3);
      this.spawnBurst(clampedX, clampedY, TEAM_META[team].color, 10, 180, 'spark');
    }
    this.pausedFrameRendered = false;
    this.wakeLoop();
    this.emitHud();
    return f;
  }

  public triggerSpecialManually(fighterId: number, specialIndex: number) {
    const f = this.fighters.find((item) => item.id === fighterId);
    if (!f || f.action === 'dead' || f.action === 'ragdoll') return;
    const effective = getFighterEffectiveSpecials(f);
    const sp = effective[specialIndex];
    if (!sp) return;
    while (f.specialCooldowns.length < effective.length) {
      f.specialCooldowns.push(0);
    }
    f.specialCooldowns[specialIndex] = 0;
    const target = findNearestEnemy(f, this.fighters, this.ffaMode);
    if (target) {
      f.facing = target.x >= f.x ? 1 : -1;
    }
    this.startSpecial(f, specialIndex);
    this.pausedFrameRendered = false;
    this.wakeLoop();
    this.emitHud();
  }

  public triggerEvolutionManually(fighterId: number) {
    const f = this.fighters.find((item) => item.id === fighterId);
    if (!f || f.action === 'dead') return;
    if (this.evolveFighter(f, true)) {
      this.pausedFrameRendered = false;
      this.wakeLoop();
      this.emitHud();
    }
  }

  private awardEvolutionXp(f: Fighter, amount: number) {
    if (f.action === 'dead' || amount <= 0) return;
    const nextEvo = getNextEvolutionDef(f.archetypeId, f.evolutionStage);
    if (!nextEvo) return;
    f.evolutionXp = Math.min(100, f.evolutionXp + amount);
    if (f.evolutionXp >= 100 && this.autoEvolve && !ARCHETYPES[f.archetypeId].isAscended) {
      this.evolveFighter(f);
    }
  }

  private evolveFighter(f: Fighter, _force = false): boolean {
    if (f.action === 'dead') return false;
    const nextEvo = getNextEvolutionDef(f.archetypeId, f.evolutionStage);
    if (!nextEvo) return false;

    const prevEvo = getActiveEvolutionDef(f.archetypeId, f.evolutionStage);
    const prevHpMult = prevEvo ? 1 + prevEvo.hpBonusMult : 1;
    const nextHpMult = 1 + nextEvo.hpBonusMult;

    f.evolutionStage = nextEvo.stage;
    f.evolutionXp = 0;
    const effective = getFighterEffectiveSpecials(f);
    while (f.specialCooldowns.length < effective.length) {
      f.specialCooldowns.push(0);
    }

    const baseMax = f.maxHp / prevHpMult;
    // Evolving keeps the fighter's health ratio: the new form is tougher, but the light is not a free heal
    const hpRatio = Math.max(0, Math.min(1, f.hp / Math.max(1, f.maxHp)));
    f.maxHp = Math.max(20, Math.round(baseMax * nextHpMult));
    f.hp = Math.max(1, Math.round(f.maxHp * hpRatio));
    f.displayHp = Math.max(f.displayHp, f.hp);
    f.invulnTimer = Math.max(f.invulnTimer, 0.42);
    f.squashX = 1.2;
    f.squashY = 0.82;

    const s = ARCHETYPES[f.archetypeId].scale * getFighterScaleMultiplier(f);
    sound.playPowerCharge();
    sound.playBreakerBlow();
    this.trauma = Math.min(1, this.trauma + 0.24);
    this.spawnBloom(f.x, f.y - 22 * s, 185, nextEvo.auraColor, 0.48, 0.98);
    this.spawnPillarBurst(f.x, 76 * s, nextEvo.auraColor, 0.56);
    this.spawnStarburst(f.x, f.y - 22 * s, 130 * s, nextEvo.auraColor, 12, 0.34);
    this.spawnRing(f.x, f.y - 18 * s, 175, nextEvo.auraColor, 0.46, 6.5);
    this.spawnRing(f.x, f.y - 18 * s, 105, '#ffffff', 0.34, 4);
    this.spawnBurst(f.x, f.y - 20 * s, nextEvo.auraColor, 30, 340, 'ember');
    this.spawnBurst(f.x, f.y - 20 * s, '#ffffff', 14, 290, 'spark');
    this.spawnFloater(f.x, f.y - 88 * s, `${nextEvo.stageLabel}: ${nextEvo.name.toUpperCase()}!`, nextEvo.auraColor, 1.24);
    this.speakLine(f, 'evolve', true);

    for (const other of this.fighters) {
      if (other.id !== f.id && isHostile(f, other, this.ffaMode) && other.action !== 'dead') {
        const d = Math.hypot(other.x - f.x, other.y - f.y);
        if (d < 135) {
          applyImpulseToFighter(other, Math.sign(other.x - f.x || 1) * 240, -140, 0.15);
        }
      }
    }
    return true;
  }

  public screenToWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const s = this.getViewScale();
    return {
      x: (clientX - rect.left) / s,
      y: (clientY - rect.top) / s,
    };
  }

  public onPointerMove(clientX: number, clientY: number) {
    const pt = this.screenToWorld(clientX, clientY);
    this.pointerX = pt.x;
    this.pointerY = pt.y;
    this.pointerInside = true;

    if (this.grabbedFighterId !== null) {
      const now = performance.now();
      this.grabHistory.push({ x: pt.x, y: pt.y, t: now });
      if (this.grabHistory.length > 6) {
        this.grabHistory.shift();
      }
    }
  }

  public onPointerDown(clientX: number, clientY: number, button: number) {
    if (this.phase !== 'playing') return;
    sound.unlock();
    const pt = this.screenToWorld(clientX, clientY);
    this.pointerX = pt.x;
    this.pointerY = pt.y;

    // Right click or Grab tool grabs nearest fighter
    if (button === 2 || this.toolMode === 'grab') {
      const f = this.findFighterAt(pt.x, pt.y, 58);
      if (f) {
        this.grabbedFighterId = f.id;
        this.grabHistory = [{ x: pt.x, y: pt.y, t: performance.now() }];
        if (f.action !== 'dead') {
          enterRagdoll(f, 0.5);
        }
        this.inspectedFighterId = f.id;
        this.emitHud();
      }
      return;
    }

    if (this.toolMode === 'inspect') {
      const f = this.findFighterAt(pt.x, pt.y, 58);
      this.inspectedFighterId = f ? f.id : null;
      this.emitHud();
      return;
    }

    // Team Deathmatch mode: 1 fighter per team in the arena at a time (clicks inspect instead of extra spawning)
    if (this.teamDeathmatchState !== null) {
      const clicked = this.findFighterAt(pt.x, pt.y, 64);
      if (clicked) {
        this.inspectedFighterId = clicked.id;
      } else {
        this.spawnFloater(pt.x, pt.y - 24, '1V1 RELAY ACTIVE', '#fbbf24', 0.9);
      }
      this.emitHud();
      return;
    }

    // Mission mode limits spawning to Crimson reinforcements
    if (this.activeMissionId !== null) {
      if (this.missionReinforcementsLeft > 0 && this.missionReinforcementArchetype) {
        const reinforce = this.spawnFighter(this.missionReinforcementArchetype, 'crimson', pt.x, pt.y);
        this.missionReinforcementsLeft -= 1;
        this.missionInitialCrimsonHp += reinforce.maxHp;
        this.wakeLoop();
        const rDef = ARCHETYPES[this.missionReinforcementArchetype];
        if (rDef.isCreature) sound.playCreatureRoar(rDef.tier !== 'basic');
        else sound.playSlash(false);
        this.emitHud();
      } else {
        const clicked = this.findFighterAt(pt.x, pt.y, 58);
        if (clicked) {
          this.inspectedFighterId = clicked.id;
        } else {
          this.spawnFloater(pt.x, pt.y - 24, 'NO REINFORCEMENTS', '#94a3b8', 0.9);
        }
        this.emitHud();
      }
      return;
    }

    // Boss Battle mode: player spawns their own Crimson team within unit & gold limits
    if (this.activeBossBattleId !== null) {
      if (this.bossUnitsUsed >= this.bossUnitsMax) {
        this.spawnFloater(pt.x, pt.y - 24, `TEAM LIMIT (${this.bossUnitsUsed}/${this.bossUnitsMax})`, '#f87171', 0.95);
        this.wakeLoop();
        return;
      }
      const cost = getUnitCost(this.selectedArchetype);
      const remaining = this.bossBudgetTotal - this.bossBudgetSpent;
      if (cost > remaining) {
        this.spawnFloater(pt.x, pt.y - 24, `NEED ${cost}g (${remaining}g LEFT)`, '#fbbf24', 0.95);
        this.wakeLoop();
        return;
      }
      const spawned = this.spawnFighter(this.selectedArchetype, 'crimson', pt.x, pt.y, 1);
      this.bossUnitsUsed += 1;
      this.bossBudgetSpent += cost;
      this.bossInitialCrimsonHp += spawned.maxHp;
      this.spawnedBossSquadStack.push({ fighterId: spawned.id, cost });
      this.wakeLoop();
      const sDef = ARCHETYPES[this.selectedArchetype];
      if (sDef.isCreature) sound.playCreatureRoar(sDef.tier !== 'basic');
      else sound.playSlash(false);
      this.emitHud();
      return;
    }

    // Spawn mode: spawn selected fighter cleanly without opening the inspector drawer
    if (!this.userSpawnAt(pt.x, pt.y)) return;
    this.wakeLoop();
    const spawnDef = ARCHETYPES[this.selectedArchetype];
    if (spawnDef.isCreature) {
      sound.playCreatureRoar(spawnDef.tier !== 'basic');
    } else {
      sound.playSlash(false);
    }
  }

  public onPointerUp() {
    if (this.grabbedFighterId !== null) {
      const f = this.fighters.find((item) => item.id === this.grabbedFighterId);
      if (f && this.grabHistory.length >= 2) {
        const first = this.grabHistory[0];
        const last = this.grabHistory[this.grabHistory.length - 1];
        const dt = Math.max(0.016, (last.t - first.t) / 1000);
        const vx = Math.max(-1200, Math.min(1200, (last.x - first.x) / dt));
        const vy = Math.max(-1200, Math.min(1200, (last.y - first.y) / dt));
        applyImpulseToFighter(f, vx * 0.75, vy * 0.75, Math.hypot(vx, vy) > 420 ? 0.9 : 0.3);
      }
      this.grabbedFighterId = null;
      this.grabHistory = [];
    }
  }

  public onPointerLeave() {
    this.pointerInside = false;
    this.onPointerUp();
  }

  private findFighterAt(x: number, y: number, radius: number): Fighter | null {
    let best: Fighter | null = null;
    let bestDist = Infinity;
    for (let i = 0; i < this.fighters.length; i++) {
      const f = this.fighters[i];
      const maxR = radius * Math.max(1, ARCHETYPES[f.archetypeId].scale * 0.95);
      const head = f.nodes[NODE_HEAD];
      const pelvis = f.nodes[NODE_PELVIS];
      const d = Math.min(
        Math.hypot(f.x - x, f.y - y),
        Math.hypot(head.x - x, head.y - y),
        Math.hypot(pelvis.x - x, pelvis.y - y)
      );
      if (d < maxR && d < bestDist) {
        bestDist = d;
        best = f;
      }
    }
    return best;
  }

  private update(realDt: number) {
    // Always update ambient embers & camera trauma decay
    this.titleTourTime += realDt;
    this.trauma = Math.max(0, this.trauma - realDt * 2.1);
    if (this.madnessTimer > 0) this.madnessTimer = Math.max(0, this.madnessTimer - realDt);
    this.cinematicTimer = Math.max(0, this.cinematicTimer - realDt);
    this.slowmoTimer = Math.max(0, this.slowmoTimer - realDt);
    if (this.finisherBanner) {
      this.finisherBanner.life += realDt;
      if (this.finisherBanner.life >= this.finisherBanner.maxLife) this.finisherBanner = null;
    }
    for (const fl of this.flashes) {
      if (!fl.active) continue;
      fl.life += realDt;
      if (fl.life >= fl.maxLife) fl.active = false;
    }

    const s = this.getViewScale();
    const worldW = this.width / s;
    const worldH = this.height / s;
    for (let i = 0; i < this.ambientEmbers.length; i++) {
      const e = this.ambientEmbers[i];
      e.x += e.vx * realDt;
      e.y += e.vy * realDt;
      if (e.y < -10) {
        e.y = worldH + 10;
        e.x = Math.random() * worldW;
      }
      if (e.x < 0) e.x = worldW;
      if (e.x > worldW) e.x = 0;
    }

    if (this.phase === 'paused' || this.phase === 'gameover') {
      return;
    }

    // In title screen, keep ambient sparring alive
    if (this.phase === 'title') {
      const aliveCount = this.fighters.filter((f) => f.action !== 'dead').length;
      if (aliveCount < 3) {
        this.seedDemoShowcase();
      }
    }

    // The tide channel floods in while any sea creature is alive and drains after the last one
    const wantTide = this.fighters.some((f) => f.action !== 'dead' && ARCHETYPES[f.archetypeId].aquatic) ? 1 : 0;
    this.tideLevel += (wantTide - this.tideLevel) * Math.min(1, realDt * (wantTide ? 1.6 : 0.8));
    if (this.tideLevel < 0.005) this.tideLevel = 0;

    // Hit flashes always decay in real time
    for (let i = 0; i < this.fighters.length; i++) {
      const f = this.fighters[i];
      if (f.hitFlashTimer > 0) {
        f.hitFlashTimer = Math.max(0, f.hitFlashTimer - realDt);
      }
      if (f.aimTimer) f.aimTimer = Math.max(0, f.aimTimer - realDt);
    }

    // Hitstop freezes simulation physics briefly while keeping shake & flash crisp
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - realDt);
      if (this.hitstopTimer <= 0) this.lastHitstopEnd = this.simClock;
      return;
    }

    if (this.simPaused && this.phase === 'playing') {
      this.updateGrabbedOnly(realDt);
      this.updateVfx(realDt * 0.4);
      return;
    }

    const simDt = Math.min(0.05, realDt * this.timeScale * 0.94 * (this.slowmoTimer > 0 ? 0.36 : 1));
    this.simClock += simDt;
    const bounds = this.getBounds();

    // Update grabbed fighter tether
    this.updateGrabbedOnly(simDt);

    // Multi-hit combo follow-ups
    if (this.pendingStrikes.length > 0) {
      const keep: typeof this.pendingStrikes = [];
      for (const ps of this.pendingStrikes) {
        ps.delay -= simDt;
        if (ps.delay > 0) {
          keep.push(ps);
          continue;
        }
        const atk = this.fighters.find((o) => o.id === ps.attackerId);
        const tgt = this.fighters.find((o) => o.id === ps.targetId);
        if (atk && tgt && atk.action !== 'dead' && tgt.action !== 'dead' && atk.action !== 'ragdoll' && Math.abs(tgt.x - atk.x) <= ps.range) {
          this.spawnSlashArc(tgt.x - atk.facing * 10, tgt.y - 20, 40, ps.color, atk.facing, 'flurry');
          this.applyHitWithEffects(atk, tgt, ps.damage, ps.kbX, ps.kbY, ps.rag, atk.x, false, ps.color);
        }
      }
      this.pendingStrikes = keep;
    }

    // Step Fighters
    for (let i = 0; i < this.fighters.length; i++) {
      const f = this.fighters[i];
      const isGrabbed = f.id === this.grabbedFighterId;

      this.updateFighterTimers(f, simDt);
      if (f.action !== 'dead' && !isGrabbed) {
        this.updateFighterAiAndActions(f, simDt, bounds);
      }
      const prevVx = f.vx;
      const prevVy = f.vy;
      const wasGrounded = f.grounded;
      stepFighterPhysics(f, simDt, bounds, isGrabbed);
      // Sea creatures breach out of the tide channel and crash back into it
      if (this.tideLevel > 0.3 && ARCHETYPES[f.archetypeId].aquatic && f.action !== 'dead' && wasGrounded !== f.grounded && Math.abs(f.vy - prevVy) + Math.abs(prevVy) > 160) {
        this.beatVfx('splash', f.x, bounds.floorY - 22, '#7dd3fc', 50 * ARCHETYPES[f.archetypeId].scale);
      }
      // Floor-bounce & Meteor Spike Crater impacts when tumbling ragdolls rebound off the deck
      if (
        f.action === 'ragdoll' &&
        prevVy > 250 &&
        f.vy < 0 &&
        f.y >= bounds.floorY - 46 * ARCHETYPES[f.archetypeId].scale
      ) {
        const heavyCrater = prevVy > 460;
        if (heavyCrater) {
          sound.playFloorSlam();
          this.addGroundDecal(f.x, bounds.floorY - 2, 46, '#475569');
          this.spawnRing(f.x, bounds.floorY - 2, 72, '#fbbf24', 0.28, 4.2);
          this.spawnGroundDust(f.x, bounds.floorY, 0, 14, '#cbd5e1');
          const apexBonus = Math.min(18, Math.round((prevVy - 420) * 0.04));
          f.hp = Math.max(1, f.hp - apexBonus);
          this.spawnFloater(f.x, f.y - 46, `CRATER! -${apexBonus}`, '#fb923c', 1.0);
          this.trauma = Math.min(1, this.trauma + 0.24);
        } else {
          sound.playLand(false);
          this.spawnBurst(f.x, bounds.floorY - 3, '#cbd5e1', 7, 155, 'smoke');
          this.spawnBurst(f.x, bounds.floorY - 4, '#fde047', 4, 130, 'spark');
          this.spawnRing(f.x, bounds.floorY - 2, 34, '#e2e8f0', 0.2, 2.2);
        }
      }
      // Wall-slam crush damage, blood spray, sparks & thud when violently launched into arena bounds
      if (
        f.action !== 'dead' &&
        (f.action === 'ragdoll' || f.staggerTimer > 0) &&
        Math.abs(prevVx) > 310 &&
        (f.x <= bounds.left + getFighterRadius(f) + 5 || f.x >= bounds.right - getFighterRadius(f) - 5)
      ) {
        const slamDmg = Math.min(26, Math.max(8, Math.round((Math.abs(prevVx) - 240) * 0.048)));
        f.hp = Math.max(1, f.hp - slamDmg);
        f.hitFlashTimer = Math.max(f.hitFlashTimer, 0.14);
        f.staggerTimer = Math.max(f.staggerTimer, 0.45);
        sound.playWallSplat();
        this.spawnBurst(f.x, f.y - 12, '#cbd5e1', 10, 190, 'shard');
        this.spawnBurst(f.x, f.y - 12, '#fde047', 7, 220, 'spark');
        this.spawnStarburst(f.x, f.y - 14, 58, '#facc15', 8, 0.18);
        this.spawnRing(f.x, f.y - 12, 48, '#ef4444', 0.24, 3.5);
        if (this.goreEnabled) {
          this.spawnBloodSpray(f.x, f.y - 14, -Math.sign(prevVx || 1), 10, true, false);
        }
        this.spawnFloater(f.x, f.y - 52, `WALL SPLAT! -${slamDmg}`, '#f87171', 1.05);
        this.trauma = Math.min(1, this.trauma + 0.26);
      }
    }

    // Domino Body-Bowling: high-velocity ragdolled/thrown fighters crash into and knock down bystanders!
    for (const [k, rem] of this.dominoCooldowns) {
      if (rem - simDt <= 0) this.dominoCooldowns.delete(k);
      else this.dominoCooldowns.set(k, rem - simDt);
    }
    for (let i = 0; i < this.fighters.length; i++) {
      const flying = this.fighters[i];
      if (flying.action !== 'ragdoll' || flying.grabbedById !== null) continue;
      const spd = Math.hypot(flying.vx, flying.vy);
      if (spd < 290) continue;
      const rF = getFighterRadius(flying);
      for (let j = 0; j < this.fighters.length; j++) {
        if (i === j) continue;
        const bystander = this.fighters[j];
        if (bystander.action === 'dead' || bystander.grabbedById !== null) continue;
        if (bystander.id === flying.lastAttackerId) continue;
        const key = `${Math.min(flying.id, bystander.id)}-${Math.max(flying.id, bystander.id)}`;
        if (this.dominoCooldowns.has(key)) continue;
        const rB = getFighterRadius(bystander);
        if (Math.hypot(bystander.x - flying.x, bystander.y - flying.y) <= rF + rB + 8) {
          this.dominoCooldowns.set(key, 0.55);
          sound.playDominoImpact();
          const bowlDmg = Math.min(20, Math.round(spd * 0.032));
          const thrower = flying.lastAttackerId ? this.fighters.find((o) => o.id === flying.lastAttackerId) ?? null : null;
          this.applyHitWithEffects(thrower, bystander, bowlDmg, Math.sign(flying.vx || 1) * 320, -210, 0.55, flying.x, false, '#fbbf24');
          this.spawnFloater((flying.x + bystander.x) * 0.5, bystander.y - 54, 'DOMINO!', '#fde047', 1.0);
          flying.vx *= 0.6;
        }
      }
    }

    // Soft mass-weighted body separation so fighters don't stack identically
    resolveFighterBodyCollisions(this.fighters, bounds);

    // Remove fully faded dead ragdolls
    // (in place, no per-frame array allocation); phones also keep only a few bodies on the floor
    {
      const corpseCap = maxCorpses();
      let dead = 0;
      for (let i = this.fighters.length - 1; i >= 0; i--) {
        const f = this.fighters[i];
        if (f.action !== 'dead') continue;
        if (++dead > corpseCap && f.deathFadeTimer > 0.6) f.deathFadeTimer = 0.6;
      }
      let w = 0;
      for (let i = 0; i < this.fighters.length; i++) {
        const f = this.fighters[i];
        if (f.action === 'dead' && f.deathFadeTimer <= 0) continue;
        this.fighters[w++] = f;
      }
      this.fighters.length = w;
    }

    // Step Projectiles, Hazard Zones, VFX, & Speech Bubbles
    this.updateProjectiles(simDt, bounds);
    const projCap = maxProjectiles();
    if (this.projectiles.length > projCap) {
      this.projectiles.splice(0, this.projectiles.length - projCap);
    }
    this.updateHazards(simDt, bounds);
    this.tickFinisherQueue(simDt);
    const hazCap = maxHazards();
    if (this.hazards.length > hazCap) {
      this.hazards.splice(0, this.hazards.length - hazCap);
    }
    this.updateVfx(simDt);
    this.updateSpeechBubbles(simDt);

    // Team Deathmatch 1-at-a-Time Relay Elimination Logic
    if (this.phase === 'playing' && this.teamDeathmatchState && this.teamDeathmatchState.active && !this.winnerTeam) {
      this.teamDeathmatchState.elapsed += simDt;
      const tdm = this.teamDeathmatchState;
      const pSlot = tdm.playerTeam[tdm.playerCurrentIndex];
      const eSlot = tdm.enemyTeam[tdm.enemyCurrentIndex];

      const pActive = pSlot
        ? this.fighters.find((f) => f.id === pSlot.fighterId) ??
          this.fighters.find((f) => f.team === 'crimson' && f.action !== 'dead') ??
          null
        : null;
      const eActive = eSlot
        ? this.fighters.find((f) => f.id === eSlot.fighterId) ??
          this.fighters.find((f) => f.team === 'azure' && f.action !== 'dead') ??
          null
        : null;

      if (pSlot && pActive) {
        pSlot.fighterId = pActive.id;
        pSlot.maxHp = pActive.maxHp;
        pSlot.hp = Math.max(0, Math.round(pActive.hp));
        pSlot.kills = pActive.kills;
      }
      if (eSlot && eActive) {
        eSlot.fighterId = eActive.id;
        eSlot.maxHp = eActive.maxHp;
        eSlot.hp = Math.max(0, Math.round(eActive.hp));
        eSlot.kills = eActive.kills;
      }

      const playerDead = !pActive || pActive.action === 'dead';
      const enemyDead = !eActive || eActive.action === 'dead';

      if (playerDead || enemyDead) {
        this.tdmTransitionDelay += realDt;
        if (this.tdmTransitionDelay >= 0.85) {
          this.tdmTransitionDelay = 0;

          let spawnedPlayer: Fighter | null = null;
          let spawnedEnemy: Fighter | null = null;

          if (playerDead) {
            if (pSlot) pSlot.hp = 0;
            this.fighters = this.fighters.filter((f) => !(f.team === 'crimson' && f.action === 'dead'));
            const adv = advanceTeamDeathmatchOnKo(tdm, 'crimson');
            if (!adv.teamWiped && adv.nextSlot) {
              const bnd = this.getBounds();
              const enterX = bnd.left + 86;
              const nf = this.spawnFighter(adv.nextSlot.archetypeId, 'crimson', enterX, bnd.floorY - 125, 1);
              nf.vx = 360;
              nf.vy = -210;
              nf.grounded = false;
              nf.invulnTimer = 0.7;
              adv.nextSlot.fighterId = nf.id;
              adv.nextSlot.maxHp = nf.maxHp;
              adv.nextSlot.hp = nf.hp;
              spawnedPlayer = nf;
              this.spawnAfterimage(nf, TEAM_META.crimson.color);
              this.spawnPillarBurst(nf.x, 76, TEAM_META.crimson.color, 0.55);
              this.spawnRing(nf.x, nf.y - 16, 110, TEAM_META.crimson.color, 0.4, 5);
              this.spawnStarburst(nf.x, nf.y - 20, 95, TEAM_META.crimson.color, 12, 0.28);
            }
          }

          if (enemyDead && !tdm.winner) {
            if (eSlot) eSlot.hp = 0;
            this.fighters = this.fighters.filter((f) => !(f.team === 'azure' && f.action === 'dead'));
            const adv = advanceTeamDeathmatchOnKo(tdm, 'azure');
            if (!adv.teamWiped && adv.nextSlot) {
              const bnd = this.getBounds();
              const enterX = bnd.right - 86;
              const nf = this.spawnFighter(adv.nextSlot.archetypeId, 'azure', enterX, bnd.floorY - 125, -1);
              nf.vx = -360;
              nf.vy = -210;
              nf.grounded = false;
              nf.invulnTimer = 0.7;
              adv.nextSlot.fighterId = nf.id;
              adv.nextSlot.maxHp = nf.maxHp;
              adv.nextSlot.hp = nf.hp;
              spawnedEnemy = nf;
              this.spawnAfterimage(nf, TEAM_META.azure.color);
              this.spawnPillarBurst(nf.x, 76, TEAM_META.azure.color, 0.55);
              this.spawnRing(nf.x, nf.y - 16, 110, TEAM_META.azure.color, 0.4, 5);
              this.spawnStarburst(nf.x, nf.y - 20, 95, TEAM_META.azure.color, 12, 0.28);
            }
          }

          if (tdm.winner !== null) {
            this.winnerTeam = tdm.winner;
            this.winnerName = null;
            this.setPhase('gameover');
          } else if (spawnedPlayer || spawnedEnemy) {
            // (No relay heal: the entrance pillar used to heal the surviving opponent, which read as a stray healing light.)
            const entrant = spawnedPlayer ?? spawnedEnemy!;
            sound.playBreakerBlow();
            this.finisherBanner = {
              text: `ROUND ${tdm.roundNumber} · ${ARCHETYPES[entrant.archetypeId].name.toUpperCase()}`,
              sub: spawnedPlayer ? 'CRIMSON REINFORCEMENT ENTERS' : 'OPPONENT CONTENDER ENTERS',
              color: TEAM_META[entrant.team].color,
              life: 0,
              maxLife: 1.9,
            };
          }
          this.emitHud();
        }
      } else {
        this.tdmTransitionDelay = 0;
      }
    } else if (this.phase === 'playing' && this.activeBossBattleId && this.bossBattleStarted) {
      this.missionElapsed += simDt;
      if (!this.winnerTeam) {
        let crimsonAlive = 0;
        let crimsonHp = 0;
        let enemyAlive = 0;
        let lastEnemyTeam: TeamId = 'amber';
        for (const f of this.fighters) {
          if (f.action === 'dead') continue;
          if (f.team === 'crimson') {
            crimsonAlive += 1;
            crimsonHp += f.hp;
          } else {
            enemyAlive += 1;
            lastEnemyTeam = f.team;
          }
        }

        if (crimsonAlive === 0) {
          this.matchEndDelay += realDt;
          if (this.matchEndDelay >= 0.85) {
            this.bossVictory = false;
            this.winnerTeam = lastEnemyTeam;
            this.winnerName = null;
            this.missionStars = 0;
            this.setPhase('gameover');
          }
        } else if (enemyAlive === 0 && crimsonAlive > 0) {
          this.matchEndDelay += realDt;
          if (this.matchEndDelay >= 0.85) {
            this.bossVictory = true;
            this.winnerTeam = 'crimson';
            this.winnerName = null;
            const stars = computeBossStars(crimsonHp, this.bossInitialCrimsonHp, this.missionElapsed);
            this.missionStars = stars;

            const prog = loadBossProgress();
            const prev = prog[this.activeBossBattleId];
            prog[this.activeBossBattleId] = {
              completed: true,
              stars: Math.max(prev?.stars ?? 0, stars),
              bestTimeSec: Math.min(prev?.bestTimeSec ?? Infinity, this.missionElapsed),
            };
            saveBossProgress(prog);
            this.setPhase('gameover');
          }
        }
      }
    } else if (this.phase === 'playing' && this.activeMissionId) {
      this.missionElapsed += simDt;
      if (!this.winnerTeam) {
        let crimsonAlive = 0;
        let crimsonHp = 0;
        let enemyAlive = 0;
        let lastEnemyTeam: TeamId = 'azure';
        for (const f of this.fighters) {
          if (f.action === 'dead') continue;
          if (f.team === 'crimson') {
            crimsonAlive += 1;
            crimsonHp += f.hp;
          } else {
            enemyAlive += 1;
            lastEnemyTeam = f.team;
          }
        }

        if (crimsonAlive === 0 && (this.missionReinforcementsLeft === 0 || this.activeMissionFfa)) {
          this.matchEndDelay += realDt;
          if (this.matchEndDelay >= 0.85) {
            this.missionVictory = false;
            this.winnerTeam = lastEnemyTeam;
            this.winnerName = null;
            this.missionStars = 0;
            this.setPhase('gameover');
          }
        } else if (enemyAlive === 0 && crimsonAlive > 0) {
          this.matchEndDelay += realDt;
          if (this.matchEndDelay >= 0.85) {
            this.missionVictory = true;
            this.winnerTeam = 'crimson';
            const champ = this.fighters.find((f) => f.team === 'crimson' && f.action !== 'dead');
            this.winnerName = this.activeMissionFfa && champ ? ARCHETYPES[champ.archetypeId].name : null;
            const stars = computeMissionStars(
              crimsonAlive,
              crimsonHp,
              this.missionInitialCrimsonHp,
              this.missionElapsed
            );
            this.missionStars = stars;

            const prog = loadMissionProgress();
            const prev = prog[this.activeMissionId];
            prog[this.activeMissionId] = {
              completed: true,
              stars: Math.max(prev?.stars ?? 0, stars),
              bestTimeSec: Math.min(prev?.bestTimeSec ?? Infinity, this.missionElapsed),
            };
            saveMissionProgress(prog);
            this.setPhase('gameover');
          }
        }
      }
    } else if (this.phase === 'playing' && this.matchMode && !this.winnerTeam) {
      if (this.ffaMode) {
        if (this.fighters.length >= 2 || this.totalKills > 0) {
          const survivor = checkFfaVictory(this.fighters);
          if (survivor) {
            this.matchEndDelay += realDt;
            if (this.matchEndDelay >= 0.85) {
              this.winnerTeam = survivor.team;
              this.winnerName = ARCHETYPES[survivor.archetypeId].name;
              this.setPhase('gameover');
            }
          }
        }
      } else {
        const teamCounts = new Set(this.fighters.map((f) => f.team));
        if (teamCounts.size >= 2 || this.totalKills > 0) {
          const winner = checkTeamVictory(this.fighters);
          if (winner) {
            if (this.fighters.length >= 2 || this.totalKills > 0) {
              this.matchEndDelay += realDt;
              if (this.matchEndDelay >= 0.85) {
                this.winnerTeam = winner;
                this.winnerName = null;
                this.setPhase('gameover');
              }
            }
          }
        }
      }
    }

    // Sync HUD at 10 Hz so React stays silky smooth without thrashing
    this.hudSyncTimer += realDt;
    if (this.hudSyncTimer >= 0.1) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private updateGrabbedOnly(dt: number) {
    if (this.grabbedFighterId === null) return;
    const f = this.fighters.find((item) => item.id === this.grabbedFighterId);
    if (!f) {
      this.grabbedFighterId = null;
      return;
    }
    const pelvis = f.nodes[NODE_PELVIS];
    const dx = this.pointerX - pelvis.x;
    const dy = this.pointerY - pelvis.y;
    pelvis.x += dx * Math.min(1, dt * 20);
    pelvis.y += dy * Math.min(1, dt * 20);
    pelvis.oldX = pelvis.x - dx * 0.25;
    pelvis.oldY = pelvis.y - dy * 0.25;
    f.x = pelvis.x;
    f.y = pelvis.y;
  }

  private updateFighterTimers(f: Fighter, dt: number) {
    // Trailing ghost HP bar
    if (f.displayHp > f.hp) {
      f.displayHp = Math.max(f.hp, f.displayHp - Math.max(25, (f.displayHp - f.hp) * 4) * dt);
    } else {
      f.displayHp = f.hp;
    }

    if (f.action === 'dead') {
      if (f.grabbingTargetId !== null) {
        const held = this.fighters.find((v) => v.id === f.grabbingTargetId) ?? null;
        this.releaseGrapple(f, held);
      }
      f.grabbedById = null;
      f.deathFadeTimer -= dt;
      return;
    }

    if (f.grabbedById !== null) {
      const holder = this.fighters.find((g) => g.id === f.grabbedById);
      if (!holder || holder.action !== 'grab_hold' || holder.grabbingTargetId !== f.id) {
        f.grabbedById = null;
      }
    }

    // Counter stance, breathing cycle and rewind history (rewind specials read the oldest snapshot)
    f.breathPhase += dt * (f.action === 'idle' ? 2.4 : 4.2);
    if (f.counterTimer > 0) {
      f.counterTimer = Math.max(0, f.counterTimer - dt);
      if (f.counterTimer > 0 && Math.random() < dt * 14) {
        this.spawnParticle(f.x + f.facing * 18, f.y - 26 + (Math.random() - 0.5) * 30, 0, -30, ARCHETYPES[f.archetypeId].auraColor, 2.4, 0.3, 'spark', 0);
      }
    }
    f.lastCounterHitTimer = Math.max(0, f.lastCounterHitTimer - dt);
    f.rewindTimer += dt;
    if (f.rewindTimer >= 0.1) {
      f.rewindTimer = 0;
      f.rewindSnapshots.push({ x: f.x, y: f.y, hp: f.hp });
      if (f.rewindSnapshots.length > 16) f.rewindSnapshots.shift();
    }
    // Landing dust + squash + footfall sound when touching down from a real fall
    f.landingDustTimer = Math.max(0, f.landingDustTimer - dt);
    if (f.grounded && !f.wasGrounded && f.landingDustTimer <= 0 && f.action !== 'ragdoll') {
      const b = this.getBounds();
      this.spawnGroundDust(f.x, b.floorY, 0, 8, '#d6d3d1');
      sound.playLand(ARCHETYPES[f.archetypeId].mass >= 1.25);
      f.squashX = Math.max(f.squashX, 1.14);
      f.squashY = Math.min(f.squashY, 0.86);
      f.landingDustTimer = 0.25;
    }
    // Dash dust while sprinting / evading on the ground
    if (f.grounded && Math.abs(f.vx) > 330 && Math.random() < dt * 16) {
      this.spawnGroundDust(f.x, this.getBounds().floorY, -Math.sign(f.vx), 2, '#cbd5e1');
    }
    f.wasGrounded = f.grounded;

    // Progressive injury power loss tracking & Second-Wind adrenaline
    const nextInjury = getFighterInjuryStage(f.hp, f.maxHp);
    f.injuryPowerMult = getInjuryPowerMultiplier(f);
    if (nextInjury > f.injurySeverity && f.hp > 0) {
      f.injurySeverity = nextInjury;
      sound.playInjuryCrack();
      const pctLoss = Math.round((1 - f.injuryPowerMult) * 100);
      const label =
        nextInjury === 1
          ? `WOUNDED -${pctLoss}% PWR`
          : nextInjury === 2
            ? `BLOODIED -${pctLoss}% PWR`
            : `CRITICAL -${pctLoss}% PWR`;
      this.spawnFloater(f.x, f.y - 68 * ARCHETYPES[f.archetypeId].scale, label, '#f87171', 0.92);
      if (
        nextInjury === 3 &&
        !f.secondWindUsed &&
        (ARCHETYPES[f.archetypeId].personality === 'proud' || ARCHETYPES[f.archetypeId].personality === 'feral')
      ) {
        f.secondWindUsed = true;
        f.superMeter = Math.min(100, f.superMeter + 32);
        f.statusEffects.unstoppable = Math.max(f.statusEffects.unstoppable ?? 0, 2.2);
        this.spawnFloater(f.x, f.y - 88 * ARCHETYPES[f.archetypeId].scale, 'SECOND WIND!', '#fbbf24', 1.05);
      }
    } else if (nextInjury < f.injurySeverity) {
      f.injurySeverity = nextInjury;
    }

    if (f.grabCooldown > 0) f.grabCooldown = Math.max(0, f.grabCooldown - dt);
    if (f.airChaseCooldown > 0) f.airChaseCooldown = Math.max(0, f.airChaseCooldown - dt);
    if (f.lastVaultCooldown > 0) f.lastVaultCooldown = Math.max(0, f.lastVaultCooldown - dt);
    if (f.tauntCooldown > 0) f.tauntCooldown = Math.max(0, f.tauntCooldown - dt);
    if (f.finisherCooldown > 0) f.finisherCooldown = Math.max(0, f.finisherCooldown - dt);
    if (f.aiThinkTimer > 0) f.aiThinkTimer = Math.max(0, f.aiThinkTimer - dt);

    if (f.basicCooldownTimer > 0) {
      const profileTempo = getFighterAiProfile(f.archetypeId).attackTempo;
      const hasteMult = (f.statusEffects?.haste ?? 0) > 0 ? 1.45 : (f.statusEffects?.frostbite ?? 0) > 0 ? 0.65 : 1.0;
      f.basicCooldownTimer = Math.max(0, f.basicCooldownTimer - dt * hasteMult * profileTempo);
    }
    if (f.specialGlobalCooldown > 0) {
      f.specialGlobalCooldown = Math.max(0, f.specialGlobalCooldown - dt);
    }
    const activeEvo = getActiveEvolutionDef(f.archetypeId, f.evolutionStage);
    if (activeEvo?.passiveStatus) {
      f.statusEffects[activeEvo.passiveStatus] = Math.max(f.statusEffects[activeEvo.passiveStatus] ?? 0, 0.35);
    }
    if (f.blockCooldown > 0) f.blockCooldown = Math.max(0, f.blockCooldown - dt);
    if (f.evadeCooldown > 0) f.evadeCooldown = Math.max(0, f.evadeCooldown - dt);
    if (f.jumpCooldown > 0) f.jumpCooldown = Math.max(0, f.jumpCooldown - dt);
    if (f.invulnTimer > 0) f.invulnTimer = Math.max(0, f.invulnTimer - dt);
    if (f.shieldBuffTimer > 0) f.shieldBuffTimer = Math.max(0, f.shieldBuffTimer - dt);
    if (f.stealthTimer > 0) f.stealthTimer = Math.max(0, f.stealthTimer - dt);
    if (f.phaseCloakTimer > 0) f.phaseCloakTimer = Math.max(0, f.phaseCloakTimer - dt);
    this.tickHorrorEffects(f, dt);
    if (f.guardBreakTimer > 0) {
      f.guardBreakTimer = Math.max(0, f.guardBreakTimer - dt);
      if (f.guardBreakTimer <= 0 && f.guardMeter < 65) {
        f.guardMeter = 65;
      }
    } else if (f.action !== 'block' && f.guardMeter < 100) {
      f.guardMeter = Math.min(100, f.guardMeter + 12 * dt);
    }
    if (f.stunTimer > 0) f.stunTimer = Math.max(0, f.stunTimer - dt);
    if (f.freezeTimer > 0) f.freezeTimer = Math.max(0, f.freezeTimer - dt);
    if (f.staggerTimer > 0) f.staggerTimer = Math.max(0, f.staggerTimer - dt);
    if (f.slowTimer > 0) f.slowTimer = Math.max(0, f.slowTimer - dt);
    if (f.rootTimer > 0) f.rootTimer = Math.max(0, f.rootTimer - dt);
    if (f.dazeTimer > 0) f.dazeTimer = Math.max(0, f.dazeTimer - dt);
    if (f.fearTimer > 0) f.fearTimer = Math.max(0, f.fearTimer - dt);
    if (f.begCooldown > 0) f.begCooldown = Math.max(0, f.begCooldown - dt);
    if (f.speechCooldown > 0) f.speechCooldown = Math.max(0, f.speechCooldown - dt);

    // Tick all 32 expanded statusEffects timers & DoT/HoT mechanics
    for (const key of STATUS_EFFECT_LIST) {
      const rem = f.statusEffects[key];
      if (!rem || rem <= 0) {
        if (rem !== undefined) delete f.statusEffects[key];
        continue;
      }
      const nextRem = rem - dt;
      if (nextRem <= 0) {
        delete f.statusEffects[key];
        continue;
      }
      f.statusEffects[key] = nextRem;

      if (key === 'hellfire') {
        if (Math.random() < dt * 14) {
          this.spawnParticle(f.x + (Math.random() - 0.5) * 20, f.y - 22, 0, -75, '#f97316', 4.5, 0.32, 'ember');
        }
        f.hp = Math.max(1, f.hp - 17 * dt);
      } else if (key === 'acid') {
        if (Math.random() < dt * 10) {
          this.spawnParticle(f.x + (Math.random() - 0.5) * 18, f.y - 18, 0, -25, '#4ade80', 3.4, 0.34, 'ember');
        }
        f.hp = Math.max(1, f.hp - 15 * dt);
      } else if (key === 'hemorrhage') {
        if (this.goreEnabled && Math.random() < dt * 14) {
          this.spawnParticle(f.x + (Math.random() - 0.5) * 14, f.y - 18, -f.vx * 0.12, 35, '#991b1b', 3.2, 0.5, 'blood');
        }
        f.hp = Math.max(1, f.hp - 18 * dt);
      } else if (key === 'soul_drain') {
        if (Math.random() < dt * 10) {
          this.spawnParticle(f.x + (Math.random() - 0.5) * 16, f.y - 24, 0, -65, '#34d399', 3.5, 0.4, 'ember');
        }
        f.hp = Math.max(1, f.hp - 13 * dt);
      } else if (key === 'nightmare') {
        if (Math.random() < dt * 11) {
          this.spawnParticle(f.x + (Math.random() - 0.5) * 20, f.y - 26, (Math.random() - 0.5) * 35, -45, '#e11d48', 3.2, 0.38, 'ember');
        }
        f.hp = Math.max(1, f.hp - 14 * dt);
      } else if (key === 'shadow_bind') {
        f.superMeter = Math.max(0, f.superMeter - 12 * dt);
      } else if (key === 'regen') {
        f.hp = Math.min(f.maxHp, f.hp + 20 * dt);
        if (Math.random() < dt * 8) {
          this.spawnParticle(f.x + (Math.random() - 0.5) * 18, f.y - 18, 0, -55, '#4ade80', 3, 0.35, 'ember');
        }
      }
    }

    if (f.comboWindowTimer > 0) {
      f.comboWindowTimer = Math.max(0, f.comboWindowTimer - dt);
      if (f.comboWindowTimer <= 0) {
        f.comboStep = 0;
        f.comboCount = 0;
      }
    }
    if (f.comboDisplayTimer > 0) {
      f.comboDisplayTimer = Math.max(0, f.comboDisplayTimer - dt);
    }

    if (f.burnTimer > 0) {
      f.burnTimer = Math.max(0, f.burnTimer - dt);
      if (Math.random() < dt * 12) {
        this.spawnParticle(f.x + (Math.random() - 0.5) * 20, f.y - 20, 0, -60, '#fb923c', 4, 0.35, 'ember');
      }
      f.hp = Math.max(1, f.hp - 13 * dt);
    }

    if (f.poisonTimer > 0) {
      f.poisonTimer = Math.max(0, f.poisonTimer - dt);
      if (Math.random() < dt * 9) {
        this.spawnParticle(f.x + (Math.random() - 0.5) * 18, f.y - 22, 0, -35, '#84cc16', 3, 0.35, 'ember');
      }
      f.hp = Math.max(1, f.hp - 10 * dt);
    }

    if (f.bleedTimer > 0) {
      f.bleedTimer = Math.max(0, f.bleedTimer - dt);
      const movingFast = Math.abs(f.vx) > 45;
      if (this.goreEnabled && Math.random() < dt * (movingFast ? 12 : 5)) {
        this.spawnParticle(f.x + (Math.random() - 0.5) * 14, f.y - 16, -f.vx * 0.1, 20, '#dc2626', 2.8, 0.48, 'blood');
      }
      f.hp = Math.max(1, f.hp - (movingFast ? 15 : 8) * dt);
    }

    if (f.shockTimer > 0) {
      f.shockTimer = Math.max(0, f.shockTimer - dt);
      f.shockTickTimer -= dt;
      if (f.shockTickTimer <= 0) {
        f.shockTickTimer = 0.6;
        f.staggerTimer = Math.max(f.staggerTimer, 0.14);
        f.hp = Math.max(1, f.hp - 7);
        sound.playZap();
        this.spawnBurst(f.x, f.y - 18, '#67e8f9', 5, 130, 'spark');
        for (const other of this.fighters) {
          if (other.id !== f.id && isHostile(other, f, this.ffaMode) === false && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) < 110) {
            this.spawnLightning(f.x, f.y - 18, other.x, other.y - 18, '#67e8f9', 2);
            break;
          }
        }
      }
    }

    // Occasional ambient chatter
    if (
      this.speechEnabled &&
      this.phase === 'playing' &&
      f.speechCooldown <= 0 &&
      f.action !== 'ragdoll' &&
      f.action !== 'beg' &&
      f.freezeTimer <= 0 &&
      (f.statusEffects?.sleep ?? 0) <= 0 &&
      Math.random() < dt * 0.14
    ) {
      this.speakLine(f, 'chat');
    }

    // Unique Archetype Low-HP Injury Emissions (Sparks, Embers, Frost, Acid, Smoke, Blood)
    const hpRatio = f.hp / f.maxHp;
    if (hpRatio < 0.45) {
      if (this.goreEnabled && Math.random() < dt * 4.5) {
        this.spawnParticle(
          f.x + (Math.random() - 0.5) * 14,
          f.y - 12,
          (Math.random() - 0.5) * 35,
          20,
          '#b91c1c',
          2.5,
          0.55,
          'blood'
        );
      }
    }

    if (f.haloTimer > 0) {
      f.haloTimer -= dt;
      f.haloTickTimer -= dt;
      if (f.haloTickTimer <= 0) {
        f.haloTickTimer = 0.45;
        for (let i = 0; i < this.fighters.length; i++) {
          const other = this.fighters[i];
          if (!isHostile(f, other, this.ffaMode) || other.action === 'dead') continue;
          if (Math.hypot(other.x - f.x, other.y - f.y) < 145) {
            this.spawnLightning(f.x, f.y - 20, other.x, other.y - 18, '#60a5fa', 2.5);
            this.applyHitWithEffects(f, other, 10, 140, -90, 0, f.x, false, '#60a5fa', 'shock', 1.4);
            break;
          }
        }
      }
    }

    const cdRate = (f.statusEffects?.haste ?? 0) > 0 ? 1.45 : (f.statusEffects?.sonic_ring ?? 0) > 0 ? 0.65 : 1.0;
    for (let i = 0; i < f.specialCooldowns.length; i++) {
      if (f.specialCooldowns[i] > 0) {
        f.specialCooldowns[i] = Math.max(0, f.specialCooldowns[i] - dt * cdRate);
      }
    }

    // Periodic retreat urge when low HP
    if (f.retreatTimer > 0) {
      f.retreatTimer -= dt;
    } else if (hpRatio < ARCHETYPES[f.archetypeId].retreatHpRatio && Math.random() < dt * 0.6) {
      f.retreatTimer = 1.3;
    }
  }

  private updateFighterAiAndActions(f: Fighter, dt: number, bounds: ArenaBounds) {
    const def = ARCHETYPES[f.archetypeId];
    const effectiveSpecials = getFighterEffectiveSpecials(f);
    const activeEvo = getActiveEvolutionDef(f.archetypeId, f.evolutionStage);
    const evoGlow = activeEvo?.glowColor ?? def.glowColor;
    const effScale = def.scale * getFighterScaleMultiplier(f);

    // Record additive weapon swing trail ribbon during active swings, aerial shots, and animated finishers
    if (
      f.action === 'basic_active' ||
      f.action === 'special_active' ||
      f.action === 'finisher_active' ||
      f.action === 'air_shoot' ||
      f.action === 'grab_throw'
    ) {
      const hand = f.nodes[NODE_HAND_R] ?? f.nodes[NODE_HEAD];
      const baseTrail = activeEvo?.auraColor ?? def.auraColor ?? evoGlow;
      const spColor =
        f.action === 'finisher_active'
          ? def.finisher.color
          : f.activeSpecialIndex >= 0
            ? effectiveSpecials[f.activeSpecialIndex]?.accentColor ?? baseTrail
            : baseTrail;
      if (!def.swarm) {
        f.weaponTrail.push({ x: hand.x + f.facing * 10 * effScale, y: hand.y - 6 * effScale, color: spColor });
        if (f.weaponTrail.length > 13) f.weaponTrail.shift();
      }
    } else if (f.weaponTrail.length > 0) {
      f.weaponTrail.shift();
      if (f.weaponTrail.length > 0) f.weaponTrail.shift();
    }

    const isSleep = (f.statusEffects?.sleep ?? 0) > 0;
    const isTeleHold = (f.statusEffects?.tele_hold ?? 0) > 0 || (f.statusEffects?.wind_shear ?? 0) > 0;

    // Ragdoll -> wait until velocity settles slightly before realistic two-stage 'getup' or agile 'Tech Roll'
    if (f.action === 'ragdoll') {
      f.ragdollTimer -= dt;
      const settled = Math.hypot(f.vx, f.vy) < 95 || f.ragdollTimer < -1.0;
      if (f.ragdollTimer <= 0 && f.grounded && settled && f.freezeTimer <= 0 && f.stunTimer <= 0 && !isSleep && !isTeleHold) {
        if ((def.evadeChance ?? 0) > 0 && Math.random() < (def.evadeChance ?? 0) * 0.45 && (f.statusEffects?.cripple ?? 0) <= 0) {
          // Agile Tech Roll recovery!
          f.action = 'evade';
          f.actionTimer = 0;
          f.actionDuration = 0.22;
          f.invulnTimer = 0.28;
          f.vy = 0;
          f.y = bounds.floorY - 34 * def.scale;
          f.vx = -f.facing * 420;
          sound.playEvade();
          this.spawnAfterimage(f, def.glowColor);
          this.spawnFloater(f.x, f.y - 54 * def.scale, 'TECH!', '#7dd3fc', 0.85);
        } else {
          f.action = 'getup';
          f.actionTimer = 0;
          const knockdownSlow = (f.statusEffects?.knockdown ?? 0) > 0 ? 0.28 : 0;
          f.actionDuration = Math.min(1.05, 0.54 + def.mass * 0.14 + knockdownSlow);
          f.getupFromY = f.y;
          f.invulnTimer = 0.32;
          f.vy = 0;
          this.spawnBurst(f.x, bounds.floorY - 3, '#94a3b8', 4, 65, 'smoke');
        }
      }
      return;
    }

    // Frozen, Stunned, Asleep, or Telekinetically Held fighters cannot advance actions or start attacks
    if (f.freezeTimer > 0 || f.stunTimer > 0 || isSleep || isTeleHold) {
      if (f.action === 'basic_windup' || f.action === 'special_windup' || f.action === 'block' || f.action === 'charge') {
        f.action = 'idle';
      }
      f.isFlying = false;
      this.breakerActiveIds.delete(f.id);
      return;
    }

    if (f.action === 'getup') {
      f.actionTimer += dt;
      if (f.actionTimer >= f.actionDuration) {
        f.action = 'idle';
        f.y = bounds.floorY - 34 * def.scale;
        f.squashX = 1.08;
        f.squashY = 0.92;
      }
      return;
    }

    if (f.action === 'evade') {
      f.actionTimer += dt;
      if (Math.random() < dt * 24) {
        this.spawnAfterimage(f, def.glowColor);
      }
      if (f.actionTimer >= f.actionDuration) {
        f.action = 'idle';
        f.vx *= 0.45;
      }
      return;
    }

    if (f.action === 'beg') {
      f.actionTimer += dt;
      f.begTimer -= dt;
      f.vx = 0;
      if (f.begTimer <= 0) {
        f.action = 'retreat';
        f.retreatTimer = 1.3;
      }
      return;
    }

    // Advance active combat state timers
    if (f.action === 'parry_flash') {
      f.actionTimer += dt;
      if (f.actionTimer >= f.actionDuration) {
        f.action = 'idle';
      }
      return;
    }

    if (f.action === 'basic_windup') {
      f.actionTimer += dt;
      if (f.actionTimer >= f.actionDuration) {
        const comboIdx = f.comboStep % activeCombo(def, f).length;
        const stepDef = activeCombo(def, f)[comboIdx];
        f.action = 'basic_active';
        f.actionTimer = 0;
        f.actionDuration = def.basicActive;
        f.basicDidHit = false;

        if (def.rangedBasicKind === 'arrow' || def.rangedBasicKind === 'pebble' || def.rangedBasicKind === 'feather_dart' || def.rangedBasicKind === 'wind_bolt') {
          sound.playBowShot();
        } else if (def.rangedBasicKind === 'bolt' || def.rangedBasicKind === 'bullet' || def.rangedBasicKind === 'rifle_round') {
          sound.playCrossbow();
        } else if (def.rangedBasicKind === 'scatter') {
          sound.playRailgun();
        } else if (def.rangedBasicKind) {
          const magicKind =
            def.rangedBasicKind === 'ice_lance'
              ? 'ice'
              : def.rangedBasicKind === 'acid_flask' || def.rangedBasicKind === 'slime_glob' || def.rangedBasicKind === 'venom_glob' || def.rangedBasicKind === 'acid_orb'
                ? 'acid'
                : def.rangedBasicKind === 'fireball' || def.rangedBasicKind === 'soul_skull'
                  ? 'fire'
                  : 'arcane';
          sound.playMagicCast(magicKind);
        } else {
          sound.playComboStep(comboIdx, stepDef.animStyle === 'slam' || stepDef.animStyle === 'bite');
        }

        // Forward step-in lunge for melee combos so strikes feel weighty and kinetic
        if (!def.rangedBasicKind && f.rootTimer <= 0) {
          f.vx = f.facing * Math.min(285, 132 + comboIdx * 38);
        }

        const stepAura = activeEvo?.auraColor ?? (comboIdx >= 2 ? def.glowColor : def.primaryColor);
        if (!f.grounded) {
          // Aerial follow-up micro-hang + sonic ring beneath attacker
          f.vy = Math.min(f.vy, -75);
          this.spawnRing(f.x, f.y + 8, 36 * effScale, stepAura, 0.2, 2.5);
          this.spawnAfterimage(f, stepAura);
        } else if (comboIdx >= 2) {
          this.spawnAfterimage(f, stepAura);
        }

        const arcRadius =
          (def.basicRange + (stepDef.rangeBonus ?? 0)) *
          (stepDef.animStyle === 'slam' || stepDef.animStyle === 'uppercut' || stepDef.animStyle === 'spin' ? 1.05 : 0.86);
        const arcStyle =
          stepDef.animStyle === 'shot' || stepDef.animStyle === 'burst'
            ? undefined
            : stepDef.animStyle === 'bite'
              ? 'claw'
              : stepDef.animStyle;
        if (arcStyle) {
          this.spawnSlashArc(
            f.x + f.facing * (arcStyle === 'thrust' ? 34 : 25) * def.scale,
            f.y - (arcStyle === 'uppercut' ? 25 : arcStyle === 'slam' ? 14 : 18) * def.scale,
            arcRadius,
            stepAura,
            f.facing,
            arcStyle,
            comboIdx
          );
          // Kinetic swing sparks burst from every basic strike
          this.spawnDirectionalSparks(
            f.x + f.facing * 26 * effScale,
            f.y - 20 * effScale,
            f.facing,
            stepAura,
            comboIdx >= 2 ? 7 : 4,
            210
          );
        }
      }
      return;
    }

    if (f.action === 'basic_active') {
      f.actionTimer += dt;
      if (!f.basicDidHit) {
        f.basicDidHit = true;
        this.executeBasicStrike(f);
      }
      if (f.actionTimer >= f.actionDuration) {
        f.action = 'recovery';
        f.actionTimer = 0;
        const profileTempo = getFighterAiProfile(f.archetypeId).attackTempo;
        const inCombo = f.comboWindowTimer > 0 && f.comboCount > 0;
        const airChain = !f.grounded && inCombo;
        // Brief recoveries: fighters get back to moving almost at once; the cooldown gates the next swing, not movement
        f.actionDuration = (airChain ? 0.07 : inCombo ? 0.1 : 0.14) / Math.max(0.75, profileTempo);
        f.basicCooldownTimer = airChain
          ? Math.max(0.22, (def.basicCooldown * 0.26) / profileTempo)
          : inCombo
            ? Math.max(0.4, (def.basicCooldown * 0.48) / profileTempo)
            : (def.basicCooldown * 0.62) / Math.max(0.75, profileTempo);
      }
      return;
    }

    if (f.action === 'special_windup') {
      f.actionTimer += dt;
      const sp = effectiveSpecials[f.activeSpecialIndex];
      if (!sp) {
        f.action = 'idle';
        this.breakerActiveIds.delete(f.id);
        return;
      }
      // Subtle windup charge particles
      if (Math.random() < 0.45) {
        this.spawnParticle(
          f.x + (Math.random() - 0.5) * 32,
          f.y - 20 + (Math.random() - 0.5) * 32,
          0,
          -40,
          sp.accentColor,
          3.2,
          0.25,
          'ember'
        );
      }
      if (f.actionTimer >= f.actionDuration) {
        f.action = 'special_active';
        f.actionTimer = 0;
        f.actionDuration = sp.activeTime;
        f.specialDidTrigger = false;
        f.pendingHitTargetIds.clear();
        this.onSpecialStart(f, sp);
      }
      return;
    }

    if (f.action === 'special_active') {
      f.actionTimer += dt;
      const sp = effectiveSpecials[f.activeSpecialIndex];
      if (!sp) {
        f.action = 'idle';
        this.breakerActiveIds.delete(f.id);
        this.specialChargeBoost.delete(f.id);
        return;
      }
      this.onSpecialTick(f, sp, dt);
      if (f.actionTimer >= f.actionDuration) {
        f.action = 'recovery';
        f.actionTimer = 0;
        f.actionDuration = Math.min(sp.recoveryTime, sp.isUltimate ? 0.45 : 0.28);
        f.specialCooldowns[f.activeSpecialIndex] = sp.cooldown;
        f.specialGlobalCooldown = 1.1 + Math.random() * 0.6;
        f.activeSpecialIndex = -1;
        this.breakerActiveIds.delete(f.id);
        this.specialChargeBoost.delete(f.id);
      }
      return;
    }

    if (f.action === 'recovery') {
      f.actionTimer += dt;
      // Second half of a recovery: start drifting back into spacing so the fighter flows into its next move
      if (f.actionTimer > f.actionDuration * 0.45 && f.grounded && f.rootTimer <= 0 && f.grabbingTargetId === null) {
        const foe = findNearestEnemy(f, this.fighters, this.ffaMode);
        if (foe) {
          const gap = Math.abs(foe.x - f.x);
          const toward: 1 | -1 = foe.x >= f.x ? 1 : -1;
          const want = gap < def.preferredMinRange ? -toward : gap > def.basicRange * 1.25 ? toward : 0;
          if (want !== 0) f.vx += (want * def.moveSpeed * 0.5 - f.vx) * Math.min(1, dt * 10);
        }
      }
      if (f.actionTimer >= f.actionDuration) {
        f.action = 'idle';
      }
      return;
    }

    // Active Grapple Hold / Drag / Beatdown / Bite: pin victim, execute sub-action, or unleash throw!
    if (f.action === 'grab_hold' || f.action === 'grab_drag' || f.action === 'grab_beatdown' || f.action === 'grab_bite') {
      const victim = f.grabbingTargetId !== null ? this.fighters.find((o) => o.id === f.grabbingTargetId) ?? null : null;
      if (!victim || victim.action === 'dead' || f.stunTimer > 0 || f.freezeTimer > 0) {
        this.releaseGrapple(f, victim);
        return;
      }
      const prevTimer = f.grabTimer;
      f.grabTimer += dt;
      const anchor = getGrappleHoldAnchor(f, victim, bounds);
      victim.x = anchor.x;
      victim.y = anchor.y;
      victim.vx = 0;
      victim.vy = 0;
      victim.grounded = f.action === 'grab_drag';
      victim.facing = f.action === 'grab_drag' ? f.dragDir : ((f.facing * -1) as 1 | -1);

      // Victim grapple break-free struggle check (harder to escape mid-beatdown/bite)
      if (
        f.action === 'grab_hold' &&
        f.grabTimer >= 0.34 &&
        f.grabPummelsDone === 1 &&
        victim.stunTimer <= 0 &&
        victim.freezeTimer <= 0 &&
        victim.hp / Math.max(1, victim.maxHp) > 0.32 &&
        Math.random() < Math.min(0.28, 0.14 * (ARCHETYPES[victim.archetypeId].mass / Math.max(0.5, def.mass)))
      ) {
        sound.playGrappleBreak();
        this.releaseGrapple(f, victim);
        applyImpulseToFighter(f, -f.facing * 260, -120, 0);
        applyImpulseToFighter(victim, f.facing * 260, -140, 0);
        this.spawnRing((f.x + victim.x) * 0.5, f.y - 20, 62, '#38bdf8', 0.24, 3);
        this.spawnFloater(victim.x, victim.y - 68, 'BREAK FREE!', '#38bdf8', 1.0);
        return;
      }

      if (f.action === 'grab_drag') {
        f.vx = f.dragDir * 245;
        f.facing = f.dragDir;
        if (Math.floor(prevTimer * 7) !== Math.floor(f.grabTimer * 7)) {
          sound.playDragScrape();
          this.spawnGroundDust(victim.x, bounds.floorY, -f.dragDir, 6, '#cbd5e1');
          this.spawnBurst(victim.x, bounds.floorY - 4, '#fb923c', 4, 140, 'spark');
          this.applyHitWithEffects(f, victim, Math.max(4, Math.round(def.basicDamage * 0.28)), 0, 0, 0, f.x, true, '#fb923c');
        }
        // Slam straight into wall if dragged near arena boundary!
        if (f.x <= bounds.left + 58 || f.x >= bounds.right - 58) {
          this.executeGrappleThrow(f, victim, bounds);
          return;
        }
      } else if (f.action === 'grab_beatdown') {
        const stepMarks = [0.16, 0.34, 0.52];
        for (let m = 0; m < stepMarks.length; m++) {
          if (f.grabPummelsDone === m && f.grabTimer >= stepMarks[m]) {
            f.grabPummelsDone = m + 1;
            sound.playBeatdownKnee();
            this.spawnImpactFlash(victim.x, victim.y - 18, def.glowColor, 1.1);
            this.spawnBurst(victim.x, victim.y - 18, def.glowColor, 8, 220, 'spark');
            this.applyHitWithEffects(f, victim, Math.max(6, Math.round(def.basicDamage * 0.42)), 0, 0, 0, f.x, true, def.glowColor);
            if (m === 0) this.spawnFloater(victim.x, victim.y - 56, 'KNEE!', '#fb923c', 0.9);
            else if (m === 2) this.spawnFloater(victim.x, victim.y - 62, 'HEADBUTT!', '#ef4444', 1.0);
            break;
          }
        }
      } else if (f.action === 'grab_bite') {
        const biteMarks = [0.16, 0.4];
        for (let m = 0; m < biteMarks.length; m++) {
          if (f.grabPummelsDone === m && f.grabTimer >= biteMarks[m]) {
            f.grabPummelsDone = m + 1;
            sound.playBiteCrunch();
            const biteDmg = Math.max(8, Math.round(def.basicDamage * 0.55));
            const res = this.applyHitWithEffects(f, victim, biteDmg, 0, 0, 0, f.x, true, '#ef4444', 'bleed', 2.4);
            const heal = Math.max(2, Math.round((res.finalDamage || biteDmg) * 0.38));
            f.hp = Math.min(f.maxHp, f.hp + heal);
            if (this.goreEnabled) {
              this.spawnBloodSpray(victim.x, victim.y - 20, -f.facing, 9, true, false);
            }
            this.spawnFloater(victim.x, victim.y - 58, `BITE! +${heal}`, '#f43f5e', 0.95);
            break;
          }
        }
      } else {
        // Spin throw clips nearby bystanders while whirling
        if (f.grabType === 'spin' && Math.floor(prevTimer * 6) !== Math.floor(f.grabTimer * 6)) {
          sound.playThrowWhoosh();
          for (const bystander of this.fighters) {
            if (bystander.id === victim.id || !isHostile(f, bystander, this.ffaMode) || bystander.action === 'dead') continue;
            if (Math.hypot(bystander.x - f.x, bystander.y - f.y) <= 85) {
              this.applyHitWithEffects(f, bystander, 14, (bystander.x >= f.x ? 1 : -1) * 340, -190, 0.45, f.x, false, '#fbbf24');
            }
          }
        }
        // Classic clinch pummel midway through hold
        if (f.grabType !== 'air_slam' && f.grabType !== 'izuna_drop' && f.grabTimer >= 0.22 && f.grabPummelsDone === 0) {
          f.grabPummelsDone = 1;
          sound.playPummel();
          this.applyHitWithEffects(f, victim, Math.max(6, Math.round(def.basicDamage * 0.5)), 0, 0, 0, f.x, true, def.glowColor);
          this.spawnFloater(victim.x, victim.y - 54, 'PUMMEL!', '#fb923c', 0.85);
        }
      }

      if (f.grabTimer >= f.grabDuration) {
        this.executeGrappleThrow(f, victim, bounds);
      }
      return;
    }

    if (f.action === 'grab_throw') {
      f.actionTimer += dt;
      if (f.grabType === 'izuna_drop' && !f.grounded) {
        f.vy = Math.max(f.vy, 480);
      }
      if (f.actionTimer >= f.actionDuration) {
        f.action = 'recovery';
        f.actionTimer = 0;
        f.actionDuration = 0.2;
      }
      return;
    }

    if (f.action === 'air_shoot') {
      f.actionTimer += dt;
      f.vy = Math.min(f.vy, 38); // brief mid-air hang while firing
      if (f.actionTimer >= 0.11 && !f.basicDidHit) {
        f.basicDidHit = true;
        this.executeAerialShot(f);
      }
      if (f.actionTimer >= f.actionDuration) {
        const profileTempo = getFighterAiProfile(f.archetypeId).attackTempo;
        f.action = 'recovery';
        f.actionTimer = 0;
        f.actionDuration = 0.12 / Math.max(0.75, profileTempo);
        f.basicCooldownTimer = Math.max(0.32, (def.basicCooldown * 0.34) / profileTempo);
      }
      return;
    }

    if (f.action === 'finisher_active') {
      const prevT = f.actionTimer;
      f.actionTimer += dt;
      const finVictim = f.finisherTargetId !== null ? this.fighters.find((o) => o.id === f.finisherTargetId) ?? null : null;
      const p = f.actionDuration > 0 ? Math.min(1, f.actionTimer / f.actionDuration) : 1;
      // Phase 1: rush / dash toward the defeated target
      if (p < 0.35 && finVictim) {
        const dxV = finVictim.x - f.x;
        f.facing = dxV >= 0 ? 1 : -1;
        if (Math.abs(dxV) > 48) {
          f.vx = f.facing * 520;
        } else {
          f.vx *= 0.6;
        }
        if (Math.floor(prevT * 18) !== Math.floor(f.actionTimer * 18)) {
          this.spawnAfterimage(f, def.finisher.color);
        }
      } else {
        f.vx *= 0.7;
      }
      // Phase 2: execute signature finishing burst at impact peak!
      if (p >= 0.36 && !f.specialDidTrigger) {
        f.specialDidTrigger = true;
        this.executeFinisherPeak(f, finVictim);
      }
      if (f.actionTimer >= f.actionDuration) {
        f.action = 'idle';
        f.finisherTargetId = null;
      }
      return;
    }

    if (f.action === 'air_slam') {
      f.actionTimer += dt;
      f.vy = Math.max(f.vy, 580);
      f.vx = f.facing * 210;
      const slamTarget = findNearestEnemy(f, this.fighters, this.ffaMode);
      if (slamTarget && Math.hypot(slamTarget.x - f.x, slamTarget.y - f.y) <= 68 && f.actionTimer >= 0.06) {
        sound.playAirSpike();
        this.applyHitWithEffects(f, slamTarget, Math.round(def.basicDamage * 1.45), f.facing * 220, 560, 0.85, f.x, false, def.glowColor);
        this.spawnRing(slamTarget.x, slamTarget.y, 76, '#fb923c', 0.28, 4.5);
        this.spawnFloater(slamTarget.x, slamTarget.y - 60, 'AIR SPIKE!', '#fb923c', 1.15);
        f.action = 'recovery';
        f.actionTimer = 0;
        f.actionDuration = 0.24;
        return;
      }
      if (f.grounded || f.actionTimer >= 0.65) {
        sound.playFloorSlam();
        this.spawnGroundDust(f.x, bounds.floorY, 0, 12, '#cbd5e1');
        this.spawnRing(f.x, bounds.floorY - 4, 88, def.glowColor, 0.28, 4.5);
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) <= 92) {
            this.applyHitWithEffects(f, other, Math.round(def.basicDamage * 1.2), (other.x >= f.x ? 1 : -1) * 320, -240, 0.58, f.x, false, def.glowColor);
          }
        }
        f.action = 'recovery';
        f.actionTimer = 0;
        f.actionDuration = 0.26;
      }
      return;
    }

    if (f.action === 'taunt') {
      f.actionTimer += dt;
      f.vx = 0;
      if (f.actionTimer >= f.actionDuration) {
        f.superMeter = Math.min(100, f.superMeter + 12);
        f.action = 'idle';
      }
      return;
    }

    if (f.action === 'charge') {
      this.tickChargeAction(f, dt, bounds);
      return;
    }

    // Grabbed victim is pinned by grappler
    if (f.grabbedById !== null) {
      return;
    }

    const profile = getFighterAiProfile(f.archetypeId);
    let cmd = this.cachedAiCmds.get(f.id);
    // Think ~10-16 times a second. Reaction delays live inside the AI (per threat), so they never gate
    // ordinary movement; a fighter that just came out of an action re-thinks immediately.
    if (!cmd || f.aiThinkTimer <= 0 || f.action === 'block' || f.action === 'idle') {
      cmd = decideFighterAi(
        f,
        this.fighters,
        bounds.left + bounds.right,
        Math.random,
        this.ffaMode,
        this.projectiles,
        this.hazards,
        this.simClock
      );
      this.cachedAiCmds.set(f.id, cmd);
      f.aiThinkTimer = 0.06 + Math.min(0.05, profile.reactionTime * 0.15) + Math.random() * 0.02;
    }
    f.facing = cmd.newFacing;
    // One-shot intents fire once; the cached command keeps only its movement until the next think
    const oneShot = { ...cmd };
    cmd.wantEvade = false;
    cmd.wantBackdash = false;
    cmd.wantShove = false;
    cmd.wantVault = false;
    cmd.wantGrab = false;
    cmd.wantAirExtendJump = false;
    cmd.wantAirShoot = false;
    cmd.wantComboDash = false;
    cmd.wantAirSlam = false;
    cmd.wantAirChase = false;
    cmd.wantGroundPound = false;
    cmd.wantTaunt = false;
    cmd.wantBeg = false;
    cmd.wantJump = false;
    cmd.triggerBasic = false;
    cmd.triggerSpecialIndex = -1;
    cmd.wantParry = false;
    cmd.wantMeditate = false;
    cmd.wantChargeAttack = false;
    cmd.wantAuraCharge = false;
    cmd.wantTransform = false;
    cmd.wantDash = false;
    cmd.wantRage = false;
    cmd.leadAim = false;
    cmd = oneShot;

    if (cmd.wantTransform && this.transformAscended(f)) return;
    if ((cmd.wantMeditate || cmd.wantChargeAttack || cmd.wantAuraCharge) && f.grounded && f.rootTimer <= 0) {
      this.startChargeAction(f, cmd.wantMeditate ? 'meditate' : cmd.wantChargeAttack ? 'attack' : 'aura');
      return;
    }
    if (cmd.wantRage) {
      this.applyStatusEffect(f, 'rage', 4.5);
      f.tauntCooldown = Math.max(f.tauntCooldown, 4);
      this.spawnRing(f.x, f.y - 20, 90, '#dc2626', 0.35, 5);
      this.spawnBurst(f.x, f.y - 24, '#ef4444', 12, 220, 'ember');
      this.spawnFloater(f.x, f.y - 76 * def.scale, 'RAGE!', '#ef4444', 1.05);
      this.trauma = Math.min(1, this.trauma + 0.2);
      sound.playCreatureRoar(true);
    }
    if (cmd.leadAim) f.aimLead = true;
    if (cmd.wantParry && f.action !== 'block') f.blockTimer = 0;
    if (cmd.wantDash && f.grounded && f.rootTimer <= 0 && f.evadeCooldown <= 0) {
      // Burst dash: a fast committed step in, leaving an afterimage (no invulnerability)
      f.action = 'evade';
      f.actionTimer = 0;
      f.actionDuration = 0.2;
      f.evadeCooldown = Math.max(f.evadeCooldown, 0.7);
      f.facing = cmd.evadeDir;
      f.vx = cmd.evadeDir * Math.max(520, def.moveSpeed * 2.4 * profile.speedProfile);
      f.vy = -60;
      this.spawnAfterimage(f, def.auraColor);
      this.spawnGroundDust(f.x, bounds.floorY, -cmd.evadeDir, 6, '#cbd5e1');
      sound.playDash();
      return;
    }

    if (cmd.wantBackdash && f.grounded && f.rootTimer <= 0) {
      // Short hop back out of reach: fast, readable, no invulnerability
      f.action = 'evade';
      f.actionTimer = 0;
      f.actionDuration = 0.16;
      f.evadeCooldown = Math.max(f.evadeCooldown, 0.55);
      f.vx = cmd.evadeDir * Math.max(380, def.moveSpeed * 1.9 * profile.speedProfile);
      f.vy = -120;
      f.grounded = false;
      sound.playDash();
      this.spawnBurst(f.x, bounds.floorY - 4, '#cbd5e1', 4, 90, 'smoke');
      return;
    }

    if (cmd.wantShove) {
      const tgt = findNearestEnemy(f, this.fighters, this.ffaMode, profile.intelligence);
      if (tgt && tgt.action !== 'dead' && tgt.grabbedById === null && Math.abs(tgt.x - f.x) <= 72 && Math.abs(tgt.y - f.y) <= 60) {
        this.performShove(f, tgt, cmd.shoveKind, bounds);
        return;
      }
    }

    if (cmd.wantEvade) {
      f.action = 'evade';
      f.actionTimer = 0;
      f.actionDuration = 0.24;
      f.evadeCooldown = 1.65;
      f.invulnTimer = 0.24;
      f.vx = cmd.evadeDir * Math.max(430, def.moveSpeed * 2.15 * profile.speedProfile);
      sound.playEvade();
      sound.playDash();
      this.spawnAfterimage(f, def.glowColor);
      this.spawnBurst(f.x, bounds.floorY - 4, '#bae6fd', 6, 120, 'smoke');
      return;
    }

    if (cmd.wantVault && f.grounded && f.rootTimer <= 0) {
      f.lastVaultCooldown = 1.8;
      f.jumpCooldown = Math.max(f.jumpCooldown, 0.8);
      f.vy = -Math.max(470, def.jumpForce * 0.86);
      f.vx = f.facing * Math.max(360, def.moveSpeed * 1.45);
      f.grounded = false;
      f.invulnTimer = Math.max(f.invulnTimer, 0.22);
      sound.playJump();
      sound.playDash();
      this.spawnAfterimage(f, def.glowColor);
      this.spawnFloater(f.x, f.y - 62 * effScale, 'VAULT!', '#7dd3fc', 0.9);
      return;
    }

    if (cmd.wantGrab) {
      const grabTgt = findNearestEnemy(f, this.fighters, this.ffaMode, profile.intelligence);
      if (grabTgt && grabTgt.action !== 'dead' && grabTgt.grabbedById === null && grabTgt.grabbingTargetId === null && Math.hypot(grabTgt.x - f.x, grabTgt.y - f.y) <= 84) {
        this.startGrapple(f, grabTgt, bounds);
        return;
      }
    }

    if (cmd.wantAirExtendJump && !f.grounded && f.airJumpsUsed < 2) {
      f.airJumpsUsed += 1;
      f.vy = -Math.max(430, def.jumpForce * 0.85);
      f.vx = f.facing * Math.max(230, def.moveSpeed * 1.15);
      sound.playJump();
      this.spawnRing(f.x, f.y + 18, 44, def.glowColor, 0.22, 3);
      this.spawnAfterimage(f, def.glowColor);
      this.spawnFloater(f.x, f.y - 54 * effScale, 'DOUBLE JUMP!', '#38bdf8', 0.88);
      return;
    }

    if (cmd.wantAirShoot) {
      if (f.grounded && cmd.wantJump) {
        f.jumpCooldown = 1.15;
        f.vy = -Math.max(465, def.jumpForce * 0.9);
        f.vx = f.facing * Math.max(150, def.moveSpeed * 0.75);
        f.grounded = false;
        sound.playJump();
        this.spawnBurst(f.x, bounds.floorY - 4, '#cbd5e1', 5, 95, 'smoke');
      }
      f.action = 'air_shoot';
      f.actionTimer = 0;
      f.actionDuration = 0.28 / Math.max(0.75, profile.attackTempo);
      f.basicDidHit = false;
      return;
    }

    if (cmd.wantComboDash) {
      f.action = 'evade';
      f.actionTimer = 0;
      f.actionDuration = 0.16;
      f.evadeCooldown = 0.85;
      f.invulnTimer = Math.max(f.invulnTimer, 0.14);
      f.vx = f.facing * Math.max(470, def.moveSpeed * 2.15 * profile.speedProfile);
      sound.playDash();
      this.spawnAfterimage(f, def.glowColor);
      this.spawnFloater(f.x, f.y - 56 * effScale, 'CHAIN DASH!', '#f472b6', 0.9);
      return;
    }

    if (cmd.wantAirSlam && !f.grounded) {
      f.action = 'air_slam';
      f.actionTimer = 0;
      f.actionDuration = 0.55;
      sound.playDash();
      return;
    }

    if (cmd.wantAirChase && f.grounded) {
      f.airChaseCooldown = 1.25;
      f.jumpCooldown = 0.95;
      f.vy = -Math.max(495, def.jumpForce * 0.96);
      f.vx = f.facing * Math.max(270, def.moveSpeed * 1.25);
      f.grounded = false;
      sound.playAirLaunch();
      this.spawnBurst(f.x, bounds.floorY - 4, def.glowColor, 6, 130, 'spark');
      return;
    }

    if (cmd.wantGroundPound) {
      const downedTgt = findNearestEnemy(f, this.fighters, this.ffaMode, profile.intelligence);
      if (downedTgt && downedTgt.action === 'ragdoll' && Math.abs(downedTgt.x - f.x) <= 72) {
        sound.playGroundPound();
        f.basicCooldownTimer = Math.max(0.85, def.basicCooldown * 0.75);
        this.applyHitWithEffects(f, downedTgt, Math.round(def.basicDamage * 1.1), f.facing * 120, -140, 0.35, f.x, true, def.glowColor);
        this.spawnRing(downedTgt.x, bounds.floorY - 4, 48, '#ef4444', 0.22, 3);
        this.spawnFloater(downedTgt.x, downedTgt.y - 52, 'GROUND POUND!', '#f87171', 0.95);
        return;
      }
    }

    if (cmd.wantTaunt) {
      f.action = 'taunt';
      f.actionTimer = 0;
      f.actionDuration = 0.55;
      f.tauntCooldown = 8.0;
      sound.playTaunt();
      this.speakLine(f, 'taunt', true);
      return;
    }

    if (cmd.wantBeg) {
      f.action = 'beg';
      f.actionTimer = 0;
      f.begTimer = 2.1;
      f.begCooldown = 7.5;
      f.vx = 0;
      this.speakLine(f, 'beg', true);
      return;
    }

    if (cmd.wantBlock) {
      if (f.action !== 'block') {
        f.action = 'block';
        f.blockTimer = 0;
      } else {
        f.blockTimer += dt;
      }
      return;
    } else if (f.action === 'block') {
      f.blockCooldown = 0.45;
      f.action = 'idle';
    }

    // Bounded flight steering strictly for genuinely winged creatures
    if (def.canFly && cmd.wantFly && f.flightEnergy > 14 && f.rootTimer <= 0) {
      if (!f.isFlying) {
        f.isFlying = true;
        if (f.grounded) {
          f.vy = -265;
          f.grounded = false;
          this.spawnBurst(f.x, bounds.floorY - 4, evoGlow, 7, 115, 'ember');
        }
      }
      const flyTarget = findNearestEnemy(f, this.fighters, this.ffaMode, profile.intelligence);
      const desiredY = flyTarget
        ? Math.max(bounds.top + 86 * effScale, Math.min(bounds.floorY - 96 * effScale, flyTarget.y - 26))
        : bounds.floorY - 125 * effScale;
      const dyAir = desiredY - f.y;
      f.vy += Math.max(-420, Math.min(420, dyAir * 4.5)) * dt;
    } else if (f.isFlying && (!cmd.wantFly || f.flightEnergy <= 1)) {
      f.isFlying = false;
    }

    if (cmd.triggerSpecialIndex >= 0 && !this.specialUsable(f, cmd.triggerSpecialIndex)) cmd.triggerSpecialIndex = -1;
    if (cmd.triggerSpecialIndex >= 0) {
      if (f.comboWindowTimer > 0 && f.comboCount >= 1) {
        f.comboCount += 1;
        f.comboDisplayTimer = 1.9;
        f.comboWindowTimer = 1.45;
      }
      this.startSpecial(f, cmd.triggerSpecialIndex);
      return;
    }

    if (cmd.triggerBasic) {
      // A new string picks one of the fighter's combo chains for the situation
      if (f.comboStep === 0) f.comboChain = pickComboChain(def, f, findNearestEnemy(f, this.fighters, this.ffaMode));
      f.action = 'basic_windup';
      f.actionTimer = 0;
      const hasteWindup = (f.statusEffects?.haste ?? 0) > 0 ? 0.78 : (f.statusEffects?.frostbite ?? 0) > 0 ? 1.32 : 1.0;
      const tempoMult = 1 / Math.max(0.72, profile.attackTempo);
      // Per-hit tempo from the fighter's combo kit (comboKits.ts) layered on the AI profile tempo
      const stepTempo = activeCombo(def, f).length ? activeCombo(def, f)[f.comboStep % activeCombo(def, f).length].pose?.t ?? 1 : 1;
      f.actionDuration = def.basicWindup * (f.comboCount > 0 ? 0.72 : 1) * hasteWindup * tempoMult * Math.max(0.6, Math.min(1.5, stepTempo));
      f.squashX = 1.1;
      f.squashY = 0.9;
      return;
    }

    if (cmd.moveDir !== 0 && f.rootTimer <= 0) {
      const slowMult =
        (f.slowTimer > 0 || (f.statusEffects?.frostbite ?? 0) > 0 || (f.statusEffects?.shadow_bind ?? 0) > 0 ? 0.55 : 1.0) *
        ((f.statusEffects?.cripple ?? 0) > 0 ? 0.5 : 1.0);
      const hasteMult = (f.statusEffects?.haste ?? 0) > 0 ? 1.35 : 1.0;
      const injSpeed = getInjurySpeedMultiplier(f);
      const speedMult =
        (cmd.wantRetreat || f.fearTimer > 0 ? 1.12 : 1.0) *
        slowMult *
        hasteMult *
        injSpeed *
        profile.speedProfile *
        getFighterSpeedMultiplier(f);
      const scale = Number.isFinite(cmd.moveScale) ? Math.max(0.25, Math.min(1.35, cmd.moveScale)) : 1;
      const targetVx = cmd.moveDir * def.moveSpeed * speedMult * scale;
      if (f.grounded) {
        // Quick acceleration instead of instant snaps keeps footsies smooth and jitter-free
        f.vx += (targetVx - f.vx) * Math.min(1, dt * 16);
      } else {
        f.vx += (targetVx - f.vx) * Math.min(1, dt * 4);
      }
      const wasRetreat = f.action === 'retreat';
      f.action = cmd.wantRetreat || f.fearTimer > 0 ? 'retreat' : 'advance';
      if (cmd.wantRetreat && !wasRetreat && f.hp / f.maxHp < 0.45 && Math.random() < 0.55) {
        this.speakLine(f, 'flee');
      }
      if (cmd.wantRetreat && Math.random() < dt * 14) {
        this.spawnParticle(f.x - f.facing * 12, bounds.floorY - 4, -f.vx * 0.15, -25, 'rgba(203,213,225,0.45)', 4, 0.3, 'smoke');
      } else if (f.grounded && Math.random() < dt * 7) {
        this.spawnParticle(f.x - f.facing * 10, bounds.floorY - 3, -f.vx * 0.1, -18, 'rgba(148,163,184,0.32)', 3.2, 0.24, 'smoke');
      }
    } else {
      f.action = 'idle';
    }

    if (cmd.wantJump && f.grounded && f.rootTimer <= 0 && f.jumpCooldown <= 0) {
      f.vy = -def.jumpForce * 0.72;
      if (cmd.moveDir !== 0) f.vx = cmd.moveDir * Math.max(Math.abs(f.vx), def.moveSpeed * Math.max(1, cmd.moveScale ?? 1));
      f.jumpCooldown = 1.1 + Math.random() * 0.6;
      f.grounded = false;
      f.squashX = 0.85;
      f.squashY = 1.18;
      sound.playJump();
      this.spawnBurst(f.x, bounds.floorY - 4, '#94a3b8', 5, 80, 'smoke');
    }
  }

  /** Meditation (self-recovery), a held charged strike, or an aura charge that builds super meter. */
  private startChargeAction(f: Fighter, mode: 'meditate' | 'attack' | 'aura') {
    const def = ARCHETYPES[f.archetypeId];
    f.action = 'charge';
    f.chargeMode = mode;
    f.actionTimer = 0;
    f.actionDuration = mode === 'meditate' ? 1.6 : mode === 'attack' ? 0.5 + Math.random() * 0.3 : 0.9;
    f.vx = 0;
    if (mode === 'meditate') this.spawnFloater(f.x, f.y - 70 * def.scale, 'MEDITATING', '#86efac', 0.8);
    if (mode === 'aura') sound.playPowerCharge();
  }

  private tickChargeAction(f: Fighter, dt: number, bounds: ArenaBounds) {
    const def = ARCHETYPES[f.archetypeId];
    const evo = getActiveEvolutionDef(f.archetypeId, f.evolutionStage);
    const color = evo?.auraColor ?? def.auraColor;
    f.actionTimer += dt;
    f.vx *= 0.8;
    const s = def.scale;
    // Any enemy closing in cuts a meditation short
    const threat = this.fighters.some((o) => isHostile(f, o, this.ffaMode) && o.action !== 'dead' && Math.abs(o.x - f.x) < 150);
    if (f.chargeMode === 'meditate') {
      // Only the meditating fighter heals: a slow, visible recovery that any hit interrupts
      const heal = f.maxHp * 0.03 * dt;
      f.hp = Math.min(f.maxHp, f.hp + heal);
      if (Math.random() < dt * 9) this.spawnParticle(f.x + (Math.random() - 0.5) * 34 * s, f.y + 20, 0, -60, Math.random() < 0.5 ? '#86efac' : color, 3, 0.8, 'ember', -40);
      if (Math.random() < dt * 2.2) this.spawnRing(f.x, f.y + 24 * s, 34 * s, '#86efac', 0.5, 1.5);
      if (threat) f.actionTimer = f.actionDuration;
    } else if (f.chargeMode === 'attack') {
      // A visible wind-up: sparks gather at the hands, then the next basic strike lands harder
      if (Math.random() < dt * 22) {
        const a = Math.random() * Math.PI * 2;
        this.spawnParticle(f.x + f.facing * 14 + Math.cos(a) * 26, f.y - 22 + Math.sin(a) * 26, -Math.cos(a) * 90, -Math.sin(a) * 90, color, 2.6, 0.3, 'spark');
      }
      if (Math.random() < dt * 4) this.spawnRing(f.x + f.facing * 14, f.y - 22, 22 + f.actionTimer * 30, color, 0.2, 2);
    } else {
      // Aura charge: flame aura, rumbling screen, super meter fills
      f.superMeter = Math.min(100, f.superMeter + 34 * dt);
      this.trauma = Math.min(0.45, this.trauma + dt * 0.5);
      if (Math.random() < dt * 18) this.spawnParticle(f.x + (Math.random() - 0.5) * 40 * s, bounds.floorY - 4, (Math.random() - 0.5) * 40, -240 - Math.random() * 180, color, 3, 0.6, 'ember', -60);
      if (Math.random() < dt * 5) this.spawnRing(f.x, f.y - 10, 40 + Math.random() * 40, color, 0.3, 2.5);
      if (threat && f.actionTimer > 0.3) f.actionTimer = f.actionDuration;
    }
    if (f.actionTimer >= f.actionDuration) {
      const mode = f.chargeMode;
      f.chargeMode = undefined;
      if (mode === 'attack') {
        f.chargedStrike = 0.6;
        f.action = 'basic_windup';
        f.actionTimer = 0;
        f.actionDuration = def.basicWindup * 0.6;
      } else {
        f.action = 'idle';
      }
    }
  }

  /** Body contact moves: a shove makes space, a trip sweeps the legs, a body check bowls the target over. */
  private performShove(f: Fighter, tgt: Fighter, kind: 'shove' | 'trip' | 'body_check', bounds: ArenaBounds) {
    const def = ARCHETYPES[f.archetypeId];
    const dir: 1 | -1 = tgt.x >= f.x ? 1 : -1;
    f.facing = dir;
    f.action = 'recovery';
    f.actionTimer = 0;
    f.actionDuration = kind === 'body_check' ? 0.24 : 0.18;
    f.vx = dir * (kind === 'body_check' ? 260 : 120);
    f.squashX = 1.18;
    f.squashY = 0.86;
    const massRatio = Math.max(0.6, Math.min(1.7, def.mass / Math.max(0.5, ARCHETYPES[tgt.archetypeId].mass)));
    const dmg = Math.max(1, Math.round(def.basicDamage * (kind === 'body_check' ? 0.5 : kind === 'trip' ? 0.35 : 0.2)));
    let kbX = dir * 360 * massRatio;
    let kbY = -80;
    let rag = 0;
    let label = 'SHOVE!';
    let color = '#e7e5e4';
    if (kind === 'trip') {
      kbX = dir * 150;
      kbY = -170;
      rag = 0.45;
      label = 'TRIP!';
      color = '#a5f3fc';
    } else if (kind === 'body_check') {
      kbX = dir * 470 * massRatio;
      kbY = -190;
      rag = massRatio >= 1.15 ? 0.42 : 0.3;
      label = rag >= 0.34 ? 'BODY CHECK!' : 'SHOULDER BARGE!';
      color = '#fbbf24';
    }
    sound.playDash();
    this.spawnBurst(f.x + dir * 18, bounds.floorY - 6, '#cbd5e1', 5, 110, 'smoke');
    this.spawnFloater(tgt.x, tgt.y - 58, label, color, 0.85);
    this.applyHitWithEffects(f, tgt, dmg, kbX, kbY, rag, f.x, false, color, rag >= 0.34 ? 'knockdown' : undefined, rag >= 0.34 ? 0.8 : undefined);
  }

  private startGrapple(grappler: Fighter, victim: Fighter, bounds: ArenaBounds) {
    const subAction = pickContextualGrappleSubAction(grappler, victim, bounds);
    grappler.action = subAction;
    grappler.actionTimer = 0;
    grappler.grabbingTargetId = victim.id;
    grappler.grabType = pickContextualThrowType(grappler, victim, this.fighters, bounds);
    grappler.grabTimer = 0;
    if (subAction === 'grab_drag') {
      const center = (bounds.left + bounds.right) * 0.5;
      grappler.dragDir = grappler.x < center ? -1 : 1; // drag toward closer wall/hazard!
      grappler.facing = grappler.dragDir;
      grappler.grabDuration = 0.68;
    } else if (subAction === 'grab_beatdown') {
      grappler.grabDuration = 0.66;
    } else if (subAction === 'grab_bite') {
      grappler.grabDuration = 0.58;
    } else {
      grappler.grabDuration = grappler.grabType === 'air_slam' || grappler.grabType === 'izuna_drop' ? 0.28 : grappler.grabType === 'spin' ? 0.72 : 0.56;
    }
    grappler.grabPummelsDone = 0;
    grappler.grabCooldown = 2.8;

    victim.grabbedById = grappler.id;
    victim.action = 'idle';
    victim.actionTimer = 0;
    victim.activeSpecialIndex = -1;
    victim.blockTimer = 0;
    victim.vx = 0;
    victim.vy = 0;
    victim.lastAttackerId = grappler.id;

    sound.playGrabCatch();
    this.spawnRing(victim.x, victim.y - 18, 42, '#fbbf24', 0.2, 2.5);
    const grabTag =
      subAction === 'grab_drag'
        ? 'DRAGGED!'
        : subAction === 'grab_beatdown'
          ? 'CLINCH LOCK!'
          : subAction === 'grab_bite'
            ? 'JAWS CLAMPED!'
            : grappler.grabType === 'air_slam' || grappler.grabType === 'izuna_drop'
              ? 'AIR CATCH!'
              : 'GRABBED!';
    this.spawnFloater(victim.x, victim.y - 58, grabTag, '#fbbf24', 0.98);
  }

  private releaseGrapple(grappler: Fighter, victim: Fighter | null) {
    if (victim && victim.grabbedById === grappler.id) {
      victim.grabbedById = null;
    }
    grappler.grabbingTargetId = null;
    grappler.grabType = null;
    grappler.grabTimer = 0;
    if (
      grappler.action === 'grab_hold' ||
      grappler.action === 'grab_drag' ||
      grappler.action === 'grab_beatdown' ||
      grappler.action === 'grab_bite'
    ) {
      grappler.action = 'idle';
    }
  }

  private executeGrappleThrow(grappler: Fighter, victim: Fighter, bounds: ArenaBounds) {
    const def = ARCHETYPES[grappler.archetypeId];
    const kind = grappler.grabType ?? 'chokeslam';
    this.releaseGrapple(grappler, victim);
    grappler.action = 'grab_throw';
    grappler.actionTimer = 0;
    grappler.actionDuration = kind === 'powerbomb' || kind === 'izuna_drop' ? 0.36 : 0.28;

    const baseThrowDmg = Math.max(16, Math.round(def.basicDamage * 1.48));
    const center = (bounds.left + bounds.right) * 0.5;
    let kbX = grappler.facing * 480;
    let kbY = -280;
    let label = 'THROW!';

    if (kind === 'chokeslam') {
      label = 'CHOKESLAM!';
      kbX = grappler.facing * 140;
      kbY = 600;
      victim.wasSpiked = true;
      sound.playFloorSlam();
      this.spawnGroundDust(victim.x, bounds.floorY, 0, 14, '#cbd5e1');
      this.addGroundDecal(victim.x, bounds.floorY - 2, 48, '#475569');
    } else if (kind === 'drag_slam') {
      label = 'DRAG SLAM!';
      kbX = grappler.facing * 320;
      kbY = 580;
      victim.wasSpiked = true;
      sound.playFloorSlam();
      this.spawnGroundDust(victim.x, bounds.floorY, 0, 16, '#fb923c');
      this.addGroundDecal(victim.x, bounds.floorY - 2, 56, '#475569');
    } else if (kind === 'powerbomb') {
      label = 'POWERBOMB!';
      kbX = grappler.facing * 165;
      kbY = 650;
      victim.wasSpiked = true;
      sound.playFloorSlam();
      sound.playExplosion();
      this.spawnGroundDust(victim.x, bounds.floorY, 0, 18, '#fbbf24');
      this.addGroundDecal(victim.x, bounds.floorY - 2, 62, '#1c1917');
    } else if (kind === 'izuna_drop') {
      label = 'IZUNA DROP!';
      kbX = grappler.facing * 195;
      kbY = 680;
      victim.wasSpiked = true;
      grappler.vy = 380;
      sound.playAirSpike();
      sound.playFloorSlam();
      this.spawnStarburst(victim.x, victim.y, 92, '#c084fc', 10, 0.24);
    } else if (kind === 'bite_maul') {
      label = 'SAVAGE RIP!';
      kbX = grappler.facing * 520;
      kbY = -310;
      sound.playBiteCrunch();
      sound.playThrowWhoosh();
      if (this.goreEnabled) this.spawnBloodSpray(victim.x, victim.y - 18, grappler.facing, 14, true, false);
    } else if (kind === 'beatdown_launch') {
      label = 'BEATDOWN LAUNCH!';
      kbX = grappler.facing * 240;
      kbY = -540;
      sound.playAirLaunch();
    } else if (kind === 'meteor_throw') {
      label = 'METEOR HURL!';
      kbX = grappler.facing * 560;
      kbY = 580;
      victim.wasSpiked = true;
      sound.playAirSpike();
    } else if (kind === 'suplex') {
      label = 'SUPLEX!';
      victim.x = Math.max(bounds.left + 32, Math.min(bounds.right - 32, grappler.x - grappler.facing * 36));
      kbX = -grappler.facing * 420;
      kbY = -360;
      sound.playThrowWhoosh();
      sound.playFloorSlam();
    } else if (kind === 'wall_hurl') {
      label = 'WALL HURL!';
      const toLeftWall = grappler.x - bounds.left < bounds.right - grappler.x;
      const hurlDir = toLeftWall ? -1 : 1;
      kbX = hurlDir * 740;
      kbY = -180;
      sound.playThrowWhoosh();
    } else if (kind === 'air_slam') {
      label = 'AIR PILEDRIVER!';
      kbX = grappler.facing * 180;
      kbY = 660;
      victim.wasSpiked = true;
      grappler.vy = 420;
      sound.playAirSpike();
    } else if (kind === 'crowd_bowl') {
      label = 'CROWD BOWL!';
      const foes = this.fighters.filter((o) => o.id !== victim.id && isHostile(grappler, o, this.ffaMode) && o.action !== 'dead');
      const targetCluster = foes.sort((a, b) => Math.abs(a.x - grappler.x) - Math.abs(b.x - grappler.x))[0];
      const bowlDir = targetCluster ? (targetCluster.x >= grappler.x ? 1 : -1) : grappler.x < center ? 1 : -1;
      kbX = bowlDir * 660;
      kbY = -150;
      sound.playThrowWhoosh();
    } else {
      label = 'CYCLONE THROW!';
      kbX = grappler.facing * 600;
      kbY = -340;
      sound.playThrowWhoosh();
    }

    this.applyHitWithEffects(grappler, victim, baseThrowDmg, kbX, kbY, 0.92, grappler.x - Math.sign(kbX || 1) * 12, true, def.glowColor);
    grappler.comboCount += 1;
    grappler.comboWindowTimer = 1.95;
    grappler.comboDisplayTimer = 1.95;
    this.spawnRing(victim.x, victim.y - 16, 82, def.glowColor, 0.3, 4.5);
    this.spawnFloater(victim.x, victim.y - 68, label, '#fbbf24', 1.15);
  }

  /**
   * Shot specials (projectiles and beams) need a target in range and in line of sight; melee and
   * grappler fighters never start a native projectile special. Keeps ranged kits from firing blind.
   */
  private specialUsable(f: Fighter, index: number): boolean {
    const sp = getFighterEffectiveSpecials(f)[index];
    if (!sp) return false;
    const def = ARCHETYPES[f.archetypeId];
    const close = isCloseIdentity(def.identity);
    if (close && NATIVE_PROJECTILE_STYLES.has(sp.style as string)) return false;
    if (close || !isShotSpecial(sp, getChoreography(sp.style))) return true;
    const target = findNearestEnemy(f, this.fighters, this.ffaMode);
    if (!target) return false;
    const dist = Math.hypot(target.x - f.x, target.y - f.y);
    if (dist > sp.rangeMax + 30 || dist < sp.rangeMin - 30) return false;
    return hasLineOfSight(f, target, this.getBounds());
  }

  /** Points the front arm along a shot for a moment (the rig reads aimAngle/aimTimer). */
  private poseAim(f: Fighter, angle: number, hold = 0.32) {
    f.aimAngle = angle;
    f.aimTimer = hold;
    const c = Math.cos(angle);
    if (Math.abs(c) > 0.05) f.facing = c > 0 ? 1 : -1;
  }

  private startSpecial(f: Fighter, index: number) {
    const def = ARCHETYPES[f.archetypeId];
    const effective = getFighterEffectiveSpecials(f);
    const sp = effective[index];
    if (!sp) return;
    if (sp.isUltimate && f.superMeter < 100) return;
    while (f.specialCooldowns.length < effective.length) {
      f.specialCooldowns.push(0);
    }
    const effScale = def.scale * getFighterScaleMultiplier(f);
    const faceT = findNearestEnemy(f, this.fighters, this.ffaMode);
    if (faceT && Math.abs(faceT.x - f.x) > 4) f.facing = faceT.x >= f.x ? 1 : -1;
    f.action = 'special_windup';
    f.actionTimer = 0;
    f.actionDuration = sp.windupTime;
    f.activeSpecialIndex = index;
    f.specialDidTrigger = false;
    f.squashX = 1.16;
    f.squashY = 0.84;

    f.chargePower = 0;
    this.specialChargeBoost.delete(f.id);

    if (sp.isUltimate) {
      // Ultimates consume the full super meter, armour-pierce (breaker hits) and freeze the arena for a beat
      f.superMeter = 0;
      this.breakerActiveIds.add(f.id);
      f.invulnTimer = Math.max(f.invulnTimer, sp.windupTime + 0.15);
      this.cinematicTimer = 0.75;
      this.cinematicMaxTimer = 0.75;
      this.cinematicColor = def.auraColor;
      this.cinematicFocusX = f.x;
      this.cinematicFocusY = f.y - 30 * effScale;
      this.addHitstop(0.16);
      this.trauma = Math.min(1, this.trauma + 0.35);
      sound.playBreakerBlow();
      this.spawnBloom(f.x, f.y - 24 * effScale, 220, def.auraColor, 0.6, 1);
      this.spawnPillarBurst(f.x, 90 * effScale, def.auraColor, 0.7);
      this.spawnStarburst(f.x, f.y - 24 * effScale, 160, def.auraColor, 16, 0.4);
      this.spawnRing(f.x, f.y - 20, 150, def.auraColor, 0.5, 6);
      this.spawnBurst(f.x, f.y - 20, def.auraColor, 24, 340, 'ember');
      this.spawnFloater(f.x, f.y - 112 * effScale, `ULTIMATE · ${sp.name}`, def.auraColor, 1.35);
      if (Math.random() < 0.8) this.speakLine(f, 'taunt', true);
    } else {
      this.breakerActiveIds.delete(f.id);
      this.spawnFloater(f.x, f.y - 78 * effScale, sp.name, sp.accentColor, 0.95);
    }

    if (def.isCreature && Math.random() < 0.65) {
      sound.playCreatureRoar(def.tier !== 'basic');
    }
    // Per-fighter aura identity flares on every special windup
    this.spawnRing(f.x, f.y - 16, 38, def.auraColor, 0.24, 2.5);
    this.spawnBurst(f.x, f.y - 22 * effScale, def.auraColor, 6, 120, 'ember');
  }

  private executeAerialShot(f: Fighter) {
    const def = ARCHETYPES[f.archetypeId];
    const profile = getFighterAiProfile(f.archetypeId);
    const target = findNearestEnemy(f, this.fighters, this.ffaMode);
    // Only fighters with a ranged weapon shoot from the air, and only at a target they can see and reach
    if (!def.rangedBasicKind || isCloseIdentity(def.identity) || !target) return;
    const kind: Projectile['kind'] = def.rangedBasicKind;
    const range = Math.max(def.basicRange, def.preferredMaxRange * 1.15, 360);
    if (Math.hypot(target.x - f.x, target.y - f.y) > range || !hasLineOfSight(f, target, this.getBounds())) return;
    const evo = getActiveEvolutionDef(f.archetypeId, f.evolutionStage);
    const color = evo?.auraColor ?? def.glowColor;
    const spd = RANGED_SPEED[kind] ?? 620;
    const lobbed = LOBBED_KINDS.has(kind);
    const gravity = lobbed ? 580 : kind === 'arrow' || kind === 'pebble' ? 140 : 0;
    const effS = def.scale * getFighterScaleMultiplier(f);
    const c = chestOf(target, ARCHETYPES[target.archetypeId].scale);
    const rough = Math.atan2(c.y - (f.y - 24 * effS), c.x - f.x);
    const muzzle = handPoint(f, effS, rough);
    const sol = solveAim(muzzle.x, muzzle.y, c.x, c.y, target.vx, target.vy, spd, gravity, 0.55 + profile.intelligence * 0.45, target.grounded);
    this.poseAim(f, sol.angle, 0.3);
    const burstCount = !f.grounded && (profile.aerialAggression >= 0.65 || f.comboCount >= 3) ? 2 : 1;
    const dmg = Math.max(4, Math.round(def.basicDamage * 0.72));
    this.aimSolved = true;
    for (let i = 0; i < burstCount; i++) {
      const ang = sol.angle + (burstCount > 1 ? (i - 0.5) * 0.05 : 0);
      this.spawnProjectile(
        f, muzzle.x, muzzle.y, Math.cos(ang) * spd, Math.sin(ang) * spd, kind === 'boulder' ? 11 : 7, dmg,
        def.basicKnockback * 0.75, target && !target.grounded ? -180 : -110, 0.08, color, kind, kind === 'soul_wisp',
        kind === 'rifle_round' || kind === 'spirit_slash', { gravity }
      );
    }
    this.aimSolved = false;
    sound.playAirShoot();
    f.vy = Math.min(f.vy, -195);
    f.grounded = false;
    f.comboWindowTimer = Math.max(f.comboWindowTimer, 2.0);
    this.spawnImpactFlash(muzzle.x, muzzle.y, color, 0.72);
    this.spawnRing(muzzle.x, muzzle.y, 30, color, 0.18, 2.2);
  }

  private executeBasicStrike(f: Fighter) {
    const def = ARCHETYPES[f.archetypeId];
    const profile = getFighterAiProfile(f.archetypeId);
    const target = findNearestEnemy(f, this.fighters, this.ffaMode);
    const comboIdx = f.comboStep % activeCombo(def, f).length;
    const stepDef = activeCombo(def, f)[comboIdx];
    const charged = f.chargedStrike ?? 0;
    f.chargedStrike = 0;
    const strikeDamage = Math.max(2, Math.round(def.basicDamage * stepDef.damageMult * (1 + charged)));
    if (charged > 0) {
      this.spawnStarburst(f.x + f.facing * 30, f.y - 22, 70, def.auraColor, 10, 0.25);
      this.trauma = Math.min(1, this.trauma + 0.25);
    }

    // Blind miss chance (45%)
    if ((f.statusEffects?.blind ?? 0) > 0 && Math.random() < 0.45) {
      this.spawnFloater(f.x, f.y - 58 * def.scale, 'MISS!', '#cbd5e1', 0.95);
      return;
    }

    // Step-specific motion: lunges carry the attacker into the swing
    if (stepDef.lungeVx) f.vx += f.facing * stepDef.lungeVx;
    if (stepDef.lungeVy) {
      f.vy += stepDef.lungeVy;
      if (stepDef.lungeVy < -60) f.grounded = false;
    }
    const stepColor = getActiveEvolutionDef(f.archetypeId, f.evolutionStage)?.auraColor ?? def.auraColor;
    const isLastStep = comboIdx === activeCombo(def, f).length - 1;

    // Ranged basic attacks: shooters fire on shot/burst steps, or whenever the foe is out of melee reach,
    // and only at a target in range and in line of sight. Shots leave the hand, lead the target and arc
    // correctly when lobbed.
    const isShotStep = stepDef.animStyle === 'shot' || stepDef.animStyle === 'burst';
    const shotRange = Math.max(def.basicRange, def.preferredMaxRange * 1.15, 360);
    const canShoot =
      !!def.rangedBasicKind && !isCloseIdentity(def.identity) && !!target &&
      Math.hypot(target.x - f.x, target.y - f.y) <= shotRange && hasLineOfSight(f, target, this.getBounds());
    if (def.rangedBasicKind && !isCloseIdentity(def.identity) && (isShotStep || !target || Math.abs(target.x - f.x) > 120)) {
      if (!canShoot || !target) {
        // No clean shot: hold fire (the string resets so the next swing starts fresh)
        f.comboStep = 0;
        return;
      }
      const kind = def.rangedBasicKind;
      const spd = RANGED_SPEED[kind] ?? 540;
      const lobbed = LOBBED_KINDS.has(kind);
      const gravity = lobbed ? 580 : kind === 'arrow' || kind === 'pebble' ? 140 : 0;
      const effS = def.scale * getFighterScaleMultiplier(f);
      const c = chestOf(target, ARCHETYPES[target.archetypeId].scale);
      const rough = Math.atan2(c.y - (f.y - 24 * effS), c.x - f.x);
      const muzzle = handPoint(f, effS, rough);
      const lead = f.aimLead ? 1 : 0.55 + profile.intelligence * 0.45;
      f.aimLead = false;
      const homingShot = kind === 'soul_wisp' || !!stepDef.homing;
      const sol = solveAim(muzzle.x, muzzle.y, c.x, c.y, target.vx, target.vy, spd, gravity, homingShot ? 0.3 : lead, target.grounded);
      const angle = sol.angle;
      this.poseAim(f, angle, 0.34);
      const shots = Math.max(1, stepDef.projCount ?? 1);
      const spread = Math.min(0.1, stepDef.projSpread ?? 0.08);
      this.aimSolved = true;
      for (let k = 0; k < shots; k++) {
        const a2 = angle + (shots > 1 ? (k - (shots - 1) / 2) * spread : 0);
        const main = k === Math.floor((shots - 1) / 2);
        this.spawnProjectile(
          f, muzzle.x, muzzle.y, Math.cos(a2) * spd, Math.sin(a2) * spd,
          kind === 'boulder' ? 13 : kind === 'fireball' || kind === 'soul_skull' ? 10 : main ? 7 : 6,
          main ? strikeDamage : Math.max(1, Math.round(strikeDamage * 0.7)),
          stepDef.knockbackX || def.basicKnockback, stepDef.knockbackY ?? -100, stepDef.ragdollForce ?? 0.05,
          main ? def.glowColor : stepColor, kind, homingShot,
          kind === 'rifle_round' || kind === 'spirit_slash' || !!stepDef.piercing,
          { gravity, applySlow: false, applyPoison: false, status: stepDef.status, statusDuration: stepDef.statusDuration }
        );
      }
      this.aimSolved = false;
      this.spawnImpactFlash(muzzle.x, muzzle.y, stepColor, 0.5);
      if (def.comboKit) playImpactFx(this.kit, stepDef.fx ?? def.comboKit.impact, muzzle.x + Math.cos(angle) * 8, muzzle.y + Math.sin(angle) * 8, f.facing, stepColor);
      if (stepDef.aoeRadius && Math.abs(target.x - f.x) < stepDef.aoeRadius + 40) {
        this.spawnRing(f.x, f.y - 18, stepDef.aoeRadius, stepColor, 0.3, 3.5);
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) <= stepDef.aoeRadius) {
            this.applyHitWithEffects(f, other, Math.round(strikeDamage * 0.6), stepDef.knockbackX, stepDef.knockbackY, stepDef.ragdollForce, f.x, false, stepColor, stepDef.status, stepDef.statusDuration);
          }
        }
      }
      f.comboStep = (f.comboStep + 1) % activeCombo(def, f).length;
      f.comboWindowTimer = 1.45;
      return;
    }

    // Melee basic combo strike + Projectile Deflection + Weapon Clash check!
    const effRange = (def.rangedBasicKind ? Math.min(def.basicRange, 105) : def.basicRange) + (stepDef.rangeBonus ?? 0);

    // Melee Projectile Deflection: bat incoming projectiles straight back at enemies!
    if (!def.rangedBasicKind) {
      for (const proj of this.projectiles) {
        if (proj.ownerId === f.id || !isHostile(f, { id: proj.ownerId, team: proj.team }, this.ffaMode)) continue;
        if (Math.abs(proj.x - f.x) <= effRange + 28 && Math.abs(proj.y - (f.y - 20)) <= 62) {
          proj.ownerId = f.id;
          proj.team = f.team;
          proj.vx = -proj.vx * 1.25;
          proj.vy = -proj.vy * 1.05 - 25;
          proj.damage = Math.round(proj.damage * 1.22);
          proj.hitIds.clear();
          proj.color = '#fde047';
          sound.playProjectileDeflect();
          this.spawnBloom(proj.x, proj.y, 75, '#fde047', 0.2, 0.8);
          this.spawnBurst(proj.x, proj.y, '#fef08a', 10, 220, 'spark');
          this.spawnFloater(f.x, f.y - 58 * def.scale, 'DEFLECT!', '#fde047', 1.1);
          break;
        }
      }
    }

    let hitLanded = false;
    const hitCount = Math.max(1, stepDef.hitCount ?? 1);
    for (let i = 0; i < this.fighters.length; i++) {
      const other = this.fighters[i];
      if (!isHostile(f, other, this.ffaMode) || other.action === 'dead') continue;
      const dx = other.x - f.x;
      const dy = other.y - f.y;
      if (Math.sign(dx || f.facing) !== f.facing && Math.abs(dx) > 24) continue;
      if (Math.abs(dx) <= effRange && Math.abs(dy) <= 78) {
        // Weapon Clash if both melee fighters swing simultaneously face-to-face!
        if (
          !ARCHETYPES[other.archetypeId].rangedBasicKind &&
          (other.action === 'basic_active' || other.action === 'basic_windup') &&
          other.facing !== f.facing &&
          Math.abs(dx) <= effRange * 0.92
        ) {
          sound.playClash();
          const cx = (f.x + other.x) * 0.5;
          const cy = Math.min(f.y, other.y) - 20;
          this.addHitstop(0.06);
          this.trauma = Math.min(1, this.trauma + 0.22);
          this.spawnBloom(cx, cy, 110, '#fef08a', 0.22, 0.85);
          this.spawnStarburst(cx, cy, 88, '#fef08a', 10, 0.22);
          this.spawnRing(cx, cy, 85, '#fde047', 0.26, 4.5);
          this.spawnBurst(cx, cy, '#fef08a', 18, 280, 'spark');
          this.spawnFloater(cx, cy - 38, 'CLASH!', '#fef08a', 1.25);
          if (Math.random() < 0.38) this.speakLine(f, 'clash');
          applyImpulseToFighter(f, -f.facing * 260, -110, 0);
          applyImpulseToFighter(other, -other.facing * 260, -110, 0);
          other.action = 'recovery';
          other.actionTimer = 0;
          other.actionDuration = 0.26;
          return;
        }

        const strikeEvo = getActiveEvolutionDef(f.archetypeId, f.evolutionStage);
        const strikeColor = strikeEvo?.auraColor ?? def.glowColor;
        const basePerHit = hitCount > 1 ? Math.max(1, Math.round((strikeDamage * 1.15) / hitCount)) : strikeDamage;
        const ctxMod = evaluateContextualStrikeModifiers(
          f,
          other,
          stepDef,
          basePerHit,
          stepDef.knockbackX || def.basicKnockback,
          stepDef.knockbackY ?? -130
        );
        const perHit = Math.max(1, Math.round(basePerHit * ctxMod.damageMult));
        const finalKbX = ctxMod.kbXOverride ?? (stepDef.knockbackX || def.basicKnockback);
        const finalKbY = ctxMod.kbYOverride ?? (stepDef.knockbackY ?? -130);
        const finalRag = ctxMod.forceRagdoll ?? (stepDef.ragdollForce ?? 0.1);

        const res = this.applyHitWithEffects(
          f,
          other,
          perHit,
          finalKbX,
          finalKbY,
          finalRag,
          f.x,
          false,
          strikeColor,
          stepDef.status,
          stepDef.statusDuration
        );
        if (res.finalDamage > 0 && !res.parried) {
          hitLanded = true;
          if (!f.grounded || !other.grounded) {
            // Keep attacker suspended slightly mid-air during aerial juggles!
            f.vy = Math.min(f.vy, -120);
            f.grounded = false;
            this.spawnRing(other.x, other.y - 16, 48, strikeColor, 0.22, 3.2);
          }
          if (ctxMod.isCrit) {
            sound.playCritHit();
            this.spawnStarburst(other.x, other.y - 20, 88, '#fbbf24', 10, 0.22);
            this.spawnSlashArc(other.x, other.y - 20, 58, '#ffffff', f.facing, 'backhand', comboIdx);
          }
          if (ctxMod.isAirSpike) sound.playAirSpike();
          else if (finalKbY <= -350) sound.playAirLaunch();
          else if (stepDef.animStyle === 'sweep') sound.playSweep();
          if (ctxMod.tags.length > 0) {
            this.spawnFloater(
              other.x,
              other.y - 78,
              ctxMod.tags.slice(0, 2).join(' · '),
              ctxMod.isCrit ? '#fbbf24' : ctxMod.isAirCombo ? '#38bdf8' : '#f472b6',
              ctxMod.isCrit ? 1.08 : 0.96
            );
          }
          // Multi-hit steps queue their follow-up hits a few frames apart
          for (let k = 1; k < hitCount; k++) {
            this.pendingStrikes.push({ attackerId: f.id, targetId: other.id, delay: k * 0.075, damage: perHit, kbX: (stepDef.knockbackX || def.basicKnockback) * 0.5, kbY: (stepDef.knockbackY ?? -130) * 0.4, rag: 0.05, color: strikeColor, range: effRange * 1.4 });
          }
          if (stepDef.lifestealRatio) {
            const heal = Math.max(1, Math.round(res.finalDamage * stepDef.lifestealRatio));
            f.hp = Math.min(f.maxHp, f.hp + heal);
            this.spawnFloater(f.x, f.y - 60, `+${heal}`, '#f43f5e', 0.8);
          }
          if (stepDef.pullX) applyImpulseToFighter(other, Math.sign(f.x - other.x) * Math.abs(stepDef.pullX) * 1.4, -60, 0);
          // Fighter-specific impact on every connecting hit, and its own closing flourish on the last one
          const kit = def.comboKit;
          if (kit) {
            playImpactFx(this.kit, stepDef.fx ?? kit.impact, other.x - f.facing * 6, other.y - 22, f.facing, stepColor);
            if (isLastStep) playFinaleFx(this.kit, kit.finale, other.x, other.y - 20, f.facing, stepColor, this.getBounds().floorY);
            sound.playSignature(`${f.archetypeId}:${comboIdx}`, isLastStep);
            runtimeCounters.comboImpact++;
            if (isLastStep) runtimeCounters.comboFinale++;
          }
          if (!kit && (isLastStep || ctxMod.isAirCombo)) {
            this.spawnRing(other.x, other.y - 20, isLastStep ? 64 : 46, stepColor, 0.26, 3.8);
            this.spawnStarburst(other.x, other.y - 20, isLastStep ? 78 : 56, stepColor, 8, 0.2);
            this.spawnBloom(other.x, other.y - 20, 74, stepColor, 0.2, 0.65);
          } else if (kit && ctxMod.isAirCombo && !isLastStep) {
            this.spawnRing(other.x, other.y - 20, 46, stepColor, 0.26, 3.8);
          }
          if (f.evolutionStage > 0 && strikeEvo) {
            this.spawnRing(other.x, other.y - 18, 28 + f.evolutionStage * 12, strikeEvo.auraColor, 0.22, 2 + f.evolutionStage * 0.6);
            this.spawnBurst(other.x, other.y - 18, strikeEvo.auraColor, 5 + f.evolutionStage * 3, 225, 'spark');
          }
        }
      }
    }

    // Area steps (slams, bursts) also catch anyone else near the impact point
    if (stepDef.aoeRadius) {
      const ix = f.x + f.facing * Math.min(effRange, 60);
      const floor = this.getBounds().floorY;
      this.spawnRing(ix, floor - 6, stepDef.aoeRadius, stepColor, 0.3, 4);
      this.spawnGroundDust(ix, floor, 0, 8, '#d6d3d1');
      for (const other of this.fighters) {
        if (!isHostile(f, other, this.ffaMode) || other.action === 'dead') continue;
        const dx = other.x - f.x;
        if (Math.abs(dx) <= effRange && Math.sign(dx || f.facing) === f.facing) continue; // already struck directly
        if (Math.hypot(other.x - ix, other.y - f.y) <= stepDef.aoeRadius) {
          this.applyHitWithEffects(f, other, Math.round(strikeDamage * 0.55), stepDef.knockbackX || def.basicKnockback, stepDef.knockbackY ?? -130, stepDef.ragdollForce ?? 0.1, ix, false, stepColor, stepDef.status, stepDef.statusDuration);
        }
      }
    }

    // Always cycle to next combo variation so basic attacks stay varied across every swing!
    f.comboStep = (f.comboStep + 1) % activeCombo(def, f).length;
    f.comboWindowTimer = !f.grounded ? 2.15 : 1.85;
    if (hitLanded) {
      f.comboCount += 1;
      f.comboDisplayTimer = 1.95;
      if (f.comboCount === 5 || f.comboCount === 8 || f.comboCount === 12 || f.comboCount === 18 || (f.comboCount >= 25 && f.comboCount % 5 === 0)) {
        sound.playComboMilestone(f.comboCount);
        this.spawnFloater(
          f.x,
          f.y - 92 * def.scale,
          f.comboCount >= 12 ? `UNLIMITED x${f.comboCount}!` : `COMBO CHAIN x${f.comboCount}!`,
          f.comboCount >= 12 ? '#f43f5e' : '#38bdf8',
          1.22
        );
      }
    }
  }

  private onSpecialStart(f: Fighter, sp: SpecialAttackDef) {
    if (!sp.isUltimate) f.lastSpecialUsed = sp;
    sound.playSignature(sp.id, !!sp.isUltimate);
    const target = findNearestEnemy(f, this.fighters, this.ffaMode);
    const dir = target ? (target.x >= f.x ? 1 : -1) : f.facing;
    f.facing = dir;

    if (getChoreography(sp.style)) {
      this.startChoreography(f, sp);
      return;
    }

    switch (sp.style) {
      case 'crescent_wave': {
        sound.playSlash(true);
        this.spawnProjectile(f, f.x + dir * 24, f.y - 18, dir * 640, 0, 22, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, sp.accentColor, 'crescent', false, true);
        break;
      }
      case 'bastion_heal': {
        sound.playBlock(true);
        f.shieldBuffTimer = 5.0;
        const heal = 48;
        f.hp = Math.min(f.maxHp, f.hp + heal);
        this.spawnFloater(f.x, f.y - 54, `+${heal}`, '#fde047', 1.2);
        this.spawnRing(f.x, f.y - 16, 130, '#fef08a', 0.45, 5);
        this.spawnBurst(f.x, f.y - 16, '#fde047', 16, 160, 'ember');
        // Push nearby enemies gently
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) < 130) {
            applyImpulseToFighter(other, Math.sign(other.x - f.x || 1) * 320, -180, 0.2);
          }
        }
        break;
      }
      case 'lance_throw': {
        sound.playSlash(true);
        const angle = target ? Math.atan2(target.y - 18 - (f.y - 24), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        this.spawnProjectile(f, f.x + dir * 26, f.y - 24, Math.cos(angle) * 760, Math.sin(angle) * 760, 14, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, sp.accentColor, 'lance', false, true);
        break;
      }
      case 'fireball_volley': {
        sound.playExplosion();
        const baseAngle = target ? Math.atan2(target.y - 16 - (f.y - 22), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        [-0.22, 0, 0.22].forEach((offset) => {
          const a = baseAngle + offset;
          this.spawnProjectile(f, f.x + dir * 20, f.y - 22, Math.cos(a) * 500, Math.sin(a) * 500, 13, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, sp.accentColor, 'fireball', false, false);
        });
        break;
      }
      case 'meteor_call': {
        sound.playExplosion();
        const tx = target ? target.x : f.x + dir * 240;
        const b = this.getBounds();
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: tx,
          y: b.floorY,
          radius: 105,
          delay: 0.75,
          maxDelay: 0.75,
          duration: 0.35,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'meteor',
          triggered: false,
          hitIds: new Set(),
        });
        break;
      }
      case 'blink_ember': {
        sound.playExplosion();
        const originX = f.x;
        const originY = f.y;
        this.spawnBurst(originX, originY - 16, '#fb923c', 18, 280, 'ember');
        this.spawnRing(originX, originY - 16, 115, '#ef4444', 0.32, 4);
        // Hit close pursuers
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - originX, other.y - originY) < 125) {
            this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, originX, false, sp.accentColor);
          }
        }
        // Teleport backward away from threat
        const b = this.getBounds();
        f.x = Math.max(b.left + 40, Math.min(b.right - 40, f.x - dir * 185));
        f.y -= 28;
        this.spawnBurst(f.x, f.y - 16, '#fdba74', 12, 160, 'spark');
        break;
      }
      case 'solar_nova': {
        sound.playExplosion();
        this.trauma = Math.min(1, this.trauma + 0.45);
        this.spawnBloom(f.x, f.y - 16, 175, sp.accentColor, 0.34, 0.9);
        this.spawnRing(f.x, f.y - 16, 185, sp.accentColor, 0.38, 7);
        this.spawnBurst(f.x, f.y - 16, sp.accentColor, 26, 360, 'ember');
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) < 180) {
            this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, false, sp.accentColor);
          }
        }
        break;
      }
      case 'earthshaker': {
        sound.playExplosion();
        this.trauma = Math.min(1, this.trauma + 0.65);
        const b = this.getBounds();
        this.spawnBloom(f.x, b.floorY - 10, 190, sp.accentColor, 0.34, 0.9);
        this.spawnRing(f.x, b.floorY - 6, 220, sp.accentColor, 0.42, 8);
        this.spawnBurst(f.x, b.floorY - 8, '#fda4af', 28, 400, 'shard');
        this.addGroundDecal(f.x, b.floorY - 2, 74, '#f43f5e');
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) < 215) {
            this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, true, sp.accentColor);
          }
        }
        break;
      }
      case 'colossus_throw': {
        sound.playHit(true);
        const victim = this.fighters.find(
          (o) => isHostile(f, o, this.ffaMode) && o.action !== 'dead' && Math.hypot(o.x - f.x, o.y - f.y) < 125
        );
        if (victim) {
          this.spawnRing(victim.x, victim.y, 85, sp.accentColor, 0.3, 4);
          this.applyHitWithEffects(f, victim, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, true, sp.accentColor);
        }
        break;
      }
      case 'railbeam': {
        sound.playZap();
        this.trauma = Math.min(1, this.trauma + 0.55);
        this.spawnBloom(f.x + dir * 24, f.y - 22, 120, sp.accentColor, 0.25, 0.85);
        const angle = target ? Math.atan2(target.y - 16 - (f.y - 22), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        const endX = f.x + Math.cos(angle) * 900;
        const endY = f.y - 22 + Math.sin(angle) * 900;
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: f.x + dir * 24,
          y: f.y - 22,
          endX,
          endY,
          radius: 24,
          delay: 0,
          maxDelay: 0.01,
          duration: 0.25,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'beam_line',
          triggered: true,
          hitIds: new Set(),
          style: 'rail',
        });
        this.checkBeamHits(f, f.x, f.y - 22, endX, endY, sp, true);
        break;
      }
      case 'backflip_scatter': {
        sound.playSlash(true);
        f.vx = -dir * 380;
        f.vy = -340;
        f.grounded = false;
        const baseAngle = target ? Math.atan2(target.y - 16 - (f.y - 20), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        [-0.25, -0.08, 0.08, 0.25].forEach((offset) => {
          const a = baseAngle + offset;
          this.spawnProjectile(f, f.x + dir * 20, f.y - 20, Math.cos(a) * 720, Math.sin(a) * 720, 7, sp.damage * 0.45, 210, -110, 0.2, sp.accentColor, 'scatter', false, false);
        });
        break;
      }
      case 'arc_mine': {
        sound.playZap();
        const b = this.getBounds();
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: Math.max(b.left + 80, Math.min(b.right - 80, f.x + dir * 120)),
          y: b.floorY,
          radius: 70,
          delay: 0.3,
          maxDelay: 0.3,
          duration: 7.0,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'laser_trip',
          triggered: false,
          hitIds: new Set(),
        });
        break;
      }
      case 'orbital_strike': {
        sound.playZap();
        const tx = target ? target.x : f.x + dir * 280;
        const b = this.getBounds();
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: tx,
          y: b.floorY,
          radius: 85,
          delay: 0.65,
          maxDelay: 0.65,
          duration: 0.36,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'orbital',
          triggered: false,
          hitIds: new Set(),
        });
        break;
      }
      case 'shadow_step': {
        sound.playSlash(true);
        if (target) {
          this.spawnAfterimage(f, sp.accentColor);
          this.spawnBurst(f.x, f.y - 16, '#a855f7', 12, 160, 'smoke');
          const b = this.getBounds();
          const behindX = Math.max(b.left + 36, Math.min(b.right - 36, target.x - target.facing * 52));
          f.x = behindX;
          f.y = target.y;
          f.facing = target.x >= f.x ? 1 : -1;
          this.spawnBloom(f.x, f.y - 18, 90, sp.accentColor, 0.22, 0.75);
          this.spawnSlashArc(f.x + f.facing * 24, f.y - 18, 66, sp.accentColor, f.facing);
          this.applyHitWithEffects(f, target, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, false, sp.accentColor);
        }
        break;
      }
      case 'chain_hook': {
        sound.playSlash(true);
        const angle = target ? Math.atan2(target.y - 16 - (f.y - 20), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        this.spawnProjectile(f, f.x + dir * 20, f.y - 20, Math.cos(angle) * 780, Math.sin(angle) * 780, 12, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, sp.accentColor, 'hook_chain', false, false);
        break;
      }
      case 'void_vortex': {
        sound.playZap();
        const tx = target ? target.x : f.x + dir * 180;
        const ty = target ? target.y - 22 : f.y - 22;
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: tx,
          y: ty,
          radius: 145,
          delay: 0.75,
          maxDelay: 0.75,
          duration: 0.25,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'void_vortex',
          triggered: false,
          hitIds: new Set(),
        });
        break;
      }
      case 'lightning_palm': {
        sound.playZap();
        const hitList: Fighter[] = [];
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) < 120) {
            hitList.push(other);
          }
        }
        if (hitList.length > 0) {
          const primary = hitList[0];
          this.spawnLightning(f.x, f.y - 20, primary.x, primary.y - 18, sp.accentColor, 4);
          this.applyHitWithEffects(f, primary, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, false, sp.accentColor);
          // Chain lightning to another nearby enemy
          for (const extra of this.fighters) {
            if (extra.id !== primary.id && isHostile(f, extra, this.ffaMode) && extra.action !== 'dead' && Math.hypot(extra.x - primary.x, extra.y - primary.y) < 180) {
              this.spawnLightning(primary.x, primary.y - 18, extra.x, extra.y - 18, '#93c5fd', 3);
              this.applyHitWithEffects(f, extra, Math.round(sp.damage * 0.65), 180, -140, 0.3, primary.x, false, sp.accentColor);
              break;
            }
          }
        }
        break;
      }
      case 'thunderclap_dash': {
        sound.playZap();
        const enemies = this.fighters
          .filter((o) => isHostile(f, o, this.ffaMode) && o.action !== 'dead' && Math.hypot(o.x - f.x, o.y - f.y) < 360)
          .slice(0, 3);
        let prevX = f.x;
        let prevY = f.y - 20;
        for (const e of enemies) {
          this.spawnAfterimage(f, sp.accentColor);
          this.spawnBloom(e.x, e.y - 20, 100, sp.accentColor, 0.22, 0.75);
          this.spawnLightning(prevX, prevY, e.x, e.y - 20, sp.accentColor, 4.5);
          this.applyHitWithEffects(f, e, Math.round(sp.damage * 0.7), sp.knockbackX, sp.knockbackY, sp.ragdollForce, prevX, false, sp.accentColor);
          prevX = e.x;
          prevY = e.y - 20;
          f.x = e.x - f.facing * 26;
          f.y = e.y;
        }
        break;
      }
      case 'shock_uppercut': {
        sound.playHit(true);
        f.vy = -340;
        f.grounded = false;
        this.spawnRing(f.x + dir * 24, f.y - 28, 70, sp.accentColor, 0.28, 4);
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) < 105) {
            this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, false, sp.accentColor);
          }
        }
        break;
      }
      case 'static_halo': {
        sound.playZap();
        f.haloTimer = 6.0;
        f.haloTickTimer = 0.1;
        this.spawnRing(f.x, f.y - 18, 90, sp.accentColor, 0.35, 3);
        break;
      }
      case 'tempest_beam': {
        sound.playZap();
        sound.playExplosion();
        this.trauma = Math.min(1, this.trauma + 0.6);
        this.spawnBloom(f.x + dir * 22, f.y - 22, 130, sp.accentColor, 0.28, 0.85);
        const angle = target ? Math.atan2(target.y - 16 - (f.y - 22), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        const endX = f.x + Math.cos(angle) * 740;
        const endY = f.y - 22 + Math.sin(angle) * 740;
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: f.x + dir * 22,
          y: f.y - 22,
          endX,
          endY,
          radius: 36,
          delay: 0,
          maxDelay: 0.01,
          duration: 0.32,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'beam_line',
          triggered: true,
          hitIds: new Set(),
          style: 'tempest',
        });
        this.checkBeamHits(f, f.x, f.y - 22, endX, endY, sp, true);
        break;
      }
      case 'scythe_reap': {
        sound.playSlash(true);
        this.spawnBloom(f.x + dir * 32, f.y - 18, 120, sp.accentColor, 0.25, 0.75);
        this.spawnSlashArc(f.x + dir * 32, f.y - 18, 115, sp.accentColor, dir);
        let drained = 0;
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) < 145) {
            const res = this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, false, sp.accentColor);
            drained += Math.round(res.finalDamage * 0.5);
          }
        }
        if (drained > 0) {
          f.hp = Math.min(f.maxHp, f.hp + drained);
          this.spawnFloater(f.x, f.y - 52, `+${drained}`, '#4ade80', 1.05);
        }
        break;
      }
      case 'bone_eruption': {
        sound.playExplosion();
        const tx = target ? target.x : f.x + dir * 180;
        const b = this.getBounds();
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: tx,
          y: b.floorY,
          radius: 90,
          delay: 0.45,
          maxDelay: 0.45,
          duration: 0.4,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'bone_spikes',
          triggered: false,
          hitIds: new Set(),
        });
        break;
      }
      case 'soul_wisps': {
        sound.playZap();
        [-0.3, 0, 0.3].forEach((offset, idx) => {
          const a = (dir === 1 ? -0.4 : Math.PI + 0.4) + offset;
          this.spawnProjectile(f, f.x + dir * 16, f.y - 26 - idx * 6, Math.cos(a) * 330, Math.sin(a) * 330, 10, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, sp.accentColor, 'soul_wisp', true, false);
        });
        break;
      }
      case 'dread_harvest': {
        sound.playSlash(true);
        const angle = target ? Math.atan2(target.y - 16 - (f.y - 20), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        this.spawnProjectile(f, f.x + dir * 24, f.y - 20, Math.cos(angle) * 580, Math.sin(angle) * 580, 22, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, sp.accentColor, 'boomerang_scythe', false, true);
        break;
      }
      case 'rally_cry': {
        sound.playBlock(true);
        const heal = 35;
        f.hp = Math.min(f.maxHp, f.hp + heal);
        this.spawnFloater(f.x, f.y - 52, `+${heal}`, '#fde047', 1.05);
        this.spawnBloom(f.x, f.y - 18, 120, sp.accentColor, 0.28, 0.8);
        this.spawnRing(f.x, f.y - 16, 125, sp.accentColor, 0.4, 4.5);
        this.speakLine(f, 'taunt');
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) < 125) {
            this.applyHitWithEffects(f, other, sp.damage || 8, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, false, sp.accentColor);
          }
        }
        break;
      }
      case 'frost_nova': {
        sound.playExplosion();
        const b = this.getBounds();
        this.spawnBloom(f.x, f.y - 18, 165, sp.accentColor, 0.36, 0.9);
        this.spawnRing(f.x, f.y - 16, 175, sp.accentColor, 0.38, 6);
        this.spawnBurst(f.x, f.y - 16, '#bae6fd', 24, 340, 'shard');
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: f.x,
          y: b.floorY,
          radius: 145,
          delay: 0,
          maxDelay: 0.01,
          duration: 3.4,
          damage: 6,
          knockbackY: -90,
          ragdollForce: 0,
          color: '#38bdf8',
          kind: 'frost_zone',
          triggered: true,
          hitIds: new Set(),
        });
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) < 175) {
            other.slowTimer = 3.2;
            this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, false, sp.accentColor);
          }
        }
        break;
      }
      case 'ice_lance': {
        sound.playSlash(true);
        const base = target ? Math.atan2(target.y - 16 - (f.y - 22), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        [-0.12, 0.12].forEach((offset) => {
          const a = base + offset;
          this.spawnProjectile(f, f.x + dir * 22, f.y - 22, Math.cos(a) * 660, Math.sin(a) * 660, 10, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, sp.accentColor, 'ice_lance', false, true, { applySlow: true });
        });
        break;
      }
      case 'storm_call': {
        sound.playZap();
        const tx = target ? target.x : f.x + dir * 240;
        const b = this.getBounds();
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: tx,
          y: b.floorY,
          radius: 92,
          delay: 0.55,
          maxDelay: 0.55,
          duration: 0.34,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'lightning_pillar',
          triggered: false,
          hitIds: new Set(),
        });
        break;
      }
      case 'vampire_bite': {
        sound.playSlash(true);
        if (target) {
          this.spawnAfterimage(f, sp.accentColor);
          const b = this.getBounds();
          f.x = Math.max(b.left + 36, Math.min(b.right - 36, target.x - dir * 42));
          f.y = target.y;
          this.spawnBloom(target.x, target.y - 18, 95, '#fb7185', 0.22, 0.8);
          const res = this.applyHitWithEffects(f, target, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, false, sp.accentColor);
          const heal = Math.round(res.finalDamage * 0.75);
          if (heal > 0) {
            f.hp = Math.min(f.maxHp, f.hp + heal);
            this.spawnFloater(f.x, f.y - 54, `+${heal}`, '#fb7185', 1.1);
          }
        }
        break;
      }
      case 'bat_swarm': {
        sound.playZap();
        [-0.25, 0, 0.25].forEach((offset) => {
          const a = (dir === 1 ? -0.35 : Math.PI + 0.35) + offset;
          this.spawnProjectile(f, f.x + dir * 16, f.y - 22, Math.cos(a) * 370, Math.sin(a) * 370, 8, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, sp.accentColor, 'bat', true, false, { status: sp.status, statusDuration: sp.statusDuration });
        });
        // A cloud of smaller bats screens the caster as the swarm leaves
        for (let i = 0; i < 8; i++) this.spawnParticle(f.x + (Math.random() - 0.5) * 50, f.y - 30 - Math.random() * 30, dir * (60 + Math.random() * 120), -40 - Math.random() * 80, '#1c1917', 4, 0.6, 'feather', -60);
        break;
      }
      case 'guillotine_chop': {
        sound.playHit(true);
        const reach = 145;
        this.spawnSlashArc(f.x + dir * 28, f.y - 22, reach * 0.75, sp.accentColor, dir);
        {
          this.trauma = Math.min(1, this.trauma + 0.5);
          this.spawnBloom(f.x + dir * 32, f.y - 16, 130, sp.accentColor, 0.26, 0.85);
        }
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) < reach) {
            this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, !!sp.unblockable, sp.accentColor, sp.status, sp.statusDuration);
          }
        }
        break;
      }
      case 'vine_snare': {
        sound.playExplosion();
        const tx = target ? target.x : f.x + dir * 180;
        const b = this.getBounds();
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: tx,
          y: b.floorY,
          radius: 95,
          delay: 0.42,
          maxDelay: 0.42,
          duration: 0.48,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: '#22c55e',
          kind: 'vine_trap',
          triggered: false,
          hitIds: new Set(),
          status: sp.status ?? 'root',
          statusDuration: sp.statusDuration ?? 2.2,
        });
        break;
      }
      case 'totem_shock': {
        sound.playZap();
        this.spawnBloom(f.x, f.y - 18, 135, sp.accentColor, 0.28, 0.8);
        this.spawnRing(f.x, f.y - 16, 185, sp.accentColor, 0.35, 5);
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) < 185) {
            this.spawnLightning(f.x, f.y - 18, other.x, other.y - 18, sp.accentColor, 3.5);
            this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, false, sp.accentColor, sp.status ?? 'shock', sp.statusDuration ?? 2.5);
          }
        }
        break;
      }
      case 'hydra_barrage': {
        const isWeb = false;
        if (isWeb) sound.playBowShot();
        else sound.playPoison();
        const base = target ? Math.atan2(target.y - 16 - (f.y - 22), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        // Four heads spit lobbed venom that arcs and splashes, unlike a straight fire volley
        const offsets = [-0.5, -0.32, -0.16, 0.02];
        const kind: Projectile['kind'] = isWeb ? 'web_net' : 'venom_glob';
        offsets.forEach((offset) => {
          const a = base + offset;
          this.spawnProjectile(
            f,
            f.x + dir * 22,
            f.y - 22,
            Math.cos(a) * 560,
            Math.sin(a) * 560,
            11,
            sp.damage,
            sp.knockbackX,
            sp.knockbackY,
            sp.ragdollForce,
            sp.accentColor,
            kind,
            false,
            false,
            { status: sp.status, statusDuration: sp.statusDuration, gravity: 620, applyPoison: true }
          );
        });
        break;
      }
      case 'kraken_crush': {
        sound.playHit(true);
        this.trauma = Math.min(1, this.trauma + 0.52);
        const b = this.getBounds();
        this.spawnBloom(f.x + dir * 32, b.floorY - 12, 160, sp.accentColor, 0.3, 0.88);
        this.spawnRing(f.x + dir * 32, b.floorY - 6, sp.rangeMax, sp.accentColor, 0.38, 7);
        this.spawnBurst(f.x + dir * 32, b.floorY - 10, sp.accentColor, 24, 340, 'shard');
        this.addGroundDecal(f.x + dir * 32, b.floorY - 2, 56, sp.accentColor);
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) < sp.rangeMax) {
            this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, !!sp.unblockable, sp.accentColor, sp.status, sp.statusDuration);
          }
        }
        break;
      }
      case 'magma_eruption': {
        sound.playExplosion();
        const tx = target ? target.x : f.x + dir * 200;
        const b = this.getBounds();
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: tx,
          y: b.floorY,
          radius: 108,
          delay: 0.55,
          maxDelay: 0.55,
          duration: 3.6,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'magma_pool',
          triggered: false,
          hitIds: new Set(),
          status: sp.status ?? 'burn',
          statusDuration: sp.statusDuration ?? 3.0,
        });
        break;
      }
      // ==================== 14 NEW MK & HORROR SIGNATURE SPECIALS ====================
      // ===== NIGHTMARE HORROR SPECIALS =====
      case 'nm_flesh_hook': {
        sound.playBoneCrunch();
        const angle = target ? Math.atan2(target.y - 16 - (f.y - 22), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        this.spawnBloom(f.x + dir * 22, f.y - 20, 85, sp.accentColor, 0.22, 0.72);
        this.spawnProjectile(f, f.x + dir * 24, f.y - 22, Math.cos(angle) * 840, Math.sin(angle) * 840, 11, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, sp.accentColor, 'flesh_hook', false, false, {
          status: sp.status ?? 'hemorrhage',
          statusDuration: sp.statusDuration ?? 3.6,
        });
        break;
      }
      case 'nm_abyssal_maw': {
        sound.playBoneCrunch();
        const tx = target ? target.x : f.x + dir * 155;
        const b = this.getBounds();
        this.spawnBloom(tx, b.floorY - 12, 145, sp.accentColor, 0.34, 0.85);
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: tx,
          y: b.floorY,
          radius: 82,
          delay: 0.28,
          maxDelay: 0.28,
          duration: 0.65,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'abyssal_maw_trap',
          triggered: false,
          hitIds: new Set(),
          status: sp.status ?? 'hemorrhage',
          statusDuration: sp.statusDuration ?? 3.6,
        });
        break;
      }
      case 'nm_bone_prison': {
        sound.playBoneCrunch();
        const tx = target ? target.x : f.x + dir * 165;
        const b = this.getBounds();
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: tx,
          y: b.floorY,
          radius: 86,
          delay: 0.24,
          maxDelay: 0.24,
          duration: 1.5,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'bone_cage_trap',
          triggered: false,
          hitIds: new Set(),
          status: sp.status ?? 'root',
          statusDuration: sp.statusDuration ?? 2.6,
        });
        break;
      }
      case 'nm_blood_rain': {
        sound.playAbyssalDrone();
        const tx = target ? target.x : f.x + dir * 190;
        const b = this.getBounds();
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: tx,
          y: b.floorY,
          radius: 118,
          delay: 0.16,
          maxDelay: 0.16,
          duration: 3.4,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'blood_rain_cloud',
          triggered: false,
          hitIds: new Set(),
          status: sp.status ?? 'hemorrhage',
          statusDuration: sp.statusDuration ?? 3.4,
        });
        break;
      }
      case 'nm_tendril_impale': {
        sound.playHorrorScreech();
        const tx = target ? target.x : f.x + dir * 150;
        const b = this.getBounds();
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: tx,
          y: b.floorY,
          radius: 90,
          delay: 0.2,
          maxDelay: 0.2,
          duration: 0.72,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'void_tendril_pit',
          triggered: false,
          hitIds: new Set(),
          status: sp.status ?? 'bleed',
          statusDuration: sp.statusDuration ?? 3.4,
        });
        // Also hurl 3 piercing blood needles toward target
        const base = target ? Math.atan2(target.y - 16 - (f.y - 22), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        [-0.08, 0, 0.08].forEach((off) => {
          const a = base + off;
          this.spawnProjectile(f, f.x + dir * 20, f.y - 22, Math.cos(a) * 690, Math.sin(a) * 690, 7, Math.round(sp.damage * 0.4), sp.knockbackX * 0.4, -90, 0.2, sp.accentColor, 'blood_needle', false, true, {
            status: sp.status ?? 'bleed',
            statusDuration: 2.5,
          });
        });
        break;
      }
      case 'nm_screaming_choir': {
        sound.playHorrorScreech();
        this.trauma = Math.min(1, this.trauma + 0.5);
        this.spawnBloom(f.x, f.y - 28, sp.rangeMax * 1.45, sp.accentColor, 0.36, 0.9);
        this.spawnRing(f.x, f.y - 24, sp.rangeMax, sp.accentColor, 0.34, 6);
        this.spawnRing(f.x, f.y - 24, sp.rangeMax * 0.65, '#f8fafc', 0.26, 3.5);
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) <= sp.rangeMax) {
            this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, !!sp.unblockable, sp.accentColor, sp.status ?? 'fear', sp.statusDuration ?? 3.2);
            this.applyStatusEffect(other, 'sonic_ring', 2.4);
          }
        }
        break;
      }
      case 'nm_soul_harvest': {
        sound.playAbyssalDrone();
        this.spawnBloom(f.x, f.y - 20, sp.rangeMax * 1.3, sp.accentColor, 0.36, 0.88);
        this.spawnRing(f.x, f.y - 18, sp.rangeMax, sp.accentColor, 0.38, 5);
        let drained = 0;
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) <= sp.rangeMax) {
            const res = this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, !!sp.unblockable, sp.accentColor, sp.status ?? 'soul_drain', sp.statusDuration ?? 3.8);
            drained += Math.round(res.finalDamage * 0.55);
          }
        }
        if (drained > 0) {
          f.hp = Math.min(f.maxHp, f.hp + drained);
          this.spawnFloater(f.x, f.y - 54, `+${drained} FEED`, sp.accentColor, 1.0);
        }
        // Release homing abyss skull wisps
        const base = target ? Math.atan2(target.y - 16 - (f.y - 24), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        [-0.35, 0.35].forEach((off) => {
          const a = base + off;
          this.spawnProjectile(f, f.x + dir * 16, f.y - 24, Math.cos(a) * 440, Math.sin(a) * 440, 10, Math.round(sp.damage * 0.55), 180, -140, 0.3, sp.accentColor, 'abyss_skull', true, false, {
            status: 'soul_drain',
            statusDuration: 3.0,
          });
        });
        break;
      }
      case 'nm_maddening_gaze': {
        sound.playHorrorScreech();
        const angle = target ? Math.atan2(target.y - 16 - (f.y - 34), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        const endX = f.x + Math.cos(angle) * Math.max(360, sp.rangeMax);
        const endY = f.y - 34 + Math.sin(angle) * Math.max(360, sp.rangeMax);
        this.spawnBloom(f.x + dir * 18, f.y - 34, 95, sp.accentColor, 0.25, 0.85);
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: f.x + dir * 16,
          y: f.y - 34,
          endX,
          endY,
          radius: 16,
          delay: 0,
          maxDelay: 0.01,
          duration: 0.34,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'beam_line',
          triggered: true,
          hitIds: new Set(),
          style: 'lens',
        });
        this.checkBeamHits(f, f.x + dir * 16, f.y - 34, endX, endY, sp, !!sp.unblockable);
        // Fire cursed eye orb alongside gaze
        this.spawnProjectile(f, f.x + dir * 20, f.y - 34, Math.cos(angle) * 580, Math.sin(angle) * 580, 11, Math.round(sp.damage * 0.5), 140, -100, 0.25, sp.accentColor, 'lens_shard', false, true, {
          status: sp.status ?? 'nightmare',
          statusDuration: sp.statusDuration ?? 3.2,
        });
        break;
      }
      case 'nm_void_possess': {
        sound.playHorrorScreech();
        this.spawnAfterimage(f, sp.accentColor);
        const b = this.getBounds();
        f.stealthTimer = Math.max(f.stealthTimer, 0.35);
        f.invulnTimer = Math.max(f.invulnTimer, 0.32);
        if (target) {
          const behindX = Math.max(b.left + 44, Math.min(b.right - 44, target.x + target.facing * -46));
          f.x = behindX;
          f.y = target.y;
          f.facing = target.x >= f.x ? 1 : -1;
        } else {
          f.x = Math.max(b.left + 44, Math.min(b.right - 44, f.x + dir * 190));
        }
        this.spawnBloom(f.x, f.y - 20, 115, sp.accentColor, 0.3, 0.88);
        this.spawnSlashArc(f.x + f.facing * 26, f.y - 20, 72, sp.accentColor, f.facing);
        if (target && Math.hypot(target.x - f.x, target.y - f.y) <= 115) {
          this.applyHitWithEffects(f, target, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, !!sp.unblockable, sp.accentColor, sp.status ?? 'nightmare', sp.statusDuration ?? 3.4);
        }
        break;
      }
      // ==================== ENERGY BEAM & AURA SPECIALS ====================
      // ==================== ONE PIECE CROSSOVER SPECIALS ====================
      // ==================== CHAINSAW MAN SPECIALS ====================
      // ==================== ONE PUNCH MAN & JJK SPECIALS ====================
      default:
        this.startTickNativeSpecial(f, sp, dir, target);
        break;
    }
  }

  // ======================= CHOREOGRAPHED SPECIALS =======================

  /** Start-of-active behaviour for bespoke styles whose work happens per tick (dashes, dives, channels). */
  private startTickNativeSpecial(f: Fighter, sp: SpecialAttackDef, dir: 1 | -1, target: Fighter | null) {
    const st = sp.style;
    const b = this.getBounds();
    if (st === 'bull_stampede' || st === 'crusader_ram') {
      sound.playHit(true);
      this.spawnAfterimage(f, sp.accentColor);
      f.vx = dir * (st === 'bull_stampede' ? 760 : 680);
      this.spawnGroundDust(f.x, b.floorY, -dir, 10, sp.accentColor);
      return;
    }
    if (st === 'demon_dive' || st === 'gargoyle_drop' || st === 'lich_dive') {
      sound.playSlash(true);
      const dx = target ? target.x - f.x : dir * 200;
      f.vy = -560;
      f.vx = Math.max(-420, Math.min(420, dx * 1.4));
      f.grounded = false;
      this.spawnGroundDust(f.x, b.floorY, 0, 12, '#d6d3d1');
      this.spawnRing(f.x, b.floorY - 4, 70, sp.accentColor, 0.3, 3);
      return;
    }
    // Channels: flame jets, breath cones, spinning frenzies, pike walls
    sound.playSlash(true);
    f.vx = dir * 120;
    this.spawnRing(f.x, f.y - 18, 60, sp.accentColor, 0.26, 3);
  }

  /** The engine exposes its pooled spawners to the attack kit modules through this view. */
  private get kit(): KitHost {
    return this as unknown as KitHost;
  }

  private get asc(): AscHost {
    return this as unknown as AscHost;
  }

  /** Beam clash shout (used by the Ascended kit). */
  public speakClash(f: Fighter) {
    if (Math.random() < 0.6) this.speakLine(f, 'clash', true);
  }

  /**
   * Ascended power-up: spends super meter to step into the next form. An aura flare shakes the arena and
   * throws nearby foes back; the form keeps the fighter's health ratio (no heal).
   */
  public transformAscended(f: Fighter): boolean {
    const def = ARCHETYPES[f.archetypeId];
    if (!def.isAscended || f.action === 'dead' || !getNextEvolutionDef(f.archetypeId, f.evolutionStage)) return false;
    if (!this.evolveFighter(f, true)) return false;
    f.superMeter = Math.max(0, f.superMeter - 45);
    const evo = getActiveEvolutionDef(f.archetypeId, f.evolutionStage);
    const color = evo?.auraColor ?? def.auraColor;
    const b = this.getBounds();
    this.trauma = Math.min(1, this.trauma + 0.55);
    this.addHitstop(0.1);
    this.spawnRing(f.x, f.y - 20, 240, color, 0.55, 8);
    this.addGroundDecal(f.x, b.floorY - 2, 90, color);
    for (let i = 0; i < 14; i++) this.spawnParticle(f.x + (Math.random() - 0.5) * 120, b.floorY - 4, (Math.random() - 0.5) * 120, -260 - Math.random() * 320, i % 2 ? '#a8a29e' : color, 3 + Math.random() * 3, 1, i % 2 ? 'shard' : 'ember', 650);
    f.action = 'taunt';
    f.actionTimer = 0;
    f.actionDuration = 0.5;
    f.invulnTimer = Math.max(f.invulnTimer, 0.5);
    return true;
  }

  private startChoreography(f: Fighter, sp: SpecialAttackDef) {
    f.choreoBeatIndex = 0;
    f.choreoOriginX = f.x;
    f.choreoOriginY = f.y;
    f.pendingHitTargetIds.clear();
    this.tickChoreography(f, sp, 0);
  }

  private tickChoreography(f: Fighter, sp: SpecialAttackDef, dt: number) {
    const ch = getChoreographyForSpecial(sp, f.evolutionStage);
    if (!ch) return;
    const t = f.actionDuration > 0 ? f.actionTimer / f.actionDuration : 1;
    while (f.choreoBeatIndex < ch.beats.length && ch.beats[f.choreoBeatIndex].at <= t + 1e-6) {
      const beat = ch.beats[f.choreoBeatIndex];
      f.choreoBeatIndex++;
      this.runBeat(f, sp, beat);
    }
    const cd = ch.continuousDash;
    if (cd && dt > 0) {
      if (cd.vx) f.vx = f.facing * cd.vx;
      if (cd.vy) f.vy = cd.vy;
      if (Math.random() < dt * (cd.afterimageRate ?? 20)) this.spawnAfterimage(f, sp.accentColor);
      if (cd.particle && Math.random() < 0.6) {
        this.spawnParticle(f.x - f.facing * 10, f.y - 10 + (Math.random() - 0.5) * 30, -f.vx * 0.15, -20, sp.accentColor, 4, 0.3, cd.particle);
      }
      if (f.grounded && Math.random() < dt * 18) this.spawnGroundDust(f.x, this.getBounds().floorY, -f.facing, 2, '#cbd5e1');
      const share = cd.damageShare ?? 0;
      if (share > 0) {
        for (const other of this.fighters) {
          if (!isHostile(f, other, this.ffaMode) || other.action === 'dead' || f.pendingHitTargetIds.has(other.id)) continue;
          if (Math.hypot(other.x - f.x, other.y - f.y) < (cd.hitRadius ?? 80)) {
            f.pendingHitTargetIds.add(other.id);
            const kbX = cd.carry ? 0 : cd.launch ? sp.knockbackX * 0.25 : sp.knockbackX;
            const kbY = cd.launch ? -Math.max(520, Math.abs(sp.knockbackY) * 1.5) : cd.carry ? -40 : sp.knockbackY;
            this.applyHitWithEffects(f, other, Math.max(1, Math.round(sp.damage * share)), kbX, kbY, cd.carry ? 0 : sp.ragdollForce, f.x, !!sp.unblockable, sp.accentColor, cd.mark ? 'mark' : sp.status, cd.mark ? 2.5 : sp.statusDuration);
          }
        }
        if (cd.carry) {
          // Pin everything already struck to the front of the charge
          for (const other of this.fighters) {
            if (!f.pendingHitTargetIds.has(other.id) || other.action === 'dead' || !isHostile(f, other, this.ffaMode)) continue;
            const b = this.getBounds();
            other.x = Math.max(b.left + 20, Math.min(b.right - 20, f.x + f.facing * 46));
            other.vx = f.vx;
            other.vy = Math.min(other.vy, 0);
          }
        }
      }
    }
  }

  private beatSfx(kind: SpecialBeatSpec['sfx']) {
    switch (kind) {
      case 'slash': sound.playSlash(true); break;
      case 'zap': sound.playZap(); break;
      case 'explosion': sound.playExplosion(); break;
      case 'hit': sound.playHit(true); break;
      case 'roar': sound.playCreatureRoar(true); break;
      case 'magic': sound.playMagicCast('arcane'); break;
      case 'ice': sound.playMagicCast('ice'); break;
      case 'heal': sound.playHeal(); break;
      case 'warp': sound.playWarp(); break;
      default: break;
    }
  }

  private beatVfx(kind: BeatVfx | undefined, x: number, y: number, color: string, radius: number) {
    if (!kind) return;
    switch (kind) {
      case 'ring': this.spawnRing(x, y, radius, color, 0.34, 4); break;
      case 'pillar': this.spawnPillarBurst(x, Math.max(40, radius * 0.6), color, 0.5); break;
      case 'starburst': this.spawnStarburst(x, y, radius, color, 12, 0.28); break;
      case 'petals': for (let i = 0; i < 14; i++) this.spawnParticle(x + (Math.random() - 0.5) * radius, y - Math.random() * 40, (Math.random() - 0.5) * 220, -60 - Math.random() * 120, Math.random() < 0.5 ? color : '#fbcfe8', 4 + Math.random() * 3, 0.8, 'shard', 60); break;
      case 'shards': this.spawnBurst(x, y, color, 16, 320, 'shard'); break;
      case 'embers': this.spawnBurst(x, y, color, 18, 260, 'ember'); break;
      case 'smoke': this.spawnBurst(x, y, '#1e1b4b', 12, 140, 'smoke'); break;
      case 'sparks': this.spawnBurst(x, y, color, 16, 340, 'spark'); break;
      case 'runes': this.spawnRing(x, y, radius * 0.7, color, 0.5, 2); this.spawnRing(x, y, radius, color, 0.6, 1.5); break;
      case 'lightning': this.spawnLightning(x, y - 260, x + (Math.random() - 0.5) * 40, y, color, 3); break;
      case 'glyphs': {
        // Eldritch glyph ring: two counter-rotating rings studded with drifting sigils
        this.spawnRing(x, y, radius * 0.75, color, 0.55, 2);
        this.spawnRing(x, y, radius * 1.05, '#f5d0fe', 0.45, 1.2);
        const n = 10;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          const r = radius * 0.85;
          this.spawnParticle(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.55, -Math.sin(a) * 40, -30 + Math.cos(a) * 20, i % 2 ? color : '#fdf4ff', 5 + Math.random() * 2, 0.9, 'glyph', -20);
        }
        break;
      }
      case 'ink': for (let i = 0; i < 14; i++) { const a = Math.random() * Math.PI * 2; const v = 60 + Math.random() * 200; this.spawnParticle(x, y, Math.cos(a) * v, Math.sin(a) * v - 30, i % 3 === 0 ? color : '#05030a', 4 + Math.random() * 5, 0.7 + Math.random() * 0.4, 'ink', -10); } break;
      case 'moths': for (let i = 0; i < 10; i++) this.spawnParticle(x + (Math.random() - 0.5) * radius, y - Math.random() * 40, (Math.random() - 0.5) * 160, -40 - Math.random() * 90, i % 3 === 0 ? '#fde68a' : color, 4 + Math.random() * 2, 1.1 + Math.random() * 0.5, 'moth', -25); break;
      case 'chains': for (let i = 0; i < 12; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2; const v = 180 + Math.random() * 220; this.spawnParticle(x + (Math.random() - 0.5) * 30, y, Math.cos(a) * v, Math.sin(a) * v, i % 2 ? '#a8a29e' : '#78716c', 3.5 + Math.random() * 1.5, 0.7, 'link', 700); } break;
      case 'confetti': for (let i = 0; i < 18; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6; const v = 160 + Math.random() * 260; const pal = ['#facc15', '#a855f7', '#f472b6', '#22d3ee', '#4ade80']; this.spawnParticle(x, y, Math.cos(a) * v, Math.sin(a) * v, pal[i % pal.length], 3 + Math.random() * 2, 1.0 + Math.random() * 0.5, 'confetti', 220); } break;
      case 'splash': {
        this.spawnRing(x, y + 10, radius * 0.6, '#5eead4', 0.32, 2.5);
        for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.8; const v = 200 + Math.random() * 260; this.spawnParticle(x + (Math.random() - 0.5) * radius * 0.5, y + 10, Math.cos(a) * v, Math.sin(a) * v, i % 3 === 0 ? '#ccfbf1' : color, 2.5 + Math.random() * 2, 0.6 + Math.random() * 0.3, 'droplet', 900); }
        break;
      }
      case 'madness':
        this.madnessTimer = Math.min(2.2, Math.max(this.madnessTimer, 1.4));
        this.spawnRing(x, y, radius, '#ef4444', 0.3, 2);
        this.spawnRing(x + 4, y, radius, '#22d3ee', 0.3, 2);
        break;
    }
  }

  /** Eldritch & Horror per-fighter timers: infest drain, reflection curse, the bog butcher rising again. */
  private tickHorrorEffects(f: Fighter, dt: number) {
    tickKitFighter(this.kit, f, dt);
    if (f.channelKind) tickChannel(this.kit, f, f.action === 'special_active' ? getFighterEffectiveSpecials(f)[f.activeSpecialIndex] : undefined, dt);
    if ((f.infestTimer ?? 0) > 0) {
      f.infestTimer = Math.max(0, (f.infestTimer ?? 0) - dt);
      if (f.action !== 'dead') {
        const drain = 15 * dt;
        f.hp = Math.max(1, f.hp - drain);
        const host = this.fighters.find((o) => o.id === f.infestOwnerId);
        if (host && host.action !== 'dead') host.hp = Math.min(host.maxHp, host.hp + drain * 0.8);
        if (Math.random() < dt * 9) this.spawnParticle(f.x + (Math.random() - 0.5) * 16, f.y - 20 + (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 30, -40, Math.random() < 0.5 ? '#22d3ee' : '#be123c', 3, 0.45, 'ink', -20);
      }
    }
    if ((f.mirrorCurseTimer ?? 0) > 0) {
      f.mirrorCurseTimer = Math.max(0, (f.mirrorCurseTimer ?? 0) - dt);
      if (Math.random() < dt * 6) this.spawnParticle(f.x + (Math.random() - 0.5) * 24, f.y - 30, 0, -30, '#5eead4', 2.6, 0.5, 'droplet', 200);
    }
    if (f.riseAgainFx) {
      f.riseAgainFx = false;
      const c = ARCHETYPES[f.archetypeId].auraColor;
      this.spawnFloater(f.x, f.y - 80, 'RISES AGAIN', c, 1.4);
      this.spawnRing(f.x, f.y - 20, 140, c, 0.5, 4);
      this.spawnBurst(f.x, f.y - 10, '#3f6212', 18, 220, 'ink');
      this.beatVfx('splash', f.x, f.y - 10, '#65a30d', 90);
      this.trauma = Math.min(1, this.trauma + 0.5);
      sound.playCreatureRoar(true);
    }
  }

  private hitArea(f: Fighter, sp: SpecialAttackDef, beat: SpecialBeatSpec, cx: number, cy: number, radius: number, frontOnly = false): number {
    const dmg = Math.max(1, Math.round(sp.damage * beat.damageShare));
    const km = beat.knockbackMult ?? 1;
    let hits = 0;
    for (const other of this.fighters) {
      if (!isHostile(f, other, this.ffaMode) || other.action === 'dead') continue;
      const dx = other.x - cx;
      if (frontOnly && Math.sign(dx || f.facing) !== f.facing && Math.abs(dx) > 24) continue;
      if (Math.hypot(dx, other.y - 16 - cy) <= radius) {
        hits++;
        const res = this.applyHitWithEffects(f, other, dmg, sp.knockbackX * km, sp.knockbackY * km, sp.ragdollForce * km, f.x, !!sp.unblockable, sp.accentColor, beat.status ?? sp.status, beat.statusDuration ?? sp.statusDuration);
        if (beat.lifesteal && res.finalDamage > 0 && f.action !== 'dead') {
          const amt = Math.max(1, Math.round(res.finalDamage * beat.lifesteal));
          f.hp = Math.min(f.maxHp, f.hp + amt);
          this.spawnFloater(f.x, f.y - 60, `+${amt}`, '#f43f5e', 0.8);
        }
      }
    }
    return hits;
  }

  private livingEnemies(f: Fighter, cap = 6): Fighter[] {
    const list = this.fighters.filter((o) => isHostile(f, o, this.ffaMode) && o.action !== 'dead');
    list.sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x));
    return list.slice(0, cap);
  }

  private runBeat(f: Fighter, sp: SpecialAttackDef, beat: SpecialBeatSpec) {
    const b = this.getBounds();
    const target = findNearestEnemy(f, this.fighters, this.ffaMode);
    const dir: 1 | -1 = target ? (target.x >= f.x ? 1 : -1) : f.facing;
    const def = ARCHETYPES[f.archetypeId];
    const color = sp.isUltimate ? def.auraColor : sp.accentColor;
    const clampX = (x: number, m = 40) => Math.max(b.left + m, Math.min(b.right - m, x));
    const share = beat.damageShare;
    const dmg = Math.max(1, Math.round(sp.damage * share));
    const status = beat.status ?? sp.status;
    const statusDuration = beat.statusDuration ?? sp.statusDuration;
    if (beat.kind !== 'dash') f.facing = dir;
    // Melee and grappler fighters never launch anything: a copied or evolved shot becomes a close strike
    if (isCloseIdentity(def.identity) && (beat.kind === 'proj' || beat.kind === 'summon' || beat.kind === 'orbit' || beat.kind === 'clone' || beat.kind === 'beam' || beat.kind === 'clash_beam')) {
      for (const nb of closeBeatAtRuntime(beat)) this.runBeat(f, sp, nb);
      return;
    }
    this.beatSfx(beat.sfx);
    if (beat.shake) this.trauma = Math.min(1, this.trauma + beat.shake);
    if (beat.hitstop) this.addHitstop(beat.hitstop);
    if (runAscendedBeat(this.asc, f, sp, beat, color)) {
      runtimeCounters.kitBeat[beat.kind] = (runtimeCounters.kitBeat[beat.kind] ?? 0) + 1;
      this.beatVfx(beat.vfx, f.x, f.y - 20, color, beat.radius ?? 90);
      return;
    }
    if (runKitBeat(this.kit, f, sp, beat, color)) {
      runtimeCounters.kitBeat[beat.kind] = (runtimeCounters.kitBeat[beat.kind] ?? 0) + 1;
      this.beatVfx(beat.vfx, f.x, f.y - 20, color, beat.radius ?? 90);
      return;
    }

    switch (beat.kind) {
      case 'slash': {
        const radius = beat.radius ?? 90;
        const cx = f.x + dir * (beat.offsetX ?? 34);
        const cy = f.y - 20 + (beat.offsetY ?? 0);
        this.spawnSlashArc(cx, cy, radius, color, dir, beat.slashKind ?? 'slash');
        if (share > 0) this.hitArea(f, sp, beat, cx, cy, radius * 0.9, (beat.offsetX ?? 34) !== 0);
        this.beatVfx(beat.vfx, cx, cy, color, radius);
        break;
      }
      case 'slam': {
        const radius = beat.radius ?? 120;
        const cx = beat.atTarget && target ? target.x : f.x;
        const floor = b.floorY;
        this.spawnRing(cx, floor - 6, radius, color, 0.36, 6);
        this.spawnBloom(cx, floor - 14, radius * 1.1, color, 0.3, 0.85);
        this.spawnGroundDust(cx, floor, 0, 18, '#d6d3d1');
        this.addGroundDecal(cx, floor - 2, radius * 0.4, color);
        this.trauma = Math.min(1, this.trauma + 0.3);
        if (share > 0) this.hitArea(f, sp, beat, cx, Math.min(f.y, floor - 30), radius);
        this.beatVfx(beat.vfx, cx, floor - 20, color, radius);
        break;
      }
      case 'proj': {
        const count = beat.projCount ?? 1;
        const speed = beat.projSpeed ?? 600;
        const kind = beat.projKind ?? 'spark_orb';
        const groundKind = kind === 'ground_wave' || kind === 'gear_saw' || kind === 'crawler' || kind === 'tide_wave' || KIT_GROUND_PROJECTILES.has(kind);
        if (beat.fromSky) {
          const anchors = beat.allEnemies ? this.livingEnemies(f) : target ? [target] : [];
          const xs: number[] = [];
          for (const a of anchors.length ? anchors : [{ x: f.x + dir * 180 } as Fighter]) for (let i = 0; i < count; i++) xs.push(a.x + (i - (count - 1) / 2) * (beat.spacing ?? 46));
          const perSky = Math.max(1, Math.round(dmg / Math.max(1, Math.min(xs.length, 3) * 0.8)));
          xs.slice(0, 12).forEach((x, i) => spawnSkyfall(this.kit, f, sp, { ...beat, status, statusDuration }, clampX(x, 30), perSky, color, i % 3));
          this.beatVfx(beat.vfx, f.x, f.y - 40, color, 80);
          break;
        }
        const effS = def.scale * getFighterScaleMultiplier(f);
        const pdir = speed < 0 ? -dir : dir;
        let sx = f.x + dir * 24;
        let sy = groundKind ? b.floorY - 16 : f.y - 22 + (beat.offsetY ?? 0);
        let aim = pdir === 1 ? 0 : Math.PI;
        if (target && !groundKind && speed > 0) {
          // Aimed from the hand: lead the target and solve the arc for lobbed shots
          const prof = getFighterAiProfile(f.archetypeId);
          const c = chestOf(target, ARCHETYPES[target.archetypeId].scale);
          const rough = Math.atan2(c.y - (f.y - 24 * effS), c.x - f.x);
          const hp0 = handPoint(f, effS, rough);
          sx = hp0.x;
          sy = hp0.y + (beat.offsetY ?? 0) * 0.3;
          const homing = !!beat.homing;
          const sol = solveAim(sx, sy, c.x, c.y, target.vx, target.vy, Math.abs(speed), beat.gravity ?? 0, homing ? 0.3 : 0.55 + prof.intelligence * 0.45, target.grounded);
          aim = sol.angle;
          this.poseAim(f, aim);
        }
        const baseAngle = speed < 0 ? Math.PI - aim : aim;
        const perDmg = Math.max(1, Math.round(dmg / Math.max(1, count * 0.65)));
        // Radial bursts stay radial only on ultimates; a regular special fans its volley at the target,
        // and the fan is kept tight enough that the outer shots still land near the body.
        const radial = !!beat.radial && (!!sp.isUltimate || !target);
        let spreadEach = beat.projSpread ?? 0.15;
        if (target && !groundKind && count > 1) {
          const d = Math.max(60, Math.hypot(target.x - sx, target.y - sy));
          spreadEach = Math.min(spreadEach, (2 * Math.atan2(40, d)) / (count - 1));
        }
        this.aimSolved = true;
        this.burstShot = radial;
        for (let i = 0; i < count; i++) {
          const a = radial ? (i / count) * Math.PI * 2 - Math.PI / 2 : baseAngle + (count > 1 ? (i - (count - 1) / 2) * spreadEach : 0);
          const vx = Math.cos(a) * Math.abs(speed);
          const vy = groundKind ? 0 : Math.sin(a) * Math.abs(speed);
          this.spawnProjectile(f, sx, sy, vx, vy, beat.projRadius ?? 10, perDmg, sp.knockbackX * (beat.knockbackMult ?? 1), sp.knockbackY, sp.ragdollForce, color, kind, !!beat.homing, !!beat.piercing, {
            gravity: beat.gravity,
            status,
            statusDuration,
          });
        }
        this.aimSolved = false;
        this.burstShot = false;
        this.spawnBloom(sx, sy, 70, color, 0.18, 0.7);
        break;
      }
      case 'beam': {
        const sx = f.x + dir * 22;
        const sy = f.y - 24;
        const angle = target ? Math.atan2(target.y - 16 - sy, target.x - sx) : dir === 1 ? 0 : Math.PI;
        const len = Math.max(300, sp.rangeMax);
        const ex = sx + Math.cos(angle) * len;
        const ey = sy + Math.sin(angle) * len;
        const width = beat.beamWidth ?? 24;
        this.hazards.push({
          id: this.nextHazardId++, ownerId: f.id, team: f.team, x: sx, y: sy, endX: ex, endY: ey, radius: width, delay: 0, maxDelay: 0.01,
          duration: beat.beamDuration ?? 0.3, damage: 0, knockbackY: sp.knockbackY, ragdollForce: sp.ragdollForce, color, kind: 'beam_line', triggered: true, hitIds: new Set(),
          style: beat.style,
        });
        this.spawnBloom(sx, sy, width * 4, color, 0.25, 0.9);
        if (share > 0) this.checkBeamHits(f, sx, sy, ex, ey, { ...sp, damage: dmg, status, statusDuration }, !!sp.unblockable, width + 18);
        if (beat.vfx === 'lightning') this.spawnLightning(sx, sy, ex, ey, color, 3);
        break;
      }
      case 'hazard':
      case 'rain': {
        const kind = beat.hazardKind ?? 'meteor';
        const radius = beat.radius ?? 90;
        const points: number[] = [];
        if (beat.kind === 'hazard') {
          points.push(beat.atTarget && target ? target.x : f.x + dir * (beat.offsetX ?? 0));
        } else {
          const count = beat.count ?? 3;
          const spacing = beat.spacing ?? 80;
          const anchors = beat.allEnemies ? this.livingEnemies(f).map((e) => e.x) : beat.atTarget && target ? [target.x] : null;
          if (anchors) {
            for (const ax of anchors) for (let i = 0; i < count; i++) points.push(ax + (i - (count - 1) / 2) * spacing);
          } else {
            for (let i = 0; i < count; i++) points.push(f.x + dir * ((beat.offsetX ?? 90) + i * spacing));
          }
        }
        const perDmg = share > 0 ? Math.max(1, Math.round(dmg / Math.max(1, Math.min(points.length, 3) * 0.75))) : 0;
        points.slice(0, 14).forEach((px, idx) => {
          const hx = clampX(px, 30);
          const delay = (beat.hazardDelay ?? 0.3) + idx * (beat.stagger ?? 0);
          this.hazards.push({
            id: this.nextHazardId++, ownerId: f.id, team: f.team, x: hx, y: b.floorY, radius, delay, maxDelay: delay,
            duration: beat.hazardDuration ?? 0.5, damage: perDmg, knockbackY: sp.knockbackY, ragdollForce: sp.ragdollForce, color, kind, triggered: false, hitIds: new Set(),
            status, statusDuration, style: beat.style,
          });
          this.beatVfx(beat.vfx, hx, b.floorY - 30, color, radius);
        });
        break;
      }
      case 'pull':
      case 'lift': {
        const radius = beat.radius ?? 200;
        for (const other of this.fighters) {
          if (!isHostile(f, other, this.ffaMode) || other.action === 'dead') continue;
          if (Math.hypot(other.x - f.x, other.y - f.y) > radius) continue;
          if (share > 0) this.applyHitWithEffects(f, other, dmg, 0, 0, 0, f.x, !!sp.unblockable, color, status ?? (beat.kind === 'lift' ? 'wind_shear' : undefined), statusDuration);
          if ((other.action as string) === 'dead') continue;
          if (beat.kind === 'pull') {
            const toward = Math.sign(f.x - other.x) || 1;
            applyImpulseToFighter(other, toward * Math.min(beat.pullStrength ?? 500, Math.abs(f.x - other.x) * 3.2 + 120), -140, 0.15);
            this.spawnLightning(other.x, other.y - 20, f.x, f.y - 20, color, 1.6);
          } else {
            applyImpulseToFighter(other, (Math.random() - 0.5) * 120, beat.vy ?? -600, 0.25);
          }
        }
        if (beat.kind === 'pull') this.spawnRing(f.x, f.y - 18, radius, color, 0.4, 3);
        else {
          this.spawnRing(f.x, b.floorY - 6, radius, color, 0.4, 4);
          for (let i = 0; i < 10; i++) this.spawnParticle(f.x + (Math.random() - 0.5) * radius, b.floorY - 4, (Math.random() - 0.5) * 40, -320 - Math.random() * 200, color, 3.5, 0.6, 'spark', -120);
        }
        this.beatVfx(beat.vfx, f.x, f.y - 20, color, radius);
        break;
      }
      case 'blink': {
        const fromX = f.x;
        const fromY = f.y;
        this.spawnAfterimage(f, color);
        this.spawnBurst(fromX, fromY - 18, color, 8, 160, 'smoke');
        const mode = beat.blinkMode ?? 'behind';
        if (mode === 'origin') {
          f.x = f.choreoOriginX;
          f.y = f.choreoOriginY;
        } else if (mode === 'away') {
          f.x = clampX(f.x - dir * 200);
        } else if (target) {
          if (mode === 'behind') f.x = clampX(target.x + dir * 58);
          else if (mode === 'front') f.x = clampX(target.x - dir * 52);
          else if (mode === 'above') {
            f.x = clampX(target.x);
            f.y = Math.max(b.top + 70, target.y - 150);
            f.vy = 0;
            f.grounded = false;
          }
        } else {
          f.x = clampX(f.x + dir * 160);
        }
        for (const node of f.nodes) {
          node.x += f.x - fromX;
          node.y += f.y - fromY;
          node.oldX = node.x;
          node.oldY = node.y;
        }
        if (target) f.facing = target.x >= f.x ? 1 : -1;
        f.invulnTimer = Math.max(f.invulnTimer, 0.18);
        this.spawnBloom(f.x, f.y - 18, 90, color, 0.22, 0.8);
        this.spawnRing(f.x, f.y - 18, 56, color, 0.22, 2.5);
        if (share > 0) {
          const radius = beat.radius ?? 95;
          this.spawnSlashArc(f.x + f.facing * 30, f.y - 20, radius, color, f.facing, beat.slashKind ?? 'slash');
          this.hitArea(f, sp, beat, f.x + f.facing * 30, f.y - 20, radius);
        }
        this.beatVfx(beat.vfx, f.x, f.y - 20, color, 80);
        break;
      }
      case 'dash': {
        const sign = (beat.vx ?? 600) >= 0 ? dir : (-f.facing as 1 | -1);
        f.facing = sign;
        f.vx = sign * Math.abs(beat.vx ?? 600);
        f.pendingHitTargetIds.clear();
        this.spawnAfterimage(f, color);
        this.spawnGroundDust(f.x, b.floorY, -sign, 10, '#d6d3d1');
        break;
      }
      case 'leap': {
        f.vy = beat.vy ?? -520;
        const reach = target ? Math.min(Math.abs(target.x - f.x) * 1.5, beat.vx ?? 300) : beat.vx ?? 300;
        f.vx = dir * reach;
        f.grounded = false;
        if ((beat.vy ?? -520) < 0) this.spawnGroundDust(f.x, b.floorY, 0, 12, '#d6d3d1');
        this.spawnAfterimage(f, color);
        break;
      }
      case 'buff': {
        const radius = beat.radius ?? 0;
        const recipients = beat.allies ? this.fighters.filter((o) => o.action !== 'dead' && (o.id === f.id || (!isHostile(f, o, this.ffaMode) && Math.hypot(o.x - f.x, o.y - f.y) <= radius))) : [f];
        for (const r of recipients) {
          if (beat.heal) {
            const amt = Math.round(r.maxHp * beat.heal);
            r.hp = Math.min(r.maxHp, r.hp + amt);
            this.spawnFloater(r.x, r.y - 58, `+${amt}`, '#4ade80', 1.1);
            this.spawnBurst(r.x, r.y - 20, '#86efac', 8, 120, 'ember');
          }
          if (beat.haste) this.applyStatusEffect(r, 'haste', beat.haste);
          if (beat.cleanse) {
            for (const k of ['burn', 'hellfire', 'poison', 'acid', 'bleed', 'hemorrhage', 'curse', 'weakness', 'frostbite', 'cripple', 'silence'] as StatusEffectType[]) {
              if (r.statusEffects[k]) r.statusEffects[k] = 0;
            }
            r.burnTimer = 0;
            r.poisonTimer = 0;
            r.bleedTimer = 0;
            r.slowTimer = 0;
          }
        }
        if (beat.shield) f.shieldBuffTimer = Math.max(f.shieldBuffTimer, beat.shield);
        if (beat.unstoppable) this.applyStatusEffect(f, 'unstoppable', beat.unstoppable);
        if (beat.invuln) f.invulnTimer = Math.max(f.invulnTimer, beat.invuln);
        if (beat.stealth) f.stealthTimer = Math.max(f.stealthTimer, beat.stealth);
        if (beat.status) this.applyStatusEffect(f, beat.status, beat.statusDuration ?? 3);
        this.spawnRing(f.x, f.y - 18, Math.max(70, radius), color, 0.36, 3.5);
        this.spawnBloom(f.x, f.y - 20, 110, color, 0.3, 0.75);
        this.beatVfx(beat.vfx, f.x, f.y - 20, color, Math.max(90, radius));
        break;
      }
      case 'roar': {
        const radius = beat.radius ?? 220;
        this.spawnRing(f.x, f.y - 20, radius, color, 0.42, 6);
        this.spawnStarburst(f.x, f.y - 24, Math.min(160, radius * 0.6), color, 12, 0.26);
        if (share > 0 || beat.status) {
          for (const other of this.fighters) {
            if (!isHostile(f, other, this.ffaMode) || other.action === 'dead') continue;
            if (Math.hypot(other.x - f.x, other.y - f.y) > radius) continue;
            const rr = this.applyHitWithEffects(f, other, share > 0 ? dmg : 1, sp.knockbackX * (beat.knockbackMult ?? 0.8), sp.knockbackY, sp.ragdollForce * 0.6, f.x, !!sp.unblockable, color, status ?? 'daze', statusDuration ?? 2);
            if (beat.lifesteal && rr.finalDamage > 0 && f.action !== 'dead') {
              const amt = Math.max(1, Math.round(rr.finalDamage * beat.lifesteal));
              f.hp = Math.min(f.maxHp, f.hp + amt);
              this.spawnFloater(f.x, f.y - 60, `+${amt} DRAIN`, color, 0.8);
            }
          }
        }
        this.beatVfx(beat.vfx, f.x, f.y - 20, color, radius * 0.6);
        break;
      }
      case 'clone': {
        const targets = beat.allEnemies ? this.livingEnemies(f, 5) : target ? [target] : [];
        const perDmg = Math.max(1, Math.round(dmg / Math.max(1, targets.length * 0.7)));
        for (const t of targets) {
          const side = Math.random() < 0.5 ? -1 : 1;
          const sx = beat.allEnemies ? clampX(t.x + side * 220) : f.x + dir * 16;
          const sy = t.y - 20;
          const a = Math.atan2(t.y - 16 - sy, t.x - sx);
          const spd = beat.projSpeed ?? 760;
          this.spawnProjectile(f, sx, sy, Math.cos(a) * spd, Math.sin(a) * spd, beat.projRadius ?? 20, perDmg, sp.knockbackX, sp.knockbackY, sp.ragdollForce, color, 'clone_echo', true, false, { status: status ?? 'shadow_bind', statusDuration: statusDuration ?? 2.4 });
          this.spawnRing(sx, sy, 50, color, 0.3, 3);
          this.spawnBurst(sx, sy, '#0b0a1f', 8, 120, 'smoke');
        }
        break;
      }
      case 'grab': {
        const radius = beat.radius ?? 120;
        const victim = this.fighters
          .filter((o) => isHostile(f, o, this.ffaMode) && o.action !== 'dead' && Math.hypot(o.x - f.x, o.y - f.y) <= radius)
          .sort((a2, b2) => Math.abs(a2.x - f.x) - Math.abs(b2.x - f.x))[0];
        if (victim) {
          this.spawnRing(victim.x, victim.y - 18, 70, color, 0.3, 4);
          this.spawnStarburst(victim.x, victim.y - 20, 90, color, 10, 0.24);
          this.addHitstop(0.07);
          this.applyHitWithEffects(f, victim, dmg, (beat.vx ?? 300) * dir, beat.vy ?? -500, Math.max(0.8, sp.ragdollForce), f.x - dir * 30, true, color, status, statusDuration);
        } else {
          this.spawnSlashArc(f.x + dir * 30, f.y - 20, 60, color, dir, 'claw');
        }
        break;
      }
      case 'counter': {
        f.counterTimer = beat.window ?? 0.9;
        f.counterSpecialIndex = f.activeSpecialIndex;
        f.shieldBuffTimer = Math.max(f.shieldBuffTimer, 0.2);
        this.spawnRing(f.x, f.y - 20, 46, color, 0.5, 2.5);
        this.spawnFloater(f.x, f.y - 70, 'GUARD STANCE', color, 0.85);
        break;
      }
      case 'summon': {
        const count = beat.count ?? 3;
        const perDmg = Math.max(1, Math.round(dmg / Math.max(1, count * 0.7)));
        for (let i = 0; i < count; i++) {
          const ox = f.x + (i - (count - 1) / 2) * 40;
          const crawls = beat.projKind === 'crawler';
          const oy = crawls ? b.floorY - 12 : f.y - 60 - (i % 2) * 24;
          const spd = beat.projSpeed ?? 280;
          const a = crawls ? (dir === 1 ? 0 : Math.PI) : target ? Math.atan2(target.y - 16 - oy, target.x - ox) : dir === 1 ? 0 : Math.PI;
          this.spawnProjectile(f, ox, oy, Math.cos(a) * spd, crawls ? 0 : Math.sin(a) * spd, beat.projRadius ?? 12, perDmg, sp.knockbackX * 0.6, sp.knockbackY * 0.6, sp.ragdollForce * 0.5, color, beat.projKind ?? 'soul_wisp', true, false, { status, statusDuration });
          const p = this.projectiles[this.projectiles.length - 1];
          p.maxLife = 4.2;
          this.spawnBurst(ox, oy, color, 6, 110, 'smoke');
        }
        this.beatVfx(beat.vfx, f.x, f.y - 40, color, 90);
        break;
      }
      case 'rewind': {
        const snap = f.rewindSnapshots[0];
        this.spawnAfterimage(f, color);
        if (snap) {
          const fromX = f.x;
          const fromY = f.y;
          f.x = clampX(snap.x);
          f.y = Math.min(snap.y, b.floorY - 30);
          for (const node of f.nodes) {
            node.x += f.x - fromX;
            node.y += f.y - fromY;
            node.oldX = node.x;
            node.oldY = node.y;
          }
          const restored = Math.max(0, Math.round((snap.hp - f.hp) * (beat.heal ?? 0.6)));
          if (restored > 0) {
            f.hp = Math.min(f.maxHp, f.hp + restored);
            this.spawnFloater(f.x, f.y - 60, `+${restored} REWIND`, color, 1.1);
          }
          this.spawnLightning(fromX, fromY - 20, f.x, f.y - 20, color, 2);
        }
        f.invulnTimer = Math.max(f.invulnTimer, 0.4);
        this.beatVfx(beat.vfx, f.x, f.y - 20, color, 90);
        break;
      }
      case 'mimic': {
        this.runMimicBeat(f, sp, target);
        break;
      }
      case 'infest': {
        const radius = beat.radius ?? 140;
        let hits = 0;
        for (const other of this.livingEnemies(f, 6)) {
          if (Math.hypot(other.x - f.x, other.y - f.y) > radius) continue;
          hits++;
          const res = this.applyHitWithEffects(f, other, dmg, sp.knockbackX * 0.5, sp.knockbackY * 0.5, 0.1, f.x, true, color, status, statusDuration);
          if (res.finalDamage > 0 && other.action !== 'dead') {
            other.infestTimer = Math.max(other.infestTimer ?? 0, beat.statusDuration ?? 4.5);
            other.infestOwnerId = f.id;
            this.spawnFloater(other.x, other.y - 64, 'INFESTED', color, 0.9);
            this.spawnLightning(f.x, f.y - 20, other.x, other.y - 20, color, 1.4);
          }
        }
        if (hits === 0) this.spawnSlashArc(f.x + dir * 30, f.y - 20, 70, color, dir, 'claw');
        this.beatVfx(beat.vfx, f.x, f.y - 20, color, radius * 0.6);
        break;
      }
      case 'mirror_curse': {
        const radius = beat.radius ?? 400;
        for (const other of this.livingEnemies(f, 6)) {
          if (Math.hypot(other.x - f.x, other.y - f.y) > radius) continue;
          if (share > 0) this.applyHitWithEffects(f, other, dmg, 0, -60, 0, f.x, true, color, status, statusDuration);
          if ((other.action as string) === 'dead') continue;
          other.mirrorCurseTimer = Math.max(other.mirrorCurseTimer ?? 0, beat.statusDuration ?? 5);
          this.spawnFloater(other.x, other.y - 66, 'REFLECTION CURSE', color, 1);
          this.spawnRing(other.x, other.y - 20, 48, color, 0.4, 2.5);
          this.beatVfx('splash', other.x, other.y - 10, color, 70);
        }
        this.beatVfx(beat.vfx, f.x, f.y - 20, color, 100);
        break;
      }
    }
  }

  /** Assimilant's Mimicry: replay the target's most recent special as a weaker cyan copy. */
  private runMimicBeat(f: Fighter, sp: SpecialAttackDef, target: Fighter | null) {
    const copied = target?.lastSpecialUsed;
    const color = sp.accentColor;
    const copyCh = copied && copied.style !== sp.style ? getChoreography(copied.style) : undefined;
    if (target && copied && copyCh) {
      const weak: SpecialAttackDef = { ...copied, damage: Math.max(4, Math.round(copied.damage * 0.6)), accentColor: color, isUltimate: false };
      this.spawnFloater(f.x, f.y - 76, `MIMIC: ${copied.name}`, color, 1.2);
      this.beatVfx('glyphs', f.x, f.y - 24, color, 80);
      for (const b of copyCh.beats) {
        if (b.kind === 'mimic' || b.kind === 'counter' || b.kind === 'rewind') continue;
        this.runBeat(f, weak, b);
      }
      return;
    }
    // Nothing to copy yet: spit a cyan imitation bolt instead
    if (target) {
      const sx = f.x + f.facing * 20;
      const sy = f.y - 24;
      const a = Math.atan2(target.y - 16 - sy, target.x - sx);
      this.spawnProjectile(f, sx, sy, Math.cos(a) * 620, Math.sin(a) * 620, 12, Math.max(4, Math.round(sp.damage * 0.8)), sp.knockbackX, sp.knockbackY, sp.ragdollForce, color, 'shadow_ball', true, false, { status: sp.status, statusDuration: sp.statusDuration });
    }
    this.spawnFloater(f.x, f.y - 76, 'MIMIC', color, 0.9);
  }

  /** Called from applyHitWithEffects: a defender in counter stance parries and ripostes. */
  private tryCounterRiposte(attacker: Fighter | null, defender: Fighter, unblockable: boolean): boolean {
    if (!attacker || defender.counterTimer <= 0 || unblockable || attacker.id === defender.id || defender.action === 'dead') return false;
    const sp = getFighterEffectiveSpecials(defender)[defender.counterSpecialIndex] ?? ARCHETYPES[defender.archetypeId].specials[0];
    defender.counterTimer = 0;
    defender.lastCounterHitTimer = 0.6;
    const dir: 1 | -1 = attacker.x >= defender.x ? 1 : -1;
    defender.facing = dir;
    sound.playBlock(true);
    sound.playSlash(true);
    this.addHitstop(0.12);
    this.trauma = Math.min(1, this.trauma + 0.45);
    this.slowmoTimer = Math.max(this.slowmoTimer, 0.35);
    this.spawnImpactFlash(defender.x + dir * 20, defender.y - 22, '#ffffff', 1.4);
    this.spawnStarburst(defender.x + dir * 18, defender.y - 22, 110, sp.accentColor, 14, 0.28);
    this.spawnSlashArc(attacker.x, attacker.y - 20, 110, sp.accentColor, dir, 'counter');
    this.spawnFloater(defender.x, defender.y - 84, 'RIPOSTE!', sp.accentColor, 1.35);
    defender.invulnTimer = Math.max(defender.invulnTimer, 0.3);
    this.applyHitWithEffects(defender, attacker, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, defender.x, true, sp.accentColor, sp.status, sp.statusDuration);
    return true;
  }

  private onSpecialTick(f: Fighter, sp: SpecialAttackDef, dt: number) {
    if (getChoreography(sp.style)) {
      this.tickChoreography(f, sp, dt);
    }
  }

  private checkBeamHits(
    attacker: Fighter,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    sp: SpecialAttackDef,
    unblockable: boolean,
    hitWidth = 42
  ): number {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy || 1;
    let hits = 0;
    for (const other of this.fighters) {
      if (!isHostile(attacker, other, this.ffaMode) || other.action === 'dead') continue;
      const t = Math.max(0, Math.min(1, ((other.x - x1) * dx + (other.y - 16 - y1) * dy) / lenSq));
      const px = x1 + t * dx;
      const py = y1 + t * dy;
      if (Math.hypot(other.x - px, other.y - 16 - py) < hitWidth) {
        hits++;
        this.applyHitWithEffects(attacker, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, x1, unblockable, sp.accentColor, sp.status, sp.statusDuration);
      }
    }
    return hits;
  }

  /** Set while a caller has already solved the aim for the projectiles it is spawning. */
  private aimSolved = false;
  /** 0..1 flood level of the tide channel drawn over the floor (sea creatures). */
  private tideLevel = 0;
  /** Set while a radial burst (ultimate nova) is spawning: those shots are not aimed. */
  private burstShot = false;

  private spawnProjectile(
    owner: Fighter,
    x: number,
    y: number,
    vx: number,
    vy: number,
    radius: number,
    damage: number,
    knockbackX: number,
    knockbackY: number,
    ragdollForce: number,
    color: string,
    kind: Projectile['kind'],
    homing: boolean,
    piercing: boolean,
    opts?: { gravity?: number; applySlow?: boolean; applyPoison?: boolean; status?: StatusEffectType; statusDuration?: number }
  ) {
    const chargeBoost = owner.action === 'special_active' ? this.specialChargeBoost.get(owner.id) ?? 1 : 1;
    // Engine-handled specials aim straight at where the target was; re-aim them from the hand with lead
    // and pull wide fan shots in toward the body. Radial bursts and backward shots are left alone.
    let aimed = this.aimSolved && !this.burstShot && !homing;
    if (!this.aimSolved && !homing && (owner.action === 'special_active' || owner.action === 'special_windup') && !KIT_GROUND_PROJECTILES.has(kind) && kind !== 'ground_wave') {
      const spd = Math.hypot(vx, vy);
      const tgt = spd > 40 ? findNearestEnemy(owner, this.fighters, this.ffaMode) : null;
      if (tgt) {
        const tDef = ARCHETYPES[tgt.archetypeId];
        const c = chestOf(tgt, tDef.scale);
        const ang = Math.atan2(vy, vx);
        let dev = ang - Math.atan2(c.y - y, c.x - x);
        while (dev > Math.PI) dev -= Math.PI * 2;
        while (dev < -Math.PI) dev += Math.PI * 2;
        if (Math.abs(dev) < 0.7) {
          const oDef = ARCHETYPES[owner.archetypeId];
          const effS = oDef.scale * getFighterScaleMultiplier(owner);
          const hand = handPoint(owner, effS, Math.atan2(c.y - (owner.y - 24 * effS), c.x - owner.x));
          x = hand.x;
          y = hand.y;
          const prof = getFighterAiProfile(owner.archetypeId);
          const sol = solveAim(x, y, c.x, c.y, tgt.vx, tgt.vy, spd, opts?.gravity ?? 0, 0.55 + prof.intelligence * 0.45, tgt.grounded);
          const d = Math.max(60, Math.hypot(c.x - x, c.y - y));
          const maxDev = Math.atan2(36, d);
          const nd = Math.max(-maxDev, Math.min(maxDev, dev * 0.4));
          vx = Math.cos(sol.angle + nd) * spd;
          vy = Math.sin(sol.angle + nd) * spd;
          this.poseAim(owner, sol.angle, 0.3);
          aimed = true;
        }
      }
    }
    this.projectiles.push({
      id: this.nextProjId++,
      ownerId: owner.id,
      team: owner.team,
      x,
      y,
      vx,
      vy,
      radius,
      damage: Math.round(damage * chargeBoost),
      knockbackX: Math.round(knockbackX * (1 + (chargeBoost - 1) * 0.65)),
      knockbackY,
      ragdollForce,
      life: 0,
      maxLife: kind === 'boomerang_scythe' ? 2.2 : 2.6,
      color,
      kind,
      homing,
      piercing,
      returning: false,
      gravity: opts?.gravity ?? 0,
      applySlow: opts?.applySlow,
      applyPoison: opts?.applyPoison,
      status: opts?.status,
      statusDuration: opts?.statusDuration,
      rotation: Math.atan2(vy, vx),
      aimed,
      hitIds: new Set(),
      trail: [],
    });
  }

  private updateProjectiles(dt: number, bounds: ArenaBounds) {
    const next: Projectile[] = [];
    for (const p of this.projectiles) {
      p.life += dt;
      if (p.life >= p.maxLife) continue;

      const owner = this.fighters.find((f) => f.id === p.ownerId) ?? null;
      const orbiting = moveKitProjectile(this.kit, p, owner, dt);
      if (p.life >= p.maxLife) continue;

      if (p.homing && !orbiting) {
        const dummyFighter = { id: p.ownerId, team: p.team, x: p.x, y: p.y } as Fighter;
        const target = findNearestEnemy(dummyFighter, this.fighters, this.ffaMode);
        if (target) {
          const desired = Math.atan2(target.y - 16 - p.y, target.x - p.x);
          const speed = Math.hypot(p.vx, p.vy) || 340;
          const cur = Math.atan2(p.vy, p.vx);
          let diff = desired - cur;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const nextAng = cur + diff * Math.min(1, dt * 4.5);
          p.vx = Math.cos(nextAng) * speed;
          p.vy = Math.sin(nextAng) * speed;
        }
      }

      if (p.gravity) {
        p.vy += p.gravity * dt;
      }

      if (orbiting || tickKitProjectile(this.kit, p, dt, bounds.floorY)) {
        // motion handled by the attack kit
      } else if (p.kind === 'boomerang_scythe' || p.kind === 'razor_glaive' || p.kind === 'axe_spin') {
        p.rotation += dt * (18);
        if (!p.returning && p.life > 0.7) {
          p.returning = true;
          p.hitIds.clear();
        }
        if (p.returning && owner) {
          const ang = Math.atan2(owner.y - 16 - p.y, owner.x - p.x);
          p.vx = Math.cos(ang) * 660;
          p.vy = Math.sin(ang) * 660;
          if (Math.hypot(owner.x - p.x, owner.y - 16 - p.y) < 30) {
            continue;
          }
        }
      } else if (p.kind === 'shuriken' || p.kind === 'steel_fan' || p.kind === 'gear_saw' || p.kind === 'bola') {
        p.rotation += dt * (p.kind === 'gear_saw' ? 16 : 22);
        if (p.kind === 'gear_saw' && Math.random() < dt * 30) {
          this.spawnParticle(p.x - Math.sign(p.vx) * p.radius, bounds.floorY - 3, -p.vx * 0.3, -120 - Math.random() * 120, '#fde68a', 2, 0.25, 'spark');
        }
      } else if (p.kind === 'crawler' || p.kind === 'tide_wave') {
        p.rotation = 0;
        p.y = bounds.floorY - (p.kind === 'tide_wave' ? p.radius * 0.8 : 10);
        p.vy = 0;
        if (p.kind === 'crawler') {
          const prey = this.fighters.find((o) => o.id !== p.ownerId && o.team !== p.team && o.action !== 'dead' && Math.abs(o.x - p.x) < 420);
          if (prey) p.vx += Math.sign(prey.x - p.x) * 900 * dt;
          const sp0 = Math.abs(p.vx);
          if (sp0 > 380) p.vx = (p.vx / sp0) * 380;
        } else if (Math.random() < dt * 40) {
          this.spawnParticle(p.x - Math.sign(p.vx) * p.radius * 0.5, bounds.floorY - p.radius * 1.4, -p.vx * 0.2 + (Math.random() - 0.5) * 60, -180 - Math.random() * 160, Math.random() < 0.4 ? '#ccfbf1' : p.color, 2.5 + Math.random() * 2, 0.5, 'droplet', 900);
        }
      } else if (p.kind === 'piper_drone' || p.kind === 'moth' || p.kind === 'serpent') {
        p.rotation = Math.atan2(p.vy, p.vx);
        if (p.kind === 'moth') p.vy += Math.sin(p.life * 18 + p.id) * 420 * dt;
        if (p.kind === 'piper_drone' && Math.random() < dt * 8) this.spawnParticle(p.x, p.y - 6, (Math.random() - 0.5) * 30, -40, p.color, 4, 0.7, 'glyph', -30);
      } else if (p.kind === 'confetti_blade') {
        p.rotation += dt * 18;
        if (Math.random() < dt * 20) this.spawnParticle(p.x, p.y, -p.vx * 0.1, -20, ['#facc15', '#a855f7', '#f472b6', '#22d3ee'][Math.floor(Math.random() * 4)], 2.4, 0.6, 'confetti', 160);
      } else if (p.kind === 'ground_wave') {
        p.rotation = 0;
        if (Math.random() < dt * 40) this.spawnGroundDust(p.x, bounds.floorY, -Math.sign(p.vx), 1, '#a8a29e');
      } else if (p.kind === 'clone_echo' || p.kind === 'wraith') {
        p.rotation = 0;
        if (Math.random() < dt * 30) this.spawnParticle(p.x, p.y, -p.vx * 0.1, -10, '#0b0a1f', 6, 0.35, 'smoke');
      } else {
        p.rotation = Math.atan2(p.vy, p.vx);
      }

      if (!orbiting) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
      if (p.skyfall && p.y >= bounds.floorY - 4) {
        skyfallImpact(this.kit, p, owner, bounds.floorY);
        continue;
      }

      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 8) p.trail.shift();

      if (Math.random() < dt * 28) {
        this.spawnParticle(p.x, p.y, -p.vx * 0.08, -p.vy * 0.08, p.color, 3, 0.22, 'ember');
      }
      

      // Arena bounds check
      if ((p.x < bounds.left || p.x > bounds.right || p.y > bounds.floorY) && !p.orbit) {
        if (
          p.kind === 'fireball' ||
          p.kind === 'seed_pod' ||
          p.kind === 'bile_glob' ||
          p.kind === 'acid_flask' ||
          p.kind === 'sand_grenade' ||
          p.kind === 'acid_orb'
        ) {
          sound.playExplosion();
          const impactX = Math.max(bounds.left + 20, Math.min(bounds.right - 20, p.x));
          const impactY = Math.min(p.y, bounds.floorY);
          const isMegaOrb = p.radius >= 22;
          this.spawnBloom(impactX, impactY, isMegaOrb ? 185 : 90, p.color, 0.34, 0.94);
          this.spawnBurst(impactX, impactY, p.color, isMegaOrb ? 28 : 13, isMegaOrb ? 360 : 210, 'ember');
          this.spawnRing(impactX, impactY, isMegaOrb ? 150 : 70, p.color, 0.34, isMegaOrb ? 6.5 : 3.5);
          if (isMegaOrb) {
            this.spawnStarburst(impactX, impactY - 12, 130, p.color, 12, 0.26);
            this.trauma = Math.min(1, this.trauma + 0.52);
            for (const target of this.fighters) {
              if (isHostile({ id: p.ownerId, team: p.team } as Fighter, target, this.ffaMode) && target.action !== 'dead' && Math.hypot(target.x - impactX, target.y - impactY) <= 140 && !p.hitIds.has(target.id)) {
                this.applyHitWithEffects(owner, target, Math.round(p.damage * 0.72), p.knockbackX, p.knockbackY, p.ragdollForce, impactX, true, p.color, p.status, p.statusDuration);
              }
            }
          }
          if (p.kind === 'acid_flask' || p.kind === 'sand_grenade' || p.kind === 'acid_orb') {
            this.hazards.push({
              id: this.nextHazardId++,
              ownerId: p.ownerId,
              team: p.team,
              x: impactX,
              y: bounds.floorY,
              radius: 58,
              delay: 0,
              maxDelay: 0.01,
              duration: 3.2,
              damage: 5,
              knockbackY: -40,
              ragdollForce: 0,
              color: p.kind === 'sand_grenade' ? '#fbbf24' : '#84cc16',
              kind: 'acid_pool',
              triggered: true,
              hitIds: new Set(),
              status: p.kind === 'sand_grenade' ? 'acid' : 'poison',
              statusDuration: 2.2,
            });
          }
        }
        if (p.kind !== 'boomerang_scythe' && p.kind !== 'razor_glaive') continue;
      }

      // Hit check
      let consumed = false;
      const projAttacker = { id: p.ownerId, team: p.team } as Fighter;
      for (const target of this.fighters) {
        if (!isHostile(projAttacker, target, this.ffaMode) || target.action === 'dead' || p.hitIds.has(target.id)) continue;
        const r = getFighterRadius(target) + p.radius;
        if (Math.hypot(target.x - p.x, target.y - 16 - p.y) <= r) {
          if (tryReflect(this.kit, p, target)) break;
          p.hitIds.add(target.id);
          let kbX = p.knockbackX;
          let originX = p.x - p.vx * 0.1;
          if ((p.kind === 'hook_chain' || p.kind === 'flesh_hook' || p.kind === 'billhook' || p.kind === 'kraken_arm' || p.kind === 'noose') && owner) {
            kbX = 540;
            originX = target.x + (target.x >= owner.x ? 10 : -10);
            this.spawnLightning(owner.x, owner.y - 18, target.x, target.y - 18, p.color, 3);
            if (p.kind === 'flesh_hook') {
              sound.playBoneCrunch();
              this.spawnBloodSpray(target.x, target.y - 16, Math.sign(-p.vx || 1), 10, true, false);
            }
          }
          if (p.applySlow) target.slowTimer = Math.max(target.slowTimer, 2.2);
          if (p.applyPoison) target.poisonTimer = Math.max(target.poisonTimer, 3.0);
          const shotBonus = owner ? evaluateAerialShotBonus(owner, target) : { damageMult: 1, tag: null };
          const finalProjDmg = Math.max(1, Math.round(p.damage * shotBonus.damageMult));
          const pRes = this.applyHitWithEffects(owner, target, finalProjDmg, kbX, p.knockbackY, p.ragdollForce, originX, p.radius >= 22, p.color, p.status, p.statusDuration);
          if (owner && pRes.finalDamage > 0 && !pRes.parried) {
            if (shotBonus.tag) {
              this.spawnFloater(target.x, target.y - 68, shotBonus.tag, '#38bdf8', 1.02);
            }
            owner.comboWindowTimer = !target.grounded ? 1.85 : 1.5;
            owner.comboCount += 1;
            owner.comboDisplayTimer = 1.75;
            if (owner.comboCount === 5 || owner.comboCount === 8 || owner.comboCount === 12 || owner.comboCount === 18) {
              sound.playComboMilestone(owner.comboCount);
            }
          }
          const isSplashProj =
            p.kind === 'fireball' ||
            p.kind === 'acid_flask' ||
            p.kind === 'sand_grenade' ||
            p.kind === 'acid_orb' ||
            p.kind === 'slime_glob' ||
            p.kind === 'web_net' ||
            p.kind === 'spore_pod' ||
            p.kind === 'soul_skull' ||
            p.kind === 'abyss_skull' ||
            p.kind === 'cursed_eye';
          if (isSplashProj) {
            if (p.kind === 'web_net') {
              this.hazards.push({
                id: this.nextHazardId++,
                ownerId: p.ownerId,
                team: p.team,
                x: p.x,
                y: bounds.floorY,
                radius: 68,
                delay: 0,
                maxDelay: 0.01,
                duration: 3.0,
                damage: 2,
                knockbackY: 0,
                ragdollForce: 0,
                color: '#e2e8f0',
                kind: 'web_snare',
                triggered: true,
                hitIds: new Set(),
                status: 'root',
                statusDuration: 1.8,
              });
            } else {
              sound.playExplosion();
              const isMegaOrb = p.radius >= 22;
              this.spawnBloom(p.x, p.y, isMegaOrb ? 190 : 88, p.color, 0.28, 0.9);
              this.spawnRing(p.x, p.y, isMegaOrb ? 150 : 75, p.color, 0.3, isMegaOrb ? 6 : 4);
              this.spawnBurst(p.x, p.y, p.color, isMegaOrb ? 26 : 14, isMegaOrb ? 350 : 220, 'ember');
              if (isMegaOrb) {
                this.spawnStarburst(p.x, p.y, isMegaOrb ? 135 : 95, p.color, isMegaOrb ? 12 : 10, 0.24);
              }
              if (isMegaOrb) {
                this.trauma = Math.min(1, this.trauma + 0.54);
                for (const splashTarget of this.fighters) {
                  if (splashTarget.id !== target.id && isHostile(projAttacker, splashTarget, this.ffaMode) && splashTarget.action !== 'dead' && Math.hypot(splashTarget.x - p.x, splashTarget.y - 16 - p.y) <= 140) {
                    this.applyHitWithEffects(owner, splashTarget, Math.round(p.damage * 0.65), p.knockbackX * 0.75, p.knockbackY, p.ragdollForce * 0.75, p.x, true, p.color, p.status, p.statusDuration);
                  }
                }
              }
              if (p.kind === 'acid_flask' || p.kind === 'acid_orb' || p.kind === 'sand_grenade' || p.kind === 'slime_glob' || p.kind === 'spore_pod') {
                this.hazards.push({
                  id: this.nextHazardId++,
                  ownerId: p.ownerId,
                  team: p.team,
                  x: p.x,
                  y: bounds.floorY,
                  radius: 58,
                  delay: 0,
                  maxDelay: 0.01,
                  duration: 3.2,
                  damage: 5,
                  knockbackY: -40,
                  ragdollForce: 0,
                  color: p.kind === 'spore_pod' ? '#c084fc' : p.kind === 'sand_grenade' ? '#fbbf24' : '#84cc16',
                  kind: p.kind === 'spore_pod' ? 'spore_cloud' : 'acid_pool',
                  triggered: true,
                  hitIds: new Set(),
                  status: p.kind === 'spore_pod' ? 'daze' : p.kind === 'sand_grenade' ? 'acid' : 'poison',
                  statusDuration: 2.0,
                });
              }
            }
          }
          if (!p.piercing) {
            consumed = true;
            break;
          }
        }
      }

      if (!consumed) next.push(p);
    }
    this.projectiles = next;
  }

  private updateHazards(dt: number, bounds: ArenaBounds) {
    const next: HazardZone[] = [];
    for (const h of this.hazards) {
      const hazardOwner = { id: h.ownerId, team: h.team } as Fighter;
      if (!h.triggered) {
        h.delay -= dt;

        // Void vortex, wind cyclone, Unlimited Void & Tatsumaki Meteor pull enemies gently
        if (h.kind === 'void_vortex' || h.kind === 'wind_cyclone') {
          for (const f of this.fighters) {
            if (isHostile(hazardOwner, f, this.ffaMode) && f.action !== 'dead') {
              const dist = Math.hypot(h.x - f.x, h.y - f.y);
              if (dist < h.radius * 1.45 && dist > 10) {
                const pull = 520;
                f.vx += ((h.x - f.x) / dist) * pull * dt;
                f.vy += ((h.y - f.y) / dist) * (pull * 0.6) * dt;
              }
            }
          }
        }

        // Arc mine & Caltrops trigger when enemy steps near
        if (h.kind === 'arc_mine' || h.kind === 'caltrops') {
          if (h.delay <= 0) {
            const stepped = this.fighters.some(
              (f) => isHostile(hazardOwner, f, this.ffaMode) && f.action !== 'dead' && Math.hypot(f.x - h.x, f.y - h.y) < (h.kind === 'caltrops' ? 68 : 56)
            );
            if (stepped) {
              h.triggered = true;
              this.triggerHazardExplosion(h, bounds);
              h.duration = h.kind === 'caltrops' ? 0.5 : 0.25;
            } else {
              h.duration -= dt;
              if (h.duration <= 0) continue;
            }
          }
          next.push(h);
          continue;
        }

        if (h.delay <= 0) {
          h.triggered = true;
          this.triggerHazardExplosion(h, bounds);
        }
        next.push(h);
      } else {
        // Lingering zones of the newer specials
        this.tickLingeringZone(h, dt, bounds, hazardOwner);

        if (
          h.kind === 'frost_zone' ||
          h.kind === 'acid_pool' ||
          h.kind === 'magma_pool' ||
          h.kind === 'web_snare' ||
          h.kind === 'spore_cloud' ||
          h.kind === 'wind_cyclone' ||
          h.kind === 'blood_rain_cloud' ||
          h.kind === 'bone_cage_trap'
        ) {
          if (Math.random() < dt * 18) {
            const spawnY = h.kind === 'blood_rain_cloud' ? bounds.floorY - 190 - Math.random() * 40 : bounds.floorY - 4;
            const spawnVy = h.kind === 'blood_rain_cloud' ? 320 + Math.random() * 140 : -35 - Math.random() * 45;
            this.spawnParticle(
              h.x + (Math.random() - 0.5) * h.radius * 1.6,
              spawnY,
              (Math.random() - 0.5) * 30,
              spawnVy,
              h.kind === 'frost_zone'
                ? '#bae6fd'
                : h.kind === 'wind_cyclone'
                  ? '#67e8f9'
                  : h.kind === 'magma_pool'
                    ? '#fb923c'
                    : h.kind === 'web_snare'
                      ? '#e2e8f0'
                      : h.kind === 'spore_cloud'
                        ? '#d946ef'
                        : h.kind === 'blood_rain_cloud'
                          ? h.color
                          : h.kind === 'bone_cage_trap'
                            ? '#e7e5e4'
                            : '#a3e635',
              2.5 + Math.random() * 2,
              0.42,
              h.kind === 'frost_zone' || h.kind === 'bone_cage_trap' ? 'shard' : 'ember'
            );
          }
          for (const f of this.fighters) {
            if (isHostile(hazardOwner, f, this.ffaMode) && f.action !== 'dead' && Math.abs(f.x - h.x) <= h.radius && f.y >= bounds.floorY - 95) {
              if (h.kind === 'frost_zone') {
                f.slowTimer = Math.max(f.slowTimer, 1.2);
              } else if (h.kind === 'magma_pool') {
                f.burnTimer = Math.max(f.burnTimer, 1.8);
                f.hp = Math.max(1, f.hp - 15 * dt);
              } else if (h.kind === 'web_snare') {
                f.rootTimer = Math.max(f.rootTimer, 1.1);
                f.slowTimer = Math.max(f.slowTimer, 1.2);
              } else if (h.kind === 'spore_cloud') {
                f.dazeTimer = Math.max(f.dazeTimer, 1.4);
                f.poisonTimer = Math.max(f.poisonTimer, 1.2);
              } else if (h.kind === 'wind_cyclone') {
                f.vy = Math.min(f.vy, -140);
                f.statusEffects.wind_shear = Math.max(f.statusEffects.wind_shear ?? 0, 1.2);
              } else if (h.kind === 'blood_rain_cloud') {
                f.hp = Math.max(1, f.hp - 16 * dt);
                if (h.status) f.statusEffects[h.status] = Math.max(f.statusEffects[h.status] ?? 0, 1.8);
                f.bleedTimer = Math.max(f.bleedTimer, 1.2);
              } else if (h.kind === 'bone_cage_trap') {
                f.rootTimer = Math.max(f.rootTimer, 0.9);
              } else {
                f.poisonTimer = Math.max(f.poisonTimer, 1.4);
                f.hp = Math.max(1, f.hp - 12 * dt);
              }
            }
          }
        }
        h.duration -= dt;
        if (h.duration > 0) next.push(h);
      }
    }
    this.hazards = next;
  }

  /** Per-tick behaviour for the beat-choreography zones (portals, stasis, turrets, sanctuaries...). */
  private tickLingeringZone(h: HazardZone, dt: number, bounds: ArenaBounds, hazardOwner: Fighter) {
    const owner = this.fighters.find((f) => f.id === h.ownerId) ?? null;
    const enemiesIn = (r: number) =>
      this.fighters.filter((f) => isHostile(hazardOwner, f, this.ffaMode) && f.action !== 'dead' && Math.abs(f.x - h.x) <= r && f.y >= bounds.floorY - 220);
    const pulse = (rate: number) => Math.random() < dt * rate;
    switch (h.kind) {
      case 'clash_beam':
        tickClashBeam(this.asc, h, dt);
        break;
      case 'void_portal':
      case 'gravity_well':
      case 'whirlpool': {
        const strength = h.kind === 'gravity_well' ? 760 : h.kind === 'whirlpool' ? 560 : 640;
        for (const f of enemiesIn(h.radius * 1.6)) {
          const dx = h.x - f.x;
          f.vx += Math.sign(dx) * Math.min(strength, Math.abs(dx) * 6) * dt;
          if (h.kind === 'gravity_well') {
            f.vy += 900 * dt;
            f.slowTimer = Math.max(f.slowTimer, 0.6);
          }
          if (h.kind === 'whirlpool') f.hp = Math.max(1, f.hp - 10 * dt);
          if (h.kind === 'void_portal' && Math.abs(dx) < 30 && pulse(3) && owner) {
            // Spit them out the far side
            this.applyHitWithEffects(owner, f, Math.max(4, Math.round(h.damage * 0.3)), (f.x >= h.x ? 1 : -1) * 420, -420, 0.6, h.x, true, h.color, 'silence', 1.2);
          }
        }
        if (pulse(26)) {
          const a = Math.random() * Math.PI * 2;
          const r = h.radius * (0.6 + Math.random() * 0.6);
          this.spawnParticle(h.x + Math.cos(a) * r, bounds.floorY - 40 + Math.sin(a) * r * 0.35, -Math.cos(a) * 160, -Math.sin(a) * 60, h.color, 3, 0.4, h.kind === 'whirlpool' ? 'shard' : 'ember', 0);
        }
        break;
      }
      case 'stasis_dome':
        for (const f of enemiesIn(h.radius)) {
          f.statusEffects.tele_hold = Math.max(f.statusEffects.tele_hold ?? 0, 0.25);
          f.vx *= 0.8;
          f.vy *= 0.8;
        }
        if (pulse(12)) this.spawnParticle(h.x + (Math.random() - 0.5) * h.radius * 1.6, bounds.floorY - Math.random() * h.radius, 0, -12, h.color, 2.2, 0.8, 'spark', 0);
        break;
      case 'thorn_hedge':
        for (const f of enemiesIn(h.radius)) {
          f.slowTimer = Math.max(f.slowTimer, 0.8);
          f.bleedTimer = Math.max(f.bleedTimer, 1.2);
          f.hp = Math.max(1, f.hp - 9 * dt);
        }
        if (pulse(8)) this.spawnParticle(h.x + (Math.random() - 0.5) * h.radius * 1.8, bounds.floorY - 10, 0, -60, '#86efac', 3, 0.5, 'shard');
        break;
      case 'ice_trail':
        for (const f of enemiesIn(h.radius)) {
          f.slowTimer = Math.max(f.slowTimer, 0.9);
          f.statusEffects.frostbite = Math.max(f.statusEffects.frostbite ?? 0, 0.9);
        }
        if (pulse(10)) this.spawnParticle(h.x + (Math.random() - 0.5) * h.radius * 2, bounds.floorY - 4, 0, -40, '#e0f2fe', 2.4, 0.5, 'shard');
        break;
      case 'petal_cyclone': {
        const near = enemiesIn(400).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0];
        if (near) h.x += Math.sign(near.x - h.x) * Math.min(Math.abs(near.x - h.x), 120 * dt);
        for (const f of enemiesIn(h.radius * 0.8)) {
          f.vy = Math.min(f.vy, -160);
          f.statusEffects.wind_shear = Math.max(f.statusEffects.wind_shear ?? 0, 0.8);
          f.hp = Math.max(1, f.hp - 12 * dt);
          f.bleedTimer = Math.max(f.bleedTimer, 0.8);
        }
        if (pulse(30)) {
          const a = Math.random() * Math.PI * 2;
          this.spawnParticle(h.x + Math.cos(a) * h.radius * 0.6, bounds.floorY - 20 - Math.random() * 120, -Math.sin(a) * 220, -80, Math.random() < 0.5 ? '#fda4af' : h.color, 3, 0.6, 'shard', -40);
        }
        break;
      }
      case 'turret': {
        h.statusDuration = (h.statusDuration ?? 0) - dt;
        if ((h.statusDuration ?? 0) <= 0 && owner && owner.action !== 'dead') {
          h.statusDuration = 0.7;
          const tgt = this.fighters
            .filter((f) => isHostile(hazardOwner, f, this.ffaMode) && f.action !== 'dead' && Math.abs(f.x - h.x) < 560)
            .sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0];
          if (tgt) {
            const sy = bounds.floorY - 34;
            const a = Math.atan2(tgt.y - 18 - sy, tgt.x - h.x);
            this.spawnProjectile(owner, h.x, sy, Math.cos(a) * 780, Math.sin(a) * 780, 5, Math.max(4, h.damage), 140, -60, 0.05, h.color, 'bullet', false, false, { status: 'shock', statusDuration: 0.8 });
            this.spawnImpactFlash(h.x + Math.cos(a) * 14, sy + Math.sin(a) * 14, h.color, 0.4);
            sound.playZap();
          }
        }
        break;
      }
      case 'sanctuary':
        for (const f of this.fighters) {
          if (f.action === 'dead' || isHostile(hazardOwner, f, this.ffaMode) || Math.abs(f.x - h.x) > h.radius) continue;
          f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.035 * dt);
        }
        if (pulse(14)) this.spawnParticle(h.x + (Math.random() - 0.5) * h.radius * 1.8, bounds.floorY - 6, 0, -70, h.color, 2.6, 0.9, 'ember', -30);
        break;
      case 'reality_tear':
        // A wound in space: drags foes toward its seam, scrambles them and spits void ink
        for (const f of enemiesIn(h.radius * 1.5)) {
          const dx = h.x - f.x;
          f.vx += Math.sign(dx) * Math.min(520, Math.abs(dx) * 5) * dt;
          f.dazeTimer = Math.max(f.dazeTimer, 0.5);
          f.hp = Math.max(1, f.hp - 9 * dt);
        }
        if (pulse(22)) this.spawnParticle(h.x + (Math.random() - 0.5) * 30, bounds.floorY - 40 - Math.random() * 140, (Math.random() - 0.5) * 160, (Math.random() - 0.5) * 80, Math.random() < 0.4 ? h.color : '#05030a', 3 + Math.random() * 3, 0.6, 'ink', 0);
        if (pulse(4)) this.spawnParticle(h.x + (Math.random() - 0.5) * 50, bounds.floorY - 60 - Math.random() * 100, 0, -20, '#fdf4ff', 5, 0.8, 'glyph', -10);
        break;
      case 'chain_cage':
        for (const f of enemiesIn(h.radius)) {
          f.rootTimer = Math.max(f.rootTimer, 0.3);
          f.vx *= 0.7;
        }
        if (pulse(5)) this.spawnParticle(h.x + (Math.random() - 0.5) * h.radius * 1.4, bounds.floorY - Math.random() * 140, 0, 60, '#a8a29e', 3.4, 0.5, 'link', 400);
        break;
      case 'dream_pit':
        for (const f of enemiesIn(h.radius * 1.4)) {
          const dx = h.x - f.x;
          f.vx += Math.sign(dx) * Math.min(460, Math.abs(dx) * 5) * dt;
          f.slowTimer = Math.max(f.slowTimer, 0.6);
          if (Math.abs(dx) < h.radius * 0.5) f.statusEffects.nightmare = Math.max(f.statusEffects.nightmare ?? 0, 0.6);
        }
        if (pulse(10)) this.spawnParticle(h.x + (Math.random() - 0.5) * h.radius * 1.6, bounds.floorY - 6, (Math.random() - 0.5) * 30, -50 - Math.random() * 60, Math.random() < 0.6 ? '#c4b5fd' : '#fde68a', 3.5, 1.0, 'moth', -30);
        break;
      case 'well_portal':
        if (pulse(14)) this.spawnParticle(h.x + (Math.random() - 0.5) * h.radius, bounds.floorY - 8, (Math.random() - 0.5) * 80, -220 - Math.random() * 200, Math.random() < 0.4 ? '#ccfbf1' : h.color, 2.6, 0.6, 'droplet', 900);
        for (const f of enemiesIn(h.radius * 0.8)) f.slowTimer = Math.max(f.slowTimer, 0.5);
        break;
      case 'lantern_dark':
        for (const f of enemiesIn(h.radius)) {
          f.statusEffects.blind = Math.max(f.statusEffects.blind ?? 0, 0.4);
        }
        if (pulse(8)) this.spawnParticle(h.x + (Math.random() - 0.5) * h.radius * 1.8, bounds.floorY - Math.random() * 160, 0, -10, '#020617', 10 + Math.random() * 6, 1.0, 'smoke', -10);
        break;
      case 'sleep_fog':
        for (const f of enemiesIn(h.radius)) {
          f.slowTimer = Math.max(f.slowTimer, 0.7);
          f.hp = Math.max(1, f.hp - Math.max(2, h.damage * 0.15) * dt);
          if (pulse(0.35)) this.applyStatusEffect(f, 'sleep', 1.0);
        }
        if (pulse(12)) this.spawnParticle(h.x + (Math.random() - 0.5) * h.radius * 1.8, bounds.floorY - 10 - Math.random() * 80, (Math.random() - 0.5) * 30, -12, '#ddd6fe', 9 + Math.random() * 6, 1.4, 'smoke', -6);
        if (pulse(3)) this.spawnParticle(h.x + (Math.random() - 0.5) * h.radius * 1.4, bounds.floorY - 30 - Math.random() * 60, (Math.random() - 0.5) * 60, -30, '#fde68a', 3.2, 1.2, 'moth', -20);
        break;
      case 'storm_field':
        if (pulse(2.4) && owner) {
          const victims = enemiesIn(h.radius);
          const v = victims[Math.floor(Math.random() * victims.length)];
          const x = v ? v.x : h.x + (Math.random() - 0.5) * h.radius;
          this.spawnLightning(x, bounds.floorY - 260, x + (Math.random() - 0.5) * 20, bounds.floorY, h.color, 3);
          if (v) this.applyHitWithEffects(owner, v, Math.max(4, Math.round(h.damage * 0.25)), 80, -160, 0.1, x, false, h.color, 'shock', 1.2);
        }
        break;
      default:
        tickKitZone(this.kit, h, dt, bounds);
        break;
    }
  }

  private triggerHazardExplosion(h: HazardZone, bounds: ArenaBounds) {
    if (triggerKitZone(this.kit, h, bounds)) return;
    const owner = this.fighters.find((f) => f.id === h.ownerId) ?? null;
    // Deploy-only zones do their work per tick rather than with an opening blast
    if (h.kind === 'turret' || h.kind === 'sanctuary' || h.kind === 'ice_trail' || h.kind === 'thorn_hedge' || h.kind === 'storm_field' || h.kind === 'whirlpool' || h.kind === 'lantern_dark' || h.kind === 'sleep_fog') {
      this.spawnRing(h.x, h.y - 8, h.radius, h.color, 0.4, 3);
      this.spawnGroundDust(h.x, bounds.floorY, 0, 6, '#d6d3d1');
      if (h.kind === 'turret') {
        sound.playHit(false);
        h.statusDuration = 0.4;
      }
      return;
    }
    const hazardOwner = { id: h.ownerId, team: h.team } as Fighter;
    const isMajorCataclysm =
      h.kind === 'meteor' ||
      h.kind === 'orbital' ||
      h.kind === 'lightning_pillar' ||
      h.kind === 'magma_pool' ||
      h.kind === 'hellfire_pillar' ||
      h.kind === 'hell_sparks' ||
      h.kind === 'eclipse_shroud' ||
      h.kind === 'omega_meteor' ||
      h.kind === 'meteor_pillar' ||
      h.kind === 'counter_barrier' ||
      h.kind === 'big_top';

    if (isMajorCataclysm) {
      sound.playExplosion();
      this.trauma = Math.min(1, this.trauma + 0.65);
      this.addGroundDecal(h.x, bounds.floorY - 2, h.radius * 0.72, h.color);
      this.spawnBloom(h.x, h.y - 24, h.radius * 1.9, h.color, 0.36, 0.95);
      this.spawnStarburst(h.x, h.y - 26, Math.max(95, h.radius * 0.95), h.color, 12, 0.28);
      if (
        h.kind === 'lightning_pillar'
      ) {
        this.spawnPillarBurst(h.x, Math.max(64, h.radius * 0.65), h.color, 0.56);
      }
      if (h.kind === 'lightning_pillar') {
        this.spawnLightning(h.x, 0, h.x + (Math.random() - 0.5) * 24, bounds.floorY, '#fef08a', 6);
        this.spawnLightning(h.x, 40, h.x + (Math.random() - 0.5) * 40, bounds.floorY, h.color, 4);
      }
    } else if (
      h.kind === 'abyssal_maw_trap' ||
      h.kind === 'bone_cage_trap' ||
      h.kind === 'void_tendril_pit'
    ) {
      sound.playBoneCrunch();
      this.trauma = Math.min(1, this.trauma + 0.46);
      this.addGroundDecal(h.x, bounds.floorY - 2, h.radius * 0.68, '#7f1d1d');
      this.spawnBloom(h.x, h.y - 18, h.radius * 1.45, h.color, 0.32, 0.85);
      this.spawnStarburst(h.x, h.y - 22, Math.max(80, h.radius * 0.72), h.color, 10, 0.22);
    } else if (h.kind === 'arc_mine') {
      sound.playZap();
      this.spawnBloom(h.x, h.y - 14, 120, h.color, 0.28, 0.8);
    } else {
      sound.playHit(true);
      this.spawnBloom(h.x, h.y - 14, 110, h.color, 0.28, 0.7);
    }

    this.spawnRing(h.x, h.y - 10, h.radius * 1.25, h.color, 0.38, 6.5);
    this.spawnBurst(
      h.x,
      h.y - 14,
      h.color,
      28,
      400,
      h.kind === 'bone_spikes' ||
        h.kind === 'vine_trap' ||
        h.kind === 'bone_hand_grip' ||
        h.kind === 'bone_cage_trap' ||
        h.kind === 'abyssal_maw_trap'
        ? 'shard'
        : 'ember'
    );
    this.spawnBurst(h.x, h.y - 10, '#64748b', 10, 140, 'smoke');

    let mawHeal = 0;
    for (const f of this.fighters) {
      if (isHostile(hazardOwner, f, this.ffaMode) && f.action !== 'dead' && Math.hypot(f.x - h.x, f.y - h.y) <= h.radius) {
        const unblockable =
          isMajorCataclysm ||
          h.kind === 'bone_spikes' ||
          h.kind === 'bone_hand_grip' ||
          h.kind === 'abyssal_maw_trap' ||
          h.kind === 'bone_cage_trap' ||
          h.kind === 'void_tendril_pit';
        if (h.kind === 'vine_trap') f.slowTimer = Math.max(f.slowTimer, 2.4);
        if (h.kind === 'chain_cage') f.rootTimer = Math.max(f.rootTimer, 1.6);
        const hRes = this.applyHitWithEffects(owner, f, h.damage, 380, h.knockbackY, h.ragdollForce, h.x, unblockable, h.color, h.status, h.statusDuration);
        if (h.kind === 'abyssal_maw_trap' && owner && owner.action !== 'dead') {
          mawHeal += Math.round(hRes.finalDamage * 0.45);
        }
      }
    }
    if (mawHeal > 0 && owner && owner.action !== 'dead') {
      owner.hp = Math.min(owner.maxHp, owner.hp + mawHeal);
      this.spawnFloater(owner.x, owner.y - 54, `+${mawHeal} MAW`, h.color, 0.95);
    }
  }

  private applyStatusEffect(target: Fighter, status: StatusEffectType, duration: number) {
    if (target.action === 'dead' || duration <= 0) return;
    target.statusEffects[status] = Math.max(target.statusEffects[status] ?? 0, duration);
    const sc = ARCHETYPES[target.archetypeId].scale;
    const ox = (Math.random() < 0.5 ? -1 : 1) * 18;
    const meta = STATUS_META[status];
    switch (status) {
      case 'burn':
      case 'hellfire':
        if (target.burnTimer <= 0) sound.playBurn();
        target.burnTimer = Math.max(target.burnTimer, status === 'hellfire' ? duration * 0.5 : duration);
        if (status === 'hellfire') {
          this.spawnFloater(target.x + ox, target.y - 72 * sc, 'HELLFIRE!', meta.color, 0.9);
        }
        break;
      case 'freeze':
        if (target.freezeTimer <= 0) {
          sound.playFreeze(false);
          this.spawnFloater(target.x + ox, target.y - 72 * sc, 'FROZEN!', '#7dd3fc', 0.95);
        }
        target.freezeTimer = Math.max(target.freezeTimer, duration);
        target.slowTimer = Math.max(target.slowTimer, duration + 1.2);
        break;
      case 'frostbite':
        target.slowTimer = Math.max(target.slowTimer, duration);
        break;
      case 'stun':
        if (target.stunTimer <= 0) {
          sound.playStun();
          this.spawnFloater(target.x + ox, target.y - 72 * sc, 'STUN!', '#fde047', 0.95);
        }
        target.stunTimer = Math.max(target.stunTimer, duration);
        break;
      case 'poison':
      case 'acid':
        if (target.poisonTimer <= 0) sound.playPoison();
        if (status === 'poison') target.poisonTimer = Math.max(target.poisonTimer, duration);
        break;
      case 'shock':
        if (target.shockTimer <= 0) sound.playZap();
        target.shockTimer = Math.max(target.shockTimer, duration);
        target.shockTickTimer = Math.min(target.shockTickTimer, 0.25);
        break;
      case 'bleed':
        target.bleedTimer = Math.max(target.bleedTimer, duration);
        break;
      case 'root':
        if (target.rootTimer <= 0) {
          this.spawnFloater(target.x + ox, target.y - 68 * sc, 'ROOTED!', '#4ade80', 0.9);
        }
        target.rootTimer = Math.max(target.rootTimer, duration);
        target.vx = 0;
        break;
      case 'daze':
        target.dazeTimer = Math.max(target.dazeTimer, duration);
        break;
      case 'fear':
        if (target.fearTimer <= 0) {
          sound.playCreatureRoar(false);
          this.spawnFloater(target.x + ox, target.y - 72 * sc, 'FEAR!', '#e879f9', 0.95);
        }
        target.fearTimer = Math.max(target.fearTimer, duration);
        break;
      case 'sleep':
        this.spawnFloater(target.x + ox, target.y - 72 * sc, 'SLUMBER!', meta.color, 0.92);
        break;
      case 'armor_break':
        this.spawnFloater(target.x + ox, target.y - 72 * sc, 'ARMOR BREAK!', meta.color, 0.92);
        break;
      case 'mark':
        this.spawnFloater(target.x + ox, target.y - 72 * sc, 'MARKED!', meta.color, 0.9);
        break;
      case 'tele_hold':
        this.spawnFloater(target.x + ox, target.y - 72 * sc, 'TELEKINESIS!', meta.color, 0.9);
        break;
      default:
        break;
    }
  }

  private applyHitWithEffects(
    attacker: Fighter | null,
    defender: Fighter,
    rawDamage: number,
    kbX: number,
    kbY: number,
    ragdollForce: number,
    originX: number,
    unblockable: boolean,
    vfxColor: string,
    status?: StatusEffectType,
    statusDuration?: number
  ) {
    if (this.tryCounterRiposte(attacker, defender, unblockable)) {
      return resolveHit(attacker, defender, 0, 0, 0, 0, originX, false, false);
    }
    const isBreaker = attacker ? this.breakerActiveIds.has(attacker.id) : false;
    const chargeBoost = attacker && attacker.action === 'special_active' ? this.specialChargeBoost.get(attacker.id) ?? 1 : 1;
    const specialComboBoost =
      attacker && attacker.action === 'special_active' && attacker.comboCount >= 2
        ? 1 + Math.min(0.32, attacker.comboCount * 0.06)
        : 1;
    const scaledDamage = Math.round(
      rawDamage *
        (attacker ? getFighterDamageMultiplier(attacker) : 1) *
        chargeBoost *
        specialComboBoost
    );
    const scaledKbX = Math.round(kbX * (1 + (chargeBoost - 1) * 0.55));
    const res = resolveHit(attacker, defender, scaledDamage, scaledKbX, kbY, ragdollForce, originX, unblockable, isBreaker);
    if (res.finalDamage <= 0 && !res.parried && !res.blocked && !res.guardBroken) return res;
    // Reflection curse: a cursed attacker takes part of the damage it deals back onto itself
    if (attacker && (attacker.mirrorCurseTimer ?? 0) > 0 && attacker.id !== defender.id && res.finalDamage > 0 && !this.reflectingDamage && attacker.action !== 'dead') {
      this.reflectingDamage = true;
      try {
        const back = Math.max(1, Math.round(res.finalDamage * 0.4));
        resolveHit(null, attacker, back, 0, -40, 0, attacker.x, true, false);
        this.spawnFloater(attacker.x, attacker.y - 60, `-${back} REFLECTED`, '#5eead4', 0.9);
        this.beatVfx('splash', attacker.x, attacker.y - 14, '#2dd4bf', 50);
      } finally {
        this.reflectingDamage = false;
      }
    }

    const hitDir = defender.x >= originX ? 1 : -1;
    // A landed hit breaks meditation, a held charge or an aura charge
    if (defender.action === 'charge' && res.finalDamage > 0) {
      defender.chargeMode = undefined;
      defender.chargedStrike = 0;
      defender.action = 'recovery';
      defender.actionTimer = 0;
      defender.actionDuration = 0.25;
    }

    if (res.parried) {
      sound.playBlock(true);
      this.addHitstop(0.065);
      this.spawnRing(defender.x, defender.y - 18, 78, '#fde047', 0.28, 4.5);
      this.spawnBloom(defender.x + defender.facing * 14, defender.y - 18, 95, '#fef08a', 0.22, 0.85);
      this.spawnStarburst(defender.x + defender.facing * 14, defender.y - 18, 92, '#fef08a', 10, 0.22);
      this.spawnBurst(defender.x + defender.facing * 14, defender.y - 18, '#fef08a', 16, 260, 'spark');
      this.spawnFloater(defender.x, defender.y - 58, 'PARRY!', '#fde047', 1.2);
      this.spawnImpactFlash(defender.x + defender.facing * 16, defender.y - 20, '#fef08a', 1.5);
      this.spawnDirectionalSparks(defender.x + defender.facing * 16, defender.y - 20, defender.facing, '#fde047', 14, 420);
      this.awardEvolutionXp(defender, 24);
      if (Math.random() < 0.42) this.speakLine(defender, 'clash');
      if (attacker && attacker.action !== 'dead') {
        applyImpulseToFighter(attacker, (attacker.x >= defender.x ? 1 : -1) * 260, -140, 0.5);
      }
    } else if (res.blocked) {
      sound.playBlock(false);
      // Block: cold blue-white guard sparks spraying back toward the attacker plus a small guard ring
      this.addHitstop(0.03);
      this.spawnImpactFlash(defender.x + defender.facing * 16, defender.y - 20, '#bae6fd', 0.8);
      this.spawnDirectionalSparks(defender.x + defender.facing * 16, defender.y - 20, defender.facing, '#7dd3fc', 10, 300);
      this.spawnRing(defender.x + defender.facing * 14, defender.y - 20, 30, '#93c5fd', 0.16, 2.5);
      defender.squashX = 1.08;
      defender.squashY = 0.94;
      this.spawnFloater(defender.x, defender.y - 50, `${res.finalDamage} BLK`, '#94a3b8', 0.85);
      this.awardEvolutionXp(defender, 6);
    } else {
      if (res.guardBroken) {
        sound.playGuardBreak();
        this.addHitstop(0.085);
        this.trauma = Math.min(1, this.trauma + 0.45);
        this.spawnRing(defender.x, defender.y - 20, 110, '#fbbf24', 0.34, 6);
        this.spawnStarburst(defender.x, defender.y - 20, 115, '#fbbf24', 12, 0.26);
        this.spawnBurst(defender.x, defender.y - 20, '#fbbf24', 22, 310, 'shard');
        this.spawnFloater(defender.x, defender.y - 76, 'GUARD CRUSH!', '#fbbf24', 1.3);
      }
      if (status && defender.action !== 'dead') {
        this.applyStatusEffect(defender, status, statusDuration ?? 2.2);
      }
      const atkEvo = attacker ? getActiveEvolutionDef(attacker.archetypeId, attacker.evolutionStage) : null;
      if (atkEvo?.onHitStatus && defender.action !== 'dead') {
        this.applyStatusEffect(defender, atkEvo.onHitStatus, 2.2);
      }
      if (attacker && atkEvo?.lifestealRatio && res.finalDamage > 0 && attacker.action !== 'dead') {
        const healAmt = Math.max(1, Math.round(res.finalDamage * atkEvo.lifestealRatio));
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + healAmt);
      }
      if (res.shatteredIce) {
        sound.playFreeze(true);
        this.spawnBloom(defender.x, defender.y - 18, 130, '#bae6fd', 0.28, 0.88);
        this.spawnBurst(defender.x, defender.y - 18, '#e0f2fe', 20, 340, 'shard');
        this.spawnFloater(defender.x, defender.y - 72, 'ICE SHATTER!', '#7dd3fc', 1.25);
      }
      if (res.wokeFromSleep) {
        this.spawnFloater(defender.x, defender.y - 84, 'NIGHTMARE CRASH!', '#f43f5e', 1.2);
      } else if (res.detonatedMark) {
        this.spawnFloater(defender.x, defender.y - 84, 'MARK DETONATED!', '#fbbf24', 1.2);
      } else if (res.counterHit) {
        // Counter-hit: interrupted a windup. Orange flash, ring and an extra freeze frame so it reads clearly.
        this.spawnFloater(defender.x - 16, defender.y - 70, 'COUNTER HIT!', '#fb923c', 1.15);
        this.spawnImpactFlash(defender.x, defender.y - 24, '#fb923c', 1.4);
        this.spawnRing(defender.x, defender.y - 24, 58, '#fb923c', 0.24, 3.5);
        this.addHitstop(0.07);
      }
      if (res.airJuggle >= 2) {
        this.spawnFloater(defender.x + 22, defender.y - 64, `JUGGLE x${res.airJuggle}`, '#38bdf8', 0.92);
      }

      const heavy = res.finalDamage >= 28 || res.killed || res.ragdollTriggered || res.shatteredIce || res.breakerBlow || res.guardBroken;
      sound.playHit(heavy);
      // Freeze frames and shake scale with damage dealt
      const dmgScale = Math.min(1, res.finalDamage / 70);
      this.addHitstop(0.022 + dmgScale * 0.085 + (res.breakerBlow ? 0.04 : 0) + (res.killed ? 0.03 : 0));
      this.trauma = Math.min(1, this.trauma + 0.06 + dmgScale * 0.32);
      // Knockback squash on the victim
      defender.squashX = 1 + 0.12 + dmgScale * 0.18;
      defender.squashY = 1 - 0.1 - dmgScale * 0.14;
      this.spawnImpactFlash(defender.x - hitDir * 8, defender.y - 22, heavy ? '#ffffff' : vfxColor, 0.82 + dmgScale * 1.2);
      this.spawnDirectionalSparks(defender.x - hitDir * 6, defender.y - 22, hitDir, vfxColor, 8 + Math.round(dmgScale * 18), 285 + dmgScale * 340);
      if (heavy) {
        this.trauma = Math.min(1, this.trauma + (res.breakerBlow ? 0.42 : res.killed ? 0.32 : 0.14));
        this.spawnBloom(defender.x, defender.y - 18, res.breakerBlow ? 175 : res.killed ? 150 : 98, res.breakerBlow ? '#fbbf24' : vfxColor, 0.25, 0.92);
        this.spawnRing(defender.x, defender.y - 18, res.breakerBlow ? 118 : 76, res.breakerBlow ? '#fbbf24' : vfxColor, 0.24, res.breakerBlow ? 5 : 3.4);
        this.spawnAfterimage(defender, vfxColor);
        if (res.breakerBlow || res.guardBroken || res.finalDamage >= 36) {
          this.spawnStarburst(defender.x, defender.y - 18, res.breakerBlow ? 132 : 95, res.breakerBlow ? '#fbbf24' : vfxColor, 12, 0.24);
        }
      }
      this.spawnBurst(defender.x, defender.y - 18, vfxColor, heavy ? 22 : 11, heavy ? 320 : 195, 'spark');

      // Blood & Gore directional spray!
      if (this.goreEnabled) {
        this.spawnBloodSpray(defender.x, defender.y - 20, hitDir, heavy ? 18 : 8, heavy, res.killed);
      }

      this.spawnFloater(
        defender.x + (Math.random() - 0.5) * 34,
        defender.y - 44 + (Math.random() - 0.5) * 14,
        `${res.finalDamage}${heavy ? '!' : ''}`,
        res.breakerBlow ? '#fbbf24' : heavy ? '#fbbf24' : '#f8fafc',
        res.breakerBlow ? 1.4 : heavy ? 1.25 : 0.95
      );
      if (attacker && attacker.id !== defender.id && res.finalDamage > 0) {
        this.awardEvolutionXp(attacker, Math.min(36, 8 + res.finalDamage * 0.45) + (res.killed ? 46 : 0));
      }
      if (!res.killed && res.finalDamage > 0) {
        this.awardEvolutionXp(defender, 7);
      }
      if (res.killed) {
        this.totalKills += 1;
        sound.playKO();
        this.spawnRing(defender.x, defender.y - 16, 120, TEAM_META[defender.team].color, 0.42, 5.5);
        this.spawnPillarBurst(defender.x, 78, TEAM_META[defender.team].color, 0.55);
        this.spawnStarburst(defender.x, defender.y - 22, 125, TEAM_META[defender.team].color, 12, 0.28);
        this.spawnFloater(defender.x, defender.y - 74, 'KO!', '#ef4444', 1.45);
        // Fallen-Ally Bloodlust: nearby teammates get enraged when an ally drops
        for (const ally of this.fighters) {
          if (
            ally.id !== defender.id &&
            ally.team === defender.team &&
            ally.action !== 'dead' &&
            !this.ffaMode &&
            Math.hypot(ally.x - defender.x, ally.y - defender.y) <= 260 &&
            (ARCHETYPES[ally.archetypeId].personality === 'feral' || ARCHETYPES[ally.archetypeId].personality === 'proud')
          ) {
            ally.statusEffects.rage = Math.max(ally.statusEffects.rage ?? 0, 2.8);
          }
        }
        // Signature animated finishing move when defeating an enemy!
        if (
          attacker &&
          attacker.id !== defender.id &&
          attacker.action !== 'dead' &&
          attacker.finisherCooldown <= 0 &&
          attacker.grabbedById === null &&
          attacker.stunTimer <= 0 &&
          attacker.freezeTimer <= 0 &&
          attacker.action !== 'finisher_active'
        ) {
          this.startAnimatedFinisher(attacker, defender);
        }
        if (attacker && attacker.action !== 'dead' && Math.random() < 0.55) {
          this.speakLine(attacker, 'taunt');
        }
      } else if (heavy && defender.action !== 'dead' && defender.hp / defender.maxHp < 0.4 && Math.random() < 0.35) {
        this.speakLine(defender, ARCHETYPES[defender.archetypeId].mercyChance > 0.2 ? 'beg' : 'flee');
      }
    }

    return res;
  }

  private speakLine(f: Fighter, kind: SpeechBubble['kind'], force = false) {
    if (!this.speechEnabled || f.action === 'dead') return;
    if (!force && (f.speechCooldown > 0 || this.speechBubbles.length >= 5)) return;

    const def = ARCHETYPES[f.archetypeId];
    const text = pickDialogueLine(f.archetypeId, def.personality, kind);
    // Replace any existing bubble for this fighter
    this.speechBubbles = this.speechBubbles.filter((b) => b.fighterId !== f.id);
    if (this.speechBubbles.length >= 5) {
      this.speechBubbles.shift();
    }
    this.speechBubbles.push({
      id: this.nextBubbleId++,
      fighterId: f.id,
      text,
      color: TEAM_META[f.team].color,
      life: 0,
      maxLife: kind === 'evolve' ? 2.7 : kind === 'beg' ? 2.4 : 2.1,
      kind,
    });
    f.speechCooldown = kind === 'evolve' ? 2.2 : kind === 'beg' ? 2.5 : 3.6 + Math.random() * 2.6;
  }

  private updateSpeechBubbles(dt: number) {
    for (let i = this.speechBubbles.length - 1; i >= 0; i--) {
      const b = this.speechBubbles[i];
      b.life += dt;
      const owner = this.fighters.find((f) => f.id === b.fighterId);
      if (!owner || owner.action === 'dead' || b.life >= b.maxLife) {
        this.speechBubbles.splice(i, 1);
      }
    }
  }

  private spawnBloodSpray(x: number, y: number, dir: number, count: number, heavy: boolean, isKO: boolean) {
    const bloodColors = ['#ef4444', '#dc2626', '#b91c1c', '#991b1b', '#7f1d1d'];
    const mistCount = Math.round(count * (isKO ? 1.6 : 1.35));
    for (let i = 0; i < mistCount; i++) {
      const spread = (Math.random() - 0.5) * 1.25;
      const baseAngle = dir > 0 ? -0.38 : Math.PI + 0.38;
      const ang = baseAngle + spread;
      const spd = (heavy ? 220 : 140) + Math.random() * (heavy ? 360 : 210);
      const col = bloodColors[i % bloodColors.length];
      this.spawnParticle(
        x,
        y + (Math.random() - 0.5) * 18,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd - 75,
        col,
        2.5 + Math.random() * 3.8,
        0.55 + Math.random() * 0.48,
        'blood'
      );
    }

    // Arterial gore chunks on medium-heavy crits & brutal KOs
    const goreCount = isKO ? 14 : heavy ? 6 : 2;
    for (let i = 0; i < goreCount; i++) {
      const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 2.1;
      const spd = 175 + Math.random() * 340;
      this.spawnParticle(
        x,
        y - 8,
        Math.cos(ang) * spd + dir * 105,
        Math.sin(ang) * spd - 55,
        i % 3 === 0 ? '#450a0a' : i % 2 === 0 ? '#7f1d1d' : '#991b1b',
        3.6 + Math.random() * 3.6,
        1.15 + Math.random() * 0.65,
        'gore'
      );
    }

    if (heavy || isKO) {
      const bounds = this.getBounds();
      this.addBloodSplatter(
        x + dir * (10 + Math.random() * 24),
        bounds.floorY + 1.5,
        (isKO ? 26 : 15) + Math.random() * 14,
        (isKO ? 6.2 : 3.8) + Math.random() * 2.5,
        isKO ? '#7f1d1d' : '#991b1b'
      );
    }
  }

  private addGroundDecal(x: number, y: number, radius: number, color: string) {
    this.groundDecals.push({ x, y, radius, color, alpha: 0.72 });
    if (this.groundDecals.length > 35) this.groundDecals.shift();
  }

  private addBloodSplatter(x: number, y: number, rx: number, ry: number, color: string) {
    this.bloodDecals.push({ x, y, rx, ry, color, alpha: 0.85 });
    if (this.bloodDecals.length > 90) this.bloodDecals.shift();
  }

  private spawnBloom(x: number, y: number, radius: number, color: string, maxLife: number, intensity = 0.75) {
    const b = this.blooms[this.bloomCursor];
    this.bloomCursor = (this.bloomCursor + 1) % this.blooms.length;
    b.active = true;
    b.x = x;
    b.y = y;
    b.radius = radius;
    b.color = color;
    b.life = 0;
    b.maxLife = maxLife;
    b.intensity = intensity;
  }

  private spawnStarburst(x: number, y: number, radius: number, color: string, rays = 10, maxLife = 0.22) {
    const sb = this.starbursts[this.starburstCursor];
    this.starburstCursor = (this.starburstCursor + 1) % this.starbursts.length;
    sb.active = true;
    sb.x = x;
    sb.y = y;
    sb.radius = radius;
    sb.color = color;
    sb.rays = rays;
    sb.life = 0;
    sb.maxLife = maxLife;
    sb.rotation = Math.random() * Math.PI;
  }

  private spawnPillarBurst(x: number, width: number, color: string, maxLife = 0.48) {
    const b = this.getBounds();
    const pl = this.pillars[this.pillarCursor];
    this.pillarCursor = (this.pillarCursor + 1) % this.pillars.length;
    pl.active = true;
    pl.x = x;
    pl.bottomY = b.floorY;
    pl.width = width;
    pl.height = b.floorY + 30;
    pl.color = color;
    pl.life = 0;
    pl.maxLife = maxLife;
  }

  private spawnAfterimage(f: Fighter, color: string) {
    const a = this.afterimages[this.afterimageCursor];
    this.afterimageCursor = (this.afterimageCursor + 1) % this.afterimages.length;
    a.active = true;
    a.points = f.nodes.map((n) => ({ x: n.x, y: n.y }));
    a.color = color;
    a.life = 0;
    a.maxLife = 0.24;
    a.scale = ARCHETYPES[f.archetypeId].scale;
  }

  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    color: string,
    size: number,
    maxLife: number,
    kind: Particle['kind'],
    gravityOverride?: number
  ) {
    // Low tier: drop every other cosmetic particle
    if (this.particleKeep > 1 && this.particleSkip++ % this.particleKeep !== 0) return;
    const p = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % this.particles.length;
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.color = color;
    p.size = size;
    p.alpha = 1;
    p.life = 0;
    p.maxLife = maxLife;
    p.gravity = gravityOverride ?? (kind === 'smoke' ? -45 : kind === 'dust' ? -18 : kind === 'blood' || kind === 'gore' ? 980 : kind === 'shard' ? 700 : 280);
    p.drag = kind === 'smoke' ? 0.94 : kind === 'dust' ? 0.9 : kind === 'blood' ? 0.99 : 0.97;
    p.kind = kind;
    p.angle = Math.random() * Math.PI * 2;
    p.spin = (Math.random() - 0.5) * 14;
    p.bounces = kind === 'gore' ? 2 : 0;
  }

  /** Low, wide dust puffs kicked up by landings, dashes and slams. dirBias pushes them backwards from motion. */
  private spawnGroundDust(x: number, floorY: number, dirBias: number, count: number, color = '#d6d3d1') {
    const n = Math.min(count, 20);
    for (let i = 0; i < n; i++) {
      const spread = (Math.random() - 0.5) * 2;
      this.spawnParticle(
        x + spread * 18,
        floorY - 4 - Math.random() * 6,
        (spread * 140 + dirBias * (80 + Math.random() * 120)),
        -30 - Math.random() * 70,
        color,
        5 + Math.random() * 6,
        0.45 + Math.random() * 0.35,
        'dust'
      );
    }
  }

  /** Bright four-point impact star + white core, rendered additively for a single frame-burst. */
  private spawnImpactFlash(x: number, y: number, color: string, scale = 1) {
    const fl = this.flashes[this.flashCursor];
    this.flashCursor = (this.flashCursor + 1) % this.flashes.length;
    fl.active = true;
    fl.x = x;
    fl.y = y;
    fl.color = color;
    fl.life = 0;
    fl.maxLife = 0.1 + scale * 0.05;
    fl.scale = scale;
    fl.rot = Math.random() * Math.PI;
  }

  /** Directional hit sparks: a cone of fast streaks flying away from the hit direction. */
  private spawnDirectionalSparks(x: number, y: number, dir: number, color: string, count: number, speed: number) {
    const n = Math.min(count, 26);
    for (let i = 0; i < n; i++) {
      const a = (dir >= 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 1.3;
      const v = speed * (0.55 + Math.random() * 0.7);
      this.spawnParticle(x, y, Math.cos(a) * v, Math.sin(a) * v - 60, i % 3 === 0 ? '#ffffff' : color, 2.2 + Math.random() * 2.2, 0.18 + Math.random() * 0.2, 'spark', 520);
    }
  }

  private startAnimatedFinisher(attacker: Fighter, defender: Fighter) {
    const def = ARCHETYPES[attacker.archetypeId];
    const fin = def.finisher;
    if (attacker.grabbingTargetId !== null) {
      attacker.grabbingTargetId = null;
    }
    attacker.action = 'finisher_active';
    attacker.actionTimer = 0;
    attacker.actionDuration = 0.68;
    attacker.finisherTargetId = defender.id;
    attacker.finisherCooldown = 2.4;
    attacker.specialDidTrigger = false;
    attacker.invulnTimer = Math.max(attacker.invulnTimer, 0.72);
    attacker.facing = defender.x >= attacker.x ? 1 : -1;
    sound.playFinisherSurge();
    this.slowmoTimer = Math.max(this.slowmoTimer, 0.65);
    this.cinematicTimer = Math.max(this.cinematicTimer, 0.55);
    this.cinematicMaxTimer = Math.max(this.cinematicMaxTimer, 0.55);
    this.cinematicColor = fin.color;
    this.cinematicFocusX = (attacker.x + defender.x) * 0.5;
    this.cinematicFocusY = defender.y - 24;
    this.spawnRing(attacker.x, attacker.y - 18, 66, fin.color, 0.28, 3.5);
    this.spawnBurst(attacker.x, attacker.y - 18, fin.color, 10, 180, 'ember');
    this.finisherBanner = { text: fin.name.toUpperCase(), sub: `${def.name} · FINISHER`, color: fin.color, life: 0, maxLife: 2.2 };
  }

  private executeFinisherPeak(attacker: Fighter, defender: Fighter | null) {
    const def = ARCHETYPES[attacker.archetypeId];
    const fin = def.finisher;
    const fx = defender ? defender.x : attacker.x + attacker.facing * 54;
    const fy = defender ? defender.y : attacker.y;
    if (defender) {
      this.playFinisher(attacker, defender);
      applyImpulseToFighter(defender, attacker.facing * 420, -260, 0.9);
    } else {
      this.spawnImpactFlash(fx, fy - 20, '#ffffff', 1.8);
      this.spawnRing(fx, fy - 18, 120, fin.color, 0.4, 5);
      this.spawnStarburst(fx, fy - 20, 130, fin.color, 12, 0.3);
    }
    sound.playFinisherSurge();
    this.spawnAfterimage(attacker, fin.color);
  }

  /** Signature KO flourish keyed by the attacker's finisher style. */
  private playFinisher(attacker: Fighter, defender: Fighter) {
    const def = ARCHETYPES[attacker.archetypeId];
    const fin = def.finisher;
    const x = defender.x;
    const y = defender.y - 20;
    const c = fin.color;
    this.slowmoTimer = Math.max(this.slowmoTimer, 0.9);
    this.addHitstop(0.16);
    this.trauma = Math.min(1, this.trauma + 0.7);
    this.spawnImpactFlash(x, y, '#ffffff', 2.2);
    this.finisherBanner = { text: fin.name.toUpperCase(), sub: `${def.name} · FINISHER`, color: c, life: 0, maxLife: 2.1 };
    // Each fighter's finisher is its own timed sequence (finishers.ts); cap the queue so pile-ups stay cheap
    const seq = fin.sequence ?? FINISHER_SEQUENCES[attacker.archetypeId] ?? [];
    if (this.finisherQueue.length < 24) {
      for (const st of seq) {
        this.finisherQueue.push({ t: st.at, kind: st.kind, attackerId: attacker.id, defenderId: defender.id, color: c, facing: attacker.facing });
      }
    }
  }

  private tickFinisherQueue(dt: number) {
    if (!this.finisherQueue.length) return;
    const due: PendingFinisherStep[] = [];
    this.finisherQueue = this.finisherQueue.filter((st) => {
      st.t -= dt;
      if (st.t <= 0) {
        due.push(st);
        return false;
      }
      return true;
    });
    for (const st of due) runFinisherStep(this.kit, st);
  }

  private spawnBurst(x: number, y: number, color: string, count: number, speed: number, kind: Particle['kind']) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.75);
      this.spawnParticle(x, y, Math.cos(ang) * spd, Math.sin(ang) * spd - 40, color, 2.5 + Math.random() * 3.5, 0.25 + Math.random() * 0.35, kind);
    }
  }

  private spawnSlashArc(
    x: number,
    y: number,
    radius: number,
    color: string,
    facing: 1 | -1,
    kind: SlashEffect['kind'] = 'slash',
    comboIndex = 0
  ) {
    const s = this.slashes[this.slashCursor];
    this.slashCursor = (this.slashCursor + 1) % this.slashes.length;
    s.active = true;
    s.x = x;
    s.y = y;
    s.radius = radius;
    s.facing = facing;
    s.kind = kind;
    s.color = color;
    s.life = 0;
    s.maxLife = kind === 'spin' || kind === 'flurry' ? 0.24 : 0.19;
    s.thickness = kind === 'slam' || kind === 'overhead' ? 15 : kind === 'thrust' ? 10 : kind === 'kick' || kind === 'dropkick' ? 14 : 12;

    if (kind === 'uppercut') {
      s.startAngle = facing === 1 ? 0.7 : Math.PI - 0.7;
      s.endAngle = facing === 1 ? -1.45 : Math.PI + 1.45;
      s.tilt = facing * -0.45;
    } else if (kind === 'slam' || kind === 'overhead') {
      s.startAngle = facing === 1 ? -1.65 : Math.PI + 1.65;
      s.endAngle = facing === 1 ? 0.85 : Math.PI - 0.85;
      s.tilt = facing * (kind === 'overhead' ? 0.2 : 0.35);
    } else if (kind === 'spin') {
      s.startAngle = 0;
      s.endAngle = Math.PI * 1.72;
      s.tilt = 0;
    } else if (kind === 'thrust') {
      s.startAngle = facing === 1 ? -0.32 : Math.PI - 0.32;
      s.endAngle = facing === 1 ? 0.32 : Math.PI + 0.32;
      s.tilt = 0;
    } else if (kind === 'kick' || kind === 'dropkick') {
      const ang = kind === 'dropkick' ? 0.18 : -0.32;
      s.startAngle = facing === 1 ? -0.58 : Math.PI - 0.58;
      s.endAngle = facing === 1 ? 0.58 : Math.PI + 0.58;
      s.tilt = facing * ang;
    } else if (kind === 'sweep') {
      s.startAngle = facing === 1 ? -0.2 : Math.PI - 0.2;
      s.endAngle = facing === 1 ? 1.25 : Math.PI + 1.25;
      s.tilt = facing * 0.55;
    } else if (kind === 'backhand') {
      s.startAngle = facing === 1 ? -1.05 : Math.PI - 1.05;
      s.endAngle = facing === 1 ? 0.9 : Math.PI + 0.9;
      s.tilt = facing * -0.35;
    } else if (kind === 'flurry') {
      const flip = comboIndex % 2 === 1 ? -1 : 1;
      s.startAngle = facing === 1 ? -0.9 : Math.PI - 0.9;
      s.endAngle = facing === 1 ? 0.9 : Math.PI + 0.9;
      s.tilt = facing * 0.28 * flip;
    } else if (kind === 'counter') {
      s.startAngle = 0;
      s.endAngle = Math.PI * 2;
      s.tilt = 0;
    } else if (kind === 'claw') {
      const flip = comboIndex % 2 === 1 ? -1 : 1;
      s.startAngle = facing === 1 ? -0.95 * flip : Math.PI - 0.95 * flip;
      s.endAngle = facing === 1 ? 0.95 * flip : Math.PI + 0.95 * flip;
      s.tilt = facing * 0.4 * flip;
    } else {
      const stepTilt = comboIndex % 3 === 1 ? -0.45 : comboIndex % 3 === 2 ? 0.08 : 0.42;
      s.startAngle = facing === 1 ? -1.15 : Math.PI - 1.15;
      s.endAngle = facing === 1 ? 1.05 : Math.PI + 1.05;
      s.tilt = facing * stepTilt;
    }
  }

  private spawnRing(x: number, y: number, maxRadius: number, color: string, maxLife: number, width: number) {
    const r = this.rings[this.ringCursor];
    this.ringCursor = (this.ringCursor + 1) % this.rings.length;
    r.active = true;
    r.x = x;
    r.y = y;
    r.radius = 6;
    r.maxRadius = maxRadius;
    r.color = color;
    r.life = 0;
    r.maxLife = maxLife;
    r.width = width;
  }

  private spawnLightning(x1: number, y1: number, x2: number, y2: number, color: string, width: number) {
    const b = this.bolts[this.boltCursor];
    this.boltCursor = (this.boltCursor + 1) % this.bolts.length;
    b.active = true;
    b.color = color;
    b.life = 0;
    b.maxLife = 0.16;
    b.width = width;
    b.points = [{ x: x1, y: y1 }];
    const segs = 6;
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      b.points.push({
        x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * 26,
        y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 26,
      });
    }
    b.points.push({ x: x2, y: y2 });
  }

  private spawnFloater(x: number, y: number, text: string, color: string, scale = 1) {
    const f = this.floaters[this.floaterCursor];
    this.floaterCursor = (this.floaterCursor + 1) % this.floaters.length;
    f.active = true;
    f.x = x;
    f.y = y;
    f.vx = (Math.random() - 0.5) * 24;
    f.vy = -58;
    f.text = text;
    f.color = color;
    f.scale = scale;
    f.life = 0;
    f.maxLife = 0.72;
  }

  private updateVfx(dt: number) {
    const bounds = this.getBounds();
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy *= Math.pow(p.drag, dt * 60);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.spin * dt;
      p.alpha = 1 - p.life / p.maxLife;

      // Blood & Gore hitting the arena floor leave persistent crimson splatters
      if ((p.kind === 'blood' || p.kind === 'gore') && p.y >= bounds.floorY) {
        if (this.goreEnabled) {
          this.addBloodSplatter(
            p.x,
            bounds.floorY + 2 + (Math.random() - 0.5) * 5,
            p.kind === 'gore' ? 8 + Math.random() * 9 : 4 + Math.random() * 6,
            p.kind === 'gore' ? 3 + Math.random() * 2 : 2 + Math.random() * 1.5,
            p.color
          );
        }
        if (p.kind === 'gore' && (p.bounces ?? 0) > 0) {
          p.y = bounds.floorY - 1;
          p.vy = -Math.abs(p.vy) * 0.42;
          p.vx *= 0.65;
          p.bounces = (p.bounces ?? 0) - 1;
        } else {
          p.active = false;
        }
      }
    }

    for (const s of this.slashes) {
      if (!s.active) continue;
      s.life += dt;
      if (s.life >= s.maxLife) s.active = false;
    }

    for (const r of this.rings) {
      if (!r.active) continue;
      r.life += dt;
      if (r.life >= r.maxLife) r.active = false;
    }

    for (const b of this.bolts) {
      if (!b.active) continue;
      b.life += dt;
      if (b.life >= b.maxLife) b.active = false;
    }

    for (const bl of this.blooms) {
      if (!bl.active) continue;
      bl.life += dt;
      if (bl.life >= bl.maxLife) bl.active = false;
    }

    for (const a of this.afterimages) {
      if (!a.active) continue;
      a.life += dt;
      if (a.life >= a.maxLife) a.active = false;
    }

    for (const sb of this.starbursts) {
      if (!sb.active) continue;
      sb.life += dt;
      if (sb.life >= sb.maxLife) sb.active = false;
    }

    for (const pl of this.pillars) {
      if (!pl.active) continue;
      pl.life += dt;
      if (pl.life >= pl.maxLife) pl.active = false;
    }

    for (const f of this.floaters) {
      if (!f.active) continue;
      f.life += dt;
      if (f.life >= f.maxLife) {
        f.active = false;
        continue;
      }
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy *= Math.pow(0.2, dt);
    }

    for (let i = this.groundDecals.length - 1; i >= 0; i--) {
      this.groundDecals[i].alpha -= dt * 0.04;
      if (this.groundDecals[i].alpha <= 0) {
        this.groundDecals.splice(i, 1);
      }
    }

    for (let i = this.bloodDecals.length - 1; i >= 0; i--) {
      this.bloodDecals[i].alpha -= dt * 0.018;
      if (this.bloodDecals[i].alpha <= 0) {
        this.bloodDecals.splice(i, 1);
      }
    }
  }

  private emitHud() {
    const teamIds: TeamId[] = ['crimson', 'azure', 'emerald', 'amber'];
    const teams: TeamSummary[] = teamIds.map((team) => {
      let aliveCount = 0;
      let totalHp = 0;
      let maxHp = 0;
      let kills = 0;
      for (const f of this.fighters) {
        if (f.team !== team) continue;
        kills += f.kills;
        if (f.action !== 'dead') {
          aliveCount++;
          totalHp += f.hp;
          maxHp += f.maxHp;
        }
      }
      return { team, aliveCount, totalHp, maxHp, kills };
    });

    const insp = this.inspectedFighterId !== null ? this.fighters.find((f) => f.id === this.inspectedFighterId) ?? null : null;
    const inspStatusSet = new Set<StatusEffectType>();
    if (insp && insp.action !== 'dead') {
      if (insp.burnTimer > 0) inspStatusSet.add('burn');
      if (insp.freezeTimer > 0) inspStatusSet.add('freeze');
      if (insp.stunTimer > 0) inspStatusSet.add('stun');
      if (insp.poisonTimer > 0) inspStatusSet.add('poison');
      if (insp.shockTimer > 0) inspStatusSet.add('shock');
      if (insp.bleedTimer > 0) inspStatusSet.add('bleed');
      if (insp.rootTimer > 0) inspStatusSet.add('root');
      if (insp.dazeTimer > 0) inspStatusSet.add('daze');
      if (insp.fearTimer > 0) inspStatusSet.add('fear');
      for (const k of STATUS_EFFECT_LIST) {
        if ((insp.statusEffects[k] ?? 0) > 0) inspStatusSet.add(k);
      }
    }
    const inspEvo = insp ? getActiveEvolutionDef(insp.archetypeId, insp.evolutionStage) : null;
    const inspNextEvo = insp ? getNextEvolutionDef(insp.archetypeId, insp.evolutionStage) : null;
    const inspStages = insp ? getEvolutionStages(insp.archetypeId) : [];
    const inspEffectiveSpecials = insp ? getFighterEffectiveSpecials(insp) : [];
    const inspected = insp
      ? {
          id: insp.id,
          archetypeId: insp.archetypeId,
          name: getFighterDisplayName(insp),
          title: inspEvo ? inspEvo.title : ARCHETYPES[insp.archetypeId].title,
          team: insp.team,
          hp: Math.round(insp.hp),
          maxHp: insp.maxHp,
          guardMeter: Math.round(insp.guardMeter),
          superMeter: Math.round(insp.superMeter),
          flightEnergy: Math.round(insp.flightEnergy),
          chargePower: Math.round(insp.chargePower),
          action: insp.action,
          kills: insp.kills,
          damageDealt: Math.round(insp.damageDealt),
          comboCount: insp.comboCount,
          statuses: Array.from(inspStatusSet),
          specialCooldowns: [...insp.specialCooldowns],
          specialMaxCooldowns: inspEffectiveSpecials.map((s) => s.cooldown),
          evolutionStage: insp.evolutionStage,
          maxEvolutionStage: inspStages.length,
          evolutionXp: Math.round(insp.evolutionXp),
          evolutionName: inspEvo ? `${inspEvo.stageLabel} · ${inspEvo.name}` : 'Stage 1 · Base Form',
          nextEvolutionName: inspNextEvo ? `${inspNextEvo.stageLabel} · ${inspNextEvo.name}` : null,
          evolutionPerks: inspStages.slice(0, insp.evolutionStage).map((st) => st.perkLabel),
          unlockedSpecials: inspEffectiveSpecials,
          injurySeverity: insp.injurySeverity,
          injuryPowerMult: insp.injuryPowerMult,
          intelligence: getFighterAiProfile(insp.archetypeId).intelligence,
          reactionTime: getFighterAiProfile(insp.archetypeId).reactionTime,
        }
      : null;

    let bossTotalHp = 0;
    let bossTotalMaxHp = 0;
    if (this.activeBossBattleId) {
      for (const f of this.fighters) {
        if (f.team !== 'crimson') {
          bossTotalMaxHp += f.maxHp;
          if (f.action !== 'dead') bossTotalHp += f.hp;
        }
      }
    }

    this.onHudUpdate({
      totalFighters: this.fighters.length,
      aliveFighters: this.fighters.filter((f) => f.action !== 'dead').length,
      teams,
      simPaused: this.simPaused,
      timeScale: this.timeScale,
      matchMode: this.matchMode,
      ffaMode: this.ffaMode,
      goreEnabled: this.goreEnabled,
      speechEnabled: this.speechEnabled,
      autoEvolve: this.autoEvolve,
      arenaTheme: this.arenaTheme,
      winnerTeam: this.winnerTeam,
      winnerName: this.winnerName,
      totalKills: this.totalKills,
      inspected,
      missionId: this.activeMissionId,
      missionTitle: this.activeMissionTitle,
      missionObjective: this.activeMissionObjective,
      missionReinforcementArchetype: this.missionReinforcementArchetype,
      missionReinforcementsLeft: this.missionReinforcementsLeft,
      missionVictory: this.missionVictory,
      missionElapsed: this.missionElapsed,
      missionStars: this.missionStars,
      bossBattleId: this.activeBossBattleId,
      bossBattleTitle: this.bossBattleTitle,
      bossBattleDifficulty: this.bossBattleDifficulty,
      bossBattleStarted: this.bossBattleStarted,
      bossUnitsUsed: this.bossUnitsUsed,
      bossUnitsMax: this.bossUnitsMax,
      bossBudgetSpent: this.bossBudgetSpent,
      bossBudgetTotal: this.bossBudgetTotal,
      bossTotalHp: Math.round(bossTotalHp),
      bossTotalMaxHp: Math.round(bossTotalMaxHp),
      bossVictory: this.bossVictory,
      teamDeathmatch: cloneTeamDeathmatchSnapshot(this.teamDeathmatchState),
    });
  }

  // ==================== RENDERER ====================
  private render() {
    const ctx = this.ctx;
    const s = this.getViewScale();
    const worldW = this.width / s;
    this.resetContextState();
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.save();
    ctx.scale(this.dpr * s, this.dpr * s);

    // Trauma camera shake
    const shakeMag = this.trauma * this.trauma * 16;
    const shakeX = shakeMag > 0.1 ? (Math.random() * 2 - 1) * shakeMag : 0;
    const shakeY = shakeMag > 0.1 ? (Math.random() * 2 - 1) * shakeMag : 0;

    ctx.translate(shakeX, shakeY);
    if (this.madnessTimer > 0) {
      const m = Math.min(1, this.madnessTimer / 1.2) * 3;
      ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m * 0.5);
    }

    const bounds = this.getBounds();
    this.renderBackdrop(ctx, bounds);
    this.renderGroundDecals(ctx, bounds);
    this.renderHazards(ctx, bounds);

    // Draw fighters sorted so dead ragdolls render behind active duelists
    const sorted = [...this.fighters].sort((a, b) => (a.action === 'dead' ? -1 : 1) - (b.action === 'dead' ? -1 : 1));
    for (const f of sorted) {
      this.renderFighter(ctx, f);
    }
    // Tide channel over the floor while a sea creature is in the arena
    drawTideWater(ctx, bounds, this.tideLevel, this.titleTourTime, isLowQuality());

    this.renderProjectiles(ctx);
    this.renderVfx(ctx);

    // Foreground pass for speech bubbles so they stay legible above warriors & sparks
    if (this.speechEnabled && this.phase === 'playing') {
      for (const b of this.speechBubbles) {
        const owner = this.fighters.find((f) => f.id === b.fighterId);
        if (owner && owner.action !== 'dead') {
          renderSpeechBubble(ctx, owner, b, worldW);
        }
      }
    }

    this.renderCinematicOverlay(ctx, bounds, worldW);
    this.renderCursorOverlay(ctx, bounds);

    if (this.simPaused && this.phase === 'playing') {
      ctx.save();
      const fontSize = s < 1 ? 16 : 13;
      ctx.font = `700 ${fontSize}px "Barlow Condensed", sans-serif`;
      const label =
        this.activeBossBattleId !== null
          ? !this.bossBattleStarted
            ? 'SPAWN YOUR TEAM BELOW, THEN TAP FIGHT BOSS!'
            : 'BOSS BATTLE PAUSED'
          : this.activeMissionId !== null
            ? this.missionReinforcementsLeft > 0
              ? 'PAUSED — CLICK ARENA TO DEPLOY REINFORCEMENT'
              : 'SIMULATION PAUSED'
            : 'PAUSED — CLICK ARENA TO PLACE FIGHTERS';
      const tw = ctx.measureText(label).width;
      const bw = Math.min(worldW - 24, tw + 26);
      const bx = (worldW - bw) * 0.5;
      const by = bounds.top + 8;
      ctx.fillStyle = 'rgba(16, 19, 27, 0.88)';
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, 28, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fcd34d';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, worldW * 0.5, by + 14.5, bw - 14);
      ctx.restore();
    }

    ctx.restore();
  }

  /** Ultimate cinematic (darken + speed lines toward the caster) and finisher name banner. */
  private renderCinematicOverlay(ctx: CanvasRenderingContext2D, bounds: ArenaBounds, worldW: number) {
    const worldH = this.height / this.getViewScale();
    if (this.madnessTimer > 0) drawMadnessOverlay(ctx, worldW, worldH, Math.min(1, this.madnessTimer / 1.2), this.titleTourTime);
    if (this.cinematicTimer > 0) {
      const t = this.cinematicTimer / this.cinematicMaxTimer;
      const a = Math.sin(Math.min(1, t) * Math.PI) * 0.55;
      ctx.save();
      const grad = ctx.createRadialGradient(this.cinematicFocusX, this.cinematicFocusY, 40, this.cinematicFocusX, this.cinematicFocusY, Math.max(worldW, worldH));
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.35, `rgba(4,6,12,${a * 0.6})`);
      grad.addColorStop(1, `rgba(4,6,12,${a})`);
      ctx.fillStyle = grad;
      ctx.fillRect(-40, -40, worldW + 80, worldH + 80);
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = this.cinematicColor;
      ctx.globalAlpha = a * 0.7;
      ctx.lineWidth = 2;
      for (let i = 0; i < 28; i++) {
        const ang = (i / 28) * Math.PI * 2 + this.titleTourTime * 0.6;
        const r1 = 140 + ((i * 53) % 90);
        const r2 = Math.max(worldW, worldH);
        ctx.beginPath();
        ctx.moveTo(this.cinematicFocusX + Math.cos(ang) * r1, this.cinematicFocusY + Math.sin(ang) * r1);
        ctx.lineTo(this.cinematicFocusX + Math.cos(ang) * r2, this.cinematicFocusY + Math.sin(ang) * r2);
        ctx.stroke();
      }
      ctx.restore();
    }
    const fb = this.finisherBanner;
    if (fb) {
      const t = fb.life / fb.maxLife;
      const inA = Math.min(1, fb.life / 0.18);
      const outA = t > 0.8 ? (1 - t) / 0.2 : 1;
      const alpha = Math.max(0, Math.min(inA, outA));
      const cy = bounds.top + 70;
      const slide = (1 - inA) * 60;
      ctx.save();
      ctx.globalAlpha = alpha;
      const bandH = 58;
      const band = ctx.createLinearGradient(0, 0, worldW, 0);
      band.addColorStop(0, 'rgba(6,8,14,0)');
      band.addColorStop(0.2, 'rgba(6,8,14,0.82)');
      band.addColorStop(0.8, 'rgba(6,8,14,0.82)');
      band.addColorStop(1, 'rgba(6,8,14,0)');
      ctx.fillStyle = band;
      ctx.fillRect(0, cy - bandH / 2, worldW, bandH);
      ctx.fillStyle = fb.color;
      ctx.fillRect(worldW * 0.2, cy - bandH / 2, worldW * 0.6, 2);
      ctx.fillRect(worldW * 0.2, cy + bandH / 2 - 2, worldW * 0.6, 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 30px "Barlow Condensed", sans-serif';
      ctx.shadowColor = fb.color;
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(fb.text, worldW / 2 + slide, cy - 6);
      ctx.shadowBlur = 0;
      ctx.font = '700 12px "Barlow Condensed", sans-serif';
      ctx.fillStyle = fb.color;
      ctx.fillText(fb.sub.toUpperCase(), worldW / 2 - slide, cy + 18);
      ctx.restore();
    }
  }

  private rebuildBackdropCache(b: ArenaBounds) {
    if (!this.backdropCache) {
      this.backdropCache = document.createElement('canvas');
    }
    const s = this.getViewScale();
    const worldW = Math.ceil(this.width / s);
    const worldH = Math.ceil(this.height / s);
    const pad = 40;
    const w = worldW + pad * 2;
    const h = worldH + pad * 2;
    this.backdropCache.width = w;
    this.backdropCache.height = h;
    const bctx = this.backdropCache.getContext('2d');
    if (!bctx) return;

    bctx.save();
    bctx.translate(pad, pad);

    if (this.arenaTheme === 'studio') {
      // Crisp dark slate Crash-Test Studio backdrop (flat cel contrast so vibrant outfits & VFX pop)
      const sky = bctx.createLinearGradient(0, 0, 0, worldH);
      sky.addColorStop(0, '#0d121c');
      sky.addColorStop(0.65, '#151d2c');
      sky.addColorStop(1, '#1d2638');
      bctx.fillStyle = sky;
      bctx.fillRect(-pad, -pad, w, h);

      // Subtle architectural calibration grid on studio back wall
      bctx.strokeStyle = 'rgba(148, 163, 184, 0.075)';
      bctx.lineWidth = 1;
      const cell = 64;
      for (let gx = Math.floor(b.left / cell) * cell; gx <= b.right; gx += cell) {
        bctx.beginPath();
        bctx.moveTo(gx, 0);
        bctx.lineTo(gx, b.floorY);
        bctx.stroke();
      }
      for (let gy = b.floorY - cell; gy >= 0; gy -= cell) {
        bctx.beginPath();
        bctx.moveTo(b.left, gy);
        bctx.lineTo(b.right, gy);
        bctx.stroke();
      }

      // Centered black-and-yellow quartered crash-test target emblem on back wall
      const cx = (b.left + b.right) * 0.5;
      const cy = Math.max(120, b.floorY * 0.52);
      const targetR = Math.min(86, Math.max(54, (b.floorY - b.top) * 0.16));
      bctx.save();
      bctx.globalAlpha = 0.22;
      bctx.beginPath();
      bctx.arc(cx, cy, targetR + 6, 0, Math.PI * 2);
      bctx.fillStyle = '#090d14';
      bctx.fill();
      bctx.lineWidth = 2.5;
      bctx.strokeStyle = '#facc15';
      bctx.stroke();

      // Quartered crash-test circle segments
      for (let q = 0; q < 4; q++) {
        bctx.beginPath();
        bctx.moveTo(cx, cy);
        bctx.arc(cx, cy, targetR, q * Math.PI * 0.5, (q + 1) * Math.PI * 0.5);
        bctx.closePath();
        bctx.fillStyle = q % 2 === 0 ? '#facc15' : '#0f172a';
        bctx.fill();
      }
      bctx.beginPath();
      bctx.arc(cx, cy, targetR * 0.28, 0, Math.PI * 2);
      bctx.fillStyle = '#151d2c';
      bctx.fill();
      bctx.strokeStyle = 'rgba(250, 204, 21, 0.7)';
      bctx.lineWidth = 1.6;
      bctx.beginPath();
      bctx.moveTo(cx - targetR * 1.35, cy);
      bctx.lineTo(cx + targetR * 1.35, cy);
      bctx.moveTo(cx, cy - targetR * 1.35);
      bctx.lineTo(cx, cy + targetR * 1.35);
      bctx.stroke();
      bctx.restore();

      // Left-wall vertical calibration height gauge
      bctx.save();
      const gaugeX = b.left + 8;
      bctx.strokeStyle = 'rgba(250, 204, 21, 0.34)';
      bctx.fillStyle = 'rgba(226, 232, 240, 0.34)';
      bctx.font = 'bold 9px monospace';
      bctx.textBaseline = 'middle';
      for (let hVal = 50; b.floorY - hVal > 36; hVal += 25) {
        const ty = b.floorY - hVal;
        const isMajor = hVal % 50 === 0;
        bctx.lineWidth = isMajor ? 1.5 : 1;
        bctx.beginPath();
        bctx.moveTo(gaugeX, ty);
        bctx.lineTo(gaugeX + (isMajor ? 14 : 8), ty);
        bctx.stroke();
        if (isMajor) {
          bctx.fillText(String(hVal), gaugeX + 18, ty);
        }
      }
      bctx.restore();

      // Overhead steel gantry truss + angled volumetric spotlight cones
      bctx.save();
      bctx.fillStyle = '#090d14';
      bctx.fillRect(b.left, 0, b.right - b.left, 14);
      bctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      bctx.lineWidth = 1.5;
      for (let tx = b.left + 20; tx < b.right - 20; tx += 36) {
        bctx.beginPath();
        bctx.moveTo(tx, 0);
        bctx.lineTo(tx + 18, 14);
        bctx.lineTo(tx + 36, 0);
        bctx.stroke();
      }
      bctx.globalCompositeOperation = 'lighter';
      const spotPositions = [
        { sx: worldW * 0.24, tx: worldW * 0.34 },
        { sx: worldW * 0.5, tx: worldW * 0.5 },
        { sx: worldW * 0.76, tx: worldW * 0.66 },
      ];
      for (const sp of spotPositions) {
        const coneGrad = bctx.createLinearGradient(sp.sx, 14, sp.tx, b.floorY);
        coneGrad.addColorStop(0, 'rgba(224, 242, 254, 0.14)');
        coneGrad.addColorStop(0.65, 'rgba(186, 230, 253, 0.055)');
        coneGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        bctx.fillStyle = coneGrad;
        bctx.beginPath();
        bctx.moveTo(sp.sx - 24, 14);
        bctx.lineTo(sp.sx + 24, 14);
        bctx.lineTo(sp.tx + 170, b.floorY);
        bctx.lineTo(sp.tx - 170, b.floorY);
        bctx.closePath();
        bctx.fill();

        // Small overhead light fixture lens
        bctx.fillStyle = 'rgba(224, 242, 254, 0.48)';
        bctx.fillRect(sp.sx - 18, 11, 36, 5);
      }
      bctx.restore();

      // Side containment walls
      bctx.fillStyle = '#090d14';
      bctx.fillRect(-pad, -pad, b.left + pad, h);
      bctx.fillRect(b.right, -pad, worldW - b.right + pad, h);
      bctx.strokeStyle = 'rgba(250, 204, 21, 0.42)';
      bctx.lineWidth = 2;
      bctx.beginPath();
      bctx.moveTo(b.left, 0);
      bctx.lineTo(b.left, b.floorY);
      bctx.moveTo(b.right, 0);
      bctx.lineTo(b.right, b.floorY);
      bctx.stroke();

      // Clean dark slate floor deck with black/yellow caution stripe trim & lane ticks
      const floorGrad = bctx.createLinearGradient(0, b.floorY, 0, worldH + pad);
      floorGrad.addColorStop(0, '#283347');
      floorGrad.addColorStop(0.22, '#171e2b');
      floorGrad.addColorStop(1, '#090d14');
      bctx.fillStyle = floorGrad;
      bctx.fillRect(-pad, b.floorY, w, worldH - b.floorY + pad);

      // Caution hazard stripe lip just below floorY
      const stripH = 8;
      bctx.save();
      bctx.beginPath();
      bctx.rect(b.left, b.floorY, b.right - b.left, stripH);
      bctx.clip();
      bctx.fillStyle = '#111827';
      bctx.fillRect(b.left, b.floorY, b.right - b.left, stripH);
      bctx.fillStyle = 'rgba(250, 204, 21, 0.78)';
      for (let sx = b.left - 16; sx < b.right + 16; sx += 24) {
        bctx.beginPath();
        bctx.moveTo(sx, b.floorY + stripH);
        bctx.lineTo(sx + 10, b.floorY);
        bctx.lineTo(sx + 21, b.floorY);
        bctx.lineTo(sx + 11, b.floorY + stripH);
        bctx.closePath();
        bctx.fill();
      }
      bctx.restore();

      // Crisp studio horizon line
      bctx.strokeStyle = '#38bdf8';
      bctx.lineWidth = 2.2;
      bctx.beginPath();
      bctx.moveTo(b.left, b.floorY);
      bctx.lineTo(b.right, b.floorY);
      bctx.stroke();

      bctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
      bctx.lineWidth = 1.2;
      for (let x = b.left + 48; x < b.right; x += 64) {
        bctx.beginPath();
        bctx.moveTo(x, b.floorY + stripH);
        bctx.lineTo(x - 16, b.floorY + stripH + 28);
        bctx.stroke();
      }
      bctx.restore();
      return;
    }

    // Base volcanic obsidian gradient
    const sky = bctx.createLinearGradient(0, 0, 0, worldH);
    sky.addColorStop(0, '#090b10');
    sky.addColorStop(0.55, '#121622');
    sky.addColorStop(1, '#1a1922');
    bctx.fillStyle = sky;
    bctx.fillRect(-pad, -pad, w, h);

    // Draw generated high-detail Colosseum art if loaded
    if (this.bgImage && this.bgLoaded && this.bgImage.naturalWidth > 0) {
      const imgW = this.bgImage.naturalWidth;
      const imgH = this.bgImage.naturalHeight;
      const targetH = b.floorY + 56;
      const scale = Math.max(worldW / imgW, targetH / imgH);
      const drawW = imgW * scale;
      const drawH = imgH * scale;
      const drawX = (worldW - drawW) * 0.5;
      const drawY = Math.min(0, b.floorY - drawH + 88);
      bctx.drawImage(this.bgImage, drawX, drawY, drawW, drawH);

      // Contrast scrim so fighters, health bars & VFX pop crisply
      const scrim = bctx.createLinearGradient(0, 0, 0, b.floorY);
      scrim.addColorStop(0, 'rgba(9, 11, 16, 0.52)');
      scrim.addColorStop(0.65, 'rgba(11, 13, 18, 0.34)');
      scrim.addColorStop(1, 'rgba(9, 11, 16, 0.56)');
      bctx.fillStyle = scrim;
      bctx.fillRect(0, 0, worldW, b.floorY);
    } else {
      // Fallback distant colosseum arches & monolith pillars
      bctx.fillStyle = '#0f131d';
      const pillarCount = 7;
      const span = worldW / pillarCount;
      for (let i = 0; i <= pillarCount; i++) {
        const px = i * span;
        bctx.fillRect(px - 22, 70, 44, b.floorY - 70);
        bctx.beginPath();
        bctx.arc(px + span * 0.5, 130, span * 0.42, Math.PI, 0, false);
        bctx.lineWidth = 14;
        bctx.strokeStyle = '#141926';
        bctx.stroke();
      }
    }

    // Atmospheric overhead cathedral light shafts
    bctx.save();
    bctx.globalCompositeOperation = 'lighter';
    for (const shaftX of [worldW * 0.28, worldW * 0.52, worldW * 0.74]) {
      const sGrad = bctx.createLinearGradient(shaftX - 55, 0, shaftX + 85, b.floorY);
      sGrad.addColorStop(0, 'rgba(226, 232, 240, 0.065)');
      sGrad.addColorStop(0.55, 'rgba(251, 191, 36, 0.032)');
      sGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      bctx.fillStyle = sGrad;
      bctx.beginPath();
      bctx.moveTo(shaftX - 42, 0);
      bctx.lineTo(shaftX + 42, 0);
      bctx.lineTo(shaftX + 140, b.floorY);
      bctx.lineTo(shaftX - 18, b.floorY);
      bctx.closePath();
      bctx.fill();
    }
    bctx.restore();

    // Arena Boundary Monoliths with carved stone trim
    bctx.fillStyle = '#0e1119';
    bctx.fillRect(-pad, -pad, b.left + pad, h);
    bctx.fillRect(b.right, -pad, worldW - b.right + pad, h);

    bctx.strokeStyle = 'rgba(245, 158, 11, 0.34)';
    bctx.lineWidth = 2;
    bctx.beginPath();
    bctx.moveTo(b.left, 0);
    bctx.lineTo(b.left, b.floorY);
    bctx.moveTo(b.right, 0);
    bctx.lineTo(b.right, b.floorY);
    bctx.stroke();

    // Iron Brazier Pedestals flanking the fighting floor
    for (const bx of [b.left + 32, b.right - 32]) {
      bctx.fillStyle = '#1b1f2c';
      bctx.fillRect(bx - 8, b.floorY - 46, 16, 46);
      bctx.fillStyle = '#272c3d';
      bctx.fillRect(bx - 12, b.floorY - 50, 24, 6);
      bctx.fillStyle = '#090b10';
      bctx.fillRect(bx - 11, b.floorY - 5, 22, 5);
    }

    // Basalt Arena Stone Floor with stage spotlight & carved masonry
    const floorGrad = bctx.createLinearGradient(0, b.floorY, 0, worldH + pad);
    floorGrad.addColorStop(0, '#2a2f3d');
    floorGrad.addColorStop(0.14, '#181b25');
    floorGrad.addColorStop(1, '#080a0f');
    bctx.fillStyle = floorGrad;
    bctx.fillRect(-pad, b.floorY, w, worldH - b.floorY + pad);

    const floorKey = bctx.createRadialGradient(worldW * 0.5, b.floorY + 18, 20, worldW * 0.5, b.floorY + 18, worldW * 0.45);
    floorKey.addColorStop(0, 'rgba(251, 191, 36, 0.09)');
    floorKey.addColorStop(0.6, 'rgba(56, 189, 248, 0.03)');
    floorKey.addColorStop(1, 'rgba(0, 0, 0, 0)');
    bctx.fillStyle = floorKey;
    bctx.fillRect(b.left, b.floorY, b.right - b.left, worldH - b.floorY + pad);

    // Warm rim bevel on fighting floor + carved stone masonry seams
    bctx.strokeStyle = 'rgba(251, 191, 36, 0.34)';
    bctx.lineWidth = 2;
    bctx.beginPath();
    bctx.moveTo(b.left, b.floorY);
    bctx.lineTo(b.right, b.floorY);
    bctx.stroke();

    bctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
    bctx.lineWidth = 1;
    bctx.beginPath();
    bctx.moveTo(b.left, b.floorY + 14);
    bctx.lineTo(b.right, b.floorY + 14);
    bctx.stroke();

    const tileStep = 84;
    for (let x = b.left + tileStep; x < b.right; x += tileStep) {
      bctx.beginPath();
      bctx.moveTo(x, b.floorY);
      bctx.lineTo(x - 18, b.floorY + 38);
      bctx.stroke();
    }

    // Subtle cinematic perimeter vignette
    const vig = bctx.createRadialGradient(worldW * 0.5, b.floorY * 0.55, worldW * 0.28, worldW * 0.5, b.floorY * 0.55, worldW * 0.72);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(4, 6, 10, 0.54)');
    bctx.fillStyle = vig;
    bctx.fillRect(-pad, -pad, w, h);

    // Warm forge torch radial glows baked into backdropCache
    const torchPositions = [worldW * 0.2, worldW * 0.5, worldW * 0.8];
    bctx.save();
    bctx.globalCompositeOperation = 'lighter';
    for (const tx of torchPositions) {
      const grad = bctx.createRadialGradient(tx, b.floorY * 0.42, 10, tx, b.floorY * 0.42, 190);
      grad.addColorStop(0, 'rgba(249, 115, 22, 0.12)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      bctx.fillStyle = grad;
      bctx.fillRect(tx - 190, b.floorY * 0.42 - 190, 380, 380);
    }
    bctx.restore();
    bctx.restore();
  }

  private renderBackdrop(ctx: CanvasRenderingContext2D, b: ArenaBounds) {
    const s = this.getViewScale();
    const key = `${this.arenaTheme}:${this.width}x${this.height}:${s.toFixed(3)}:${b.floorY.toFixed(1)}:${b.left}:${b.right.toFixed(1)}:${this.bgLoaded ? 1 : 0}`;
    if (this.backdropCacheKey !== key || !this.backdropCache) {
      this.backdropCacheKey = key;
      this.rebuildBackdropCache(b);
    }

    if (this.backdropCache) {
      ctx.drawImage(this.backdropCache, -40, -40);
    }

    if (this.arenaTheme === 'studio') return;

    // Animated torchlight & perimeter brazier flames
    const flicker = 0.055 + Math.sin(this.titleTourTime * 5.2) * 0.02 + Math.cos(this.titleTourTime * 8.7) * 0.012;
    const worldW = this.width / s;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const frac of [0.22, 0.5, 0.78]) {
      const tx = worldW * frac;
      const ty = b.floorY - 12;
      const g = ctx.createRadialGradient(tx, ty, 6, tx, ty, 195);
      g.addColorStop(0, `rgba(251, 146, 60, ${flicker.toFixed(3)})`);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(tx - 195, ty - 195, 390, 225);
    }
    for (const bx of [b.left + 32, b.right - 32]) {
      const sway = Math.sin(this.titleTourTime * 11 + bx) * 2.2;
      const fy = b.floorY - 56;
      const bg = ctx.createRadialGradient(bx, fy, 2, bx, fy, 72);
      bg.addColorStop(0, 'rgba(251, 146, 60, 0.36)');
      bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = bg;
      ctx.fillRect(bx - 72, fy - 72, 144, 144);
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.moveTo(bx - 7, b.floorY - 50);
      ctx.quadraticCurveTo(bx - 4 + sway, fy - 12, bx + sway, fy - 18);
      ctx.quadraticCurveTo(bx + 5 + sway, fy - 10, bx + 7, b.floorY - 50);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(bx + sway * 0.4, fy + 2, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Ambient floating forge embers
    for (const e of this.ambientEmbers) {
      ctx.fillStyle = `rgba(251, 146, 60, ${e.alpha})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private renderGroundDecals(ctx: CanvasRenderingContext2D, b: ArenaBounds) {
    for (const d of this.groundDecals) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, d.alpha);
      ctx.fillStyle = '#07080d';
      ctx.beginPath();
      ctx.ellipse(d.x, b.floorY + 3, Math.max(0.5, d.radius), 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = d.color;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    if (this.goreEnabled) {
      for (const bd of this.bloodDecals) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, bd.alpha * 0.72);
        ctx.fillStyle = bd.color;
        ctx.beginPath();
        ctx.ellipse(bd.x, bd.y, Math.max(0.5, bd.rx), Math.max(0.5, bd.ry), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = Math.max(0, bd.alpha * 0.92);
        ctx.fillStyle = '#450a0a';
        ctx.beginPath();
        ctx.ellipse(bd.x, bd.y, Math.max(0.4, bd.rx * 0.62), Math.max(0.4, bd.ry * 0.62), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  /** Projectiles introduced with the overhauled roster. Returns true when it drew the projectile. */
  private drawSignatureProjectile(ctx: CanvasRenderingContext2D, p: Projectile): boolean {
    const r = p.radius;
    const t = p.life;
    switch (p.kind) {
      case 'clone_echo':
      case 'wraith': {
        // Upright void silhouette with a glowing rim and a ragged trailing hem
        ctx.rotate(-p.rotation);
        const face = p.vx >= 0 ? 1 : -1;
        const wob = Math.sin(t * 22) * 2;
        ctx.globalAlpha = 0.85;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 14;
        ctx.fillStyle = p.kind === 'wraith' ? '#1e1530' : '#0b0a1f';
        ctx.beginPath();
        ctx.arc(face * 3, -r * 1.1 + wob, r * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-r * 0.5, -r * 0.7);
        ctx.quadraticCurveTo(face * r * 0.9, -r * 0.4, face * r * 0.3, r * 0.6);
        ctx.lineTo(-face * r * 1.1, r * 0.9 + wob);
        ctx.lineTo(-face * r * 0.5, r * 0.4);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = p.kind === 'wraith' ? '#facc15' : p.color;
        ctx.beginPath();
        ctx.arc(face * (3 + r * 0.18), -r * 1.15 + wob, 1.8, 0, Math.PI * 2);
        ctx.fill();
        return true;
      }
      case 'ground_wave': {
        // Rolling fissure of jagged spikes erupting from the floor
        const face = p.vx >= 0 ? 1 : -1;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = 0.9;
        for (let i = 0; i < 4; i++) {
          const ox = -face * i * r * 0.55;
          const h = r * (1.6 - i * 0.3) * (0.85 + Math.sin(t * 30 + i) * 0.15);
          ctx.beginPath();
          ctx.moveTo(ox - r * 0.35, 16);
          ctx.lineTo(ox + face * r * 0.1, 16 - h);
          ctx.lineTo(ox + r * 0.35, 16);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.moveTo(-r * 0.15, 16);
        ctx.lineTo(face * r * 0.06, 16 - r * 1.2);
        ctx.lineTo(r * 0.15, 16);
        ctx.fill();
        return true;
      }
      case 'bola': {
        ctx.strokeStyle = '#a16207';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-r, 0);
        ctx.lineTo(r, 0);
        ctx.moveTo(0, 0);
        ctx.lineTo(0, r);
        ctx.stroke();
        for (const [bx, by] of [[-r, 0], [r, 0], [0, r]] as const) {
          ctx.fillStyle = '#57534e';
          ctx.beginPath();
          ctx.arc(bx, by, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(bx - 1, by - 1, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
        return true;
      }
      case 'ice_shard':
      case 'light_spear': {
        const len = p.kind === 'light_spear' ? r * 4.2 : r * 2.6;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        const g = ctx.createLinearGradient(-len, 0, len, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.6, p.color);
        g.addColorStop(1, '#ffffff');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(len, 0);
        ctx.lineTo(0, -r * 0.55);
        ctx.lineTo(-len, 0);
        ctx.lineTo(0, r * 0.55);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        return true;
      }
      case 'wind_crescent': {
        ctx.strokeStyle = p.color;
        ctx.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          ctx.globalAlpha = 0.9 - i * 0.25;
          ctx.lineWidth = 4 - i;
          ctx.beginPath();
          ctx.arc(-i * 6, 0, r * (1 - i * 0.12), -1.1, 1.1);
          ctx.stroke();
        }
        ctx.globalAlpha = 0.7;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(2, 0, r * 0.9, -0.8, 0.8);
        ctx.stroke();
        return true;
      }
      case 'sand_orb':
      case 'soul_orb': {
        const gold = p.kind === 'sand_orb' ? '#fde68a' : '#facc15';
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = gold;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.5, r * 0.5, t * 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-r * 0.25, -r * 0.25, r * 0.35, 0, Math.PI * 2);
        ctx.fill();
        return true;
      }
      case 'axe_spin': {
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-r, 0);
        ctx.lineTo(r * 0.6, 0);
        ctx.stroke();
        ctx.fillStyle = '#cbd5e1';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(r * 0.3, -r * 0.2);
        ctx.quadraticCurveTo(r * 1.2, -r * 0.9, r * 1.1, 0);
        ctx.quadraticCurveTo(r * 1.2, r * 0.9, r * 0.3, r * 0.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.25, 0, Math.PI * 1.2);
        ctx.stroke();
        return true;
      }
      case 'gear_saw': {
        ctx.fillStyle = '#a8a29e';
        ctx.strokeStyle = '#1c1917';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        const teeth = 10;
        for (let i = 0; i < teeth * 2; i++) {
          const a = (i / (teeth * 2)) * Math.PI * 2;
          const rr = i % 2 === 0 ? r : r * 0.78;
          if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
          else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#44403c';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2);
        ctx.fill();
        return true;
      }
      case 'seed_pod':
      case 'bile_glob': {
        const isSeed = p.kind === 'seed_pod';
        ctx.fillStyle = isSeed ? '#4d7c0f' : '#65a30d';
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.2, r * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = p.color;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.ellipse(-r * 0.2, -r * 0.2, r * 0.6, r * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();
        if (isSeed) {
          ctx.strokeStyle = '#bef264';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(-r, 0);
          ctx.lineTo(r, 0);
          ctx.stroke();
        }
        return true;
      }
      default:
        return drawHorrorProjectile(ctx, p) || drawKitProjectile(ctx, p);
    }
  }

  /** Zones introduced with the overhauled roster. Returns true when it drew the hazard. */
  private drawSignatureZone(ctx: CanvasRenderingContext2D, h: HazardZone, b: ArenaBounds): boolean {
    const now = this.titleTourTime;
    const arming = !h.triggered;
    const fy = b.floorY;
    const fade = h.triggered ? Math.min(1, h.duration / 0.4) : Math.min(1, 1 - h.delay / Math.max(0.01, h.maxDelay)) * 0.6;
    ctx.globalAlpha = Math.max(0, fade);
    switch (h.kind) {
      case 'void_portal':
      case 'gravity_well':
      case 'whirlpool': {
        const cy = h.kind === 'whirlpool' ? fy - 6 : fy - 60;
        const rx = h.radius * (h.kind === 'whirlpool' ? 1.1 : 0.62);
        const ry = h.kind === 'whirlpool' ? h.radius * 0.18 : h.radius * 0.62;
        const g = ctx.createRadialGradient(h.x, cy, 4, h.x, cy, Math.max(rx, ry));
        g.addColorStop(0, h.kind === 'void_portal' ? '#000000' : h.kind === 'gravity_well' ? '#0b0614' : '#082f49');
        g.addColorStop(0.6, h.color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(h.x, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = h.color;
        ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.ellipse(h.x, cy, rx * (0.45 + i * 0.22), ry * (0.45 + i * 0.22), now * (2 + i) * (i % 2 ? -1 : 1), 0, Math.PI * 1.4);
          ctx.stroke();
        }
        if (h.kind === 'gravity_well') {
          ctx.globalAlpha *= 0.5;
          ctx.fillStyle = h.color;
          for (let i = 0; i < 6; i++) {
            const lx = h.x + (i - 2.5) * (h.radius / 3);
            const ly = fy - 180 + ((now * 260 + i * 40) % 170);
            ctx.fillRect(lx - 1, ly, 2, 18);
          }
        }
        return true;
      }
      case 'stasis_dome': {
        ctx.fillStyle = h.color;
        ctx.globalAlpha *= 0.16;
        ctx.beginPath();
        ctx.arc(h.x, fy, h.radius, Math.PI, 0);
        ctx.fill();
        ctx.globalAlpha = Math.max(0, fade);
        ctx.strokeStyle = h.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(h.x, fy, h.radius, Math.PI, 0);
        ctx.stroke();
        // Clock face ticks + sweeping hand
        for (let i = 0; i < 12; i++) {
          const a = Math.PI + (i / 11) * Math.PI;
          ctx.beginPath();
          ctx.moveTo(h.x + Math.cos(a) * h.radius * 0.88, fy + Math.sin(a) * h.radius * 0.88);
          ctx.lineTo(h.x + Math.cos(a) * h.radius, fy + Math.sin(a) * h.radius);
          ctx.stroke();
        }
        const ha = Math.PI + ((now * 0.6) % 1) * Math.PI;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(h.x, fy);
        ctx.lineTo(h.x + Math.cos(ha) * h.radius * 0.8, fy + Math.sin(ha) * h.radius * 0.8);
        ctx.stroke();
        return true;
      }
      case 'thorn_hedge': {
        const grow = arming ? 0.3 : Math.min(1, 0.3 + (1 - h.duration / 3.4) * 4);
        ctx.fillStyle = '#365314';
        ctx.strokeStyle = '#a3e635';
        ctx.lineWidth = 1;
        for (let i = 0; i < 9; i++) {
          const x = h.x - h.radius + (i / 8) * h.radius * 2;
          const hh = (34 + ((i * 37) % 26)) * grow;
          ctx.beginPath();
          ctx.moveTo(x - 7, fy);
          ctx.quadraticCurveTo(x + 4, fy - hh * 0.6, x + (i % 2 ? 6 : -6), fy - hh);
          ctx.lineTo(x + 7, fy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        return true;
      }
      case 'ice_trail': {
        const g = ctx.createLinearGradient(h.x - h.radius, 0, h.x + h.radius, 0);
        g.addColorStop(0, 'rgba(224,242,254,0)');
        g.addColorStop(0.5, 'rgba(224,242,254,0.55)');
        g.addColorStop(1, 'rgba(224,242,254,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(h.x, fy - 2, h.radius, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        for (let i = 0; i < 5; i++) {
          const x = h.x - h.radius * 0.8 + i * h.radius * 0.4;
          ctx.beginPath();
          ctx.moveTo(x, fy - 2);
          ctx.lineTo(x + 10, fy - 4);
          ctx.stroke();
        }
        return true;
      }
      case 'petal_cyclone': {
        ctx.strokeStyle = h.color;
        ctx.lineWidth = 2;
        for (let i = 0; i < 6; i++) {
          const yy = fy - i * 26;
          const w = h.radius * (0.35 + i * 0.12);
          ctx.globalAlpha = Math.max(0, fade) * (0.8 - i * 0.08);
          ctx.beginPath();
          ctx.ellipse(h.x + Math.sin(now * 6 + i) * 6, yy, w, 6 + i, 0, now * 8 + i, now * 8 + i + Math.PI * 1.5);
          ctx.stroke();
        }
        return true;
      }
      case 'turret': {
        const x = h.x;
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#44403c';
        ctx.fillRect(x - 12, fy - 14, 24, 14);
        ctx.fillStyle = '#78716c';
        ctx.beginPath();
        ctx.arc(x, fy - 22, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1c1917';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#292524';
        ctx.fillRect(x - 2, fy - 36, 4, 12);
        ctx.fillStyle = h.color;
        ctx.globalAlpha = 0.6 + Math.sin(now * 10) * 0.4;
        ctx.beginPath();
        ctx.arc(x, fy - 22, 3.2, 0, Math.PI * 2);
        ctx.fill();
        return true;
      }
      case 'sigil_ring': {
        ctx.strokeStyle = h.color;
        ctx.lineWidth = 2;
        ctx.save();
        ctx.translate(h.x, fy - 4);
        ctx.scale(1, 0.28);
        ctx.rotate(now * 1.6);
        ctx.beginPath();
        ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, h.radius * 0.72, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const a2 = ((i + 2) / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * h.radius * 0.72, Math.sin(a) * h.radius * 0.72);
          ctx.lineTo(Math.cos(a2) * h.radius * 0.72, Math.sin(a2) * h.radius * 0.72);
          ctx.stroke();
        }
        ctx.restore();
        return true;
      }
      case 'sanctuary': {
        const g = ctx.createRadialGradient(h.x, fy, 4, h.x, fy, h.radius);
        g.addColorStop(0, 'rgba(254,249,195,0.5)');
        g.addColorStop(1, 'rgba(254,249,195,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(h.x, fy - 2, h.radius, h.radius * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha *= 0.25;
        ctx.fillStyle = h.color;
        ctx.fillRect(h.x - h.radius * 0.6, fy - 160, h.radius * 1.2, 160);
        return true;
      }
      case 'storm_field': {
        ctx.fillStyle = '#1e293b';
        ctx.globalAlpha *= 0.75;
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.ellipse(h.x - h.radius * 0.8 + i * h.radius * 0.4, fy - 250 + Math.sin(now * 2 + i) * 4, h.radius * 0.35, 18, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = h.color;
        ctx.globalAlpha = Math.max(0, fade) * 0.4;
        ctx.lineWidth = 1;
        for (let i = 0; i < 10; i++) {
          const x = h.x - h.radius + ((i * 47 + now * 300) % (h.radius * 2));
          const y = fy - 230 + ((now * 520 + i * 60) % 230);
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - 3, y + 12);
          ctx.stroke();
        }
        return true;
      }
      case 'clash_beam':
        drawClashBeam(ctx, h, now, isLowQuality());
        return true;
      default:
        return drawHorrorZone(ctx, h, b, now, fade) || drawKitZone(ctx, h, b, now);
    }
  }

  private renderHazards(ctx: CanvasRenderingContext2D, b: ArenaBounds) {
    for (const h of this.hazards) {
      ctx.save();
      if (this.drawSignatureZone(ctx, h, b)) {
        ctx.restore();
        continue;
      }
      if (drawStyledBeam(ctx, h, this.titleTourTime)) {
        ctx.restore();
        continue;
      }
      if (h.kind === 'beam_line' && h.endX !== undefined && h.endY !== undefined) {
        const alpha = Math.max(0, h.duration / 0.32);
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = h.color;
        ctx.lineWidth = h.radius * 1.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(h.x, h.y);
        ctx.lineTo(h.endX, h.endY);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = h.radius * 0.45;
        ctx.beginPath();
        ctx.moveTo(h.x, h.y);
        ctx.lineTo(h.endX, h.endY);
        ctx.stroke();
      } else if ((h.kind === 'corkscrew_beam') && h.endX !== undefined && h.endY !== undefined) {
        const alpha = Math.max(0, Math.min(1, h.duration / 0.32));
        ctx.globalAlpha = alpha * 0.35;
        ctx.strokeStyle = h.color;
        ctx.lineWidth = h.radius * 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(h.x, h.y);
        ctx.lineTo(h.endX, h.endY);
        ctx.stroke();

        ctx.globalAlpha = alpha * 0.85;
        ctx.lineWidth = h.radius * 1.15;
        ctx.stroke();

        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = h.radius * 0.52;
        ctx.beginPath();
        ctx.moveTo(h.x, h.y);
        ctx.lineTo(h.endX, h.endY);
        ctx.stroke();

        if (h.kind === 'corkscrew_beam') {
          const dx = h.endX - h.x;
          const dy = h.endY - h.y;
          const dist = Math.hypot(dx, dy) || 1;
          const ux = dx / dist;
          const uy = dy / dist;
          const nx = -uy;
          const ny = ux;
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          const steps = 28;
          for (let s = 0; s <= steps; s++) {
            const t = s / steps;
            const wave = Math.sin(t * 26 - performance.now() * 0.03) * 18;
            const px = h.x + dx * t + nx * wave;
            const py = h.y + dy * t + ny * wave;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        } else {
          // Charged beam surging mouth ring at emitter
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(h.x, h.y, h.radius * 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (!h.triggered) {
        // Telegraph warning reticle
        const prog = 1 - Math.max(0, h.delay) / h.maxDelay;
        ctx.strokeStyle = h.color;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.5 + 0.4 * Math.sin(performance.now() * 0.02);
        ctx.beginPath();
        ctx.ellipse(h.x, b.floorY + 1, Math.max(0.5, h.radius), 12, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = 0.22;
        ctx.fillStyle = h.color;
        ctx.beginPath();
        ctx.ellipse(h.x, b.floorY + 1, Math.max(0.5, h.radius * prog), Math.max(0.5, 10 * prog), 0, 0, Math.PI * 2);
        ctx.fill();

        if (h.kind === 'meteor' || h.kind === 'omega_meteor') {
          const dropY = h.y - (1 - prog) * 520;
          ctx.globalAlpha = 0.95;
          ctx.fillStyle = h.kind === 'omega_meteor' ? h.color : '#fb923c';
          ctx.beginPath();
          ctx.arc(h.x, dropY, h.kind === 'omega_meteor' ? 28 : 24, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(h.x, dropY, 13, 0, Math.PI * 2);
          ctx.fill();
        } else if (h.kind === 'counter_barrier') {
          ctx.globalAlpha = 0.72;
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(h.x, h.y, Math.max(4, h.radius * (0.4 + prog * 0.4)), 0, Math.PI * 2);
          ctx.stroke();
        } else if (h.kind === 'meteor_pillar') {
          ctx.globalAlpha = 0.45 + prog * 0.4;
          ctx.strokeStyle = h.color;
          ctx.lineWidth = 5;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.moveTo(h.x, 0);
          ctx.lineTo(h.x, b.floorY);
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (h.kind === 'orbital' || h.kind === 'lightning_pillar') {
          ctx.globalAlpha = 0.35 + prog * 0.4;
          ctx.strokeStyle = h.color;
          ctx.lineWidth = h.kind === 'lightning_pillar' ? 4 : 3;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.moveTo(h.x, 0);
          ctx.lineTo(h.x, b.floorY);
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (h.kind === 'arc_mine') {
          ctx.globalAlpha = 0.95;
          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = h.color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(h.x, b.floorY - 4, 8, Math.PI, 0);
          ctx.fill();
          ctx.stroke();
        } else if (h.kind === 'void_vortex') {
          ctx.globalAlpha = 0.7;
          ctx.fillStyle = '#1e1b4b';
          ctx.strokeStyle = h.color;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(h.x, h.y, Math.max(1, 18 + prog * 22), 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else {
        // Active burst & lingering ground hazard visuals
        if (h.kind === 'orbital' || h.kind === 'lightning_pillar') {
          ctx.globalAlpha = Math.max(0, h.duration / 0.36);
          ctx.fillStyle = h.color;
          ctx.fillRect(h.x - 34, 0, 68, b.floorY);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(h.x - 14, 0, 28, b.floorY);
        } else if (h.kind === 'frost_zone') {
          ctx.globalAlpha = Math.min(0.65, h.duration * 0.4);
          const safeR = Math.max(10, h.radius);
          const g = ctx.createRadialGradient(h.x, b.floorY, 8, h.x, b.floorY, safeR);
          g.addColorStop(0, 'rgba(186, 230, 253, 0.55)');
          g.addColorStop(1, 'rgba(56, 189, 248, 0.05)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(h.x, b.floorY + 2, safeR, 12, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#7dd3fc';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (h.kind === 'acid_pool' || h.kind === 'magma_pool' || h.kind === 'web_snare' || h.kind === 'spore_cloud') {
          ctx.globalAlpha = Math.min(0.75, h.duration * 0.45);
          ctx.fillStyle =
            h.kind === 'magma_pool'
              ? 'rgba(249, 115, 22, 0.55)'
              : h.kind === 'web_snare'
                ? 'rgba(226, 232, 240, 0.35)'
                : h.kind === 'spore_cloud'
                  ? 'rgba(192, 132, 252, 0.42)'
                  : 'rgba(132, 204, 22, 0.45)';
          ctx.beginPath();
          ctx.ellipse(h.x, b.floorY + 2, h.radius, 10, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = h.color;
          ctx.lineWidth = 1.8;
          ctx.stroke();
        } else if (h.kind === 'vine_trap') {
          ctx.globalAlpha = Math.max(0, h.duration / 0.48);
          ctx.strokeStyle = '#15803d';
          ctx.fillStyle = '#22c55e';
          ctx.lineWidth = 3.5;
          for (let k = -2; k <= 2; k++) {
            const sx = h.x + k * 24;
            const sh = 64 - Math.abs(k) * 11;
            ctx.beginPath();
            ctx.moveTo(sx, b.floorY);
            ctx.quadraticCurveTo(sx + k * 6, b.floorY - sh * 0.55, sx - k * 4, b.floorY - sh);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(sx - k * 4, b.floorY - sh, 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (h.kind === 'bone_spikes' || h.kind === 'bone_hand_grip') {
          ctx.globalAlpha = Math.max(0, h.duration / 0.55);
          ctx.fillStyle = h.kind === 'bone_hand_grip' ? '#d4d4d8' : '#d1fae5';
          ctx.strokeStyle = h.color;
          ctx.lineWidth = 2;
          for (let k = -2; k <= 2; k++) {
            const sx = h.x + k * 24;
            const sh = (66) - Math.abs(k) * 12;
            ctx.beginPath();
            ctx.moveTo(sx - 9, b.floorY);
            ctx.lineTo(sx, b.floorY - sh);
            ctx.lineTo(sx + 9, b.floorY);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        } else if (h.kind === 'hellfire_pillar' || h.kind === 'hell_sparks') {
          ctx.globalAlpha = Math.max(0, h.duration / 0.48);
          const g = ctx.createLinearGradient(h.x, b.floorY, h.x, b.floorY - 220);
          g.addColorStop(0, '#f97316');
          g.addColorStop(0.5, 'rgba(239, 68, 68, 0.72)');
          g.addColorStop(1, 'rgba(249, 115, 22, 0)');
          ctx.fillStyle = g;
          ctx.fillRect(h.x - 36, b.floorY - 220, 72, 220);
        } else if (h.kind === 'caltrops') {
          ctx.fillStyle = '#94a3b8';
          for (let k = -3; k <= 3; k++) {
            ctx.beginPath();
            ctx.moveTo(h.x + k * 14 - 4, b.floorY);
            ctx.lineTo(h.x + k * 14, b.floorY - 9);
            ctx.lineTo(h.x + k * 14 + 4, b.floorY);
            ctx.closePath();
            ctx.fill();
          }
        } else if (h.kind === 'wind_cyclone') {
          ctx.globalAlpha = Math.min(0.65, h.duration * 0.5);
          ctx.strokeStyle = '#67e8f9';
          ctx.lineWidth = 3;
          for (let w = 0; w < 4; w++) {
            const wy = b.floorY - 14 - w * 28;
            ctx.beginPath();
            ctx.ellipse(h.x, wy, h.radius * (0.45 + w * 0.14), 10, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (h.kind === 'abyssal_maw_trap') {
          ctx.globalAlpha = Math.min(1, h.duration / 0.35);
          // Snapping flesh pit & jagged fangs
          ctx.fillStyle = '#450a0a';
          ctx.beginPath();
          ctx.ellipse(h.x, b.floorY + 1, h.radius * 0.85, 13, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef2f2';
          ctx.strokeStyle = '#991b1b';
          ctx.lineWidth = 1.6;
          for (let k = -3; k <= 3; k++) {
            const fx = h.x + k * 19;
            const fh = 58 - Math.abs(k) * 8;
            ctx.beginPath();
            ctx.moveTo(fx - 7, b.floorY);
            ctx.lineTo(fx, b.floorY - fh);
            ctx.lineTo(fx + 7, b.floorY);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        } else if (h.kind === 'bone_cage_trap') {
          ctx.globalAlpha = Math.min(0.95, h.duration * 0.8);
          ctx.fillStyle = '#e7e5e4';
          ctx.strokeStyle = '#44403c';
          ctx.lineWidth = 1.8;
          for (let k = -3; k <= 3; k++) {
            const bx = h.x + k * 21;
            const curve = k * -5;
            ctx.beginPath();
            ctx.moveTo(bx - 5, b.floorY);
            ctx.quadraticCurveTo(bx + curve, b.floorY - 72, h.x + k * 6, b.floorY - 96);
            ctx.lineTo(h.x + k * 6 + 4, b.floorY - 90);
            ctx.quadraticCurveTo(bx + curve + 5, b.floorY - 64, bx + 5, b.floorY);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        } else if (h.kind === 'blood_rain_cloud') {
          ctx.globalAlpha = Math.min(0.85, h.duration * 0.6);
          const cg = ctx.createRadialGradient(h.x, b.floorY - 210, 10, h.x, b.floorY - 210, h.radius * 1.15);
          cg.addColorStop(0, 'rgba(127, 29, 29, 0.82)');
          cg.addColorStop(1, 'rgba(69, 10, 10, 0)');
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.ellipse(h.x, b.floorY - 210, h.radius * 1.1, 34, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = h.color;
          ctx.lineWidth = 1.8;
          for (let r = 0; r < 9; r++) {
            const rx = h.x - h.radius * 0.85 + ((r * 29 + performance.now() * 0.08) % (h.radius * 1.7));
            const ry = b.floorY - 205 + ((performance.now() * 0.42 + r * 37) % 195);
            ctx.beginPath();
            ctx.moveTo(rx, ry);
            ctx.lineTo(rx - 2, ry + 14);
            ctx.stroke();
          }
        } else if (h.kind === 'void_tendril_pit') {
          ctx.globalAlpha = Math.max(0, h.duration / 0.65);
          ctx.strokeStyle = h.color;
          ctx.lineWidth = 4.5;
          for (let k = -3; k <= 3; k++) {
            const tx = h.x + k * 20;
            const th = 84 - Math.abs(k) * 10;
            ctx.beginPath();
            ctx.moveTo(tx, b.floorY);
            ctx.quadraticCurveTo(tx + k * 9, b.floorY - th * 0.55, tx - k * 5, b.floorY - th);
            ctx.stroke();
          }
        } else if (h.kind === 'eclipse_shroud') {
          const alpha = Math.max(0, h.duration / 1.0);
          ctx.globalAlpha = alpha * 0.55;
          ctx.fillStyle = '#030712';
          ctx.beginPath();
          ctx.arc(h.x, b.floorY - 120, h.radius * 0.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = h.color;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(h.x, b.floorY - 120, h.radius * 0.92, 0, Math.PI * 2);
          ctx.stroke();
        } else if (h.kind === 'counter_barrier') {
          const alpha = Math.max(0, Math.min(1, h.duration / 0.42));
          const rad = Math.max(4, h.radius * (1.08 - alpha * 0.2));
          ctx.globalAlpha = alpha * 0.3;
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(h.x, h.y, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 4.5;
          ctx.stroke();
        } else if (h.kind === 'meteor_pillar') {
          const alpha = Math.max(0, Math.min(1, h.duration / 0.65));
          ctx.globalAlpha = alpha * 0.78;
          const colW = Math.max(24, h.radius * 0.9);
          const g = ctx.createLinearGradient(h.x, b.floorY, h.x, 0);
          g.addColorStop(0, '#38bdf8');
          g.addColorStop(0.45, h.color);
          g.addColorStop(1, 'rgba(236, 72, 153, 0)');
          ctx.fillStyle = g;
          ctx.fillRect(h.x - colW * 0.5, 0, colW, b.floorY);
          ctx.globalAlpha = alpha;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(h.x - colW * 0.16, 0, colW * 0.32, b.floorY);
        }
      }
      ctx.restore();
    }
  }

  private renderFighter(ctx: CanvasRenderingContext2D, f: Fighter) {
    const b = this.getBounds();
    const isInspected = f.id === this.inspectedFighterId && this.phase === 'playing';
    // Powered-up Ascended fighters burn with their form's aura
    if (f.evolutionStage > 0 && f.action !== 'dead' && ARCHETYPES[f.archetypeId].isAscended) {
      const evo = getActiveEvolutionDef(f.archetypeId, f.evolutionStage);
      drawAscendedAura(ctx, f, evo?.auraColor ?? ARCHETYPES[f.archetypeId].auraColor, ARCHETYPES[f.archetypeId].scale * getFighterScaleMultiplier(f), this.simClock, isLowQuality());
    }
    renderFullCharacter(ctx, f, b.floorY, isInspected, this.goreEnabled);
  }

  private renderProjectiles(ctx: CanvasRenderingContext2D) {
    // Tether links (attack kit): a taut wavering line from the binder to the bound
    for (const t of this.fighters) {
      if ((t.tetherTimer ?? 0) <= 0) continue;
      const src = this.fighters.find((o) => o.id === t.tetherById);
      if (!src) continue;
      ctx.save();
      ctx.strokeStyle = t.tetherColor ?? '#a855f7';
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = Math.min(1, (t.tetherTimer ?? 0) * 2);
      ctx.beginPath();
      ctx.moveTo(src.x, src.y - 20);
      const mx = (src.x + t.x) / 2;
      const my = (src.y + t.y) / 2 - 20 + Math.sin(this.titleTourTime * 20) * 6;
      ctx.quadraticCurveTo(mx, my, t.x, t.y - 20);
      ctx.stroke();
      ctx.restore();
    }
    for (const p of this.projectiles) {
      const kitTether = KIT_TETHERED_PROJECTILES[p.kind];
      if (kitTether) {
        const owner = this.fighters.find((f) => f.id === p.ownerId);
        if (owner) {
          ctx.save();
          ctx.strokeStyle = kitTether.color;
          ctx.lineWidth = kitTether.width;
          ctx.setLineDash(kitTether.dash);
          ctx.beginPath();
          ctx.moveTo(owner.x, owner.y - 18);
          ctx.quadraticCurveTo((owner.x + p.x) / 2, Math.min(owner.y, p.y) - 30, p.x, p.y);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
      }
      // Tethered chain/sinew line for hook_chain & flesh_hook
      if (p.kind === 'hook_chain' || p.kind === 'flesh_hook' || p.kind === 'billhook') {
        const owner = this.fighters.find((f) => f.id === p.ownerId);
        if (owner) {
          ctx.save();
          ctx.strokeStyle = p.kind === 'flesh_hook' ? '#991b1b' : '#cbd5e1';
          ctx.lineWidth = p.kind === 'flesh_hook' ? 3.2 : 2.5;
          ctx.setLineDash(p.kind === 'flesh_hook' ? [6, 2] : [5, 4]);
          ctx.beginPath();
          ctx.moveTo(owner.x, owner.y - 18);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
      }

      // Glowing Tapered Trail
      if (p.trail.length > 1) {
        ctx.save();
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.radius * 0.78;
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.42;
        ctx.beginPath();
        ctx.moveTo(p.trail[0].x, p.trail[0].y);
        for (let i = 1; i < p.trail.length; i++) {
          ctx.lineTo(p.trail[i].x, p.trail[i].y);
        }
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      if (this.drawSignatureProjectile(ctx, p)) {
        ctx.restore();
        continue;
      }

      if (p.kind === 'crescent' || p.kind === 'spirit_slash') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(-6, 0, p.radius, -1.1, 1.1);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      } else if (p.kind === 'lance' || p.kind === 'ice_lance' || p.kind === 'eyebeam_bolt' || p.kind === 'wind_bolt') {
        ctx.fillStyle = p.kind === 'ice_lance' ? '#7dd3fc' : p.kind === 'wind_bolt' ? '#67e8f9' : p.kind === 'eyebeam_bolt' ? p.color : '#fef08a';
        ctx.beginPath();
        ctx.moveTo(-22, -3.5);
        ctx.lineTo(24, 0);
        ctx.lineTo(-22, 3.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(-12, -1.3);
        ctx.lineTo(18, 0);
        ctx.lineTo(-12, 1.3);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'bullet' || p.kind === 'rifle_round') {
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-10, -2, 20, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, -1, 12, 2);
      } else if (p.kind === 'arrow' || p.kind === 'bolt' || p.kind === 'feather_dart') {
        ctx.fillStyle = p.kind === 'feather_dart' ? p.color : '#4ade80';
        ctx.beginPath();
        ctx.moveTo(-15, -3);
        ctx.lineTo(-10, 0);
        ctx.lineTo(-15, 3);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = p.kind === 'bolt' ? 3 : 2;
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.lineTo(12, 0);
        ctx.stroke();
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(10, -3.5);
        ctx.lineTo(19, 0);
        ctx.lineTo(10, 3.5);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'acid_flask' || p.kind === 'acid_orb' || p.kind === 'sand_grenade' || p.kind === 'slime_glob' || p.kind === 'venom_glob' || p.kind === 'spore_pod') {
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#090b10';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 1, p.radius * 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(-2, -1, p.radius * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (p.kind === 'web_net') {
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.moveTo(-p.radius, 0);
        ctx.lineTo(p.radius, 0);
        ctx.moveTo(0, -p.radius);
        ctx.lineTo(0, p.radius);
        ctx.stroke();
      } else if (p.kind === 'boulder') {
        ctx.fillStyle = '#57534e';
        ctx.strokeStyle = '#090b10';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === 'boomerang_scythe') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 1.45);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (p.kind === 'razor_glaive') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#e2e8f0';
        for (let bIdx = 0; bIdx < 3; bIdx++) {
          const ang = (bIdx * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * p.radius * 0.4, Math.sin(ang) * p.radius * 0.4);
          ctx.lineTo(Math.cos(ang + 0.35) * p.radius * 1.25, Math.sin(ang + 0.35) * p.radius * 1.25);
          ctx.lineTo(Math.cos(ang - 0.1) * p.radius * 0.85, Math.sin(ang - 0.1) * p.radius * 0.85);
          ctx.fill();
        }
      } else if (p.kind === 'soul_skull' || p.kind === 'abyss_skull') {
        ctx.fillStyle = p.kind === 'abyss_skull' ? '#fca5a5' : '#d1fae5';
        ctx.strokeStyle = p.kind === 'abyss_skull' ? '#dc2626' : '#10b981';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#090b10';
        ctx.fillRect(2, -4, 4, 4);
        ctx.fillRect(2, 2, 4, 4);
      } else if (p.kind === 'blood_needle') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(-16, -2.2);
        ctx.lineTo(18, 0);
        ctx.lineTo(-16, 2.2);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'cursed_eye') {
        ctx.fillStyle = '#fef2f2';
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.radius * 1.15, p.radius * 0.78, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#090b10';
        ctx.fillRect(-1.2, -p.radius * 0.45, 2.4, p.radius * 0.9);
      } else if (p.kind === 'flesh_hook') {
        ctx.fillStyle = '#cbd5e1';
        ctx.strokeStyle = '#991b1b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-8, -5);
        ctx.lineTo(14, 0);
        ctx.lineTo(2, 7);
        ctx.lineTo(6, 1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === 'mirror_splinter') {
        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-12, -3);
        ctx.lineTo(14, 0);
        ctx.lineTo(-9, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === 'shuriken') {
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(-p.radius, -2, p.radius * 2, 4);
        ctx.fillRect(-2, -p.radius, 4, p.radius * 2);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'steel_fan') {
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, p.radius, -0.95, 0.95);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#1e3a8a';
        ctx.lineWidth = 1.2;
        for (const a of [-0.5, 0, 0.5]) {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * p.radius * 0.88, Math.sin(a) * p.radius * 0.88);
          ctx.stroke();
        }
      } else if (p.kind === 'ice_ball') {
        ctx.globalAlpha = 0.4;
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 1.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-2, -2, p.radius * 0.42, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Outer glow corona for fireballs, ki_orbs, spark_orbs, soul_wisps, purple_orb, green_orb, shadow_ball, force_ball
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(0.5, p.radius * 1.65), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(0.5, p.radius), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = p.kind === 'soul_wisp' || p.kind === 'shadow_ball' ? '#090b10' : '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(0.5, p.radius * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  private renderVfx(ctx: CanvasRenderingContext2D) {
    // 1. Dash Afterimages (full anatomical silhouette trace + additive edge echo)
    for (const a of this.afterimages) {
      if (!a.active || a.points.length < 11) continue;
      const p = a.points;
      const alpha = (1 - a.life / a.maxLife) * 0.42;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha;
      ctx.fillStyle = a.color;
      ctx.beginPath();
      ctx.arc(p[0].x, p[0].y, 7.8 * a.scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = a.color;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 10.5 * a.scale;
      ctx.beginPath();
      ctx.moveTo(p[1].x, p[1].y);
      ctx.lineTo(p[2].x, p[2].y);
      ctx.stroke();

      ctx.lineWidth = 6 * a.scale;
      ctx.beginPath();
      ctx.moveTo(p[1].x, p[1].y);
      ctx.lineTo(p[3].x, p[3].y);
      ctx.lineTo(p[4].x, p[4].y);
      ctx.moveTo(p[1].x, p[1].y);
      ctx.lineTo(p[5].x, p[5].y);
      ctx.lineTo(p[6].x, p[6].y);
      ctx.moveTo(p[2].x, p[2].y);
      ctx.lineTo(p[7].x, p[7].y);
      ctx.lineTo(p[8].x, p[8].y);
      ctx.moveTo(p[2].x, p[2].y);
      ctx.lineTo(p[9].x, p[9].y);
      ctx.lineTo(p[10].x, p[10].y);
      ctx.stroke();

      ctx.globalAlpha = alpha * 0.55;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.1 * a.scale;
      ctx.stroke();
      ctx.restore();
    }

    // 2. Non-additive physical particles (blood streaks, gore chunks, smoke, stone shards)
    for (const p of this.particles) {
      if (!p.active) continue;
      if (p.kind === 'ember' || p.kind === 'spark') continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.kind === 'blood' ? Math.atan2(p.vy, p.vx) : p.angle);
      ctx.fillStyle = p.color;
      if (p.kind === 'blood') {
        const stretch = Math.min(4.2, 1.4 + Math.hypot(p.vx, p.vy) * 0.008);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * stretch, p.size * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'gore') {
        ctx.fillRect(-p.size, -p.size * 0.75, p.size * 2, p.size * 1.5);
        ctx.strokeStyle = '#450a0a';
        ctx.lineWidth = 1;
        ctx.strokeRect(-p.size, -p.size * 0.75, p.size * 2, p.size * 1.5);
      } else if (p.kind === 'dust') {
        const grow = 1 + (p.life / Math.max(0.01, p.maxLife)) * 1.6;
        ctx.globalAlpha = Math.max(0, p.alpha) * 0.45;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * grow * 1.3, p.size * grow * 0.8, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (drawHorrorParticle(ctx, p) || drawKitParticle(ctx, p)) {
        // moths, confetti, glyphs, chain links, droplets and ink are drawn by the horror VFX module
      } else if (p.kind === 'shard') {
        ctx.beginPath();
        ctx.moveTo(-p.size, p.size);
        ctx.lineTo(0, -p.size * 1.3);
        ctx.lineTo(p.size, p.size);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. Additive Energy Layer (Light Blooms, Glowing Sparks, Embers, Slash Ribbons, Shockwaves, Lightning)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const bl of this.blooms) {
      if (!bl.active) continue;
      const t = bl.life / Math.max(0.01, bl.maxLife);
      const alpha = (1 - t) * bl.intensity;
      const bloomR = Math.max(5, bl.radius * (0.7 + t * 0.4));
      ctx.globalAlpha = Math.max(0, alpha);
      const grad = ctx.createRadialGradient(bl.x, bl.y, 4, bl.x, bl.y, bloomR);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.25, bl.color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bl.x, bl.y, bloomR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Impact flashes: four-point star with hot white core
    for (const fl of this.flashes) {
      if (!fl.active) continue;
      const t = fl.life / fl.maxLife;
      const r = (18 + fl.scale * 28) * (0.62 + t * 0.72);
      ctx.save();
      ctx.translate(fl.x, fl.y);
      ctx.rotate(fl.rot);
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.fillStyle = fl.color;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const rr = k % 2 === 0 ? r : r * 0.18;
        const a = (k / 8) * Math.PI * 2;
        if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.3 * (1 - t * 0.5), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const p of this.particles) {
      if (!p.active || (p.kind !== 'spark' && p.kind !== 'ember')) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.color;
      if (p.kind === 'spark') {
        // Streak aligned with velocity; faster sparks stretch longer
        const sp = Math.hypot(p.vx, p.vy);
        ctx.rotate(Math.atan2(p.vy, p.vx));
        const len = Math.min(30, p.size * 1.7 + sp * 0.026);
        ctx.fillRect(-len, -p.size * 0.34, len * 2, p.size * 0.68);
      } else {
        ctx.rotate(p.angle);
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Slash Arcs & Thrust Pierces (multi-pass bloom halo + colored ribbon + razor white core + echo trail)
    for (const s of this.slashes) {
      if (!s.active) continue;
      const t = s.life / s.maxLife;
      ctx.save();
      ctx.translate(s.x, s.y);
      if (s.tilt) ctx.rotate(s.tilt);

      if (s.kind === 'thrust' || s.kind === 'kick' || s.kind === 'dropkick') {
        const len = s.radius * (0.82 + t * 0.48);
        const dir = s.facing;
        const wedge = s.kind === 'thrust' ? 1.0 : 1.38;
        ctx.globalAlpha = (1 - t) * 0.35;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.moveTo(-len * 0.45 * dir, 0);
        ctx.quadraticCurveTo(len * 0.32 * dir, -s.thickness * wedge * 1.45 * (1 - t * 0.4), len * 1.08 * dir, 0);
        ctx.quadraticCurveTo(len * 0.32 * dir, s.thickness * wedge * 1.45 * (1 - t * 0.4), -len * 0.45 * dir, 0);
        ctx.fill();

        ctx.globalAlpha = (1 - t) * 0.78;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.moveTo(-len * 0.35 * dir, 0);
        ctx.quadraticCurveTo(len * 0.35 * dir, -s.thickness * wedge * (1 - t * 0.5), len * dir, 0);
        ctx.quadraticCurveTo(len * 0.35 * dir, s.thickness * wedge * (1 - t * 0.5), -len * 0.35 * dir, 0);
        ctx.fill();

        ctx.globalAlpha = 1 - t;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(len * 0.52 * dir, -s.thickness * 0.38 * (1 - t), len * dir, 0);
        ctx.quadraticCurveTo(len * 0.52 * dir, s.thickness * 0.38 * (1 - t), 0, 0);
        ctx.fill();
      } else {
        const a0 = Math.min(s.startAngle, s.endAngle);
        const a1 = Math.max(s.startAngle, s.endAngle);
        ctx.globalAlpha = (1 - t) * 0.54;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.thickness * 2.5 * (1 - t * 0.52);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, s.radius, a0, a1);
        ctx.stroke();

        ctx.globalAlpha = 1 - t;
        ctx.lineWidth = s.thickness * 1.24 * (1 - t * 0.6);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.6 * (1 - t);
        ctx.stroke();

        if (s.kind === 'claw' || s.kind === 'flurry' || s.kind === 'spin' || s.kind === 'uppercut') {
          ctx.globalAlpha = (1 - t) * 0.85;
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 4.4 * (1 - t * 0.58);
          ctx.beginPath();
          ctx.arc(0, 0, s.radius * 0.74, a0 + 0.08, a1 - 0.08);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Vertical Light Pillars (Excalibur / Domain / Evolution soaring pillars)
    for (const pl of this.pillars) {
      if (!pl.active) continue;
      const t = pl.life / Math.max(0.01, pl.maxLife);
      const alpha = 1 - Math.pow(t, 1.4);
      const curW = Math.max(6, pl.width * (1.25 - t * 0.55));
      ctx.save();
      const grad = ctx.createLinearGradient(pl.x, pl.bottomY, pl.x, pl.bottomY - pl.height);
      grad.addColorStop(0, pl.color);
      grad.addColorStop(0.55, pl.color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = alpha * 0.55;
      ctx.fillStyle = grad;
      ctx.fillRect(pl.x - curW * 0.75, pl.bottomY - pl.height, curW * 1.5, pl.height);

      ctx.globalAlpha = alpha * 0.92;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(pl.x - curW * 0.24, pl.bottomY - pl.height, curW * 0.48, pl.height);
      ctx.restore();
    }

    // Impact Starbursts (Tapered multi-ray anime collision flares)
    for (const sb of this.starbursts) {
      if (!sb.active) continue;
      const t = sb.life / Math.max(0.01, sb.maxLife);
      const alpha = 1 - t;
      const curR = sb.radius * (0.55 + t * 0.72);
      ctx.save();
      ctx.translate(sb.x, sb.y);
      ctx.rotate(sb.rotation + t * 0.4);
      for (let i = 0; i < sb.rays; i++) {
        const ang = (i * Math.PI * 2) / sb.rays;
        const rayLen = curR * (i % 2 === 0 ? 1 : 0.64);
        ctx.save();
        ctx.rotate(ang);
        ctx.globalAlpha = alpha * 0.78;
        ctx.fillStyle = sb.color;
        ctx.beginPath();
        ctx.moveTo(0, -4.5 * (1 - t * 0.5));
        ctx.lineTo(rayLen, 0);
        ctx.lineTo(0, 4.5 * (1 - t * 0.5));
        ctx.closePath();
        ctx.fill();

        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(0, -1.8 * (1 - t * 0.6));
        ctx.lineTo(rayLen * 0.72, 0);
        ctx.lineTo(0, 1.8 * (1 - t * 0.6));
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(2, curR * 0.18 * (1 - t * 0.4)), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Shockwave Rings (soft outer halo + crisp wavefront + inner Mach echo ring)
    for (const r of this.rings) {
      if (!r.active) continue;
      const t = r.life / Math.max(0.01, r.maxLife);
      const curR = Math.max(0.5, r.radius + (r.maxRadius - r.radius) * (1 - Math.pow(1 - t, 3)));
      ctx.save();
      ctx.globalAlpha = Math.max(0, (1 - t) * 0.42);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = Math.max(0.5, r.width * 2.3 * (1 - t * 0.4));
      ctx.beginPath();
      ctx.arc(r.x, r.y, curR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.lineWidth = Math.max(0.5, r.width * (1 - t * 0.5));
      ctx.stroke();

      if (curR > 16) {
        ctx.globalAlpha = Math.max(0, (1 - t) * 0.55);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(0.5, r.width * 0.45 * (1 - t * 0.5));
        ctx.beginPath();
        ctx.arc(r.x, r.y, curR * 0.78, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Lightning Bolts
    for (const b of this.bolts) {
      if (!b.active || b.points.length < 2) continue;
      const t = b.life / b.maxLife;
      ctx.save();
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width * 2.4;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(b.points[0].x, b.points[0].y);
      for (let i = 1; i < b.points.length; i++) {
        ctx.lineTo(b.points[i].x, b.points[i].y);
      }
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = b.width * 0.8;
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    // 4. Floating Damage & Callout Numbers
    ctx.textAlign = 'center';
    const viewScale = this.getViewScale();
    const floaterBoost = viewScale < 1 ? 1.15 : 1;
    for (const fl of this.floaters) {
      if (!fl.active) continue;
      const t = fl.life / fl.maxLife;
      ctx.save();
      ctx.globalAlpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
      const cappedScale = Math.min(1.24, fl.scale) * floaterBoost;
      const px = Math.round(15 * cappedScale);
      ctx.font = `800 ${px}px "Barlow Condensed", sans-serif`;
      ctx.lineWidth = 3.6;
      ctx.strokeStyle = '#090b10';
      ctx.strokeText(fl.text, fl.x, fl.y);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    }
  }

  private renderCursorOverlay(ctx: CanvasRenderingContext2D, b: ArenaBounds) {
    if (this.phase !== 'playing' || !this.pointerInside) return;

    if (this.grabbedFighterId !== null) {
      const f = this.fighters.find((item) => item.id === this.grabbedFighterId);
      if (f) {
        ctx.save();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(f.x, f.y);
        ctx.lineTo(this.pointerX, this.pointerY);
        ctx.stroke();
        ctx.restore();
      }
      return;
    }

    if (this.toolMode === 'spawn' && this.pointerY < b.floorY + 20 && this.pointerY > b.top) {
      const color = TEAM_META[this.selectedTeam].color;
      ctx.save();
      ctx.globalAlpha = 0.65;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(this.pointerX, this.pointerY, 20, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }
}
