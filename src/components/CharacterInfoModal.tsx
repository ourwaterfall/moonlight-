import { maxCanvasDpr } from '../game/quality';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Play, Search, Shield, Sparkles, Swords, X, Zap } from 'lucide-react';
import {
  ANIME_INSPIRED_LIST,
  ARCHETYPES,
  ARCHETYPE_LIST,
  MONSTER_LIST,
  NEW_BLOOD_LIST,
  NIGHTMARE_LIST,
  ELDRITCH_LIST,
  WARRIOR_LIST,
  getFighterReferenceLabel,
  matchesFighterSearch,
} from '../game/archetypes';
import { getFighterAiProfile } from '../game/aiProfiles';
import { renderFullCharacter } from '../game/characterRenderer';
import { ArenaBounds, createFighter, NODE_HAND_R, stepFighterPhysics } from '../game/physics';
import { ArchetypeId, STATUS_EFFECT_LIST, STATUS_META } from '../game/types';
import { FighterPortrait } from './FighterPortrait';
import { WeaponGlyph } from './WeaponGlyph';

interface Props {
  initialArchetypeId: ArchetypeId;
  onClose: () => void;
  onSelectToSpawn: (id: ArchetypeId) => void;
}

type PreviewAnimMode = 'idle' | 'combo' | 'special';

const LiveCharacterPreview: React.FC<{
  archetypeId: ArchetypeId;
  animMode: PreviewAnimMode;
  specialIndex: number;
}> = ({ archetypeId, animMode, specialIndex }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 160;
    const h = 148;
    const dpr = Math.min(window.devicePixelRatio || 1, maxCanvasDpr());
    canvas.width = w * dpr;
    canvas.height = h * dpr;

    const def = ARCHETYPES[archetypeId];
    const camScale = def.scale >= 1.22 ? 0.68 : def.scale > 1.06 ? 0.84 : 0.96;
    const floorY = h / camScale - 16;
    const centerX = (w / camScale) * 0.45;
    const bounds: ArenaBounds = {
      left: 8,
      right: w / camScale - 8,
      top: 8,
      floorY,
    };

    const fighter = createFighter(archetypeId, 'crimson', centerX, floorY - 34 * def.scale, 1);
    let pauseTimer = 0.15;

    const triggerCombo = () => {
      fighter.action = 'basic_windup';
      fighter.actionTimer = 0;
      fighter.actionDuration = def.basicWindup;
    };

    const triggerSpecial = () => {
      const idx = Math.max(0, Math.min(def.specials.length - 1, specialIndex));
      const sp = def.specials[idx];
      fighter.activeSpecialIndex = idx;
      fighter.action = 'special_windup';
      fighter.actionTimer = 0;
      fighter.actionDuration = sp.windupTime;
    };

    if (animMode === 'combo') triggerCombo();
    else if (animMode === 'special') triggerSpecial();

    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      if (now - last < 32) {
        raf = requestAnimationFrame(loop);
        return;
      }
      const dt = Math.min(0.033, Math.max(0.008, (now - last) / 1000));
      last = now;

      // Drive animation state machine inside preview
      fighter.x += (centerX - fighter.x) * Math.min(1, dt * 6);
      if (animMode !== 'idle') {
        fighter.actionTimer += dt;
        if (animMode === 'combo') {
          if (fighter.action === 'basic_windup' && fighter.actionTimer >= fighter.actionDuration) {
            fighter.action = 'basic_active';
            fighter.actionTimer = 0;
            fighter.actionDuration = def.basicActive;
          } else if (fighter.action === 'basic_active' && fighter.actionTimer >= fighter.actionDuration) {
            fighter.action = 'recovery';
            fighter.actionTimer = 0;
            fighter.actionDuration = 0.2;
          } else if (fighter.action === 'recovery' && fighter.actionTimer >= fighter.actionDuration) {
            fighter.comboStep = (fighter.comboStep + 1) % Math.max(1, def.basicCombo.length);
            if (fighter.comboStep === 0) {
              fighter.action = 'idle';
              pauseTimer = 0.42;
            } else {
              triggerCombo();
            }
          } else if (fighter.action === 'idle') {
            pauseTimer -= dt;
            if (pauseTimer <= 0) triggerCombo();
          }
        } else if (animMode === 'special') {
          const idx = Math.max(0, Math.min(def.specials.length - 1, specialIndex));
          const sp = def.specials[idx];
          if (fighter.action === 'special_windup' && fighter.actionTimer >= fighter.actionDuration) {
            fighter.action = 'special_active';
            fighter.actionTimer = 0;
            fighter.actionDuration = sp.activeTime;
          } else if (fighter.action === 'special_active' && fighter.actionTimer >= fighter.actionDuration) {
            fighter.action = 'recovery';
            fighter.actionTimer = 0;
            fighter.actionDuration = sp.recoveryTime;
          } else if (fighter.action === 'recovery' && fighter.actionTimer >= fighter.actionDuration) {
            fighter.action = 'idle';
            pauseTimer = 0.48;
          } else if (fighter.action === 'idle') {
            pauseTimer -= dt;
            if (pauseTimer <= 0) triggerSpecial();
          }
        }
      }

      stepFighterPhysics(fighter, dt, bounds, false);

      // Update preview weapon trail during active frames
      if (fighter.action === 'basic_active' || fighter.action === 'special_active') {
        const hand = fighter.nodes[NODE_HAND_R];
        const spColor =
          fighter.action === 'special_active'
            ? def.specials[fighter.activeSpecialIndex]?.accentColor ?? def.glowColor
            : def.glowColor;
        fighter.weaponTrail.push({ x: hand.x, y: hand.y, color: spColor });
        if (fighter.weaponTrail.length > 7) fighter.weaponTrail.shift();
      } else if (fighter.weaponTrail.length > 0) {
        fighter.weaponTrail.shift();
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#0c1018');
      bg.addColorStop(1, '#141926');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.scale(camScale, camScale);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(10, floorY + 2);
      ctx.lineTo(w / camScale - 10, floorY + 2);
      ctx.stroke();

      renderFullCharacter(ctx, fighter, floorY, false, false);
      ctx.restore();
      ctx.restore();
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [archetypeId, animMode, specialIndex]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: 160, height: 148 }}
      className="rounded border border-white/12 bg-[#0c1018] shrink-0"
    />
  );
};

export const CharacterInfoModal: React.FC<Props> = ({
  initialArchetypeId,
  onClose,
  onSelectToSpawn,
}) => {
  const [selectedId, setSelectedId] = useState<ArchetypeId>(initialArchetypeId);
  const [viewMode, setViewMode] = useState<'codex' | 'effects'>('codex');
  const [animMode, setAnimMode] = useState<PreviewAnimMode>('combo');
  const [specialIdx, setSpecialIdx] = useState(0);
  const [tab, setTab] = useState<'all' | 'anime_inspired' | 'new_blood' | 'eldritch' | 'nightmare' | 'warriors' | 'monsters'>(
    ARCHETYPES[initialArchetypeId]?.isAnimeInspired
      ? 'anime_inspired'
      : ARCHETYPES[initialArchetypeId]?.isNewBlood
        ? 'new_blood'
        : ARCHETYPES[initialArchetypeId]?.isEldritch
          ? 'eldritch'
          : ARCHETYPES[initialArchetypeId]?.isNightmare
            ? 'nightmare'
            : 'all'
  );
  const [query, setQuery] = useState('');

  const list = useMemo(() => {
    const base =
      tab === 'anime_inspired'
        ? ANIME_INSPIRED_LIST
        : tab === 'new_blood'
          ? NEW_BLOOD_LIST
          : tab === 'eldritch'
            ? ELDRITCH_LIST
            : tab === 'nightmare'
              ? NIGHTMARE_LIST
              : tab === 'monsters'
                ? MONSTER_LIST
                : tab === 'warriors'
                  ? WARRIOR_LIST
                  : ARCHETYPE_LIST;
    const q = query.trim();
    if (!q) return base;
    return base.filter((a) => matchesFighterSearch(a, q));
  }, [tab, query]);

  const def = ARCHETYPES[selectedId];

  const handleSelectEntity = (id: ArchetypeId) => {
    setSelectedId(id);
    setSpecialIdx(0);
    setViewMode('codex');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/78 flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Fighter & Monster Codex"
      data-testid="codex-modal"
    >
      <div className="w-full max-w-5xl h-[92dvh] sm:h-[86dvh] max-h-[760px] bg-[#10131b] border border-white/15 rounded-md shadow-2xl flex flex-col overflow-hidden">
        {/* Top Header */}
        <header className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 px-3 sm:px-4 py-2.5 sm:py-3 border-b border-white/10 bg-[#0c0f16]">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <BookOpen size={17} className="text-amber-400 shrink-0" />
            <h2 className="font-display text-lg sm:text-xl font-bold tracking-wide text-stone-100 truncate">
              FIGHTER &amp; MONSTER CODEX
            </h2>
            <span className="font-mono-num text-xs text-stone-400 hidden sm:inline">
              {ANIME_INSPIRED_LIST.length} Anime · {NEW_BLOOD_LIST.length} New · {ELDRITCH_LIST.length} Eld · {WARRIOR_LIST.length} War · {MONSTER_LIST.length} Mon · {NIGHTMARE_LIST.length} NM
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-[#090b10] p-0.5 rounded border border-white/10">
              <button
                type="button"
                onClick={() => setViewMode('codex')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-xs cursor-pointer ${
                  viewMode === 'codex'
                    ? 'bg-amber-500 text-stone-950 font-bold'
                    : 'text-stone-400 hover:text-white'
                }`}
              >
                Roster ({ARCHETYPE_LIST.length})
              </button>
              <button
                type="button"
                data-testid="codex-effects-tab"
                onClick={() => setViewMode('effects')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-xs cursor-pointer ${
                  viewMode === 'effects'
                    ? 'bg-sky-500 text-stone-950 font-bold'
                    : 'text-stone-400 hover:text-white'
                }`}
              >
                {STATUS_EFFECT_LIST.length} Effects
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Codex"
              data-testid="close-codex-btn"
              className="p-1.5 text-stone-400 hover:text-white bg-white/5 hover:bg-white/10 rounded cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </header>

        {viewMode === 'effects' ? (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div>
                <h3 className="font-display text-xl font-bold text-stone-100">
                  COMBAT STATUS EFFECTS ({STATUS_EFFECT_LIST.length})
                </h3>
                <p className="text-xs text-stone-400">
                  All status ailments, crowd control, and buffs applied by combos, special arts, and arena hazards
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {STATUS_EFFECT_LIST.map((stId) => {
                const st = STATUS_META[stId];
                return (
                  <div
                    key={stId}
                    className="bg-[#151924] border border-white/10 rounded p-2.5 flex flex-col gap-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-xs font-bold flex items-center gap-1.5"
                        style={{ color: st.color }}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-xs shrink-0"
                          style={{ backgroundColor: st.color }}
                        />
                        {st.label}
                      </span>
                      <span className="font-mono-num text-[10px] text-stone-500 uppercase">
                        {stId}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-300 leading-snug">{st.summary}</p>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Main Split Layout */
          <div className="flex-1 flex flex-col sm:flex-row min-h-0 overflow-hidden">
            {/* Left Roster List */}
            <aside className="w-full sm:w-60 md:w-76 border-b sm:border-b-0 sm:border-r border-white/10 bg-[#0d1018] flex flex-col max-h-40 sm:max-h-none min-h-0 shrink-0">
              <div className="p-2.5 flex flex-col gap-2 border-b border-white/10">
                <div className="relative">
                  <Search
                    size={13}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-500"
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search fighters, references..."
                    className="w-full pl-8 pr-2.5 py-1.5 bg-[#090b10] border border-white/12 rounded text-xs text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="flex items-center gap-1 bg-[#090b10] p-0.5 rounded border border-white/10 overflow-x-auto dock-scroll">
                  <button
                    type="button"
                    onClick={() => setTab('all')}
                    className={`px-2 py-1 text-[10px] font-semibold rounded-xs cursor-pointer whitespace-nowrap shrink-0 ${
                      tab === 'all' ? 'bg-amber-500 text-stone-950' : 'text-stone-400 hover:text-white'
                    }`}
                  >
                    All ({ARCHETYPE_LIST.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('anime_inspired')}
                    className={`px-2 py-1 text-[10px] font-semibold rounded-xs cursor-pointer whitespace-nowrap shrink-0 ${
                      tab === 'anime_inspired' ? 'bg-cyan-400 text-stone-950 font-bold' : 'text-stone-400 hover:text-white'
                    }`}
                    title="Anime-Inspired Originals"
                  >
                    Anime-Inspired ({ANIME_INSPIRED_LIST.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('new_blood')}
                    className={`px-2 py-1 text-[10px] font-semibold rounded-xs cursor-pointer whitespace-nowrap shrink-0 ${
                      tab === 'new_blood' ? 'bg-violet-500 text-white' : 'text-stone-400 hover:text-white'
                    }`}
                  >
                    New ({NEW_BLOOD_LIST.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('eldritch')}
                    className={`px-2 py-1 text-[10px] font-semibold rounded-xs cursor-pointer whitespace-nowrap shrink-0 ${
                      tab === 'eldritch' ? 'bg-fuchsia-600 text-white' : 'text-stone-400 hover:text-white'
                    }`}
                    title="Eldritch & Horror"
                  >
                    Eldritch ({ELDRITCH_LIST.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('nightmare')}
                    className={`px-2 py-1 text-[10px] font-semibold rounded-xs cursor-pointer whitespace-nowrap shrink-0 ${
                      tab === 'nightmare'
                        ? 'bg-rose-600 text-white'
                        : 'text-stone-400 hover:text-white'
                    }`}
                  >
                    NM ({NIGHTMARE_LIST.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('warriors')}
                    className={`px-2 py-1 text-[10px] font-semibold rounded-xs cursor-pointer whitespace-nowrap shrink-0 ${
                      tab === 'warriors'
                        ? 'bg-amber-500 text-stone-950'
                        : 'text-stone-400 hover:text-white'
                    }`}
                  >
                    War ({WARRIOR_LIST.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('monsters')}
                    className={`px-2 py-1 text-[10px] font-semibold rounded-xs cursor-pointer whitespace-nowrap shrink-0 ${
                      tab === 'monsters'
                        ? 'bg-emerald-500 text-stone-950'
                        : 'text-stone-400 hover:text-white'
                    }`}
                  >
                    Mon ({MONSTER_LIST.length})
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-1.5 flex flex-col gap-1">
                {list.map((item) => {
                  const active = item.id === selectedId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectEntity(item.id)}
                      className={`flex items-center gap-2 px-2.5 py-1.5 rounded border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1c2333] border-amber-400 text-white'
                          : 'bg-[#121620] border-white/8 text-stone-300 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <FighterPortrait
                        archetypeId={item.id}
                        size={26}
                        className="rounded-xs border border-white/15"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold truncate">{item.name}</span>
                          <span
                            className={`text-[10px] font-mono-num px-1 rounded-xs ${
                              item.isAnimeInspired
                                ? 'bg-cyan-500/20 text-cyan-300'
                                : item.isNewBlood
                                  ? 'bg-violet-500/20 text-violet-300'
                                  : item.isEldritch
                                    ? 'bg-fuchsia-500/20 text-fuchsia-300'
                                    : item.isNightmare
                                      ? 'bg-rose-500/20 text-rose-300'
                                      : item.isMonster
                                        ? 'bg-emerald-500/15 text-emerald-300'
                                        : 'bg-white/8 text-stone-400'
                            }`}
                          >
                            {item.isAnimeInspired
                              ? 'ANIME'
                              : item.isNewBlood
                                ? 'NEW'
                                : item.isEldritch
                                  ? 'HORROR'
                                  : item.isNightmare
                                    ? 'NIGHTMARE'
                                    : item.isMonster
                                      ? 'MONSTER'
                                      : item.tier.toUpperCase()}
                          </span>
                        </div>
                        <div className="text-[10px] text-stone-400 font-mono-num truncate">
                          {item.maxHp}HP · {item.basicCombo.length} Hit Combo · {item.specials.length} Arts
                        </div>
                        <div
                          className={`text-[9px] truncate ${
                            item.inspiredBy ? 'text-amber-300/90' : 'text-stone-500'
                          }`}
                        >
                          {getFighterReferenceLabel(item)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Right Detailed Fighter/Monster Card */}
            <section className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-5 flex flex-col gap-4 sm:gap-5">
              {/* Hero Bio Row */}
              <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start">
                <div className="flex flex-col gap-2 shrink-0 max-w-full">
                  <div className="flex flex-wrap sm:flex-nowrap items-center justify-center sm:justify-start gap-2.5">
                    <FighterPortrait
                      archetypeId={def.id}
                      size={140}
                      className="rounded border border-amber-500/40"
                    />
                    <LiveCharacterPreview
                      archetypeId={def.id}
                      animMode={animMode}
                      specialIndex={specialIdx}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-1 bg-[#0b0e15] border border-white/10 rounded p-1">
                    {(['idle', 'combo', 'special'] as PreviewAnimMode[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        data-testid={`preview-anim-${mode}`}
                        onClick={() => setAnimMode(mode)}
                        className={`flex-1 flex items-center justify-center gap-1 py-1 px-2 text-[10px] font-bold uppercase rounded-xs cursor-pointer transition-colors ${
                          animMode === mode
                            ? 'bg-amber-500 text-stone-950'
                            : 'text-stone-400 hover:text-stone-100'
                        }`}
                      >
                        <Play size={9} />
                        <span>{mode}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex-1 min-w-0 flex flex-col gap-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-3xl font-bold text-stone-100 leading-none">
                          {def.name}
                        </h3>
                        <span
                          className={`px-1.5 py-0.5 rounded-xs text-[10px] font-mono-num font-bold uppercase border ${
                            def.isAnimeInspired
                              ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/45'
                              : def.isEldritch
                                ? 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/45'
                                : def.isNightmare
                                  ? 'bg-rose-500/15 text-rose-300 border-rose-500/45'
                                  : def.isNewBlood
                                    ? 'bg-violet-500/15 text-violet-300 border-violet-500/40'
                                    : def.isMonster
                                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                                      : 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                          }`}
                        >
                          {def.isAnimeInspired
                            ? 'Anime-Inspired Originals'
                            : def.isEldritch
                              ? 'Eldritch & Horror'
                              : def.isNightmare
                                ? 'Nightmare Horror'
                                : def.isNewBlood
                                  ? 'New Blood Legend'
                                  : def.isMonster
                                    ? 'Monster'
                                    : 'Warrior'}{' '}
                          · {def.tier}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-amber-300/90 mt-1 flex items-center gap-2">
                        <WeaponGlyph archetypeId={def.id} color={def.primaryColor} size={15} />
                        <span>
                          {def.title} · {def.role}
                        </span>
                      </p>
                      <p
                        data-testid="codex-reference-label"
                        className={`text-xs mt-1 font-medium ${
                          def.inspiredBy ? 'text-cyan-300' : 'text-stone-400'
                        }`}
                      >
                        {getFighterReferenceLabel(def)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectToSpawn(def.id)}
                      className="flex items-center gap-1.5 px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs rounded transition-colors cursor-pointer shrink-0"
                    >
                      <Swords size={14} />
                      <span>Select to Spawn</span>
                    </button>
                  </div>

                  <p className="text-sm text-stone-300 leading-relaxed">{def.about}</p>
                  {(def.riseAgain || def.relentless) && (
                    <p className="text-xs text-lime-300/90 leading-relaxed" data-testid="codex-passives">
                      <span className="font-bold uppercase tracking-wide">Passive:</span>{' '}
                      {[def.relentless ? 'Relentless (takes less damage and cannot be ragdolled while advancing)' : '', def.riseAgain ? 'Rise Again (gets back up once from a lethal blow)' : '']
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}

                  {/* Core Stats Grid */}
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-1">
                    <div className="bg-[#151924] border border-white/10 rounded px-2.5 py-1.5">
                      <div className="text-[10px] text-stone-400 uppercase">Max HP</div>
                      <div className="font-mono-num text-sm font-bold text-stone-100">
                        {def.maxHp}
                      </div>
                    </div>
                    <div className="bg-[#151924] border border-white/10 rounded px-2.5 py-1.5">
                      <div className="text-[10px] text-stone-400 uppercase">Attack</div>
                      <div className="font-mono-num text-sm font-bold text-amber-300">
                        {def.basicDamage}
                      </div>
                    </div>
                    <div className="bg-[#151924] border border-white/10 rounded px-2.5 py-1.5">
                      <div className="text-[10px] text-stone-400 uppercase">Reach</div>
                      <div className="font-mono-num text-sm font-bold text-stone-100">
                        {def.basicRange}
                      </div>
                    </div>
                    <div className="bg-[#151924] border border-white/10 rounded px-2.5 py-1.5">
                      <div className="text-[10px] text-stone-400 uppercase">Speed</div>
                      <div className="font-mono-num text-sm font-bold text-stone-100">
                        {def.moveSpeed}
                      </div>
                    </div>
                    <div className="bg-[#151924] border border-white/10 rounded px-2.5 py-1.5">
                      <div className="text-[10px] text-stone-400 uppercase">Guard</div>
                      <div className="font-mono-num text-sm font-bold text-sky-300">
                        {Math.round(def.blockChance * 100)}%
                      </div>
                    </div>
                    <div className="bg-[#151924] border border-white/10 rounded px-2.5 py-1.5">
                      <div className="text-[10px] text-stone-400 uppercase">Evade</div>
                      <div className="font-mono-num text-sm font-bold text-emerald-300">
                        {Math.round((def.evadeChance ?? 0.25) * 100)}%
                      </div>
                    </div>
                  </div>
                  {(() => {
                    const ai = getFighterAiProfile(def.id);
                    return (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                        <div className="bg-[#131722] border border-cyan-500/20 rounded px-2.5 py-1">
                          <div className="text-[10px] text-stone-400 uppercase">Combat IQ</div>
                          <div className="font-mono-num text-xs font-bold text-cyan-300">
                            {Math.round(ai.intelligence * 100)} / 100
                          </div>
                        </div>
                        <div className="bg-[#131722] border border-cyan-500/20 rounded px-2.5 py-1">
                          <div className="text-[10px] text-stone-400 uppercase">Reaction</div>
                          <div className="font-mono-num text-xs font-bold text-cyan-200">
                            {Math.round(ai.reactionTime * 1000)}ms
                          </div>
                        </div>
                        <div className="bg-[#131722] border border-amber-500/20 rounded px-2.5 py-1">
                          <div className="text-[10px] text-stone-400 uppercase">Grapple Style</div>
                          <div className="font-mono-num text-xs font-bold text-amber-300 capitalize">
                            {ai.preferredThrow} ({Math.round(ai.grappleTendency * 100)}%)
                          </div>
                        </div>
                        <div className="bg-[#131722] border border-violet-500/20 rounded px-2.5 py-1">
                          <div className="text-[10px] text-stone-400 uppercase">Air Pursuit</div>
                          <div className="font-mono-num text-xs font-bold text-violet-300">
                            {Math.round(ai.aerialAggression * 100)}%
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Basic Attack Combo Chain */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2 border-b border-white/10 pb-1.5">
                  <Zap size={15} className="text-amber-400" />
                  <h4 className="font-display text-base font-bold tracking-wide text-stone-100">
                    BASIC ATTACK COMBO CHAIN ({def.basicCombo.length}-HIT)
                  </h4>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {def.basicCombo.map((step, idx) => {
                    const estDmg = Math.max(2, Math.round(def.basicDamage * step.damageMult));
                    const st = step.status ? STATUS_META[step.status] : null;
                    return (
                      <div
                        key={`${step.name}-${idx}`}
                        className="bg-[#151924] border border-white/10 rounded p-2.5 flex flex-col gap-1"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono-num text-[11px] font-bold text-amber-400">
                            HIT #{idx + 1}
                          </span>
                          <span className="font-mono-num text-xs font-bold text-stone-100">
                            {estDmg} DMG
                          </span>
                        </div>
                        <div className="text-xs font-bold text-stone-100">{step.name}</div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-stone-400 font-mono-num">
                          <span>{step.animStyle.toUpperCase()}</span>
                          <span>·</span>
                          <span>KB {step.knockbackX}</span>
                          {st && (
                            <span
                              className="px-1 py-0.2 rounded-xs font-bold"
                              style={{ backgroundColor: `${st.color}22`, color: st.color }}
                            >
                              {st.label}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Special Attacks & Abilities */}
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-1.5">
                  <div className="flex items-center gap-2">
                    <Sparkles size={15} className="text-amber-400" />
                    <h4 className="font-display text-base font-bold tracking-wide text-stone-100">
                      SPECIAL ATTACKS &amp; ABILITIES ({def.specials.length})
                    </h4>
                  </div>
                  <span className="text-[11px] text-stone-400">
                    Click any special to preview its animation
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {def.specials.map((sp, spIdx) => {
                    const st = sp.status ? STATUS_META[sp.status] : null;
                    const isPreviewing = animMode === 'special' && specialIdx === spIdx;
                    return (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => {
                          setSpecialIdx(spIdx);
                          setAnimMode('special');
                        }}
                        className={`text-left bg-[#151924] hover:bg-[#1a2030] border rounded p-3 flex flex-col gap-1.5 transition-colors cursor-pointer ${
                          isPreviewing ? 'border-amber-400/75' : 'border-white/10'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-xs shrink-0"
                              style={{ backgroundColor: sp.accentColor }}
                            />
                            <span className="text-sm font-bold text-stone-100 truncate">
                              {sp.name}
                            </span>
                          </div>
                          <span className="font-mono-num text-xs font-bold text-amber-300 shrink-0">
                            {sp.damage > 0 ? `${sp.damage} DMG` : 'UTILITY'}
                          </span>
                        </div>
                        <p className="text-xs text-stone-300">{sp.description}</p>
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[10px] font-mono-num text-stone-400">
                          <span>CD {sp.cooldown.toFixed(1)}s</span>
                          <span>·</span>
                          <span>Range {sp.rangeMin}-{sp.rangeMax}</span>
                          {sp.unblockable && (
                            <span className="px-1 rounded-xs bg-red-500/20 text-red-300 font-bold">
                              UNBLOCKABLE
                            </span>
                          )}
                          {st && (
                            <span
                              className="px-1 rounded-xs font-bold flex items-center gap-1"
                              style={{ backgroundColor: `${st.color}22`, color: st.color }}
                            >
                              <Shield size={9} />
                              {st.label} ({sp.statusDuration ?? 2}s)
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Super-Meter Ultimate & Signature Finisher */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="bg-[#151924] border border-amber-400/25 rounded p-3 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono-num font-bold uppercase text-amber-400">
                      Super-Meter Ultimate
                    </span>
                    <span className="font-mono-num text-xs font-bold text-amber-300">
                      {def.ultimate.damage} DMG
                    </span>
                  </div>
                  <div className="text-sm font-bold text-stone-100">{def.ultimate.name}</div>
                  <p className="text-xs text-stone-300">{def.ultimate.description}</p>
                </div>

                <div className="bg-[#151924] border border-rose-400/25 rounded p-3 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono-num font-bold uppercase text-rose-400">
                      Signature Finisher
                    </span>
                    <span className="font-mono-num text-[10px] font-bold uppercase text-stone-400">
                      {def.finisher.style}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-stone-100">{def.finisher.name}</div>
                  <p className="text-xs text-stone-300">{def.finisher.description}</p>
                </div>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
