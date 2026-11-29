
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getDatabase, ref, onValue, set, update, remove, onDisconnect } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js';
import { firebaseConfig, ROOM } from './config.js';
const { useState, useEffect, useRef, useMemo } = React;
let offset = 0;
const snow = () => Date.now() + offset;
const html = htm.bind(React.createElement);

const RINGS = [
  { key: 'user', label: 'User', a: '#E11D48', b: '#9F1239', soft: 'rgba(225,29,72,.25)', items: [
    ['👨‍🦳','A 60-year-old dad'],['🤱','A new mom holding a sleeping baby'],['🎨','A colour-blind user'],['📖','A user with dyslexia'],
    ['👨‍🍳','A chef in the middle of the dinner rush'],['🔋','A student with 1% battery left'],['👩‍💼','A CEO with 30 seconds between meetings'],['🤲','A user with shaky hands']] },
  { key: 'problem', label: 'Problem', a: '#F59E0B', b: '#C2610C', soft: 'rgba(245,158,11,.22)', items: [
    ['🛒','Reordering last week’s groceries in an app'],['🩺','Booking a doctor’s appointment in a clinic app'],['💸','Sending money to a friend in a banking app'],['📝','Renewing a driving licence on a government portal'],
    ['🚆','Finding the right train and platform in a transit app'],['🔐','Getting back into an account after forgetting the password'],['📊','Understanding why this month’s electricity bill is so high'],['🔔','Turning off annoying notifications in an app’s settings']] },
  { key: 'screen', label: 'Screen', a: '#2563EB', b: '#1E3A8A', soft: 'rgba(37,99,235,.25)', items: [
    ['📱','A mobile app'],['🌐','A mobile website, no app installed'],['📺','A smart TV with a remote'],['📲','A foldable phone, small screen when closed'],
    ['🚗','A car screen, split with the navigation map'],['💻','A website on a laptop'],['💬','A WhatsApp chatbot'],['📟','A tablet mounted on the wall at home']] },
];
const RADII = [[212, 288], [140, 208], [84, 136]];
const DUR = [4.2, 5.1, 6];
const DIR = [1, -1, 1];
const SKETCH = 360;
const AWARDS = [
  ['🦄','Wildest idea','The one nobody saw coming.','#8B6CFF','#C084FC'],
  ['💜','Most user-loving','Our user would hug this.','#D946EF','#FF8BD1'],
  ['🚀','Most shippable','We could start building it on Monday.','#2E8BFF','#5CC8FF'],
  ['🧠','Smartest use of the screen','Made the most of the device it lives on.','#10B981','#2BB6F0'],
  ['😂','Biggest laugh','Made the whole call smile.','#FF7A45','#FFC547'],
];
const AV = ['#E11D48','#F59E0B','#2563EB','#10B981','#D946EF','#06B6D4','#8B5CF6','#84CC16','#F97316','#EC4899','#0D9488','#64748B'];
const PHASES = [['play','Spin'],['sketch','Sketch'],['share','Share'],['awards','Awards']];

// ---------- sound + confetti ----------
let ac = null;
const actx = () => (ac = ac || new (window.AudioContext || window.webkitAudioContext)());
const tone = (f, d = .06, type = 'square', v = .05, delay = 0) => { try { const c = actx(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime + delay; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + .02); } catch (e) {} };
const chime = () => { tone(880, .25, 'sine', .12); tone(1320, .35, 'sine', .1, .12); };
const fanfare = () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .3, 'triangle', .1, i * .12));
const clunk = () => { tone(180, .12, 'triangle', .15); tone(90, .2, 'sine', .15); };
const applause = (d = 2) => { try { const c = actx(), n = c.createBuffer(1, c.sampleRate * d, c.sampleRate), x = n.getChannelData(0); for (let i = 0; i < x.length; i++) { const t = i / c.sampleRate; x[i] = (Math.random() * 2 - 1) * (Math.random() < .5 ? 1 : .3) * Math.min(1, t * 4) * Math.max(0, 1 - t / d); } const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = .6; g.gain.value = .25; s.buffer = n; s.connect(f).connect(g).connect(c.destination); s.start(); } catch (e) {} };
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function confetti(n = 120) {
  if (reduce) return;
  const cols = ['#FFC547', '#E11D48', '#2563EB', '#F59E0B', '#fff', '#34D399'];
  for (let i = 0; i < n; i++) { const c = document.createElement('div'); c.className = 'conf'; const d = 2 + Math.random() * 2.5; c.style.cssText = `left:${Math.random()*100}vw;background:${cols[i%cols.length]};animation-duration:${d}s;animation-delay:${Math.random()*.4}s;--dx:${(Math.random()-.5)*300}px;--r:${Math.random()*900}deg;border-radius:${Math.random()>.5?'50%':'3px'}`; document.body.appendChild(c); setTimeout(() => c.remove(), (d + .5) * 1000); }
}

// ---------- helpers ----------
const P = (r, a) => [320 + r * Math.sin(a * Math.PI / 180), 320 - r * Math.cos(a * Math.PI / 180)];
const sector = (r0, r1, a0, a1) => { const [x1, y1] = P(r1, a0), [x2, y2] = P(r1, a1), [x3, y3] = P(r0, a1), [x4, y4] = P(r0, a0); return `M${x1} ${y1}A${r1} ${r1} 0 0 1 ${x2} ${y2}L${x3} ${y3}A${r0} ${r0} 0 0 0 ${x4} ${y4}Z`; };
const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const okRes = r => Array.isArray(r) && r.length === 3 && r.every((n, i) => Number.isInteger(n) && n >= 0 && n < RINGS[i].items.length);
const clean = n => String(n || '').replace(/\s+/g, ' ').trim().slice(0, 24) || 'Someone';
const targetRot = (cur, p, i, k) => { const n = RINGS[i].items.length, T = ((-(p + .5) * 360 / n) % 360 + 360) % 360, c = ((cur % 360) + 360) % 360; return cur + (DIR[i] > 0 ? ((T - c + 360) % 360) + 360 * k : -(((c - T + 360) % 360) + 360 * k)); };
const restRot = res => res.map((p, i) => targetRot(0, p, i, 0));
const useNow = (ms = 250) => { const [, tick] = useState(0); useEffect(() => { const id = setInterval(() => tick(x => x + 1), ms); return () => clearInterval(id); }, [ms]); return snow(); };

const safe = p => p.catch(e => console.warn('write failed', e && e.code));
const resOf = r => (Array.isArray(r) ? r : r && typeof r === 'object' ? [r[0], r[1], r[2]] : null);

// ---------- visual pieces ----------
function Wheel({ rot, spinning, onSpin, canSpin, idle, label }) {
  const lights = Array.from({ length: 32 }, (_, i) => P(304, i * 360 / 32));
  return html`<div className=${'wheelWrap' + (spinning ? ' fast' : '') + (idle ? ' idle' : '')}>
    <svg viewBox="0 0 640 640" role="img" aria-label="Triple roulette wheel">
      <defs>
        <radialGradient id="hubg" cx="40%" cy="35%"><stop offset="0" stop-color="#FF6B8A"/><stop offset="1" stop-color="#A0002A"/></radialGradient>
        <radialGradient id="hubOff" cx="40%" cy="35%"><stop offset="0" stop-color="#7A5A55"/><stop offset="1" stop-color="#3A1A20"/></radialGradient>
        <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FDE68A"/><stop offset=".5" stop-color="#C98A1B"/><stop offset="1" stop-color="#7A4A10"/></linearGradient>
      </defs>
      <circle cx="320" cy="320" r="314" fill="url(#rim)" stroke="rgba(255,197,71,.6)" stroke-width="3"/>
      ${lights.map(([x, y], i) => html`<circle key=${i} className="light" cx=${x} cy=${y} r="6" fill=${i % 2 ? '#FFC547' : '#FFF3C9'} style=${{ animationDelay: (i % 2) * .3 + 's' }}/>`)}
      ${RINGS.map((rg, ri) => { const [r0, r1] = RADII[ri]; const st = 360 / rg.items.length; return html`<g key=${rg.key} style=${{ transform: `rotate(${rot[ri]}deg)`, transformOrigin: '320px 320px', transition: spinning ? `transform ${DUR[ri]}s cubic-bezier(.12,.82,.1,1)` : 'none' }}>
        ${rg.items.map((it, i) => { const a0 = i * st, mid = a0 + st / 2, [x, y] = P((r0 + r1) / 2, mid); return html`<g key=${i}>
          <path d=${sector(r0, r1, a0, a0 + st)} fill=${i % 2 ? rg.b : rg.a} stroke="rgba(10,7,32,.55)" stroke-width="2"/>
          <text x=${x} y=${y} text-anchor="middle" dominant-baseline="central" font-size=${[38, 32, 26][ri]} transform=${`rotate(${mid} ${x} ${y})`}>${it[0]}</text></g>`; })}
      </g>`; })}
      <circle cx="320" cy="320" r="84" fill="none" stroke="rgba(10,7,32,.6)" stroke-width="4"/>
      <g className=${canSpin ? 'hub' : ''} onClick=${canSpin ? onSpin : undefined} role=${canSpin ? 'button' : undefined} aria-label=${canSpin ? 'Spin' : undefined}>
        <circle className="core" cx="320" cy="320" r="78" fill=${canSpin || idle ? 'url(#hubg)' : 'url(#hubOff)'} stroke="#fff" stroke-opacity=".5" stroke-width="3"/>
        <text x="320" y="322" text-anchor="middle" dominant-baseline="central" font-family="Bungee" font-size=${label && label.length > 5 ? 20 : 30} fill="#FFF6E8">${label}</text>
      </g>
      <line x1="320" y1="92" x2="320" y2="240" stroke="#FFC547" stroke-opacity=".75" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 10"/>
      <g style=${{ filter: 'drop-shadow(0 0 10px rgba(255,197,71,.9))' }}>
        <path d="M296 0 L344 0 L320 92 Z" fill="#FFC547" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="320" cy="16" r="7" fill="#fff"/>
      </g>
    </svg></div>`;
}

function Task({ res, shown = [true, true, true] }) {
  return html`<div className="phases">${RINGS.map((rg, i) => { const it = res && shown[i] ? rg.items[res[i]] : null; return html`<div key=${i + (it ? 'y' : 'n')} className=${'res' + (it ? ' pop' : '')} style=${{ '--c': rg.a, '--cs': rg.soft }}>
    <div className="emo">${it ? it[0] : '❔'}</div><div><div className="lab">${rg.label}</div><div className="val">${it ? it[1] : 'Spinning…'}</div></div></div>`; })}</div>`;
}

function Av({ p, i }) { return html`<span className="av" style=${{ background: AV[i % AV.length] }}>${p.name[0].toUpperCase()}</span>`; }

function RingTimer({ left, total, color, children }) {
  const C = 2 * Math.PI * 140, pct = Math.max(0, left / total);
  return html`<div className="ring"><svg viewBox="0 0 320 320"><circle cx="160" cy="160" r="140" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="18"/>
    <circle cx="160" cy="160" r="140" fill="none" stroke=${color} stroke-width="18" stroke-linecap="round" stroke-dasharray=${C} stroke-dashoffset=${C * (1 - pct)} style=${{ transition: 'stroke-dashoffset .3s linear', filter: `drop-shadow(0 0 12px ${color})` }}/></svg>
    <div className="mid"><div>${children}</div></div></div>`;
}

function Flash({ f }) { return f.text ? html`<div className="flash" key=${f.n}>${f.text}</div>` : null; }

// ---------- lobby / cover ----------
function Lobby({ ctx }) {
  const { order, isOwner, join, readOnly, hostLogin } = ctx;
  const [hostOpen, setHostOpen] = useState(false), [code, setCode] = useState(''), [hostMsg, setHostMsg] = useState('');
  const unlock = async () => { if (!code.trim()) return; setHostMsg('Checking…'); const ok = await hostLogin(code.trim()); setHostMsg(ok ? '' : 'That host code is not right.'); if (ok) { setHostOpen(false); setCode(''); chime(); } };
  const [name, setName] = useState(isOwner ? 'Osama' : '');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (isOwner && !name) setName('Osama'); }, [isOwner]);
  const go = async e => { e.preventDefault(); if (!name.trim() || busy) return; setBusy(true); tone(600, .1, 'triangle', .1); try { await join(name); applause(1.4); } catch (er) { setBusy(false); } };
  return html`<div className="lobby"><div className="cover">
    <${Wheel} rot=${[0, 0, 0]} idle=${true} label="UX"/>
    <form className="console join" onSubmit=${go}>
      <div className="onair">● On air tonight</div>
      <div className="title">UX<br/>Roulette</div>
      <p className="sub">The design game show. Spin a user, a problem and a screen, sketch your solution, then win the crowd.</p>
      ${readOnly ? html`<div className="notice">You can watch, but you need Contributor access to play. Ask the host to change your access.</div>` : html`
      <label htmlFor="nm" className="lab" style=${{ color: 'var(--gold)' }}>Your contestant name</label>
      <div className="row"><input id="nm" className="nameIn" maxLength="24" autoComplete="off" placeholder="Type your name" value=${name} onInput=${e => setName(e.target.value)}/>
        <button className="cta" disabled=${!name.trim() || busy}>${busy ? 'Joining…' : 'I’m ready 🎤'}</button></div>
      ${isOwner ? html`<p className="kbd">👑 You’re the host. You’ll always go first and control the game.</p>`
        : hostOpen ? html`<div className="row hostLogin"><input id="hc" className="nameIn" type="password" autoComplete="off" placeholder="Host code" value=${code} onInput=${e => setCode(e.target.value)} onKeyDown=${e => e.key === 'Enter' && (e.preventDefault(), unlock())}/>
            <button type="button" className="ghost" onClick=${unlock}>Unlock host 👑</button>${hostMsg && html`<span className="kbd">${hostMsg}</span>`}</div>`
        : html`<button type="button" className="linkBtn" onClick=${() => setHostOpen(true)}>Are you the host? Log in</button>`}`}
      <div><div className="lab" style=${{ color: 'var(--mute)', marginBottom: 10 }}>In the studio · ${order.length}</div>
        <div className="chips">${order.length ? order.map((p, i) => html`<span key=${p.id} className="chip"><${Av} p=${p} i=${i}/>${p.name}${p.isAdmin ? ' 👑' : ''}</span>`) : html`<span className="kbd">Nobody yet. Be the first!</span>`}</div></div>
    </form></div></div>`;
}

// ---------- contestants list ----------
function Lineup({ ctx, mode, sel, onSel }) {
  const { order, uid, round, isOwner, kick, current } = ctx;
  return html`<div className="list">${order.map((p, i) => { const r = p.spins[round]; const me = p.id === uid; const cur = mode === 'spin' && current && current.id === p.id;
    const status = mode === 'ready' ? (p.ready[round] ? html`<span className="ok">Ready ✓</span>` : html`<span className="st">Sketching soon…</span>`) : r ? html`<span className="mini3">${r.map((n, k) => RINGS[k].items[n][0]).join(' ')}</span>` : cur ? html`<span className="st now">Spinning now</span>` : html`<span className="st">Waiting</span>`;
    const on = sel === p.id;
    return html`<div key=${p.id} className=${'crow pickable' + (cur ? ' cur' : '') + (on ? ' sel' : '')} role="button" tabIndex="0" aria-pressed=${on} title=${'Show ' + (me ? 'your' : p.name + '’s') + ' challenge'}
      onClick=${() => onSel && onSel(p.id)} onKeyDown=${e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSel && onSel(p.id))}>
      <span className="num">${i + 1}</span><${Av} p=${p} i=${i}/>
      <span className="nm">${p.name}${p.isAdmin ? ' 👑' : ''}${me ? html` <em>(you)</em>` : ''}</span>${status}
      ${isOwner && !p.isAdmin ? html`<button className="x" title=${'Remove ' + p.name} aria-label=${'Remove ' + p.name} onClick=${e => { e.stopPropagation(); kick(p.id); }}>✕</button>` : html`<span></span>`}</div>`; })}</div>`;
}

// ---------- round 1: spin ----------
function Spin({ ctx }) {
  const { order, uid, round, me, current, allSpun, isOwner, writeMine, setGame, game } = ctx;
  const [rot, setRot] = useState([0, 0, 0]);
  const [spinning, setSpinning] = useState(false);
  const [show, setShow] = useState(null); // live reveal {pid, res, shown:[..]}
  const [sel, setSel] = useState(uid);
  const seen = useRef(null), q = useRef([]), busy = useRef(false), rotRef = useRef(rot);
  rotRef.current = rot;
  const play = () => {
    if (busy.current || !q.current.length) return;
    busy.current = true;
    const { pid, res } = q.current.shift();
    const nr = rotRef.current.map((c, i) => targetRot(c, res[i], i, 4 + i));
    setShow({ pid, res, shown: [false, false, false] }); setSpinning(true);
    requestAnimationFrame(() => setRot(nr));
    const maxD = DUR[2] * 1000; let t = 0;
    const tick = () => { if (t > maxD - 250) return; tone(1400 - t / maxD * 700, .03, 'square', .03); const g = 35 + 380 * (t / maxD) ** 2.2; t += g; setTimeout(tick, g); }; tick();
    [0, 1, 2].forEach(i => setTimeout(() => { clunk(); setShow(s => s && { ...s, shown: s.shown.map((v, j) => j === i ? true : v) }); }, DUR[i] * 1000));
    setTimeout(() => { setSpinning(false); fanfare(); applause(1.4); confetti(pid === uid ? 120 : 50); busy.current = false; setTimeout(play, 900); }, maxD + 100);
  };
  // watch everyone's results; animate new ones
  useEffect(() => {
    const done = order.filter(p => p.spins[round]);
    if (seen.current === null || seen.current.round !== round) {
      seen.current = { round, ids: new Set(done.map(p => p.id)) };
      const last = done.sort((a, b) => (b.spunAt?.[round] || 0) - (a.spunAt?.[round] || 0))[0];
      if (last) { setRot(restRot(last.spins[round])); setShow({ pid: last.id, res: last.spins[round], shown: [true, true, true] }); } else { setShow(null); }
      return;
    }
    done.forEach(p => { if (!seen.current.ids.has(p.id)) { seen.current.ids.add(p.id); q.current.push({ pid: p.id, res: p.spins[round] }); } });
    play();
  }, [order, round]);

  const myTurn = current && current.id === uid && !spinning;
  const spin = () => { if (!myTurn) return; const res = RINGS.map(r => Math.floor(Math.random() * r.items.length)); tone(700, .1, 'triangle', .1); writeMine({ ['spins/' + round]: res, ['spunAt/' + round]: snow() }); };
  useEffect(() => { const k = e => { if (e.code === 'Space' && e.target.tagName !== 'INPUT') { e.preventDefault(); spin(); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); });
  const shownP = show && order.find(p => p.id === show.pid);
  const mine = me && me.spins[round];
  const readyN = order.filter(p => p.ready[round]).length;
  const label = spinning ? '• • •' : myTurn ? 'SPIN' : allSpun ? '✓' : 'WAIT';
  return html`<div className="spinGrid">
    <div><${Wheel} rot=${rot} spinning=${spinning} onSpin=${spin} canSpin=${myTurn} label=${label}/>
      <p className="turn">${spinning && shownP ? html`<b>${shownP.name}</b> is spinning…` : myTurn ? html`<b>Your turn!</b> Hit SPIN or press space.` : current ? html`Up next: <b>${current.name}</b>` : allSpun ? 'Everyone has a challenge. Hit Ready when you are!' : 'Waiting for contestants…'}</p></div>
    <div className="console">
      ${(() => { const live = spinning && show && shownP; const pid = live ? show.pid : sel; const p = order.find(q => q.id === pid) || me; const res = live ? show.res : p && p.spins[round]; const lbl = !p ? '' : p.id === uid ? 'Your challenge' : p.name + '’s challenge';
        if (!p) return html`<div><h1>Spin the <span>UX Roulette</span></h1><p className="sub">Contestants spin one by one. The host goes first.</p></div>`;
        return html`<div><div className="lab" style=${{ color: 'var(--gold)', marginBottom: 10 }}>${live ? '🎰 ' + (p.id === uid ? 'You are' : p.name + ' is') + ' spinning…' : lbl}</div>
          ${res ? html`<${Task} res=${res} shown=${live ? show.shown : [true, true, true]}/>` : html`<div className="notice">${p.id === uid ? 'You haven’t spun yet. Your challenge appears here after your turn.' : p.name + ' hasn’t spun yet.'}</div>`}
          ${!live && html`<p className="kbd" style=${{ margin: '10px 0 0' }}>Tap a contestant below to see their challenge.</p>`}</div>`; })()}
      <${Lineup} ctx=${ctx} mode=${allSpun ? 'ready' : 'spin'} sel=${sel} onSel=${id => { setSel(id); tone(800, .04, 'sine', .05); }}/>
      ${allSpun && me && html`<div className="row">
        ${me.ready[round] ? html`<span className="chip on">✓ You’re ready</span>` : html`<button className="cta" onClick=${() => { chime(); writeMine({ ['ready/' + round]: true }); }}>I’m ready ✏️</button>`}
        <span className="kbd">${readyN} of ${order.length} ready</span>
        ${isOwner && html`<button className="cta red" onClick=${() => { chime(); setGame({ phase: 'sketch', endAt: null, paused: null }); }}>Go to sketch round →</button>`}</div>`}
    </div></div>`;
}

// ---------- round 2: sketch ----------
function Sketch({ ctx }) {
  const { game, me, round, isOwner, setGame, order } = ctx;
  const now = useNow(250);
  const left = game.paused != null ? game.paused : game.endAt ? Math.max(0, Math.ceil((game.endAt - now) / 1000)) : SKETCH;
  const running = !!game.endAt && left > 0, over = !!game.endAt && left === 0;
  const [flash, setF] = useState({ text: '', n: 0 }); const say = t => setF(f => ({ text: t, n: f.n + 1 }));
  const prev = useRef(left);
  useEffect(() => { const p = prev.current; prev.current = left; if (!running && !over) return;
    if (p > 180 && left <= 180 && left > 0) { chime(); say('Halfway there!'); }
    else if (p > 60 && left <= 60 && left > 0) { chime(); say('1 minute left!'); }
    else if (left <= 3 && left > 0 && p !== left) tone(660, .1, 'sine', .08);
    if (p > 0 && left === 0) { fanfare(); applause(); confetti(160); say('Pencils down! 🎉'); } }, [left]);
  const mine = me && me.spins[round];
  const start = () => { chime(); setGame({ endAt: snow() + SKETCH * 1000, paused: null }); };
  const pause = () => setGame({ paused: left, endAt: null });
  const resume = () => setGame({ endAt: snow() + left * 1000, paused: null });
  const plus = () => game.endAt ? setGame({ endAt: game.endAt + 60000 }) : setGame({ paused: (game.paused ?? SKETCH) + 60 });
  useEffect(() => { if (!isOwner) return; const k = e => { if (e.code === 'Space' && e.target.tagName !== 'INPUT') { e.preventDefault(); running ? pause() : game.paused != null ? resume() : !over && start(); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); });
  return html`<div className="stage">
    <${RingTimer} left=${left} total=${Math.max(SKETCH, left)} color=${left <= 60 ? '#F43F5E' : '#FFC547'}>
      <div className="lab" style=${{ color: '#E3B9B0' }}>${over ? 'Time!' : running ? 'Sketching' : game.paused != null ? 'Paused' : 'Get ready'}</div><div className="big">${fmt(left)}</div></${RingTimer}>
    <div className="console">
      <h1>6-minute <span>sketch</span></h1>
      <p className="sub">${running ? 'One challenge, one big idea. Work however you like.' : over ? 'Pencils down! Get ready to share.' : isOwner ? 'Everyone has their task. Start the clock when the team is set.' : 'The host will start the clock in a moment.'}</p>
      ${mine ? html`<${Task} res=${mine}/>` : html`<div className="notice">You don’t have a challenge this round. Watch and cheer, or ask the host for a new round.</div>`}
      ${isOwner && html`<div className="row host">
        ${!game.endAt && game.paused == null && !over ? html`<button className="cta" onClick=${start}>▶ Start the 6 minutes for everyone</button>`
          : running ? html`<button className="cta" onClick=${pause}>⏸ Pause</button>` : game.paused != null ? html`<button className="cta" onClick=${resume}>▶ Resume</button>` : null}
        ${!over && html`<button className="ghost" onClick=${plus}>+1 min</button>`}
        ${(game.endAt || game.paused != null) && html`<button className="ghost" onClick=${() => setGame({ endAt: null, paused: null })}>↺ Reset clock</button>`}
        <button className="cta red" onClick=${() => setGame({ phase: 'share', sharer: 0 })}>Go to share →</button>
        <span className="kbd">👑 Only you see these controls</span></div>`}
    </div><${Flash} f=${flash}/></div>`;
}

// ---------- round 3: share ----------
function Share({ ctx }) {
  const { game, order, round, isOwner, setGame, uid } = ctx;
  const s = Math.min(Math.max(0, game.sharer || 0), Math.max(0, order.length - 1));
  const p = order[s];
  const prevS = useRef(s);
  useEffect(() => { if (prevS.current !== s) { tone(600, .1, 'triangle', .1); applause(1.2); } prevS.current = s; }, [s]);
  if (!p) return html`<div className="notice">No contestants yet.</div>`;
  return html`<div className="stage">
    <div className="console">
      <div className="lab" style=${{ color: 'var(--gold)' }}>Now on stage · ${s + 1} of ${order.length}</div>
      <div className="presenter" style=${{ color: AV[s % AV.length] }}>${p.name}${p.id === uid ? ' (you!)' : ''}</div>
      <p className="sub">Unmute on Teams and walk us through your solution, and why you made those decisions. No time limit.</p>
      <div className="chips">${order.map((q, k) => html`<button key=${q.id} className=${'chip' + (k === s ? ' on' : k < s ? ' past' : '')} disabled=${!isOwner} onClick=${() => isOwner && setGame({ sharer: k })}><${Av} p=${q} i=${k}/>${q.name}</button>`)}</div>
      ${isOwner && html`<div className="row host"><button className="ghost" disabled=${s === 0} onClick=${() => setGame({ sharer: s - 1 })}>← Back</button>
        ${s < order.length - 1 ? html`<button className="cta" onClick=${() => setGame({ sharer: s + 1 })}>Next contestant →</button>` : html`<button className="cta red" onClick=${() => setGame({ phase: 'awards', reveal: null })}>Go to awards →</button>`}</div>`}
    </div>
    <div>${p.spins[round] ? html`<${Task} res=${p.spins[round]}/>` : html`<div className="notice">${p.name} didn’t spin this round.</div>`}</div>
  </div>`;
}

// ---------- round 4: awards ----------
function winnersOf(order, votes, round) {
  const ids = order.map(p => p.id), tally = AWARDS.map(() => ({}));
  votes.filter(v => v.r === round && ids.includes(v.id)).forEach(v => (Array.isArray(v.picks) ? v.picks : []).slice(0, 3).forEach(k => { if (k && Number.isInteger(k.a) && k.a >= 0 && k.a < AWARDS.length && ids.includes(k.p) && k.p !== v.id) tally[k.a][k.p] = (tally[k.a][k.p] || 0) + 1; }));
  const best = a => Math.max(0, ...Object.values(tally[a]));
  const seq = AWARDS.map((_, a) => a).sort((x, y) => best(y) - best(x) || x - y), taken = new Set(), w = AWARDS.map(() => null);
  seq.forEach(a => { const c = ids.filter(id => tally[a][id] > 0 && !taken.has(id)).sort((x, y) => tally[a][y] - tally[a][x] || ids.indexOf(x) - ids.indexOf(y)); if (c.length) { w[a] = c[0]; taken.add(c[0]); } });
  return w;
}

function Awards({ ctx }) {
  const { order, votes, round, uid, isOwner, setGame, game, writeVote } = ctx;
  const mineDoc = votes.find(v => v.id === uid && v.r === round);
  const [picks, setPicks] = useState(() => (mineDoc && Array.isArray(mineDoc.picks) ? mineDoc.picks : []));
  const toggle = (a, p) => { const has = picks.some(k => k.a === a && k.p === p); const next = has ? picks.filter(k => !(k.a === a && k.p === p)) : picks.length < 3 ? [...picks, { a, p }] : picks; if (next === picks) { tone(200, .12, 'sawtooth', .05); return; } setPicks(next); tone(has ? 500 : 900, .06, 'sine', .08); writeVote({ r: round, picks: next }); };
  const voted = order.filter(p => votes.some(v => v.id === p.id && v.r === round && Array.isArray(v.picks) && v.picks.length)).length;
  const winners = useMemo(() => winnersOf(order, votes, round), [order, votes, round]);
  const rev = game.reveal;
  const [shown, setShown] = useState(false);
  useEffect(() => { if (rev == null) return; if (rev === -2) { fanfare(); applause(2.4); confetti(220); return; } setShown(false); for (let k = 0; k < 16; k++) tone(140 + Math.random() * 40, .06, 'triangle', .12, k * .1); const t = setTimeout(() => { setShown(true); fanfare(); applause(); confetti(140); }, 1700); return () => clearTimeout(t); }, [rev, game.revealAt]);
  const nameOf = id => (order.find(p => p.id === id) || {}).name;
  const win = new Set(winners.filter(Boolean));
  return html`<div className="awards">
    <div className="row" style=${{ justifyContent: 'space-between', alignItems: 'flex-end' }}><div><h1>Award <span>ceremony</span></h1>
      <p className="sub">You have 3 shout-outs. Tap a teammate on any award to give one. No self-votes, and nobody wins twice.</p></div>
      <div className="row"><span className="chip">${3 - picks.length} shout-outs left</span><span className="kbd">${voted} of ${order.length} voted</span>
        ${isOwner && html`<button className="cta" onClick=${() => setGame({ reveal: AWARDS.length - 1, revealAt: snow() })}>🥁 Reveal the winners</button>`}</div></div>
    <div className="agrid">${AWARDS.map((aw, a) => html`<div key=${a} className="award" style=${{ '--a': aw[3], '--b': aw[4] }}>
      <div className="top"><div className="e">${aw[0]}</div><h3>${aw[1]}</h3><p>${aw[2]}</p></div>
      <div className="vote">${order.filter(p => p.id !== uid).map(p => { const on = picks.some(k => k.a === a && k.p === p.id); return html`<button key=${p.id} className=${'pick' + (on ? ' on' : '')} aria-pressed=${on} onClick=${() => toggle(a, p.id)}>${on ? '⭐ ' : ''}${p.name}</button>`; })}</div></div>`)}</div>
    ${rev != null && html`<div className="overlay">
      ${rev >= 0 ? html`<div className="reveal" key=${rev + '-' + game.revealAt}>
        <div className="e">${AWARDS[rev][0]}</div><h2>${AWARDS[rev][1]}</h2><p className="sub">${AWARDS[rev][2]}</p>
        <div style=${{ minHeight: 140, display: 'grid', placeItems: 'center', margin: '18px 0' }}>${shown ? html`<div className="winner">${winners[rev] ? nameOf(winners[rev]) : 'No shout-outs yet'}</div>` : html`<div className="drum">and the award goes to…</div>`}</div>
        ${isOwner ? html`<div className="row" style=${{ justifyContent: 'center' }}><button className="cta" disabled=${!shown} onClick=${() => setGame(rev === 0 ? { reveal: -2 } : { reveal: rev - 1, revealAt: snow() })}>${rev === 0 ? 'Finish ✨' : 'Next award →'}</button><button className="ghost" onClick=${() => setGame({ reveal: null })}>Close</button></div>` : html`<p className="kbd">The host reveals the next award.</p>`}</div>`
      : html`<div className="reveal"><div className="e">🎬</div><h2>That’s a wrap!</h2>
        <div className="chips" style=${{ justifyContent: 'center', margin: '18px 0' }}>${AWARDS.map((aw, a) => winners[a] && html`<span key=${a} className="chip on">${aw[0]} ${nameOf(winners[a])}</span>`)}</div>
        ${order.some(p => !win.has(p.id)) && html`<p className="sub">👏 A big round of applause for ${order.filter(p => !win.has(p.id)).map(p => p.name).join(', ')}. Every idea made the show.</p>`}
        ${isOwner && html`<div className="row" style=${{ justifyContent: 'center', marginTop: 20 }}><button className="ghost" onClick=${() => setGame({ reveal: null })}>Close</button></div>`}</div>`}
    </div>`}
  </div>`;
}

// ---------- live cursors ----------
function Cursors({ cursors, order, uid }) {
  const now = useNow(1000);
  return html`<div className="cursors" aria-hidden="true">${cursors.map(c => { const i = order.findIndex(p => p.id === c.id); if (c.id === uid || i < 0) return null; const x = Number(c.x), y = Number(c.y); if (!(x >= 0 && x <= 1 && y >= 0 && y <= 1)) return null; const idle = now - (Number(c.t) || 0) > 8000; const col = AV[i % AV.length];
    return html`<div key=${c.id} className=${'lcur' + (idle ? ' idle' : '')} style=${{ transform: `translate(${x * innerWidth}px, ${y * innerHeight}px)` }}>
      <svg width="22" height="24" viewBox="0 0 22 24"><path d="M2 2 L2 20 L7 15 L11 23 L14.5 21.5 L10.5 13.5 L18 13.5 Z" fill=${col} stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>
      <span className="tag" style=${{ background: col }}>${order[i].name}</span></div>`; })}</div>`;
}

function MyCursor({ name, color }) {
  const el = useRef(null);
  useEffect(() => {
    const mv = e => { const d = el.current; if (!d) return; d.style.opacity = 1; d.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`; };
    const out = () => { if (el.current) el.current.style.opacity = 0; };
    addEventListener('pointermove', mv); document.addEventListener('mouseleave', out);
    return () => { removeEventListener('pointermove', mv); document.removeEventListener('mouseleave', out); };
  }, []);
  return html`<div className="cursors mine" aria-hidden="true"><div ref=${el} className="lcur me" style=${{ opacity: 0 }}>
    <svg width="22" height="24" viewBox="0 0 22 24"><path d="M2 2 L2 20 L7 15 L11 23 L14.5 21.5 L10.5 13.5 L18 13.5 Z" fill=${color} stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>
    <span className="tag" style=${{ background: color }}>${name} (you)</span></div></div>`;
}

// ---------- stepper ----------
function Stepper({ phase, isOwner, go }) {
  const at = PHASES.findIndex(([k]) => k === phase);
  return html`<nav className="stepper" aria-label="Game rounds">${PHASES.map(([k, l], i) => html`<${React.Fragment} key=${k}>
    ${i > 0 && html`<span className=${'seg' + (i <= at ? ' done' : '')}></span>`}
    <button className=${'stp' + (i < at ? ' done' : i === at ? ' now' : '')} aria-current=${i === at ? 'step' : undefined} disabled=${!isOwner} onClick=${() => isOwner && go(k)}>
      <span className="dot">${i < at ? '✓' : i + 1}</span><span className="sl">${l}</span></button></${React.Fragment}>`)}</nav>`;
}

// ---------- app ----------
function App() {
  const [conn, setConn] = useState('loading');
  const [uid, setUid] = useState(null), [isOwner, setOwner] = useState(false), [hostErr, setHostErr] = useState(false), [copied, setCopied] = useState(false);
  const [game, setGameS] = useState({}), [players, setPlayers] = useState([]), [votes, setVotes] = useState([]);
  const [confirmNew, setConfirmNew] = useState(false), [pLoaded, setPLoaded] = useState(false), [cursors, setCursors] = useState([]);
  const dbRef = useRef(null), gameRef = useRef(game), gotGame = useRef(false);
  gameRef.current = game;
  const readOnly = false;
  const base = 'rooms/' + ROOM + '/';

  useEffect(() => {
    if (!firebaseConfig || !firebaseConfig.apiKey || /PASTE/.test(firebaseConfig.apiKey)) { setConn('setup'); return; }
    let unsubs = [];
    const timer = setTimeout(() => setConn(c => c === 'loading' ? 'slow' : c), 10000);
    try {
      const app = initializeApp(firebaseConfig), auth = getAuth(app), db = getDatabase(app);
      dbRef.current = db;
      unsubs.push(onValue(ref(db, '.info/serverTimeOffset'), s => { offset = Number(s.val()) || 0; }));
      unsubs.push(onAuthStateChanged(auth, async user => {
        if (!user) return;
        const id = user.uid; setUid(id);
        const key = new URLSearchParams(location.search).get('host');
        if (key) { try { await set(ref(db, base + 'hosts/' + id), key); setHostErr(false); } catch (e) { setHostErr(true); } }
        unsubs.push(onValue(ref(db, base + 'hosts/' + id), s => setOwner(s.exists())));
        unsubs.push(onValue(ref(db, base + 'game'), s => { gotGame.current = true; clearTimeout(timer); setConn('on'); setGameS(s.val() || {}); }, () => setConn('off')));
        unsubs.push(onValue(ref(db, base + 'players'), s => (setPLoaded(true), setPlayers)(Object.entries(s.val() || {}).map(([k, v]) => ({ ...(v || {}), id: k })))));
        const cref = ref(db, base + 'cursors/' + id); onDisconnect(cref).remove().catch(() => {});
        unsubs.push(onValue(ref(db, base + 'cursors'), s => setCursors(Object.entries(s.val() || {}).map(([k, v]) => ({ ...(v || {}), id: k }))), () => {}));
        unsubs.push(onValue(ref(db, base + 'votes'), s => setVotes(Object.entries(s.val() || {}).map(([k, v]) => ({ ...(v || {}), id: k })))));
      }));
      signInAnonymously(auth).catch(() => { clearTimeout(timer); setConn('off'); });
    } catch (e) { clearTimeout(timer); setConn('off'); }
    return () => { clearTimeout(timer); unsubs.forEach(u => { try { u(); } catch (e) {} }); };
  }, []);

  // host claims the admin seat
  useEffect(() => { if (conn === 'on' && isOwner && uid && game.admin !== uid) safe(update(ref(dbRef.current, base + 'game'), { admin: uid, round: Number.isInteger(game.round) ? game.round : 1, phase: game.phase || 'play' })); }, [conn, isOwner, uid, game.admin]);

  const setGame = patch => { if (!isOwner) return; const next = { ...gameRef.current, ...patch }; Object.keys(next).forEach(k => next[k] == null && delete next[k]); gameRef.current = next; setGameS(next); safe(update(ref(dbRef.current, base + 'game'), patch)); };
  const writeMine = patch => safe(update(ref(dbRef.current, base + 'players/' + uid), patch));
  const writeVote = data => safe(set(ref(dbRef.current, base + 'votes/' + uid), data));
  const join = async name => { await set(ref(dbRef.current, base + 'players/' + uid), { name: clean(name), joinedAt: snow() }); };
  const kick = id => { safe(remove(ref(dbRef.current, base + 'players/' + id))); safe(remove(ref(dbRef.current, base + 'votes/' + id))); };
  const hostLogin = async c => { try { await set(ref(dbRef.current, base + 'hosts/' + uid), c); setOwner(true); return true; } catch (e) { return false; } };
  const invite = async () => { const url = location.origin + location.pathname; try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch (e) { window.prompt('Copy this invite link:', url); } };

  const joined = !!(uid && players.some(p => p.id === uid));
  useEffect(() => {
    if (!joined || !dbRef.current) return;
    const cref = ref(dbRef.current, base + 'cursors/' + uid);
    let last = 0, pend = null, timer = null;
    const send = () => { timer = null; last = Date.now(); if (pend) { set(cref, pend).catch(() => {}); pend = null; } };
    const mv = e => { pend = { x: +(e.clientX / innerWidth).toFixed(4), y: +(e.clientY / innerHeight).toFixed(4), t: snow() }; if (!timer) timer = setTimeout(send, Math.max(0, 70 - (Date.now() - last))); };
    const out = () => { remove(cref).catch(() => {}); };
    addEventListener('pointermove', mv); document.addEventListener('mouseleave', out);
    return () => { removeEventListener('pointermove', mv); document.removeEventListener('mouseleave', out); if (timer) clearTimeout(timer); remove(cref).catch(() => {}); };
  }, [joined, uid]);

  const round = Number.isInteger(game.round) ? game.round : 1;
  const order = useMemo(() => {
    const ps = players.map(p => ({ id: p.id, name: clean(p.name), joinedAt: Number(p.joinedAt) || 0, isAdmin: p.id === game.admin,
      spins: Object.fromEntries(Object.entries(p.spins || {}).map(([k, r]) => [k, resOf(r)]).filter(([, r]) => okRes(r))), spunAt: p.spunAt || {}, ready: p.ready || {} }));
    return ps.sort((a, b) => (b.isAdmin - a.isAdmin) || a.joinedAt - b.joinedAt || (a.id < b.id ? -1 : 1));
  }, [players, game.admin]);
  const me = order.find(p => p.id === uid);
  const current = order.find(p => !p.spins[round]);
  const allSpun = order.length > 0 && !current;
  const phase = PHASES.some(([k]) => k === game.phase) ? game.phase : 'play';
  const ctx = { game, order, votes, uid, isOwner, me, round, current, allSpun, setGame, writeMine, writeVote, join, kick, readOnly, hostLogin };

  const newRound = () => { if (!confirmNew) { setConfirmNew(true); setTimeout(() => setConfirmNew(false), 4000); return; } setConfirmNew(false); setGame({ round: round + 1, phase: 'play', endAt: null, paused: null, sharer: 0, reveal: null }); };

  let body;
  if (conn === 'loading') body = html`<div className="lobby"><div className="drum">Warming up the studio…</div></div>`;
  else if (conn === 'setup') body = html`<div className="lobby"><div className="notice big2">Almost there! Paste your Firebase settings into <b>config.js</b> (see README.md), then reload.</div></div>`;
  else if (conn === 'off') body = html`<div className="lobby"><div className="notice big2">Can’t reach the game server. Check that Anonymous sign-in and the Realtime Database are turned on in Firebase, then reload.</div></div>`;
  else if (conn === 'slow' && !gotGame.current) body = html`<div className="lobby"><div className="notice big2">The studio can’t be reached yet. Check your connection; the game appears as soon as it connects.</div></div>`;
  else if (!pLoaded) body = html`<div className="lobby"><div className="drum">Warming up the studio…</div></div>`;
  else if (!me) body = html`<${Lobby} ctx=${ctx}/>`;
  else body = html`${phase === 'play' ? html`<${Spin} ctx=${ctx}/>` : phase === 'sketch' ? html`<${Sketch} ctx=${ctx}/>` : phase === 'share' ? html`<${Share} ctx=${ctx}/>` : html`<${Awards} ctx=${ctx}/>`}`;

  return html`<${React.Fragment}>
    <header><div className="logo"><i></i>UX ROULETTE</div>
      ${me && html`<${Stepper} phase=${phase} isOwner=${isOwner} go=${k => setGame(k === 'awards' ? { phase: k, reveal: null } : k === 'share' ? { phase: k, sharer: 0 } : { phase: k })}/>`}
      ${hostErr && html`<span className="chip" style=${{ background: '#E11D48', color: '#fff' }}>Host code didn’t match</span>`}
      ${me && html`<div className="row">${isOwner && html`<button className="ghost" onClick=${invite}>${copied ? '✓ Link copied' : '🔗 Copy invite link'}</button><button className="ghost" onClick=${newRound}>${confirmNew ? 'Sure? Click again' : '🔄 New round'}</button>`}
        <span className="chip"><${Av} p=${me} i=${order.indexOf(me)}/>${me.name}${isOwner ? ' 👑' : ''}</span></div>`}
    </header>
    <main>${body}</main>
    ${me && html`<${Cursors} cursors=${cursors} order=${order} uid=${uid}/>`}
    ${me && html`<${MyCursor} name=${me.name} color=${AV[order.indexOf(me) % AV.length]}/>`}
  </${React.Fragment}>`;
}

ReactDOM.createRoot(document.getElementById('root')).render(html`<${App}/>`);
