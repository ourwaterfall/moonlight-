// Headless smoke test: mixed fighters + creatures on the real engine (update + render against a stub canvas).
// Fails on any thrown error or NaN position/HP. Usage: npx tsx scripts/smoke.mts [simSeconds=180] [bodies=10]
const noop = () => {};
const grad = { addColorStop: noop };
const ctxProxy: any = new Proxy({}, { get(_t, prop) { if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => grad; if (prop === 'createPattern') return () => ({ setTransform: noop }); if (prop === 'measureText') return () => ({ width: 40 }); if (prop === 'getImageData') return () => ({ data: new Uint8ClampedArray(4) }); if (prop === 'canvas') return fakeCanvas(); return typeof prop === 'string' && /^[a-z]/.test(prop) ? noop : undefined; }, set() { return true; } });
function fakeCanvas(): any { return { width: 1280, height: 720, style: {}, getContext: () => ctxProxy, addEventListener: noop, removeEventListener: noop, parentElement: { clientWidth: 1280, clientHeight: 720, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }) }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }), toDataURL: () => '' }; }
const g = globalThis as any;
g.window = { devicePixelRatio: 1, innerWidth: 1280, innerHeight: 720, addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop }), localStorage: { getItem: () => null, setItem: noop, removeItem: noop } };
g.document = { createElement: () => fakeCanvas(), body: { dataset: {} }, addEventListener: noop, removeEventListener: noop, visibilityState: 'visible' };
g.ResizeObserver = class { observe() {} disconnect() {} };
g.requestAnimationFrame = () => 0;
g.cancelAnimationFrame = noop;
g.OffscreenCanvas = class { constructor() { return fakeCanvas(); } };



