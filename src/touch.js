// On-screen controls for phones and tablets, and full screen.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), $ = id => document.getElementById(id), root = document.documentElement;
export const isTouch = () => matchMedia('(pointer: coarse)').matches;
export const isPortrait = () => innerHeight > innerWidth;
const canFull = () => !!(root.requestFullscreen || root.webkitRequestFullscreen), isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement), installed = () => navigator.standalone || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches && !isFull();
// must be called from a tap, click or key press. Phones also turn sideways where the browser allows it.
export async function goFull() { if (!canFull() || isFull() || installed()) return; try { await (root.requestFullscreen || root.webkitRequestFullscreen).call(root, { navigationUI: 'hide' }); if (isTouch()) await screen.orientation?.lock?.('landscape'); } catch {} }
const leaveFull = () => (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);

export function makeTouch(input, cfg, onLeave) {
  const V = input.touch, pad = $('tSteer'), knob = $('tKnob'); let id = null, x0 = 0;
  // steering: put a thumb down anywhere on the pad and slide it; the pad's own centre is wherever the thumb landed
  const steer = e => { const r = pad.getBoundingClientRect(), half = r.width * .3, v = clamp((e.clientX - x0) / half, -1, 1); V.steer = -v; knob.style.transform = `translate(calc(-50% + ${v * half}px),-50%)`; };
  const centre = () => { id = null; V.steer = 0; knob.style.transform = ''; pad.classList.remove('o'); };
  pad.addEventListener('pointerdown', e => { if (id !== null) return; e.preventDefault(); id = e.pointerId; const r = pad.getBoundingClientRect(); x0 = clamp(e.clientX, r.left + r.width * .3, r.right - r.width * .3); pad.setPointerCapture(id); pad.classList.add('o'); steer(e); });
  pad.addEventListener('pointermove', e => { if (e.pointerId === id) steer(e); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, e => { if (e.pointerId === id) centre(); });
  const holds = [['tGas', 'gas'], ['tBrake', 'brake'], ['tBoost', 'boost']]; for (const [el, k] of holds) { const b = $(el), off = () => { V[k] = false; b.classList.remove('o'); }; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); V[k] = true; b.classList.add('o'); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, off); }
  for (const [el, k] of [['tPause', 'pause'], ['tCam', 'camera'], ['tReset', 'reset'], ['tUp', 'gup'], ['tDown', 'gdown']]) $(el).addEventListener('pointerdown', e => { e.preventDefault(); input.taps.add(k); });
  $('touch').addEventListener('contextmenu', e => e.preventDefault());
  input.releaseTouch = () => { if (id !== null) centre(); for (const [el, k] of holds) { V[k] = false; $(el).classList.remove('o'); } };
  addEventListener('blur', input.releaseTouch);

  const tip = $('tip'); let hide = 0; const flip = () => { if (canFull()) { isFull() ? leaveFull() : goFull(); return; } tip.textContent = 'For full screen on iPhone: tap Share, then Add to Home Screen, and open the game from there.'; tip.classList.add('s'); clearTimeout(hide); hide = setTimeout(() => tip.classList.remove('s'), 7000); };
  $('full').onclick = e => { flip(); e.currentTarget.blur(); }; if (installed()) $('full').hidden = true;
  addEventListener('keydown', e => { if (e.code === 'KeyF' && !e.repeat && !input.capture && cfg.brakeKey !== 'KeyF') flip(); });
  for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, () => { $('full').querySelector('span').textContent = isFull() ? 'Exit full screen' : 'Full screen'; if (!isFull()) onLeave(); });
}
