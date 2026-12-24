// On-screen controls for phones and tablets, and full screen.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), $ = id => document.getElementById(id), root = globalThis.document?.documentElement;
export const isTouch = () => matchMedia('(pointer: coarse)').matches;
export const isPortrait = () => innerHeight > innerWidth;
const canFull = () => !!(root.requestFullscreen || root.webkitRequestFullscreen), isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement), installed = () => navigator.standalone || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches && !isFull();
// must be called from a tap, click or key press. Phones also turn sideways where the browser allows it.
export async function goFull() { if (!canFull() || isFull() || installed()) return; try { await (root.requestFullscreen || root.webkitRequestFullscreen).call(root, { navigationUI: 'hide' }); if (isTouch()) await screen.orientation?.lock?.('landscape'); } catch {} }
const leaveFull = () => (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);

// how far a pedal is pressed, 0 to 1, for a thumb at height y: nothing in the bottom fifth, everything in the top quarter
export const pedalAt = (y, top, height) => clamp(((top + height - y) / height - .2) / .55, 0, 1);

export function makeTouch(input, cfg, onLeave) {
  const V = input.touch, pad = $('tSteer'), knob = $('tKnob'); let id = null, x0 = 0;
  // steering: put a thumb down anywhere on the pad and slide it; the pad's own centre is wherever the thumb landed
  const steer = e => { const r = pad.getBoundingClientRect(), half = r.width * .3, v = clamp((e.clientX - x0) / half, -1, 1); V.steer = -v; knob.style.transform = `translate(calc(-50% + ${v * half}px),-50%)`; };
  const centre = () => { id = null; V.steer = 0; knob.style.transform = ''; pad.classList.remove('o'); };
  pad.addEventListener('pointerdown', e => { if (id !== null) return; e.preventDefault(); id = e.pointerId; const r = pad.getBoundingClientRect(); x0 = clamp(e.clientX, r.left + r.width * .3, r.right - r.width * .3); pad.setPointerCapture(id); pad.classList.add('o'); steer(e); });
  pad.addEventListener('pointermove', e => { if (e.pointerId === id) steer(e); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, e => { if (e.pointerId === id) centre(); });
  const pedals = [['tGas', 'gas'], ['tBrake', 'brake']].map(([el, k]) => {
    const b = $(el), num = b.querySelector('b'); let pid = null;
    const set = v => { V[k] = v; b.style.setProperty('--v', v); num.textContent = pid === null ? '' : Math.round(v * 100) + '%'; b.classList.toggle('o', pid !== null); }, off = () => { pid = null; set(0); };
    const move = e => { const r = b.getBoundingClientRect(); set(pedalAt(e.clientY, r.top, r.height)); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); if (pid !== null) return; pid = e.pointerId; b.setPointerCapture(pid); move(e); });
    b.addEventListener('pointermove', e => { if (e.pointerId === pid) move(e); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, e => { if (e.pointerId === pid) off(); }); return off;
  });
  { const b = $('tBoost'), off = () => { V.boost = false; b.classList.remove('o'); }; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); V.boost = true; b.classList.add('o'); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, off); pedals.push(off); }
  for (const [el, k] of [['tPause', 'pause'], ['tCam', 'camera'], ['tReset', 'reset'], ['tUp', 'gup'], ['tDown', 'gdown']]) $(el).addEventListener('pointerdown', e => { e.preventDefault(); input.taps.add(k); });
  $('touch').addEventListener('contextmenu', e => e.preventDefault());
  input.releaseTouch = () => { if (id !== null) centre(); for (const off of pedals) off(); };
  addEventListener('blur', input.releaseTouch);

  const tip = $('tip'); let hide = 0; const flip = () => { if (canFull()) { isFull() ? leaveFull() : goFull(); return; } tip.textContent = 'For full screen on iPhone: tap Share, then Add to Home Screen, and open the game from there.'; tip.classList.add('s'); clearTimeout(hide); hide = setTimeout(() => tip.classList.remove('s'), 7000); };
  $('full').onclick = e => { flip(); e.currentTarget.blur(); }; if (installed()) $('full').hidden = true;
  addEventListener('keydown', e => { if (e.code === 'KeyF' && !e.repeat && !input.capture && cfg.brakeKey !== 'KeyF') flip(); });
  for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, () => { $('full').querySelector('span').textContent = isFull() ? 'Exit full screen' : 'Full screen'; if (!isFull()) onLeave(); });
}
