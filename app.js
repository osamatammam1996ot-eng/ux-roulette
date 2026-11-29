
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getDatabase, ref, onValue, set, update, remove, onDisconnect, push, query, limitToLast, onChildAdded } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js';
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
    ['🚆','Finding the right train and platform in a transit app'],['🔐','Getting back into an account after forgetting the password'],['📊','Understanding why this month’s electricity bill is so high'],['🔔','Turning off annoying notifications in an app’s settings'],
    ['📦','Tracking a late delivery and reaching support'],['🎟️','Picking concert seats together with friends']] },
  { key: 'screen', label: 'Screen', a: '#2563EB', b: '#1E3A8A', soft: 'rgba(37,99,235,.25)', items: [
    ['📱','A mobile app'],['🌐','A mobile website, no app installed'],['📺','A smart TV with a remote'],['📲','A foldable phone, small screen when closed'],
    ['🚗','A car screen, split with the navigation map'],['💻','A website on a laptop'],['💬','A WhatsApp chatbot'],['📟','A tablet mounted on the wall at home'],
    ['📧','An email with buttons inside it'],['🏷️','A QR code on a printed letter']] },
];
const RADII = [[212, 288], [140, 208], [84, 136]];
const DUR = [4.2, 5.1, 6];
const DIR = [1, -1, 1];
const SKETCH = 360;
const UNIQUE = [false, true, true]; // problem + screen can't repeat within a round
const takenIn = (order, round, ri, only) => new Set(order.filter(p => p.spins[round] && (!only || only.has(p.id))).map(p => p.spins[round][ri]));
const pickRes = (order, round) => RINGS.map((r, ri) => { let pool = r.items.map((_, i) => i); if (UNIQUE[ri]) { const t = takenIn(order, round, ri); const free = pool.filter(i => !t.has(i)); if (free.length) pool = free; } return pool[Math.floor(Math.random() * pool.length)]; });
const AWARDS = [
  ['🦄','Wildest idea','The one nobody saw coming.','#8B6CFF','#C084FC'],
  ['💜','Most user-loving','Our user would hug this.','#D946EF','#FF8BD1'],
  ['🚀','Most shippable','We could start building it on Monday.','#2E8BFF','#5CC8FF'],
  ['🧠','Smartest use of the screen','Made the most of the device it lives on.','#10B981','#2BB6F0'],
  ['😂','Biggest laugh','Made the whole call smile.','#FF7A45','#FFC547'],
];
const AV = ['#E11D48','#F59E0B','#2563EB','#10B981','#D946EF','#06B6D4','#8B5CF6','#84CC16','#F97316','#EC4899','#0D9488','#64748B'];
const PHASES = [['lobby','Lobby'],['play','Spin'],['sketch','Sketch'],['share','Share'],['awards','Awards']];
const REACTS = ['👏','🔥','😂','💡','❤️','🤯'];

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

let deniedAt = 0;
const safe = p => p.catch(e => { console.warn('write failed', e && e.code); if (/permission/i.test(String(e && (e.code || e.message))) && Date.now() - deniedAt > 3000) { deniedAt = Date.now(); toast('⛔ That action isn’t allowed right now.'); } });
const resOf = r => (Array.isArray(r) ? r : r && typeof r === 'object' ? [r[0], r[1], r[2]] : null);

// ---------- visual pieces ----------
function Wheel({ rot, spinning, onSpin, canSpin, idle, label, used }) {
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
          <path d=${sector(r0, r1, a0, a0 + st)} fill=${used && used[ri] && used[ri].has(i) ? (i % 2 ? '#3A2328' : '#46292F') : i % 2 ? rg.b : rg.a} stroke="rgba(10,7,32,.55)" stroke-width="2" style=${{ transition: 'fill .6s' }}/>
          <text x=${x} y=${y} text-anchor="middle" dominant-baseline="central" font-size=${Math.round([38, 32, 26][ri] * Math.min(1, Math.sqrt(8 / rg.items.length)))} opacity=${used && used[ri] && used[ri].has(i) ? .28 : 1} transform=${`rotate(${mid} ${x} ${y})`}>${it[0]}</text></g>`; })}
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


function RingTimer({ left, total, color, children }) {
  const C = 2 * Math.PI * 140, pct = Math.max(0, left / total);
  return html`<div className="ring"><svg viewBox="0 0 320 320"><circle cx="160" cy="160" r="140" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="18"/>
    <circle cx="160" cy="160" r="140" fill="none" stroke=${color} stroke-width="18" stroke-linecap="round" stroke-dasharray=${C} stroke-dashoffset=${C * (1 - pct)} style=${{ transition: 'stroke-dashoffset .3s linear', filter: `drop-shadow(0 0 12px ${color})` }}/></svg>
    <div className="mid"><div>${children}</div></div></div>`;
}

function Flash({ f }) { return f.text ? html`<div className="flash" key=${f.n}>${f.text}</div>` : null; }

function Av({ p, i, on }) { return html`<span className="av" style=${{ background: AV[i % AV.length] }}>${p.name[0].toUpperCase()}${on != null ? html`<i className=${'od' + (on ? ' on' : '')}></i>` : null}</span>`; }
const timeLeft = (game, now) => game.paused != null ? game.paused : game.endAt ? Math.max(0, Math.ceil((game.endAt - now) / 1000)) : SKETCH;
const pickKey = a => 'a' + a;

// ---------- toasts ----------
let toastFn = () => {};
const toast = t => toastFn(t);
function Toasts() {
  const [list, setList] = useState([]);
  useEffect(() => { toastFn = text => { if (!text) return; const id = Math.random(); setList(l => [...l.slice(-2), { id, text }]); setTimeout(() => setList(l => l.filter(t => t.id !== id)), 3600); }; return () => { toastFn = () => {}; }; }, []);
  return html`<div className="toasts" role="status" aria-live="polite">${list.map(t => html`<div key=${t.id} className="toast">${t.text}</div>`)}</div>`;
}

// ---------- reactions ----------
function Floaters({ items }) {
  return html`<div className="floaters" aria-hidden="true">${items.map(r => html`<div key=${r.k} className="floater" style=${{ left: r.x + '%' }}><span className="fe">${r.e}</span><span className="fn" style=${{ background: r.c }}>${r.n}</span></div>`)}</div>`;
}
function ReactBar({ react }) {
  return html`<div className="reactbar" aria-label="Send a reaction">${REACTS.map(e => html`<button key=${e} onClick=${() => react(e)} aria-label=${'React ' + e}>${e}</button>`)}</div>`;
}

// ---------- small controls ----------
function KickBtn({ p, kick }) {
  const [c, setC] = useState(false);
  useEffect(() => { if (!c) return; const t = setTimeout(() => setC(false), 4000); return () => clearTimeout(t); }, [c]);
  return c ? html`<span className="kick" onClick=${e => e.stopPropagation()}><button className="kyes" onClick=${() => kick(p.id)}>Remove</button><button className="kno" onClick=${() => setC(false)}>Keep</button></span>`
    : html`<button className="x" title=${'Remove ' + p.name} aria-label=${'Remove ' + p.name} onClick=${e => { e.stopPropagation(); setC(true); }}>✕</button>`;
}

function MeChip({ me, i, rename, online }) {
  const [edit, setEdit] = useState(false), [v, setV] = useState(me.name);
  const save = () => { const n = clean(v); if (n !== me.name) rename(n); setEdit(false); };
  if (edit) return html`<span className="chip mechip"><${Av} p=${me} i=${i}/><input id="rn" className="rename" maxLength="24" value=${v} autoFocus onInput=${e => setV(e.target.value)} onKeyDown=${e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEdit(false); }}/>
    <button className="ghost sm" onMouseDown=${e => e.preventDefault()} onClick=${save}>Save</button><button className="ghost sm" onClick=${() => setEdit(false)}>Cancel</button></span>`;
  return html`<span className="mechip-wrap"><span className="chip mechip"><${Av} p=${me} i=${i} on=${online}/>${me.name}${me.isAdmin ? ' 👑' : ''}</span>
    <button className="ghost sm editn" onClick=${() => { setV(me.name); setEdit(true); }} aria-label="Edit your name">✎ <span>Edit name</span></button></span>`;
}

// ---------- waiting room (landing page) ----------
function WaitingRoom({ ctx }) {
  const { order, uid, me, isOwner, online, kick, join, leave, hostLogin, game, host, rename } = ctx;
  const saved = (() => { try { return localStorage.getItem('uxr-name') || ''; } catch (e) { return ''; } })();
  const [name, setName] = useState(saved);
  const [busy, setBusy] = useState(false), [sureLeave, setSureLeave] = useState(false);
  const [hostOpen, setHostOpen] = useState(false), [code, setCode] = useState(''), [hostMsg, setHostMsg] = useState('');
  const inp = useRef(null);
  useEffect(() => { if (!me && inp.current) inp.current.focus(); }, [me]);
  const go = async e => { e.preventDefault(); if (!name.trim() || busy) return; setBusy(true); tone(600, .1, 'triangle', .1);
    try { localStorage.setItem('uxr-name', clean(name)); } catch (er) {}
    try { await join(name); applause(1.4); } catch (er) { toast('Could not join. Check your connection and try again.'); } setBusy(false); };
  const unlock = async () => { if (!code.trim()) return; setHostMsg('Checking…'); const ok = await hostLogin(code.trim()); setHostMsg(ok ? '' : 'That host code is not right.'); if (ok) { setHostOpen(false); setCode(''); chime(); } };
  const started = game.phase && game.phase !== 'lobby';
  const color = AV[order.length % AV.length];
  return html`<div className="room">
    <div className="cover">
      <${Wheel} rot=${[0, 0, 0]} idle=${true} label="UX"/>
      <div className="console join">
        <div className="onair">● ${started ? 'Show in progress' : 'Waiting room'}</div>
        <div className="title">UX<br/>Roulette</div>
        <p className="sub">The design game show. Spin a user, a problem and a screen, sketch your solution, then win the crowd.</p>
        ${me ? html`<div className="incard">
            <div className="row"><span className="av big" style=${{ background: AV[order.indexOf(me) % AV.length] }}>${me.name[0].toUpperCase()}</span>
              <div><b className="inname">You’re in, ${me.name}!</b><div className="kbd">${isOwner ? 'You’re the host. Start the show from the host bar below when everyone is here.' : 'Sit tight. The host starts the show when everyone is here.'}</div></div></div>
            ${!isOwner ? html`<div className="row"><button className="ghost sm" onClick=${() => sureLeave ? leave() : (setSureLeave(true), setTimeout(() => setSureLeave(false), 4000))}>${sureLeave ? 'Leave the game? Click again' : 'Leave the game'}</button></div>` : null}
          </div>`
        : html`<form className="joinform" onSubmit=${go}>
            <label htmlFor="nm" className="lab" style=${{ color: 'var(--gold)' }}>Take a seat: your name</label>
            <div className="row"><span className="av big" style=${{ background: color }}>${(name.trim()[0] || '?').toUpperCase()}</span>
              <input id="nm" ref=${inp} className="nameIn" maxLength="24" autoComplete="off" placeholder="Type your name" value=${name} onInput=${e => setName(e.target.value)}/>
              <button className="cta" disabled=${!name.trim() || busy}>${busy ? 'Joining…' : 'Join the show 🎤'}</button></div>
            ${started ? html`<p className="kbd">The show has already started. You’ll join as contestant #${order.length + 1}.</p>` : null}
          </form>`}
        <div className="hostline">${host ? html`<span>👑 Host: <b>${host.name}</b>${host.id === uid ? ' (you)' : ''}</span>` : game.admin ? html`<span>👑 The host is on the way</span>` : html`<span>👑 No host yet</span>`}
          ${!isOwner ? (hostOpen ? html`<span className="row hostLogin"><input id="hc" className="nameIn" type="password" autoComplete="off" placeholder="Host code" value=${code} onInput=${e => setCode(e.target.value)} onKeyDown=${e => e.key === 'Enter' && (e.preventDefault(), unlock())}/>
              <button type="button" className="ghost sm" onClick=${unlock}>Unlock 👑</button>${hostMsg ? html`<span className="kbd">${hostMsg}</span>` : null}</span>`
            : html`<button type="button" className="linkBtn" onClick=${() => setHostOpen(true)}>I’m the host</button>`) : null}</div>
      </div>
    </div>
    <div>
      <div className="lab" style=${{ color: 'var(--mute)', marginBottom: 12 }}>In the studio · ${order.length}</div>
      <div className="seats">${order.map((p, i) => html`<div key=${p.id} className=${'seat' + (online[p.id] ? '' : ' off') + (p.id === uid ? ' me' : '')} style=${{ '--c': AV[i % AV.length] }}>
          <span className="bigav">${p.name[0].toUpperCase()}<i className=${'od' + (online[p.id] ? ' on' : '')}></i></span>
          <b>${p.name}${p.isAdmin ? ' 👑' : ''}</b><span className="kbd">${p.id === uid ? 'You' : p.isAdmin ? 'Host' : online[p.id] ? 'In the studio' : 'Away'}</span>
          ${isOwner && !p.isAdmin ? html`<${KickBtn} p=${p} kick=${kick}/>` : null}</div>`)}
        ${order.length ? null : html`<div className="seat empty"><span className="bigav">+</span><b>Nobody yet</b><span className="kbd">Be the first to take a seat</span></div>`}</div>
    </div>
    <div className="how">${[['🎰', 'Spin', 'One by one, the wheel picks your user, problem and screen.'], ['✏️', 'Sketch', '6 minutes to design one solution.'], ['🎤', 'Share', 'Walk us through it on Teams.'], ['🏆', 'Awards', 'Vote for your teammates. No self-votes.']].map(([e, t, d]) => html`<div key=${t}><span>${e}</span><b>${t}</b><p>${d}</p></div>`)}</div>
  </div>`;
}

// ---------- contestants list ----------
function Lineup({ ctx, sel, onSel }) {
  const { order, uid, round, isOwner, kick, current, next, online } = ctx;
  return html`<div className="list">${order.map((p, i) => { const r = p.spins[round]; const me = p.id === uid; const cur = current && current.id === p.id; const sk = p.skip[round] && !r;
    const status = r ? html`<span className="mini3">${r.map((n, k) => RINGS[k].items[n][0]).join(' ')}</span>` : sk ? html`<span className="st">Skipped</span>` : cur ? html`<span className="st now">Spinning now</span>` : next && next.id === p.id ? html`<span className="st">Up next</span>` : html`<span className="st">Waiting</span>`;
    const on = sel === p.id;
    return html`<div key=${p.id} className=${'crow pickable' + (cur ? ' cur' : '') + (on ? ' sel' : '') + (online[p.id] ? '' : ' off')} role="button" tabIndex="0" aria-pressed=${on} title=${'Show ' + (me ? 'your' : p.name + '’s') + ' challenge'}
      onClick=${() => onSel(p.id)} onKeyDown=${e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSel(p.id))}>
      <span className="num">${i + 1}</span><${Av} p=${p} i=${i} on=${!!online[p.id]}/>
      <span className="nm">${p.name}${p.isAdmin ? ' 👑' : ''}${me ? html` <em>(you)</em>` : ''}</span>${status}
      ${isOwner && !p.isAdmin ? html`<${KickBtn} p=${p} kick=${kick}/>` : html`<span></span>`}</div>`; })}</div>`;
}

// ---------- round 1: spin ----------
function Spin({ ctx }) {
  const { order, uid, round, me, current, allSpun, writeMine } = ctx;
  const [rot, setRot] = useState([0, 0, 0]);
  const [spinning, setSpinning] = useState(false);
  const [show, setShow] = useState(null);
  const [sel, setSel] = useState(uid);
  const [revealed, setRevealed] = useState(() => new Set());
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
    setTimeout(() => { setSpinning(false); setRevealed(s => new Set([...s, pid])); fanfare(); applause(1.4); confetti(pid === uid ? 120 : 50); busy.current = false; setTimeout(play, 900); }, maxD + 100);
  };
  useEffect(() => {
    const done = order.filter(p => p.spins[round]);
    if (seen.current === null || seen.current.round !== round) {
      seen.current = { round, ids: new Set(done.map(p => p.id)) };
      setRevealed(new Set(done.map(p => p.id)));
      const mine = me && me.spins[round];
      if (mine) setRot(restRot(mine));
      else { const last = done.sort((a, b) => (b.spunAt?.[round] || 0) - (a.spunAt?.[round] || 0))[0]; setRot(last ? restRot(last.spins[round]) : [0, 0, 0]); }
      setShow(null);
      return;
    }
    done.forEach(p => { if (!seen.current.ids.has(p.id)) { seen.current.ids.add(p.id); q.current.push({ pid: p.id, res: p.spins[round] }); } });
    play();
  }, [order, round]);

  const myTurn = current && current.id === uid && !spinning;
  const spin = () => { if (!myTurn) return; const res = pickRes(order, round); tone(700, .1, 'triangle', .1); writeMine({ ['spins/' + round]: res, ['spunAt/' + round]: snow() }); };
  useEffect(() => { const k = e => { if (e.code === 'Space' && !/INPUT|TEXTAREA|BUTTON/.test(e.target.tagName)) { e.preventDefault(); spin(); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); });
  const shownP = show && order.find(p => p.id === show.pid);
  const live = spinning && show && shownP;
  const pid = live ? show.pid : sel;
  const p = order.find(x => x.id === pid) || me;
  const res = live ? show.res : p && p.spins[round];
  const label = spinning ? '• • •' : myTurn ? 'SPIN' : allSpun ? '✓' : 'WAIT';
  return html`<div className="spinGrid">
    <div><${Wheel} rot=${rot} spinning=${spinning} onSpin=${spin} canSpin=${myTurn} label=${label} used=${UNIQUE.map((u, ri) => u ? takenIn(order, round, ri, revealed) : null)}/>
      <p className="kbd legend">Darkened slices on the Problem and Screen rings are taken this round.</p>
      ${myTurn ? html`<div className="yourturn">🎯 It’s your turn! Hit <b>SPIN</b> or press space.</div>`
        : html`<p className="turn">${live ? html`<b>${shownP.name}</b> is spinning…` : current ? html`Now spinning: <b>${current.name}</b>` : allSpun ? 'Everyone has a challenge!' : 'Waiting for contestants…'}</p>`}</div>
    <div className="console">
      <div><div className="lab" style=${{ color: 'var(--gold)', marginBottom: 10 }}>${live ? '🎰 ' + (p.id === uid ? 'You are' : p.name + ' is') + ' spinning…' : p ? (p.id === uid ? 'Your challenge' : p.name + '’s challenge') : ''}</div>
        ${res ? html`<${Task} res=${res} shown=${live ? show.shown : [true, true, true]}/>` : html`<div className="notice">${p && p.id === uid ? 'Your challenge appears here after your spin.' : (p ? p.name : 'They') + ' hasn’t spun yet.'}</div>`}</div>
      <p className="kbd" style=${{ margin: 0 }}>Tap a contestant to see their challenge.</p>
      <${Lineup} ctx=${ctx} sel=${sel} onSel=${id => { setSel(id); tone(800, .04, 'sine', .05); }}/>
    </div></div>`;
}

// ---------- round 2: sketch ----------
function Sketch({ ctx }) {
  const { game, me, round, isOwner } = ctx;
  const now = useNow(250);
  const left = timeLeft(game, now);
  const running = !!game.endAt && left > 0, over = !!game.endAt && left === 0;
  const [flash, setF] = useState({ text: '', n: 0 }); const say = t => setF(f => ({ text: t, n: f.n + 1 }));
  const prev = useRef(left);
  useEffect(() => { const p = prev.current; prev.current = left; if (!running && !over) return;
    if (p > 180 && left <= 180 && left > 0) { chime(); say('Halfway there!'); }
    else if (p > 60 && left <= 60 && left > 0) { chime(); say('1 minute left!'); }
    else if (left <= 3 && left > 0 && p !== left) tone(660, .1, 'sine', .08);
    if (p > 0 && left === 0) { fanfare(); applause(); confetti(160); say('Pencils down! 🎉'); } }, [left]);
  const mine = me && me.spins[round];
  return html`<div className="stage">
    <${RingTimer} left=${left} total=${Math.max(SKETCH, left)} color=${left <= 60 ? '#F43F5E' : '#FFC547'}>
      <div className="lab" style=${{ color: '#E3B9B0' }}>${over ? 'Time!' : running ? 'Sketching' : game.paused != null ? 'Paused' : 'Get ready'}</div><div className="big">${fmt(left)}</div></${RingTimer}>
    <div className="console">
      <h1>6-minute <span>sketch</span></h1>
      <p className="sub">${running ? 'One challenge, one big idea. Work however you like.' : over ? 'Pencils down! Get ready to share.' : isOwner ? 'Start the clock from the host bar when the team is set.' : 'The host will start the clock in a moment.'}</p>
      ${mine ? html`<${Task} res=${mine}/>` : html`<div className="notice">You don’t have a challenge this round. Watch and cheer!</div>`}
    </div><${Flash} f=${flash}/></div>`;
}

// ---------- round 3: share ----------
function Share({ ctx }) {
  const { game, order, round, uid, react, online } = ctx;
  const s = Math.min(Math.max(0, game.sharer || 0), Math.max(0, order.length - 1));
  const p = order[s];
  const prevS = useRef(s);
  useEffect(() => { if (prevS.current !== s) { tone(600, .1, 'triangle', .1); applause(1.2); } prevS.current = s; }, [s]);
  if (!p) return html`<div className="notice">No contestants yet.</div>`;
  return html`<div className="stage">
    <div className="console">
      <div className="lab" style=${{ color: 'var(--gold)' }}>Now on stage · ${s + 1} of ${order.length}</div>
      <div className="presenter" style=${{ color: AV[s % AV.length] }}>${p.name}${p.id === uid ? ' (you!)' : ''}</div>
      <p className="sub">${p.id === uid ? 'You’re on! Unmute on Teams and walk us through your solution and why you made those decisions.' : 'Listen in on Teams, and cheer with the reactions below.'}</p>
      <${ReactBar} react=${react}/>
      <div className="chips">${order.map((q, k) => html`<span key=${q.id} className=${'chip' + (k === s ? ' on' : k < s ? ' past' : '')}><${Av} p=${q} i=${k} on=${!!online[q.id]}/>${q.name}</span>`)}</div>
    </div>
    <div>${p.spins[round] ? html`<${Task} res=${p.spins[round]}/>` : html`<div className="notice">${p.name} didn’t spin this round.</div>`}</div>
  </div>`;
}

// ---------- round 4: awards ----------
const normPicks = v => (v && v.picks && typeof v.picks === 'object' && !Array.isArray(v.picks) ? v.picks : {});
function winnersOf(order, votes, round) {
  const ids = order.map(p => p.id), tally = AWARDS.map(() => ({}));
  votes.filter(v => v.r === round && ids.includes(v.id)).forEach(v => { const pk = normPicks(v); AWARDS.forEach((_, a) => { const p = pk[pickKey(a)]; if (ids.includes(p) && p !== v.id) tally[a][p] = (tally[a][p] || 0) + 1; }); });
  const best = a => Math.max(0, ...Object.values(tally[a]));
  const seq = AWARDS.map((_, a) => a).sort((x, y) => best(y) - best(x) || x - y), taken = new Set(), w = AWARDS.map(() => null);
  seq.forEach(a => { const c = ids.filter(id => tally[a][id] > 0 && !taken.has(id)).sort((x, y) => tally[a][y] - tally[a][x] || ids.indexOf(x) - ids.indexOf(y)); if (c.length) { w[a] = c[0]; taken.add(c[0]); } });
  return w;
}

function Awards({ ctx }) {
  const { order, votes, round, uid, isOwner, game, writeVote, online, react } = ctx;
  const mineDoc = votes.find(v => v.id === uid && v.r === round);
  const [picks, setPicks] = useState(() => ({ ...normPicks(mineDoc) }));
  const [step, setStep] = useState(() => (mineDoc && mineDoc.done ? AWARDS.length : 0));
  const others = order.filter(p => p.id !== uid);
  const choose = (a, pid) => { const next = { ...picks }; if (next[pickKey(a)] === pid) delete next[pickKey(a)]; else next[pickKey(a)] = pid; setPicks(next); tone(900, .06, 'sine', .08); writeVote({ r: round, picks: next, done: false }); if (next[pickKey(a)] && a < AWARDS.length - 1) setTimeout(() => setStep(st => st === a ? a + 1 : st), 450); };
  const finish = () => { writeVote({ r: round, picks, done: true }); setStep(AWARDS.length); chime(); };
  const voted = new Set(votes.filter(v => v.r === round && v.done).map(v => v.id));
  const winners = useMemo(() => winnersOf(order, votes, round), [order, votes, round]);
  const nameOf = id => (order.find(p => p.id === id) || {}).name;
  const rev = game.reveal;
  const [shown, setShown] = useState(false);
  useEffect(() => { if (rev == null) return; if (rev === -2) { fanfare(); applause(2.4); confetti(220); return; } setShown(false); for (let k = 0; k < 16; k++) tone(140 + Math.random() * 40, .06, 'triangle', .12, k * .1); const t = setTimeout(() => { setShown(true); fanfare(); applause(); confetti(140); }, 1700); return () => clearTimeout(t); }, [rev, game.revealAt]);
  const win = new Set(winners.filter(Boolean));
  const aw = AWARDS[Math.min(step, AWARDS.length - 1)];
  return html`<div className="awards">
    <div className="row" style=${{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
      <div><h1>Award <span>ceremony</span></h1><p className="sub">Pick one teammate for each award. Skip any you like. No self-votes.</p></div>
      <div className="voted"><span className="kbd">Votes in · ${voted.size} of ${order.length}</span><div className="chips">${order.map((p, i) => html`<span key=${p.id} className=${'vav' + (voted.has(p.id) ? ' in' : '')} title=${p.name + (voted.has(p.id) ? ' voted' : ' is voting')}><${Av} p=${p} i=${i}/>${voted.has(p.id) ? html`<i>✓</i>` : null}</span>`)}</div></div>
    </div>
    ${step < AWARDS.length ? html`<div className="ballot" style=${{ '--a': aw[3], '--b': aw[4] }}>
        <div className="bsteps">${AWARDS.map((x, a) => html`<button key=${a} className=${'bs' + (a === step ? ' now' : picks[pickKey(a)] ? ' done' : '')} onClick=${() => setStep(a)} aria-label=${'Award ' + (a + 1) + ': ' + x[1]}>${x[0]}</button>`)}</div>
        <div className="btop"><span className="be">${aw[0]}</span><div><h2>${aw[1]}</h2><p>${aw[2]}</p></div></div>
        ${others.length ? html`<div className="bgrid">${others.map(p => { const i = order.indexOf(p); const on = picks[pickKey(step)] === p.id; return html`<button key=${p.id} className=${'bpick' + (on ? ' on' : '')} aria-pressed=${on} onClick=${() => choose(step, p.id)}><${Av} p=${p} i=${i}/><span>${p.name}</span>${on ? html`<b>⭐</b>` : null}</button>`; })}</div>` : html`<div className="notice">Nobody else to vote for yet.</div>`}
        <div className="row bnav"><button className="ghost" disabled=${step === 0} onClick=${() => setStep(step - 1)}>← Back</button>
          ${step < AWARDS.length - 1 ? html`<button className="ghost" onClick=${() => setStep(step + 1)}>${picks[pickKey(step)] ? 'Next →' : 'Skip →'}</button>` : null}
          <button className="cta" onClick=${finish}>Submit my votes ✓</button></div>
      </div>`
      : html`<div className="ballot done"><div className="btop"><span className="be">🗳️</span><div><h2>Your votes are in</h2><p>Waiting for the host to reveal the winners.</p></div></div>
        <div className="chips">${AWARDS.map((x, a) => html`<span key=${a} className="chip">${x[0]} ${nameOf(picks[pickKey(a)]) || 'Skipped'}</span>`)}</div>
        <div className="row"><button className="ghost" onClick=${() => setStep(0)}>Change my votes</button></div></div>`}
    ${rev != null && html`<div className="overlay">
      ${rev >= 0 ? html`<div className="reveal" key=${rev + '-' + game.revealAt}>
        <div className="e">${AWARDS[rev][0]}</div><h2>${AWARDS[rev][1]}</h2><p className="sub">${AWARDS[rev][2]}</p>
        <div style=${{ minHeight: 140, display: 'grid', placeItems: 'center', margin: '18px 0' }}>${shown ? html`<div className="winner">${winners[rev] ? nameOf(winners[rev]) : 'No votes for this one'}</div>` : html`<div className="drum">and the award goes to…</div>`}</div>
        <${ReactBar} react=${react}/>
        ${isOwner ? null : html`<p className="kbd">The host reveals the next award.</p>`}</div>`
      : html`<div className="reveal"><div className="e">🎬</div><h2>That’s a wrap!</h2>
        <div className="chips" style=${{ justifyContent: 'center', margin: '18px 0' }}>${AWARDS.map((x, a) => winners[a] && html`<span key=${a} className="chip on">${x[0]} ${nameOf(winners[a])}</span>`)}</div>
        ${order.some(p => !win.has(p.id)) && html`<p className="sub">👏 A big round of applause for ${order.filter(p => !win.has(p.id)).map(p => p.name).join(', ')}. Every idea made the show.</p>`}
        <${ReactBar} react=${react}/></div>`}
    </div>`}
  </div>`;
}

// ---------- host bar ----------
function HostBar({ ctx }) {
  const { game, order, round, setGame, current, allSpun, spinFor, skipFor, votes, newRound, invite, copied, phase, clearReactions, resetGame, stepDown } = ctx;
  const now = useNow(phase === 'sketch' ? 250 : 5000);
  const [sure, setSure] = useState('');
  const ask = (k, fn) => { if (sure === k) { setSure(''); fn(); } else { setSure(k); setTimeout(() => setSure(s => s === k ? '' : s), 4000); } };
  const left = timeLeft(game, now), over = !!game.endAt && left === 0, running = !!game.endAt && left > 0;
  const voted = votes.filter(v => v.r === round && v.done).length;
  let main = null;
  if (phase === 'lobby') main = html`<span className="hb-info">${order.length} in the studio</span><button className="cta red" disabled=${!order.length} onClick=${() => { chime(); setGame({ phase: 'play' }); }}>Start the show 🎬</button>`;
  else if (phase === 'play') main = html`${current ? html`<span className="hb-info">Now: <b>${current.name}</b></span>
      <button className="ghost" onClick=${() => spinFor(current.id)}>🎰 Spin for ${current.name}</button><button className="ghost" onClick=${() => skipFor(current.id)}>⏭ Skip</button>` : html`<span className="hb-info">Everyone has a challenge ✓</span>`}
    <button className="cta red" onClick=${() => allSpun ? (chime(), setGame({ phase: 'sketch', endAt: null, paused: null })) : ask('sk', () => setGame({ phase: 'sketch', endAt: null, paused: null }))}>${sure === 'sk' ? 'Not everyone spun. Go anyway?' : 'Go to sketch →'}</button>`;
  else if (phase === 'sketch') main = html`<span className="hb-info big">${fmt(left)}</span>
    ${!game.endAt && game.paused == null ? html`<button className="cta" onClick=${() => { chime(); setGame({ endAt: snow() + SKETCH * 1000, paused: null }); }}>▶ Start the 6 minutes</button>`
      : running ? html`<button className="cta" onClick=${() => setGame({ paused: left, endAt: null })}>⏸ Pause</button>` : game.paused != null ? html`<button className="cta" onClick=${() => setGame({ endAt: snow() + left * 1000, paused: null })}>▶ Resume</button>` : null}
    ${!over ? html`<button className="ghost" onClick=${() => game.endAt ? setGame({ endAt: game.endAt + 60000 }) : setGame({ paused: (game.paused ?? SKETCH) + 60 })}>+1 min</button>` : null}
    ${game.endAt || game.paused != null ? html`<button className="ghost" onClick=${() => ask('rs', () => setGame({ endAt: null, paused: null }))}>${sure === 'rs' ? 'Reset the clock?' : '↺ Reset'}</button>` : null}
    <button className="cta red" onClick=${() => over ? setGame({ phase: 'share', sharer: 0 }) : ask('sh', () => setGame({ phase: 'share', sharer: 0 }))}>${sure === 'sh' ? 'Time isn’t up. Go anyway?' : 'Go to share →'}</button>`;
  else if (phase === 'share') { const s = Math.min(game.sharer || 0, Math.max(0, order.length - 1)); main = html`<span className="hb-info">On stage: <b>${order[s] ? order[s].name : '-'}</b> (${s + 1}/${order.length})</span>
    <button className="ghost" disabled=${s === 0} onClick=${() => setGame({ sharer: s - 1 })}>← Back</button>
    ${s < order.length - 1 ? html`<button className="cta" onClick=${() => setGame({ sharer: s + 1 })}>Next contestant →</button>` : html`<button className="cta red" onClick=${() => setGame({ phase: 'awards', reveal: null })}>Go to awards →</button>`}`; }
  else if (phase === 'awards') { const rev = game.reveal; main = rev == null ? html`<span className="hb-info">Votes in: <b>${voted} of ${order.length}</b></span>
      <button className="cta red" onClick=${() => voted === order.length ? setGame({ reveal: AWARDS.length - 1, revealAt: snow() }) : ask('rv', () => setGame({ reveal: AWARDS.length - 1, revealAt: snow() }))}>${sure === 'rv' ? 'Not everyone voted. Reveal anyway?' : '🥁 Reveal the winners'}</button>`
    : rev >= 0 ? html`<span className="hb-info">Award ${AWARDS.length - rev} of ${AWARDS.length}</span><button className="cta" onClick=${() => setGame(rev === 0 ? { reveal: -2 } : { reveal: rev - 1, revealAt: snow() })}>${rev === 0 ? 'Finish ✨' : 'Next award →'}</button><button className="ghost" onClick=${() => setGame({ reveal: null })}>Close</button>`
    : html`<span className="hb-info">That’s a wrap 🎬</span><button className="ghost" onClick=${() => setGame({ reveal: null })}>Close</button>`; }
  return html`<div className="hostbar" role="region" aria-label="Host controls"><span className="hb-tag">👑 Host</span>${main}
    <span className="hb-sp"></span>
    <button className="ghost sm" onClick=${invite}>${copied ? '✓ Copied' : '🔗 Invite link'}</button>
    <button className="ghost sm" onClick=${() => ask('nr', () => { newRound(); clearReactions(); })}>${sure === 'nr' ? 'New round? Click again' : '🔄 New round'}</button>
    <button className="ghost sm" onClick=${() => ask('sd', stepDown)}>${sure === 'sd' ? 'Give up the host seat?' : 'Step down'}</button>
    <button className="ghost sm danger" onClick=${() => ask('rg', resetGame)}>${sure === 'rg' ? 'Remove everyone & reset? Click again' : '⟲ Reset game'}</button></div>`;
}

function StatusBar({ ctx }) {
  const { phase, game, allSpun, votes, round, uid, current } = ctx;
  let t = '';
  if (phase === 'lobby') t = '⏳ Waiting for the host to start the show…';
  else if (phase === 'play' && allSpun) t = '⏳ Everyone has a challenge. The host will start the sketch round.';
  else if (phase === 'play' && current && current.id !== uid) t = `🎰 Watching ${current.name} spin…`;
  else if (phase === 'sketch' && !game.endAt && game.paused == null) t = '⏳ The host will start the clock in a moment.';
  else if (phase === 'sketch' && game.paused != null) t = '⏸ The host paused the clock.';
  else if (phase === 'awards' && game.reveal == null && votes.some(v => v.id === uid && v.r === round && v.done)) t = '🥁 Waiting for the host to reveal the winners…';
  return t ? html`<div className="statusbar">${t}</div>` : null;
}

// ---------- stepper ----------
function Stepper({ phase, isOwner, go }) {
  const at = PHASES.findIndex(([k]) => k === phase);
  return html`<nav className="stepper" aria-label="Game rounds">${PHASES.map(([k, l], i) => html`<${React.Fragment} key=${k}>
    ${i > 0 ? html`<span className=${'seg' + (i <= at ? ' done' : '')}></span>` : null}
    <button className=${'stp' + (i < at ? ' done' : i === at ? ' now' : '')} aria-current=${i === at ? 'step' : undefined} disabled=${!isOwner} title=${isOwner ? 'Go to ' + l : i === at ? 'You are here' : 'The host moves the game'} onClick=${() => isOwner && go(k)}>
      <span className="dot">${i < at ? '✓' : i + 1}</span><span className="sl">${l}${i === at ? html`<small>now</small>` : null}</span></button></${React.Fragment}>`)}</nav>`;
}

// ---------- live cursors ----------
function Cursors({ cursors, order, uid, online }) {
  const now = useNow(1000);
  return html`<div className="cursors" aria-hidden="true">${cursors.map(c => { const i = order.findIndex(p => p.id === c.id); if (c.id === uid || i < 0 || (online && !online[c.id])) return null; const x = Number(c.x), y = Number(c.y); if (!(x >= 0 && x <= 1 && y >= 0 && y <= 1)) return null; const age = now - (Number(c.t) || 0); if (age > 60000) return null; const idle = age > 8000; const col = AV[i % AV.length];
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



// ---------- app ----------
function App() {
  const [conn, setConn] = useState('loading');
  const [uid, setUid] = useState(null), [hostErr, setHostErr] = useState(false), [copied, setCopied] = useState(false);
  const [game, setGameS] = useState({}), [players, setPlayers] = useState([]), [votes, setVotes] = useState([]);
  const [pLoaded, setPLoaded] = useState(false), [cursors, setCursors] = useState([]), [online, setOnline] = useState({}), [floats, setFloats] = useState([]);
  const leftRef = useRef(false), dbRef = useRef(null), gameRef = useRef(game), gotGame = useRef(false), claimRef = useRef(null), orderRef = useRef([]);
  gameRef.current = game;
  const base = 'rooms/' + ROOM + '/';

  useEffect(() => {
    if (!firebaseConfig || !firebaseConfig.apiKey || /PASTE/.test(firebaseConfig.apiKey)) { setConn('setup'); return; }
    let unsubs = [];
    const timer = setTimeout(() => setConn(c => c === 'loading' ? 'slow' : c), 10000);
    const t0 = Date.now();
    try {
      const app = initializeApp(firebaseConfig), auth = getAuth(app), db = getDatabase(app);
      dbRef.current = db;
      unsubs.push(onValue(ref(db, '.info/serverTimeOffset'), s => { offset = Number(s.val()) || 0; }));
      unsubs.push(onAuthStateChanged(auth, user => {
        if (!user) return;
        const id = user.uid; setUid(id);
        const key = new URLSearchParams(location.search).get('host');
        if (key) { claimRef.current = key; try { history.replaceState(null, '', location.pathname); } catch (e) {} }
        const oref = ref(db, base + 'online/' + id);
        unsubs.push(onValue(ref(db, '.info/connected'), s => { if (s.val()) { onDisconnect(oref).remove().catch(() => {}); set(oref, true).catch(() => {}); } }));
        onDisconnect(ref(db, base + 'cursors/' + id)).remove().catch(() => {});
        unsubs.push(onValue(ref(db, base + 'game'), s => { gotGame.current = true; clearTimeout(timer); setConn('on'); setGameS(s.val() || {}); }, () => setConn('off')));
        unsubs.push(onValue(ref(db, base + 'players'), s => { setPLoaded(true); setPlayers(Object.entries(s.val() || {}).map(([k, v]) => ({ ...(v || {}), id: k }))); }));
        unsubs.push(onValue(ref(db, base + 'votes'), s => setVotes(Object.entries(s.val() || {}).map(([k, v]) => ({ ...(v || {}), id: k })))));
        unsubs.push(onValue(ref(db, base + 'online'), s => setOnline(s.val() || {}), () => {}));
        unsubs.push(onValue(ref(db, base + 'cursors'), s => setCursors(Object.entries(s.val() || {}).map(([k, v]) => ({ ...(v || {}), id: k }))), () => {}));
        unsubs.push(onChildAdded(query(ref(db, base + 'reactions'), limitToLast(12)), s => {
          const v = s.val() || {}; if (!REACTS.includes(v.e) || (Number(v.t) || 0) < t0 + offset - 2000) return;
          const ord = orderRef.current, i = ord.findIndex(p => p.id === v.by); if (i < 0) return;
          const f = { k: s.key, e: v.e, n: ord[i].name, c: AV[i % AV.length], x: 8 + Math.random() * 84 };
          setFloats(l => [...l.slice(-24), f]); setTimeout(() => setFloats(l => l.filter(x => x.k !== f.k)), 3200);
        }, () => {}));
      }));
      signInAnonymously(auth).catch(() => { clearTimeout(timer); setConn('off'); });
    } catch (e) { clearTimeout(timer); setConn('off'); }
    return () => { clearTimeout(timer); unsubs.forEach(u => { try { u(); } catch (e) {} }); };
  }, []);

  const isOwner = !!uid && game.admin === uid;
  const claim = async code => {
    const db = dbRef.current;
    await set(ref(db, base + 'hosts/' + uid), code);
    await set(ref(db, base + 'game/admin'), uid);
    const g = gameRef.current;
    await update(ref(db, base + 'game'), { round: Number.isInteger(g.round) ? g.round : 1, phase: g.phase || 'lobby' });
  };
  useEffect(() => { if (conn !== 'on' || !uid || !claimRef.current) return; const code = claimRef.current; claimRef.current = null; claim(code).then(() => setHostErr(false), () => setHostErr(true)); }, [conn, uid]);

  const setGame = patch => { if (!isOwner) return; const next = { ...gameRef.current, ...patch }; Object.keys(next).forEach(k => next[k] == null && delete next[k]); gameRef.current = next; setGameS(next); safe(update(ref(dbRef.current, base + 'game'), patch)); };
  const writeMine = patch => safe(update(ref(dbRef.current, base + 'players/' + uid), patch));
  const writeVote = data => safe(set(ref(dbRef.current, base + 'votes/' + uid), data));
  const join = async name => { await update(ref(dbRef.current, base + 'players/' + uid), { name: clean(name), joinedAt: Math.min(snow(), Date.now() + offset) }); };
  const leave = () => { leftRef.current = true; setTimeout(() => { leftRef.current = false; }, 3000); safe(remove(ref(dbRef.current, base + 'votes/' + uid))); safe(remove(ref(dbRef.current, base + 'players/' + uid))); };
  const rename = name => { try { localStorage.setItem('uxr-name', name); } catch (e) {} writeMine({ name }); toast('✎ You’re now ' + name); };
  const kick = id => { safe(remove(ref(dbRef.current, base + 'players/' + id))); safe(remove(ref(dbRef.current, base + 'votes/' + id))); };
  const hostLogin = async c => { try { await claim(c); return true; } catch (e) { return false; } };
  const invite = async () => { const url = location.origin + location.pathname; try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch (e) { window.prompt('Copy this invite link:', url); } };
  const lastReact = useRef(0);
  const react = e => { const n = Date.now(); if (n - lastReact.current < 350) return; lastReact.current = n; safe(push(ref(dbRef.current, base + 'reactions'), { by: uid, e, t: snow() })); };
  const clearReactions = () => safe(remove(ref(dbRef.current, base + 'reactions')));

  const round = Number.isInteger(game.round) ? game.round : 1;
  const order = useMemo(() => {
    const ps = players.map(p => ({ id: p.id, name: clean(p.name), joinedAt: Number(p.joinedAt) || 0, isAdmin: p.id === game.admin,
      spins: Object.fromEntries(Object.entries(p.spins || {}).map(([k, r]) => [k, resOf(r)]).filter(([, r]) => okRes(r))), spunAt: p.spunAt || {}, skip: p.skip || {} }));
    return ps.sort((a, b) => (b.isAdmin - a.isAdmin) || a.joinedAt - b.joinedAt || (a.id < b.id ? -1 : 1));
  }, [players, game.admin]);
  orderRef.current = order;
  const me = order.find(p => p.id === uid);
  const host = order.find(p => p.isAdmin);
  const pending = order.filter(p => !p.spins[round] && !p.skip[round]);
  const current = pending[0], next = pending[1];
  const allSpun = order.length > 0 && !current;
  const phase = PHASES.some(([k]) => k === game.phase) ? game.phase : 'lobby';
  const spinFor = id => { const res = pickRes(order, round); safe(update(ref(dbRef.current, base + 'players/' + id), { ['spins/' + round]: res, ['spunAt/' + round]: snow() })); };
  const skipFor = id => safe(update(ref(dbRef.current, base + 'players/' + id), { ['skip/' + round]: true }));
  const resetGame = async () => {
    const db = dbRef.current;
    await Promise.all(order.filter(p => p.id !== uid).flatMap(p => [remove(ref(db, base + 'players/' + p.id)), remove(ref(db, base + 'votes/' + p.id))]).map(safe));
    safe(remove(ref(db, base + 'votes/' + uid)));
    safe(update(ref(db, base + 'players/' + uid), { spins: null, spunAt: null, skip: null }));
    clearReactions();
    setGame({ round: 1, phase: 'lobby', endAt: null, paused: null, sharer: 0, reveal: null, resetAt: snow() });
    toast('⟲ Game reset. The waiting room is open.');
  };
  const stepDown = () => { setGame({ admin: null }); toast('You stepped down. Anyone with the host code can take the seat.'); };
  const newRound = () => setGame({ round: round + 1, phase: 'play', endAt: null, paused: null, sharer: 0, reveal: null });

  // broadcast my cursor
  const joined = !!me;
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

  // toasts for what happens in the room
  const prev = useRef(null);
  useEffect(() => {
    if (conn !== 'on' || !pLoaded) return;
    const p = prev.current, ids = new Set(order.map(x => x.id));
    const myTurn = phase === 'play' && current && current.id === uid;
    if (p) {
      if (joined) order.forEach(x => { if (!p.ids.has(x.id) && x.id !== uid) toast('👋 ' + x.name + ' joined the show'); });
      if (p.phase !== phase && p.joined) toast({ lobby: '🚪 Back to the waiting room', play: '🎰 The spin round has started!', sketch: '✏️ Sketch round! The host will start the clock.', share: '🎤 Share round: time to present', awards: '🏆 Award ceremony! Cast your votes.' }[phase]);
      if (myTurn && !p.myTurn) { toast('🎯 Your turn to spin!'); chime(); }
      if (phase === 'sketch' && game.endAt && !p.endAt && game.paused == null && p.paused == null) toast('⏱️ The clock is running: 6 minutes!');
      if (p.joined && !joined && !leftRef.current) toast(game.resetAt && snow() - game.resetAt < 20000 ? '⟲ The host reset the game. Join again!' : 'The host removed you from the game.');
      if (!p.isOwner && isOwner) toast('👑 You’re the host now.');
      if (p.isOwner && !isOwner) toast('👑 Someone else took the host seat.');
    }
    prev.current = { ids, phase, myTurn, endAt: game.endAt, paused: game.paused, joined, isOwner };
  }, [conn, pLoaded, order, phase, current, game.endAt, game.paused, joined, isOwner]);

  const ctx = { game, order, votes, uid, isOwner, me, round, current, next, allSpun, setGame, writeMine, writeVote, join, kick, hostLogin, online, react, spinFor, skipFor, newRound, invite, copied, phase, clearReactions, resetGame, stepDown, leave, rename, host };
  const go = k => setGame(k === 'awards' ? { phase: k, reveal: null } : k === 'share' ? { phase: k, sharer: 0 } : { phase: k });
  const onlineN = order.filter(p => online[p.id]).length;

  let body;
  if (conn === 'loading') body = html`<div className="lobby"><div className="drum">Warming up the studio…</div></div>`;
  else if (conn === 'setup') body = html`<div className="lobby"><div className="notice big2">Almost there! Paste your Firebase settings into config.js (see README.md), then reload.</div></div>`;
  else if (conn === 'off') body = html`<div className="lobby"><div className="notice big2">Can’t reach the game server. Check your connection, then reload.</div></div>`;
  else if (conn === 'slow' && !gotGame.current) body = html`<div className="lobby"><div className="notice big2">The studio can’t be reached yet. The game appears as soon as it connects.</div></div>`;
  else if (!pLoaded) body = html`<div className="lobby"><div className="drum">Warming up the studio…</div></div>`;
  else if (!me || phase === 'lobby') body = html`<${WaitingRoom} ctx=${ctx}/>`;
  else body = phase === 'play' ? html`<${Spin} key=${'spin' + round} ctx=${ctx}/>` : phase === 'sketch' ? html`<${Sketch} ctx=${ctx}/>` : phase === 'share' ? html`<${Share} ctx=${ctx}/>` : html`<${Awards} key=${'aw' + round} ctx=${ctx}/>`;

  return html`<${React.Fragment}>
    <header><div className="logo"><i></i>UX ROULETTE</div>
      ${me ? html`<${Stepper} phase=${phase} isOwner=${isOwner} go=${go}/>` : null}
      ${hostErr ? html`<span className="chip" style=${{ background: '#E11D48', color: '#fff' }}>Host code didn’t match</span>` : null}
      ${!me && host ? html`<span className="kbd">👑 Host: ${host.name}</span>` : null}
      ${me ? html`<div className="row"><span className="kbd online">🟢 ${onlineN} online${host && !isOwner ? ' · 👑 ' + host.name : ''}</span><${MeChip} me=${me} i=${order.indexOf(me)} rename=${rename} online=${!!online[uid]}/></div>` : null}
    </header>
    <main className=${me ? 'withbar' : ''}>${body}</main>
    ${me && isOwner ? html`<${HostBar} ctx=${ctx}/>` : me ? html`<${StatusBar} ctx=${ctx}/>` : null}
    <${Floaters} items=${floats}/>
    ${me ? html`<${Cursors} cursors=${cursors} order=${order} uid=${uid} online=${online}/>` : null}
    ${me ? html`<${MyCursor} name=${me.name} color=${AV[order.indexOf(me) % AV.length]}/>` : null}
    <${Toasts}/>
  </${React.Fragment}>`;
}

ReactDOM.createRoot(document.getElementById('root')).render(html`<${App}/>`);
