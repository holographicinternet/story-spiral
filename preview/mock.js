/* Stand-in back end for trying Story Spiral without Supabase: add ?mock to the address.
   State lives in this browser's localStorage, shared by its tabs; each tab is a different player
   (add &as=<name> to pin one). It follows the same turn rules as the real database.        */
window.mockApi = () => {
  const KEY = 'bm-mock-db';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {circles: [], players: [], stories: [], sections: [], audio: {}}; } catch (e) { return {circles: [], players: [], stories: [], sections: [], audio: {}}; } };
  const save = db => { localStorage.setItem(KEY, JSON.stringify(db)); bc && bc.postMessage('x'); listeners.forEach(f => f()); };
  const id = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
  const COLORS = ['#FF48B0', '#3255A4', '#FFE800', '#00B5B0', '#BC75D1', '#65E849', '#62A8E5', '#FFBF00'];
  const bc = 'BroadcastChannel' in window ? new BroadcastChannel('bm-mock') : null;
  const listeners = new Set();
  if (bc) bc.onmessage = () => listeners.forEach(f => f());
  addEventListener('storage', e => { if (e.key === KEY) listeners.forEach(f => f()); });
  const as = new URLSearchParams(location.search).get('as');
  let uid = as ? 'u-' + as.toLowerCase() : sessionStorage.getItem('bm-mock-uid');
  if (!uid) { uid = 'u-' + Math.random().toString(36).slice(2, 8); sessionStorage.setItem('bm-mock-uid', uid); }
  const member = (db, c) => db.players.some(p => p.circle_id === c && p.user_id === uid);
  const nextSeat = (db, c, s) => { const seats = db.players.filter(p => p.circle_id === c).map(p => p.seat).sort((a, b) => a - b); return seats.find(x => x > s) ?? seats[0]; };
  const opened = st => Date.now() > new Date(st.turn_started_at).getTime() + st.window_minutes * 60000;
  const canSee = (db, sec) => {
    const st = db.stories.find(x => x.id === sec.story_id), me = db.players.find(p => p.circle_id === st.circle_id && p.user_id === uid);
    if (!me) return false;
    if (st.mode === 'collective' || st.status === 'ended' || sec.user_id === uid || sec.kind === 'wind') return true;
    const lastVoice = Math.max(...db.sections.filter(x => x.story_id === st.id && x.kind === 'voice').map(x => x.n));
    const grace = me.seat === st.skipped_seat && st.skipped_at && Date.now() < new Date(st.skipped_at).getTime() + 600000;
    return sec.n === lastVoice && (me.seat === st.turn_seat || grace);
  };
  const nowIso = () => new Date().toISOString();
  return {
    async init() { return uid; },
    uid: () => uid,
    async myCircles() { const db = load(); return db.circles.filter(c => member(db, c.id)).reverse(); },
    async circle(cid) { const db = load(); return member(db, cid) ? db.circles.find(c => c.id === cid) : null; },
    async players(cid) { const db = load(); return member(db, cid) || db.stories.some(s => s.circle_id === cid && s.listen_public && s.status === 'ended') ? db.players.filter(p => p.circle_id === cid).sort((a, b) => a.seat - b.seat) : []; },
    async stories(cid) { const db = load(); return member(db, cid) ? db.stories.filter(s => s.circle_id === cid).reverse() : []; },
    async allMyStories() { const db = load(); return db.stories.filter(s => member(db, s.circle_id)); },
    async story(sid) { const db = load(); const s = db.stories.find(x => x.id === sid); return s && (member(db, s.circle_id) || (s.listen_public && s.status === 'ended')) ? s : null; },
    async finished() { const db = load(); return db.stories.filter(s => s.status === 'ended' && (member(db, s.circle_id) || s.listen_public)).reverse(); },
    async skipTurn(sid) { const db = load(); const st = db.stories.find(x => x.id === sid); const seats = db.players.filter(p => p.circle_id === st.circle_id).map(p => p.seat).sort((a, b) => a - b); if (seats.length < 2) throw new Error('There’s no one else to pass it to yet'); st.turn_seat = seats.find(x => x > st.turn_seat) ?? seats[0]; st.turn_started_at = nowIso(); st.skipped_seat = null; st.skipped_at = null; save(db); },
    async setHidden(sid, on) { const db = load(); const st = db.stories.find(x => x.id === sid); if (st.created_by !== uid) throw new Error('Only the person who started it can hide it'); st.archive_hidden = !!on; save(db); },
    async setPublic(sid, on) { const db = load(); const st = db.stories.find(x => x.id === sid); if (st.created_by !== uid || st.status !== 'ended') throw new Error('Only the person who started it can share a finished story'); st.listen_public = !!on; save(db); },
    async sections(sid) { const db = load(); const st = db.stories.find(x => x.id === sid); const pub = st && st.listen_public && st.status === 'ended'; return db.sections.filter(x => x.story_id === sid && (pub || canSee(db, x))).sort((a, b) => a.n - b.n); },
    async createCircle(name, player) { const db = load(); const c = {id: id(), name, invite_code: Math.random().toString(16).slice(2, 12), created_by: uid, created_at: nowIso()}; db.circles.push(c); db.players.push({circle_id: c.id, user_id: uid, name: player, color: COLORS[0], seat: 0}); save(db); return c; },
    async invitePreview(code, story) { const db = load(); const c = db.circles.find(x => x.invite_code === code.toLowerCase()); if (!c) return null; const st = db.stories.find(x => x.id === story && x.circle_id === c.id); return {circle: c.name, voices: db.players.filter(p => p.circle_id === c.id).sort((a, b) => a.seat - b.seat).map(p => p.name), story: st ? st.title : null, story_open: st ? st.status === 'open' : null, sections: st ? st.turn_count : null}; },
    async joinCircle(code, player) {
      const db = load(); const c = db.circles.find(x => x.invite_code === code.toLowerCase()); if (!c) throw new Error('No circle with that invite');
      const ex = db.players.find(p => p.circle_id === c.id && p.user_id === uid);
      if (ex) ex.name = player; else { const s = Math.max(-1, ...db.players.filter(p => p.circle_id === c.id).map(p => p.seat)) + 1; db.players.push({circle_id: c.id, user_id: uid, name: player, color: COLORS[s % 8], seat: s});
        db.stories.filter(st => st.circle_id === c.id && st.status === 'open' && st.turn_count > 0).forEach(st => { const last = db.sections.filter(x => x.story_id === st.id).sort((a, b) => b.n - a.n)[0]; if (last && last.seat === st.turn_seat) Object.assign(st, {turn_seat: s, turn_started_at: nowIso()}); }); }
      save(db); return c.id;
    },
    async startStory(o) {
      const db = load(); const me = db.players.find(p => p.circle_id === o.circle && p.user_id === uid); if (!me) throw new Error('Not in this circle');
      const st = {id: id(), circle_id: o.circle, title: o.title, prompt: o.prompt || null, mode: o.mode, window_minutes: o.window, min_sec: 30, max_sec: 90, max_turns: o.maxTurns || null, status: 'open', turn_seat: me.seat, turn_started_at: nowIso(), turn_count: 0, created_by: uid, created_at: nowIso(), updated_at: nowIso()};
      db.stories.push(st); save(db); return st;
    },
    async submit(sid, path, duration, transcript, segments) {
      const db = load(); const st = db.stories.find(x => x.id === sid); if (!st) throw new Error('Story not found');
      if (st.status !== 'open') throw new Error('This story has ended');
      const me = db.players.find(p => p.circle_id === st.circle_id && p.user_id === uid); if (!me) throw new Error('Not in this circle');
      const late = me.seat === st.skipped_seat && st.skipped_at && Date.now() < new Date(st.skipped_at).getTime() + 600000;
      if (me.seat !== st.turn_seat && !late) throw new Error('Your turn has passed to the next person');
      if (!path && !/[?&]mock\b/.test(location.search)) throw new Error('Each part needs a recording');
      if (!path && !(transcript || '').trim()) throw new Error('Nothing to pass on');
      const sec = {id: id(), story_id: sid, n: st.turn_count + 1, user_id: uid, name: me.name, seat: me.seat, kind: 'voice', caught: false, audio_path: path, duration, transcript: (transcript || '').trim() || null, segments, created_at: nowIso()};
      db.sections.push(sec);
      Object.assign(st, {skipped_seat: null, skipped_at: null, turn_seat: nextSeat(db, st.circle_id, me.seat), turn_started_at: nowIso(), turn_count: st.turn_count + 1, updated_at: nowIso(), status: st.max_turns && st.turn_count + 1 >= st.max_turns ? 'ended' : 'open'});
      save(db); return sec;
    },
    async tick(sid) {
      const db = load(); const st = db.stories.find(x => x.id === sid); if (!st || st.status !== 'open') return;
      if (db.players.filter(p => p.circle_id === st.circle_id).length < 2) return;
      if (!(st.window_minutes > 0)) return;   // no time limit
      if (Date.now() > new Date(st.turn_started_at).getTime() + st.window_minutes * 60000) {   // time's up: it passes to the next person
        Object.assign(st, {skipped_seat: st.turn_seat, skipped_at: nowIso(), turn_seat: nextSeat(db, st.circle_id, st.turn_seat), turn_started_at: nowIso(), updated_at: nowIso()});
        save(db);
      }
    },
    async endStory(sid) { const db = load(); const st = db.stories.find(x => x.id === sid); if (st.created_by !== uid) throw new Error('Only the person who started it can end it'); st.status = 'ended'; save(db); },
    async updateTranscript(secId, text) { const db = load(); const s = db.sections.find(x => x.id === secId && x.user_id === uid); if (!s) throw new Error('Only your own section'); s.transcript = text.trim() || null; save(db); },
    async upload(path, blob) { const url = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); }); const db = load(); db.audio[path] = url; save(db); },
    async audioUrl(path) { return load().audio[path]; },
    // stand-in narrator: recurring longer words become threads; first and last sentences make the notes
    async narrate(sid) {
      await new Promise(r => setTimeout(r, 300)); const db = load(); const st = db.stories.find(x => x.id === sid); if (!st) return;
      const vs = db.sections.filter(x => x.story_id === sid && x.kind === 'voice' && x.transcript).sort((a, b) => a.n - b.n); if (!vs.length) return;
      const first = t => (String(t).match(/[^.!?]+[.!?]?/) || [''])[0].trim();
      const words = s => (s.transcript.toLowerCase().match(/[a-z’']{5,}/g) || []);
      const count = {}; vs.forEach(s => new Set(words(s)).forEach(w => count[w] = (count[w] || 0) + 1));
      const kinds = ['character', 'place', 'object', 'theme'], glyphs = ['person', 'mountain', 'key', 'star'];
      const threads = Object.entries(count).filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([w], i) => ({label: w, kind: kinds[i % 4], terms: [w], glyph: glyphs[i % 4]}));
      const last = vs[vs.length - 1], lastW = [...new Set(words(last))].slice(0, 3).map((w, i) => ({label: w, kind: kinds[i % 4], terms: [w], glyph: glyphs[i % 4]}));
      vs.forEach(s => s.gist = first(s.transcript)); last.threads = lastW;
      if (st.mode === 'collective' || st.status === 'ended') { st.summary = vs.map(s => first(s.transcript)).slice(0, 3).join(' '); st.summary_prev = vs.length > 1 ? first(vs[vs.length - 2].transcript) : null; st.threads = threads; st.narrated_n = st.turn_count; }
      save(db);
    },
    async transcribe() { await new Promise(r => setTimeout(r, 600)); return {text: 'The river carried the town’s bells downstream, and we followed their ringing toward the wandering star.', segments: null}; },
    watch(_t, cb) { listeners.add(cb); return () => listeners.delete(cb); },
  };
};
