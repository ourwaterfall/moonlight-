/**
 * Persistent crash log. Errors, unhandled promise rejections, React error-boundary catches and canvas
 * context losses are written to localStorage (last 20 entries) so they survive the tab being killed and
 * reloaded by the browser, and can be read and copied from Settings > Crash log.
 *
 * It also detects an unexpected exit: a "session alive" marker is set while the page is visible and cleared
 * when it is hidden or closed normally. If the marker is still there on the next load, the previous session
 * ended abruptly (usually the phone killing the tab for memory), which is logged and shown once as a toast.
 */
export interface CrashEntry {
  t: number;
  kind: 'error' | 'rejection' | 'boundary' | 'context-lost' | 'arena-fault' | 'frame-error' | 'unexpected-exit';
  message: string;
  stack?: string;
}

const LOG_KEY = 'brawlforge.crashlog';
const ALIVE_KEY = 'brawlforge.alive';
const SEEN_KEY = 'brawlforge.crashlog.seen';
const MAX_ENTRIES = 20;

function storage(): Storage | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function getCrashLog(): CrashEntry[] {
  const s = storage();
  if (!s) return [];
  try {
    const raw = s.getItem(LOG_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as CrashEntry[]) : [];
  } catch {
    return [];
  }
}

let lastMessage = '';
let lastAt = 0;
const listeners = new Set<() => void>();

export function recordCrash(kind: CrashEntry['kind'], message: unknown, stack?: unknown) {
  const s = storage();
  const msg = String((message as { message?: string })?.message ?? message ?? 'Unknown error').slice(0, 500);
  const now = Date.now();
  // Collapse bursts of the same error (a failing frame repeats 60 times a second)
  if (msg === lastMessage && now - lastAt < 3000) return;
  lastMessage = msg;
  lastAt = now;
  if (!s) return;
  try {
    const st = typeof stack === 'string' ? stack : (message as { stack?: string })?.stack;
    const log = getCrashLog();
    log.push({ t: now, kind, message: msg, stack: st ? String(st).slice(0, 1500) : undefined });
    s.setItem(LOG_KEY, JSON.stringify(log.slice(-MAX_ENTRIES)));
  } catch {
    /* quota or private mode: never let logging throw */
  }
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      /* ignore */
    }
  });
}

export function clearCrashLog() {
  const s = storage();
  try {
    s?.removeItem(LOG_KEY);
    s?.setItem(SEEN_KEY, String(Date.now()));
  } catch {
    /* ignore */
  }
  listeners.forEach((fn) => fn());
}

export function onCrashLogChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function formatCrashLog(entries = getCrashLog()): string {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown';
  const lines = entries.map((e) => `[${new Date(e.t).toISOString()}] ${e.kind}: ${e.message}${e.stack ? `\n${e.stack}` : ''}`);
  return [`Brawlforge crash log (${entries.length} entries)`, `Device: ${ua}`, '', ...lines].join('\n');
}

let pendingToast: string | null = null;

/** One-time message after a reload that followed a crash; null when there is nothing new to say. */
export function consumeCrashToast(): string | null {
  const msg = pendingToast;
  pendingToast = null;
  const s = storage();
  try {
    s?.setItem(SEEN_KEY, String(Date.now()));
  } catch {
    /* ignore */
  }
  return msg;
}

function setAlive(on: boolean) {
  const s = storage();
  try {
    if (on) s?.setItem(ALIVE_KEY, String(Date.now()));
    else s?.removeItem(ALIVE_KEY);
  } catch {
    /* ignore */
  }
}

let installed = false;

/** Global handlers; safe to call more than once and in non-browser environments (no-op there). */
export function installCrashHandlers() {
  if (installed || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
  installed = true;
  const s = storage();
  let seen = 0;
  try {
    seen = Number(s?.getItem(SEEN_KEY) ?? 0) || 0;
    if (s?.getItem(ALIVE_KEY)) {
      recordCrash('unexpected-exit', 'The previous session ended without closing normally (the browser likely killed or reloaded the tab, often for low memory).');
    }
  } catch {
    /* ignore */
  }
  const fresh = getCrashLog().filter((e) => e.t > seen);
  if (fresh.length) {
    const last = fresh[fresh.length - 1];
    pendingToast =
      last.kind === 'unexpected-exit'
        ? 'The game was closed unexpectedly last time. Low quality is on to save memory; details are in Settings > Crash log.'
        : `Recovered from an error last time (${last.message.slice(0, 80)}). Details are in Settings > Crash log.`;
  }
  window.addEventListener('error', (e: ErrorEvent) => recordCrash('error', e.message || 'Script error', e.error?.stack));
  window.addEventListener('unhandledrejection', (e: PromiseRejectionEvent) => {
    const r = e.reason as { message?: string; stack?: string } | undefined;
    recordCrash('rejection', r?.message ?? String(r), r?.stack);
  });
  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    setAlive(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', () => setAlive(document.visibilityState === 'visible'));
  }
  window.addEventListener('pagehide', () => setAlive(false));
  window.addEventListener('pageshow', () => setAlive(true));
}

/** True when the previous session ended in a crash (used to start in the safest quality tier). */
export function lastSessionCrashed(): boolean {
  return pendingToast !== null;
}
