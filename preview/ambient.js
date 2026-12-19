/* Ambient: a quiet, folky bed under the voices. Nothing is recorded into it.
   Phrases from Mark's own charango recording follow one another (each rings into the next, with the
   odd breath of silence), set back in a soft room, with sparkles of percussion (shaker, woodblock,
   tingsha) and sparse chimes tuned to the charango's key (A minor pentatonic). */
const Ambient = (() => {
  const LOOPS = [['loop01', 11.27], ['loop02', 10.32], ['loop03', 8.67], ['loop04', 7.65], ['loop05', 12.85], ['loop06', 11.97],
    ['loop07', 10.32], ['loop08', 11.04], ['loop09', 9.07], ['loop10', 12.36], ['loop11', 12.85], ['loop12', 7.91]];
  const TAIL = 1.6;                                   // each phrase ends with notes left ringing for this long
  const PENTA = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1318.5];
  const BELL = [[1, 1, 3.2], [2.76, .35, 1.6], [5.4, .16, .8], [8.93, .07, .4]];
  const TING = [[1, 1, 5], [2.32, .5, 3.5], [4.25, .25, 2], [6.63, .12, 1.2]];
  let ac = null, master = null, bed = null, sparkBus = null, revIn = null, noiseBuf = null;
  const bufs = new Map(); let loading = null;
  let seed = '', seat = 0, on = false, stopT = null, outroT = null, sched = null;
  let nextPhrase = 0, nextShaker = 0, nextBlock = 0, nextTing = 0, nextChime = 0, recent = [];
  const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const enabled = () => { try { return localStorage.getItem('ss-ambient') !== 'off'; } catch (e) { return true; } };
  const setEnabled = v => { try { localStorage.setItem('ss-ambient', v ? 'on' : 'off'); } catch (e) {} if (!v) stop(.8); };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];

  function room(sec) {
    const sr = ac.sampleRate, n = Math.floor(sr * sec), b = ac.createBuffer(2, n, sr);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let l = 0; for (let i = 0; i < n; i++) { const t = i / n; l += ((Math.random() * 2 - 1) - l) * (0.7 - 0.55 * t); d[i] = l * Math.pow(1 - t, 3); } }
    return b;
  }
  function build() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ac = new AC();
    master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
    revIn = ac.createGain(); const rev = ac.createConvolver(); rev.buffer = room(3.2); const wet = ac.createGain(); wet.gain.value = .55; revIn.connect(rev); rev.connect(wet); wet.connect(master);
    // the charango sits back: a little softened, a little room
    bed = ac.createGain(); bed.gain.value = .9; const soft = ac.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 5200; soft.Q.value = .3;
    bed.connect(soft); const bDry = ac.createGain(); bDry.gain.value = .8; soft.connect(bDry); bDry.connect(master); const bSend = ac.createGain(); bSend.gain.value = .35; soft.connect(bSend); bSend.connect(revIn);
    sparkBus = ac.createGain(); sparkBus.gain.value = .9; const sDry = ac.createGain(); sDry.gain.value = .5; sparkBus.connect(sDry); sDry.connect(master); sparkBus.connect(revIn);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    return true;
  }
  function load() {
    if (loading) return loading;
    const base = (document.currentScript && document.currentScript.src) ? '' : '';
    loading = Promise.all(LOOPS.map(async ([name]) => {
      try { const ab = await (await fetch(`loops/${name}.mp3`)).arrayBuffer(); const b = await new Promise((res, rej) => { const p = ac.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); }); bufs.set(name, b); } catch (e) {}
    }));
    return loading;
  }
  const out = (bus, panTo) => { if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = panTo; p.connect(bus); return p; } return bus; };
  // one charango phrase
  function phrase(t) {
    const ready = LOOPS.filter(([n]) => bufs.has(n) && !recent.includes(n)); if (!ready.length) return t + 1.5;
    // each voice leans towards its own few phrases, so the bed shifts a little when the story changes hands
    const lean = ready.filter(([n], k) => (hash(seed + n) + seat) % 3 === 0);
    const [name, dur] = Math.random() < .6 && lean.length ? pick(lean) : pick(ready);
    recent.push(name); if (recent.length > 4) recent.shift();
    const src = ac.createBufferSource(); src.buffer = bufs.get(name);
    const g = ac.createGain(); g.gain.value = rnd(.75, 1); src.connect(g); g.connect(out(bed, rnd(-.3, .3)));
    src.start(t);
    const breath = Math.random() < .25 ? rnd(2, 5) : rnd(0, .6);   // now and then, a little silence
    return t + dur - TAIL + breath;
  }
  function strike(t, f, level, partials, panTo) {
    const o0 = ac.createGain(); o0.gain.value = level; o0.connect(out(sparkBus, panTo));
    partials.forEach(([r, a, d]) => {
      if (f * r > 10000) return;
      const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * r;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .004); g.gain.setTargetAtTime(0, t + .004, d / 4);
      o.connect(g); g.connect(o0); o.start(t); o.stop(t + d * 1.5 + .1);
    });
  }
  function shake(t, level, len, panTo) {      // a seed-pod shaker grain
    const s = ac.createBufferSource(); s.buffer = noiseBuf; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = rnd(6500, 9000); bp.Q.value = 1.2;
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + len * .35); g.gain.exponentialRampToValueAtTime(.0005, t + len);
    s.connect(bp); bp.connect(g); g.connect(out(sparkBus, panTo)); s.start(t, Math.random() * .8); s.stop(t + len + .05);
  }
  function block(t, level, panTo) {           // a soft wooden knock
    const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(rnd(700, 950), t); o.frequency.exponentialRampToValueAtTime(rnd(480, 600), t + .06);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + .002); g.gain.exponentialRampToValueAtTime(.0005, t + .12);
    o.connect(g); g.connect(out(sparkBus, panTo)); o.start(t); o.stop(t + .15);
  }
  function schedule(until) {
    while (nextPhrase < until) nextPhrase = phrase(nextPhrase);
    while (nextShaker < until) {          // a short figure: 2–6 soft grains
      const n = 2 + Math.floor(Math.random() * 5), gap = rnd(.11, .2), p = rnd(-.6, .6), lv = rnd(.05, .09);
      for (let i = 0; i < n; i++) shake(nextShaker + i * gap + rnd(-.01, .01), lv * (i % 2 ? .6 : 1), rnd(.05, .09), p);
      nextShaker += rnd(3.5, 9);
    }
    while (nextBlock < until) { const p = rnd(-.5, .5); block(nextBlock, .11, p); if (Math.random() < .4) block(nextBlock + rnd(.2, .35), .07, p); nextBlock += rnd(7, 16); }
    while (nextTing < until) { strike(nextTing, 1318.5 * pick([1, 1.335]), .035, TING, rnd(-.4, .4)); nextTing += rnd(16, 32); }
    while (nextChime < until) {
      const n = Math.random() < .35 ? 2 + Math.floor(Math.random() * 2) : 1; let t = nextChime;
      for (let i = 0; i < n; i++) { strike(t, pick(PENTA.slice(5)), (n > 1 ? .04 : .055) * rnd(.6, 1), BELL, rnd(-.7, .7)); t += rnd(.15, .4); }
      nextChime += rnd(5, 12);
    }
  }
  function pump() { schedule(ac.currentTime + 2); }
  function begin() {
    const now = ac.currentTime;
    nextPhrase = now + .3; nextShaker = now + rnd(1, 3); nextBlock = now + rnd(4, 8); nextTing = now + rnd(6, 12); nextChime = now + rnd(.2, 1.2);
    pump(); clearInterval(sched); sched = setInterval(pump, 400);
  }
  // level is the bed under the voices; with intro, it opens fuller and settles down after a few seconds
  function start(storySeed, voiceSeat = 0, level = .22, intro = false) {
    if (!enabled()) return;
    if (!ac && !build()) return;
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    clearTimeout(stopT); clearTimeout(outroT);
    const fresh = !on; seed = storySeed; seat = voiceSeat; on = true;
    const now = ac.currentTime; master.gain.cancelScheduledValues(now);
    if (intro && fresh) { master.gain.setTargetAtTime(level * 2.2, now, .8); master.gain.setTargetAtTime(level, now + 7, 2.2); }
    else master.gain.setTargetAtTime(level, now, 1.2);
    if (!fresh) return;
    load().then(() => { if (on) begin(); });
    if (bufs.size) begin();
  }
  function voice(voiceSeat) { seat = voiceSeat; }
  function outro(level = .5, hold = 8, fade = 7) {
    if (!ac || !on) return; on = false;
    const now = ac.currentTime; master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(level, now, 1.2); master.gain.setTargetAtTime(0, now + hold, fade / 3);
    clearTimeout(outroT); outroT = setTimeout(() => { if (!on) { clearInterval(sched); ac.suspend().catch(() => {}); } }, (hold + fade) * 1000 + 1500);
  }
  function stop(fade = 2.5) {
    if (!ac || !on) return; on = false; clearInterval(sched);
    master.gain.cancelScheduledValues(ac.currentTime); master.gain.setTargetAtTime(0, ac.currentTime, fade / 3);
    clearTimeout(stopT); stopT = setTimeout(() => { if (!on) ac.suspend().catch(() => {}); }, fade * 1000 + 1500);
  }
  // for rendering a sample offline
  async function _prerender(sec, storySeed = 'sample', level = .22) {
    build(); seed = storySeed; await load(); master.gain.value = level;
    nextPhrase = .2; nextShaker = 1.5; nextBlock = 5; nextTing = 9; nextChime = .6; schedule(sec);
  }
  return {start, voice, stop, outro, enabled, setEnabled, _prerender, get on() { return on; }};
})();
