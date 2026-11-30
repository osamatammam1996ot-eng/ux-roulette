
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getDatabase, ref, onValue, set, update, remove, onDisconnect, push, query, limitToLast, onChildAdded, get } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js';
import { firebaseConfig, ROOM } from './config.js';
const ROOM_ID = (new URLSearchParams(location.search).get('room') || '').replace(/[^a-z0-9-]/gi, '').slice(0, 24) || ROOM;
const { useState, useEffect, useRef, useMemo } = React;
let offset = 0;
const snow = () => Date.now() + offset;
const html = htm.bind(React.createElement);
// ---------- icons: Lucide via Iconify (one consistent set instead of emojis) ----------
const ICONS = {'⛔':'ban','✕':'x','👑':'crown','✎':'pencil','🕵':'scan-search','✍':'pen-line','🎤':'mic','🎮':'gamepad-2','🎰':'dices','🚨':'siren','🔍':'search','🏆':'trophy','😬':'message-square-warning','🗳':'vote','✏':'pencil','🎯':'target','🎉':'party-popper','✓':'check','⭐':'star','🎬':'clapperboard','👏':'party-popper','🤖':'bot','⏱':'timer','👀':'eye','🔦':'flashlight','🕶':'eye-off','⚡':'zap','😶':'meh','🥇':'medal','🥈':'medal','🥉':'medal','⌨':'keyboard','📋':'clipboard-paste','📝':'notebook-pen','🥁':'drum','↺':'rotate-ccw','✨':'sparkles','👥':'users','⏭':'skip-forward','▶':'play','⏸':'pause','🔄':'refresh-cw','🪑':'armchair','⏳':'hourglass','📊':'bar-chart-3','👋':'hand','🚪':'door-open','🟢':'circle','🔗':'link','☠':'skull','🛒':'shopping-cart','💸':'banknote','🩺':'stethoscope','⚙':'settings','✈':'plane','🔐':'lock-keyhole','💳':'credit-card','🗑':'trash-2','📭':'inbox','🔔':'bell-ring','🧭':'compass','💡':'lightbulb','❤':'heart','🔥':'flame','😂':'laugh','🤯':'brain'};
const I = (n, cls) => html`<span className=${'ic ic-' + n + (cls ? ' ' + cls : '')} aria-hidden="true"><iconify-icon icon=${'lucide:' + n} width="1em" height="1em"></iconify-icon></span>`;
const EMO_RE = /(\p{Extended_Pictographic}\uFE0F?|[✓✕✎↺])/u;
// turns text with known emojis into text + icons; leaves everything else (elements, numbers, unknown emojis) untouched
const ix = x => { if (Array.isArray(x)) return x.map(ix); if (typeof x !== 'string' || !EMO_RE.test(x)) return x;
  return x.split(EMO_RE).filter(Boolean).map((part, k) => { const n = ICONS[part.replace('\uFE0F', '')]; return n ? html`<${React.Fragment} key=${k}>${I(n)}<//>` : part; }); };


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
    <div className="emo">${ix(it ? it[0] : '❔')}</div><div><div className="lab">${rg.label}</div><div className="val">${it ? it[1] : 'Spinning…'}</div></div></div>`; })}</div>`;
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
  return html`<div className="toasts" role="status" aria-live="polite">${list.map(t => html`<div key=${t.id} className="toast">${ix(t.text)}</div>`)}</div>`;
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
    : html`<button className="x" title=${'Remove ' + p.name} aria-label=${'Remove ' + p.name} onClick=${e => { e.stopPropagation(); setC(true); }}>${I('x')}</button>`;
}

function MeChip({ me, i, rename, online }) {
  const [edit, setEdit] = useState(false), [v, setV] = useState(me.name);
  const save = () => { const n = clean(v); if (n !== me.name) rename(n); setEdit(false); };
  if (edit) return html`<span className="chip mechip"><${Av} p=${me} i=${i}/><input id="rn" className="rename" maxLength="24" value=${v} autoFocus onInput=${e => setV(e.target.value)} onKeyDown=${e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEdit(false); }}/>
    <button className="ghost sm" onMouseDown=${e => e.preventDefault()} onClick=${save}>Save</button><button className="ghost sm" onClick=${() => setEdit(false)}>Cancel</button></span>`;
  return html`<span className="mechip-wrap"><span className="chip mechip"><${Av} p=${me} i=${i} on=${online}/>${me.name}${ix(me.isAdmin ? ' 👑' : '')}</span>
    <button className="ghost sm editn" onClick=${() => { setV(me.name); setEdit(true); }} aria-label="Edit your name">${I('pencil')} <span>Edit name</span></button></span>`;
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
  const crimeMode = game.mode === 'crime', copyMode = game.mode === 'copy';
  const color = AV[order.length % AV.length];
  return html`<div className="room lobby2">
    <div className="lArt">${crimeMode ? html`<${CaseArt}/>` : copyMode ? html`<${CopyArt}/>` : html`<${Wheel} rot=${[0, 0, 0]} idle=${true} label="UX"/>`}</div>
    <div className="lInfo">
      <div className="lHead">
        <div className="onair">● ${started ? (crimeMode ? 'Investigation in progress' : copyMode ? 'Writing in progress' : 'Show in progress') : crimeMode ? 'Case briefing' : copyMode ? 'Editorial meeting' : 'Waiting room'}</div>
        ${crimeMode ? html`<div className="title">Spot the UX Crime</div>
        <p className="sub">The detective round. ${SCENES.length} app screens hide ${SCENES.reduce((n, x) => n + x.crimes.length, 0)} UX crimes. Pin them before the clock runs out, then see who caught what.</p>`
        : copyMode ? html`<div className="title">Microcopy Showdown</div>
        <p className="sub">The writing round. ${PROMPTS.length} pieces of terrible UI text. Rewrite each one in ${WRITE_S} seconds, vote for the best anonymously, and crown the wordsmith.</p>`
        : html`<div className="title">UX Roulette</div>
        <p className="sub">The design game show. Spin a user, a problem and a screen, sketch your solution, then win the crowd.</p>`}
      </div>
      <div className="lMid">
        <div className="lCard join">
        ${me ? html`<div className="incard">
            <div className="row"><span className="av big" style=${{ background: AV[order.indexOf(me) % AV.length] }}>${me.name[0].toUpperCase()}</span>
              <div><b className="inname">You’re in, ${me.name}!</b><div className="kbd">${isOwner ? 'You’re the host. Start the show from the host bar below when everyone is here.' : 'Sit tight. The host starts the show when everyone is here.'}</div></div></div>
            ${!isOwner ? html`<div className="row"><button className="ghost sm" onClick=${() => sureLeave ? leave() : (setSureLeave(true), setTimeout(() => setSureLeave(false), 4000))}>${sureLeave ? 'Leave the game? Click again' : 'Leave the game'}</button></div>` : null}
          </div>`
        : html`<form className="joinform" onSubmit=${go}>
            <label htmlFor="nm" className="lab" style=${{ color: 'var(--gold)' }}>Take a seat: your name</label>
            <div className="row"><span className="av big" style=${{ background: color }}>${(name.trim()[0] || '?').toUpperCase()}</span>
              <input id="nm" ref=${inp} className="nameIn" maxLength="24" autoComplete="off" placeholder="Type your name" value=${name} onInput=${e => setName(e.target.value)}/>
              <button className="cta" disabled=${!name.trim() || busy}>${ix(busy ? 'Joining…' : crimeMode ? 'Join the squad 🕵️' : copyMode ? 'Grab a pen ✍️' : 'Join the show 🎤')}</button></div>
            ${started ? html`<p className="kbd">The show has already started. You’ll join as contestant #${order.length + 1}.</p>` : null}
          </form>`}
        <div className="upnext">${I('gamepad-2')} Up next: <b>${ix(game.mode === 'crime' ? '🕵️ Spot the UX Crime' : game.mode === 'copy' ? '✍️ Microcopy Showdown' : '🎰 UX Roulette')}</b></div>
        <div className="hostline">${host ? html`<span>${I('crown')} Host: <b>${host.name}</b>${host.id === uid ? ' (you)' : ''}</span>` : game.admin ? html`<span>${I('crown')} The host is on the way</span>` : html`<span>${I('crown')} No host yet</span>`}
          ${!isOwner ? (hostOpen ? html`<span className="row hostLogin"><input id="hc" className="nameIn" type="password" autoComplete="off" placeholder="Host code" value=${code} onInput=${e => setCode(e.target.value)} onKeyDown=${e => e.key === 'Enter' && (e.preventDefault(), unlock())}/>
              <button type="button" className="ghost sm" onClick=${unlock}>Unlock ${I('crown')}</button>${hostMsg ? html`<span className="kbd">${hostMsg}</span>` : null}</span>`
            : html`<button type="button" className="linkBtn" onClick=${() => setHostOpen(true)}>I’m the host</button>`) : null}</div>
        </div>
    <div className="howCol"><div className="lab" style=${{ color: 'var(--mute)', marginBottom: 8 }}>How to play</div>${game.mode === 'crime' ? html`<div className="how">${ix([['🚨', 'Crime scene', 'A made-up app screen hides 5 UX crimes.'], ['🔍', 'Search', '45 seconds, 6 pins. These crimes are subtle: read carefully.'], ['🕵️', 'Reveal', 'The host exposes each crime and who caught it.'], ['🏆', 'Score', '+100 per crime, +50 if you found it first, −20 per wrong pin.']].map(([e, t, d]) => html`<div key=${t}><span>${ix(e)}</span><b>${ix(t)}</b><p>${d}</p></div>`))}</div>` : null}
    ${game.mode === 'copy' ? html`<div className="how">${ix([['😬', 'Bad copy', 'A real-looking screen with terrible UI text.'], ['✍️', 'Rewrite', WRITE_S + ' seconds, ' + COPY_MAX + ' characters. Watch it live in the screen.'], ['🗳️', 'Vote', 'Answers are anonymous. Pick the best one, not your own.'], ['🏆', 'Score', '+100 per vote, +50 for the round winner.']].map(([e, t, d]) => html`<div key=${t}><span>${ix(e)}</span><b>${ix(t)}</b><p>${d}</p></div>`))}</div>` : null}
    ${game.mode === 'crime' || game.mode === 'copy' ? null : html`<div className="how">${ix([['🎰', 'Spin', 'One by one, the wheel picks your user, problem and screen.'], ['✏️', 'Sketch', '6 minutes to design one solution.'], ['🎤', 'Share', 'Walk us through it on Teams.'], ['🏆', 'Awards', 'Vote for your teammates. No self-votes.']].map(([e, t, d]) => html`<div key=${t}><span>${ix(e)}</span><b>${ix(t)}</b><p>${d}</p></div>`))}</div>`}</div>
      </div>
      <div className="lPlayers"><div className="lab" style=${{ color: 'var(--mute)', marginBottom: 8 }}>In the studio · ${order.length}</div>
      <div className="seats">${order.map((p, i) => html`<div key=${p.id} className=${'seat' + (online[p.id] ? '' : ' off') + (p.id === uid ? ' me' : '')} style=${{ '--c': AV[i % AV.length] }}>
          <span className="bigav">${p.name[0].toUpperCase()}<i className=${'od' + (online[p.id] ? ' on' : '')}></i></span>
          <b>${p.name}${ix(p.isAdmin ? ' 👑' : '')}</b><span className="kbd">${p.id === uid ? 'You' : p.isAdmin ? 'Host' : online[p.id] ? 'In the studio' : 'Away'}</span>
          ${isOwner && !p.isAdmin ? html`<${KickBtn} p=${p} kick=${kick}/>` : null}</div>`)}
        ${order.length ? null : html`<div className="seat empty"><span className="bigav">+</span><b>Nobody yet</b><span className="kbd">Be the first to take a seat</span></div>`}</div>
      </div>
    </div>
  </div>`;
}

function CaseArt() {
  const total = SCENES.reduce((n, x) => n + x.crimes.length, 0);
  return html`<div className="caseArt" aria-hidden="true"><div className="folder"><div className="tab">CASE FILE · UX-${SCENES.length}${total}</div><div className="stamp">CLASSIFIED</div>
    <div className="pols">${SCENES.map((x, i) => html`<div key=${i} className="pol" style=${{ '--r': ((i * 37) % 9 - 4) + 'deg' }}><span>${x.brand}</span><small>${x.boss ? '☠️ Boss' : 'Scene ' + (i + 1)}</small></div>`)}</div>
    <div className="facts">${SCENES.length} scenes · ${total} crimes · ${SEARCH_S}s each</div></div>
    <div className="tapeX">${[0, 1, 2, 3].map(i => html`<b key=${i}>CRIME SCENE · DO NOT CROSS</b> `)}</div><div className="lens">🔍</div></div>`;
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
      <span className="nm">${p.name}${ix(p.isAdmin ? ' 👑' : '')}${me ? html` <em>(you)</em>` : ''}</span>${status}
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
      ${myTurn ? html`<div className="yourturn">${I('target')} It’s your turn! Hit <b>SPIN</b> or press space.</div>`
        : html`<p className="turn">${live ? html`<b>${shownP.name}</b> is spinning…` : current ? html`Now spinning: <b>${current.name}</b>` : allSpun ? 'Everyone has a challenge!' : 'Waiting for contestants…'}</p>`}</div>
    <div className="console">
      <div><div className="lab" style=${{ color: 'var(--gold)', marginBottom: 10 }}>${ix(live ? '🎰 ' + (p.id === uid ? 'You are' : p.name + ' is') + ' spinning…' : p ? (p.id === uid ? 'Your challenge' : p.name + '’s challenge') : '')}</div>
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
      <div className="voted"><span className="kbd">Votes in · ${voted.size} of ${order.length}</span><div className="chips">${ix(order.map((p, i) => html`<span key=${p.id} className=${'vav' + (voted.has(p.id) ? ' in' : '')} title=${p.name + (voted.has(p.id) ? ' voted' : ' is voting')}><${Av} p=${p} i=${i}/>${voted.has(p.id) ? html`<i>${I('check')}</i>` : null}</span>`))}</div></div>
    </div>
    ${ix(step < AWARDS.length ? html`<div className="ballot" style=${{ '--a': aw[3], '--b': aw[4] }}>
        <div className="bsteps">${AWARDS.map((x, a) => html`<button key=${a} className=${'bs' + (a === step ? ' now' : picks[pickKey(a)] ? ' done' : '')} onClick=${() => setStep(a)} aria-label=${'Award ' + (a + 1) + ': ' + x[1]}>${x[0]}</button>`)}</div>
        <div className="btop"><span className="be">${aw[0]}</span><div><h2>${aw[1]}</h2><p>${aw[2]}</p></div></div>
        ${others.length ? html`<div className="bgrid">${ix(others.map(p => { const i = order.indexOf(p); const on = picks[pickKey(step)] === p.id; return html`<button key=${p.id} className=${'bpick' + (on ? ' on' : '')} aria-pressed=${on} onClick=${() => choose(step, p.id)}><${Av} p=${p} i=${i}/><span>${p.name}</span>${on ? html`<b>${I('star')}</b>` : null}</button>`; }))}</div>` : html`<div className="notice">Nobody else to vote for yet.</div>`}
        <div className="row bnav"><button className="ghost" disabled=${step === 0} onClick=${() => setStep(step - 1)}>← Back</button>
          ${step < AWARDS.length - 1 ? html`<button className="ghost" onClick=${() => setStep(step + 1)}>${picks[pickKey(step)] ? 'Next →' : 'Skip →'}</button>` : null}
          <button className="cta" onClick=${finish}>Submit my votes ${I('check')}</button></div>
      </div>`
      : html`<div className="ballot done"><div className="btop"><span className="be">${I('vote')}</span><div><h2>Your votes are in</h2><p>Waiting for the host to reveal the winners.</p></div></div>
        <div className="chips">${AWARDS.map((x, a) => html`<span key=${a} className="chip">${x[0]} ${nameOf(picks[pickKey(a)]) || 'Skipped'}</span>`)}</div>
        <div className="row"><button className="ghost" onClick=${() => setStep(0)}>Change my votes</button></div></div>`)}
    ${ix(rev != null && html`<div className="overlay">
      ${ix(rev >= 0 ? html`<div className="reveal" key=${rev + '-' + game.revealAt}>
        <div className="e">${AWARDS[rev][0]}</div><h2>${AWARDS[rev][1]}</h2><p className="sub">${AWARDS[rev][2]}</p>
        <div style=${{ minHeight: 140, display: 'grid', placeItems: 'center', margin: '18px 0' }}>${shown ? html`<div className="winner">${winners[rev] ? nameOf(winners[rev]) : 'No votes for this one'}</div>` : html`<div className="drum">and the award goes to…</div>`}</div>
        <${ReactBar} react=${react}/>
        ${isOwner ? null : html`<p className="kbd">The host reveals the next award.</p>`}</div>`
      : html`<div className="reveal"><div className="e">${I('clapperboard')}</div><h2>That’s a wrap!</h2>
        <div className="chips" style=${{ justifyContent: 'center', margin: '18px 0' }}>${AWARDS.map((x, a) => winners[a] && html`<span key=${a} className="chip on">${x[0]} ${nameOf(winners[a])}</span>`)}</div>
        ${order.some(p => !win.has(p.id)) && html`<p className="sub">${I('party-popper')} A big round of applause for ${order.filter(p => !win.has(p.id)).map(p => p.name).join(', ')}. Every idea made the show.</p>`}
        <${ReactBar} react=${react}/></div>`)}
    </div>`)}
  </div>`;
}


// =====================================================================
// SPOT THE UX CRIME
// =====================================================================
const CW = 1000, CH = 625, SEARCH_S = 45, MAX_PINS = 6, MISS = 20;
const B = (x, y, w, h, st, kids, cls) => html`<div className=${'el ' + (cls || '')} style=${{ left: x, top: y, width: w, height: h, ...(st || {}) }}>${kids}</div>`;
const T = (x, y, text, st) => html`<div className="el" style=${{ left: x, top: y, whiteSpace: 'nowrap', ...(st || {}) }}>${text}</div>`;
const IN = (x, y, w, val, st) => B(x, y, w, 44, { border: '1.5px solid #D9DCE3', borderRadius: 10, background: '#fff', padding: '0 14px', display: 'flex', alignItems: 'center', fontSize: 15, color: '#111827', ...(st || {}) }, val);
const BTN = (x, y, w, h, label, st) => B(x, y, w, h, { borderRadius: 12, display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: 16, background: '#4F46E5', color: '#fff', ...(st || {}) }, label);
const RT = (right, y, text, st) => B(right - 220, y, 220, undefined, { textAlign: 'right', whiteSpace: 'nowrap', ...(st || {}) }, text);
const LBL = (x, y, text) => T(x, y, text, { fontSize: 13, fontWeight: 600, color: '#374151' });
const PHONE = (kids, clock = '9:41') => html`${B(310, 6, 380, 613, { background: '#0B1020', borderRadius: 48, boxShadow: '0 30px 60px rgba(0,0,0,.45)' })}${B(322, 18, 356, 589, { background: '#fff', borderRadius: 38, overflow: 'hidden' })}${T(346, 30, clock, { fontSize: 13, fontWeight: 700, color: '#111' })}${T(612, 30, '▂▄▆ 🔋', { fontSize: 11, color: '#111' })}${kids}`;

const SCENES = [
  { title: 'QuickCart checkout', brand: '🛒', kind: 'Website',
    draw: () => html`${B(0, 0, CW, CH, { background: '#F4F6FB' })}
      ${B(0, 0, CW, 64, { background: '#fff', borderBottom: '1px solid #E5E7EB' })}${T(32, 18, '🛒 QuickCart', { fontSize: 22, fontWeight: 800, color: '#111827' })}
      ${T(650, 22, html`<span style=${{ color: '#9CA3AF' }}>Cart  ›  Shipping  ›  </span><span style=${{ color: '#4F46E5', fontWeight: 800 }}>Payment</span>`, { fontSize: 14 })}
      ${B(0, 64, CW, 28, { background: '#EEF2FF', color: '#3730A3', fontSize: 13, fontWeight: 600, display: 'grid', placeItems: 'center' }, '🚚 Free delivery on all orders over 2,000 EGP')}
      ${B(32, 104, 580, 500, { background: '#fff', borderRadius: 18, boxShadow: '0 6px 24px rgba(17,24,39,.08)' })}
      ${T(56, 122, 'Payment', { fontSize: 24, fontWeight: 800, color: '#111827' })}
      ${LBL(56, 164, 'Name on card')}${IN(56, 184, 532, 'Mona Adel')}
      ${LBL(56, 240, 'Card number')}${IN(56, 260, 532, html`<span style=${{ flex: 1 }}>4921  ••••  ••••  7730</span><b style=${{ color: '#1A1F71', fontStyle: 'italic', fontSize: 16 }}>VISA</b>`)}
      ${LBL(56, 316, 'Expiry (MM/YY)')}${IN(56, 336, 250, 'MM / YYYY', { color: '#9CA3AF' })}${LBL(338, 316, 'CVV')}${IN(338, 336, 250, '•••')}
      ${B(56, 400, 18, 18, { border: '1.5px solid #CBD5E1', borderRadius: 4 })}${T(84, 399, 'Save this card for next time', { fontSize: 14, color: '#374151' })}
      ${B(58, 437, 13, 13, { background: '#94A3B8', borderRadius: 3, color: '#fff', fontSize: 9, display: 'grid', placeItems: 'center' }, '✓')}${T(78, 435, 'Keep me posted about partner offers', { fontSize: 12, color: '#94A3B8' })}
      ${BTN(56, 520, 532, 54, 'Pay 2,024 EGP')}
      ${T(56, 582, 'Back to shipping', { fontSize: 13, color: '#4F46E5', textDecoration: 'underline' })}
      ${B(640, 104, 328, 500, { background: '#fff', borderRadius: 18, boxShadow: '0 6px 24px rgba(17,24,39,.08)' })}
      ${T(664, 122, 'Order summary', { fontSize: 18, fontWeight: 800, color: '#111827' })}
      ${T(664, 164, '🎧 Wireless earbuds', { fontSize: 15, color: '#374151' })}${RT(944, 164, '1,499', { fontSize: 15, color: '#111827', fontWeight: 700 })}
      ${T(664, 196, '📱 Phone case × 2', { fontSize: 15, color: '#374151' })}${B(796, 197, 40, 18, { background: '#FEE2E2', color: '#B91C1C', borderRadius: 6, fontSize: 11, fontWeight: 800, display: 'grid', placeItems: 'center' }, '−20%')}${RT(944, 196, '498', { fontSize: 15, color: '#111827', fontWeight: 700 })}
      ${T(664, 228, '🔌 USB-C cable', { fontSize: 15, color: '#374151' })}${RT(944, 228, '150', { fontSize: 15, color: '#111827', fontWeight: 700 })}
      ${B(664, 262, 280, 1, { background: '#E5E7EB' })}
      ${T(664, 278, 'Subtotal', { fontSize: 15, color: '#374151' })}${RT(944, 278, '2,147', { fontSize: 15, color: '#111827', fontWeight: 700 })}
      ${T(664, 306, 'Coupon SAVE10 (−10%)', { fontSize: 15, color: '#374151' })}${RT(944, 306, '−150', { fontSize: 15, color: '#059669', fontWeight: 700 })}
      ${T(664, 336, 'Delivery', { fontSize: 15, color: '#374151' })}${RT(944, 336, '45', { fontSize: 15, color: '#111827', fontWeight: 700 })}
      ${B(664, 370, 280, 1, { background: '#E5E7EB' })}
      ${T(664, 386, 'Total (EGP)', { fontSize: 18, color: '#111827', fontWeight: 800 })}${RT(944, 386, '2,042', { fontSize: 18, color: '#111827', fontWeight: 800 })}
      ${T(664, 560, '🔒 Secure payment · 30-day returns', { fontSize: 13, color: '#059669', fontWeight: 600 })}`,
    crimes: [
      { r: [50, 428, 360, 30], t: 'Pre-ticked partner offers', st: 'Pre-ticked consent', s: 'A faded grey box sharing you with partners is already ticked.', d: 'The opt-in is pre-checked and styled to fade away. Consent must be an active choice.', p: 'Dark pattern · privacy' },
      { r: [656, 300, 304, 28], t: 'The coupon maths is wrong', st: 'Wrong discount', s: '10% of 2,147 is 215, not 150.', d: 'The customer is quietly short-changed. Wrong numbers on a payment screen destroy trust.', p: 'Accuracy · trust' },
      { r: [656, 331, 304, 30], r2: [300, 64, 400, 28], t: 'Charged for “free” delivery', st: 'Broken promise', s: 'Free over 2,000, but a 2,147 order pays 45 delivery.', d: 'The banner makes a promise the summary breaks. Users feel tricked at the last step.', p: 'Consistency · trust' },
      { r: [50, 514, 544, 66], r2: [656, 376, 304, 40], t: 'Button and total disagree', st: 'Amount mismatch', s: 'Total says 2,042, the button says Pay 2,024.', d: 'Two digits swapped. Which amount will actually be charged?', p: 'Consistency · error prevention' },
      { r: [50, 310, 262, 76], t: 'Label and hint disagree', st: 'Format mismatch', s: 'Label says MM/YY, the field asks for MM/YYYY.', d: 'Contradictory format instructions guarantee input errors.', p: 'Consistency · error prevention' },
    ] },
  { title: 'BankBuddy money transfer', brand: '💸', kind: 'Mobile app',
    draw: () => html`${B(0, 0, CW, CH, { background: 'linear-gradient(135deg,#E0E7FF,#F5F3FF)' })}${PHONE(html`
      ${T(346, 54, 'Send money', { fontSize: 24, fontWeight: 800, color: '#111827' })}
      ${LBL(346, 94, 'Recent')}
      ${[['SA', 'Sara A.', '••4821', '#C7D2FE', '#3730A3'], ['OK', 'Omar K.', '••1190', '#FDE68A', '#92400E'], ['LM', 'Laila M.', '••3307', '#BBF7D0', '#166534']].map(([ini, n, acc, bg, fg], i) => B(346 + i * 104, 114, 98, 66, { borderRadius: 12, border: i === 0 ? '2px solid #6366F1' : '1px solid #E5E7EB', background: i === 0 ? '#EEF2FF' : '#fff', display: 'grid', placeItems: 'center', fontSize: 11, color: '#374151', lineHeight: 1.25, textAlign: 'center', padding: '4px 0' }, html`<span style=${{ width: 24, height: 24, borderRadius: 12, background: bg, color: fg, fontWeight: 800, fontSize: 10, display: 'grid', placeItems: 'center' }}>${ini}</span><b>${n}</b><span style=${{ color: '#6B7280' }}>${acc}</span>`))}
      ${LBL(346, 192, 'To')}
      ${B(346, 212, 308, 52, { background: '#F3F4F6', borderRadius: 12, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 14px', fontSize: 14, color: '#111827', fontWeight: 700, lineHeight: 1.35 }, html`<span>Sara Ahmed Mansour</span><span style=${{ fontWeight: 500, color: '#6B7280', fontSize: 12 }}>CIB · account ••4812</span>`)}
      ${LBL(346, 276, 'Amount')}
      ${B(346, 296, 308, 56, { border: '2px solid #6366F1', borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px', fontSize: 28, fontWeight: 800, color: '#111827' }, html`<span>1,500</span><span style=${{ fontSize: 15, color: '#6B7280' }}>EGP</span>`)}
      ${T(346, 360, 'Available balance: 1,510 EGP', { fontSize: 12, color: '#6B7280' })}
      ${B(346, 384, 308, 108, { background: '#F9FAFB', borderRadius: 12 })}
      ${[['Fee', '15 EGP', 388], ['Arrives', '⚡ Instantly', 414], ['Schedule', 'Today · repeats monthly', 440]].map(([a, b, y]) => html`${T(360, y, a, { fontSize: 13, color: '#6B7280' })}${B(440, y, 200, 18, { fontSize: 13, color: '#111827', fontWeight: 600, textAlign: 'right' }, b)}`)}
      ${T(360, 466, 'Total to pay', { fontSize: 14, color: '#111827', fontWeight: 800 })}${B(440, 466, 200, 20, { fontSize: 14, color: '#111827', fontWeight: 800, textAlign: 'right' }, '1,500 EGP')}
      ${T(346, 499, 'Transfers after 3:00 PM arrive the next business day.', { fontSize: 10, color: '#9CA3AF' })}
      ${BTN(346, 526, 308, 48, 'Send money', { fontSize: 15 })}
      ${T(482, 582, 'Cancel', { fontSize: 13, color: '#6B7280' })}`, '16:20')}`,
    crimes: [
      { r: [340, 188, 320, 80], r2: [340, 110, 108, 74], t: 'Account number doesn’t match', st: 'Wrong account?', s: 'You picked Sara ••4821, but the transfer goes to ••4812.', d: 'Two digits swapped on the recipient. Money could go to the wrong account with no warning.', p: 'Error prevention · confirmation' },
      { r: [340, 356, 320, 24], t: 'Not enough money, no warning', st: 'No balance warning', s: '1,500 + 15 fee = 1,515, but only 1,510 is available.', d: 'The app lets you continue into a failure it could have caught right away.', p: 'Error prevention · inline validation' },
      { r: [340, 410, 320, 24], r2: [340, 494, 320, 26], t: '“Instantly”, but it’s 4:20 PM', st: 'False promise', s: 'It’s 16:20, after the 3 PM cut-off, so it won’t arrive today.', d: 'The phone clock and the fine print contradict “Instantly”. Status must reflect reality.', p: 'Visibility of system status · honesty' },
      { r: [340, 436, 320, 24], t: 'Repeats monthly by default', st: 'Sneaky default', s: 'A one-off transfer is set to repeat every month.', d: 'A sneaky default turns one payment into a subscription unless you notice.', p: 'Dark pattern · sneaky defaults' },
      { r: [340, 462, 320, 28], t: 'The total ignores the fee', st: 'Total hides fee', s: 'Total to pay is 1,500, but there’s a 15 EGP fee.', d: 'The real cost is 1,515. A total that leaves out fees is misleading.', p: 'Transparency · hidden costs' },
    ] },
  { title: 'Sign up for StudyHub', brand: '📝', kind: 'Website',
    draw: () => html`${B(0, 0, CW, CH, { background: 'linear-gradient(135deg,#ECFDF5,#EFF6FF)' })}
      ${B(170, 16, 660, 598, { background: '#fff', borderRadius: 22, boxShadow: '0 10px 40px rgba(17,24,39,.1)' })}
      ${T(202, 34, 'Create your account', { fontSize: 26, fontWeight: 800, color: '#111827' })}
      ${B(202, 76, 596, 28, { background: '#F1F5F9', borderRadius: 8, color: '#475569', fontSize: 12, display: 'flex', alignItems: 'center', padding: '0 12px' }, 'ℹ  The username “mona_adel” is already taken. Please try another one.')}
      ${B(202, 114, 596, 40, { border: '1.5px solid #D1D5DB', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 15, fontWeight: 600, color: '#111827' }, html`<b style=${{ fontFamily: 'Arial, sans-serif', fontSize: 18, background: 'conic-gradient(from -40deg,#EA4335 0 25%,#FBBC05 0 45%,#34A853 0 70%,#4285F4 0)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>G</b><span>Continue with Google</span>`)}
      ${T(492, 160, 'or', { fontSize: 12, color: '#9CA3AF' })}
      ${LBL(202, 180, 'Full name')}${IN(202, 198, 288, 'Mona Adel')}${T(202, 246, 'Enter a valid email address', { fontSize: 12, color: '#DC2626', fontWeight: 600 })}
      ${LBL(510, 180, 'Email')}${IN(510, 198, 288, 'mona.adel@gmail.com')}
      ${LBL(202, 270, 'Username')}${IN(202, 288, 288, html`<span style=${{ flex: 1 }}>mona_adel</span><span style=${{ color: '#16A34A', fontSize: 12, fontWeight: 700 }}>✓ Available</span>`)}
      ${IN(510, 288, 288, '010 1234 5678')}
      ${LBL(202, 350, 'Password (min. 8 characters)')}${IN(202, 368, 596, html`<span style=${{ flex: 1 }}>••••••</span><span style=${{ color: '#4F46E5', fontSize: 13, fontWeight: 600 }}>Show</span>`)}
      ${B(202, 420, 596, 6, { background: '#22C55E', borderRadius: 3 })}${T(202, 430, 'Strong password', { fontSize: 12, color: '#16A34A', fontWeight: 700 })}
      ${B(202, 470, 18, 18, { border: '1.5px solid #CBD5E1', borderRadius: 4 })}${T(230, 470, 'I agree to the Terms of Service and to receive marketing emails', { fontSize: 13, color: '#374151' })}
      ${BTN(202, 514, 596, 48, 'Create account')}
      ${T(400, 578, html`Already have an account? <span style=${{ color: '#4F46E5', fontWeight: 700 }}>Log in</span>`, { fontSize: 13, color: '#6B7280' })}`,
    crimes: [
      { r: [196, 240, 300, 24], t: 'Error under the wrong field', st: 'Misplaced error', s: 'An email error sits under Full name; the email is fine.', d: 'Errors must sit next to the field they describe, or users fix the wrong thing.', p: 'Help users recognise and recover from errors' },
      { r: [196, 264, 306, 78], r2: [196, 70, 608, 38], t: 'Taken and available at once', st: 'Contradiction', s: 'The banner says “mona_adel” is taken; the field says Available.', d: 'Two messages contradict each other about the same thing. Which one is true?', p: 'Consistency · system status' },
      { r: [504, 264, 306, 78], t: 'A field with no label', st: 'Missing label', s: 'What is “010 1234 5678”? The field has no label.', d: 'Once filled, a field without a label is a mystery, and screen readers can’t name it.', p: 'Recognition · accessibility' },
      { r: [196, 346, 608, 104], t: '6 characters rated “Strong”', st: 'Lying strength meter', s: 'The rule says min. 8, the password has 6, and it’s “Strong”.', d: 'Feedback that contradicts the rules teaches unsafe behaviour.', p: 'Accurate feedback · security' },
      { r: [196, 462, 608, 34], t: 'Marketing bundled into Terms', st: 'Bundled consent', s: 'You can’t accept the Terms without marketing emails.', d: 'Required and optional consent are forced into one checkbox.', p: 'Dark pattern · privacy' },
    ] },
  { title: 'MediBook appointment', brand: '🩺', kind: 'Mobile app',
    draw: () => html`${B(0, 0, CW, CH, { background: 'linear-gradient(135deg,#F0FDFA,#ECFEFF)' })}${PHONE(html`
      ${T(346, 56, 'Step 2 of 3', { fontSize: 12, color: '#6B7280', fontWeight: 600 })}
      ${[0, 1, 2, 3].map(i => B(566 + i * 22, 60, 14, 6, { borderRadius: 3, background: i < 2 ? '#0D9488' : '#CCFBF1' }))}
      ${T(346, 80, 'Choose a time', { fontSize: 22, fontWeight: 800, color: '#111827' })}
      ${B(346, 118, 308, 66, { background: '#F0FDFA', borderRadius: 16, display: 'flex', alignItems: 'center', gap: 12, padding: '0 14px', fontSize: 14, color: '#134E4A', fontWeight: 600 }, html`<span style=${{ fontSize: 28 }}>👨‍⚕️</span><span>Dr. Hany Fawzy<br/><small style=${{ fontWeight: 600, color: '#B45309' }}>★★★★☆ 4.1 <span style=${{ color: '#6B7280', fontWeight: 400 }}>(86)</span></small></span>`)}
      ${T(346, 198, 'Mon, 4 Dec', { fontSize: 15, fontWeight: 800, color: '#111827' })}
      ${[['S', 3], ['M', 4], ['T', 5], ['W', 6], ['T', 7], ['F', 8], ['S', 9]].map(([d, n], i) => B(346 + i * 44, 222, 40, 48, { borderRadius: 10, display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 700, color: i === 2 ? '#fff' : '#0F766E', background: i === 2 ? '#0D9488' : '#fff', border: '1px solid #99F6E4', lineHeight: 1.2, textAlign: 'center' }, html`${d}<br/>${n}`))}
      ${['9:00', '10:30', '11:00', '13:30', '15:00', '16:30'].map((tm, i) => B(346 + (i % 3) * 104, 290 + Math.floor(i / 3) * 50, 96, 40, { border: i === 2 ? '1.5px solid #0D9488' : '1.5px solid #99F6E4', borderRadius: 10, display: 'grid', placeItems: 'center', fontSize: 14, fontWeight: i === 2 ? 800 : 600, color: i === 3 ? '#5EAFA6' : '#0F766E', background: i === 2 ? '#CCFBF1' : '#fff', textDecoration: i === 3 ? 'line-through' : 'none', textDecorationColor: '#D1FAE5' }, tm))}
      ${T(346, 398, 'Consultation from 300 EGP', { fontSize: 13, color: '#6B7280' })}
      ${B(346, 424, 308, 40, { background: '#F9FAFB', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 12px', fontSize: 15, fontWeight: 800, color: '#111827' }, html`<span>Total</span><span>350 EGP</span>`)}
      ${BTN(346, 490, 308, 52, 'Book 10:30, Tue 5 Dec', { background: '#0D9488', fontSize: 15 })}
      ${T(364, 556, 'Free cancellation up to 24 hours before', { fontSize: 12, color: '#0F766E' })}`)}`,
    crimes: [
      { r: [340, 50, 320, 26], t: 'Progress doesn’t match', st: 'Steps mismatch', s: '“Step 2 of 3”, but the bar has 4 steps.', d: 'Two progress indicators that disagree make people unsure how much is left.', p: 'Visibility of system status' },
      { r: [340, 190, 320, 86], t: 'Date header vs selected day', st: 'Date mismatch', s: 'Header says Mon 4 Dec, but Tue 5 is selected.', d: 'Which day is it? The two date cues contradict each other.', p: 'Consistency · system status' },
      { r: [340, 284, 320, 100], t: 'Unavailable slot looks available', st: 'Hidden unavailability', s: '13:30 is “crossed out” so faintly it looks bookable.', d: 'Disabled states must be clearly different, not a whisper-light strike.', p: 'Affordance · accessibility' },
      { r: [340, 392, 320, 76], t: 'Price jumps with no reason', st: 'Unexplained total', s: '“From 300 EGP”, but the total is 350 with no breakdown.', d: 'Where did the extra 50 come from? Show every fee.', p: 'Transparency · hidden costs' },
      { r: [340, 484, 320, 64], t: 'Button books a different time', st: 'Time mismatch', s: '11:00 is selected, but the button books 10:30.', d: 'The confirm button repeats the choice so users can check it, and here it’s wrong.', p: 'Consistency · error prevention' },
    ] },
  { title: 'Account settings', brand: '⚙️', kind: 'Web app',
    draw: () => html`${B(0, 0, CW, CH, { background: '#F9FAFB' })}
      ${B(0, 0, 220, CH, { background: '#111827' })}${T(24, 26, '◆ Taskly', { fontSize: 20, fontWeight: 800, color: '#fff' })}
      ${[['👤', 'Profile'], ['🔔', 'Notifications'], ['🔒', 'Privacy'], ['💳', 'Billing']].map(([ic, l], i) => B(16, 84 + i * 48, 188, 40, { borderRadius: 10, display: 'flex', alignItems: 'center', gap: 10, padding: '0 12px', color: i === 0 ? '#fff' : '#9CA3AF', background: i === 0 ? '#374151' : 'transparent', fontSize: 15, fontWeight: 600 }, html`<span>${ic}</span><span>${l}</span>`))}
      ${T(260, 30, 'Settings', { fontSize: 28, fontWeight: 800, color: '#111827' })}${B(880, 34, 86, 26, { background: '#EEF2FF', color: '#4338CA', borderRadius: 13, fontSize: 12, fontWeight: 800, display: 'grid', placeItems: 'center' }, 'PRO plan')}
      ${B(254, 80, 712, 34, { background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 10, color: '#92400E', fontSize: 13, display: 'flex', alignItems: 'center', padding: '0 14px' }, '⚠  Please verify your email address to keep your account active.')}
      ${[['Email', html`<span>osama@linkdev.com  <b style=${{ color: '#059669', fontSize: 13 }}>✓ Verified</b></span>`],
         ['Email notifications', html`<span style=${{ width: 44, height: 26, borderRadius: 13, background: '#D1D5DB', position: 'relative', display: 'inline-block' }}><i style=${{ position: 'absolute', right: 3, top: 3, width: 20, height: 20, borderRadius: 10, background: '#fff', boxShadow: '0 1px 2px rgba(0,0,0,.2)' }}></i></span>`],
         ['Time zone', '(GMT+2) Cairo ▾'], ['Last login', 'Today, 3:00 PM PST'], ['Language', 'English ▾']].map(([l, v], i) => B(254, 126 + i * 58, 712, 48, { background: '#fff', border: '1px solid #E5E7EB', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px', fontSize: 15, color: '#111827' }, html`<span style=${{ fontWeight: 600 }}>${l}</span>${v}`))}
      ${B(254, 420, 712, 112, { background: '#fff', border: '1px solid #FECACA', borderRadius: 14 })}
      ${T(280, 432, 'Danger zone', { fontSize: 13, fontWeight: 800, color: '#B91C1C' })}
      ${T(280, 458, 'Deleting your workspace is permanent and can’t be undone.', { fontSize: 14, color: '#374151' })}
      ${B(280, 488, 160, 34, { border: '1.5px solid #DC2626', color: '#DC2626', borderRadius: 10, fontSize: 14, fontWeight: 700, display: 'grid', placeItems: 'center' }, 'Delete workspace')}${T(456, 496, 'You can restore it any time within 30 days.', { fontSize: 13, color: '#6B7280' })}
      ${T(704, 566, '✓ All changes saved', { fontSize: 13, color: '#059669', fontWeight: 700 })}${BTN(856, 556, 120, 44, 'Save', { fontSize: 15 })}`,
    crimes: [
      { r: [248, 122, 724, 54], r2: [248, 76, 724, 42], t: 'Verified, yet “please verify”', st: 'Contradiction', s: 'The banner asks you to verify an email marked Verified.', d: 'Two status messages about the same thing disagree, so users don’t know what to do.', p: 'Consistency · system status' },
      { r: [248, 180, 724, 54], t: 'Is the toggle on or off?', st: 'Ambiguous toggle', s: 'Knob on the right (on) but a grey track (off).', d: 'The switch mixes on and off cues, so its state can’t be read.', p: 'Visibility of system status' },
      { r: [248, 296, 724, 54], t: 'Time shown in the wrong zone', st: 'Time zone mismatch', s: 'Your zone is Cairo, but the login time is in PST.', d: 'Times should use the user’s own time zone, which is set just above.', p: 'Consistency · match the real world' },
      { r: [270, 452, 700, 76], t: 'Permanent… or 30 days?', st: 'Contradictory warning', s: '“Can’t be undone”, then “restore within 30 days”.', d: 'Before a destructive action, the warning must be clear and true.', p: 'Error prevention · destructive actions' },
      { r: [694, 546, 290, 64], t: 'Saved and Save at the same time', st: 'Contradictory status', s: '“All changes saved”, yet Save is still active.', d: 'Is there something unsaved or not? The status and the button disagree.', p: 'Visibility of system status' },
    ] },
  { title: 'SkyHop flight search', brand: '✈️', kind: 'Website · ☠️ BOSS LEVEL', boss: true,
    draw: () => {
      const rows = [['#0EA5E9', 'Nile Air', 'NP 211', '06:15', '07:35', '1h 20m', 'Nonstop', '1,850'], ['#DC2626', 'EgyptAir', 'MS 095', '08:40', '10:05', '1h 25m', 'Nonstop', '2,100'], ['#F59E0B', 'AirCairo', 'SM 340', '11:10', '12:30', '1h 20m', 'Nonstop', '1,790'], ['#0EA5E9', 'Nile Air', 'NP 217', '14:05', '16:50', '1h 45m', '1 stop · HRG', '1,690'], ['#DC2626', 'EgyptAir', 'MS 099', '19:30', '20:50', '1h 20m', 'Nonstop', '2,350']];
      const g = { fontSize: 11, color: '#6B7280' };
      return html`${B(0, 0, CW, CH, { background: '#F1F5F9' })}
      ${B(0, 0, CW, 60, { background: '#fff', borderBottom: '1px solid #E2E8F0' })}${T(24, 16, '✈ SkyHop', { fontSize: 22, fontWeight: 800, color: '#0F172A' })}
      ${T(200, 21, 'Cairo (CAI)  →  Aswan (ASW)   ·   Fri, 12 Dec   ·   1 adult, Economy', { fontSize: 14, color: '#475569', fontWeight: 600 })}${T(880, 21, 'EGP ▾   👤', { fontSize: 14, color: '#475569' })}
      ${B(20, 76, 222, 530, { background: '#fff', borderRadius: 14, border: '1px solid #E2E8F0' })}
      ${T(38, 90, 'Filters', { fontSize: 16, fontWeight: 800, color: '#0F172A' })}${T(178, 93, 'Reset', { fontSize: 12, color: '#2563EB', fontWeight: 600 })}
      ${T(38, 124, 'STOPS', { fontSize: 11, color: '#94A3B8', fontWeight: 800, letterSpacing: 1 })}
      ${B(38, 150, 16, 16, { background: '#2563EB', borderRadius: 4, color: '#fff', fontSize: 11, display: 'grid', placeItems: 'center' }, '✓')}${T(62, 149, 'Nonstop only', { fontSize: 13, color: '#334155' })}
      ${T(38, 188, 'PRICE', { fontSize: 11, color: '#94A3B8', fontWeight: 800, letterSpacing: 1 })}
      ${B(38, 214, 186, 4, { background: '#2563EB', borderRadius: 2 })}${B(30, 208, 16, 16, { background: '#fff', border: '2px solid #2563EB', borderRadius: 8 })}${B(216, 208, 16, 16, { background: '#fff', border: '2px solid #2563EB', borderRadius: 8 })}
      ${T(38, 230, '1,500', g)}${T(196, 230, '2,500', g)}
      ${T(38, 262, 'AIRLINES', { fontSize: 11, color: '#94A3B8', fontWeight: 800, letterSpacing: 1 })}
      ${[['EgyptAir', 2], ['Nile Air', 2], ['AirCairo', 1]].map(([a, n], i) => html`${B(38, 288 + i * 28, 16, 16, { background: '#2563EB', borderRadius: 4, color: '#fff', fontSize: 11, display: 'grid', placeItems: 'center' }, '✓')}${T(62, 287 + i * 28, a, { fontSize: 13, color: '#334155' })}${T(206, 288 + i * 28, String(n), g)}`)}
      ${T(38, 384, 'DEPARTURE', { fontSize: 11, color: '#94A3B8', fontWeight: 800, letterSpacing: 1 })}
      ${['🌅 AM', '☀️ PM', '🌙 Night'].map((c, i) => B(38 + i * 64, 408, 58, 30, { borderRadius: 8, border: '1px solid #BFDBFE', background: '#EFF6FF', fontSize: 11, color: '#1E40AF', fontWeight: 700, display: 'grid', placeItems: 'center' }, c))}
      ${T(38, 460, 'BAGS', { fontSize: 11, color: '#94A3B8', fontWeight: 800, letterSpacing: 1 })}
      ${T(38, 484, '🧳 Cabin bag included on all fares', { fontSize: 12, color: '#334155' })}
      ${T(38, 572, 'Prices include taxes & fees', { fontSize: 11, color: '#94A3B8' })}
      ${T(262, 80, 'Showing 6 flights', { fontSize: 15, fontWeight: 800, color: '#0F172A' })}
      ${T(778, 80, html`Sort by: <b style=${{ color: '#0F172A' }}>Price (low → high) ▾</b>`, { fontSize: 13, color: '#64748B' })}
      ${[['Airline', 280], ['Depart', 440], ['Arrive', 540], ['Duration', 650], ['Stops', 750], ['Price / person', 862]].map(([h, x]) => T(x, 114, h, { fontSize: 11, color: '#94A3B8', fontWeight: 700 }))}
      ${rows.map(([col, al, fl, dep, arr, dur, st, pr], i) => { const y = 136 + i * 90; return html`${B(260, y, 720, 80, { background: '#fff', borderRadius: 14, border: '1px solid #E2E8F0' })}
        ${B(280, y + 26, 28, 28, { background: col, borderRadius: 8, color: '#fff', fontSize: 14, display: 'grid', placeItems: 'center' }, '✈')}${T(318, y + 22, al, { fontSize: 14, fontWeight: 700, color: '#0F172A' })}${T(318, y + 42, fl, g)}
        ${T(440, y + 20, dep, { fontSize: 20, fontWeight: 800, color: '#0F172A' })}${T(440, y + 48, 'CAI', g)}${T(506, y + 26, '→', { fontSize: 14, color: '#CBD5E1' })}
        ${T(540, y + 20, arr, { fontSize: 20, fontWeight: 800, color: '#0F172A' })}${T(540, y + 48, 'ASW', g)}
        ${T(650, y + 30, dur, { fontSize: 14, color: '#334155', fontWeight: 600 })}
        ${T(750, y + 30, st, { fontSize: 13, color: st === 'Nonstop' ? '#059669' : '#B45309', fontWeight: 600 })}
        ${i === 2 ? B(862, y + 8, 66, 18, { background: '#DCFCE7', color: '#166534', borderRadius: 9, fontSize: 10, fontWeight: 800, display: 'grid', placeItems: 'center' }, 'CHEAPEST') : null}
        ${RT(922, y + 30, pr, { fontSize: 19, fontWeight: 800, color: '#0F172A' })}${T(930, y + 36, 'EGP', g)}`; })}`;
    },
    crimes: [
      { r: [770, 72, 212, 30], t: 'Says sorted by price, isn’t', st: 'Fake sort', s: 'Sorted “low → high”, but prices go 1,850, 2,100, 1,790…', d: 'The list claims an order it doesn’t follow, so people miss the best option.', p: 'Visibility of system status · trust' },
      { r: [850, 138 + 180, 128, 74], t: '“Cheapest” isn’t the cheapest', st: 'Wrong badge', s: 'CHEAPEST is on 1,790, but the 14:05 flight is 1,690.', d: 'A badge that’s wrong steers people to pay more. Highlights must be true.', p: 'Honest data · trust' },
      { r: [640, 136 + 270 + 4, 96, 72], t: 'The duration is wrong', st: 'Wrong duration', s: '14:05 → 16:50 is 2h 45m, not 1h 45m.', d: 'Users compare flights by duration. A wrong number hides a long layover.', p: 'Accuracy · trust' },
      { r: [28, 142, 200, 32], r2: [740, 136 + 270 + 4, 100, 72], t: 'Nonstop filter is ignored', st: 'Broken filter', s: '“Nonstop only” is ticked, yet a 1-stop flight shows.', d: 'The filter says one thing, the results do another. Users stop trusting filters.', p: 'Consistency · system status' },
      { r: [254, 72, 180, 30], t: 'Counts 6 flights, shows 5', st: 'Wrong count', s: '“Showing 6 flights”, but there are only 5.', d: 'Is one hidden or missing? The summary should match what’s on screen.', p: 'Visibility of system status' },
    ] },
];
const inR = (x, y, r) => x * CW >= r[0] && x * CW <= r[0] + r[2] && y * CH >= r[1] && y * CH <= r[1] + r[3];
const hitC = (pin, c) => inR(pin.x, pin.y, c.r) || (c.r2 ? inR(pin.x, pin.y, c.r2) : false);
const zonesOf = c => (c.r2 ? [c.r, c.r2] : [c.r]);
const pinsList = v => (v && typeof v === 'object' ? Object.keys(v).filter(k => /^p[0-5]$/.test(k)).sort().map(k => v[k]).filter(p => p && Number.isFinite(p.x) && Number.isFinite(p.y)) : []);
// score one scene: { [pid]: { pts, found:[crimeIdx], first:[crimeIdx], wrong } }
// counts how often a player leaves the game tab or window while `on` (blur + hidden within 800 ms count once)
function useSwitches(on, onChange) {
  const n = useRef(0), last = useRef(0), cb = useRef(onChange); cb.current = onChange;
  useEffect(() => { if (!on) return;
    const hit = () => { const t = Date.now(); if (t - last.current < 800) return; last.current = t; n.current += 1; cb.current && cb.current(n.current); };
    const vis = () => { if (document.hidden) hit(); };
    addEventListener('blur', hit); document.addEventListener('visibilitychange', vis);
    return () => { removeEventListener('blur', hit); document.removeEventListener('visibilitychange', vis); }; }, [on]);
  return n;
}
const AiTag = ({ why }) => html`<span className="aitag" title=${why}>${I('bot')} AI ALERT</span>`;
// "sus meter" for a written answer: returns the stats plus the reasons it looks machine-made (if any)
function aiCheck(a, text) {
  const n = (text || '').length, num = k => (Number.isFinite(a[k]) ? a[k] : null);
  const ty = num('ty'), sw = a.sw || 0, ps = a.ps || 0, kd = num('kd'), bu = num('bu'), fq = num('fq');
  const fast = ty != null && n > 20 && n / Math.max(ty, 1) > 8;
  const noKeys = kd != null && n >= 12 && kd < n * 0.5;
  const jump = bu != null && bu >= 15;
  const robot = fq != null && fq >= 8;
  const why = [ps ? 'pasted' : '', noKeys ? 'text appeared without typing (' + kd + ' key presses for ' + n + ' characters)' : '', jump && !ps ? bu + ' characters landed at once' : '', robot ? 'robot-speed typing rhythm' : '', fast && !noKeys ? 'typed impossibly fast' : '', sw >= 2 ? 'left the tab ' + sw + ' times' : ''].filter(Boolean).join(', ');
  return { ty, sw, ps, kd, fast: fast || noKeys || jump || robot, why };
}
const secs = ms => { const v = Math.max(0, Math.round(ms / 1000)); return Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0'); };
function scoreScene(si, order, allPins) {
  const sc = SCENES[si], res = {};
  const firsts = sc.crimes.map((c, ci) => { let best = null; order.forEach(p => { pinsList(allPins[p.id]?.[si]).forEach(pin => { if (hitC(pin, c) && (!best || pin.t < best.t)) best = { id: p.id, t: pin.t }; }); }); return best && best.id; });
  order.forEach(p => { const pins = pinsList(allPins[p.id]?.[si]); const found = sc.crimes.map((c, ci) => pins.some(pin => hitC(pin, c)) ? ci : -1).filter(ci => ci >= 0);
    const wrong = pins.filter(pin => !sc.crimes.some(c => hitC(pin, c))).length; const first = found.filter(ci => firsts[ci] === p.id);
    const when = {}; sc.crimes.forEach((c, ci) => pins.forEach(pin => { if (hitC(pin, c) && (when[ci] == null || pin.t < when[ci])) when[ci] = pin.t; }));
    const swv = allPins[p.id]?.[si]?.sw; const sw = Number.isFinite(swv) ? swv : 0;
    res[p.id] = { pts: Math.max(0, found.length * 100 + first.length * 50 - wrong * MISS), found, first, wrong, when, sw }; });
  return { res, firsts };
}

function Stage({ si, onPick, torch, children }) {
  const box = useRef(null), dark = useRef(null); const [w, setW] = useState(900);
  const aim = e => { if (!dark.current || !box.current) return; const r = box.current.getBoundingClientRect(); dark.current.style.setProperty('--tx', (e.clientX - r.left) + 'px'); dark.current.style.setProperty('--ty', (e.clientY - r.top) + 'px'); };
  const lose = () => { if (dark.current) { dark.current.style.setProperty('--tx', '-999px'); dark.current.style.setProperty('--ty', '-999px'); } };
  useEffect(() => { const el = box.current; if (!el) return; const ro = new ResizeObserver(() => setW(el.clientWidth)); ro.observe(el); return () => ro.disconnect(); }, []);
  const k = w / CW;
  const click = e => { if (!onPick) return; const r = box.current.getBoundingClientRect(); onPick((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); };
  return html`<div className=${'scene' + (onPick ? ' hunting' : '')} ref=${box} onClick=${click} onPointerMove=${torch ? aim : null} onPointerDown=${torch ? aim : null} onPointerLeave=${torch ? lose : null} style=${{ height: CH * k }}>
    <div className="sceneInner" style=${{ transform: `scale(${k})` }}>${SCENES[si].draw()}</div>${torch ? html`<div className="torch" ref=${dark} style=${{ '--tr': Math.round(w * .1) + 'px' }}></div>` : null}${children}</div>`;
}
const pct = (v, of) => (v / of * 100) + '%';

function useAllPins(ctx, active) {
  const { order, dbRef, base, game } = ctx; const [all, setAll] = useState({});
  const ids = order.map(p => p.id).join(',');
  useEffect(() => { if (!active || !dbRef.current) return; let dead = false;
    Promise.all(order.map(p => get(ref(dbRef.current, base + 'pins/' + p.id)).then(s => [p.id, s.val() || {}]).catch(() => [p.id, {}]))).then(rows => { if (!dead) setAll(Object.fromEntries(rows)); });
    return () => { dead = true; }; }, [active, ids, game.cStage, game.cScene]);
  return all;
}

function Crime({ ctx }) {
  const { game, uid, order, isOwner, dbRef, base, react } = ctx;
  const si = Math.min(Math.max(0, game.cScene || 0), SCENES.length - 1), stage = game.cStage || 'intro', sc = SCENES[si];
  const now = useNow(250);
  const left = game.cEndAt ? Math.max(0, Math.ceil((game.cEndAt - now) / 1000)) : SEARCH_S;
  const searching = stage === 'search' && left > 0;
  const [mine, setMine] = useState([]);
  useEffect(() => { setMine([]); if (!dbRef.current) return; get(ref(dbRef.current, base + 'pins/' + uid + '/' + si)).then(s => setMine(pinsList(s.val()))).catch(() => {}); }, [si, uid]);
  const swRef = useRef(0);
  const save = list => { const o = Object.fromEntries(list.map((p, i) => ['p' + i, { x: +p.x.toFixed(4), y: +p.y.toFixed(4), t: p.t }])); if (swRef.current) o.sw = swRef.current; safe(set(ref(dbRef.current, base + 'pins/' + uid + '/' + si), Object.keys(o).length ? o : null)); };
  const sw = useSwitches(searching, n => { swRef.current = n; safe(set(ref(dbRef.current, base + 'pins/' + uid + '/' + si + '/sw'), n)); });
  const pick = (x, y) => { if (!searching) return; const hit = mine.findIndex(p => Math.hypot((p.x - x) * CW, (p.y - y) * CH) < 22);
    if (hit >= 0) { const n = mine.filter((_, i) => i !== hit); setMine(n); save(n); tone(400, .06, 'sine', .06); return; }
    if (mine.length >= MAX_PINS) { tone(200, .12, 'sawtooth', .05); toast('🔍 You’ve used all ' + MAX_PINS + ' pins. Tap a pin to move it.'); return; }
    const n = [...mine, { x, y, t: snow() }]; setMine(n); save(n); tone(900, .05, 'sine', .07); };
  const prevLeft = useRef(left);
  useEffect(() => { const p = prevLeft.current; prevLeft.current = left; if (stage !== 'search') return; if (p > 10 && left <= 10 && left > 0) chime(); else if (left <= 3 && left > 0 && p !== left) tone(660, .1, 'sine', .08); if (p > 0 && left === 0) { fanfare(); toast('⏱️ Time’s up! Pins are locked.'); } }, [left]);
  const prevRev = useRef(game.cReveal || 0);
  useEffect(() => { const r = game.cReveal || 0; if (stage === 'reveal' && r > prevRev.current) { clunk(); applause(1); } prevRev.current = r; }, [game.cReveal, stage]);
  // host: auto-lock when the clock hits zero
  useEffect(() => { if (isOwner && stage === 'search' && game.cEndAt && left === 0) { const t = setTimeout(() => ctx.setGame({ cStage: 'reveal', cReveal: 0 }), 1500); return () => clearTimeout(t); } }, [isOwner, stage, left === 0]);

  const showAll = stage === 'reveal' || stage === 'board' || stage === 'final';
  const allPins = useAllPins(ctx, showAll);
  const scored = useMemo(() => showAll ? scoreScene(si, order, allPins) : null, [showAll, si, order, allPins]);
  const totals = useMemo(() => { if (!showAll) return null; const tot = {}; order.forEach(p => tot[p.id] = 0); for (let s = 0; s <= si; s++) { if (s === si && stage === 'reveal') continue; const r = scoreScene(s, order, allPins).res; order.forEach(p => tot[p.id] += r[p.id].pts); } return tot; }, [showAll, si, stage, order, allPins]);
  const color = id => AV[Math.max(0, order.findIndex(p => p.id === id)) % AV.length];
  const nameOf = id => (order.find(p => p.id === id) || {}).name || '?';
  const rev = Math.min(game.cReveal || 0, sc.crimes.length);

  const head = html`<div className="crimeHead">
    <div><div className="tape sm">CRIME SCENE ${si + 1} / ${SCENES.length}</div><h1>${ix(sc.brand)} <span>${sc.title}</span></h1><p className="sub">${sc.kind} · 5 UX crimes are hiding here.</p></div>
    ${stage === 'search' ? html`<div className="crimeClock"><div className=${'big' + (left <= 10 ? ' hot' : '')}>${fmt(left)}</div><div className="kbd">${I('search')} ${MAX_PINS - mine.length} pins left</div></div>` : null}</div>`;

  if (stage === 'final') {
    const rank = order.map(p => ({ p, s: totals ? totals[p.id] : 0 })).sort((a, b) => b.s - a.s || order.indexOf(a.p) - order.indexOf(b.p));
    return html`<div className="crimeWrap"><${FinalBoard} rank=${rank} order=${order} react=${react}/></div>`;
  }
  if (stage === 'board') {
    const rank = order.map(p => ({ p, s: totals[p.id], gain: scored.res[p.id] })).sort((a, b) => b.s - a.s || order.indexOf(a.p) - order.indexOf(b.p));
    return html`<div className="crimeWrap">${head}<div className="board">
      <h2>Detective rankings after scene ${si + 1}</h2>
      ${rank.map((r, i) => html`<div key=${r.p.id} className=${'brow' + (r.p.id === uid ? ' me' : '')}><span className="bpos">${i + 1}</span><${Av} p=${r.p} i=${order.indexOf(r.p)}/><b>${r.p.name}</b>
        <span className="kbd">+${r.gain.pts} this scene · ${r.gain.found.length}/5 found${ix(r.gain.first.length ? ' · ⭐' + r.gain.first.length + ' first' : '')}${r.gain.wrong ? ' · ' + r.gain.wrong + ' misses' : ''}${ix(r.gain.sw ? ' · 👀 ' + r.gain.sw + ' tab switch' + (r.gain.sw === 1 ? '' : 'es') : '')}${r.gain.sw >= 2 ? html` <${AiTag} why="Left the game tab during the search"/>` : null}</span><span className="bpts">${r.s}</span></div>`)}
    </div></div>`;
  }
  return html`<div className="crimeWrap">${head}
    <div className=${'crimeBody' + (stage === 'reveal' ? ' withList' : '')}>
      <div className="sceneBox">
        <${Stage} si=${si} onPick=${searching ? pick : null} torch=${searching && !!sc.boss}>
          ${ix(stage === 'intro' ? html`<div className="sceneCover"><div className="tape">${I('siren')} CRIME SCENE · DO NOT CROSS ${I('siren')}</div><p>${isOwner ? 'Start the search from the host bar when everyone is ready.' : 'Get ready! The host will start the search.'}</p><p className="kbd">You’ll have ${SEARCH_S} seconds and ${MAX_PINS} pins. Some things that look odd are fine. Wrong pins cost 20 points.</p>${sc.boss ? html`<p className="kbd" style=${{ color: '#FACC15' }}>${I('flashlight')} Lights out! In this scene you only get a flashlight. Move it around to search.</p>` : null}<p className="kbd">${I('eye-off')} Everyone’s cursor is hidden while you search.</p></div>` : null)}
          ${stage === 'search' && left === 0 ? html`<div className="sceneCover light"><div className="tape">${I('timer')} TIME’S UP</div></div>` : null}
          ${stage === 'reveal' ? sc.crimes.slice(0, rev).map((c, ci) => zonesOf(c).map((z, zi) => html`<div key=${'h' + ci + '-' + zi} className="hot" style=${{ left: pct(z[0], CW), top: pct(z[1], CH), width: pct(z[2], CW), height: pct(z[3], CH) }}><span>${ci + 1}</span></div>`)) : null}
          ${stage === 'reveal' ? order.flatMap(p => pinsList(allPins[p.id]?.[si]).map((pin, k) => html`<i key=${p.id + k} className="pin other" title=${p.name} style=${{ left: pct(pin.x, 1), top: pct(pin.y, 1), background: color(p.id) }}></i>`)) : null}
          ${stage === 'search' ? mine.map((pin, k) => html`<span key=${'m' + k} className="pin mine" style=${{ left: pct(pin.x, 1), top: pct(pin.y, 1) }}><b>${k + 1}</b></span>`) : null}
        <//>
        ${stage === 'search' && searching ? html`<p className="kbd" style=${{ textAlign: 'center', marginTop: 8 }}>Tap a UX crime to drop a pin. Tap your pin again to remove it. Other players can’t see your pins or your cursor.</p>` : null}
      </div>
      ${ix(stage === 'reveal' ? html`<div className="reports">
        <div className="lab" style=${{ color: 'var(--gold)' }}>Crime reports · ${rev} of ${sc.crimes.length}</div>
        ${ix(sc.crimes.map((c, ci) => ci < rev ? html`<div key=${ci} className="report"><div className="rnum">${ci + 1}</div><div><b>${c.t}</b><p>${c.d}</p><span className="rp">${c.p}</span>
            <div className="finders">${ix(order.filter(p => scored.res[p.id].found.includes(ci)).map(p => html`<span key=${p.id} className="chip tiny" title=${p.name}><${Av} p=${p} i=${order.indexOf(p)}/>${p.name}${ix(scored.firsts[ci] === p.id ? ' ⭐' : '')}${(() => { const w = scored.res[p.id].when[ci], st = game.cStartAt || (game.cEndAt ? game.cEndAt - SEARCH_S * 1000 : null); if (w == null || !st) return null; const d = w - st; return html`<b className=${'tm' + (d < 3000 ? ' fast' : '')}>${ix(d < 3000 ? '⚡' : '⏱')} ${secs(d)}</b>${d < 3000 ? html`<${AiTag} why="Found in under 3 seconds"/>` : null}`; })()}</span>`))}${order.some(p => scored.res[p.id].found.includes(ci)) ? null : html`<span className="kbd">Nobody caught this one ${I('meh')}</span>`}</div></div></div>`
          : html`<div key=${ci} className="report locked"><div className="rnum">${ci + 1}</div><div><b>Sealed evidence</b><p>The host reveals this next.</p></div></div>`))}
        <${ReactBar} react=${react}/>
      </div>` : null)}
    </div></div>`;
}

function FinalBoard({ rank, order, react, tape = '🕵️ CASE CLOSED', label = 'Detective of the day' }) {
  useEffect(() => { fanfare(); applause(2.6); confetti(220); }, []);
  const top = rank.slice(0, 3), pod = [top[1], top[0], top[2]].filter(Boolean);
  return html`<div className="final">
    <div className="tape">${ix(tape)}</div>
    <h1>${label}: <span>${top[0] ? top[0].p.name : '—'}</span></h1>
    <div className="podium">${pod.map(r => { const place = rank.indexOf(r) + 1; return html`<div key=${r.p.id} className=${'pod p' + place}><span className="medal">${ix(['🥇', '🥈', '🥉'][place - 1])}</span><${Av} p=${r.p} i=${order.indexOf(r.p)}/><b>${r.p.name}</b><span className="bpts">${r.s}</span><div className="block">${place}</div></div>`; })}</div>
    <div className="board compact">${rank.slice(3).map((r, i) => html`<div key=${r.p.id} className="brow"><span className="bpos">${i + 4}</span><${Av} p=${r.p} i=${order.indexOf(r.p)}/><b>${r.p.name}</b><span></span><span className="bpts">${r.s}</span></div>`)}</div>
    <${ReactBar} react=${react}/>
  </div>`;
}

// ---------- Microcopy Showdown ----------
const WRITE_S = 60, COPY_MAX = 140;
const PROMPTS = [
  { k: 'Error message', brand: '🔐', app: 'NileBank · Sign in', ui: 'dialog', ctx: 'Mona typed the wrong password. She has 2 tries left before her account locks for 24 hours.', bad: 'ERROR 401: Invalid credentials. Authentication failed.', best: 'That password doesn’t match. You have 2 more tries before your account locks for 24 hours. Forgot it? Reset your password.', why: 'Plain words, warns before the lock happens, offers a way out, and never blames the user.' },
  { k: 'Payment declined', brand: '💳', app: 'Talabite · Checkout', ui: 'banner', ctx: 'The bank declined the card because there isn’t enough balance. The order is still in the cart.', bad: 'Transaction declined. Code 05: Do not honor.', best: 'Your bank declined this card. Try another card or pay cash on delivery. Your order is saved.', why: 'Says who declined it, gives next steps, and reassures that nothing is lost, without shouting “insufficient funds”.' },
  { k: 'Delete confirmation', brand: '🗑️', app: 'Notely', ui: 'confirm', ctx: 'The user tapped Delete on the “Recipes” folder, which has 34 notes. It can be restored from Trash for 30 days.', bad: 'Are you sure? This action may have consequences.', best: 'Delete “Recipes” and its 34 notes? You can restore them from Trash for 30 days.', why: 'Names exactly what gets deleted and how much, and says whether it can be undone.' },
  { k: 'Empty state', brand: '📭', app: 'FitLog · My workouts', ui: 'empty', ctx: 'First time opening “My workouts” in a fitness app. Nothing is logged yet.', bad: 'No data found.', best: 'No workouts yet. Log your first one and we’ll track your progress from here.', why: 'An empty screen is an invitation, not an error: show the value and point to the next action.' },
  { k: 'Push notification', brand: '🔔', app: 'ShoeBox', ui: 'push', ctx: 'The user left running shoes in the cart yesterday. Be friendly, not pushy.', bad: 'YOU LEFT ITEMS IN YOUR CART!!! Complete your purchase NOW before it’s too late!!!', best: 'Still thinking about those running shoes? They’re waiting in your cart whenever you’re ready. 👟', why: 'No shouting, no fake urgency. It names the real item and leaves the decision to the user.' },
  { k: '404 page', brand: '🧭', app: 'TripNest', ui: 'p404', ctx: 'A link to an old summer travel deal is broken. Help people find a new trip.', bad: '404 Not Found. The requested URL was not found on this server.', best: 'This summer deal has sailed. ⛵ Search for your next trip or see today’s deals.', why: 'Human words for what happened, the brand’s tone, and a clear way back on track.' },
];
const hashS = s => [...s].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 7);
const LETTERS = 'ABCDEFGHIJKLMNOP';

function CopyMock({ p, text, bad, ph = 'Your copy appears here…' }) {
  const t = (text || '').trim();
  const ct = html`<div className=${'ct' + (t ? '' : ' ph') + (bad ? ' badc' : '')}>${t || ph}</div>`;
  const top = html`<div className="lbl">${p.app}</div>`;
  if (p.ui === 'dialog') return html`<div className="cm"><div className="scr">${top}<div className="ico">⚠️</div>${ct}<div className="btn">OK</div></div></div>`;
  if (p.ui === 'banner') return html`<div className="cm"><div className="scr">${top}<div className="line"><span>🍔 Burger meal × 2</span><b>310 EGP</b></div><div className="line"><span>Delivery</span><b>25 EGP</b></div><div className="bad">${ct}</div><div className="btn">Pay 335 EGP</div></div></div>`;
  if (p.ui === 'confirm') return html`<div className="cm dim"><div className="scr">${top}<div className="ico">🗑️</div>${ct}<div className="row2"><div className="btn ghost2">Cancel</div><div className="btn red">Delete</div></div></div></div>`;
  if (p.ui === 'empty') return html`<div className="cm"><div className="scr">${top}<div className="ico big">🏋️</div>${ct}<div className="btn">+ Log a workout</div></div></div>`;
  if (p.ui === 'push') return html`<div className="cm lock"><div className="clock">9:41</div><div className="date">Tuesday, 2 December</div><div className="push"><div className="lbl">👟 ${p.app} · now</div>${ct}</div></div>`;
  return html`<div className="cm"><div className="scr wide"><div className="url">🔒 tripnest.com/deals/summer-2023</div><div className="lbl">✈️ ${p.app}</div><div className="ico big">🧭</div>${ct}<div className="fake">🔍 Search destinations</div></div></div>`;
}

function useCopyData(ctx) {
  const { order, dbRef, base, game } = ctx; const [ans, setAns] = useState({}), [mv, setMv] = useState({});
  const ids = order.map(p => p.id).join(',');
  useEffect(() => { if (!dbRef.current) return; const offs = [];
    order.forEach(p => {
      offs.push(onValue(ref(dbRef.current, base + 'answers/' + p.id), s => setAns(a => ({ ...a, [p.id]: s.val() || {} })), () => {}));
      offs.push(onValue(ref(dbRef.current, base + 'mvotes/' + p.id), s => setMv(a => ({ ...a, [p.id]: s.val() || {} })), () => {}));
    });
    return () => offs.forEach(f => f()); }, [ids, game.mStage, game.mRound]);
  return { ans, mv };
}
const ansOf = (ans, id, r) => { const a = ans[id] && ans[id][r]; return a && typeof a.text === 'string' ? a.text : ''; };
function scoreCopy(r, order, ans, mv) {
  const res = {}; order.forEach(p => res[p.id] = { votes: 0, pts: 0, win: false, has: !!ansOf(ans, p.id, r) });
  order.forEach(v => { const t = mv[v.id] && mv[v.id][r]; if (t && t !== v.id && res[t] && res[t].has) res[t].votes++; });
  const max = Math.max(0, ...Object.values(res).map(x => x.votes));
  Object.values(res).forEach(x => { x.win = max > 0 && x.votes === max; x.pts = x.votes * 100 + (x.win ? 50 : 0); });
  return res;
}

function Copy({ ctx }) {
  const { game, uid, order, isOwner, dbRef, base, react } = ctx;
  const ri = Math.min(Math.max(0, game.mRound || 0), PROMPTS.length - 1), stage = game.mStage || 'intro', p = PROMPTS[ri];
  const now = useNow(250);
  const left = game.mEndAt ? Math.max(0, Math.ceil((game.mEndAt - now) / 1000)) : WRITE_S;
  const writing = stage === 'write' && left > 0;
  const { ans, mv } = useCopyData(ctx);
  const saved = ansOf(ans, uid, ri);
  const [draft, setDraft] = useState(null);
  const text = draft == null ? saved : draft;
  const firstK = useRef(0), lastK = useRef(0), pasted = useRef(0), keys = useRef(0), burst = useRef(0), quick = useRef(0), prevLen = useRef(0);
  const swC = useSwitches(writing, n => { if (saved) safe(update(ref(dbRef.current, base + 'answers/' + uid + '/' + ri), { sw: n })); });
  const stats = () => ({ ty: firstK.current ? Math.round((lastK.current - firstK.current) / 1000) : 0, sw: swC.current, ps: pasted.current, kd: Math.min(keys.current, 99999), bu: burst.current, fq: Math.min(quick.current, 99999) });
  // how the text arrived: people add ~1 character per key press; tools and pastes drop whole chunks at once
  const typed = v => { const t = Date.now(); if (lastK.current && t - lastK.current < 20) quick.current += 1; if (!firstK.current) firstK.current = t; lastK.current = t;
    const d = v.length - prevLen.current; if (d > burst.current) burst.current = Math.min(d, 99999); prevLen.current = v.length; setDraft(v); };
  const submit = (t = text) => { const v = String(t || '').replace(/\s+/g, ' ').trim().slice(0, COPY_MAX); if (!v || stage !== 'write') return; safe(set(ref(dbRef.current, base + 'answers/' + uid + '/' + ri), { text: v, t: snow(), ...stats() })); setDraft(v); };
  // pencils down: auto-submit an unsent draft as the clock hits zero
  const prevLeft = useRef(left);
  useEffect(() => { const pl = prevLeft.current; prevLeft.current = left; if (stage !== 'write') return;
    if (pl > 10 && left <= 10 && left > 0) chime(); else if (left <= 3 && left > 0 && pl !== left) tone(660, .1, 'sine', .08);
    if (pl > 0 && left === 0) { const d = (draft || '').trim(); if (d && d !== saved) submit(d); fanfare(); toast('✏️ Pencils down!'); } }, [left]);
  useEffect(() => { if (isOwner && stage === 'write' && game.mEndAt && left === 0) { const t = setTimeout(() => ctx.setGame({ mStage: 'vote' }), 2500); return () => clearTimeout(t); } }, [isOwner, stage, left === 0]);
  const prevStage = useRef(stage);
  useEffect(() => { if (prevStage.current !== stage && stage === 'reveal') { clunk(); applause(1.4); } prevStage.current = stage; }, [stage]);

  const entries = order.filter(x => ansOf(ans, x.id, ri)).sort((a, b) => hashS(a.id + ':' + ri) - hashS(b.id + ':' + ri)).map((x, i) => ({ id: x.id, p: x, L: LETTERS[i], text: ansOf(ans, x.id, ri) }));
  const myVote = mv[uid] && mv[uid][ri];
  const [peek, setPeek] = useState(null);
  const vote = id => { if (stage !== 'vote' || id === uid) return; tone(900, .05, 'sine', .07); safe(set(ref(dbRef.current, base + 'mvotes/' + uid + '/' + ri), id)); };
  const showAll = stage === 'reveal' || stage === 'final';
  const sc = useMemo(() => showAll ? scoreCopy(ri, order, ans, mv) : null, [showAll, ri, order, ans, mv]);
  const totals = useMemo(() => { if (!showAll) return null; const tot = {}; order.forEach(x => tot[x.id] = 0); for (let r = 0; r <= ri; r++) { const s = scoreCopy(r, order, ans, mv); order.forEach(x => tot[x.id] += s[x.id].pts); } return tot; }, [showAll, ri, order, ans, mv]);

  if (stage === 'final') {
    const rank = order.map(x => ({ p: x, s: totals ? totals[x.id] : 0 })).sort((a, b) => b.s - a.s || order.indexOf(a.p) - order.indexOf(b.p));
    return html`<div className="crimeWrap"><${FinalBoard} rank=${rank} order=${order} react=${react} tape="✍️ PUBLISHED" label="Wordsmith of the day"/></div>`;
  }
  const head = html`<div className="crimeHead">
    <div><div className="tape sm">ROUND ${ri + 1} / ${PROMPTS.length} · ${p.k.toUpperCase()}</div><h1>${ix(p.brand)} <span>${p.k}</span></h1><p className="sub">${p.ctx}</p></div>
    ${stage === 'write' ? html`<div className="crimeClock"><div className=${'big' + (left <= 10 ? ' hot' : '')}>${fmt(left)}</div><div className="kbd">${I('pen-line')} Write it better</div></div>` : null}</div>`;

  let right = null, mockText = p.bad, mockBad = true;
  if (stage === 'intro') right = html`<div className="cpanel"><div className="lab">The crime against words</div><div className="badquote">“${p.bad}”</div>
    <p>${isOwner ? 'Start the writing round from the host bar when everyone has read it.' : 'Read the situation. The host will start the clock.'}</p>
    <p className="kbd">You’ll have ${WRITE_S} seconds and ${COPY_MAX} characters to rewrite it. Answers are anonymous until the reveal. No voting for yourself.</p></div>`;
  else if (stage === 'write') { mockText = text; mockBad = false;
    right = html`<div className="cpanel"><div className="lab">The original</div><div className="badquote sm">“${p.bad}”</div>
      <label className="lab" htmlFor="cin">Your rewrite</label>
      <textarea id="cin" className="cin" maxLength=${COPY_MAX} disabled=${!writing} placeholder="Clear, kind, and tells people what to do next…" value=${text} onPaste=${() => { pasted.current += 1; }} onDrop=${() => { pasted.current += 1; }} onInput=${e => typed(e.target.value)} onKeyDown=${e => { keys.current += 1; if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } }}></textarea>
      <div className="row" style=${{ justifyContent: 'space-between' }}><span className="kbd">${text.length}/${COPY_MAX}${ix(saved ? (saved === text.trim() ? ' · ✓ Submitted' : ' · Not sent yet') : '')}</span>
        <button className="cta" disabled=${!writing || !text.trim() || saved === text.trim()} onClick=${() => submit()}>${ix(saved ? 'Update ✍️' : 'Submit ✍️')}</button></div>
      <p className="kbd">${writing ? 'You can edit until time’s up. Your preview updates on the left.' : 'Pencils down! Voting starts in a moment.'}</p></div>`; }
  else if (stage === 'vote') { const sel = entries.find(e => e.id === (peek || myVote)); mockText = sel ? sel.text : ''; mockBad = false;
    right = html`<div className="cpanel"><div className="lab">Vote for the best rewrite${ix(myVote ? ' · ✓ voted' : '')}</div>
      ${entries.length < 2 ? html`<p className="kbd">Not enough answers to vote on this round.</p>` : null}
      <div className="cgrid">${entries.map(e => html`<button key=${e.id} className=${'ccard' + (e.id === uid ? ' mine' : '') + (e.id === myVote ? ' sel' : '')} disabled=${e.id === uid} onClick=${() => vote(e.id)} onMouseEnter=${() => setPeek(e.id)} onMouseLeave=${() => setPeek(null)} onFocus=${() => setPeek(e.id)} onBlur=${() => setPeek(null)}>
          <span className="lt">${e.L}${ix(e.id === uid ? ' · ✍️ Yours' : e.id === myVote ? ' · ✓ Your vote' : '')}</span><span>${e.text}</span></button>`)}</div>
      <p className="kbd">Hover a card to see it in the screen. Tap to vote. You can change your vote until the host reveals.</p></div>`; }
  else if (stage === 'reveal') { const ranked = [...entries].sort((a, b) => sc[b.id].votes - sc[a.id].votes); const best = ranked[0]; mockText = best && sc[best.id].win ? best.text : p.bad; mockBad = !(best && sc[best.id].win);
    const rank = order.map(x => ({ p: x, s: totals[x.id] })).sort((a, b) => b.s - a.s || order.indexOf(a.p) - order.indexOf(b.p));
    right = html`<div className="cpanel"><div className="lab">The votes are in</div>
      <div className="cgrid one">${ix(ranked.map(e => html`<div key=${e.id} className=${'ccard' + (sc[e.id].win ? ' win' : '')}>
          <span className="lt">${e.L} · <${Av} p=${e.p} i=${order.indexOf(e.p)}/> ${e.p.name}${ix(sc[e.id].win ? ' · 👑 Crowd favourite' : '')}</span><span>${e.text}</span>
          <span className="vc">${I('vote')} ${sc[e.id].votes} vote${sc[e.id].votes === 1 ? '' : 's'} · +${sc[e.id].pts}</span>${ix((() => { const a = (ans[e.id] || {})[ri] || {}; const v = aiCheck(a, e.text), { ty, sw, ps, kd, fast } = v, why = v.why;
            return html`<span className=${'st2' + (fast || ps ? ' warn' : '')}>${ty != null ? html`${ix(fast ? '⚡' : '⌨️')} ${e.text.length} chars in ${ty} s${kd != null ? ' · ' + kd + ' key presses' : ''}` : null}${ix(sw ? ' · 👀 ' + sw + ' tab switch' + (sw === 1 ? '' : 'es') : '')}${ix(ps ? ' · 📋 pasted' : '')}</span>${why ? html`<${AiTag} why=${'Suspicious: ' + why}/>` : null}`; })())}</div>`))}
        ${entries.length ? null : html`<p className="kbd">Nobody wrote anything this round ${I('meh')}</p>`}</div>
      <${EditorPick} p=${p}/>
      <div className="lab" style=${{ marginTop: 10 }}>Standings</div>
      <div className="mini-board">${rank.map((r, i) => html`<div key=${r.p.id} className=${'mrow' + (r.p.id === uid ? ' me' : '')}><span>${i + 1}</span><${Av} p=${r.p} i=${order.indexOf(r.p)}/><b>${r.p.name}</b><span className="bpts">${r.s}</span></div>`)}</div>
      <${ReactBar} react=${react}/></div>`; }
  return html`<div className="crimeWrap">${head}<div className="copyBody"><div><${CopyMock} p=${p} text=${mockText} bad=${mockBad} ph=${stage === 'vote' ? 'Hover an answer to see it here…' : undefined}/>
      ${stage === 'reveal' && mockBad ? null : stage === 'reveal' ? html`<p className="kbd" style=${{ textAlign: 'center', marginTop: 10 }}>${I('crown')} The winning copy, live in the screen.</p>` : stage === 'intro' ? html`<p className="kbd" style=${{ textAlign: 'center', marginTop: 10 }}>What users see today ${I('message-square-warning')}</p>` : null}</div>${right}</div></div>`;
}

function EditorPick({ p }) {
  return html`<div className="epick"><span className="lt">${I('notebook-pen')} Editor’s pick · for reference</span><span className="eq">${p.best}</span><span className="ew">Why it works: ${p.why}</span></div>`;
}
function CopyCard({ n }) {
  const ri = Math.min(Math.max(0, n - 1), PROMPTS.length - 1), p = PROMPTS[ri];
  return html`<div className="card">
    <div className="cardHead"><span className="tape sm">MICROCOPY SHOWDOWN · ${ri + 1} / ${PROMPTS.length}</span><h1>${ix(p.brand)} <span>${p.k}</span></h1><p className="sub">${p.ctx}</p></div>
    <div className="copyBody"><div><${CopyMock} p=${p} text=${p.best}/></div>
      <div className="cpanel"><div className="lab">Before</div><div className="badquote">“${p.bad}”</div><div className="lab">After</div><${EditorPick} p=${p}/>
        <div className="row">${ix(PROMPTS.map((x, i) => html`<a key=${i} className=${'chip' + (i === ri ? ' on' : '')} href=${'#copy-' + (i + 1)}>${ix(x.brand)} ${i + 1}</a>`))}</div></div></div></div>`;
}
function CopyHostBar({ ctx, ask, sure }) {
  const { game, setGame, order, clearCopy } = ctx;
  const now = useNow(250);
  const { ans, mv } = useCopyData(ctx);
  const ri = game.mRound || 0, stage = game.mStage || 'intro', left = game.mEndAt ? Math.max(0, Math.ceil((game.mEndAt - now) / 1000)) : WRITE_S, last = ri >= PROMPTS.length - 1;
  const wrote = order.filter(p => ansOf(ans, p.id, ri)).length, voted = order.filter(p => mv[p.id] && mv[p.id][ri]).length;
  if (stage === 'intro') return html`<span className="hb-info">Round ${ri + 1}/${PROMPTS.length}</span><button className="cta red" onClick=${() => { chime(); setGame({ mStage: 'write', mEndAt: snow() + WRITE_S * 1000 }); }}>${I('pen-line')} Start the ${WRITE_S}s writing</button>`;
  if (stage === 'write') return html`<span className="hb-info big">${fmt(left)}</span><span className="hb-info">Submitted: <b>${wrote}/${order.length}</b></span><button className="ghost" disabled=${left === 0} onClick=${() => setGame({ mEndAt: game.mEndAt + 15000 })}>+15 s</button><button className="cta red" onClick=${() => left === 0 || wrote === order.length ? setGame({ mStage: 'vote', mEndAt: Math.min(game.mEndAt, snow()) }) : ask('ew', () => setGame({ mStage: 'vote', mEndAt: Math.min(game.mEndAt, snow()) }))}>${sure === 'ew' ? 'Time isn’t up. Vote now?' : 'Start the vote →'}</button>`;
  if (stage === 'vote') return html`<span className="hb-info">Votes in: <b>${voted}/${order.length}</b></span><button className="cta red" onClick=${() => voted >= order.length ? setGame({ mStage: 'reveal' }) : ask('rv', () => setGame({ mStage: 'reveal' }))}>${ix(sure === 'rv' ? 'Not everyone voted. Reveal?' : '🥁 Reveal the votes')}</button>`;
  if (stage === 'reveal') return last ? html`<button className="cta red" onClick=${() => setGame({ mStage: 'final' })}>${I('trophy')} Final results</button>` : html`<button className="cta red" onClick=${() => setGame({ mRound: ri + 1, mStage: 'intro', mEndAt: null })}>Next round →</button>`;
  return html`<span className="hb-info">That’s a wrap ${I('pen-line')}</span><button className="ghost" onClick=${() => ask('pa', () => { clearCopy(); setGame({ mRound: 0, mStage: 'intro', mEndAt: null }); })}>${ix(sure === 'pa' ? 'Play again? Click again' : '↺ Play again')}</button><button className="cta red" onClick=${() => setGame({ phase: 'lobby', mode: 'roulette' })}>${I('dices')} Back to the lobby</button>`;
}

function CopyArt() {
  return html`<div className="copyArt" aria-hidden="true"><div className="paper">
    <div className="tw"><s>ERROR 401: Invalid credentials.</s></div><div className="hand">Wrong password. You have 2 tries left.</div>
    <div className="tw"><s>No data found.</s></div><div className="hand">No workouts yet. Log your first one!</div>
    <div className="tw"><s>Are you sure?</s></div><div className="hand">Delete “Recipes” and its 34 notes?</div>
    <div className="facts">${PROMPTS.length} rounds · ${WRITE_S}s each · anonymous votes</div></div><div className="pencil">✏️</div></div>`;
}

function CrimeStepper({ game, lobby }) {
  const si = lobby ? -1 : game.cScene || 0, stage = lobby ? 'intro' : game.cStage || 'intro';
  const steps = [...SCENES.map((s, i) => [i, s.brand]), ['f', '🏆']];
  return html`<nav className="stepper" aria-label="Crime scenes">${steps.map(([k, e], i) => { const done = stage === 'final' ? k !== 'f' : i < si; const now = stage === 'final' ? k === 'f' : i === si;
    return html`<${React.Fragment} key=${k}>${i > 0 ? html`<span className=${'seg' + (done || now ? ' done' : '')}></span>` : null}<span className=${'stp' + (done ? ' done' : now ? ' now' : '')}><span className="dot">${ix(done ? '✓' : e)}</span><span className="sl">${k === 'f' ? 'Final' : 'Scene ' + (i + 1)}${now ? html`<small>${{ intro: 'get ready', search: 'searching', reveal: 'reveal', board: 'scores', final: 'now' }[stage]}</small>` : null}</span></span><//>`; })}</nav>`;
}
function CopyStepper({ game, lobby }) {
  const si = lobby ? -1 : game.mRound || 0, fin = !lobby && game.mStage === 'final';
  const steps = [...PROMPTS.map((x, i) => [i, x.brand]), ['f', '🏆']];
  return html`<nav className="stepper" aria-label="Microcopy rounds">${steps.map(([k, e], i) => { const done = fin ? k !== 'f' : i < si; const now = fin ? k === 'f' : i === si;
    return html`<${React.Fragment} key=${k}>${i > 0 ? html`<span className=${'seg' + (done || now ? ' done' : '')}></span>` : null}<span className=${'stp' + (done ? ' done' : now ? ' now' : '')}><span className="dot">${ix(done ? '✓' : e)}</span><span className="sl">${k === 'f' ? 'Final' : 'Round ' + (i + 1)}</span></span></${React.Fragment}>`; })}</nav>`;
}

function CrimeHostBar({ ctx, ask, sure }) {
  const { game, setGame, clearPins } = ctx;
  const now = useNow(250);
  const si = game.cScene || 0, stage = game.cStage || 'intro', left = game.cEndAt ? Math.max(0, Math.ceil((game.cEndAt - now) / 1000)) : SEARCH_S;
  const rev = game.cReveal || 0, last = si >= SCENES.length - 1;
  if (stage === 'intro') return html`<span className="hb-info">Scene ${si + 1}/${SCENES.length}</span><button className="cta red" onClick=${() => { chime(); setGame({ cStage: 'search', cStartAt: snow(), cEndAt: snow() + SEARCH_S * 1000 }); }}>${I('search')} Start the ${SEARCH_S}s search</button>`;
  if (stage === 'search') return html`<span className="hb-info big">${fmt(left)}</span><button className="ghost" disabled=${left === 0} onClick=${() => setGame({ cEndAt: game.cEndAt + 15000 })}>+15 s</button><button className="cta red" onClick=${() => ask('es', () => setGame({ cStage: 'reveal', cReveal: 0, cEndAt: Math.min(game.cEndAt, snow()) }))}>${sure === 'es' ? 'End the search now?' : 'End search & reveal →'}</button>`;
  if (stage === 'reveal') return html`<span className="hb-info">Crimes revealed: <b>${rev}/5</b></span>${rev < 5 ? html`<button className="cta" onClick=${() => setGame({ cReveal: rev + 1 })}>${I('siren')} Reveal crime ${rev + 1}</button>` : html`<button className="cta red" onClick=${() => setGame({ cStage: 'board' })}>Show the scores →</button>`}`;
  if (stage === 'board') return last ? html`<button className="cta red" onClick=${() => setGame({ cStage: 'final' })}>${I('trophy')} Final results</button>` : html`<button className="cta red" onClick=${() => setGame({ cScene: si + 1, cStage: 'intro', cReveal: 0, cEndAt: null })}>Next crime scene →</button>`;
  return html`<span className="hb-info">Case closed ${I('scan-search')}</span><button className="ghost" onClick=${() => ask('pa', () => { clearPins(); setGame({ cScene: 0, cStage: 'intro', cReveal: 0, cEndAt: null }); })}>${ix(sure === 'pa' ? 'Play again? Click again' : '↺ Play again')}</button><button className="cta red" onClick=${() => setGame({ phase: 'lobby', mode: 'roulette' })}>${I('dices')} Back to the lobby</button>`;
}

// ---------- host bar ----------
function HostMenu({ invite, copied, items, ask, sure }) {
  const [open, setOpen] = useState(false), box = useRef(null);
  useEffect(() => { if (!open) return; const off = e => { if (box.current && !box.current.contains(e.target)) setOpen(false); }; const esc = e => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', off); document.addEventListener('keydown', esc); return () => { document.removeEventListener('pointerdown', off); document.removeEventListener('keydown', esc); }; }, [open]);
  return html`<div className="hb-tools" ref=${box}>
    <button className="hb-icon" onClick=${invite} title="Copy the invite link" aria-label="Copy the invite link">${ix(copied ? '✓' : '🔗')}</button>
    <button className=${'hb-icon' + (open ? ' on' : '')} onClick=${() => setOpen(o => !o)} aria-expanded=${open} aria-haspopup="menu" title="More host options" aria-label="More host options">${I('ellipsis')}</button>
    ${open ? html`<div className="hb-pop" role="menu">${items.map(it => html`<button key=${it.k} role="menuitem" className=${'hb-item' + (it.danger ? ' danger' : '') + (sure === it.k ? ' arm' : '')} onClick=${() => ask(it.k, () => { setOpen(false); it.fn(); })}>${ix(sure === it.k ? it.ask : it.label)}</button>`)}</div>` : null}
  </div>`;
}
function HostBar({ ctx }) {
  const { game, order, round, setGame, current, allSpun, spinFor, skipFor, votes, newRound, invite, copied, phase, clearReactions, resetGame, stepDown, mode, clearPins, clearCopy } = ctx;
  const now = useNow(phase === 'sketch' ? 250 : 5000);
  const [sure, setSure] = useState('');
  const ask = (k, fn) => { if (sure === k) { setSure(''); fn(); } else { setSure(k); setTimeout(() => setSure(s => s === k ? '' : s), 4000); } };
  const left = timeLeft(game, now), over = !!game.endAt && left === 0, running = !!game.endAt && left > 0;
  const voted = votes.filter(v => v.r === round && v.done).length;
  let main = null;
  if (phase === 'lobby') main = html`<span className="gpick" role="group" aria-label="Choose the game"><button className=${mode === 'roulette' ? 'on' : ''} aria-pressed=${mode === 'roulette'} onClick=${() => setGame({ mode: 'roulette' })}>${I('dices')} Roulette</button><button className=${mode === 'crime' ? 'on' : ''} aria-pressed=${mode === 'crime'} onClick=${() => setGame({ mode: 'crime' })}>${I('scan-search')} Crime</button><button className=${mode === 'copy' ? 'on' : ''} aria-pressed=${mode === 'copy'} onClick=${() => setGame({ mode: 'copy' })}>${I('pen-line')} Microcopy</button></span>
    <span className="hb-chip">${I('users')} ${order.length} in the studio</span><button className="cta red" disabled=${!order.length} onClick=${() => { chime(); if (mode === 'crime') { clearPins(); setGame({ phase: 'crime', cScene: 0, cStage: 'intro', cReveal: 0, cEndAt: null }); } else if (mode === 'copy') { clearCopy(); setGame({ phase: 'copy', mRound: 0, mStage: 'intro', mEndAt: null }); } else setGame({ phase: 'play' }); }}>Start the show ${I('clapperboard')}</button>`;
  else if (phase === 'crime') main = html`<${CrimeHostBar} ctx=${ctx} ask=${ask} sure=${sure}/>`;
  else if (phase === 'copy') main = html`<${CopyHostBar} ctx=${ctx} ask=${ask} sure=${sure}/>`;
  else if (phase === 'play') main = html`${current ? html`<span className="hb-info">Now: <b>${current.name}</b></span>
      <button className="ghost" onClick=${() => spinFor(current.id)}>${I('dices')} Spin for ${current.name}</button><button className="ghost" onClick=${() => skipFor(current.id)}>${I('skip-forward')} Skip</button>` : html`<span className="hb-info">Everyone has a challenge ${I('check')}</span>`}
    <button className="cta red" onClick=${() => allSpun ? (chime(), setGame({ phase: 'sketch', endAt: null, paused: null })) : ask('sk', () => setGame({ phase: 'sketch', endAt: null, paused: null }))}>${sure === 'sk' ? 'Not everyone spun. Go anyway?' : 'Go to sketch →'}</button>`;
  else if (phase === 'sketch') main = html`<span className="hb-info big">${fmt(left)}</span>
    ${!game.endAt && game.paused == null ? html`<button className="cta" onClick=${() => { chime(); setGame({ endAt: snow() + SKETCH * 1000, paused: null }); }}>${I('play')} Start the 6 minutes</button>`
      : running ? html`<button className="cta" onClick=${() => setGame({ paused: left, endAt: null })}>${I('pause')} Pause</button>` : game.paused != null ? html`<button className="cta" onClick=${() => setGame({ endAt: snow() + left * 1000, paused: null })}>${I('play')} Resume</button>` : null}
    ${!over ? html`<button className="ghost" onClick=${() => game.endAt ? setGame({ endAt: game.endAt + 60000 }) : setGame({ paused: (game.paused ?? SKETCH) + 60 })}>+1 min</button>` : null}
    ${game.endAt || game.paused != null ? html`<button className="ghost" onClick=${() => ask('rs', () => setGame({ endAt: null, paused: null }))}>${ix(sure === 'rs' ? 'Reset the clock?' : '↺ Reset')}</button>` : null}
    <button className="cta red" onClick=${() => over ? setGame({ phase: 'share', sharer: 0 }) : ask('sh', () => setGame({ phase: 'share', sharer: 0 }))}>${sure === 'sh' ? 'Time isn’t up. Go anyway?' : 'Go to share →'}</button>`;
  else if (phase === 'share') { const s = Math.min(game.sharer || 0, Math.max(0, order.length - 1)); main = html`<span className="hb-info">On stage: <b>${order[s] ? order[s].name : '-'}</b> (${s + 1}/${order.length})</span>
    <button className="ghost" disabled=${s === 0} onClick=${() => setGame({ sharer: s - 1 })}>← Back</button>
    ${s < order.length - 1 ? html`<button className="cta" onClick=${() => setGame({ sharer: s + 1 })}>Next contestant →</button>` : html`<button className="cta red" onClick=${() => setGame({ phase: 'awards', reveal: null })}>Go to awards →</button>`}`; }
  else if (phase === 'awards') { const rev = game.reveal; main = rev == null ? html`<span className="hb-info">Votes in: <b>${voted} of ${order.length}</b></span>
      <button className="cta red" onClick=${() => voted === order.length ? setGame({ reveal: AWARDS.length - 1, revealAt: snow() }) : ask('rv', () => setGame({ reveal: AWARDS.length - 1, revealAt: snow() }))}>${ix(sure === 'rv' ? 'Not everyone voted. Reveal anyway?' : '🥁 Reveal the winners')}</button>`
    : rev >= 0 ? html`<span className="hb-info">Award ${AWARDS.length - rev} of ${AWARDS.length}</span><button className="cta" onClick=${() => setGame(rev === 0 ? { reveal: -2 } : { reveal: rev - 1, revealAt: snow() })}>${ix(rev === 0 ? 'Finish ✨' : 'Next award →')}</button><button className="ghost" onClick=${() => setGame({ reveal: null })}>Close</button>`
    : html`<span className="hb-info">That’s a wrap ${I('clapperboard')}</span><button className="ghost" onClick=${() => setGame({ reveal: null })}>Close</button>`; }
  return html`<div className="hostbar" role="region" aria-label="Host controls">
    <span className="hb-tag">${I('crown')} Host</span><span className="hb-div" aria-hidden="true"></span>
    <div className="hb-main">${main}</div>
    <${HostMenu} invite=${invite} copied=${copied} sure=${sure} items=${[
      phase !== 'crime' && phase !== 'copy' && phase !== 'lobby' ? { k: 'nr', label: '🔄 New round', ask: 'Start a new round? Click again', fn: () => { newRound(); clearReactions(); } } : null,
      { k: 'sd', label: '🪑 Step down as host', ask: 'Give up the host seat? Click again', fn: stepDown },
      { k: 'rg', label: '⟲ Reset game', ask: 'Remove everyone & reset? Click again', fn: resetGame, danger: true },
    ].filter(Boolean)} ask=${ask}/></div>`;
}

function StatusBar({ ctx }) {
  const { phase, game, allSpun, votes, round, uid, current } = ctx;
  let t = '';
  if (phase === 'lobby') t = '⏳ Waiting for the host to start the show…';
  else if (phase === 'copy') t = { intro: '✍️ Read the situation. The host will start the clock.', reveal: '🥁 The votes are in!', final: '' }[game.mStage || 'intro'] || '';
  else if (phase === 'crime') t = { intro: '🚨 Next crime scene coming up. Get ready!', reveal: '🕵️ The host is revealing the crimes…', board: '📊 Scores are in. Next scene soon!', final: '' }[game.cStage || 'intro'] || '';
  else if (phase === 'play' && allSpun) t = '⏳ Everyone has a challenge. The host will start the sketch round.';
  else if (phase === 'play' && current && current.id !== uid) t = `🎰 Watching ${current.name} spin…`;
  else if (phase === 'sketch' && !game.endAt && game.paused == null) t = '⏳ The host will start the clock in a moment.';
  else if (phase === 'sketch' && game.paused != null) t = '⏸ The host paused the clock.';
  else if (phase === 'awards' && game.reveal == null && votes.some(v => v.id === uid && v.r === round && v.done)) t = '🥁 Waiting for the host to reveal the winners…';
  return t ? html`<div className="statusbar">${ix(t)}</div>` : null;
}

// ---------- stepper ----------
function Stepper({ phase, isOwner, go }) {
  const at = PHASES.findIndex(([k]) => k === phase);
  return html`<nav className="stepper" aria-label="Game rounds">${PHASES.map(([k, l], i) => html`<${React.Fragment} key=${k}>
    ${i > 0 ? html`<span className=${'seg' + (i <= at ? ' done' : '')}></span>` : null}
    <button className=${'stp' + (i < at ? ' done' : i === at ? ' now' : '')} aria-current=${i === at ? 'step' : undefined} disabled=${!isOwner} title=${isOwner ? 'Go to ' + l : i === at ? 'You are here' : 'The host moves the game'} onClick=${() => isOwner && go(k)}>
      <span className="dot">${ix(i < at ? '✓' : i + 1)}</span><span className="sl">${l}${i === at ? html`<small>now</small>` : null}</span></button></${React.Fragment}>`)}</nav>`;
}

// ---------- live cursors ----------
function Cursors({ cursors, order, uid, online }) {
  const now = useNow(1000);
  const sc = document.querySelector('.scene'), sr = sc && sc.getBoundingClientRect();
  return html`<div className="cursors" aria-hidden="true">${cursors.map(c => { const i = order.findIndex(p => p.id === c.id); if (c.id === uid || i < 0 || (online && !online[c.id])) return null; const x = Number(c.x), y = Number(c.y); if (!(x >= 0 && x <= 1 && y >= 0 && y <= 1)) return null; const age = now - (Number(c.t) || 0); if (age > 60000) return null; const idle = age > 8000; const col = AV[i % AV.length];
    return html`<div key=${c.id} className=${'lcur' + (idle ? ' idle' : '')} style=${{ transform: c.s ? (sr ? `translate(${sr.left + x * sr.width}px, ${sr.top + y * sr.height}px)` : 'translate(-99px,-99px)') : `translate(${x * innerWidth}px, ${y * innerHeight}px)` }}>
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
  const base = 'rooms/' + ROOM_ID + '/';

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
  const invite = async () => { const url = location.origin + location.pathname + (ROOM_ID !== ROOM ? '?room=' + ROOM_ID : ''); try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch (e) { window.prompt('Copy this invite link:', url); } };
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
  const phase = PHASES.some(([k]) => k === game.phase) || game.phase === 'crime' || game.phase === 'copy' ? game.phase : 'lobby';
  const mode = game.mode === 'crime' || game.mode === 'copy' ? game.mode : 'roulette';
  const spinFor = id => { const res = pickRes(order, round); safe(update(ref(dbRef.current, base + 'players/' + id), { ['spins/' + round]: res, ['spunAt/' + round]: snow() })); };
  const skipFor = id => safe(update(ref(dbRef.current, base + 'players/' + id), { ['skip/' + round]: true }));
  const clearPins = () => order.forEach(p => safe(remove(ref(dbRef.current, base + 'pins/' + p.id))));
  const clearCopy = () => { safe(remove(ref(dbRef.current, base + 'answers'))); safe(remove(ref(dbRef.current, base + 'mvotes'))); };
  const resetGame = async () => {
    const db = dbRef.current;
    clearPins(); clearCopy();
    await Promise.all(order.filter(p => p.id !== uid).flatMap(p => [remove(ref(db, base + 'players/' + p.id)), remove(ref(db, base + 'votes/' + p.id))]).map(safe));
    safe(remove(ref(db, base + 'votes/' + uid)));
    safe(update(ref(db, base + 'players/' + uid), { spins: null, spunAt: null, skip: null }));
    clearReactions();
    setGame({ round: 1, phase: 'lobby', endAt: null, paused: null, sharer: 0, reveal: null, resetAt: snow() });
    toast('⟲ Game reset. The waiting room is open.');
  };
  const stepDown = () => { setGame({ admin: null }); toast('You stepped down. Anyone with the host code can take the seat.'); };
  const newRound = () => setGame({ round: round + 1, phase: 'play', endAt: null, paused: null, sharer: 0, reveal: null });

  // theme + cursor privacy
  const look = phase === 'crime' || phase === 'copy' ? phase : (phase === 'lobby' || !me) && mode !== 'roulette' ? mode : 'show';
  const crimeLook = look === 'crime';
  const quiet = (phase === 'crime' && game.cStage === 'search') || (phase === 'copy' && (game.mStage === 'write' || game.mStage === 'vote'));
  const quietRef = useRef(quiet); quietRef.current = quiet;
  useEffect(() => { document.body.classList.toggle('crime', look === 'crime'); document.body.classList.toggle('copy', look === 'copy'); document.body.classList.toggle('hunt', phase === 'crime' && game.cStage === 'search'); }, [look, quiet]);
  useEffect(() => { if (quiet && dbRef.current && me) remove(ref(dbRef.current, base + 'cursors/' + uid)).catch(() => {}); }, [quiet]);

  // broadcast my cursor (never while players are searching a crime scene)
  const joined = !!me;
  useEffect(() => {
    if (!joined || !dbRef.current) return;
    const cref = ref(dbRef.current, base + 'cursors/' + uid);
    let last = 0, pend = null, timer = null;
    const send = () => { timer = null; last = Date.now(); if (pend && !quietRef.current) { set(cref, pend).catch(() => {}); pend = null; } };
    const mv = e => { if (quietRef.current) { pend = null; return; } const sc = document.querySelector('.scene'); const r = sc && sc.getBoundingClientRect(); const inS = r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      pend = inS ? { x: +((e.clientX - r.left) / r.width).toFixed(4), y: +((e.clientY - r.top) / r.height).toFixed(4), s: true, t: snow() } : { x: +(e.clientX / innerWidth).toFixed(4), y: +(e.clientY / innerHeight).toFixed(4), t: snow() }; if (!timer) timer = setTimeout(send, Math.max(0, 70 - (Date.now() - last))); };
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
      if (p.phase !== phase && p.joined) toast({ lobby: '🚪 Back to the waiting room', crime: '🕵️ Spot the UX Crime is starting!', copy: '✍️ Microcopy Showdown is starting!', play: '🎰 The spin round has started!', sketch: '✏️ Sketch round! The host will start the clock.', share: '🎤 Share round: time to present', awards: '🏆 Award ceremony! Cast your votes.' }[phase]);
      if (myTurn && !p.myTurn) { toast('🎯 Your turn to spin!'); chime(); }
      if (phase === 'sketch' && game.endAt && !p.endAt && game.paused == null && p.paused == null) toast('⏱️ The clock is running: 6 minutes!');
      if (p.joined && !joined && !leftRef.current) toast(game.resetAt && snow() - game.resetAt < 20000 ? '⟲ The host reset the game. Join again!' : 'The host removed you from the game.');
      if (!p.isOwner && isOwner) toast('👑 You’re the host now.');
      if (p.isOwner && !isOwner) toast('👑 Someone else took the host seat.');
    }
    prev.current = { ids, phase, myTurn, endAt: game.endAt, paused: game.paused, joined, isOwner };
  }, [conn, pLoaded, order, phase, current, game.endAt, game.paused, joined, isOwner]);

  const ctx = { game, order, votes, uid, isOwner, me, round, current, next, allSpun, setGame, writeMine, writeVote, join, kick, hostLogin, online, react, spinFor, skipFor, newRound, invite, copied, phase, clearReactions, resetGame, stepDown, leave, rename, host, mode, clearPins, clearCopy, dbRef, base };
  const go = k => setGame(k === 'awards' ? { phase: k, reveal: null } : k === 'share' ? { phase: k, sharer: 0 } : { phase: k });
  const onlineN = order.filter(p => online[p.id]).length;

  let body;
  if (conn === 'loading') body = html`<div className="lobby"><div className="drum">Warming up the studio…</div></div>`;
  else if (conn === 'setup') body = html`<div className="lobby"><div className="notice big2">Almost there! Paste your Firebase settings into config.js (see README.md), then reload.</div></div>`;
  else if (conn === 'off') body = html`<div className="lobby"><div className="notice big2">Can’t reach the game server. Check your connection, then reload.</div></div>`;
  else if (conn === 'slow' && !gotGame.current) body = html`<div className="lobby"><div className="notice big2">The studio can’t be reached yet. The game appears as soon as it connects.</div></div>`;
  else if (!pLoaded) body = html`<div className="lobby"><div className="drum">Warming up the studio…</div></div>`;
  else if (!me || phase === 'lobby') body = html`<${WaitingRoom} ctx=${ctx}/>`;
  else body = phase === 'crime' ? html`<${Crime} key=${'cr' + (game.cScene || 0)} ctx=${ctx}/>` : phase === 'copy' ? html`<${Copy} key=${'cp' + (game.mRound || 0)} ctx=${ctx}/>` : phase === 'play' ? html`<${Spin} key=${'spin' + round} ctx=${ctx}/>` : phase === 'sketch' ? html`<${Sketch} ctx=${ctx}/>` : phase === 'share' ? html`<${Share} ctx=${ctx}/>` : html`<${Awards} key=${'aw' + round} ctx=${ctx}/>`;

  return html`<${React.Fragment}>
    <header><div className="logo">${look === 'crime' ? html`<b>${I('search')}</b>UX CRIME UNIT` : look === 'copy' ? html`<b>${I('pen-line')}</b>COPY DESK` : html`<i></i>UX ROULETTE`}</div>
      ${me ? (look === 'copy' ? html`<${CopyStepper} game=${game} lobby=${phase !== 'copy'}/>` : crimeLook ? html`<${CrimeStepper} game=${game} lobby=${phase !== 'crime'}/>` : html`<${Stepper} phase=${phase} isOwner=${isOwner} go=${go}/>`) : null}
      ${hostErr ? html`<span className="chip" style=${{ background: '#E11D48', color: '#fff' }}>Host code didn’t match</span>` : null}
      ${!me && host ? html`<span className="kbd">${I('crown')} Host: ${host.name}</span>` : null}
      ${me ? html`<div className="row"><span className="kbd online">${I('circle')} ${onlineN} online${ix(host && !isOwner ? ' · 👑 ' + host.name : '')}</span><${MeChip} me=${me} i=${order.indexOf(me)} rename=${rename} online=${!!online[uid]}/></div>` : null}
    </header>
    <main className=${me ? 'withbar' : ''}>${body}</main>
    ${me && isOwner ? html`<${HostBar} ctx=${ctx}/>` : me ? html`<${StatusBar} ctx=${ctx}/>` : null}
    <${Floaters} items=${floats}/>
    ${me && !quiet ? html`<${Cursors} cursors=${cursors} order=${order} uid=${uid} online=${online}/>` : null}
    ${me ? html`<${MyCursor} name=${me.name} color=${AV[order.indexOf(me) % AV.length]}/>` : null}
    <${Toasts}/>
  </${React.Fragment}>`;
}

function ScenePreview({ n }) {
  const si = Math.min(Math.max(0, n - 1), SCENES.length - 1), sc = SCENES[si];
  return html`<${React.Fragment}><header><div className="logo"><b>${I('search')}</b>UX CRIME UNIT</div><span className="kbd">Answer key preview · not connected to the game</span></header>
    <main><div className="crimeWrap"><div className="crimeHead"><div><div className="tape sm">CRIME SCENE ${si + 1} / ${SCENES.length}</div><h1>${ix(sc.brand)} <span>${sc.title}</span></h1></div>
      <div className="row">${ix(SCENES.map((x, i) => html`<a key=${i} className=${'chip' + (i === si ? ' on' : '')} href=${'#scene-' + (i + 1)}>${ix(x.brand)} ${i + 1}</a>`))}</div></div>
      <div className="crimeBody withList"><div className="sceneBox"><${Stage} si=${si}>${sc.crimes.map((c, ci) => zonesOf(c).map((z, zi) => html`<div key=${ci + '-' + zi} className="hot" style=${{ left: pct(z[0], CW), top: pct(z[1], CH), width: pct(z[2], CW), height: pct(z[3], CH) }}><span>${ci + 1}</span></div>`))}<//></div>
      <div className="reports">${sc.crimes.map((c, ci) => html`<div key=${ci} className="report"><div className="rnum">${ci + 1}</div><div><b>${c.t}</b><p>${c.d}</p><span className="rp">${c.p}</span></div></div>`)}</div></div></div></main><//>`;
}
function SceneCard({ n }) {
  const si = Math.min(Math.max(0, n - 1), SCENES.length - 1), sc = SCENES[si];
  return html`<div className="card">
    <div className="cardHead"><span className="tape sm">SPOT THE UX CRIME · ${si + 1} / ${SCENES.length}</span><h1>${ix(sc.brand)} <span>${sc.title}</span></h1></div>
    <div className="cardBody"><div><${Stage} si=${si}>${sc.crimes.map((c, ci) => zonesOf(c).map((z, zi) => html`<div key=${ci + '-' + zi} className="hot" style=${{ left: pct(z[0], CW), top: pct(z[1], CH), width: pct(z[2], CW), height: pct(z[3], CH) }}><span>${ci + 1}</span></div>`))}<//></div>
      <ol className="cardList">${sc.crimes.map((c, ci) => html`<li key=${ci}><span className="rnum">${ci + 1}</span><div><b>${c.st}</b><p>${c.s}</p></div></li>`)}</ol></div>
  </div>`;
}
function Root() {
  const [h, setH] = useState(location.hash);
  useEffect(() => { const f = () => setH(location.hash); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const m = /^#scene-(\d)$/.exec(h), c = /^#card-(\d)$/.exec(h), d = /^#dark-(\d)$/.exec(h), cp = /^#copy-(\d)$/.exec(h);
  useEffect(() => { document.body.classList.toggle('crime', !!(c || m || d)); document.body.classList.toggle('copy', !!cp); }, [h]);
  if (cp) return html`<${CopyCard} n=${+cp[1]}/>`;
  if (d) return html`<main style=${{ padding: 24 }}><div style=${{ maxWidth: 1100, margin: '0 auto', width: '100%' }}><${Stage} si=${Math.min(Math.max(0, +d[1] - 1), SCENES.length - 1)} torch=${true}/></div></main>`;
  return c ? html`<${SceneCard} n=${+c[1]}/>` : m ? html`<${ScenePreview} n=${+m[1]}/>` : html`<${App}/>`;
}
ReactDOM.createRoot(document.getElementById('root')).render(html`<${Root}/>`);
