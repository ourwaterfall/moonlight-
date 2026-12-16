import { checkFfaVictory, checkTeamVictory, decideFighterAi, findNearestEnemy, isHostile } from './ai';
import { ARCHETYPES } from './archetypes';
import {
  BOSS_BATTLES,
  computeBossStars,
  getUnitCost,
  loadBossProgress,
  saveBossProgress,
} from './bossBattles';
import { renderFullCharacter, renderSpeechBubble } from './characterRenderer';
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
  getFighterRadius,
  NODE_HAND_R,
  NODE_HEAD,
  NODE_PELVIS,
  resolveFighterBodyCollisions,
  resolveHit,
  stepFighterPhysics,
} from './physics';
import { sound } from './sound';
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

  // User sandbox tool state
  public selectedTeam: TeamId = 'crimson';
  public selectedArchetype: ArchetypeId = 'ronin';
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

  private nextProjId = 1;
  private nextHazardId = 1;
  private nextBubbleId = 1;
  private krushingActiveIds = new Set<number>();

  // Juice & Timing
  private hitstopTimer = 0;
  private trauma = 0;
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

    this.initPools();
    this.initAmbientEmbers();
    this.loadBackgroundArt();
    this.handleResize();

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    if (canvas.parentElement) {
      this.resizeObserver.observe(canvas.parentElement);
    }

    // Seed an epic live showcase skirmish in the title backdrop
    this.seedDemoShowcase();
  }

  private loadBackgroundArt() {
    if (typeof Image === 'undefined') return;
    const img = new Image();
    img.onload = () => {
      this.bgLoaded = true;
      this.backdropCacheKey = '';
      this.wakeLoop();
    };
    img.src = '/src/assets/images/grand_battleground_arena_1797120338052.jpg';
    this.bgImage = img;
  }

  private initPools() {
    this.particles = Array.from({ length: 520 }, () => ({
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

    this.slashes = Array.from({ length: 44 }, () => ({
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

    this.rings = Array.from({ length: 36 }, () => ({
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

    this.bolts = Array.from({ length: 28 }, () => ({
      active: false,
      points: [],
      color: '#60a5fa',
      life: 0,
      maxLife: 0.16,
      width: 3,
    }));

    this.floaters = Array.from({ length: 70 }, () => ({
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

    this.blooms = Array.from({ length: 32 }, () => ({
      active: false,
      x: 0,
      y: 0,
      radius: 80,
      color: '#fbbf24',
      life: 0,
      maxLife: 0.25,
      intensity: 0.7,
    }));

    this.afterimages = Array.from({ length: 40 }, () => ({
      active: false,
      points: [],
      color: '#38bdf8',
      life: 0,
      maxLife: 0.24,
      scale: 1,
    }));

    this.starbursts = Array.from({ length: 24 }, () => ({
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

    const hasBanner = this.activeMissionId !== null || this.activeBossBattleId !== null;
    const topReserve =
      this.phase === 'playing'
        ? isNarrow
          ? hasBanner
            ? 152
            : 88
          : isShortLandscape
            ? hasBanner
              ? 94
              : 44
            : hasBanner
              ? 106
              : 54
        : 52;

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
    const newDpr = Math.min(window.devicePixelRatio || 1, 1.5);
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
        }
        this.render();
        this.pausedFrameRendered = isIdlePaused;
      } catch (err) {
        console.error('Arena frame error:', err);
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.resizeObserver?.disconnect();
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
    this.spawnFighter('ronin', 'crimson', mid - 220 * xScale, b.floorY - 80, 1);
    this.spawnFighter('pyromancer', 'crimson', mid - 330 * xScale, b.floorY - 80, 1);
    this.spawnFighter('valkyrie', 'azure', mid + 210 * xScale, b.floorY - 80, -1);
    this.spawnFighter('monk', 'azure', mid + 320 * xScale, b.floorY - 80, -1);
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
    sound.playKrushingBlow();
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
      | 'mk_clash'
      | 'kombat_5v5'
      | 'slasher_nightmare'
      | 'nightmare_legion'
      | 'dbz_clash'
      | 'dbz_fusions'
      | 'one_piece_clash'
      | 'jjk_vs_csm'
      | 'opm_clash'
      | 'anime_allstars'
      | 'chaos'
      | 'ffa_brawl'
      | 'titan_raid'
      | 'champion_uprising'
      | 'monster_horde'
      | 'boss_monsters',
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

    if (preset === 'duel') {
      this.spawnFighter('ronin', 'crimson', mid - 200 * xScale, y, 1);
      this.spawnFighter('valkyrie', 'azure', mid + 200 * xScale, y, -1);
    } else if (preset === 'mk_clash') {
      this.spawnFighter('mk_scorpion', 'crimson', mid - 180 * xScale, y, 1);
      this.spawnFighter('mk_liukang', 'crimson', mid - 270 * xScale, y, 1);
      this.spawnFighter('mk_raiden', 'crimson', mid - 360 * xScale, y, 1);

      this.spawnFighter('mk_subzero', 'azure', mid + 180 * xScale, y, -1);
      this.spawnFighter('mk_kitana', 'azure', mid + 270 * xScale, y, -1);
      this.spawnFighter('mk_shaokahn', 'azure', mid + 365 * xScale, y, -1);
    } else if (preset === 'kombat_5v5') {
      this.spawnFighter('mk_scorpion', 'crimson', mid - 135 * xScale, y, 1);
      this.spawnFighter('mk_subzero', 'crimson', mid - 210 * xScale, y, 1);
      this.spawnFighter('mk_kenshi', 'crimson', mid - 285 * xScale, y, 1);
      this.spawnFighter('mk_johnnycage', 'crimson', mid - 360 * xScale, y, 1);
      this.spawnFighter('mk_fujin', 'crimson', mid - 430 * xScale, y, 1);

      this.spawnFighter('mk_shangtsung', 'azure', mid + 135 * xScale, y, -1);
      this.spawnFighter('mk_noobsaibot', 'azure', mid + 210 * xScale, y, -1);
      this.spawnFighter('mk_reptile', 'azure', mid + 285 * xScale, y, -1);
      this.spawnFighter('mk_sindel', 'azure', mid + 360 * xScale, y, -1);
      this.spawnFighter('mk_shinnok', 'azure', mid + 430 * xScale, y, -1);
    } else if (preset === 'slasher_nightmare') {
      this.spawnFighter('guest_jason', 'crimson', mid - 170 * xScale, y, 1);
      this.spawnFighter('mk_scorpion_hellspawn', 'crimson', mid - 285 * xScale, y, 1);
      this.spawnFighter('guest_freddy', 'amber', mid + 170 * xScale, y, -1);
      this.spawnFighter('mk_noobsaibot', 'amber', mid + 285 * xScale, y, -1);
    } else if (preset === 'clash') {
      this.spawnFighter('valkyrie', 'crimson', mid - 190 * xScale, y, 1);
      this.spawnFighter('ronin', 'crimson', mid - 270 * xScale, y, 1);
      this.spawnFighter('pyromancer', 'crimson', mid - 360 * xScale, y, 1);

      this.spawnFighter('samurai', 'azure', mid + 190 * xScale, y, -1);
      this.spawnFighter('frost_mage', 'azure', mid + 270 * xScale, y, -1);
      this.spawnFighter('sniper', 'azure', mid + 360 * xScale, y, -1);
    } else if (preset === 'chaos' || preset === 'ffa_brawl') {
      this.spawnFighter('barbarian', 'crimson', b.left + 130 * xScale, y, 1);
      this.spawnFighter('alchemist', 'crimson', b.left + 210 * xScale, y, 1);

      this.spawnFighter('paladin', 'azure', mid - 120 * xScale, y, 1);
      this.spawnFighter('sniper', 'azure', mid - 200 * xScale, y, 1);

      this.spawnFighter('vampire', 'emerald', mid + 120 * xScale, y, -1);
      this.spawnFighter('druid', 'emerald', mid + 200 * xScale, y, -1);

      this.spawnFighter('titan', 'amber', b.right - 130 * xScale, y, -1);
      this.spawnFighter('storm_caller', 'amber', b.right - 210 * xScale, y, -1);
    } else if (preset === 'titan_raid') {
      const boss = this.spawnFighter('titan', 'amber', mid + 220 * xScale, y - 30, -1);
      boss.maxHp = 1950;
      boss.hp = 1950;
      boss.displayHp = 1950;
      this.spawnFighter('paladin', 'crimson', mid - 160 * xScale, y, 1);
      this.spawnFighter('ronin', 'crimson', mid - 240 * xScale, y, 1);
      this.spawnFighter('monk', 'crimson', mid - 310 * xScale, y, 1);
      this.spawnFighter('pyromancer', 'crimson', mid - 380 * xScale, y, 1);
    } else if (preset === 'champion_uprising') {
      this.spawnFighter('gladiator', 'crimson', mid - 150 * xScale, y, 1);
      this.spawnFighter('assassin', 'crimson', mid - 225 * xScale, y, 1);
      this.spawnFighter('monk', 'crimson', mid - 300 * xScale, y, 1);
      this.spawnFighter('sniper', 'crimson', mid - 375 * xScale, y, 1);
      this.spawnFighter('executioner', 'azure', mid + 210 * xScale, y, -1);
    } else if (preset === 'monster_horde') {
      this.spawnFighter('paladin', 'azure', mid - 160 * xScale, y, 1);
      this.spawnFighter('samurai', 'azure', mid - 250 * xScale, y, 1);
      this.spawnFighter('frost_mage', 'azure', mid - 340 * xScale, y, 1);

      this.spawnFighter('orc_brute', 'emerald', mid + 140 * xScale, y, -1);
      this.spawnFighter('werewolf', 'emerald', mid + 220 * xScale, y, -1);
      this.spawnFighter('gargoyle', 'emerald', mid + 300 * xScale, y, -1);
      this.spawnFighter('harpy', 'emerald', mid + 375 * xScale, y, -1);
    } else if (preset === 'boss_monsters') {
      this.spawnFighter('hydra', 'emerald', mid - 260 * xScale, y - 20, 1);
      this.spawnFighter('frost_yeti', 'azure', mid - 140 * xScale, y - 10, 1);
      this.spawnFighter('abyss_demon', 'crimson', mid + 150 * xScale, y - 10, -1);
      this.spawnFighter('elder_golem', 'amber', mid + 270 * xScale, y - 20, -1);
    } else if (preset === 'nightmare_legion') {
      this.spawnFighter('nm_pale_butcher', 'crimson', mid - 135 * xScale, y, 1);
      this.spawnFighter('nm_hollow_king', 'crimson', mid - 215 * xScale, y, 1);
      this.spawnFighter('nm_crawl_mother', 'crimson', mid - 295 * xScale, y, 1);
      this.spawnFighter('nm_blood_countess', 'crimson', mid - 375 * xScale, y, 1);
      this.spawnFighter('nm_dread_leviathan', 'crimson', mid - 455 * xScale, y - 20, 1);

      this.spawnFighter('paladin', 'azure', mid + 135 * xScale, y, -1);
      this.spawnFighter('mk_raiden', 'azure', mid + 215 * xScale, y, -1);
      this.spawnFighter('mk_scorpion', 'azure', mid + 295 * xScale, y, -1);
      this.spawnFighter('valkyrie', 'azure', mid + 375 * xScale, y, -1);
      this.spawnFighter('titan', 'azure', mid + 455 * xScale, y - 20, -1);
    } else if (preset === 'dbz_clash') {
      this.spawnFighter('dbz_goku', 'crimson', mid - 135 * xScale, y, 1);
      this.spawnFighter('dbz_vegeta', 'crimson', mid - 215 * xScale, y, 1);
      this.spawnFighter('dbz_gohan', 'crimson', mid - 295 * xScale, y, 1);
      this.spawnFighter('dbz_piccolo', 'crimson', mid - 375 * xScale, y, 1);
      this.spawnFighter('dbz_trunks', 'crimson', mid - 450 * xScale, y, 1);

      this.spawnFighter('dbz_frieza', 'azure', mid + 140 * xScale, y, -1);
      this.spawnFighter('dbz_cell', 'azure', mid + 230 * xScale, y, -1);
      this.spawnFighter('dbz_buu', 'azure', mid + 325 * xScale, y, -1);
      this.spawnFighter('dbz_broly', 'azure', mid + 430 * xScale, y - 15, -1);
    } else if (preset === 'dbz_fusions') {
      this.spawnFighter('dbz_vegito', 'crimson', mid - 165 * xScale, y, 1);
      this.spawnFighter('dbz_gotenks', 'crimson', mid - 295 * xScale, y, 1);

      this.spawnFighter('dbz_gogeta', 'azure', mid + 165 * xScale, y, -1);
      this.spawnFighter('dbz_broly', 'azure', mid + 305 * xScale, y - 15, -1);
    } else if (preset === 'one_piece_clash') {
      this.spawnFighter('op_luffy', 'crimson', mid - 155 * xScale, y, 1);
      this.spawnFighter('op_zoro', 'crimson', mid - 255 * xScale, y, 1);
      this.spawnFighter('op_sanji', 'crimson', mid - 350 * xScale, y, 1);

      this.spawnFighter('op_kaido', 'azure', mid + 240 * xScale, y - 20, -1);
    } else if (preset === 'jjk_vs_csm') {
      this.spawnFighter('jjk_gojo', 'azure', mid - 140 * xScale, y, 1);
      this.spawnFighter('jjk_yuji', 'azure', mid - 230 * xScale, y, 1);
      this.spawnFighter('jjk_megumi', 'azure', mid - 315 * xScale, y, 1);
      this.spawnFighter('jjk_sukuna', 'azure', mid - 405 * xScale, y, 1);

      this.spawnFighter('csm_denji', 'crimson', mid + 140 * xScale, y, -1);
      this.spawnFighter('csm_power', 'crimson', mid + 230 * xScale, y, -1);
      this.spawnFighter('csm_aki', 'crimson', mid + 315 * xScale, y, -1);
      this.spawnFighter('csm_makima', 'crimson', mid + 405 * xScale, y, -1);
    } else if (preset === 'opm_clash') {
      this.spawnFighter('opm_saitama', 'crimson', mid - 160 * xScale, y, 1);
      this.spawnFighter('opm_genos', 'crimson', mid - 265 * xScale, y, 1);

      this.spawnFighter('opm_garou', 'azure', mid + 160 * xScale, y, -1);
      this.spawnFighter('opm_tatsumaki', 'azure', mid + 265 * xScale, y - 18, -1);
    } else if (preset === 'anime_allstars') {
      this.spawnFighter('op_luffy', 'crimson', mid - 145 * xScale, y, 1);
      this.spawnFighter('csm_denji', 'crimson', mid - 235 * xScale, y, 1);
      this.spawnFighter('jjk_gojo', 'crimson', mid - 325 * xScale, y, 1);
      this.spawnFighter('opm_saitama', 'crimson', mid - 415 * xScale, y, 1);

      this.spawnFighter('jjk_sukuna', 'azure', mid + 145 * xScale, y, -1);
      this.spawnFighter('opm_garou', 'azure', mid + 235 * xScale, y, -1);
      this.spawnFighter('csm_makima', 'azure', mid + 325 * xScale, y, -1);
      this.spawnFighter('op_kaido', 'azure', mid + 425 * xScale, y - 16, -1);
    }
    this.emitHud();
  }

  public clearArena() {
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
    if (f.evolutionXp >= 100) {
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
    f.maxHp = Math.max(20, Math.round(baseMax * nextHpMult));
    f.hp = Math.min(f.maxHp, f.hp + Math.round(f.maxHp * 0.32));
    f.displayHp = Math.max(f.displayHp, f.hp);
    f.invulnTimer = Math.max(f.invulnTimer, 0.42);
    f.squashX = 1.2;
    f.squashY = 0.82;

    const s = ARCHETYPES[f.archetypeId].scale * getFighterScaleMultiplier(f);
    const isDbz = !!ARCHETYPES[f.archetypeId].isDbz;
    if (isDbz) sound.playKiCharge();
    sound.playKrushingBlow();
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

    // Mission mode limits spawning to Crimson reinforcements
    if (this.activeMissionId !== null) {
      if (this.missionReinforcementsLeft > 0 && this.missionReinforcementArchetype) {
        const reinforce = this.spawnFighter(this.missionReinforcementArchetype, 'crimson', pt.x, pt.y);
        this.missionReinforcementsLeft -= 1;
        this.missionInitialCrimsonHp += reinforce.maxHp;
        this.wakeLoop();
        const rDef = ARCHETYPES[this.missionReinforcementArchetype];
        if (rDef.isMonster) sound.playMonsterRoar(rDef.tier !== 'basic');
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
      if (sDef.isMonster) sound.playMonsterRoar(sDef.tier !== 'basic');
      else sound.playSlash(false);
      this.emitHud();
      return;
    }

    // Spawn mode: spawn selected fighter cleanly without opening the inspector drawer
    this.spawnFighter(this.selectedArchetype, this.selectedTeam, pt.x, pt.y);
    this.wakeLoop();
    const spawnDef = ARCHETYPES[this.selectedArchetype];
    if (spawnDef.isMonster) {
      sound.playMonsterRoar(spawnDef.tier !== 'basic');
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

    // Hit flashes always decay in real time
    for (let i = 0; i < this.fighters.length; i++) {
      const f = this.fighters[i];
      if (f.hitFlashTimer > 0) {
        f.hitFlashTimer = Math.max(0, f.hitFlashTimer - realDt);
      }
    }

    // Hitstop freezes simulation physics briefly while keeping shake & flash crisp
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - realDt);
      return;
    }

    if (this.simPaused && this.phase === 'playing') {
      this.updateGrabbedOnly(realDt);
      this.updateVfx(realDt * 0.4);
      return;
    }

    const simDt = Math.min(0.05, realDt * this.timeScale * 0.94);
    const bounds = this.getBounds();

    // Update grabbed fighter tether
    this.updateGrabbedOnly(simDt);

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
      stepFighterPhysics(f, simDt, bounds, isGrabbed);
      // Floor-bounce dust puffs & impact sparks when tumbling ragdolls rebound off the deck
      if (
        f.action === 'ragdoll' &&
        prevVy > 260 &&
        f.vy < 0 &&
        f.y >= bounds.floorY - 8
      ) {
        this.spawnBurst(f.x, bounds.floorY - 3, '#cbd5e1', 7, 155, 'smoke');
        this.spawnBurst(f.x, bounds.floorY - 4, '#fde047', 4, 130, 'spark');
        this.spawnRing(f.x, bounds.floorY - 2, 34, '#e2e8f0', 0.2, 2.2);
      }
      // Wall-slam crush damage, blood spray, sparks & thud when violently launched into arena bounds
      if (
        f.action !== 'dead' &&
        (f.action === 'ragdoll' || f.staggerTimer > 0) &&
        Math.abs(prevVx) > 320 &&
        (f.x <= bounds.left + getFighterRadius(f) + 5 || f.x >= bounds.right - getFighterRadius(f) - 5)
      ) {
        const slamDmg = Math.min(22, Math.max(8, Math.round((Math.abs(prevVx) - 250) * 0.042)));
        f.hp = Math.max(1, f.hp - slamDmg);
        f.hitFlashTimer = Math.max(f.hitFlashTimer, 0.14);
        sound.playHit(true);
        this.spawnBurst(f.x, f.y - 12, '#cbd5e1', 10, 190, 'shard');
        this.spawnBurst(f.x, f.y - 12, '#fde047', 7, 220, 'spark');
        this.spawnStarburst(f.x, f.y - 14, 58, '#facc15', 8, 0.18);
        this.spawnRing(f.x, f.y - 12, 48, '#ef4444', 0.24, 3.5);
        if (this.goreEnabled) {
          this.spawnBloodSpray(f.x, f.y - 14, -Math.sign(prevVx || 1), 10, true, false);
        }
        this.spawnFloater(f.x, f.y - 52, `WALL SLAM! -${slamDmg}`, '#f87171', 1.05);
        this.trauma = Math.min(1, this.trauma + 0.26);
      }
    }

    // Soft mass-weighted body separation so fighters don't stack identically
    resolveFighterBodyCollisions(this.fighters, bounds);

    // Remove fully faded dead ragdolls
    this.fighters = this.fighters.filter((f) => !(f.action === 'dead' && f.deathFadeTimer <= 0));

    // Step Projectiles, Hazard Zones, VFX, & Speech Bubbles
    this.updateProjectiles(simDt, bounds);
    if (this.projectiles.length > 90) {
      this.projectiles.splice(0, this.projectiles.length - 90);
    }
    this.updateHazards(simDt, bounds);
    if (this.hazards.length > 45) {
      this.hazards.splice(0, this.hazards.length - 45);
    }
    this.updateVfx(simDt);
    this.updateSpeechBubbles(simDt);

    // Check Boss Battle Victory / Defeat
    if (this.phase === 'playing' && this.activeBossBattleId && this.bossBattleStarted) {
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
      f.deathFadeTimer -= dt;
      return;
    }

    if (f.basicCooldownTimer > 0) {
      const hasteMult = (f.statusEffects?.haste ?? 0) > 0 ? 1.45 : (f.statusEffects?.frostbite ?? 0) > 0 ? 0.65 : 1.0;
      f.basicCooldownTimer = Math.max(0, f.basicCooldownTimer - dt * hasteMult);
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
      if (f.archetypeId === 'sniper' || f.archetypeId === 'engineer' || f.archetypeId === 'mk_kano') {
        if (Math.random() < dt * 6) {
          this.spawnParticle(f.x + (Math.random() - 0.5) * 12, f.y - 18, (Math.random() - 0.5) * 80, -50, '#ef4444', 2.4, 0.25, 'spark');
        }
        if (hpRatio < 0.28 && Math.random() < dt * 5) {
          this.spawnParticle(f.x, f.y - 24, (Math.random() - 0.5) * 20, -45, 'rgba(100,116,139,0.5)', 4.5, 0.45, 'smoke');
        }
      } else if (f.archetypeId === 'pyromancer' || f.archetypeId === 'titan' || f.archetypeId === 'magma_elemental' || f.archetypeId === 'mk_scorpion_hellspawn') {
        if (Math.random() < dt * 6) {
          this.spawnParticle(f.x + (Math.random() - 0.5) * 14, f.y - 16, (Math.random() - 0.5) * 40, -55, '#fb923c', 2.8, 0.35, 'ember');
        }
      } else if (f.archetypeId === 'frost_mage' || f.archetypeId === 'frost_yeti' || f.archetypeId === 'mk_subzero') {
        if (Math.random() < dt * 5) {
          this.spawnParticle(f.x + (Math.random() - 0.5) * 14, f.y - 16, (Math.random() - 0.5) * 50, 20, '#bae6fd', 2.6, 0.35, 'shard');
        }
      } else if (f.archetypeId === 'mk_reptile') {
        if (Math.random() < dt * 5) {
          this.spawnParticle(f.x + (Math.random() - 0.5) * 12, f.y - 14, (Math.random() - 0.5) * 30, 15, '#4ade80', 2.5, 0.45, 'ember');
        }
      } else if (this.goreEnabled && Math.random() < dt * 4.5) {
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

    // Record additive weapon swing trail ribbon during active swings
    if (f.action === 'basic_active' || f.action === 'special_active') {
      const hand = f.nodes[NODE_HAND_R] ?? f.nodes[NODE_HEAD];
      const spColor = f.activeSpecialIndex >= 0 ? effectiveSpecials[f.activeSpecialIndex]?.accentColor ?? evoGlow : evoGlow;
      f.weaponTrail.push({ x: hand.x + f.facing * 10 * effScale, y: hand.y - 6 * effScale, color: spColor });
      if (f.weaponTrail.length > 7) f.weaponTrail.shift();
    } else if (f.weaponTrail.length > 0) {
      f.weaponTrail.length = 0;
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
      this.krushingActiveIds.delete(f.id);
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
        const comboIdx = f.comboStep % def.basicCombo.length;
        const stepDef = def.basicCombo[comboIdx];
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
          f.vx = f.facing * Math.min(270, 125 + comboIdx * 36);
        }

        const arcRadius =
          (def.basicRange + (stepDef.rangeBonus ?? 0)) *
          (stepDef.animStyle === 'slam' || stepDef.animStyle === 'uppercut' || stepDef.animStyle === 'spin' ? 0.96 : 0.78);
        const arcStyle =
          stepDef.animStyle === 'shot' || stepDef.animStyle === 'burst'
            ? undefined
            : stepDef.animStyle === 'bite'
              ? 'claw'
              : stepDef.animStyle;
        if (arcStyle) {
          this.spawnSlashArc(
            f.x + f.facing * (arcStyle === 'thrust' ? 32 : 24) * def.scale,
            f.y - (arcStyle === 'uppercut' ? 25 : arcStyle === 'slam' ? 14 : 18) * def.scale,
            arcRadius,
            comboIdx >= 2 ? def.glowColor : def.primaryColor,
            f.facing,
            arcStyle,
            comboIdx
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
        const inCombo = f.comboWindowTimer > 0 && f.comboStep > 0;
        f.actionDuration = inCombo ? 0.25 : 0.36;
        f.basicCooldownTimer = inCombo ? Math.max(0.76, def.basicCooldown * 0.74) : def.basicCooldown;
      }
      return;
    }

    if (f.action === 'special_windup') {
      f.actionTimer += dt;
      const sp = effectiveSpecials[f.activeSpecialIndex];
      if (!sp) {
        f.action = 'idle';
        this.krushingActiveIds.delete(f.id);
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
        this.krushingActiveIds.delete(f.id);
        this.specialChargeBoost.delete(f.id);
        return;
      }
      this.onSpecialTick(f, sp, dt);
      if (f.actionTimer >= f.actionDuration) {
        f.action = 'recovery';
        f.actionTimer = 0;
        f.actionDuration = sp.recoveryTime;
        f.specialCooldowns[f.activeSpecialIndex] = sp.cooldown;
        f.specialGlobalCooldown = 2.6 + Math.random() * 1.1;
        f.activeSpecialIndex = -1;
        this.krushingActiveIds.delete(f.id);
        this.specialChargeBoost.delete(f.id);
      }
      return;
    }

    if (f.action === 'recovery') {
      f.actionTimer += dt;
      if (f.actionTimer >= f.actionDuration) {
        f.action = 'idle';
      }
      return;
    }

    // AI Decision for idle / advance / retreat / evade / block / beg (supports Team & FFA modes)
    const cmd = decideFighterAi(
      f,
      this.fighters,
      bounds.right - bounds.left,
      Math.random,
      this.ffaMode,
      this.projectiles,
      this.hazards
    );
    f.facing = cmd.newFacing;

    if (cmd.wantEvade) {
      f.action = 'evade';
      f.actionTimer = 0;
      f.actionDuration = 0.24;
      f.evadeCooldown = 1.65;
      f.invulnTimer = 0.24;
      f.vx = cmd.evadeDir * Math.max(430, def.moveSpeed * 2.15);
      sound.playEvade();
      this.spawnAfterimage(f, def.glowColor);
      this.spawnBurst(f.x, bounds.floorY - 4, '#bae6fd', 6, 120, 'smoke');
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

    // Bounded flight steering for DBZ warriors & natural flyers
    if (def.canFly && cmd.wantFly && f.flightEnergy > 14 && f.rootTimer <= 0) {
      if (!f.isFlying) {
        f.isFlying = true;
        if (f.grounded) {
          f.vy = -265;
          f.grounded = false;
          this.spawnBurst(f.x, bounds.floorY - 4, evoGlow, 7, 115, 'ember');
        }
      }
      const flyTarget = findNearestEnemy(f, this.fighters, this.ffaMode);
      const desiredY = flyTarget
        ? Math.max(bounds.top + 86 * effScale, Math.min(bounds.floorY - 96 * effScale, flyTarget.y - 26))
        : bounds.floorY - 125 * effScale;
      const dyAir = desiredY - f.y;
      f.vy += Math.max(-420, Math.min(420, dyAir * 4.5)) * dt;
      if (Math.random() < dt * 10) {
        this.spawnParticle(f.x + (Math.random() - 0.5) * 16, f.y + 18 * effScale, 0, 55, evoGlow, 2.8, 0.25, 'ember');
      }
    } else if (f.isFlying && (!cmd.wantFly || f.flightEnergy <= 1)) {
      f.isFlying = false;
    }

    // Active Ki / Aura Charging (strictly Dragon Ball fighters)
    if (def.isDbz && cmd.wantCharge && f.rootTimer <= 0) {
      const wasCharging = f.action === 'charge';
      f.action = 'charge';
      f.vx *= 0.65;
      f.chargePower = Math.min(100, f.chargePower + 46 * dt);
      f.superMeter = Math.min(100, f.superMeter + 22 * dt);
      if (def.canFly) {
        f.flightEnergy = Math.min(100, f.flightEnergy + 28 * dt);
      }
      f.specialGlobalCooldown = Math.max(0, f.specialGlobalCooldown - 0.65 * dt);
      for (let k = 0; k < f.specialCooldowns.length; k++) {
        if (f.specialCooldowns[k] > 0) {
          f.specialCooldowns[k] = Math.max(0, f.specialCooldowns[k] - 0.6 * dt);
        }
      }
      if (!wasCharging) {
        sound.playKiCharge();
        this.spawnRing(f.x, f.y - 16 * effScale, 52, evoGlow, 0.28, 3);
      }
      if (Math.random() < dt * 24) {
        this.spawnParticle(
          f.x + (Math.random() - 0.5) * 34 * effScale,
          f.y + 10 * effScale,
          (Math.random() - 0.5) * 28,
          -100 - Math.random() * 85,
          evoGlow,
          3.4,
          0.34,
          'ember'
        );
      }
      if (Math.random() < dt * 5) {
        this.spawnRing(f.x, f.y + 12 * effScale, 46 * effScale, evoGlow, 0.24, 2.5);
      }
      return;
    } else if (f.action === 'charge') {
      f.action = 'idle';
    }

    if (cmd.triggerSpecialIndex >= 0) {
      if (f.comboWindowTimer > 0 && f.comboCount >= 1) {
        f.comboCount += 1;
        f.comboDisplayTimer = 1.65;
        f.comboWindowTimer = 1.05;
      }
      this.startSpecial(f, cmd.triggerSpecialIndex);
      return;
    }

    if (cmd.triggerBasic) {
      f.action = 'basic_windup';
      f.actionTimer = 0;
      const hasteWindup = (f.statusEffects?.haste ?? 0) > 0 ? 0.78 : (f.statusEffects?.frostbite ?? 0) > 0 ? 1.32 : 1.0;
      f.actionDuration = def.basicWindup * (f.comboStep > 0 ? 0.78 : 1) * hasteWindup;
      f.squashX = 1.1;
      f.squashY = 0.9;
      return;
    }

    if (cmd.moveDir !== 0 && f.rootTimer <= 0) {
      const slowMult =
        (f.slowTimer > 0 || (f.statusEffects?.frostbite ?? 0) > 0 || (f.statusEffects?.shadow_bind ?? 0) > 0 ? 0.55 : 1.0) *
        ((f.statusEffects?.cripple ?? 0) > 0 ? 0.5 : 1.0);
      const hasteMult = (f.statusEffects?.haste ?? 0) > 0 ? 1.35 : 1.0;
      const limpMult = f.hp / f.maxHp < 0.25 && f.archetypeId !== 'berserker' && f.archetypeId !== 'barbarian' && f.archetypeId !== 'guest_jason' ? 0.84 : 1.0;
      const speedMult = (cmd.wantRetreat || f.fearTimer > 0 ? 1.12 : 1.0) * slowMult * hasteMult * limpMult * getFighterSpeedMultiplier(f);
      f.vx = cmd.moveDir * def.moveSpeed * speedMult;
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
      f.jumpCooldown = 2.0 + Math.random() * 0.8;
      f.grounded = false;
      f.squashX = 0.85;
      f.squashY = 1.18;
      this.spawnBurst(f.x, bounds.floorY - 4, '#94a3b8', 5, 80, 'smoke');
    }
  }

  private startSpecial(f: Fighter, index: number) {
    const def = ARCHETYPES[f.archetypeId];
    const effective = getFighterEffectiveSpecials(f);
    const sp = effective[index];
    if (!sp) return;
    while (f.specialCooldowns.length < effective.length) {
      f.specialCooldowns.push(0);
    }
    const effScale = def.scale * getFighterScaleMultiplier(f);
    f.action = 'special_windup';
    f.actionTimer = 0;
    f.actionDuration = sp.windupTime;
    f.activeSpecialIndex = index;
    f.specialDidTrigger = false;
    f.squashX = 1.16;
    f.squashY = 0.84;

    if (def.isDbz && f.chargePower > 8) {
      const boost = 1 + (f.chargePower / 100) * 0.38;
      this.specialChargeBoost.set(f.id, boost);
      if (f.chargePower >= 65) {
        this.spawnBloom(f.x, f.y - 22 * effScale, 120, def.glowColor, 0.28, 0.85);
        this.spawnFloater(f.x, f.y - 112 * effScale, 'OVERCHARGED!', def.glowColor, 1.12);
      }
      f.chargePower = 0;
    } else {
      f.chargePower = 0;
      this.specialChargeBoost.delete(f.id);
    }

    if (f.superMeter >= 100 && sp.damage >= 18) {
      f.superMeter = 0;
      this.krushingActiveIds.add(f.id);
      sound.playKrushingBlow();
      this.spawnBloom(f.x, f.y - 24 * effScale, 135, '#fbbf24', 0.32, 0.9);
      this.spawnFloater(f.x, f.y - 98 * effScale, 'KRUSHING BLOW!', '#fbbf24', 1.25);
      if (Math.random() < 0.72) this.speakLine(f, 'taunt', true);
    } else {
      this.krushingActiveIds.delete(f.id);
    }

    if (def.isMonster && Math.random() < 0.65) {
      sound.playMonsterRoar(def.tier !== 'basic');
    } else if (def.isDbz) {
      sound.playKiCharge();
      this.spawnBurst(f.x, f.y - 18, sp.accentColor, 10, 170, 'spark');
    }
    if (sp.style !== 'mk_spear_pull') {
      this.spawnFloater(f.x, f.y - 78 * effScale, sp.name, sp.accentColor, 0.95);
    }
    this.spawnRing(f.x, f.y - 16, 38, sp.accentColor, 0.24, 2.5);
  }

  private executeBasicStrike(f: Fighter) {
    const def = ARCHETYPES[f.archetypeId];
    const target = findNearestEnemy(f, this.fighters, this.ffaMode);
    const comboIdx = f.comboStep % def.basicCombo.length;
    const stepDef = def.basicCombo[comboIdx];
    const strikeDamage = Math.max(2, Math.round(def.basicDamage * stepDef.damageMult));

    // Blind miss chance (45%)
    if ((f.statusEffects?.blind ?? 0) > 0 && Math.random() < 0.45) {
      this.spawnFloater(f.x, f.y - 58 * def.scale, 'MISS!', '#cbd5e1', 0.95);
      return;
    }

    // Ranged basic attacks
    if (def.rangedBasicKind) {
      const tx = target ? target.x : f.x + f.facing * 360;
      const ty = target ? target.y - 16 : f.y - 20;
      const angle = Math.atan2(ty - (f.y - 20), tx - f.x);
      const speedMap: Record<string, number> = {
        scatter: 900,
        rifle_round: 980,
        bullet: 900,
        bolt: 760,
        arrow: 660,
        wind_bolt: 760,
        ice_lance: 620,
        fireball: 520,
        soul_skull: 540,
        spark_orb: 500,
        purple_orb: 520,
        green_orb: 530,
        shadow_ball: 510,
        force_ball: 500,
        acid_orb: 480,
        acid_flask: 460,
        sand_grenade: 470,
        soul_wisp: 380,
        pebble: 540,
        slime_glob: 450,
        venom_glob: 530,
        web_net: 580,
        spore_pod: 430,
        eyebeam_bolt: 760,
        boulder: 510,
        feather_dart: 720,
        razor_glaive: 660,
        spirit_slash: 700,
        gum_fist: 840,
        sword_slash_arc: 740,
        fire_kick: 700,
        baku_blast: 640,
        chainsaw_disc: 680,
        blood_spear: 760,
        control_spear: 820,
        cursing_fox: 720,
        shockwave_fist: 860,
        incinerate_bolt: 760,
        psychic_debris: 620,
        cosmic_gamma: 720,
        hollow_purple: 640,
        dismantle_slash: 880,
        black_flash_orb: 780,
        nue_bolt: 760,
      };
      const spd = speedMap[def.rangedBasicKind] ?? 540;
      const lobbed =
        def.rangedBasicKind === 'acid_flask' ||
        def.rangedBasicKind === 'sand_grenade' ||
        def.rangedBasicKind === 'slime_glob' ||
        def.rangedBasicKind === 'spore_pod' ||
        def.rangedBasicKind === 'boulder';
      this.spawnProjectile(
        f,
        f.x + f.facing * 24,
        f.y - 22,
        Math.cos(angle) * spd,
        Math.sin(angle) * spd - (lobbed ? 110 : 0),
        def.rangedBasicKind === 'boulder' ? 13 : def.rangedBasicKind === 'fireball' || def.rangedBasicKind === 'soul_skull' ? 10 : 7,
        strikeDamage,
        stepDef.knockbackX || def.basicKnockback,
        stepDef.knockbackY ?? -100,
        stepDef.ragdollForce ?? 0.05,
        def.glowColor,
        def.rangedBasicKind,
        def.rangedBasicKind === 'soul_wisp',
        def.rangedBasicKind === 'rifle_round' || def.rangedBasicKind === 'spirit_slash',
        {
          gravity: lobbed ? 580 : def.rangedBasicKind === 'arrow' || def.rangedBasicKind === 'pebble' ? 140 : 0,
          applySlow: f.archetypeId === 'frost_mage',
          applyPoison: f.archetypeId === 'alchemist',
          status: stepDef.status,
          statusDuration: stepDef.statusDuration,
        }
      );
      f.comboStep = (f.comboStep + 1) % def.basicCombo.length;
      f.comboWindowTimer = 1.45;
      return;
    }

    // Melee basic combo strike + Weapon Clash check!
    const effRange = def.basicRange + (stepDef.rangeBonus ?? 0);
    let hitLanded = false;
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
          this.hitstopTimer = Math.max(this.hitstopTimer, 0.06);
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
        const res = this.applyHitWithEffects(
          f,
          other,
          strikeDamage,
          stepDef.knockbackX || def.basicKnockback,
          stepDef.knockbackY ?? -130,
          stepDef.ragdollForce ?? 0.1,
          f.x,
          false,
          strikeColor,
          stepDef.status,
          stepDef.statusDuration
        );
        if (res.finalDamage > 0 && !res.parried) {
          hitLanded = true;
          if (f.evolutionStage > 0 && strikeEvo) {
            this.spawnRing(other.x, other.y - 18, 28 + f.evolutionStage * 12, strikeEvo.auraColor, 0.22, 2 + f.evolutionStage * 0.6);
            this.spawnBurst(other.x, other.y - 18, strikeEvo.auraColor, 4 + f.evolutionStage * 3, 210, 'spark');
          }
        }
      }
    }

    // Always cycle to next combo variation so basic attacks stay varied across every swing!
    f.comboStep = (f.comboStep + 1) % def.basicCombo.length;
    f.comboWindowTimer = 1.45;
    if (hitLanded) {
      f.comboCount += 1;
      f.comboDisplayTimer = 1.65;
    }
  }

  private onSpecialStart(f: Fighter, sp: SpecialAttackDef) {
    const target = findNearestEnemy(f, this.fighters, this.ffaMode);
    const dir = target ? (target.x >= f.x ? 1 : -1) : f.facing;
    f.facing = dir;

    switch (sp.style) {
      case 'dash_slash': {
        sound.playSlash(true);
        this.spawnAfterimage(f, sp.accentColor);
        this.spawnBloom(f.x, f.y - 18, 95, sp.accentColor, 0.22, 0.75);
        f.vx = dir * 920;
        f.invulnTimer = 0.2;
        this.spawnSlashArc(f.x + dir * 32, f.y - 18, 65, sp.accentColor, dir);
        break;
      }
      case 'crescent_wave': {
        sound.playSlash(true);
        this.spawnProjectile(f, f.x + dir * 24, f.y - 18, dir * 640, 0, 22, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, sp.accentColor, 'crescent', false, true);
        break;
      }
      case 'launcher_slam': {
        sound.playSlash(true);
        f.vy = -440;
        f.vx = dir * 210;
        f.grounded = false;
        this.spawnSlashArc(f.x + dir * 26, f.y - 22, 72, sp.accentColor, dir);
        break;
      }
      case 'shield_charge': {
        sound.playSlash(true);
        this.spawnAfterimage(f, sp.accentColor);
        f.vx = dir * 690;
        this.spawnRing(f.x, f.y - 14, 48, sp.accentColor, 0.25, 3);
        break;
      }
      case 'sun_slam': {
        f.vy = -510;
        f.vx = dir * 230;
        f.grounded = false;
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
          x: f.x + dir * 40,
          y: b.floorY,
          radius: 90,
          delay: 0.25,
          maxDelay: 0.25,
          duration: 7.0,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'arc_mine',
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
      case 'shuriken_fan': {
        sound.playSlash(false);
        const base = target ? Math.atan2(target.y - 18 - (f.y - 20), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        [-0.32, -0.16, 0, 0.16, 0.32].forEach((offset) => {
          const a = base + offset;
          this.spawnProjectile(f, f.x + dir * 18, f.y - 20, Math.cos(a) * 650, Math.sin(a) * 650, 9, sp.damage, sp.knockbackX, sp.knockbackY, 0, sp.accentColor, 'shuriken', false, false);
        });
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
      case 'execution_dive': {
        sound.playSlash(true);
        f.vy = -460;
        f.vx = dir * 320;
        f.grounded = false;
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
      case 'tornado_kick': {
        sound.playSlash(true);
        f.vy = -370;
        f.vx = dir * 260;
        f.grounded = false;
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
      case 'pitchfork_lunge':
      case 'blood_frenzy': {
        sound.playSlash(true);
        this.spawnAfterimage(f, sp.accentColor);
        f.vx = dir * (sp.style === 'blood_frenzy' ? 760 : 540);
        this.spawnSlashArc(f.x + dir * 28, f.y - 18, 56, sp.accentColor, dir);
        if (sp.style === 'pitchfork_lunge') {
          this.spawnBurst(f.x + dir * 16, f.y - 12, '#eab308', 8, 160, 'shard');
        } else {
          this.spawnBloom(f.x, f.y - 18, 95, '#ef4444', 0.25, 0.8);
          this.spawnBurst(f.x, f.y - 18, '#fb7185', 14, 210, 'ember');
        }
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
      case 'pocket_sand':
      case 'smoke_bomb': {
        sound.playExplosion();
        this.spawnBurst(f.x + dir * 24, f.y - 20, sp.accentColor, 20, 230, 'smoke');
        this.spawnRing(f.x, f.y - 16, 110, sp.accentColor, 0.3, 3);
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) < 120) {
            other.slowTimer = 2.0;
            this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, false, sp.accentColor);
          }
        }
        f.vx = -dir * 320;
        f.vy = -260;
        f.grounded = false;
        break;
      }
      case 'arrow_volley': {
        sound.playSlash(false);
        const base = target ? Math.atan2(target.y - 16 - (f.y - 22), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        [-0.18, 0, 0.18].forEach((offset) => {
          const a = base + offset;
          this.spawnProjectile(f, f.x + dir * 20, f.y - 22, Math.cos(a) * 680, Math.sin(a) * 680, 7, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, sp.accentColor, 'arrow', false, false, { gravity: 120 });
        });
        break;
      }
      case 'piercing_arrow':
      case 'heavy_bolt': {
        sound.playSlash(true);
        const angle = target ? Math.atan2(target.y - 16 - (f.y - 22), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        this.spawnProjectile(f, f.x + dir * 22, f.y - 22, Math.cos(angle) * 860, Math.sin(angle) * 860, 9, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, sp.accentColor, sp.style === 'heavy_bolt' ? 'bolt' : 'arrow', false, true);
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
      case 'acid_flask': {
        sound.playSlash(false);
        const base = target ? Math.atan2(target.y - 16 - (f.y - 22), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        [-0.2, 0, 0.2].forEach((offset) => {
          const a = base + offset;
          this.spawnProjectile(f, f.x + dir * 20, f.y - 22, Math.cos(a) * 480, Math.sin(a) * 480 - 130, 9, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, sp.accentColor, 'acid_flask', false, false, { gravity: 640, applyPoison: true });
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
          this.spawnProjectile(f, f.x + dir * 16, f.y - 22, Math.cos(a) * 370, Math.sin(a) * 370, 9, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, sp.accentColor, 'soul_wisp', true, false);
        });
        break;
      }
      case 'guillotine_chop':
      case 'club_bonk': {
        sound.playHit(true);
        const reach = sp.style === 'guillotine_chop' ? 145 : 95;
        this.spawnSlashArc(f.x + dir * 28, f.y - 22, reach * 0.75, sp.accentColor, dir);
        if (sp.style === 'guillotine_chop') {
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
      case 'spark_bolt': {
        sound.playZap();
        const base = target ? Math.atan2(target.y - 16 - (f.y - 20), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        [-0.14, 0.14].forEach((offset) => {
          const a = base + offset;
          this.spawnProjectile(f, f.x + dir * 18, f.y - 20, Math.cos(a) * 520, Math.sin(a) * 520, 8, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, sp.accentColor, 'spark_orb', false, false, { status: sp.status, statusDuration: sp.statusDuration });
        });
        break;
      }
      case 'slime_splash':
      case 'spore_burst': {
        sound.playPoison();
        const isSpore = sp.style === 'spore_burst';
        this.spawnBloom(f.x, f.y - 14, 125, sp.accentColor, 0.28, 0.78);
        this.spawnRing(f.x, f.y - 12, sp.rangeMax, sp.accentColor, 0.35, 4.5);
        this.spawnBurst(f.x, f.y - 16, sp.accentColor, 18, 220, 'ember');
        const b = this.getBounds();
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: f.x,
          y: b.floorY,
          radius: isSpore ? 105 : 88,
          delay: 0,
          maxDelay: 0.01,
          duration: 3.4,
          damage: 6,
          knockbackY: -40,
          ragdollForce: 0,
          color: sp.accentColor,
          kind: isSpore ? 'spore_cloud' : 'acid_pool',
          triggered: true,
          hitIds: new Set(),
          status: sp.status ?? (isSpore ? 'daze' : 'poison'),
          statusDuration: sp.statusDuration ?? 2.4,
        });
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) < sp.rangeMax) {
            this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, false, sp.accentColor, sp.status, sp.statusDuration);
          }
        }
        break;
      }
      case 'goblin_rush':
      case 'pounce_maul': {
        sound.playMonsterRoar(sp.style === 'pounce_maul');
        this.spawnAfterimage(f, sp.accentColor);
        f.vx = dir * (sp.style === 'pounce_maul' ? 760 : 620);
        f.vy = -210;
        f.grounded = false;
        this.spawnSlashArc(f.x + dir * 24, f.y - 16, 60, sp.accentColor, dir);
        break;
      }
      case 'venom_spit':
      case 'web_shot':
      case 'hydra_barrage': {
        const isWeb = sp.style === 'web_shot';
        if (isWeb) sound.playBowShot();
        else sound.playPoison();
        const base = target ? Math.atan2(target.y - 16 - (f.y - 22), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        const offsets = sp.style === 'hydra_barrage' ? [-0.26, -0.09, 0.09, 0.26] : [-0.14, 0.14];
        const kind: Projectile['kind'] = isWeb ? 'web_net' : sp.style === 'hydra_barrage' ? 'fireball' : 'venom_glob';
        offsets.forEach((offset) => {
          const a = base + offset;
          this.spawnProjectile(
            f,
            f.x + dir * 22,
            f.y - 22,
            Math.cos(a) * 560,
            Math.sin(a) * 560,
            sp.style === 'hydra_barrage' ? 12 : 9,
            sp.damage,
            sp.knockbackX,
            sp.knockbackY,
            sp.ragdollForce,
            sp.accentColor,
            kind,
            false,
            false,
            { status: sp.status, statusDuration: sp.statusDuration }
          );
        });
        break;
      }
      case 'eyebeam':
      case 'stone_gaze': {
        sound.playRailgun();
        this.spawnBloom(f.x + dir * 18, f.y - 24, 115, sp.accentColor, 0.24, 0.85);
        const angle = target ? Math.atan2(target.y - 16 - (f.y - 24), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        const endX = f.x + Math.cos(angle) * sp.rangeMax;
        const endY = f.y - 24 + Math.sin(angle) * sp.rangeMax;
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: f.x + dir * 18,
          y: f.y - 24,
          endX,
          endY,
          radius: 22,
          delay: 0,
          maxDelay: 0.01,
          duration: 0.24,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'beam_line',
          triggered: true,
          hitIds: new Set(),
          status: sp.status,
          statusDuration: sp.statusDuration,
        });
        this.checkBeamHits(f, f.x, f.y - 24, endX, endY, sp, !!sp.unblockable);
        break;
      }
      case 'wing_gust':
      case 'fear_howl': {
        sound.playMonsterRoar(true);
        this.trauma = Math.min(1, this.trauma + 0.35);
        this.spawnBloom(f.x, f.y - 18, sp.rangeMax, sp.accentColor, 0.3, 0.85);
        this.spawnRing(f.x, f.y - 18, sp.rangeMax * 1.15, sp.accentColor, 0.38, 6);
        this.spawnBurst(f.x, f.y - 18, sp.accentColor, 20, 320, 'spark');
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) < sp.rangeMax) {
            this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, !!sp.unblockable, sp.accentColor, sp.status, sp.statusDuration);
          }
        }
        break;
      }
      case 'dragon_fire':
      case 'ice_breath': {
        sound.playMagicCast(sp.style === 'ice_breath' ? 'ice' : 'fire');
        this.spawnBloom(f.x + dir * 24, f.y - 22, 110, sp.accentColor, 0.3, 0.8);
        break;
      }
      case 'kraken_crush':
      case 'rock_slam': {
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
      case 'mk_spear_pull': {
        sound.playSlash(true);
        const sc = ARCHETYPES[f.archetypeId].scale;
        this.spawnFloater(f.x, f.y - 84 * sc, 'GET OVER HERE!', '#f59e0b', 1.15);
        const angle = target ? Math.atan2(target.y - 16 - (f.y - 20), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        this.spawnProjectile(
          f,
          f.x + dir * 20,
          f.y - 20,
          Math.cos(angle) * 840,
          Math.sin(angle) * 840,
          12,
          sp.damage,
          sp.knockbackX,
          sp.knockbackY,
          sp.ragdollForce,
          sp.accentColor,
          'hook_chain',
          false,
          false,
          { status: sp.status ?? 'stun', statusDuration: sp.statusDuration ?? 1.3 }
        );
        break;
      }
      case 'mk_ice_ball': {
        sound.playMagicCast('ice');
        const angle = target ? Math.atan2(target.y - 16 - (f.y - 22), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        this.spawnBloom(f.x + dir * 18, f.y - 22, 75, '#38bdf8', 0.2, 0.72);
        this.spawnProjectile(
          f,
          f.x + dir * 22,
          f.y - 22,
          Math.cos(angle) * 580,
          Math.sin(angle) * 580,
          14,
          sp.damage,
          sp.knockbackX,
          sp.knockbackY,
          sp.ragdollForce,
          sp.accentColor,
          'ice_ball',
          false,
          false,
          { status: sp.status ?? 'freeze', statusDuration: sp.statusDuration ?? 2.6, applySlow: true }
        );
        break;
      }
      case 'mk_ice_slide': {
        sound.playMagicCast('ice');
        this.spawnAfterimage(f, sp.accentColor);
        f.vx = dir * 740;
        const b = this.getBounds();
        this.spawnBurst(f.x, b.floorY - 6, '#bae6fd', 12, 190, 'shard');
        break;
      }
      case 'mk_electric_fly': {
        sound.playZap();
        this.spawnAfterimage(f, sp.accentColor);
        this.spawnBloom(f.x, f.y - 18, 100, sp.accentColor, 0.22, 0.8);
        f.vx = dir * 840;
        f.invulnTimer = 0.24;
        break;
      }
      case 'mk_bicycle_kick': {
        sound.playSlash(true);
        f.vx = dir * 290;
        f.vy = -125;
        f.grounded = false;
        this.spawnSlashArc(f.x + dir * 24, f.y - 18, 54, sp.accentColor, dir);
        break;
      }
      case 'mk_dragon_kick': {
        sound.playMagicCast('fire');
        this.spawnAfterimage(f, sp.accentColor);
        this.spawnBloom(f.x, f.y - 18, 95, '#fb923c', 0.22, 0.8);
        f.vx = dir * 780;
        break;
      }
      case 'mk_fan_toss': {
        sound.playSlash(true);
        const base = target ? Math.atan2(target.y - 16 - (f.y - 22), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        [-0.08, 0.08].forEach((offset) => {
          const a = base + offset;
          this.spawnProjectile(
            f,
            f.x + dir * 20,
            f.y - 22,
            Math.cos(a) * 660,
            Math.sin(a) * 660,
            12,
            sp.damage,
            sp.knockbackX,
            sp.knockbackY,
            sp.ragdollForce,
            sp.accentColor,
            'steel_fan',
            false,
            true,
            { status: sp.status ?? 'bleed', statusDuration: sp.statusDuration ?? 3.2 }
          );
        });
        break;
      }
      case 'mk_fan_lift': {
        sound.playMagicCast('arcane');
        this.spawnBloom(f.x, f.y - 20, 150, sp.accentColor, 0.3, 0.82);
        this.spawnRing(f.x, f.y - 16, sp.rangeMax, sp.accentColor, 0.36, 5.5);
        this.spawnBurst(f.x, f.y - 18, '#bfdbfe', 20, 310, 'spark');
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) < sp.rangeMax) {
            this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, !!sp.unblockable, sp.accentColor, sp.status ?? 'daze', sp.statusDuration ?? 2.4);
          }
        }
        break;
      }
      case 'mk_shao_charge': {
        sound.playHit(true);
        this.spawnAfterimage(f, '#22c55e');
        this.spawnBloom(f.x, f.y - 18, 110, '#22c55e', 0.24, 0.85);
        f.vx = dir * 780;
        f.invulnTimer = 0.2;
        break;
      }
      case 'mk_wrath_throw': {
        sound.playHit(true);
        const angle = target ? Math.atan2(target.y - 16 - (f.y - 24), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        this.spawnProjectile(
          f,
          f.x + dir * 24,
          f.y - 24,
          Math.cos(angle) * 640,
          Math.sin(angle) * 640,
          17,
          sp.damage,
          sp.knockbackX,
          sp.knockbackY,
          sp.ragdollForce,
          sp.accentColor,
          'wrath_hammer',
          false,
          false,
          { status: sp.status ?? 'stun', statusDuration: sp.statusDuration ?? 2.2 }
        );
        break;
      }
      // ==================== 14 NEW MK & HORROR SIGNATURE SPECIALS ====================
      case 'mk_soul_steal': {
        sound.playMagicCast('arcane');
        const victim = target && Math.hypot(target.x - f.x, target.y - f.y) < sp.rangeMax ? target : null;
        if (victim) {
          this.spawnLightning(victim.x, victim.y - 22, f.x, f.y - 22, '#34d399', 4);
          this.spawnBloom(victim.x, victim.y - 20, 110, '#34d399', 0.28, 0.85);
          const res = this.applyHitWithEffects(f, victim, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, !!sp.unblockable, sp.accentColor, sp.status ?? 'soul_drain', sp.statusDuration ?? 3.5);
          const heal = Math.max(12, Math.round(res.finalDamage * 0.65));
          f.hp = Math.min(f.maxHp, f.hp + heal);
          this.spawnFloater(f.x, f.y - 54, `+${heal}`, '#34d399', 1.15);
        } else {
          this.spawnRing(f.x, f.y - 18, 95, '#34d399', 0.3, 4);
        }
        break;
      }
      case 'mk_skull_volley': {
        sound.playMagicCast('fire');
        const base = target ? Math.atan2(target.y - 16 - (f.y - 24), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        [-0.18, 0, 0.18].forEach((offset) => {
          const a = base + offset;
          this.spawnProjectile(f, f.x + dir * 24, f.y - 24, Math.cos(a) * 560, Math.sin(a) * 560, 13, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, sp.accentColor, 'soul_skull', false, false, { status: sp.status ?? 'hellfire', statusDuration: sp.statusDuration ?? 2.8 });
        });
        break;
      }
      case 'mk_ground_eruption':
      case 'mk_hellfire_summon': {
        sound.playExplosion();
        const tx = target ? target.x : f.x + dir * 210;
        const b = this.getBounds();
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: tx,
          y: b.floorY,
          radius: 96,
          delay: 0.42,
          maxDelay: 0.42,
          duration: 0.48,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'hellfire_pillar',
          triggered: false,
          hitIds: new Set(),
          status: sp.status ?? 'hellfire',
          statusDuration: sp.statusDuration ?? 3.2,
        });
        break;
      }
      case 'mk_razorrang': {
        sound.playSlash(true);
        const angle = target ? Math.atan2(target.y - 16 - (f.y - 22), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        this.spawnProjectile(f, f.x + dir * 22, f.y - 22, Math.cos(angle) * 680, Math.sin(angle) * 680, 16, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, sp.accentColor, 'razor_glaive', false, true, { status: sp.status ?? 'bleed', statusDuration: sp.statusDuration ?? 3.2 });
        break;
      }
      case 'mk_nitro_kick':
      case 'mk_shadow_kick':
      case 'mk_demon_dash': {
        sound.playSlash(true);
        this.spawnAfterimage(f, sp.accentColor);
        this.spawnBloom(f.x, f.y - 18, 95, sp.accentColor, 0.24, 0.8);
        f.vx = dir * (sp.style === 'mk_demon_dash' ? 840 : 780);
        f.invulnTimer = 0.2;
        break;
      }
      case 'mk_shadow_cloak':
      case 'guest_dream_shift': {
        sound.playEvade();
        this.spawnAfterimage(f, sp.accentColor);
        f.stealthTimer = sp.style === 'mk_shadow_cloak' ? 3.2 : 0;
        f.phaseCloakTimer = sp.style === 'mk_shadow_cloak' ? 3.2 : 1.5;
        f.invulnTimer = 0.45;
        const b = this.getBounds();
        if (sp.style === 'guest_dream_shift' && target) {
          const behind = Math.max(b.left + 40, Math.min(b.right - 40, target.x - target.facing * 52));
          this.spawnBurst(f.x, f.y - 18, sp.accentColor, 14, 180, 'smoke');
          f.x = behind;
          f.facing = target.x >= f.x ? 1 : -1;
          this.spawnSlashArc(f.x + f.facing * 24, f.y - 18, 65, sp.accentColor, f.facing);
          this.applyHitWithEffects(f, target, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, false, sp.accentColor, sp.status ?? 'nightmare', sp.statusDuration ?? 3.0);
        } else {
          this.spawnRing(f.x, f.y - 18, 85, sp.accentColor, 0.3, 4);
          this.applyStatusEffect(f, 'haste', 3.0);
          f.vx = -dir * 320;
        }
        break;
      }
      case 'mk_inferno_breath': {
        sound.playMagicCast('fire');
        this.spawnBloom(f.x + dir * 24, f.y - 22, 120, '#f97316', 0.3, 0.85);
        break;
      }
      case 'mk_banshee_scream': {
        sound.playMonsterRoar(true);
        this.trauma = Math.min(1, this.trauma + 0.42);
        this.spawnBloom(f.x + dir * 48, f.y - 24, 150, '#e879f9', 0.3, 0.85);
        this.spawnRing(f.x + dir * 32, f.y - 22, sp.rangeMax, '#e879f9', 0.35, 6);
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) < sp.rangeMax) {
            this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, false, sp.accentColor, sp.status ?? 'sonic_ring', sp.statusDuration ?? 3.4);
          }
        }
        break;
      }
      case 'mk_hair_whip': {
        sound.playSlash(true);
        this.spawnSlashArc(f.x + dir * 42, f.y - 24, sp.rangeMax * 0.8, sp.accentColor, dir);
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) < sp.rangeMax) {
            this.applyHitWithEffects(f, other, sp.damage, -dir * 260, sp.knockbackY, sp.ragdollForce, f.x + dir * 80, false, sp.accentColor, sp.status ?? 'armor_break', sp.statusDuration ?? 3.0);
          }
        }
        break;
      }
      case 'mk_star_screamer': {
        sound.playMagicCast('arcane');
        const base = target ? Math.atan2(target.y - 16 - (f.y - 24), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        [-0.14, 0, 0.14].forEach((offset) => {
          const a = base + offset;
          this.spawnProjectile(f, f.x + dir * 20, f.y - 24, Math.cos(a) * 560, Math.sin(a) * 560, 11, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, sp.accentColor, 'purple_orb', false, false, { status: sp.status ?? 'silence', statusDuration: sp.statusDuration ?? 2.8 });
        });
        break;
      }
      case 'mk_amulet_beam':
      case 'mk_eye_laser': {
        sound.playRailgun();
        this.trauma = Math.min(1, this.trauma + 0.45);
        this.spawnBloom(f.x + dir * 18, f.y - 26, 120, sp.accentColor, 0.24, 0.85);
        const angle = target ? Math.atan2(target.y - 18 - (f.y - 26), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        const endX = f.x + Math.cos(angle) * sp.rangeMax;
        const endY = f.y - 26 + Math.sin(angle) * sp.rangeMax;
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: f.x + dir * 18,
          y: f.y - 26,
          endX,
          endY,
          radius: 26,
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
          status: sp.status,
          statusDuration: sp.statusDuration,
        });
        this.checkBeamHits(f, f.x, f.y - 26, endX, endY, sp, !!sp.unblockable);
        break;
      }
      case 'mk_bone_hands':
      case 'guest_hell_spikes': {
        sound.playExplosion();
        const tx = target ? target.x : f.x + dir * 195;
        const b = this.getBounds();
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: tx,
          y: b.floorY,
          radius: 92,
          delay: 0.45,
          maxDelay: 0.45,
          duration: 0.55,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: sp.style === 'mk_bone_hands' ? 'bone_hand_grip' : 'dream_spikes',
          triggered: false,
          hitIds: new Set(),
          status: sp.status ?? (sp.style === 'mk_bone_hands' ? 'curse' : 'sleep'),
          statusDuration: sp.statusDuration ?? 3.2,
        });
        break;
      }
      case 'mk_hell_sparks': {
        sound.playExplosion();
        const tx = target ? target.x : f.x + dir * 180;
        const b = this.getBounds();
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: tx,
          y: b.floorY,
          radius: 85,
          delay: 0.3,
          maxDelay: 0.3,
          duration: 0.45,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'hell_sparks',
          triggered: false,
          hitIds: new Set(),
          status: sp.status ?? 'burn',
          statusDuration: sp.statusDuration ?? 2.8,
        });
        break;
      }
      case 'mk_acid_spit': {
        sound.playPoison();
        const angle = target ? Math.atan2(target.y - 16 - (f.y - 24), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        this.spawnProjectile(f, f.x + dir * 20, f.y - 24, Math.cos(angle) * 620, Math.sin(angle) * 620, 12, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, sp.accentColor, 'acid_orb', false, false, { status: sp.status ?? 'acid', statusDuration: sp.statusDuration ?? 3.2 });
        break;
      }
      case 'mk_force_ball':
      case 'mk_green_forceball': {
        sound.playMagicCast('arcane');
        const angle = target ? Math.atan2(target.y - 16 - (f.y - 22), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        this.spawnProjectile(f, f.x + dir * 22, f.y - 22, Math.cos(angle) * 410, Math.sin(angle) * 410, 14, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, sp.accentColor, sp.style === 'mk_force_ball' ? 'force_ball' : 'green_orb', false, false, { status: sp.status, statusDuration: sp.statusDuration });
        break;
      }
      case 'mk_reptile_slide': {
        sound.playPoison();
        this.spawnAfterimage(f, '#4ade80');
        f.vx = dir * 770;
        this.spawnBurst(f.x, f.y - 6, '#4ade80', 12, 190, 'ember');
        break;
      }
      case 'mk_stealth_pounce': {
        sound.playEvade();
        f.stealthTimer = 2.6;
        if (target) {
          this.spawnAfterimage(f, sp.accentColor);
          const b = this.getBounds();
          f.x = Math.max(b.left + 40, Math.min(b.right - 40, target.x - dir * 48));
          f.y = target.y - 18;
          this.spawnSlashArc(f.x + dir * 24, f.y - 14, 72, sp.accentColor, dir);
          this.applyHitWithEffects(f, target, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, false, sp.accentColor, sp.status ?? 'hemorrhage', sp.statusDuration ?? 3.0);
        }
        break;
      }
      case 'mk_shadow_clone': {
        sound.playSlash(true);
        const angle = target ? Math.atan2(target.y - 16 - (f.y - 22), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        this.spawnAfterimage(f, '#312e81');
        this.spawnProjectile(f, f.x + dir * 22, f.y - 22, Math.cos(angle) * 720, Math.sin(angle) * 720, 15, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, '#6366f1', 'shadow_ball', false, false, { status: sp.status ?? 'shadow_bind', statusDuration: sp.statusDuration ?? 3.0 });
        break;
      }
      case 'mk_portal_slam': {
        sound.playMagicCast('arcane');
        if (target) {
          this.spawnAfterimage(f, '#818cf8');
          const b = this.getBounds();
          this.spawnRing(f.x, f.y - 18, 65, '#6366f1', 0.25, 3);
          f.x = Math.max(b.left + 40, Math.min(b.right - 40, target.x));
          f.y = Math.max(b.top + 60, target.y - 95);
          f.vy = 520;
          f.grounded = false;
          this.spawnBloom(target.x, target.y - 18, 130, '#6366f1', 0.26, 0.85);
          this.applyHitWithEffects(f, target, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, !!sp.unblockable, sp.accentColor, sp.status ?? 'knockdown', sp.statusDuration ?? 2.5);
        }
        break;
      }
      case 'mk_ghost_ball': {
        sound.playMagicCast('arcane');
        const angle = target ? Math.atan2(target.y - 16 - (f.y - 22), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        this.spawnProjectile(f, f.x + dir * 20, f.y - 22, Math.cos(angle) * 520, Math.sin(angle) * 520, 13, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, '#a855f7', 'shadow_ball', true, false, { status: sp.status ?? 'blind', statusDuration: sp.statusDuration ?? 2.6 });
        break;
      }
      case 'mk_tele_flurry':
      case 'guest_glove_slash': {
        sound.playSlash(true);
        this.spawnSlashArc(f.x + dir * 32, f.y - 20, sp.rangeMax * 0.72, sp.accentColor, dir);
        break;
      }
      case 'mk_spirit_charge': {
        sound.playSlash(true);
        const angle = target ? Math.atan2(target.y - 16 - (f.y - 22), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        this.spawnProjectile(f, f.x + dir * 24, f.y - 22, Math.cos(angle) * 740, Math.sin(angle) * 740, 18, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, sp.accentColor, 'spirit_slash', false, true, { status: sp.status ?? 'armor_break', statusDuration: sp.statusDuration ?? 3.0 });
        break;
      }
      case 'mk_tele_slam': {
        sound.playMagicCast('arcane');
        if (target) {
          this.spawnBloom(target.x, target.y - 24, 120, '#38bdf8', 0.28, 0.85);
          this.spawnRing(target.x, target.y - 20, 95, '#38bdf8', 0.3, 4);
          this.applyHitWithEffects(f, target, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, !!sp.unblockable, sp.accentColor, sp.status ?? 'tele_hold', sp.statusDuration ?? 2.2);
        }
        break;
      }
      case 'mk_kano_ball': {
        sound.playHit(true);
        this.spawnAfterimage(f, '#ef4444');
        f.vx = dir * 820;
        f.vy = -120;
        f.grounded = false;
        break;
      }
      case 'mk_choke_molotov': {
        sound.playExplosion();
        const tx = target ? target.x : f.x + dir * 130;
        const b = this.getBounds();
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: tx,
          y: b.floorY,
          radius: 95,
          delay: 0.12,
          maxDelay: 0.12,
          duration: 3.4,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: '#f97316',
          kind: 'magma_pool',
          triggered: false,
          hitIds: new Set(),
          status: sp.status ?? 'burn',
          statusDuration: sp.statusDuration ?? 3.2,
        });
        break;
      }
      case 'mk_nut_punch': {
        sound.playHit(true);
        f.vx = dir * 520;
        this.spawnBloom(f.x + dir * 28, f.y - 12, 95, '#22c55e', 0.22, 0.85);
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) < sp.rangeMax) {
            this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, !!sp.unblockable, sp.accentColor, sp.status ?? 'stun', sp.statusDuration ?? 1.9);
          }
        }
        break;
      }
      case 'guest_machete_cleave': {
        sound.playHit(true);
        this.trauma = Math.min(1, this.trauma + 0.45);
        this.spawnSlashArc(f.x + dir * 32, f.y - 20, sp.rangeMax * 0.85, '#dc2626', dir);
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) < sp.rangeMax) {
            this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, !!sp.unblockable, sp.accentColor, sp.status ?? 'hemorrhage', sp.statusDuration ?? 3.6);
          }
        }
        break;
      }
      case 'guest_tight_squeeze': {
        sound.playMonsterRoar(true);
        const victim = target && Math.hypot(target.x - f.x, target.y - f.y) < sp.rangeMax + 25 ? target : null;
        if (victim) {
          victim.x = f.x + dir * 34;
          victim.y = f.y - 16;
          this.spawnBloom(victim.x, victim.y, 110, '#991b1b', 0.26, 0.85);
          this.applyHitWithEffects(f, victim, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, true, sp.accentColor, sp.status ?? 'cripple', sp.statusDuration ?? 3.2);
        }
        break;
      }
      case 'guest_jason_resurrect': {
        sound.playHeal();
        const heal = Math.round(f.maxHp * 0.14);
        f.hp = Math.min(f.maxHp, f.hp + heal);
        this.spawnFloater(f.x, f.y - 62, `+${heal} UNSTOPPABLE!`, '#fbbf24', 1.15);
        this.spawnRing(f.x, f.y - 18, 120, '#f59e0b', 0.38, 5);
        this.applyStatusEffect(f, 'unstoppable', 4.5);
        this.applyStatusEffect(f, 'rage', 4.5);
        break;
      }
      case 'mk_revolver_fan': {
        sound.playCrossbow();
        const base = target ? Math.atan2(target.y - 16 - (f.y - 22), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        [-0.14, -0.05, 0.05, 0.14].forEach((offset) => {
          const a = base + offset;
          this.spawnProjectile(f, f.x + dir * 24, f.y - 22, Math.cos(a) * 920, Math.sin(a) * 920, 6, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, '#fde047', 'bullet', false, false, { status: sp.status ?? 'bleed', statusDuration: sp.statusDuration ?? 2.6 });
        });
        break;
      }
      case 'mk_rifle_snipe': {
        sound.playRailgun();
        const angle = target ? Math.atan2(target.y - 16 - (f.y - 22), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        this.spawnBloom(f.x + dir * 28, f.y - 22, 95, '#fbbf24', 0.2, 0.8);
        this.spawnProjectile(f, f.x + dir * 26, f.y - 22, Math.cos(angle) * 1080, Math.sin(angle) * 1080, 7, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, '#fbbf24', 'rifle_round', false, true, { status: sp.status ?? 'mark', statusDuration: sp.statusDuration ?? 3.8 });
        break;
      }
      case 'mk_caltrops_toss': {
        sound.playSlash(false);
        const tx = target ? target.x : f.x + dir * 160;
        const b = this.getBounds();
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: tx,
          y: b.floorY,
          radius: 95,
          delay: 0.1,
          maxDelay: 0.1,
          duration: 5.5,
          damage: sp.damage,
          knockbackY: 0,
          ragdollForce: 0,
          color: '#cbd5e1',
          kind: 'caltrops',
          triggered: false,
          hitIds: new Set(),
          status: sp.status ?? 'cripple',
          statusDuration: sp.statusDuration ?? 3.2,
        });
        break;
      }
      case 'mk_sand_grenade': {
        sound.playExplosion();
        const angle = target ? Math.atan2(target.y - 16 - (f.y - 24), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        this.spawnProjectile(f, f.x + dir * 20, f.y - 24, Math.cos(angle) * 520, Math.sin(angle) * 520 - 120, 10, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, '#fbbf24', 'sand_grenade', false, false, { gravity: 620, status: sp.status ?? 'acid', statusDuration: sp.statusDuration ?? 3.2 });
        break;
      }
      case 'mk_sky_wakka':
      case 'mk_wind_tornado': {
        sound.playMonsterRoar(false);
        const tx = sp.style === 'mk_wind_tornado' && target ? target.x : f.x + dir * 60;
        const b = this.getBounds();
        this.spawnBloom(tx, f.y - 24, 145, '#67e8f9', 0.3, 0.85);
        this.spawnRing(tx, f.y - 20, sp.rangeMax, '#67e8f9', 0.36, 5);
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: tx,
          y: b.floorY,
          radius: sp.style === 'mk_wind_tornado' ? 95 : sp.rangeMax,
          delay: 0.08,
          maxDelay: 0.08,
          duration: sp.style === 'mk_wind_tornado' ? 1.8 : 0.4,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: '#67e8f9',
          kind: 'wind_cyclone',
          triggered: false,
          hitIds: new Set(),
          status: sp.status ?? 'wind_shear',
          statusDuration: sp.statusDuration ?? 2.5,
        });
        break;
      }
      case 'mk_wind_crossbow': {
        sound.playBowShot();
        const base = target ? Math.atan2(target.y - 16 - (f.y - 22), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        [-0.12, 0, 0.12].forEach((offset) => {
          const a = base + offset;
          this.spawnProjectile(f, f.x + dir * 22, f.y - 22, Math.cos(a) * 780, Math.sin(a) * 780, 9, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, '#67e8f9', 'wind_bolt', false, false, { status: sp.status ?? 'wind_shear', statusDuration: sp.statusDuration ?? 2.2 });
        });
        break;
      }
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
        });
        this.checkBeamHits(f, f.x + dir * 16, f.y - 34, endX, endY, sp, !!sp.unblockable);
        // Fire cursed eye orb alongside gaze
        this.spawnProjectile(f, f.x + dir * 20, f.y - 34, Math.cos(angle) * 580, Math.sin(angle) * 580, 11, Math.round(sp.damage * 0.5), 140, -100, 0.25, sp.accentColor, 'cursed_eye', true, false, {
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
      case 'nm_eclipse_terror': {
        sound.playAbyssalDrone();
        this.trauma = Math.min(1, this.trauma + 0.55);
        const tx = target ? target.x : f.x;
        const b = this.getBounds();
        this.spawnBloom(tx, f.y - 60, 230, sp.accentColor, 0.5, 0.95);
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: tx,
          y: b.floorY,
          radius: 175,
          delay: 0.42,
          maxDelay: 0.42,
          duration: 1.1,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'eclipse_shroud',
          triggered: false,
          hitIds: new Set(),
          status: sp.status ?? 'nightmare',
          statusDuration: sp.statusDuration ?? 4.2,
        });
        break;
      }
      // ==================== 12 ICONIC DRAGON BALL Z SPECIALS ====================
      case 'dbz_kamehameha':
      case 'dbz_galick_gun':
      case 'dbz_final_flash':
      case 'dbz_father_son_kamehameha':
      case 'dbz_masenko':
      case 'dbz_solar_kamehameha':
      case 'dbz_final_kamehameha': {
        const isMega =
          sp.style === 'dbz_final_flash' ||
          sp.style === 'dbz_father_son_kamehameha' ||
          sp.style === 'dbz_solar_kamehameha' ||
          sp.style === 'dbz_final_kamehameha';
        sound.playKiBeam(isMega);
        this.trauma = Math.min(1, this.trauma + (isMega ? 0.72 : 0.48));
        this.hitstopTimer = Math.max(this.hitstopTimer, isMega ? 0.075 : 0.045);
        const startX = f.x + dir * 24;
        const startY = f.y - 22;
        const angle = target ? Math.atan2(target.y - 16 - startY, target.x - startX) : dir === 1 ? 0 : Math.PI;
        const len = Math.max(580, sp.rangeMax);
        const endX = startX + Math.cos(angle) * len;
        const endY = startY + Math.sin(angle) * len;
        const beamRadius = isMega ? 42 : sp.style === 'dbz_masenko' ? 20 : 30;
        this.spawnBloom(startX, startY, isMega ? 190 : 135, sp.accentColor, 0.36, 0.95);
        this.spawnRing(startX, startY, 72, sp.accentColor, 0.28, 5);
        this.spawnBurst(startX, startY, '#ffffff', isMega ? 26 : 16, 320, 'spark');
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: startX,
          y: startY,
          endX,
          endY,
          radius: beamRadius,
          delay: 0,
          maxDelay: 0.01,
          duration: isMega ? 0.48 : 0.36,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'ki_beam',
          triggered: true,
          hitIds: new Set(),
        });
        this.checkBeamHits(f, startX, startY, endX, endY, sp, true, beamRadius + 16);
        break;
      }
      case 'dbz_special_beam_cannon': {
        sound.playKiBeam(false);
        this.trauma = Math.min(1, this.trauma + 0.45);
        const startX = f.x + dir * 22;
        const startY = f.y - 30;
        const angle = target ? Math.atan2(target.y - 16 - startY, target.x - startX) : dir === 1 ? 0 : Math.PI;
        const endX = startX + Math.cos(angle) * Math.max(600, sp.rangeMax);
        const endY = startY + Math.sin(angle) * Math.max(600, sp.rangeMax);
        this.spawnBloom(startX, startY, 125, '#fde047', 0.28, 0.9);
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: startX,
          y: startY,
          endX,
          endY,
          radius: 18,
          delay: 0,
          maxDelay: 0.01,
          duration: 0.38,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'corkscrew_beam',
          triggered: true,
          hitIds: new Set(),
        });
        this.checkBeamHits(f, startX, startY, endX, endY, sp, true, 40);
        break;
      }
      case 'dbz_death_beam':
      case 'dbz_candy_beam': {
        sound.playZap();
        const startX = f.x + dir * 22;
        const startY = f.y - (sp.style === 'dbz_candy_beam' ? 36 : 24);
        const angle = target ? Math.atan2(target.y - 16 - startY, target.x - startX) : dir === 1 ? 0 : Math.PI;
        const endX = startX + Math.cos(angle) * Math.max(580, sp.rangeMax);
        const endY = startY + Math.sin(angle) * Math.max(580, sp.rangeMax);
        this.spawnBloom(startX, startY, 85, sp.accentColor, 0.22, 0.85);
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: startX,
          y: startY,
          endX,
          endY,
          radius: 13,
          delay: 0,
          maxDelay: 0.01,
          duration: 0.28,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'ki_beam',
          triggered: true,
          hitIds: new Set(),
        });
        const hits = this.checkBeamHits(f, startX, startY, endX, endY, sp, true, 36);
        if (sp.style === 'dbz_candy_beam' && hits > 0) {
          const heal = 34 * hits;
          f.hp = Math.min(f.maxHp, f.hp + heal);
          this.spawnFloater(f.x, f.y - 60, `+${heal} CANDY!`, '#f472b6', 1.1);
        }
        break;
      }
      case 'dbz_instant_transmission':
      case 'dbz_punisher_drive': {
        sound.playInstantTransmission();
        this.spawnAfterimage(f, sp.accentColor);
        const b = this.getBounds();
        f.invulnTimer = Math.max(f.invulnTimer, 0.34);
        if (target) {
          const behindX = Math.max(b.left + 44, Math.min(b.right - 44, target.x + target.facing * -48));
          f.x = behindX;
          f.y = Math.min(target.y, b.floorY - 30);
          f.facing = target.x >= f.x ? 1 : -1;
        } else {
          f.x = Math.max(b.left + 44, Math.min(b.right - 44, f.x + dir * 210));
        }
        sound.playHit(true);
        this.trauma = Math.min(1, this.trauma + 0.38);
        this.spawnBloom(f.x, f.y - 20, 145, sp.accentColor, 0.28, 0.92);
        this.spawnRing(f.x, f.y - 20, 125, sp.accentColor, 0.32, 5);
        this.spawnBurst(f.x, f.y - 20, '#ffffff', 18, 280, 'spark');
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) <= 135) {
            this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, !!sp.unblockable, sp.accentColor, sp.status, sp.statusDuration);
          }
        }
        break;
      }
      case 'dbz_kaioken_rush':
      case 'dbz_lightning_rush':
      case 'dbz_shining_sword':
      case 'dbz_nova_strike':
      case 'dbz_gigantic_lariat':
      case 'dbz_spirit_sword':
      case 'dbz_buu_buu_spike': {
        sound.playSlash(true);
        this.spawnAfterimage(f, sp.accentColor);
        f.vx = dir * (sp.style === 'dbz_nova_strike' || sp.style === 'dbz_gigantic_lariat' ? 760 : 660);
        if (sp.style === 'dbz_buu_buu_spike') {
          f.vy = -210;
          f.grounded = false;
        }
        if (sp.style === 'dbz_gigantic_lariat') {
          f.statusEffects.unstoppable = Math.max(f.statusEffects.unstoppable ?? 0, 1.8);
          f.invulnTimer = Math.max(f.invulnTimer, 0.28);
        }
        if (sp.style === 'dbz_kaioken_rush') {
          f.statusEffects.rage = Math.max(f.statusEffects.rage ?? 0, 3.0);
        }
        this.spawnBloom(f.x, f.y - 18, 120, sp.accentColor, 0.25, 0.85);
        this.spawnSlashArc(f.x + dir * 32, f.y - 18, sp.style === 'dbz_spirit_sword' ? 115 : 74, sp.accentColor, dir);
        if (sp.style === 'dbz_spirit_sword') {
          for (const other of this.fighters) {
            if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) < 155) {
              f.pendingHitTargetIds.add(other.id);
              this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, true, sp.accentColor, sp.status, sp.statusDuration);
            }
          }
        }
        break;
      }
      case 'dbz_spirit_bomb':
      case 'dbz_big_bang':
      case 'dbz_light_grenade':
      case 'dbz_burning_attack':
      case 'dbz_finish_buster':
      case 'dbz_death_ball':
      case 'dbz_planet_burst':
      case 'dbz_eraser_cannon':
      case 'dbz_omega_blaster':
      case 'dbz_stardust_breaker':
      case 'dbz_vanishing_ball': {
        const isColossal =
          sp.style === 'dbz_spirit_bomb' ||
          sp.style === 'dbz_death_ball' ||
          sp.style === 'dbz_planet_burst' ||
          sp.style === 'dbz_omega_blaster';
        sound.playKiBeam(isColossal);
        const startX = f.x + dir * (isColossal ? 18 : 26);
        const startY = f.y - (isColossal ? 68 : 28);
        const angle = target ? Math.atan2(target.y - 16 - startY, target.x - startX) : dir === 1 ? 0 : Math.PI;
        const projKind: Projectile['kind'] =
          sp.style === 'dbz_spirit_bomb'
            ? 'spirit_bomb'
            : sp.style === 'dbz_death_ball' || sp.style === 'dbz_planet_burst'
              ? 'death_ball'
              : sp.style === 'dbz_eraser_cannon' || sp.style === 'dbz_omega_blaster'
                ? 'eraser_orb'
                : sp.style === 'dbz_stardust_breaker'
                  ? 'stardust_orb'
                  : 'ki_orb';
        const speed = isColossal ? 390 : sp.style === 'dbz_stardust_breaker' ? 620 : 540;
        const radius = isColossal ? 32 : sp.style === 'dbz_big_bang' || sp.style === 'dbz_finish_buster' || sp.style === 'dbz_stardust_breaker' ? 20 : 15;
        this.spawnBloom(startX, startY, radius * 4.5, sp.accentColor, 0.34, 0.9);
        if (sp.style === 'dbz_vanishing_ball') {
          [-0.16, 0, 0.16].forEach((off) => {
            const a = angle + off;
            this.spawnProjectile(f, startX, startY, Math.cos(a) * 560, Math.sin(a) * 560, 12, Math.round(sp.damage * 0.48), sp.knockbackX * 0.65, sp.knockbackY, sp.ragdollForce * 0.7, sp.accentColor, 'ki_orb', false, false, {
              status: sp.status,
              statusDuration: sp.statusDuration,
            });
          });
        } else {
          this.spawnProjectile(f, startX, startY, Math.cos(angle) * speed, Math.sin(angle) * speed, radius, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, sp.accentColor, projKind, sp.style === 'dbz_stardust_breaker', false, {
            status: sp.status,
            statusDuration: sp.statusDuration,
          });
        }
        break;
      }
      case 'dbz_death_saucer': {
        sound.playSlash(true);
        const base = target ? Math.atan2(target.y - 16 - (f.y - 24), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        [-0.14, 0.14].forEach((off) => {
          const a = base + off;
          this.spawnProjectile(f, f.x + dir * 22, f.y - 24, Math.cos(a) * 610, Math.sin(a) * 610, 18, Math.round(sp.damage * 0.65), sp.knockbackX, sp.knockbackY, sp.ragdollForce, sp.accentColor, 'death_saucer', true, true, {
            status: sp.status ?? 'hemorrhage',
            statusDuration: sp.statusDuration ?? 2.8,
          });
        });
        break;
      }
      case 'dbz_banshee_blast':
      case 'dbz_missile_barrage': {
        sound.playMagicCast('fire');
        const base = target ? Math.atan2(target.y - 16 - (f.y - 24), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        const count = sp.style === 'dbz_banshee_blast' ? 5 : 6;
        for (let idx = 0; idx < count; idx++) {
          const off = (idx - (count - 1) * 0.5) * 0.14;
          const a = base + off;
          this.spawnProjectile(f, f.x + dir * 20, f.y - 24, Math.cos(a) * (sp.style === 'dbz_banshee_blast' ? 460 : 620), Math.sin(a) * (sp.style === 'dbz_banshee_blast' ? 460 : 620), 9, Math.round(sp.damage * 0.34), sp.knockbackX * 0.45, sp.knockbackY * 0.6, sp.ragdollForce * 0.45, sp.accentColor, 'ki_orb', sp.style === 'dbz_banshee_blast', false, {
            status: sp.status,
            statusDuration: sp.statusDuration,
          });
        }
        break;
      }
      case 'dbz_ghost_kamikaze': {
        sound.playMagicCast('arcane');
        const base = target ? Math.atan2(target.y - 20 - (f.y - 28), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        [-0.36, 0, 0.36].forEach((off, idx) => {
          const a = base + off;
          this.spawnProjectile(f, f.x + dir * 20, f.y - 30 - idx * 6, Math.cos(a) * 350, Math.sin(a) * 350, 14, Math.round(sp.damage * 0.55), sp.knockbackX * 0.6, sp.knockbackY, sp.ragdollForce * 0.65, sp.accentColor, 'ki_ghost', true, false, {
            status: sp.status ?? 'daze',
            statusDuration: sp.statusDuration ?? 2.0,
          });
        });
        break;
      }
      case 'dbz_hellzone_grenade': {
        sound.playKiCharge();
        const tx = target ? target.x : f.x + dir * 210;
        const ty = target ? target.y - 24 : f.y - 40;
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: tx,
          y: ty,
          radius: 145,
          delay: 0.62,
          maxDelay: 0.62,
          duration: 0.42,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'hellzone_converge',
          triggered: false,
          hitIds: new Set(),
          status: sp.status ?? 'root',
          statusDuration: sp.statusDuration ?? 1.6,
        });
        break;
      }
      case 'dbz_galactic_donut': {
        sound.playMagicCast('arcane');
        const tx = target ? target.x : f.x + dir * 180;
        const ty = target ? target.y - 22 : f.y - 24;
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: tx,
          y: ty,
          radius: 105,
          delay: 0.24,
          maxDelay: 0.24,
          duration: 1.6,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'galactic_donut',
          triggered: false,
          hitIds: new Set(),
          status: sp.status ?? 'root',
          statusDuration: sp.statusDuration ?? 2.4,
        });
        break;
      }
      case 'dbz_final_explosion':
      case 'dbz_rage_wave':
      case 'dbz_heat_dome':
      case 'dbz_perfect_barrier': {
        sound.playExplosion();
        this.trauma = Math.min(1, this.trauma + (sp.style === 'dbz_final_explosion' ? 0.78 : 0.52));
        this.spawnBloom(f.x, f.y - 22, sp.rangeMax * 1.45, sp.accentColor, 0.42, 0.96);
        this.spawnRing(f.x, f.y - 20, sp.rangeMax, sp.accentColor, 0.42, 7);
        this.spawnBurst(f.x, f.y - 20, sp.accentColor, 30, 420, 'spark');
        if (sp.style === 'dbz_perfect_barrier') {
          f.shieldBuffTimer = Math.max(f.shieldBuffTimer, 4.0);
          f.statusEffects.unstoppable = Math.max(f.statusEffects.unstoppable ?? 0, 2.5);
        }
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: f.x,
          y: f.y - 20,
          radius: sp.rangeMax,
          delay: 0.01,
          maxDelay: 0.01,
          duration: 0.45,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'final_explosion',
          triggered: true,
          hitIds: new Set(),
        });
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) <= sp.rangeMax) {
            this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, !!sp.unblockable, sp.accentColor, sp.status, sp.statusDuration);
          }
        }
        break;
      }
      case 'dbz_gigantic_meteor':
      case 'dbz_stardust_fall': {
        sound.playKiBeam(true);
        const b = this.getBounds();
        const centerTx = target ? target.x : f.x + dir * 220;
        [-115, 0, 115].forEach((dx, idx) => {
          const mx = Math.max(b.left + 60, Math.min(b.right - 60, centerTx + dx));
          this.hazards.push({
            id: this.nextHazardId++,
            ownerId: f.id,
            team: f.team,
            x: mx,
            y: b.floorY,
            radius: sp.style === 'dbz_gigantic_meteor' ? 115 : 95,
            delay: 0.42 + idx * 0.16,
            maxDelay: 0.42 + idx * 0.16,
            duration: 0.42,
            damage: Math.round(sp.damage * 0.56),
            knockbackY: sp.knockbackY,
            ragdollForce: sp.ragdollForce,
            color: sp.accentColor,
            kind: 'omega_meteor',
            triggered: false,
            hitIds: new Set(),
            status: sp.status,
            statusDuration: sp.statusDuration,
          });
        });
        break;
      }
      case 'dbz_cell_juniors_rush': {
        sound.playKiCharge();
        const base = target ? Math.atan2(target.y - 18 - (f.y - 26), target.x - f.x) : dir === 1 ? 0 : Math.PI;
        [-0.28, 0, 0.28].forEach((off, idx) => {
          const a = base + off;
          this.spawnProjectile(
            f,
            f.x + dir * 20,
            f.y - 26 - idx * 6,
            Math.cos(a) * 460,
            Math.sin(a) * 460,
            15,
            Math.round(sp.damage * 0.45),
            sp.knockbackX * 0.6,
            sp.knockbackY,
            sp.ragdollForce * 0.65,
            sp.accentColor,
            'cell_jr',
            true,
            false,
            {
              status: sp.status ?? 'daze',
              statusDuration: sp.statusDuration ?? 1.8,
            }
          );
        });
        break;
      }
      case 'dbz_bio_absorption': {
        sound.playSlash(true);
        this.spawnAfterimage(f, sp.accentColor);
        f.vx = dir * 700;
        this.spawnBloom(f.x, f.y - 18, 125, sp.accentColor, 0.26, 0.88);
        this.spawnSlashArc(f.x + dir * 32, f.y - 18, 72, sp.accentColor, dir, 'thrust');
        break;
      }
      case 'dbz_ill_rain': {
        sound.playMagicCast('arcane');
        [-0.55, -0.32, -0.1, 0.1, 0.32, 0.55].forEach((off, idx) => {
          const a = -Math.PI * 0.5 + off;
          this.spawnProjectile(
            f,
            f.x + Math.cos(a) * 18,
            f.y - 34 - (idx % 2) * 8,
            Math.cos(a) * 490,
            Math.sin(a) * 490,
            10,
            Math.round(sp.damage * 0.32),
            sp.knockbackX * 0.5,
            sp.knockbackY * 0.75,
            sp.ragdollForce * 0.55,
            sp.accentColor,
            'ill_rain_bolt',
            true,
            false,
            {
              status: sp.status ?? 'armor_break',
              statusDuration: sp.statusDuration ?? 2.2,
            }
          );
        });
        break;
      }
      case 'dbz_savage_counter': {
        sound.playKrushingBlow();
        f.invulnTimer = Math.max(f.invulnTimer, 0.45);
        f.shieldBuffTimer = Math.max(f.shieldBuffTimer, 2.2);
        this.spawnBloom(f.x, f.y - 20, 130, sp.accentColor, 0.34, 0.92);
        this.spawnRing(f.x, f.y - 20, sp.rangeMax, sp.accentColor, 0.36, 5.5);
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: f.x,
          y: f.y - 16,
          radius: sp.rangeMax,
          delay: 0.14,
          maxDelay: 0.14,
          duration: 0.42,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'counter_barrier',
          triggered: false,
          hitIds: new Set(),
          status: sp.status ?? 'armor_break',
          statusDuration: sp.statusDuration ?? 2.4,
        });
        break;
      }
      case 'dbz_meteor_explosion': {
        sound.playKiBeam(true);
        const b = this.getBounds();
        f.vx = dir * 620;
        const mx = Math.max(b.left + 64, Math.min(b.right - 64, target ? target.x : f.x + dir * 135));
        this.spawnAfterimage(f, sp.accentColor);
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: mx,
          y: b.floorY,
          radius: sp.rangeMax,
          delay: 0.28,
          maxDelay: 0.28,
          duration: 0.65,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'meteor_pillar',
          triggered: false,
          hitIds: new Set(),
          status: sp.status ?? 'stun',
          statusDuration: sp.statusDuration ?? 1.8,
        });
        break;
      }
      case 'dbz_regeneration': {
        sound.playHeal();
        const heal = Math.round(f.maxHp * 0.14);
        f.hp = Math.min(f.maxHp, f.hp + heal);
        f.statusEffects.regen = Math.max(f.statusEffects.regen ?? 0, 4.2);
        f.burnTimer = 0;
        f.poisonTimer = 0;
        f.bleedTimer = 0;
        this.spawnBloom(f.x, f.y - 20, 130, sp.accentColor, 0.35, 0.9);
        this.spawnRing(f.x, f.y - 18, 170, sp.accentColor, 0.36, 5);
        this.spawnFloater(f.x, f.y - 68, `+${heal} REGEN!`, sp.accentColor, 1.2);
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) <= sp.rangeMax) {
            this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, false, sp.accentColor);
          }
        }
        break;
      }
      // ==================== ONE PIECE CROSSOVER SPECIALS ====================
      case 'op_gum_gatling':
      case 'opm_consec_punches':
      case 'opm_machine_gun_blows': {
        sound.playSlash(false);
        this.spawnAfterimage(f, sp.accentColor);
        f.vx = dir * (sp.style === 'opm_consec_punches' ? 320 : 280);
        const burstKind: Projectile['kind'] =
          sp.style === 'op_gum_gatling' ? 'gum_fist' : sp.style === 'opm_machine_gun_blows' ? 'incinerate_bolt' : 'shockwave_fist';
        for (let i = -1; i <= 1; i++) {
          this.spawnProjectile(
            f,
            f.x + dir * 26,
            f.y - 22 + i * 11,
            dir * (760 + Math.abs(i) * 40),
            i * 42,
            10,
            Math.round(sp.damage * 0.42),
            sp.knockbackX * 0.45,
            sp.knockbackY * 0.45,
            0.18,
            sp.accentColor,
            burstKind,
            false,
            false,
            { status: sp.status, statusDuration: sp.statusDuration }
          );
        }
        break;
      }
      case 'op_red_hawk':
      case 'op_king_kong_gun':
      case 'opm_normal_punch':
      case 'opm_serious_punch':
      case 'opm_monster_calamity_fist':
      case 'jjk_divergent_fist':
      case 'jjk_black_flash_chain':
      case 'jjk_soul_split_black_flash': {
        sound.playExplosion();
        this.spawnAfterimage(f, sp.accentColor);
        const isSerious = sp.style === 'opm_serious_punch' || sp.style === 'op_king_kong_gun' || sp.style === 'jjk_soul_split_black_flash';
        f.vx = dir * (isSerious ? 760 : 620);
        this.spawnBloom(f.x + dir * 24, f.y - 20, isSerious ? 175 : 120, sp.accentColor, 0.28, 0.9);
        this.spawnStarburst(f.x + dir * 32, f.y - 20, isSerious ? 125 : 85, sp.accentColor, isSerious ? 12 : 8, 0.24);
        this.spawnSlashArc(f.x + dir * 38, f.y - 20, isSerious ? 115 : 82, sp.accentColor, dir, 'thrust');
        if (sp.style === 'opm_serious_punch' || sp.style === 'opm_monster_calamity_fist') {
          this.spawnProjectile(f, f.x + dir * 30, f.y - 22, dir * 880, 0, isSerious ? 24 : 16, Math.round(sp.damage * 0.72), sp.knockbackX, sp.knockbackY, sp.ragdollForce, sp.accentColor, 'shockwave_fist', false, true, { status: sp.status, statusDuration: sp.statusDuration });
          this.spawnPillarBurst(f.x + dir * 95, 72, sp.accentColor, 0.42);
        } else if (sp.style === 'jjk_black_flash_chain' || sp.style === 'jjk_soul_split_black_flash') {
          this.spawnLightning(f.x, f.y - 20, f.x + dir * 135, f.y - 24, '#ef4444', 5);
          this.spawnProjectile(f, f.x + dir * 24, f.y - 22, dir * 740, 0, 15, Math.round(sp.damage * 0.65), sp.knockbackX, sp.knockbackY, sp.ragdollForce, '#ef4444', 'black_flash_orb', false, false, { status: sp.status, statusDuration: sp.statusDuration });
        }
        break;
      }
      case 'op_bajrang_gun':
      case 'opm_serious_table_flip':
      case 'opm_meteor_pull_crash':
      case 'jjk_max_elephant_drop': {
        sound.playExplosion();
        const b = this.getBounds();
        const hx = Math.max(b.left + 70, Math.min(b.right - 70, target ? target.x : f.x + dir * 160));
        f.vy = -340;
        f.vx = dir * 160;
        const hKind: HazardZone['kind'] =
          sp.style === 'op_bajrang_gun'
            ? 'bajrang_fist'
            : sp.style === 'opm_serious_table_flip'
              ? 'serious_table_flip'
              : 'tatsumaki_meteor';
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: hx,
          y: b.floorY,
          radius: sp.rangeMax * 0.62,
          delay: 0.45,
          maxDelay: 0.45,
          duration: 0.65,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: hKind,
          triggered: false,
          hitIds: new Set(),
          status: sp.status ?? 'stun',
          statusDuration: sp.statusDuration ?? 2.2,
        });
        break;
      }
      case 'op_oni_giri':
      case 'op_king_of_hell':
      case 'csm_iaido_demon_slash':
      case 'jjk_cleave_render': {
        sound.playSlash(true);
        this.spawnAfterimage(f, sp.accentColor);
        f.vx = dir * 880;
        f.invulnTimer = 0.24;
        this.spawnSlashArc(f.x + dir * 36, f.y - 20, 86, sp.accentColor, dir, 'slash');
        this.spawnStarburst(f.x + dir * 30, f.y - 20, 75, sp.accentColor, 8, 0.18);
        this.spawnProjectile(f, f.x + dir * 24, f.y - 22, dir * 720, 0, 18, Math.round(sp.damage * 0.52), sp.knockbackX * 0.7, sp.knockbackY * 0.7, 0.35, sp.accentColor, 'sword_slash_arc', false, true, { status: sp.status, statusDuration: sp.statusDuration });
        break;
      }
      case 'op_tatsumaki_slash':
      case 'opm_psychic_tornado':
      case 'opm_whirlwind_iron_cut': {
        sound.playSlash(true);
        const b = this.getBounds();
        const cx = Math.max(b.left + 64, Math.min(b.right - 64, target ? target.x : f.x + dir * 130));
        this.spawnSlashArc(f.x, f.y - 20, 95, sp.accentColor, dir, 'spin');
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: cx,
          y: b.floorY,
          radius: 108,
          delay: 0.18,
          maxDelay: 0.18,
          duration: 2.2,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'wind_cyclone',
          triggered: false,
          hitIds: new Set(),
          status: sp.status ?? 'wind_shear',
          statusDuration: sp.statusDuration ?? 2.2,
        });
        break;
      }
      case 'op_ashura_dead_mans_game':
      case 'jjk_dismantle_barrage':
      case 'csm_chainsaw_eviscerate':
      case 'csm_hero_of_hell_blitz': {
        sound.playSlash(true);
        this.spawnAfterimage(f, sp.accentColor);
        f.vx = dir * 680;
        const projKind: Projectile['kind'] =
          sp.style === 'csm_chainsaw_eviscerate' || sp.style === 'csm_hero_of_hell_blitz'
            ? 'chainsaw_disc'
            : sp.style === 'jjk_dismantle_barrage'
              ? 'dismantle_slash'
              : 'sword_slash_arc';
        for (let k = -1; k <= 1; k++) {
          this.spawnProjectile(f, f.x + dir * 24, f.y - 22 + k * 14, dir * 740, k * 65, 16, Math.round(sp.damage * 0.45), sp.knockbackX * 0.55, sp.knockbackY * 0.6, 0.35, sp.accentColor, projKind, false, true, { status: sp.status, statusDuration: sp.statusDuration });
        }
        if (sp.style === 'op_ashura_dead_mans_game') {
          const b = this.getBounds();
          this.hazards.push({
            id: this.nextHazardId++,
            ownerId: f.id,
            team: f.team,
            x: Math.max(b.left + 64, Math.min(b.right - 64, f.x + dir * 135)),
            y: b.floorY,
            radius: 120,
            delay: 0.25,
            maxDelay: 0.25,
            duration: 0.6,
            damage: Math.round(sp.damage * 0.65),
            knockbackY: sp.knockbackY,
            ragdollForce: sp.ragdollForce,
            color: sp.accentColor,
            kind: 'ashura_slashes',
            triggered: false,
            hitIds: new Set(),
            status: sp.status ?? 'bleed',
            statusDuration: sp.statusDuration ?? 2.6,
          });
        }
        break;
      }
      case 'op_diable_jambe':
      case 'op_concasse':
      case 'op_ifrit_boef_burst':
      case 'op_sky_walk_barrage': {
        sound.playSlash(true);
        this.spawnAfterimage(f, sp.accentColor);
        f.vx = dir * (sp.style === 'op_ifrit_boef_burst' ? 760 : 620);
        f.vy = sp.style === 'op_concasse' || sp.style === 'op_sky_walk_barrage' ? -280 : -110;
        f.grounded = false;
        this.spawnSlashArc(f.x + dir * 28, f.y - 16, 78, sp.accentColor, dir, sp.style === 'op_concasse' ? 'dropkick' : 'kick');
        this.spawnProjectile(f, f.x + dir * 24, f.y - 20, dir * 680, 0, 14, Math.round(sp.damage * 0.55), sp.knockbackX * 0.7, sp.knockbackY * 0.6, 0.35, sp.accentColor, 'fire_kick', false, false, { status: sp.status ?? 'burn', statusDuration: sp.statusDuration ?? 2.4 });
        if (sp.style === 'op_ifrit_boef_burst') {
          this.spawnPillarBurst(f.x + dir * 85, 68, sp.accentColor, 0.45);
        }
        break;
      }
      case 'op_thunder_bagua': {
        sound.playZap();
        this.spawnAfterimage(f, sp.accentColor);
        f.vx = dir * 920;
        f.invulnTimer = 0.24;
        this.spawnLightning(f.x, f.y - 24, f.x + dir * 210, f.y - 20, sp.accentColor, 5);
        this.spawnStarburst(f.x + dir * 40, f.y - 22, 115, sp.accentColor, 10, 0.22);
        break;
      }
      case 'op_baku_blast_breath':
      case 'jjk_fuga_flame_arrow': {
        sound.playKiBeam(true);
        const b = this.getBounds();
        const beamEndX = dir === 1 ? Math.min(b.right - 20, f.x + sp.rangeMax) : Math.max(b.left + 20, f.x - sp.rangeMax);
        const beamY = f.y - 24;
        this.spawnBloom(f.x + dir * 28, beamY, 130, sp.accentColor, 0.28, 0.9);
        this.spawnProjectile(f, f.x + dir * 26, beamY, dir * 780, 0, 18, Math.round(sp.damage * 0.7), sp.knockbackX, sp.knockbackY, sp.ragdollForce, sp.accentColor, 'baku_blast', false, true, { status: sp.status ?? 'burn', statusDuration: sp.statusDuration ?? 2.8 });
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: f.x + dir * 24,
          y: beamY,
          endX: beamEndX,
          endY: beamY,
          radius: 26,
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
        });
        this.checkBeamHits(f, f.x + dir * 24, beamY, beamEndX, beamY, sp, !!sp.unblockable, 46);
        break;
      }
      case 'op_conqueror_roar': {
        sound.playMonsterRoar(true);
        this.trauma = Math.min(1, this.trauma + 0.48);
        this.spawnRing(f.x, f.y - 20, sp.rangeMax, '#dc2626', 0.42, 7);
        this.spawnLightning(f.x - 100, f.y - 40, f.x + 100, f.y - 40, '#dc2626', 4);
        this.spawnStarburst(f.x, f.y - 24, 140, '#dc2626', 14, 0.28);
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) <= sp.rangeMax) {
            this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, !!sp.unblockable, sp.accentColor, sp.status ?? 'stun', sp.statusDuration ?? 2.2);
          }
        }
        break;
      }
      case 'op_flame_bagua_dragon': {
        sound.playExplosion();
        const b = this.getBounds();
        f.vx = dir * 640;
        const hx = Math.max(b.left + 70, Math.min(b.right - 70, target ? target.x : f.x + dir * 165));
        this.spawnPillarBurst(hx, 92, '#f97316', 0.56);
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: hx,
          y: b.floorY,
          radius: 135,
          delay: 0.35,
          maxDelay: 0.35,
          duration: 0.72,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: '#f97316',
          kind: 'flame_bagua',
          triggered: false,
          hitIds: new Set(),
          status: sp.status ?? 'hellfire',
          statusDuration: sp.statusDuration ?? 2.8,
        });
        break;
      }
      // ==================== CHAINSAW MAN SPECIALS ====================
      case 'csm_rip_cord_rev':
      case 'csm_pochita_heart_chain':
      case 'csm_fiend_bite_feast':
      case 'csm_true_blood_maiden': {
        sound.playHeal();
        const heal = Math.round(f.maxHp * 0.14);
        f.hp = Math.min(f.maxHp, f.hp + heal);
        f.statusEffects.rage = Math.max(f.statusEffects.rage ?? 0, 5.0);
        this.spawnBloom(f.x, f.y - 20, 125, sp.accentColor, 0.32, 0.85);
        this.spawnRing(f.x, f.y - 20, 145, sp.accentColor, 0.34, 5);
        this.spawnFloater(f.x, f.y - 68, `+${heal} REV!`, sp.accentColor, 1.15);
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) <= sp.rangeMax) {
            this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, false, sp.accentColor, sp.status ?? 'bleed', sp.statusDuration ?? 2.5);
          }
        }
        break;
      }
      case 'csm_finger_bang':
      case 'csm_thousand_spear_halo':
      case 'csm_blood_hammer':
      case 'jjk_piercing_blood_manji': {
        sound.playRailgun();
        const projKind: Projectile['kind'] =
          sp.style === 'csm_finger_bang'
            ? 'control_spear'
            : sp.style === 'csm_thousand_spear_halo'
              ? 'control_spear'
              : 'blood_spear';
        const count = sp.style === 'csm_thousand_spear_halo' ? 5 : sp.style === 'csm_finger_bang' ? 2 : 1;
        for (let i = 0; i < count; i++) {
          const offset = count > 1 ? (i - (count - 1) * 0.5) * 14 : 0;
          this.spawnProjectile(
            f,
            f.x + dir * 26,
            f.y - 24 + offset,
            dir * (840 + i * 35),
            offset * 2.5,
            sp.style === 'csm_blood_hammer' ? 18 : 11,
            Math.round(sp.damage / Math.max(1, count * 0.65)),
            sp.knockbackX,
            sp.knockbackY,
            sp.ragdollForce,
            sp.accentColor,
            projKind,
            sp.style === 'csm_thousand_spear_halo',
            sp.style === 'jjk_piercing_blood_manji',
            { status: sp.status ?? 'bleed', statusDuration: sp.statusDuration ?? 2.4 }
          );
        }
        break;
      }
      case 'csm_crush_ritual':
      case 'csm_control_chains_bind':
      case 'csm_blood_rain_spears':
      case 'csm_curse_nail_count': {
        sound.playZap();
        const b = this.getBounds();
        const tx = Math.max(b.left + 64, Math.min(b.right - 64, target ? target.x : f.x + dir * 180));
        const hKind: HazardZone['kind'] =
          sp.style === 'csm_blood_rain_spears'
            ? 'blood_rain_spears'
            : sp.style === 'csm_curse_nail_count'
              ? 'curse_nail_pin'
              : 'control_ritual';
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: tx,
          y: b.floorY,
          radius: 105,
          delay: 0.36,
          maxDelay: 0.36,
          duration: hKind === 'blood_rain_spears' ? 2.4 : 0.65,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: hKind,
          triggered: false,
          hitIds: new Set(),
          status: sp.status ?? 'root',
          statusDuration: sp.statusDuration ?? 2.2,
        });
        break;
      }
      case 'csm_kon_fox_devour':
      case 'jjk_divine_dogs_rush':
      case 'jjk_nue_lightning_dive': {
        sound.playMonsterRoar(true);
        const pKind: Projectile['kind'] =
          sp.style === 'csm_kon_fox_devour' ? 'cursing_fox' : sp.style === 'jjk_nue_lightning_dive' ? 'nue_bolt' : 'cursing_fox';
        this.spawnProjectile(
          f,
          f.x + dir * 24,
          f.y - 26,
          dir * 720,
          sp.style === 'jjk_nue_lightning_dive' ? -45 : 0,
          20,
          sp.damage,
          sp.knockbackX,
          sp.knockbackY,
          sp.ragdollForce,
          sp.accentColor,
          pKind,
          true,
          sp.style === 'csm_kon_fox_devour',
          { status: sp.status ?? 'shock', statusDuration: sp.statusDuration ?? 2.2 }
        );
        if (sp.style === 'jjk_nue_lightning_dive' && target) {
          this.spawnLightning(f.x, f.y - 34, target.x, target.y - 18, sp.accentColor, 4);
        }
        break;
      }
      case 'csm_future_sight_parry':
      case 'opm_water_stream_deflect': {
        sound.playBlock(true);
        f.invulnTimer = Math.max(f.invulnTimer, 0.55);
        f.shieldBuffTimer = 3.5;
        this.spawnRing(f.x, f.y - 20, 95, sp.accentColor, 0.28, 4.5);
        this.spawnSlashArc(f.x + dir * 26, f.y - 20, 74, sp.accentColor, dir, 'counter');
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) <= sp.rangeMax) {
            this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, false, sp.accentColor, sp.status ?? 'daze', sp.statusDuration ?? 2.0);
          }
        }
        break;
      }
      // ==================== ONE PUNCH MAN & JJK SPECIALS ====================
      case 'opm_incinerate_beam':
      case 'opm_spiral_incineration': {
        sound.playKiBeam(true);
        const b = this.getBounds();
        const beamEndX = dir === 1 ? Math.min(b.right - 20, f.x + sp.rangeMax) : Math.max(b.left + 20, f.x - sp.rangeMax);
        const beamY = f.y - 24;
        this.spawnBloom(f.x + dir * 26, beamY, 130, sp.accentColor, 0.28, 0.9);
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: f.x + dir * 24,
          y: beamY,
          endX: beamEndX,
          endY: beamY,
          radius: sp.style === 'opm_spiral_incineration' ? 28 : 22,
          delay: 0,
          maxDelay: 0.01,
          duration: 0.34,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: sp.style === 'opm_spiral_incineration' ? 'ki_beam' : 'beam_line',
          triggered: true,
          hitIds: new Set(),
        });
        this.checkBeamHits(f, f.x + dir * 24, beamY, beamEndX, beamY, sp, !!sp.unblockable, 46);
        break;
      }
      case 'opm_rocket_stomp': {
        sound.playExplosion();
        f.vy = -420;
        f.vx = dir * 240;
        f.grounded = false;
        break;
      }
      case 'opm_psychic_bind': {
        sound.playMagicCast('arcane');
        if (target) {
          target.vy = -260;
          target.grounded = false;
          target.statusEffects.tele_hold = Math.max(target.statusEffects.tele_hold ?? 0, 2.2);
          this.spawnRing(target.x, target.y - 20, 72, sp.accentColor, 0.35, 4);
          this.applyHitWithEffects(f, target, sp.damage, 0, -240, 0.45, f.x, true, sp.accentColor, 'tele_hold', 2.2);
        }
        break;
      }
      case 'opm_debris_barrage': {
        sound.playMagicCast('arcane');
        for (let i = -1; i <= 1; i++) {
          this.spawnProjectile(f, f.x + dir * 24, f.y - 34 + i * 16, dir * 620, i * 55, 13, Math.round(sp.damage * 0.45), sp.knockbackX * 0.65, sp.knockbackY * 0.65, 0.35, sp.accentColor, 'psychic_debris', true, false, { status: sp.status, statusDuration: sp.statusDuration });
        }
        break;
      }
      case 'opm_gamma_ray_burst': {
        sound.playExplosion();
        const b = this.getBounds();
        const gx = Math.max(b.left + 80, Math.min(b.right - 80, target ? target.x : f.x + dir * 180));
        this.spawnPillarBurst(gx, 108, sp.accentColor, 0.64);
        this.spawnStarburst(gx, b.floorY - 40, 145, sp.accentColor, 14, 0.32);
        this.spawnProjectile(f, f.x + dir * 26, f.y - 28, dir * 680, 0, 20, Math.round(sp.damage * 0.45), sp.knockbackX, sp.knockbackY, sp.ragdollForce, sp.accentColor, 'cosmic_gamma', false, true, { status: sp.status ?? 'hellfire', statusDuration: sp.statusDuration ?? 2.6 });
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: gx,
          y: b.floorY,
          radius: 145,
          delay: 0.42,
          maxDelay: 0.42,
          duration: 0.75,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: 'gamma_ray_burst',
          triggered: false,
          hitIds: new Set(),
          status: sp.status ?? 'hellfire',
          statusDuration: sp.statusDuration ?? 2.6,
        });
        break;
      }
      case 'jjk_lapse_blue':
      case 'jjk_reversal_red':
      case 'jjk_hollow_purple': {
        sound.playKiBeam(sp.style === 'jjk_hollow_purple');
        const isPurple = sp.style === 'jjk_hollow_purple';
        const isBlue = sp.style === 'jjk_lapse_blue';
        this.spawnBloom(f.x + dir * 28, f.y - 24, isPurple ? 160 : 105, sp.accentColor, 0.3, 0.9);
        if (isPurple) {
          this.spawnStarburst(f.x + dir * 32, f.y - 24, 120, '#c084fc', 12, 0.25);
        }
        this.spawnProjectile(
          f,
          f.x + dir * 26,
          f.y - 24,
          dir * (isPurple ? 660 : 720),
          0,
          isPurple ? 26 : 16,
          sp.damage,
          isBlue ? -sp.knockbackX : sp.knockbackX,
          sp.knockbackY,
          sp.ragdollForce,
          sp.accentColor,
          'hollow_purple',
          isBlue,
          isPurple,
          { status: sp.status, statusDuration: sp.statusDuration }
        );
        break;
      }
      case 'jjk_unlimited_void':
      case 'jjk_malevolent_shrine':
      case 'jjk_chimera_shadow_garden': {
        sound.playExplosion();
        const b = this.getBounds();
        const dx = Math.max(b.left + 95, Math.min(b.right - 95, target ? target.x : f.x + dir * 130));
        const domainKind: HazardZone['kind'] =
          sp.style === 'jjk_unlimited_void'
            ? 'unlimited_void'
            : sp.style === 'jjk_malevolent_shrine'
              ? 'malevolent_shrine'
              : 'chimera_shadow_garden';
        this.spawnPillarBurst(dx, 130, sp.accentColor, 0.62);
        this.spawnStarburst(dx, b.floorY - 60, 150, sp.accentColor, 14, 0.34);
        this.hazards.push({
          id: this.nextHazardId++,
          ownerId: f.id,
          team: f.team,
          x: dx,
          y: b.floorY,
          radius: 175,
          delay: 0.42,
          maxDelay: 0.42,
          duration: 2.6,
          damage: sp.damage,
          knockbackY: sp.knockbackY,
          ragdollForce: sp.ragdollForce,
          color: sp.accentColor,
          kind: domainKind,
          triggered: false,
          hitIds: new Set(),
          status: sp.status ?? (domainKind === 'unlimited_void' ? 'stun' : domainKind === 'malevolent_shrine' ? 'bleed' : 'shadow_bind'),
          statusDuration: sp.statusDuration ?? 2.8,
        });
        break;
      }
      default:
        this.executeDeduplicatedSpecial(f, sp, dir, target);
        break;
    }
  }

  private executeDeduplicatedSpecial(f: Fighter, sp: SpecialAttackDef, dir: 1 | -1, target: Fighter | null) {
    const st = sp.style;
    const b = this.getBounds();

    // 1. Heal / Sanctuary / Defensive Ward / Taunt
    if (
      st === 'novice_ward' ||
      st === 'sanctuary_mend' ||
      st === 'elixir_chug' ||
      st === 'natures_bloom' ||
      st === 'vow_of_steel' ||
      st === 'ancestral_mend' ||
      st === 'hydra_regen' ||
      st === 'golem_bastion' ||
      st === 'mk_shao_taunt' ||
      st === 'bat_drain' ||
      st === 'ghoul_feast'
    ) {
      sound.playHeal();
      const heal = Math.round(Math.max(24, f.maxHp * 0.14));
      f.hp = Math.min(f.maxHp, f.hp + heal);
      if (st === 'vow_of_steel' || st === 'golem_bastion' || st === 'novice_ward') {
        f.shieldBuffTimer = 4.5;
      }
      this.spawnBloom(f.x, f.y - 18, 115, sp.accentColor, 0.28, 0.8);
      this.spawnRing(f.x, f.y - 16, 125, sp.accentColor, 0.34, 4);
      this.spawnFloater(f.x, f.y - 58, `+${heal}`, sp.accentColor, 1.12);
      if (sp.damage > 0) {
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) <= sp.rangeMax) {
            this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, !!sp.unblockable, sp.accentColor, sp.status, sp.statusDuration);
          }
        }
      }
      return;
    }

    // 2. Teleports & Blinks
    if (
      st === 'imp_blink' ||
      st === 'beholder_blink' ||
      st === 'mist_step' ||
      st === 'mk_scorp_teleport' ||
      st === 'mk_raid_tele' ||
      st === 'mk_kit_throat' ||
      st === 'gf_tele' ||
      st === 'smoke_escape' ||
      st === 'evasive_leap'
    ) {
      sound.playEvade();
      this.spawnAfterimage(f, sp.accentColor);
      if (target) {
        const behind = st !== 'smoke_escape' && st !== 'evasive_leap';
        f.x = Math.max(b.left + 32, Math.min(b.right - 32, target.x + (behind ? dir * 56 : -dir * 95)));
        f.facing = target.x >= f.x ? 1 : -1;
      } else {
        f.vx = -dir * 420;
      }
      f.invulnTimer = 0.28;
      this.spawnBloom(f.x, f.y - 18, 90, sp.accentColor, 0.24, 0.78);
      this.spawnSlashArc(f.x + f.facing * 26, f.y - 20, 74, sp.accentColor, f.facing, 'backhand');
      if (target && Math.hypot(target.x - f.x, target.y - f.y) <= Math.max(105, sp.rangeMax)) {
        this.applyHitWithEffects(f, target, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, !!sp.unblockable, sp.accentColor, sp.status, sp.statusDuration);
      }
      return;
    }

    // 3. Hooks & Pulls
    if (
      st === 'mk_hs_spear' ||
      st === 'dread_pull' ||
      st === 'kraken_hook' ||
      st === 'nm_pd_hook' ||
      st === 'nm_fw_hook' ||
      st === 'nm_ds_hook' ||
      st === 'nm_hm_hook' ||
      st === 'nm_nh_hook'
    ) {
      sound.playSlash(true);
      const hookKind: Projectile['kind'] = st.startsWith('nm_') ? 'flesh_hook' : 'hook_chain';
      this.spawnProjectile(f, f.x + dir * 24, f.y - 22, dir * 820, 0, 12, sp.damage, -460, -180, 0.45, sp.accentColor, hookKind, false, false, { status: sp.status, statusDuration: sp.statusDuration });
      return;
    }

    // 4. Beams & Eyegaze
    if (
      st === 'coil_beam' ||
      st === 'beholder_beam' ||
      st === 'eye_shock' ||
      st === 'nm_am_gaze' ||
      st === 'nm_mw_gaze' ||
      st === 'nm_nh_gaze' ||
      st === 'nm_ca_gaze' ||
      st === 'nm_ns_gaze' ||
      st === 'nm_vp_gaze'
    ) {
      sound.playZap();
      const endX = dir === 1 ? Math.min(b.right - 20, f.x + sp.rangeMax) : Math.max(b.left + 20, f.x - sp.rangeMax);
      const y = f.y - 24;
      this.hazards.push({
        id: this.nextHazardId++,
        ownerId: f.id,
        team: f.team,
        x: f.x + dir * 20,
        y,
        endX,
        endY: y,
        radius: 18,
        delay: 0,
        maxDelay: 0.01,
        duration: 0.3,
        damage: sp.damage,
        knockbackY: sp.knockbackY,
        ragdollForce: sp.ragdollForce,
        color: sp.accentColor,
        kind: 'beam_line',
        triggered: true,
        hitIds: new Set(),
      });
      this.checkBeamHits(f, f.x + dir * 20, y, endX, y, sp, !!sp.unblockable, 40);
      return;
    }

    // 5. Area Traps / Hazards / Rain / Prisons / Eclipses / Quakes
    if (
      st.includes('quake') ||
      st.includes('rain') ||
      st.includes('blood') ||
      st.includes('prison') ||
      st.includes('eclipse') ||
      st.includes('tendril') ||
      st.includes('spikes') ||
      st.includes('mine') ||
      st.includes('meteor') ||
      st.includes('blizzard') ||
      st.includes('sky') ||
      st.includes('klone') ||
      st.includes('demonfire') ||
      st.includes('corpse') ||
      st.includes('roots') ||
      st === 'holy_smite' ||
      st === 'solar_burst' ||
      st === 'mk_fuj_gust' ||
      st === 'beholder_vortex' ||
      st === 'mk_shin_blast' ||
      st === 'wendigo_chill' ||
      st === 'lich_nova'
    ) {
      sound.playMagicCast('arcane');
      const hx = Math.max(b.left + 64, Math.min(b.right - 64, target ? target.x : f.x + dir * 130));
      const hKind: HazardZone['kind'] =
        st.includes('rain') || st.includes('blood')
          ? 'blood_rain_cloud'
          : st.includes('prison')
            ? 'bone_cage_trap'
            : st.includes('eclipse')
              ? 'eclipse_shroud'
              : st.includes('tendril')
                ? 'void_tendril_pit'
                : st.includes('spikes') || st.includes('roots')
                  ? 'bone_spikes'
                  : st.includes('blizzard') || st.includes('chill')
                    ? 'frost_zone'
                    : st.includes('gust') || st.includes('vortex')
                      ? 'wind_cyclone'
                      : st.includes('sky') || st.includes('smite')
                        ? 'lightning_pillar'
                        : st.includes('meteor')
                          ? 'meteor'
                          : 'hellfire_pillar';
      this.hazards.push({
        id: this.nextHazardId++,
        ownerId: f.id,
        team: f.team,
        x: hx,
        y: b.floorY,
        radius: Math.max(78, Math.min(135, sp.rangeMax * 0.45)),
        delay: 0.28,
        maxDelay: 0.28,
        duration: hKind === 'blood_rain_cloud' || hKind === 'frost_zone' ? 2.2 : 0.6,
        damage: sp.damage,
        knockbackY: sp.knockbackY,
        ragdollForce: sp.ragdollForce,
        color: sp.accentColor,
        kind: hKind,
        triggered: false,
        hitIds: new Set(),
        status: sp.status,
        statusDuration: sp.statusDuration,
      });
      return;
    }

    // 6. Projectile / Volley / Flask / Knife / Skull / Eye casters
    if (
      st.includes('bolt') ||
      st.includes('volley') ||
      st.includes('barrage') ||
      st.includes('knife') ||
      st.includes('fan') ||
      st.includes('fireball') ||
      st.includes('flask') ||
      st.includes('acid') ||
      st.includes('spit') ||
      st.includes('wisps') ||
      st.includes('swarm') ||
      st.includes('fire') ||
      st.includes('snowball') ||
      st.includes('sand') ||
      st.includes('hurl') ||
      st.includes('lance') ||
      st.includes('skewer') ||
      st.includes('cinders') ||
      st.includes('harvest') ||
      st.includes('possess')
    ) {
      sound.playMagicCast('fire');
      const count = st.includes('barrage') || st.includes('volley') || st.includes('fan') || st.includes('swarm') ? 3 : 1;
      const pKind: Projectile['kind'] =
        st.includes('knife') || st.includes('fan')
          ? 'steel_fan'
          : st.includes('flask') || st.includes('acid') || st.includes('spit')
            ? 'acid_orb'
            : st.includes('lance') || st.includes('skewer')
              ? 'lance'
              : st.includes('snowball')
                ? 'ice_ball'
                : st.includes('wisps') || st.includes('harvest') || st.includes('possess')
                  ? 'soul_skull'
                  : 'fireball';
      for (let i = 0; i < count; i++) {
        const vy = count > 1 ? (i - 1) * 70 : 0;
        this.spawnProjectile(f, f.x + dir * 24, f.y - 22, dir * 640, vy, 11, Math.round(sp.damage / Math.max(1, count * 0.7)), sp.knockbackX, sp.knockbackY, sp.ragdollForce, sp.accentColor, pKind, st.includes('wisps'), false, { status: sp.status, statusDuration: sp.statusDuration });
      }
      return;
    }

    // 7. Roars / Screams / Choirs / Cones
    if (st.includes('roar') || st.includes('howl') || st.includes('screech') || st.includes('choir') || st.includes('bell') || st === 'mk_sin_lev') {
      sound.playMonsterRoar(true);
      this.spawnRing(f.x, f.y - 20, sp.rangeMax, sp.accentColor, 0.38, 6);
      this.spawnStarburst(f.x, f.y - 24, 95, sp.accentColor, 10, 0.24);
      for (const other of this.fighters) {
        if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) <= sp.rangeMax) {
          this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, !!sp.unblockable, sp.accentColor, sp.status ?? 'daze', sp.statusDuration ?? 2.0);
        }
      }
      return;
    }

    // 8. Dash / Dive / Rush / Cyclone / Maw / Slash melee arts (remaining styles)
    sound.playSlash(true);
    this.spawnAfterimage(f, sp.accentColor);
    f.vx = dir * 680;
    if (st.includes('dive') || st.includes('leap') || st.includes('vault') || st.includes('drop') || st.includes('flip') || st.includes('pounce') || st.includes('swoop')) {
      f.vy = -320;
      f.grounded = false;
    }
    this.spawnSlashArc(f.x + dir * 30, f.y - 20, Math.min(110, sp.rangeMax * 0.7), sp.accentColor, dir, st.includes('cyclone') || st.includes('spin') || st.includes('sweep') ? 'spin' : st.includes('slam') ? 'slam' : 'slash');
    for (const other of this.fighters) {
      if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) <= Math.max(92, sp.rangeMax * 0.65)) {
        f.pendingHitTargetIds.add(other.id);
        this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, !!sp.unblockable, sp.accentColor, sp.status, sp.statusDuration);
      }
    }
  }

  private onSpecialTick(f: Fighter, sp: SpecialAttackDef, dt: number) {
    if (
      sp.style === 'dash_slash' ||
      sp.style === 'shield_charge' ||
      sp.style === 'pitchfork_lunge' ||
      sp.style === 'blood_frenzy' ||
      sp.style === 'goblin_rush' ||
      sp.style === 'pounce_maul' ||
      sp.style === 'mk_ice_slide' ||
      sp.style === 'mk_electric_fly' ||
      sp.style === 'mk_dragon_kick' ||
      sp.style === 'mk_shao_charge' ||
      sp.style === 'mk_nitro_kick' ||
      sp.style === 'mk_shadow_kick' ||
      sp.style === 'mk_demon_dash' ||
      sp.style === 'mk_reptile_slide' ||
      sp.style === 'mk_kano_ball' ||
      sp.style === 'dbz_kaioken_rush' ||
      sp.style === 'dbz_lightning_rush' ||
      sp.style === 'dbz_shining_sword' ||
      sp.style === 'dbz_nova_strike' ||
      sp.style === 'dbz_gigantic_lariat' ||
      sp.style === 'dbz_buu_buu_spike' ||
      sp.style === 'dbz_bio_absorption' ||
      sp.style === 'op_red_hawk' ||
      sp.style === 'op_king_kong_gun' ||
      sp.style === 'op_oni_giri' ||
      sp.style === 'op_king_of_hell' ||
      sp.style === 'op_diable_jambe' ||
      sp.style === 'op_concasse' ||
      sp.style === 'op_ifrit_boef_burst' ||
      sp.style === 'op_sky_walk_barrage' ||
      sp.style === 'op_thunder_bagua' ||
      sp.style === 'op_flame_bagua_dragon' ||
      sp.style === 'csm_iaido_demon_slash' ||
      sp.style === 'opm_normal_punch' ||
      sp.style === 'opm_serious_punch' ||
      sp.style === 'opm_monster_calamity_fist' ||
      sp.style === 'jjk_cleave_render' ||
      sp.style === 'jjk_divergent_fist' ||
      sp.style === 'jjk_black_flash_chain' ||
      sp.style === 'jjk_soul_split_black_flash' ||
      sp.style === 'zealot_dash' ||
      sp.style === 'crusader_ram' ||
      sp.style === 'arena_rush' ||
      sp.style === 'orc_charge' ||
      sp.style === 'bull_stampede' ||
      sp.style === 'crimson_iaido' ||
      sp.style === 'mk_kit_squarewave' ||
      sp.style === 'mk_noob_slide' ||
      sp.style === 'feral_pounce' ||
      sp.style === 'talon_dive' ||
      sp.style === 'wyvern_swoop' ||
      sp.style === 'wendigo_pounce' ||
      sp.style === 'plague_lunge' ||
      sp.style === 'nm_ms_pounce'
    ) {
      if (Math.random() < dt * 32) {
        this.spawnAfterimage(f, sp.accentColor);
      }
      if (Math.random() < 0.72) {
        const pKind = sp.style === 'mk_ice_slide' ? 'shard' : sp.style === 'mk_dragon_kick' || sp.style === 'mk_demon_dash' || sp.style === 'op_red_hawk' || sp.style === 'op_diable_jambe' ? 'ember' : 'spark';
        this.spawnParticle(f.x, f.y - 18, -f.vx * 0.1, 0, sp.accentColor, 4.5, 0.24, pKind);
      }
      for (const other of this.fighters) {
        if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && !f.pendingHitTargetIds.has(other.id)) {
          if (Math.hypot(other.x - f.x, other.y - f.y) < 82) {
            f.pendingHitTargetIds.add(other.id);
            const res = this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, !!sp.unblockable, sp.accentColor, sp.status, sp.statusDuration);
            if (sp.style === 'dbz_bio_absorption' && res.finalDamage > 0 && !res.parried) {
              const absorbHeal = Math.max(8, Math.round(res.finalDamage * 0.55));
              f.hp = Math.min(f.maxHp, f.hp + absorbHeal);
              sound.playHeal();
              this.spawnFloater(f.x, f.y - 62, `+${absorbHeal} ABSORB!`, sp.accentColor, 1.05);
            }
          }
        }
      }
    } else if (
      sp.style === 'flurry' ||
      sp.style === 'whirlwind' ||
      sp.style === 'tornado_kick' ||
      sp.style === 'panic_flail' ||
      sp.style === 'spear_wall' ||
      sp.style === 'mk_bicycle_kick' ||
      sp.style === 'mk_tele_flurry' ||
      sp.style === 'guest_glove_slash' ||
      sp.style === 'op_gum_gatling' ||
      sp.style === 'op_ashura_dead_mans_game' ||
      sp.style === 'csm_chainsaw_eviscerate' ||
      sp.style === 'csm_hero_of_hell_blitz' ||
      sp.style === 'opm_consec_punches' ||
      sp.style === 'opm_machine_gun_blows' ||
      sp.style === 'jjk_dismantle_barrage' ||
      sp.style === 'rapid_jabs' ||
      sp.style === 'blossom_flurry' ||
      sp.style === 'wolf_frenzy' ||
      sp.style === 'ghoul_flurry' ||
      sp.style === 'mk_scorp_spin' ||
      sp.style === 'axe_cyclone' ||
      sp.style === 'red_cyclone' ||
      sp.style === 'hydra_thrash'
    ) {
      if (sp.style === 'mk_bicycle_kick' || sp.style === 'csm_hero_of_hell_blitz' || sp.style === 'opm_consec_punches') {
        f.vx = f.facing * 270;
      }
      if (Math.random() < dt * 20) {
        sound.playSlash(false);
        this.spawnSlashArc(f.x + (Math.random() - 0.5) * 36, f.y - 18, sp.rangeMax * 0.65, sp.accentColor, f.facing, 'flurry');
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) < sp.rangeMax) {
            this.applyHitWithEffects(f, other, Math.round(sp.damage * 0.28), sp.knockbackX * 0.35, sp.knockbackY * 0.45, sp.ragdollForce * 0.3, f.x, false, sp.accentColor, sp.status, sp.statusDuration);
          }
        }
      }
    } else if (sp.style === 'flame_jet' || sp.style === 'dragon_fire' || sp.style === 'ice_breath' || sp.style === 'mk_inferno_breath' || sp.style === 'hydra_cone' || sp.style === 'lich_breath') {
      const isIce = sp.style === 'ice_breath' || sp.style === 'lich_breath';
      if (Math.random() < dt * 45) {
        this.spawnParticle(
          f.x + f.facing * 24,
          f.y - 22,
          f.facing * (350 + Math.random() * 140),
          (Math.random() - 0.5) * 90,
          isIce ? (Math.random() < 0.5 ? '#bae6fd' : '#38bdf8') : Math.random() < 0.5 ? '#fb923c' : '#fde047',
          7 + Math.random() * 5,
          0.35,
          isIce ? 'shard' : 'ember'
        );
      }
      if (!f.specialDidTrigger || f.actionTimer > sp.activeTime * 0.5) {
        if (f.actionTimer > sp.activeTime * 0.5) f.pendingHitTargetIds.clear();
        f.specialDidTrigger = true;
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && !f.pendingHitTargetIds.has(other.id)) {
            const dx = other.x - f.x;
            if (Math.sign(dx || f.facing) === f.facing && Math.abs(dx) < sp.rangeMax && Math.abs(other.y - f.y) < 75) {
              f.pendingHitTargetIds.add(other.id);
              this.applyHitWithEffects(
                f,
                other,
                Math.round(sp.damage * 0.52),
                sp.knockbackX * 0.6,
                sp.knockbackY,
                sp.ragdollForce,
                f.x,
                false,
                sp.accentColor,
                sp.status ?? (isIce ? 'freeze' : sp.style === 'mk_inferno_breath' ? 'hellfire' : 'burn'),
                sp.statusDuration ?? (isIce ? 1.8 : 2.5)
              );
            }
          }
        }
      }
    } else if (sp.style === 'sun_slam' || sp.style === 'launcher_slam' || sp.style === 'execution_dive' || sp.style === 'opm_rocket_stomp' || sp.style === 'raider_leap' || sp.style === 'gargoyle_drop' || sp.style === 'glacier_slam' || sp.style === 'lich_dive' || sp.style === 'demon_dive' || sp.style === 'mk_jade_slam') {
      if (!f.specialDidTrigger && (f.grounded || f.actionTimer >= sp.activeTime * 0.85)) {
        f.specialDidTrigger = true;
        sound.playExplosion();
        this.trauma = Math.min(1, this.trauma + 0.45);
        this.spawnBloom(f.x, f.y + 8, sp.rangeMax * 1.15, sp.accentColor, 0.28, 0.82);
        this.spawnRing(f.x, f.y + 12, sp.rangeMax, sp.accentColor, 0.35, 6);
        this.spawnBurst(f.x, f.y + 12, sp.accentColor, 20, 300, 'spark');
        for (const other of this.fighters) {
          if (isHostile(f, other, this.ffaMode) && other.action !== 'dead' && Math.hypot(other.x - f.x, other.y - f.y) < sp.rangeMax) {
            this.applyHitWithEffects(f, other, sp.damage, sp.knockbackX, sp.knockbackY, sp.ragdollForce, f.x, !!sp.unblockable, sp.accentColor, sp.status, sp.statusDuration);
          }
        }
      }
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

      if (p.homing) {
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

      if (p.kind === 'boomerang_scythe' || p.kind === 'razor_glaive' || p.kind === 'death_saucer') {
        p.rotation += dt * (p.kind === 'death_saucer' ? 24 : 18);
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
      } else if (p.kind === 'shuriken' || p.kind === 'steel_fan' || p.kind === 'wrath_hammer' || p.kind === 'chainsaw_disc') {
        p.rotation += dt * (p.kind === 'wrath_hammer' ? 18 : p.kind === 'chainsaw_disc' ? 28 : 22);
      } else {
        p.rotation = Math.atan2(p.vy, p.vx);
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 8) p.trail.shift();

      if (Math.random() < dt * 28) {
        this.spawnParticle(p.x, p.y, -p.vx * 0.08, -p.vy * 0.08, p.color, 3, 0.22, 'ember');
      }
      if ((p.kind === 'gum_fist' || p.kind === 'psychic_debris' || p.kind === 'sword_slash_arc') && Math.random() < dt * 24) {
        this.spawnParticle(
          p.x,
          p.y,
          -p.vx * 0.14 + (Math.random() - 0.5) * 45,
          -p.vy * 0.14 - 20,
          p.kind === 'gum_fist' ? '#fca5a5' : p.color,
          p.kind === 'psychic_debris' ? 3.4 : 2.6,
          0.2,
          p.kind === 'psychic_debris' ? 'shard' : 'spark'
        );
      }

      // Arena bounds check
      if (p.x < bounds.left || p.x > bounds.right || p.y > bounds.floorY) {
        if (
          p.kind === 'fireball' ||
          p.kind === 'acid_flask' ||
          p.kind === 'sand_grenade' ||
          p.kind === 'acid_orb' ||
          p.kind === 'spirit_bomb' ||
          p.kind === 'death_ball' ||
          p.kind === 'eraser_orb' ||
          p.kind === 'stardust_orb' ||
          p.kind === 'ki_ghost' ||
          p.kind === 'cell_jr' ||
          p.kind === 'ill_rain_bolt' ||
          p.kind === 'hollow_purple' ||
          p.kind === 'baku_blast' ||
          p.kind === 'cosmic_gamma' ||
          p.kind === 'black_flash_orb' ||
          p.kind === 'fire_kick'
        ) {
          sound.playExplosion();
          const impactX = Math.max(bounds.left + 20, Math.min(bounds.right - 20, p.x));
          const impactY = Math.min(p.y, bounds.floorY);
          const isMegaOrb =
            p.kind === 'spirit_bomb' ||
            p.kind === 'death_ball' ||
            p.kind === 'eraser_orb' ||
            p.kind === 'hollow_purple' ||
            p.kind === 'cosmic_gamma' ||
            p.kind === 'baku_blast';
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
        if (p.kind !== 'boomerang_scythe' && p.kind !== 'razor_glaive' && p.kind !== 'death_saucer') continue;
      }

      // Hit check
      let consumed = false;
      const projAttacker = { id: p.ownerId, team: p.team } as Fighter;
      for (const target of this.fighters) {
        if (!isHostile(projAttacker, target, this.ffaMode) || target.action === 'dead' || p.hitIds.has(target.id)) continue;
        const r = getFighterRadius(target) + p.radius;
        if (Math.hypot(target.x - p.x, target.y - 16 - p.y) <= r) {
          p.hitIds.add(target.id);
          let kbX = p.knockbackX;
          let originX = p.x - p.vx * 0.1;
          if ((p.kind === 'hook_chain' || p.kind === 'flesh_hook') && owner) {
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
          const pRes = this.applyHitWithEffects(owner, target, p.damage, kbX, p.knockbackY, p.ragdollForce, originX, p.kind === 'spirit_bomb' || p.kind === 'death_ball' || p.kind === 'eraser_orb' || p.kind === 'stardust_orb', p.color, p.status, p.statusDuration);
          if (owner && pRes.finalDamage > 0 && !pRes.parried) {
            owner.comboWindowTimer = 1.15;
            owner.comboCount += 1;
            owner.comboDisplayTimer = 1.5;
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
            p.kind === 'cursed_eye' ||
            p.kind === 'spirit_bomb' ||
            p.kind === 'death_ball' ||
            p.kind === 'eraser_orb' ||
            p.kind === 'stardust_orb' ||
            p.kind === 'ki_ghost' ||
            p.kind === 'ki_orb' ||
            p.kind === 'cell_jr' ||
            p.kind === 'ill_rain_bolt' ||
            p.kind === 'hollow_purple' ||
            p.kind === 'baku_blast' ||
            p.kind === 'cosmic_gamma' ||
            p.kind === 'black_flash_orb' ||
            p.kind === 'fire_kick';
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
              const isMegaOrb =
                p.kind === 'spirit_bomb' ||
                p.kind === 'death_ball' ||
                p.kind === 'eraser_orb' ||
                p.kind === 'stardust_orb' ||
                p.kind === 'hollow_purple' ||
                p.kind === 'cosmic_gamma' ||
                p.kind === 'baku_blast';
              this.spawnBloom(p.x, p.y, isMegaOrb ? 190 : 88, p.color, 0.28, 0.9);
              this.spawnRing(p.x, p.y, isMegaOrb ? 150 : 75, p.color, 0.3, isMegaOrb ? 6 : 4);
              this.spawnBurst(p.x, p.y, p.color, isMegaOrb ? 26 : 14, isMegaOrb ? 350 : 220, 'ember');
              if (isMegaOrb || p.kind === 'black_flash_orb') {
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
        if (h.kind === 'void_vortex' || h.kind === 'wind_cyclone' || h.kind === 'unlimited_void' || h.kind === 'tatsumaki_meteor') {
          for (const f of this.fighters) {
            if (isHostile(hazardOwner, f, this.ffaMode) && f.action !== 'dead') {
              const dist = Math.hypot(h.x - f.x, h.y - f.y);
              if (dist < h.radius * 1.45 && dist > 10) {
                const pull = h.kind === 'unlimited_void' ? 680 : 520;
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
        // Lingering ground hazard ticks & Anime Domain / Flurry slashes
        if (
          h.kind === 'ashura_slashes' ||
          h.kind === 'blood_rain_spears' ||
          h.kind === 'malevolent_shrine' ||
          h.kind === 'chimera_shadow_garden' ||
          h.kind === 'unlimited_void'
        ) {
          if (Math.random() < dt * (h.kind === 'malevolent_shrine' ? 28 : 18)) {
            if (h.kind === 'malevolent_shrine' || h.kind === 'ashura_slashes') {
              const rx = h.x + (Math.random() - 0.5) * h.radius * 1.65;
              const ry = bounds.floorY - 22 - Math.random() * 88;
              this.spawnSlashArc(rx, ry, 42 + Math.random() * 24, h.color, Math.random() < 0.5 ? 1 : -1, Math.random() < 0.5 ? 'slash' : 'backhand', Math.floor(Math.random() * 3));
            } else {
              const sy = h.kind === 'blood_rain_spears' ? bounds.floorY - 170 : bounds.floorY - 12 - Math.random() * 75;
              this.spawnParticle(
                h.x + (Math.random() - 0.5) * h.radius * 1.6,
                sy,
                (Math.random() - 0.5) * 40,
                h.kind === 'blood_rain_spears' ? 380 : -65,
                h.color,
                3.2,
                0.38,
                h.kind === 'blood_rain_spears' ? 'blood' : 'ember'
              );
            }
          }
          const owner = this.fighters.find((f) => f.id === h.ownerId) ?? null;
          for (const f of this.fighters) {
            if (isHostile(hazardOwner, f, this.ffaMode) && f.action !== 'dead' && Math.hypot(f.x - h.x, f.y - bounds.floorY) <= h.radius) {
              if (h.kind === 'unlimited_void') {
                f.stunTimer = Math.max(f.stunTimer, 0.35);
                f.dazeTimer = Math.max(f.dazeTimer, 0.8);
                f.hp = Math.max(1, f.hp - 18 * dt);
              } else if (h.kind === 'chimera_shadow_garden') {
                f.rootTimer = Math.max(f.rootTimer, 0.5);
                f.slowTimer = Math.max(f.slowTimer, 1.0);
                f.hp = Math.max(1, f.hp - 16 * dt);
              } else {
                f.bleedTimer = Math.max(f.bleedTimer, 1.4);
                f.hp = Math.max(1, f.hp - (h.kind === 'malevolent_shrine' ? 28 : 20) * dt);
                if (owner && Math.random() < dt * 2.5 && this.goreEnabled) {
                  this.spawnBloodSpray(f.x, f.y - 20, Math.random() < 0.5 ? 1 : -1, 4, false, false);
                }
              }
            }
          }
        }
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

  private triggerHazardExplosion(h: HazardZone, bounds: ArenaBounds) {
    const owner = this.fighters.find((f) => f.id === h.ownerId) ?? null;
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
      h.kind === 'hellzone_converge' ||
      h.kind === 'galactic_donut' ||
      h.kind === 'meteor_pillar' ||
      h.kind === 'counter_barrier' ||
      h.kind === 'bajrang_fist' ||
      h.kind === 'flame_bagua' ||
      h.kind === 'serious_table_flip' ||
      h.kind === 'tatsumaki_meteor' ||
      h.kind === 'gamma_ray_burst' ||
      h.kind === 'unlimited_void' ||
      h.kind === 'malevolent_shrine';

    if (isMajorCataclysm) {
      sound.playExplosion();
      this.trauma = Math.min(1, this.trauma + 0.65);
      this.addGroundDecal(h.x, bounds.floorY - 2, h.radius * 0.72, h.color);
      this.spawnBloom(h.x, h.y - 24, h.radius * 1.9, h.color, 0.36, 0.95);
      this.spawnStarburst(h.x, h.y - 26, Math.max(95, h.radius * 0.95), h.color, 12, 0.28);
      if (
        h.kind === 'lightning_pillar' ||
        h.kind === 'flame_bagua' ||
        h.kind === 'gamma_ray_burst' ||
        h.kind === 'unlimited_void' ||
        h.kind === 'malevolent_shrine' ||
        h.kind === 'bajrang_fist'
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
      h.kind === 'void_tendril_pit' ||
      h.kind === 'control_ritual' ||
      h.kind === 'blood_rain_spears' ||
      h.kind === 'curse_nail_pin' ||
      h.kind === 'ashura_slashes' ||
      h.kind === 'chimera_shadow_garden'
    ) {
      sound.playBoneCrunch();
      this.trauma = Math.min(1, this.trauma + 0.46);
      this.addGroundDecal(h.x, bounds.floorY - 2, h.radius * 0.68, h.kind === 'chimera_shadow_garden' ? '#090b10' : '#7f1d1d');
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
        h.kind === 'dream_spikes' ||
        h.kind === 'bone_cage_trap' ||
        h.kind === 'abyssal_maw_trap' ||
        h.kind === 'curse_nail_pin' ||
        h.kind === 'serious_table_flip'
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
          h.kind === 'dream_spikes' ||
          h.kind === 'abyssal_maw_trap' ||
          h.kind === 'bone_cage_trap' ||
          h.kind === 'void_tendril_pit' ||
          h.kind === 'ashura_slashes' ||
          h.kind === 'control_ritual' ||
          h.kind === 'blood_rain_spears' ||
          h.kind === 'curse_nail_pin' ||
          h.kind === 'chimera_shadow_garden';
        if (h.kind === 'vine_trap') f.slowTimer = Math.max(f.slowTimer, 2.4);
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
          sound.playMonsterRoar(false);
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
    const isKrushing = attacker ? this.krushingActiveIds.has(attacker.id) : false;
    const chargeBoost = attacker && attacker.action === 'special_active' ? this.specialChargeBoost.get(attacker.id) ?? 1 : 1;
    const scaledDamage = Math.round(rawDamage * (attacker ? getFighterDamageMultiplier(attacker) : 1) * chargeBoost);
    const scaledKbX = Math.round(kbX * (1 + (chargeBoost - 1) * 0.55));
    const res = resolveHit(attacker, defender, scaledDamage, scaledKbX, kbY, ragdollForce, originX, unblockable, isKrushing);
    if (res.finalDamage <= 0 && !res.parried && !res.blocked && !res.guardBroken) return res;

    const hitDir = defender.x >= originX ? 1 : -1;

    if (res.parried) {
      sound.playBlock(true);
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.065);
      this.spawnRing(defender.x, defender.y - 18, 78, '#fde047', 0.28, 4.5);
      this.spawnBloom(defender.x + defender.facing * 14, defender.y - 18, 95, '#fef08a', 0.22, 0.85);
      this.spawnStarburst(defender.x + defender.facing * 14, defender.y - 18, 92, '#fef08a', 10, 0.22);
      this.spawnBurst(defender.x + defender.facing * 14, defender.y - 18, '#fef08a', 16, 260, 'spark');
      this.spawnFloater(defender.x, defender.y - 58, 'PARRY!', '#fde047', 1.2);
      this.awardEvolutionXp(defender, 24);
      if (Math.random() < 0.42) this.speakLine(defender, 'clash');
      if (attacker && attacker.action !== 'dead') {
        applyImpulseToFighter(attacker, (attacker.x >= defender.x ? 1 : -1) * 260, -140, 0.5);
      }
    } else if (res.blocked) {
      sound.playBlock(false);
      this.spawnBurst(defender.x + defender.facing * 14, defender.y - 18, '#cbd5e1', 9, 175, 'spark');
      this.spawnFloater(defender.x, defender.y - 50, `${res.finalDamage} BLK`, '#94a3b8', 0.85);
      this.awardEvolutionXp(defender, 6);
    } else {
      if (res.guardBroken) {
        sound.playGuardBreak();
        this.hitstopTimer = Math.max(this.hitstopTimer, 0.085);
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
        this.spawnFloater(defender.x - 16, defender.y - 68, 'COUNTER!', '#fb923c', 0.95);
      }
      if (res.airJuggle >= 2) {
        this.spawnFloater(defender.x + 22, defender.y - 64, `JUGGLE x${res.airJuggle}`, '#38bdf8', 0.92);
      }

      const heavy = res.finalDamage >= 28 || res.killed || res.ragdollTriggered || res.shatteredIce || res.krushingBlow || res.guardBroken;
      sound.playHit(heavy);
      if (heavy) {
        this.hitstopTimer = Math.max(this.hitstopTimer, res.krushingBlow ? 0.11 : res.killed ? 0.08 : 0.05);
        this.trauma = Math.min(1, this.trauma + (res.krushingBlow ? 0.65 : res.killed ? 0.55 : 0.3));
        this.spawnBloom(defender.x, defender.y - 18, res.krushingBlow ? 165 : res.killed ? 140 : 85, res.krushingBlow ? '#fbbf24' : vfxColor, 0.24, 0.85);
        this.spawnRing(defender.x, defender.y - 18, res.krushingBlow ? 105 : 68, res.krushingBlow ? '#fbbf24' : vfxColor, 0.22, res.krushingBlow ? 4.5 : 3);
        if (res.krushingBlow || res.guardBroken || res.finalDamage >= 42) {
          this.spawnStarburst(defender.x, defender.y - 18, res.krushingBlow ? 120 : 85, res.krushingBlow ? '#fbbf24' : vfxColor, 10, 0.22);
        }
      }
      this.spawnBurst(defender.x, defender.y - 18, vfxColor, heavy ? 18 : 9, heavy ? 290 : 175, 'spark');

      // Blood & Gore directional spray!
      if (this.goreEnabled) {
        this.spawnBloodSpray(defender.x, defender.y - 20, hitDir, heavy ? 18 : 8, heavy, res.killed);
      }

      this.spawnFloater(
        defender.x + (Math.random() - 0.5) * 34,
        defender.y - 44 + (Math.random() - 0.5) * 14,
        `${res.finalDamage}${heavy ? '!' : ''}`,
        res.krushingBlow ? '#fbbf24' : heavy ? '#fbbf24' : '#f8fafc',
        res.krushingBlow ? 1.4 : heavy ? 1.25 : 0.95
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
    kind: Particle['kind']
  ) {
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
    p.gravity = kind === 'smoke' ? -45 : kind === 'blood' || kind === 'gore' ? 980 : kind === 'shard' ? 700 : 280;
    p.drag = kind === 'smoke' ? 0.94 : kind === 'blood' ? 0.99 : 0.97;
    p.kind = kind;
    p.angle = Math.random() * Math.PI * 2;
    p.spin = (Math.random() - 0.5) * 14;
    p.bounces = kind === 'gore' ? 2 : 0;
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
    });
  }

  // ==================== RENDERER ====================
  private render() {
    const ctx = this.ctx;
    const s = this.getViewScale();
    const worldW = this.width / s;
    ctx.save();
    ctx.scale(this.dpr * s, this.dpr * s);

    // Trauma camera shake
    const shakeMag = this.trauma * this.trauma * 16;
    const shakeX = shakeMag > 0.1 ? (Math.random() * 2 - 1) * shakeMag : 0;
    const shakeY = shakeMag > 0.1 ? (Math.random() * 2 - 1) * shakeMag : 0;

    ctx.translate(shakeX, shakeY);

    const bounds = this.getBounds();
    this.renderBackdrop(ctx, bounds);
    this.renderGroundDecals(ctx, bounds);
    this.renderHazards(ctx, bounds);

    // Draw fighters sorted so dead ragdolls render behind active duelists
    const sorted = [...this.fighters].sort((a, b) => (a.action === 'dead' ? -1 : 1) - (b.action === 'dead' ? -1 : 1));
    for (const f of sorted) {
      this.renderFighter(ctx, f);
    }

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

  private renderHazards(ctx: CanvasRenderingContext2D, b: ArenaBounds) {
    for (const h of this.hazards) {
      ctx.save();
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
      } else if ((h.kind === 'ki_beam' || h.kind === 'corkscrew_beam') && h.endX !== undefined && h.endY !== undefined) {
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
          // Kamehameha / Final Flash surging mouth ring at emitter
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
        } else if (h.kind === 'hellzone_converge') {
          // 6 hovering golden Hellzone Grenade orbs closing inward
          ctx.globalAlpha = 0.92;
          const ringR = Math.max(1, h.radius * (1.05 - prog * 0.72));
          for (let k = 0; k < 6; k++) {
            const ang = (k * Math.PI * 2) / 6 + prog * 1.4;
            const ox = h.x + Math.cos(ang) * ringR;
            const oy = h.y - 24 + Math.sin(ang) * ringR * 0.6;
            ctx.fillStyle = h.color;
            ctx.beginPath();
            ctx.arc(ox, oy, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(ox, oy, 5, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (h.kind === 'galactic_donut') {
          ctx.globalAlpha = 0.92;
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.ellipse(h.x, h.y - 16, Math.max(0.5, h.radius * (1 - prog * 0.55)), 24, 0, 0, Math.PI * 2);
          ctx.stroke();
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
        } else if (h.kind === 'bajrang_fist') {
          const dropY = b.floorY - (1 - prog) * 320 - 44;
          ctx.globalAlpha = 0.96;
          ctx.fillStyle = '#7f1d1d';
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(h.x, dropY, 46, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#f97316';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(h.x, dropY, 54, 0, Math.PI * 2);
          ctx.stroke();
        } else if (h.kind === 'tatsumaki_meteor') {
          const my = b.floorY - (1 - prog) * 440 - 30;
          ctx.globalAlpha = 0.95;
          ctx.fillStyle = '#334155';
          ctx.strokeStyle = '#4ade80';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(h.x, my, 34, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (h.kind === 'gamma_ray_burst') {
          ctx.globalAlpha = 0.85;
          ctx.fillStyle = '#020617';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(h.x, h.y - 30, 14 + prog * 18, 0, Math.PI * 2);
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
        } else if (h.kind === 'bone_spikes' || h.kind === 'bone_hand_grip' || h.kind === 'dream_spikes') {
          ctx.globalAlpha = Math.max(0, h.duration / 0.55);
          ctx.fillStyle = h.kind === 'dream_spikes' ? '#991b1b' : h.kind === 'bone_hand_grip' ? '#d4d4d8' : '#d1fae5';
          ctx.strokeStyle = h.color;
          ctx.lineWidth = 2;
          for (let k = -2; k <= 2; k++) {
            const sx = h.x + k * 24;
            const sh = (h.kind === 'dream_spikes' ? 76 : 66) - Math.abs(k) * 12;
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
        } else if (h.kind === 'final_explosion') {
          const alpha = Math.max(0, Math.min(1, h.duration / 0.45));
          const rad = Math.max(1, h.radius * (1.15 - alpha * 0.35));
          ctx.globalAlpha = alpha * 0.34;
          ctx.fillStyle = h.color;
          ctx.beginPath();
          ctx.arc(h.x, h.y, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 5;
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
        } else if (h.kind === 'galactic_donut') {
          const alpha = Math.max(0, Math.min(1, h.duration / 1.4));
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.ellipse(h.x, h.y - 16, 42, 16, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          ctx.stroke();
        } else if (h.kind === 'bajrang_fist' || h.kind === 'serious_table_flip') {
          const alpha = Math.max(0, Math.min(1, h.duration / 0.55));
          ctx.globalAlpha = alpha;
          ctx.fillStyle = h.kind === 'bajrang_fist' ? '#dc2626' : '#475569';
          ctx.strokeStyle = h.kind === 'bajrang_fist' ? '#fbbf24' : '#f8fafc';
          ctx.lineWidth = 3.5;
          for (let k = -2; k <= 2; k++) {
            const sx = h.x + k * 28;
            const sh = h.kind === 'bajrang_fist' ? 84 - Math.abs(k) * 14 : 96 - Math.abs(k) * 15;
            ctx.beginPath();
            ctx.moveTo(sx - 14, b.floorY);
            ctx.lineTo(sx - 4 + k * 4, b.floorY - sh);
            ctx.lineTo(sx + 14, b.floorY);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        } else if (h.kind === 'flame_bagua' || h.kind === 'gamma_ray_burst') {
          const alpha = Math.max(0, Math.min(1, h.duration / 0.6));
          ctx.globalAlpha = alpha * 0.45;
          ctx.fillStyle = h.color;
          ctx.beginPath();
          ctx.arc(h.x, b.floorY - 40, h.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 4;
          ctx.stroke();
        } else if (h.kind === 'ashura_slashes' || h.kind === 'malevolent_shrine') {
          const alpha = Math.max(0, Math.min(1, h.duration / 0.8));
          ctx.globalAlpha = alpha * 0.28;
          ctx.fillStyle = h.kind === 'malevolent_shrine' ? '#7f1d1d' : '#581c87';
          ctx.beginPath();
          ctx.ellipse(h.x, b.floorY + 2, h.radius, 18, 0, 0, Math.PI * 2);
          ctx.fill();
          if (h.kind === 'malevolent_shrine') {
            ctx.globalAlpha = alpha * 0.85;
            ctx.strokeStyle = '#dc2626';
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.moveTo(h.x - 42, b.floorY);
            ctx.lineTo(h.x - 36, b.floorY - 88);
            ctx.moveTo(h.x + 42, b.floorY);
            ctx.lineTo(h.x + 36, b.floorY - 88);
            ctx.moveTo(h.x - 56, b.floorY - 82);
            ctx.lineTo(h.x + 56, b.floorY - 82);
            ctx.moveTo(h.x - 48, b.floorY - 64);
            ctx.lineTo(h.x + 48, b.floorY - 64);
            ctx.stroke();
          }
        } else if (h.kind === 'unlimited_void') {
          const alpha = Math.max(0, Math.min(1, h.duration / 0.9));
          ctx.globalAlpha = alpha * 0.34;
          ctx.fillStyle = '#020617';
          ctx.beginPath();
          ctx.arc(h.x, b.floorY - 56, h.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = '#60a5fa';
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(h.x, b.floorY - 56, h.radius * 0.52, 0, Math.PI * 2);
          ctx.stroke();
        } else if (h.kind === 'chimera_shadow_garden') {
          const alpha = Math.max(0, Math.min(1, h.duration / 0.9));
          ctx.globalAlpha = alpha * 0.82;
          ctx.fillStyle = '#090b10';
          ctx.beginPath();
          ctx.ellipse(h.x, b.floorY + 2, h.radius, 14, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 2.5;
          ctx.stroke();
        } else if (h.kind === 'control_ritual' || h.kind === 'curse_nail_pin' || h.kind === 'blood_rain_spears' || h.kind === 'tatsumaki_meteor') {
          const alpha = Math.max(0, Math.min(1, h.duration / 0.65));
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = h.color;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(h.x, b.floorY + 1, h.radius * 0.9, 12, 0, 0, Math.PI * 2);
          ctx.stroke();
          for (let k = -2; k <= 2; k++) {
            const nx = h.x + k * 24;
            ctx.beginPath();
            ctx.moveTo(nx, b.floorY);
            ctx.lineTo(nx, b.floorY - 62);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }
  }

  private renderFighter(ctx: CanvasRenderingContext2D, f: Fighter) {
    const b = this.getBounds();
    const isInspected = f.id === this.inspectedFighterId && this.phase === 'playing';
    renderFullCharacter(ctx, f, b.floorY, isInspected, this.goreEnabled);
  }

  private renderProjectiles(ctx: CanvasRenderingContext2D) {
    for (const p of this.projectiles) {
      // Tethered chain/sinew line for hook_chain & flesh_hook
      if (p.kind === 'hook_chain' || p.kind === 'flesh_hook') {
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
      } else if (p.kind === 'wrath_hammer') {
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-p.radius, 0);
        ctx.lineTo(p.radius * 0.5, 0);
        ctx.stroke();
        ctx.fillStyle = '#94a3b8';
        ctx.strokeStyle = '#090b10';
        ctx.lineWidth = 1.8;
        ctx.fillRect(p.radius * 0.15, -p.radius * 0.72, p.radius * 0.75, p.radius * 1.44);
        ctx.strokeRect(p.radius * 0.15, -p.radius * 0.72, p.radius * 0.75, p.radius * 1.44);
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(p.radius * 0.52, 0, 3.2, 0, Math.PI * 2);
        ctx.fill();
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
      } else if (p.kind === 'death_saucer') {
        ctx.globalAlpha = 0.42;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.radius * 1.45, p.radius * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#f0abfc';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.radius, p.radius * 0.32, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.radius * 0.5, p.radius * 0.16, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'ki_ghost') {
        ctx.globalAlpha = 0.88;
        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -2, p.radius * 0.78, Math.PI, 0);
        ctx.lineTo(p.radius * 0.78, p.radius * 0.8);
        ctx.lineTo(0, p.radius * 0.45);
        ctx.lineTo(-p.radius * 0.78, p.radius * 0.8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Mischievous Kamikaze Ghost eyes & grin
        ctx.fillStyle = '#090b10';
        ctx.fillRect(2, -5, 3, 3);
        ctx.fillRect(-5, -5, 3, 3);
        ctx.fillRect(-3, 0, 6, 2.5);
      } else if (p.kind === 'spirit_bomb' || p.kind === 'death_ball' || p.kind === 'eraser_orb' || p.kind === 'stardust_orb') {
        const outerCol = p.kind === 'stardust_orb' ? '#38bdf8' : p.color;
        ctx.globalAlpha = 0.32;
        ctx.fillStyle = outerCol;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 1.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.78;
        ctx.fillStyle = p.kind === 'death_ball' ? '#f97316' : p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 1.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = p.kind === 'death_ball' ? '#7f1d1d' : '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 0.65, 0, Math.PI * 2);
        ctx.fill();
        if (p.kind === 'stardust_orb') {
          ['#f472b6', '#fde047', '#4ade80'].forEach((sc, idx) => {
            const ang = performance.now() * 0.01 + idx * 2.1;
            ctx.fillStyle = sc;
            ctx.beginPath();
            ctx.arc(Math.cos(ang) * p.radius * 0.72, Math.sin(ang) * p.radius * 0.72, 4, 0, Math.PI * 2);
            ctx.fill();
          });
        }
      } else if (p.kind === 'cell_jr') {
        // Homing miniature emerald Cell Jr. bio-clone projectile
        ctx.globalAlpha = 0.42;
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 1.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#0ea5e9';
        ctx.strokeStyle = '#166534';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 0.78, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Twin bio-crown fins
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.moveTo(-4, -6);
        ctx.lineTo(-10, -15);
        ctx.lineTo(1, -8);
        ctx.lineTo(-9, 14);
        ctx.lineTo(-2, 6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(3, -3, 4, 2.5);
        ctx.fillRect(3, 1.5, 4, 2.5);
      } else if (p.kind === 'ill_rain_bolt') {
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(-3, 0, p.radius * 1.65, p.radius * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.moveTo(-16, -3.5);
        ctx.lineTo(18, 0);
        ctx.lineTo(-16, 3.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(-8, -1.5);
        ctx.lineTo(13, 0);
        ctx.lineTo(-8, 1.5);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'gum_fist') {
        // Long crimson-aura rubber tether back toward caster + cel-shaded fist
        const owner = this.fighters.find((f) => f.id === p.ownerId);
        if (owner) {
          ctx.restore();
          ctx.save();
          ctx.strokeStyle = '#fca5a5';
          ctx.lineWidth = 6.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(owner.x, owner.y - 22);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
          ctx.strokeStyle = '#090b10';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
        }
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#090b10';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 0.95, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === 'sword_slash_arc' || p.kind === 'dismantle_slash') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.kind === 'dismantle_slash' ? 6 : 8;
        ctx.beginPath();
        ctx.arc(-6, 0, p.radius, -1.25, 1.25);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      } else if (p.kind === 'chainsaw_disc') {
        ctx.fillStyle = '#94a3b8';
        ctx.strokeStyle = '#090b10';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 0.88, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f97316';
        for (let t = 0; t < 8; t++) {
          const ang = (t * Math.PI * 2) / 8;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang - 0.16) * p.radius * 0.8, Math.sin(ang - 0.16) * p.radius * 0.8);
          ctx.lineTo(Math.cos(ang) * p.radius * 1.28, Math.sin(ang) * p.radius * 1.28);
          ctx.lineTo(Math.cos(ang + 0.16) * p.radius * 0.8, Math.sin(ang + 0.16) * p.radius * 0.8);
          ctx.closePath();
          ctx.fill();
        }
      } else if (p.kind === 'blood_spear' || p.kind === 'control_spear') {
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#090b10';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-22, -3);
        ctx.lineTo(24, 0);
        ctx.lineTo(-22, 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === 'cursing_fox') {
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-16, -9);
        ctx.lineTo(22, 0);
        ctx.lineTo(-16, 9);
        ctx.lineTo(-10, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(4, -3.5, 5, 2.5);
        ctx.fillRect(4, 1.5, 5, 2.5);
      } else if (p.kind === 'psychic_debris') {
        ctx.fillStyle = '#475569';
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-p.radius, -p.radius * 0.6);
        ctx.lineTo(p.radius * 0.9, -p.radius * 0.8);
        ctx.lineTo(p.radius, p.radius * 0.7);
        ctx.lineTo(-p.radius * 0.7, p.radius * 0.9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === 'hollow_purple' || p.kind === 'cosmic_gamma' || p.kind === 'baku_blast' || p.kind === 'black_flash_orb') {
        ctx.globalAlpha = 0.36;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 1.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = p.kind === 'black_flash_orb' ? '#090b10' : p.color;
        ctx.strokeStyle = p.kind === 'black_flash_orb' ? '#ef4444' : '#ffffff';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === 'nue_bolt' || p.kind === 'shockwave_fist' || p.kind === 'incinerate_bolt' || p.kind === 'fire_kick') {
        ctx.globalAlpha = 0.42;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.radius * 1.65, p.radius * 0.9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(2, 0, p.radius * 0.85, p.radius * 0.45, 0, 0, Math.PI * 2);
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
    // 1. Dash Afterimages (full anatomical silhouette trace)
    for (const a of this.afterimages) {
      if (!a.active || a.points.length < 11) continue;
      const p = a.points;
      const alpha = (1 - a.life / a.maxLife) * 0.36;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = a.color;
      ctx.beginPath();
      ctx.arc(p[0].x, p[0].y, 7.5 * a.scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = a.color;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 10 * a.scale;
      ctx.beginPath();
      ctx.moveTo(p[1].x, p[1].y);
      ctx.lineTo(p[2].x, p[2].y);
      ctx.stroke();

      ctx.lineWidth = 5.5 * a.scale;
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

    for (const p of this.particles) {
      if (!p.active || (p.kind !== 'spark' && p.kind !== 'ember')) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = p.color;
      if (p.kind === 'spark') {
        ctx.fillRect(-p.size * 1.6, -p.size * 0.35, p.size * 3.2, p.size * 0.7);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Slash Arcs & Thrust Pierces (varied directional blades + glowing tapered ribbons)
    for (const s of this.slashes) {
      if (!s.active) continue;
      const t = s.life / s.maxLife;
      ctx.save();
      ctx.translate(s.x, s.y);
      if (s.tilt) ctx.rotate(s.tilt);

      if (s.kind === 'thrust' || s.kind === 'kick' || s.kind === 'dropkick') {
        const len = s.radius * (0.78 + t * 0.45);
        const dir = s.facing;
        const wedge = s.kind === 'thrust' ? 0.95 : 1.32;
        ctx.globalAlpha = (1 - t) * 0.68;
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
        ctx.quadraticCurveTo(len * 0.5 * dir, -s.thickness * 0.36 * (1 - t), len * dir, 0);
        ctx.quadraticCurveTo(len * 0.5 * dir, s.thickness * 0.36 * (1 - t), 0, 0);
        ctx.fill();
      } else {
        const a0 = Math.min(s.startAngle, s.endAngle);
        const a1 = Math.max(s.startAngle, s.endAngle);
        ctx.globalAlpha = (1 - t) * 0.48;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.thickness * 2.2 * (1 - t * 0.55);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, s.radius, a0, a1);
        ctx.stroke();

        ctx.globalAlpha = 1 - t;
        ctx.lineWidth = s.thickness * 1.15 * (1 - t * 0.65);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.2 * (1 - t);
        ctx.stroke();

        if (s.kind === 'claw' || s.kind === 'flurry') {
          ctx.globalAlpha = (1 - t) * 0.85;
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 4.2 * (1 - t * 0.6);
          ctx.beginPath();
          ctx.arc(0, 0, s.radius * 0.76, a0 + 0.1, a1 - 0.1);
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

    // Shockwave Rings (soft outer halo + crisp wavefront)
    for (const r of this.rings) {
      if (!r.active) continue;
      const t = r.life / Math.max(0.01, r.maxLife);
      const curR = Math.max(0.5, r.radius + (r.maxRadius - r.radius) * (1 - Math.pow(1 - t, 3)));
      ctx.save();
      ctx.globalAlpha = Math.max(0, (1 - t) * 0.4);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = Math.max(0.5, r.width * 2.2 * (1 - t * 0.4));
      ctx.beginPath();
      ctx.arc(r.x, r.y, curR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.lineWidth = Math.max(0.5, r.width * (1 - t * 0.5));
      ctx.stroke();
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
