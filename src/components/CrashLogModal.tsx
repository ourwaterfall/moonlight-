import React, { useEffect, useState } from 'react';
import { clearCrashLog, CrashEntry, formatCrashLog, getCrashLog, onCrashLogChange } from '../game/crashLog';

/** Settings > Crash log: the last 20 errors/crashes saved on this device, with copy and clear. */
export const CrashLogModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [entries, setEntries] = useState<CrashEntry[]>(() => getCrashLog());
  const [copied, setCopied] = useState(false);
  useEffect(() => onCrashLogChange(() => setEntries(getCrashLog())), []);

  const copy = async () => {
    const text = formatCrashLog(entries);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      // Clipboard API can be blocked in some WebViews: fall back to a selectable textarea copy
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        setCopied(true);
      } catch {
        /* nothing more we can do */
      }
      ta.remove();
    }
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-[70] bg-black/70 flex items-center justify-center p-3" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Crash log"
        className="w-full max-w-lg max-h-[85dvh] flex flex-col bg-[#121621] border border-white/15 rounded-lg text-stone-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <h2 className="font-display text-lg font-bold text-amber-300">Crash log</h2>
          <button type="button" onClick={onClose} className="px-2 py-1 text-sm text-stone-300 hover:text-white cursor-pointer">
            Close
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 text-xs font-mono space-y-2" data-testid="crash-log-list">
          {entries.length === 0 && <p className="text-stone-400 font-sans text-sm">No crashes recorded on this device.</p>}
          {[...entries].reverse().map((e, i) => (
            <div key={`${e.t}-${i}`} className="bg-white/5 rounded p-2">
              <div className="text-stone-400">
                {new Date(e.t).toLocaleString()} · <span className="text-amber-300">{e.kind}</span>
              </div>
              <div className="text-stone-100 break-words">{e.message}</div>
              {e.stack && <pre className="mt-1 text-[10px] text-stone-500 whitespace-pre-wrap break-words max-h-24 overflow-hidden">{e.stack}</pre>}
            </div>
          ))}
        </div>
        <div className="flex gap-2 px-4 py-3 border-t border-white/10">
          <button type="button" onClick={copy} className="px-3 py-2 bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm rounded cursor-pointer">
            {copied ? 'Copied' : 'Copy log'}
          </button>
          <button
            type="button"
            onClick={() => {
              clearCrashLog();
              setEntries([]);
            }}
            className="px-3 py-2 bg-white/10 hover:bg-white/15 text-stone-200 text-sm rounded cursor-pointer"
          >
            Clear
          </button>
        </div>
      </div>
    </div>
  );
};
