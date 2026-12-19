/* Flashpoint – แอปชาร์จรถไฟฟ้า (ต้นแบบฝั่งหน้าบ้าน ทำงานด้วย localStorage) */
'use strict';
(() => {

/* =========================================================
   Utils
   ========================================================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = p => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const r2 = n => Math.round(n * 100) / 100;
const baht = n => '฿' + Number(n).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const MIN = 60e3, HOUR = 3600e3, DAY = 86400e3;
const fmtDate = ts => new Date(ts).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' });
const fmtDay = ts => new Date(ts).toLocaleDateString('th-TH', { weekday: 'short', day: 'numeric', month: 'short' });
const fmtTime = ts => new Date(ts).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
const fmtDT = ts => `${fmtDate(ts)} ${fmtTime(ts)}`;
const fmtDur = sec => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60); return h ? `${h} ชม. ${m} นาที` : `${m} นาที`; };
const fmtClock = sec => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return (h ? h + ':' : '') + String(m).padStart(h ? 2 : 1, '0') + ':' + String(s).padStart(2, '0'); };
const relUntil = ms => { if (ms <= 0) return 'ถึงเวลาแล้ว'; const m = Math.round(ms / MIN); if (m < 60) return `อีก ${m} นาที`; const h = Math.floor(m / 60); if (h < 24) return `อีก ${h} ชม. ${m % 60} นาที`; return `อีก ${Math.floor(h / 24)} วัน`; };
const relAgo = ts => { const m = Math.round((Date.now() - ts) / MIN); if (m < 1) return 'เมื่อสักครู่'; if (m < 60) return `${m} นาทีที่แล้ว`; const h = Math.floor(m / 60); if (h < 24) return `${h} ชม.ที่แล้ว`; const d = Math.floor(h / 24); return d < 7 ? `${d} วันที่แล้ว` : fmtDate(ts); };
const startOfDay = ts => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const haversine = (a, b) => { const R = 6371, t = x => x * Math.PI / 180; const dLat = t(b.lat - a.lat), dLng = t(b.lng - a.lng); const h = Math.sin(dLat / 2) ** 2 + Math.cos(t(a.lat)) * Math.cos(t(b.lat)) * Math.sin(dLng / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const fmtKm = km => km < 1 ? `${Math.round(km * 1000)} ม.` : `${km < 10 ? km.toFixed(1) : Math.round(km)} กม.`;
const initials = name => { const w = (name || "?").trim().split(/\s+/); if (/[\u{0E00}-\u{0E7F}]/u.test(w[0])) return w[0].replace(/^[เแโใไ]/u, "").charAt(0) || "?"; return w.slice(0, 2).map(x => x[0]).join("").toUpperCase(); };

/* =========================================================
   Icons (เส้นแบบ Lucide)
   ========================================================= */
const ICONS = {
  map: '<path d="M14.1 6 9.9 3.9a2 2 0 0 0-1.8 0L3.6 6.1A1 1 0 0 0 3 7v12.4a1 1 0 0 0 1.4.9l3.7-1.9a2 2 0 0 1 1.8 0l4.2 2.1a2 2 0 0 0 1.8 0l4.5-2.2a1 1 0 0 0 .6-.9V5.6a1 1 0 0 0-1.4-.9l-3.7 1.9a2 2 0 0 1-1.8 0Z"/><path d="M15 6v15M9 3.5v15"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  locate: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  chevR: '<path d="m9 18 6-6-6-6"/>',
  chevL: '<path d="m15 18-6-6 6-6"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2-6.2 3.2L7 14.2 2 9.3l6.9-1z"/>',
  nav: '<path d="m3 11 19-9-9 19-2-8-8-2z"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
  alert: '<path d="m21.7 18-8-14a2 2 0 0 0-3.5 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3Z"/><path d="M12 9v4M12 17h.01"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  checkCircle: '<circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  history: '<path d="M3 12a9 9 0 1 0 9-9 9.8 9.8 0 0 0-6.7 2.7L3 8"/><path d="M3 3v5h5M12 7v5l4 2"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 5L2 7"/>',
  trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
  receipt: '<path d="M4 2v20l3-2 3 2 3-2 3 2 3-2 1 .7V2l-1 .7-3-2-3 2-3-2-3 2-3-2z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  refund: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/>',
  plug: '<path d="M12 22v-5M9 8V2M15 8V2M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8z"/>',
  battery: '<rect x="2" y="7" width="16" height="10" rx="2"/><path d="M22 11v2"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  play: '<path d="m6 3 14 9-14 9z"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"/>',
  leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10Z"/><path d="M2 21c0-3 1.9-5.4 5.2-6"/>',
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',
  bars: '<path d="M3 21h18"/><rect x="5" y="11" width="3" height="7" rx="1"/><rect x="10.5" y="5" width="3" height="13" rx="1"/><rect x="16" y="8" width="3" height="10" rx="1"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  topup: '<circle cx="12" cy="12" r="10"/><path d="M12 8v8M8 12h8"/>',
  paperclip: '<path d="m21.4 11.1-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>',
};
const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;

/* =========================================================
   Store (localStorage) – ในระบบจริงให้แทนที่ด้วย REST/GraphQL API
   ========================================================= */
const KEY = 'flashpoint.v2';
const WALLET_ID = 'fp_wallet';     // Flashpoint Wallet (เครดิตในแอป)
const DEPOSIT = 20;                 // ค่ามัดจำการจอง (บาท) หักออกจากค่าชาร์จ
const GRACE_MIN = 15;               // เวลาที่กันหัวชาร์จหลังเวลาเริ่มจอง
const FREE_CANCEL_MIN = 60;         // ยกเลิกก่อนกี่นาทีจึงคืนมัดจำ
const DEMO_EMAIL = 'demo@flashpoint.app';
const DEMO_HASH = '7b11eed5c273f2597834a2106bd4f354d4526e5a1245669e0771634f5d0ca17b'; // sha256("demo:" + รหัสผ่านตัวอย่างใน README)

const defaultSettings = () => ({ inApp: true, push: false, reminder: true, dark: true, target: 80, simSpeed: 30 });
const stationById = id => STATIONS.find(s => s.id === id);
const connById = id => { for (const s of STATIONS) { const c = s.connectors.find(c => c.id === id); if (c) return c; } return null; };
const stationOfConn = id => STATIONS.find(s => s.connectors.some(c => c.id === id));

let db = load();
function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.version === 2) return d; } catch { /* ignore */ }
  return seed();
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* storage full */ } }

function seed() {
  const now = Date.now();
  const connectorStatus = {};
  STATIONS.forEach(s => s.connectors.forEach(c => { connectorStatus[c.id] = c.status; }));
  const u = {
    id: 'u_demo', email: DEMO_EMAIL, name: 'สมชาย ใจดี', phone: '081-234-5678', provider: 'email', salt: 'demo', passHash: DEMO_HASH,
    vehicle: { model: 'BYD Atto 3', battery: 60.5, plug: 'CCS2', plate: 'กข 1234 กรุงเทพฯ' }, wallet: 245.5, settings: defaultSettings(), createdAt: now - 200 * DAY,
  };
  const d = { version: 2, users: [u], currentUserId: null, guestSettings: defaultSettings(), connectorStatus, bookings: [], payments: [], methods: [], sessions: [], notifications: [], reports: [], chats: {} };
  d.methods.push({ id: 'pm_demo1', userId: u.id, kind: 'card', brand: 'Visa', last4: '4242', exp: '12/29', holder: 'SOMCHAI JAIDEE', isDefault: true, createdAt: now - 80 * DAY });
  d.methods.push({ id: 'pm_demo2', userId: u.id, kind: 'promptpay', label: 'พร้อมเพย์', last4: '5678', isDefault: false, createdAt: now - 60 * DAY });

  const past = [
    { st: 's5', c: 0, ago: 21 * DAY + 5 * HOUR, kwh: 38.4, min: 24, from: 18, to: 82, booked: true },
    { st: 's2', c: 1, ago: 12 * DAY + 2 * HOUR, kwh: 29.1, min: 15, from: 31, to: 79 },
    { st: 's11', c: 2, ago: 6 * DAY + 7 * HOUR, kwh: 14.2, min: 120, from: 45, to: 68 },
    { st: 's1', c: 0, ago: 2 * DAY + 3 * HOUR, kwh: 24.6, min: 17, from: 40, to: 80, pending: true },
  ];
  // ประวัติย้อนหลังเพิ่มเติม (ราว 6 เดือน) สำหรับหน้า Insights
  [['s10', 0, 33, 31.2, 22], ['s13', 0, 41, 27.8, 18], ['s7', 2, 49, 12.4, 45], ['s5', 0, 58, 35.0, 25], ['s2', 1, 70, 22.6, 14],
   ['s16', 0, 79, 40.1, 28], ['s1', 3, 92, 9.8, 30], ['s6', 0, 103, 30.5, 21], ['s15', 0, 118, 36.7, 24], ['s5', 2, 131, 26.3, 17],
   ['s11', 2, 145, 13.1, 40], ['s10', 3, 158, 33.9, 23]].forEach(([st, c, days, kwh, min], i) => {
    past.push({ st, c, ago: days * DAY + ((i * 5) % 11 + 8) * HOUR, kwh, min, from: 20 + (i * 7) % 20, to: 80 });
  });
  past.forEach((p, i) => {
    const st = stationById(p.st), c = st.connectors[p.c];
    const start = now - p.ago, end = start + p.min * MIN;
    const sid = `cs_demo${i}`;
    const cost = r2(p.kwh * c.price);
    let bookingId = null, depositApplied = 0;
    if (p.booked) {
      bookingId = 'bk_demo_past';
      d.bookings.push({ id: bookingId, userId: u.id, stationId: st.id, connectorId: c.id, start: start - 5 * MIN, duration: 30, status: 'completed', deposit: DEPOSIT, depositPaid: true, createdAt: start - 2 * DAY, updatedAt: end, sessionId: sid });
      d.payments.push({ id: 'pay_demo_dep', userId: u.id, kind: 'deposit', amount: DEPOSIT, status: 'paid', methodId: 'pm_demo1', desc: `มัดจำการจอง · ${st.name}`, refId: bookingId, createdAt: start - 2 * DAY, paidAt: start - 2 * DAY });
      depositApplied = DEPOSIT;
    }
    const due = r2(cost - depositApplied);
    const payId = `pay_demo${i}`;
    d.payments.push({ id: payId, userId: u.id, kind: 'charging', amount: due, status: p.pending ? 'pending' : 'paid', methodId: p.pending ? null : 'pm_demo1', desc: `ค่าชาร์จ · ${st.name}`, refId: sid, createdAt: end, paidAt: p.pending ? null : end, note: p.pending ? 'ตัดบัตรอัตโนมัติไม่สำเร็จ (วงเงินไม่พอ)' : '' });
    d.sessions.push({ id: sid, userId: u.id, stationId: st.id, connectorId: c.id, bookingId, status: 'completed', startedAt: start, endedAt: end, startSoc: p.from, soc: p.to, targetSoc: p.to, kwh: p.kwh, cost, price: c.price, power: 0, simElapsed: p.min * 60, depositApplied, paymentId: payId, dismissed: true, log: [] });
  });
  // การจองที่ยกเลิกแล้ว
  const s7 = stationById('s7');
  d.bookings.push({ id: 'bk_demo_cxl', userId: u.id, stationId: 's7', connectorId: s7.connectors[0].id, start: now - 9 * DAY, duration: 60, status: 'cancelled', deposit: DEPOSIT, depositPaid: true, refunded: true, createdAt: now - 11 * DAY, updatedAt: now - 10 * DAY });
  d.payments.push({ id: 'pay_demo_cxl', userId: u.id, kind: 'deposit', amount: DEPOSIT, status: 'refunded', methodId: 'pm_demo1', desc: `มัดจำการจอง · ${s7.name}`, refId: 'bk_demo_cxl', createdAt: now - 11 * DAY, paidAt: now - 11 * DAY });
  d.payments.push({ id: 'pay_demo_ref', userId: u.id, kind: 'refund', amount: DEPOSIT, status: 'paid', methodId: 'pm_demo1', desc: `คืนเงินมัดจำ · ${s7.name}`, refId: 'bk_demo_cxl', createdAt: now - 10 * DAY, paidAt: now - 10 * DAY });
  // การจองที่กำลังจะถึง (พรุ่งนี้ 10:00)
  const tmr = startOfDay(now + DAY) + 10 * HOUR;
  const s5 = stationById('s5');
  d.bookings.push({ id: 'bk_demo_up', userId: u.id, stationId: 's5', connectorId: s5.connectors[2].id, start: tmr, duration: 60, status: 'upcoming', deposit: DEPOSIT, depositPaid: true, createdAt: now - HOUR, updatedAt: now - HOUR });
  d.payments.push({ id: 'pay_demo_up', userId: u.id, kind: 'deposit', amount: DEPOSIT, status: 'paid', methodId: 'pm_demo1', desc: `มัดจำการจอง · ${s5.name}`, refId: 'bk_demo_up', createdAt: now - HOUR, paidAt: now - HOUR });

  d.notifications.push(
    { id: 'n_demo1', userId: u.id, type: 'info', title: 'ยินดีต้อนรับสู่ Flashpoint ⚡', body: 'ค้นหา จอง และชำระค่าชาร์จได้ในแอปเดียว', read: true, createdAt: now - 90 * DAY },
    { id: 'n_demo2', userId: u.id, type: 'warn', title: 'มีรายการค้างชำระ', body: 'ตัดบัตรอัตโนมัติไม่สำเร็จสำหรับการชาร์จที่ Flashpoint สยามสแควร์ กรุณาชำระในแท็บชำระเงิน', read: false, createdAt: now - 2 * DAY },
  );
  d.reports.push({ id: 'FP-24817', userId: u.id, category: 'หัวชาร์จเสีย / ไม่จ่ายไฟ', stationId: 's8', subject: 'หัวชาร์จทุกหัวไม่มีไฟ', desc: 'ไปถึงแล้วหน้าจอเครื่องชาร์จดับทั้ง 4 หัว', attachment: '', status: 'resolved', createdAt: now - 15 * DAY });
  return d;
}

/* ---------- ผู้ใช้ปัจจุบัน & ข้อมูลรายผู้ใช้ ---------- */
const me = () => db.users.find(u => u.id === db.currentUserId) || null;
const settings = () => (me()?.settings) || db.guestSettings || defaultSettings();
const mine = coll => db[coll].filter(x => x.userId === db.currentUserId);
const myMethods = () => mine('methods').sort((a, b) => (b.isDefault - a.isDefault) || (a.createdAt - b.createdAt));
const creditIfWallet = (userId, methodId, amount) => { if (methodId !== WALLET_ID) return; const u = db.users.find(x => x.id === userId); if (u) u.wallet = r2((u.wallet || 0) + amount); };
const walletMethod = () => ({ id: WALLET_ID, kind: 'wallet' });
const methodById = id => id === WALLET_ID ? walletMethod() : db.methods.find(m => m.id === id);
const defaultMethod = userId => db.methods.find(m => m.userId === userId && m.isDefault) || db.methods.find(m => m.userId === userId) || null;
const activeSession = (userId = db.currentUserId) => db.sessions.find(s => s.userId === userId && ['connecting', 'charging', 'fault'].includes(s.status)) || null;
const vehicleSpec = () => { const v = me()?.vehicle; const m = EV_MODELS.find(x => x.model === v?.model) || EV_MODELS[EV_MODELS.length - 1]; return { ...m, ...(v || {}) }; };

/* ---------- Auth ---------- */
async function hashPw(salt, pw) {
  const text = `${salt}:${pw}`;
  if (window.crypto?.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 2166136261; for (const ch of text) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return 'fnv' + (h >>> 0).toString(16);
}
function signIn(user) {
  db.currentUserId = user.id; save();
  applyTheme(); updateBadges(); drawMarkers();
  toast(`ยินดีต้อนรับ, ${esc(user.name)}`, 'ok', 'checkCircle');
  const back = afterLogin || 'account'; afterLogin = null; go(back, true);
  if (pendingAction) { const fn = pendingAction; pendingAction = null; setTimeout(fn, 350); }
}
function signOut() {
  db.currentUserId = null; save(); applyTheme(); updateBadges(); drawMarkers();
  toast('ออกจากระบบแล้ว'); go('home');
}

/* =========================================================
   Station helpers
   ========================================================= */
function connStatus(c) {
  const s = db.sessions.find(x => x.connectorId === c.id && ['connecting', 'charging', 'fault'].includes(x.status));
  if (s) return s.userId === db.currentUserId ? 'mine' : 'charging';
  const now = Date.now();
  if (db.bookings.some(b => b.connectorId === c.id && b.status === 'upcoming' && b.start - 30 * MIN <= now && now <= b.start + GRACE_MIN * MIN)) return 'reserved';
  return db.connectorStatus[c.id] || 'available';
}
const STATUS_TXT = { available: ['ว่าง', 'ok'], charging: ['กำลังใช้งาน', 'warn'], reserved: ['ถูกจองแล้ว', 'info'], offline: ['ปิดปรับปรุง', ''], mine: ['รถของคุณ', 'ok'], notBooked: ['ไม่ใช่หัวที่จอง', ''] };
const statusPill = st => { const [t, c] = STATUS_TXT[st] || ['-', '']; return `<span class="pill ${c}"><i class="dot"></i>${t}</span>`; };

function summary(st) {
  const statuses = st.connectors.map(connStatus);
  const avail = statuses.filter(s => s === 'available').length;
  const online = statuses.filter(s => s !== 'offline').length;
  const fast = st.connectors.some(c => c.kind === 'DC');
  const slow = st.connectors.some(c => c.kind === 'AC');
  const maxPower = Math.max(...st.connectors.map(c => c.power));
  const minPrice = Math.min(...st.connectors.map(c => c.price));
  const types = [...new Set(st.connectors.map(c => c.type))];
  return { statuses, avail, online, total: st.connectors.length, fast, slow, maxPower, minPrice, types };
}
function openInfo(st, now = new Date()) {
  if (!st.hours) return { open: true, text: 'เปิด 24 ชั่วโมง' };
  const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const [o, c] = st.hours.map(toMin), cur = now.getHours() * 60 + now.getMinutes();
  const open = cur >= o && cur < c;
  return { open, text: open ? `เปิดอยู่ · ปิด ${st.hours[1] === '24:00' ? '00:00' : st.hours[1]} น.` : `ปิดอยู่ · เปิด ${st.hours[0]} น.` };
}
let userLoc = { lat: 13.7466, lng: 100.5393 }; // ค่าเริ่มต้น: ใจกลางกรุงเทพฯ
const distanceTo = st => haversine(userLoc, st);

/* ---------- ตัวกรอง ---------- */
const filters = { q: '', speed: 'all', plugs: [], availableOnly: false, openNow: false, amenities: [] };
const activeFilterCount = () => (filters.speed !== 'all') + filters.plugs.length + filters.availableOnly + filters.openNow + filters.amenities.length;
const norm = s => String(s).toLowerCase().replace(/\s+/g, '');
function matches(st, f = filters) {
  if (f.q) {
    const q = norm(f.q);
    if (![st.name, st.area, st.province, st.address].some(x => norm(x).includes(q))) return false;
  }
  if (f.speed === 'fast' && !st.connectors.some(c => c.kind === 'DC')) return false;
  if (f.speed === 'slow' && !st.connectors.some(c => c.kind === 'AC')) return false;
  if (f.plugs.length && !st.connectors.some(c => f.plugs.includes(c.type))) return false;
  if (f.amenities.length && !f.amenities.every(a => st.amenities.includes(a))) return false;
  if (f.openNow && !openInfo(st).open) return false;
  if (f.availableOnly) {
    const ok = st.connectors.some(c => connStatus(c) === 'available' && (f.speed === 'all' || (f.speed === 'fast') === (c.kind === 'DC')) && (!f.plugs.length || f.plugs.includes(c.type)));
    if (!ok) return false;
  }
  return true;
}
const filteredStations = () => STATIONS.filter(s => matches(s)).sort((a, b) => distanceTo(a) - distanceTo(b));

/* =========================================================
   UI primitives: toast / sheet / confirm
   ========================================================= */
function toast(html, type = 'info', icon) {
  const icn = icon || { ok: 'checkCircle', danger: 'alert', warn: 'alert', info: 'bell' }[type] || 'bell';
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `${ic(icn)}<div>${html}</div>`;
  el.addEventListener('click', () => el.remove());
  $('#toast-root').append(el);
  setTimeout(() => el.classList.add('out'), 3600);
  setTimeout(() => el.remove(), 4000);
}

const sheets = [];
function openSheet(html, { onClose, cls = '', label = '' } = {}) {
  const layer = document.createElement('div');
  layer.className = 'sheet-layer';
  layer.innerHTML = `<div class="sheet-backdrop" data-act="closeSheet"></div><div class="sheet ${cls}" role="dialog" aria-modal="true" aria-label="${esc(label)}"><div class="sheet-grip"></div><div class="sheet-body">${html}</div></div>`;
  $('#sheet-root').append(layer);
  requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('open')));
  const entry = { layer, onClose, body: layer.querySelector('.sheet-body'), set(h) { this.body.innerHTML = h; } };
  sheets.push(entry);
  return entry;
}
function closeSheet(entry) {
  entry = entry || sheets[sheets.length - 1];
  if (!entry) return;
  const i = sheets.indexOf(entry);
  if (i < 0) return;
  sheets.splice(i, 1);
  entry.layer.classList.remove('open');
  setTimeout(() => entry.layer.remove(), 260);
  entry.onClose?.();
}
const closeAllSheets = () => { while (sheets.length) closeSheet(); };
const sheetHead = (title, sub = '') => `<div class="sheet-head"><div class="grow"><h2>${title}</h2>${sub ? `<p class="muted small">${sub}</p>` : ''}</div><button class="icon-btn" data-act="closeSheet" aria-label="ปิด">${ic('x')}</button></div>`;

function confirmDialog({ title, body = '', ok = 'ยืนยัน', cancel = 'ยกเลิก', danger = false }) {
  return new Promise(resolve => {
    let done = false;
    const sh = openSheet(`${sheetHead(title)}<div class="muted">${body}</div>
      <div class="btn-row mt-lg"><button class="btn" data-s="no">${cancel}</button><button class="btn ${danger ? 'danger' : 'primary'}" data-s="yes">${ok}</button></div>`,
      { onClose: () => { if (!done) { done = true; resolve(false); } }, label: title });
    sh.body.addEventListener('click', e => {
      const b = e.target.closest('[data-s]'); if (!b) return;
      done = true; resolve(b.dataset.s === 'yes'); closeSheet(sh);
    });
  });
}

/* =========================================================
   Notifications
   ========================================================= */
function notify(userId, { title, body = '', type = 'info', icon }) {
  const n = { id: uid('n'), userId, type, title, body, read: false, createdAt: Date.now() };
  db.notifications.push(n); save();
  if (userId !== db.currentUserId) return;
  const st = settings();
  if (st.inApp) toast(`<b>${esc(title)}</b>${esc(body)}`, type, icon);
  if (st.push && 'Notification' in window && Notification.permission === 'granted') {
    try { new Notification(title, { body, tag: n.id }); } catch { /* บางเบราว์เซอร์ต้องใช้ Service Worker */ }
  }
  if (type === 'danger' || type === 'ok') navigator.vibrate?.(type === 'danger' ? [200, 100, 200] : 150);
  updateBadges();
  if (route.name === 'notifications') render();
}
const unreadCount = () => db.currentUserId ? mine('notifications').filter(n => !n.read).length : 0;

function updateBadges() {
  const n = unreadCount();
  $$('.bell').forEach(b => { b.querySelector('.badge')?.remove(); if (n) b.insertAdjacentHTML('beforeend', `<span class="badge">${n > 9 ? '9+' : n}</span>`); });
  const tab = $('.tab-charge .tab-ic');
  tab.querySelector('.live-dot')?.remove();
  const s = activeSession();
  if (s) tab.insertAdjacentHTML('beforeend', `<i class="live-dot ${s.status === 'fault' ? 'fault' : ''}"></i>`);
}

/* =========================================================
   Map
   ========================================================= */
let map = null, userMarker = null, selectedStation = null;
const markers = {};
function initMap() {
  if (typeof L === 'undefined') {
    $('#map').innerHTML = `<div class="empty"><div class="empty-ic">${ic('map', 'lg')}</div><h2>โหลดแผนที่ไม่สำเร็จ</h2><p>ตรวจสอบการเชื่อมต่ออินเทอร์เน็ต แล้วลองใหม่ หรือกด "รายการสถานี" ด้านล่าง</p></div>`;
    return;
  }
  map = L.map('map', { zoomControl: false, attributionControl: true, minZoom: 5, maxZoom: 19 }).setView([13.765, 100.56], 12);
  L.control.zoom({ position: 'bottomright', zoomInTitle: 'ซูมเข้า', zoomOutTitle: 'ซูมออก' }).addTo(map);
  // ไทล์ OSM ใช้ได้สำหรับต้นแบบ — ระบบจริงควรใช้ผู้ให้บริการแผนที่เชิงพาณิชย์ (Mapbox, MapTiler, Google Maps ฯลฯ)
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
  }).addTo(map);
  userMarker = L.marker([userLoc.lat, userLoc.lng], { icon: L.divIcon({ className: 'pin-wrap', html: '<div class="me-dot"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }), interactive: false, keyboard: false }).addTo(map);
  map.on('click', () => { $('#suggest').hidden = true; });
  drawMarkers();
}
function markerIcon(st) {
  const s = summary(st);
  const cls = s.avail > 0 ? 'ok' : (s.online > 0 ? 'busy' : 'off');
  return L.divIcon({
    className: 'pin-wrap',
    html: `<div class="pin ${cls} ${selectedStation === st.id ? 'sel' : ''}"><span>${s.fast ? ic('zap', 'fill') : 'AC'}</span><b>${s.avail}</b></div>`,
    iconSize: [38, 44], iconAnchor: [19, 44],
  });
}
function drawMarkers() {
  const list = filteredStations();
  $('#btnList').innerHTML = `${ic('list')} รายการสถานี (${list.length})`;
  if (!map) return;
  const ids = new Set(list.map(s => s.id));
  for (const [id, m] of Object.entries(markers)) if (!ids.has(id)) { map.removeLayer(m); delete markers[id]; }
  list.forEach(st => {
    const icon = markerIcon(st);
    if (markers[st.id]) markers[st.id].setIcon(icon);
    else markers[st.id] = L.marker([st.lat, st.lng], { icon, title: st.name, alt: st.name, riseOnHover: true }).addTo(map).on('click', () => focusStation(st.id, false));
  });
}
function focusStation(id, fly = true) {
  const st = stationById(id); if (!st) return;
  if (route.name !== 'map') go('map');
  const prev = selectedStation; selectedStation = id;
  if (prev && markers[prev]) markers[prev].setIcon(markerIcon(stationById(prev)));
  if (markers[id]) markers[id].setIcon(markerIcon(st));
  if (map && fly) map.flyTo([st.lat - 0.004, st.lng], Math.max(map.getZoom(), 15), { duration: .6 });
  openStationSheet(id);
}
function renderChips() {
  const chip = (act, on, label, val = '') => `<button class="chip ${on ? 'on' : ''}" data-act="${act}" data-v="${val}" aria-pressed="${on}">${label}</button>`;
  $('#chips').innerHTML = [
    chip('chipSpeed', filters.speed === 'all', 'ทั้งหมด', 'all'),
    chip('chipSpeed', filters.speed === 'fast', `${ic('zap')} ชาร์จเร็ว DC`, 'fast'),
    chip('chipSpeed', filters.speed === 'slow', `${ic('plug')} ชาร์จช้า AC`, 'slow'),
    chip('chipAvail', filters.availableOnly, `${ic('checkCircle')} ว่างตอนนี้`),
    chip('chipOpen', filters.openNow, `${ic('clock')} เปิดอยู่`),
    ...Object.keys(PLUGS).map(p => chip('chipPlug', filters.plugs.includes(p), p, p)),
  ].join('');
  const n = activeFilterCount();
  $('#btnFilter').innerHTML = ic('sliders') + (n ? `<span class="badge brand">${n}</span>` : '');
}
function applyFilters() { renderChips(); drawMarkers(); renderSuggest(); }

function renderSuggest() {
  const box = $('#suggest'), q = filters.q.trim();
  $('#qclear').hidden = !q;
  if (!q || document.activeElement !== $('#q')) { box.hidden = true; return; }
  const list = filteredStations().slice(0, 6);
  const provinces = [...new Set(STATIONS.map(s => s.province).concat(STATIONS.map(s => s.area)))].filter(p => norm(p).includes(norm(q))).slice(0, 2);
  box.innerHTML = provinces.map(p => `<button data-act="searchArea" data-v="${esc(p)}"><span class="s-ic">${ic('pin')}</span><span class="grow"><b>${esc(p)}</b><br><span class="muted tiny">แสดงสถานีทั้งหมดในพื้นที่นี้</span></span></button>`).join('')
    + list.map(st => { const s = summary(st); return `<button data-act="focusStation" data-id="${st.id}"><span class="s-ic">${ic('zap')}</span><span class="grow"><b>${esc(st.name)}</b><br><span class="muted tiny">${esc(st.area)}, ${esc(st.province)} · ${fmtKm(distanceTo(st))} · ว่าง ${s.avail}/${s.total}</span></span></button>`; }).join('')
    || `<div class="center muted small" style="padding:16px">ไม่พบสถานีที่ตรงกับ “${esc(q)}”</div>`;
  box.hidden = false;
}
function fitTo(list) {
  if (!map || !list.length) return;
  if (list.length === 1) map.flyTo([list[0].lat, list[0].lng], 15, { duration: .6 });
  else map.flyToBounds(L.latLngBounds(list.map(s => [s.lat, s.lng])), { padding: [60, 60], maxZoom: 15, duration: .6 });
}

/* ---------- Filter sheet ---------- */
function openFilters() {
  const f = JSON.parse(JSON.stringify(filters));
  const sh = openSheet('', { label: 'ตัวกรอง' });
  const paint = () => {
    const count = STATIONS.filter(s => matches(s, f)).length;
    sh.set(`${sheetHead('ตัวกรองการค้นหา')}
      <div class="lbl strong">ประเภทการชาร์จ</div>
      <div class="seg mt" role="radiogroup">${[['all', 'ทั้งหมด'], ['fast', '⚡ เร็ว DC'], ['slow', 'ช้า AC']].map(([v, t]) => `<button class="${f.speed === v ? 'on' : ''}" data-s="speed" data-v="${v}" role="radio" aria-checked="${f.speed === v}">${t}</button>`).join('')}</div>
      <p class="hint mt">ชาร์จเร็ว DC 50–180 kW (20→80% ใน ~30 นาที) · ชาร์จช้า AC 7–22 kW เหมาะกับการจอดนาน</p>
      <div class="lbl strong mt-lg">ประเภทหัวชาร์จ</div>
      <div class="opt-grid mt">${Object.entries(PLUGS).map(([k, p]) => `<button class="opt ${f.plugs.includes(k) ? 'on' : ''}" data-s="plug" data-v="${k}" aria-pressed="${f.plugs.includes(k)}"><span class="t">${k}</span><span class="s">${p.kind === 'DC' ? 'DC · ชาร์จเร็ว' : 'AC · ชาร์จปกติ'}</span></button>`).join('')}</div>
      ${me() ? `<button class="link-btn mt" data-s="myplug">เลือกเฉพาะหัวที่รถของฉันรองรับ (${esc(vehicleSpec().plug)})</button>` : ''}
      <div class="lbl strong mt-lg">สถานะ</div>
      <div class="list mt">
        <label class="switch-row"><span class="grow">ว่างตอนนี้เท่านั้น</span><span class="switch"><input type="checkbox" data-s="avail" ${f.availableOnly ? 'checked' : ''}><span></span></span></label>
        <label class="switch-row"><span class="grow">เปิดให้บริการอยู่</span><span class="switch"><input type="checkbox" data-s="open" ${f.openNow ? 'checked' : ''}><span></span></span></label>
      </div>
      <div class="lbl strong mt-lg">บริการเพิ่มเติม</div>
      <div class="chips flat wrap" style="flex-wrap:wrap">${Object.entries(AMENITIES).map(([k, a]) => `<button class="chip ${f.amenities.includes(k) ? 'on' : ''}" data-s="amen" data-v="${k}">${a.e} ${a.label}</button>`).join('')}</div>
      <div class="sheet-foot btn-row"><button class="btn" data-s="reset">ล้างทั้งหมด</button><button class="btn primary" data-s="apply">แสดง ${count} สถานี</button></div>`);
  };
  paint();
  const toggle = (arr, v) => { const i = arr.indexOf(v); i < 0 ? arr.push(v) : arr.splice(i, 1); };
  sh.body.addEventListener('click', e => {
    const b = e.target.closest('[data-s]'); if (!b || b.tagName === 'INPUT') return;
    const k = b.dataset.s, v = b.dataset.v;
    if (k === 'speed') f.speed = v;
    else if (k === 'plug') toggle(f.plugs, v);
    else if (k === 'amen') toggle(f.amenities, v);
    else if (k === 'myplug') f.plugs = [vehicleSpec().plug, 'Type 2'];
    else if (k === 'reset') { Object.assign(f, { speed: 'all', plugs: [], availableOnly: false, openNow: false, amenities: [] }); }
    else if (k === 'apply') { Object.assign(filters, f, { q: filters.q }); applyFilters(); closeSheet(sh); fitTo(filteredStations()); return; }
    paint();
  });
  sh.body.addEventListener('change', e => {
    if (e.target.dataset.s === 'avail') f.availableOnly = e.target.checked;
    if (e.target.dataset.s === 'open') f.openNow = e.target.checked;
    paint();
  });
}

/* ---------- Station list sheet ---------- */
function openList() {
  const list = filteredStations();
  openSheet(`${sheetHead('สถานีชาร์จใกล้คุณ', `พบ ${list.length} สถานี · เรียงตามระยะทาง`)}
    ${list.length ? list.map(stationRow).join('') : `<div class="empty"><div class="empty-ic">${ic('search', 'lg')}</div><h2>ไม่พบสถานี</h2><p>ลองลดตัวกรองหรือเปลี่ยนคำค้นหา</p><button class="btn soft" data-act="resetFilters">ล้างตัวกรอง</button></div>`}`, { label: 'รายการสถานี' });
}
function stationRow(st) {
  const s = summary(st), o = openInfo(st);
  return `<button class="st-card" data-act="focusStation" data-id="${st.id}">
    <div class="st-logo" style="${s.avail ? '' : `background:${s.online ? 'var(--accent)' : '#6b7682'}`}">${ic('zap', 'fill')}</div>
    <div class="grow">
      <div class="strong ellipsis">${esc(st.name)}</div>
      <div class="small muted">${fmtKm(distanceTo(st))} · ${esc(st.area)}, ${esc(st.province)}</div>
      <div class="row wrap mt" style="margin-top:6px;gap:6px">${s.avail ? `<span class="pill ok">ว่าง ${s.avail}/${s.total}</span>` : s.online ? `<span class="pill warn">เต็ม ${s.total}/${s.total}</span>` : '<span class="pill">ปิดปรับปรุง</span>'}
        <span class="pill">${s.fast ? '⚡ สูงสุด ' + s.maxPower + ' kW' : 'AC ' + s.maxPower + ' kW'}</span>
        ${o.open ? '' : '<span class="pill danger">ปิดอยู่</span>'}</div>
    </div>${ic('chevR', 'li-chev')}</button>`;
}

/* ---------- Station detail sheet ---------- */
let stationSheet = null;
function openStationSheet(id) {
  if (stationSheet) closeSheet(stationSheet);
  const sh = openSheet('', { label: 'รายละเอียดสถานี', onClose: () => {
    if (stationSheet === sh) stationSheet = null;
    if (selectedStation === id) { selectedStation = null; if (markers[id]) markers[id].setIcon(markerIcon(stationById(id))); }
  } });
  sh.stationId = id; stationSheet = sh;
  paintStationSheet();
}
function paintStationSheet() {
  if (!stationSheet) return;
  const st = stationById(stationSheet.stationId), s = summary(st), o = openInfo(st);
  const myPlug = me() ? vehicleSpec().plug : null;
  stationSheet.set(`
    <div class="sheet-head">
      <div class="st-logo"><img src="assets/flashpoint-mark.jpg" alt=""></div>
      <div class="grow">
        <h2>${esc(st.name)}</h2>
        <div class="st-meta">
          <span>${ic('star', 'sm')} ${st.rating} (${st.reviews.toLocaleString('th-TH')})</span>
          <span>${ic('pin', 'sm')} ${fmtKm(distanceTo(st))}</span>
          <span style="color:${o.open ? 'var(--brand)' : 'var(--danger)'}">${ic('clock', 'sm')} ${o.text}</span>
        </div>
      </div>
      <button class="icon-btn" data-act="closeSheet" aria-label="ปิด">${ic('x')}</button>
    </div>
    <div class="card tight">
      <div class="row between"><div><span class="strong" style="font-size:18px">ว่าง ${s.avail}</span><span class="muted"> / ${s.total} หัวชาร์จ</span></div>
        <span class="tiny muted">อัปเดตแบบเรียลไทม์</span></div>
      <div class="avail-bar">${s.statuses.map(x => `<i class="${x}"></i>`).join('')}</div>
    </div>
    <div class="btn-row mt">
      <button class="btn primary" data-act="book" data-id="${st.id}" ${s.online ? '' : 'disabled'}>${ic('calendar')} จองล่วงหน้า</button>
      <button class="btn soft" data-act="startCharge" data-id="${st.id}" ${s.avail ? '' : 'disabled'}>${ic('zap')} เริ่มชาร์จ</button>
    </div>
    <a class="btn block mt" href="https://www.google.com/maps/dir/?api=1&destination=${st.lat},${st.lng}" target="_blank" rel="noopener">${ic('nav')} นำทางไปสถานี</a>

    <div class="section-title">หัวชาร์จ</div>
    <div class="card tight">${st.connectors.map(c => {
      const cs = connStatus(c);
      const compat = !myPlug || c.type === myPlug || c.type === 'Type 2';
      return `<div class="conn">
        <div class="plug-ic ${c.kind === 'DC' ? 'dc' : ''}">${c.kind === 'DC' ? ic('zap', 'sm') : ic('plug', 'sm')}<span>${c.kind}</span></div>
        <div class="grow"><div class="strong">หัว ${c.no} · ${esc(c.type)}</div>
          <div class="small muted">${c.power} kW · ${baht(c.price)}/kWh${compat ? '' : ' · <span style="color:var(--warn)">ไม่ตรงกับรถคุณ</span>'}</div></div>
        ${statusPill(cs)}</div>`;
    }).join('')}</div>

    <div class="section-title">บริการเพิ่มเติม</div>
    <div class="amen-grid">${st.amenities.map(a => `<div class="amen"><span class="e" aria-hidden="true">${AMENITIES[a].e}</span>${AMENITIES[a].label}</div>`).join('')}</div>

    <div class="section-title">ข้อมูลสถานี</div>
    <div class="card tight">
      <div class="kv"><span class="k">ที่อยู่</span><span class="v">${esc(st.address)}</span></div>
      <div class="kv"><span class="k">เวลาทำการ</span><span class="v">${st.hours ? `${st.hours[0]}–${st.hours[1]} น.` : '24 ชั่วโมง'}</span></div>
      <div class="kv"><span class="k">ค่าที่จอดรถ</span><span class="v">${esc(st.parking)}</span></div>
      <div class="kv"><span class="k">ราคาเริ่มต้น</span><span class="v">${baht(s.minPrice)}/kWh</span></div>
      <div class="kv"><span class="k">การชำระเงิน</span><span class="v">ผ่านแอป · บัตร · พร้อมเพย์ · e-Wallet</span></div>
    </div>
    <button class="btn block mt ghost-danger" data-act="go" data-to="report/${st.id}">${ic('flag')} รายงานปัญหาที่สถานีนี้</button>`);
}

function locate() {
  const done = (lat, lng, msg) => {
    userLoc = { lat, lng };
    userMarker?.setLatLng([lat, lng]);
    map?.flyTo([lat, lng], 13, { duration: .6 });
    drawMarkers(); if (msg) toast(msg);
  };
  if (!navigator.geolocation) return done(userLoc.lat, userLoc.lng, 'อุปกรณ์ไม่รองรับการระบุตำแหน่ง ใช้ตำแหน่งเริ่มต้นแทน');
  toast('กำลังค้นหาตำแหน่งของคุณ…', 'info', 'locate');
  navigator.geolocation.getCurrentPosition(
    p => done(p.coords.latitude, p.coords.longitude, 'แสดงสถานีใกล้ตำแหน่งของคุณ'),
    () => done(13.7466, 100.5393, 'ไม่ได้รับสิทธิ์เข้าถึงตำแหน่ง — ใช้ตำแหน่งเริ่มต้น (สยาม)'),
    { enableHighAccuracy: true, timeout: 8000 });
}

/* =========================================================
   Booking
   ========================================================= */
const SLOT = 30 * MIN;
function takenByOthers(connId, slotStart) {
  // จำลองการจองของผู้ใช้อื่น (deterministic) – ในระบบจริงมาจาก API
  const k = `${connId}|${Math.floor(slotStart / SLOT)}`;
  let h = 7; for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % 5 === 0;
}
function conflictFor({ connectorId, start, duration, ignoreId, userId }) {
  const end = start + duration * MIN;
  for (let t = start; t < end; t += SLOT) if (takenByOthers(connectorId, t)) return 'ช่วงเวลานี้มีผู้ใช้อื่นจองหัวชาร์จนี้แล้ว';
  for (const b of db.bookings) {
    if (b.id === ignoreId || b.status !== 'upcoming') continue;
    const bEnd = b.start + b.duration * MIN;
    if (start < bEnd && b.start < end) {
      if (b.connectorId === connectorId) return 'ช่วงเวลานี้หัวชาร์จถูกจองแล้ว';
      if (b.userId === userId) return 'คุณมีการจองอื่นที่เวลาทับซ้อนกันอยู่';
    }
  }
  return null;
}
function stationSlots(st, dayStart) {
  const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const [o, c] = st.hours ? st.hours.map(toMin) : [0, 24 * 60];
  const earliest = Date.now() + 15 * MIN;
  const out = [];
  for (let m = o; m + 30 <= c; m += 30) { const t = dayStart + m * MIN; if (t >= earliest) out.push(t); }
  return out;
}

function openBooking(stationId, bookingId = null) {
  const user = me();
  if (!user) { requireLogin(() => openBooking(stationId, bookingId)); return; }
  const editing = bookingId ? db.bookings.find(b => b.id === bookingId) : null;
  const st = stationById(editing ? editing.stationId : stationId);
  const veh = vehicleSpec();
  const usable = st.connectors.filter(c => db.connectorStatus[c.id] !== 'offline');
  const pickDefault = () => (usable.find(c => c.type === veh.plug) || usable.find(c => c.type === 'Type 2') || usable[0])?.id;
  const state = {
    connectorId: editing?.connectorId || pickDefault(),
    day: startOfDay(editing?.start || Date.now()),
    start: editing?.start || null,
    duration: editing?.duration || 60,
    error: '',
  };
  const sh = openSheet('', { label: 'จองสถานีชาร์จ' });
  const days = Array.from({ length: 7 }, (_, i) => startOfDay(Date.now() + i * DAY));
  if (!editing && !stationSlots(st, state.day).length) state.day = days.find(d => stationSlots(st, d).length) || state.day;

  const paint = () => {
    const conn = connById(state.connectorId);
    const slots = stationSlots(st, state.day);
    if (state.start && !slots.includes(state.start)) state.start = null;
    const slotOk = t => !conflictFor({ connectorId: state.connectorId, start: t, duration: 30, ignoreId: editing?.id, userId: user.id });
    if (!state.start) state.start = slots.find(slotOk) || null;
    const err = state.start ? conflictFor({ connectorId: state.connectorId, start: state.start, duration: state.duration, ignoreId: editing?.id, userId: user.id }) : 'ไม่มีช่วงเวลาว่างในวันนี้';
    const maxP = conn ? Math.min(conn.power, conn.kind === 'DC' ? veh.maxDC : veh.maxAC) : 0;
    const estKwh = r2(Math.min(maxP * state.duration / 60 * 0.9, veh.battery * 0.7));
    const estCost = r2(estKwh * (conn?.price || 0));
    sh.set(`${sheetHead(editing ? 'แก้ไขการจอง' : 'จองสถานีชาร์จ', esc(st.name))}
      <div class="lbl strong">เลือกหัวชาร์จ</div>
      <div class="opt-grid mt">${st.connectors.map(c => {
        const off = db.connectorStatus[c.id] === 'offline';
        const compat = c.type === veh.plug || c.type === 'Type 2';
        return `<button class="opt ${state.connectorId === c.id ? 'on' : ''}" data-s="conn" data-v="${c.id}" ${off ? 'disabled' : ''}>
          <span class="t">หัว ${c.no} · ${c.type}</span><span class="s">${c.power} kW · ${baht(c.price)}/kWh</span>
          <span class="s" style="color:${off ? 'var(--muted)' : compat ? 'var(--brand)' : 'var(--warn)'}">${off ? 'ปิดปรับปรุง' : compat ? '✓ รองรับรถของคุณ' : '⚠ อาจไม่รองรับ'}</span></button>`;
      }).join('')}</div>
      <div class="lbl strong mt-lg">วันที่</div>
      <div class="date-chips mt">${days.map((d, i) => `<button class="date-chip ${state.day === d ? 'on' : ''}" data-s="day" data-v="${d}"><span>${i === 0 ? 'วันนี้' : i === 1 ? 'พรุ่งนี้' : new Date(d).toLocaleDateString('th-TH', { weekday: 'short' })}</span><b>${new Date(d).getDate()}</b><span>${new Date(d).toLocaleDateString('th-TH', { month: 'short' })}</span></button>`).join('')}</div>
      <div class="lbl strong mt-lg">เวลาเริ่ม</div>
      ${slots.length ? `<div class="slot-grid mt">${slots.map(t => `<button class="slot ${state.start === t ? 'on' : ''}" data-s="slot" data-v="${t}" ${slotOk(t) ? '' : 'disabled aria-label="เต็ม"'}>${fmtTime(t)}</button>`).join('')}</div>`
        : `<p class="muted small mt">สถานีปิดหรือไม่มีช่วงเวลาเหลือในวันนี้ ลองเลือกวันอื่น</p>`}
      <div class="lbl strong mt-lg">ระยะเวลา</div>
      <div class="seg mt">${[30, 60, 90, 120].map(m => `<button class="${state.duration === m ? 'on' : ''}" data-s="dur" data-v="${m}">${m < 60 ? m + ' นาที' : m / 60 + ' ชม.'}</button>`).join('')}</div>
      <div class="card tight mt-lg">
        <div class="kv"><span class="k">ช่วงเวลา</span><span class="v">${state.start ? `${fmtDay(state.start)} · ${fmtTime(state.start)}–${fmtTime(state.start + state.duration * MIN)}` : '-'}</span></div>
        <div class="kv"><span class="k">พลังงานโดยประมาณ</span><span class="v">~${estKwh} kWh (${esc(veh.model)})</span></div>
        <div class="kv"><span class="k">ค่าชาร์จโดยประมาณ</span><span class="v">~${baht(estCost)}</span></div>
        <div class="kv total"><span class="k">${editing ? 'ค่าใช้จ่ายเพิ่มเติม' : 'ชำระตอนนี้ (มัดจำ)'}</span><span class="v">${editing ? baht(0) : baht(DEPOSIT)}</span></div>
      </div>
      <p class="hint mt">• ค่ามัดจำ ${DEPOSIT} บาทจะหักออกจากค่าชาร์จจริง • กันหัวชาร์จให้ ${GRACE_MIN} นาทีหลังเวลาเริ่ม • ยกเลิกก่อน ${FREE_CANCEL_MIN} นาที คืนมัดจำเต็มจำนวน</p>
      ${err && state.start ? `<div class="form-err mt">${esc(err)}</div>` : ''}
      <div class="sheet-foot"><button class="btn primary block" data-s="confirm" ${err ? 'disabled' : ''}>${editing ? 'บันทึกการเปลี่ยนแปลง' : `ยืนยันและชำระมัดจำ ${baht(DEPOSIT)}`}</button></div>`);
  };
  paint();
  sh.body.addEventListener('click', async e => {
    const b = e.target.closest('[data-s]'); if (!b || b.disabled) return;
    const k = b.dataset.s, v = b.dataset.v;
    if (k === 'conn') state.connectorId = v;
    else if (k === 'day') { state.day = +v; state.start = null; }
    else if (k === 'slot') state.start = +v;
    else if (k === 'dur') state.duration = +v;
    else if (k === 'confirm') {
      const err = conflictFor({ connectorId: state.connectorId, start: state.start, duration: state.duration, ignoreId: editing?.id, userId: user.id });
      if (err) { toast(esc(err), 'danger'); return; }
      if (editing) {
        Object.assign(editing, { connectorId: state.connectorId, start: state.start, duration: state.duration, updatedAt: Date.now(), reminded: false });
        save(); closeSheet(sh);
        notify(user.id, { type: 'ok', title: 'แก้ไขการจองแล้ว', body: `${st.name} · ${fmtDay(state.start)} ${fmtTime(state.start)} น.`, icon: 'calendar' });
        render(); return;
      }
      const res = await openPay({ amount: DEPOSIT, title: 'ชำระค่ามัดจำการจอง', desc: `${st.name} · ${fmtDay(state.start)} ${fmtTime(state.start)} น.` });
      if (!res.ok) return;
      const bk = { id: uid('bk'), userId: user.id, stationId: st.id, connectorId: state.connectorId, start: state.start, duration: state.duration, status: 'upcoming', deposit: DEPOSIT, depositPaid: true, createdAt: Date.now(), updatedAt: Date.now(), reminded: false };
      db.bookings.push(bk);
      db.payments.push({ id: uid('pay'), userId: user.id, kind: 'deposit', amount: DEPOSIT, status: 'paid', methodId: res.methodId, desc: `มัดจำการจอง · ${st.name}`, refId: bk.id, createdAt: Date.now(), paidAt: Date.now() });
      save(); closeAllSheets();
      notify(user.id, { type: 'ok', title: 'จองสำเร็จ ✅', body: `${st.name} หัว ${connById(bk.connectorId).no} · ${fmtDay(bk.start)} ${fmtTime(bk.start)} น.`, icon: 'calendar' });
      drawMarkers(); go('bookings');
      return;
    }
    paint();
  });
}

async function cancelBooking(id) {
  const b = db.bookings.find(x => x.id === id); if (!b) return;
  const st = stationById(b.stationId);
  const refundable = b.start - Date.now() >= FREE_CANCEL_MIN * MIN;
  const ok = await confirmDialog({
    title: 'ยกเลิกการจองนี้?',
    body: `${esc(st.name)}<br>${fmtDay(b.start)} · ${fmtTime(b.start)} น.<br><br>${refundable ? `คุณจะได้รับค่ามัดจำ <b>${baht(b.deposit)}</b> คืนไปยังช่องทางที่ชำระ ภายใน 3–7 วันทำการ` : `<span style="color:var(--danger)">ยกเลิกน้อยกว่า ${FREE_CANCEL_MIN} นาทีก่อนเวลาเริ่ม ค่ามัดจำ ${baht(b.deposit)} จะไม่ได้รับคืน</span>`}`,
    ok: 'ยกเลิกการจอง', cancel: 'เก็บการจองไว้', danger: true,
  });
  if (!ok) return;
  b.status = 'cancelled'; b.updatedAt = Date.now();
  const dep = db.payments.find(p => p.refId === b.id && p.kind === 'deposit');
  if (refundable && b.depositPaid) {
    b.refunded = true;
    if (dep) dep.status = 'refunded';
    creditIfWallet(b.userId, dep?.methodId, b.deposit);
    db.payments.push({ id: uid('pay'), userId: b.userId, kind: 'refund', amount: b.deposit, status: 'paid', methodId: dep?.methodId, desc: `คืนเงินมัดจำ · ${st.name}`, refId: b.id, createdAt: Date.now(), paidAt: Date.now() });
  }
  save();
  notify(b.userId, { type: 'info', title: 'ยกเลิกการจองแล้ว', body: refundable ? `คืนเงินมัดจำ ${baht(b.deposit)} แล้ว` : 'ค่ามัดจำไม่ได้รับคืนตามเงื่อนไข', icon: 'calendar' });
  drawMarkers(); render();
}

/* =========================================================
   Payment
   ========================================================= */
const BRAND_CLS = { Visa: 'visa', Mastercard: 'mastercard', JCB: 'jcb', Amex: 'amex', UnionPay: 'unionpay' };
function methodLogo(m) {
  if (m.kind === 'wallet') return '<span class="pm-logo wallet">FP</span>';
  if (m.kind === 'card') return `<span class="pm-logo ${BRAND_CLS[m.brand] || 'card'}">${esc(m.brand === 'Mastercard' ? 'MC' : m.brand || 'CARD').toUpperCase()}</span>`;
  if (m.kind === 'promptpay') return '<span class="pm-logo promptpay">PP</span>';
  if (m.kind === 'truemoney') return '<span class="pm-logo truemoney">TMW</span>';
  return '<span class="pm-logo mobilebank">BANK</span>';
}
function methodName(m) {
  if (!m) return 'ไม่ระบุ';
  if (m.kind === 'wallet') return 'Flashpoint Wallet';
  if (m.kind === 'card') return `${m.brand} •••• ${m.last4}`;
  if (m.kind === 'promptpay') return `พร้อมเพย์ •••• ${m.last4}`;
  if (m.kind === 'truemoney') return `TrueMoney Wallet •••• ${m.last4}`;
  return `Mobile Banking · ${m.bank || ''}`;
}
function detectBrand(n) {
  if (/^4/.test(n)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(n)) return 'Mastercard';
  if (/^3[47]/.test(n)) return 'Amex';
  if (/^35/.test(n)) return 'JCB';
  if (/^62/.test(n)) return 'UnionPay';
  return '';
}
function luhn(num) { let sum = 0, alt = false; for (let i = num.length - 1; i >= 0; i--) { let n = +num[i]; if (alt) { n *= 2; if (n > 9) n -= 9; } sum += n; alt = !alt; } return sum % 10 === 0; }

/** เปิดหน้าชำระเงิน → Promise<{ok, methodId}> */
function openPay({ amount, title = 'ชำระเงิน', desc = '', allowWallet = true }) {
  return new Promise(resolve => {
    let settled = false, step = 'choose';
    const finish = r => { if (!settled) { settled = true; resolve(r); } };
    const sh = openSheet('', { label: title, onClose: () => finish({ ok: false }) });
    const bal = () => r2(me()?.wallet || 0);
    let sel = allowWallet && bal() >= amount ? WALLET_ID : (defaultMethod(db.currentUserId)?.id || null);
    const paint = () => {
      const methods = [...(allowWallet ? [walletMethod()] : []), ...myMethods()];
      const okM = x => x.kind !== 'wallet' || bal() >= amount;
      if (sel && !okM(methods.find(x => x.id === sel) || {})) sel = null;
      if (!methods.find(m => m.id === sel)) sel = methods.find(okM)?.id || null;
      const m = methods.find(x => x.id === sel);
      if (step === 'choose') sh.set(`${sheetHead(title, esc(desc))}
        <div class="center" style="padding:8px 0 16px"><div class="muted small">ยอดชำระ</div><div class="num" style="font-size:34px;font-weight:700">${baht(amount)}</div></div>
        <div class="lbl strong">เลือกช่องทางชำระเงิน</div>
        <div class="mt">${methods.map(x => `<button class="pm-card ${x.id === sel ? 'on' : ''}" data-s="sel" data-v="${x.id}" role="radio" aria-checked="${x.id === sel}" ${okM(x) ? '' : 'disabled'}>${methodLogo(x)}<span class="grow"><span class="strong">${esc(methodName(x))}</span>${x.kind === 'wallet' ? `<br><span class="tiny ${okM(x) ? 'muted' : ''}" style="${okM(x) ? '' : 'color:var(--danger)'}">คงเหลือ ${baht(bal())}${okM(x) ? '' : ' · ยอดไม่พอ'}</span>` : x.isDefault ? '<br><span class="tiny muted">ค่าเริ่มต้น</span>' : ''}</span>${x.id === sel ? ic('checkCircle') : ''}</button>`).join('')}</div>
        <button class="btn block mt" data-s="add">${ic('plus')} เพิ่มช่องทางชำระเงิน</button>
        <div class="secure-note">${ic('shield')}<span>ชำระผ่านการเชื่อมต่อที่เข้ารหัส (TLS) ข้อมูลบัตรถูกแปลงเป็นโทเคนโดยผู้ให้บริการชำระเงินมาตรฐาน PCI DSS และยืนยันตัวตนด้วย 3‑D Secure / OTP</span></div>
        <div class="sheet-foot"><button class="btn primary block" data-s="pay" ${m ? '' : 'disabled'}>ชำระ ${baht(amount)}</button></div>`);
      else if (step === 'qr') sh.set(`${sheetHead('สแกนเพื่อชำระด้วยพร้อมเพย์')}
        <div class="center"><div class="qr">${fakeQr()}</div><div class="num strong" style="font-size:22px">${baht(amount)}</div><p class="muted small mt">เปิดแอปธนาคารแล้วสแกน QR ภายใน 10 นาที</p></div>
        <div class="sheet-foot btn-row"><button class="btn" data-s="back">ย้อนกลับ</button><button class="btn primary" data-s="qrpaid">จำลอง: ชำระแล้ว</button></div>`);
      else if (step === 'processing') sh.set(`<div class="center" style="padding:30px 0"><div class="spinner"></div><h2>กำลังดำเนินการชำระเงิน…</h2><p class="muted small mt">กรุณาอย่าปิดหน้านี้</p></div>`);
      else if (step === 'done') sh.set(`<div class="center" style="padding:20px 0"><div class="success-ic">${ic('check')}</div><h2>ชำระเงินสำเร็จ</h2><p class="muted mt">${baht(amount)} · ${esc(methodName(m))}</p></div>`);
    };
    paint();
    const process = async () => {
      step = 'processing'; paint(); await sleep(1300);
      step = 'done'; paint(); await sleep(900);
      if (sel === WALLET_ID) { const u = me(); u.wallet = r2((u.wallet || 0) - amount); save(); }
      finish({ ok: true, methodId: sel }); closeSheet(sh);
    };
    sh.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-s]'); if (!b || b.disabled) return;
      const k = b.dataset.s;
      if (k === 'sel') { sel = b.dataset.v; paint(); }
      else if (k === 'add') { const m = await openAddMethod(); if (m) sel = m.id; paint(); }
      else if (k === 'pay') { const m = db.methods.find(x => x.id === sel); if (m?.kind === 'promptpay') { step = 'qr'; paint(); } else process(); }
      else if (k === 'back') { step = 'choose'; paint(); }
      else if (k === 'qrpaid') process();
    });
  });
}
function fakeQr() {
  // QR ตัวอย่างสำหรับการแสดงผลเท่านั้น (ไม่ใช่ QR พร้อมเพย์จริง)
  const n = 21, cells = []; let seedN = 1234567;
  const rnd = () => (seedN = (seedN * 16807) % 2147483647) / 2147483647;
  const inFinder = (x, y) => [[0, 0], [n - 7, 0], [0, n - 7]].find(([fx, fy]) => x >= fx && x < fx + 7 && y >= fy && y < fy + 7);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const f = inFinder(x, y);
    let on;
    if (f) { const dx = x - f[0], dy = y - f[1]; on = dx === 0 || dy === 0 || dx === 6 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4); }
    else on = rnd() > .52;
    if (on) cells.push(`<rect x="${x}" y="${y}" width="1" height="1"/>`);
  }
  return `<svg viewBox="0 0 ${n} ${n}" width="100%" height="100%" shape-rendering="crispEdges" fill="#111">${cells.join('')}</svg>`;
}

function openAddMethod() {
  return new Promise(resolve => {
    let settled = false, tab = 'card';
    const finish = v => { if (!settled) { settled = true; resolve(v); } };
    const sh = openSheet('', { label: 'เพิ่มช่องทางชำระเงิน', onClose: () => finish(null) });
    const paint = () => {
      sh.set(`${sheetHead('เพิ่มช่องทางชำระเงิน')}
        <div class="seg">${[['card', 'บัตร'], ['promptpay', 'พร้อมเพย์'], ['truemoney', 'TrueMoney'], ['mobilebank', 'ธนาคาร']].map(([k, t]) => `<button class="${tab === k ? 'on' : ''}" data-s="tab" data-v="${k}">${t}</button>`).join('')}</div>
        <form class="mt-lg" data-local="pm" novalidate>
          ${tab === 'card' ? `
            <div class="field"><label for="cn">หมายเลขบัตร</label><input class="input num" id="cn" name="number" inputmode="numeric" autocomplete="cc-number" placeholder="0000 0000 0000 0000" maxlength="23" required><span class="hint" id="brandHint">รองรับ Visa, Mastercard, JCB, UnionPay, Amex</span></div>
            <div class="field"><label for="ch">ชื่อบนบัตร</label><input class="input" id="ch" name="holder" autocomplete="cc-name" placeholder="SOMCHAI JAIDEE" required></div>
            <div class="two-col mt">
              <div class="field"><label for="ce">วันหมดอายุ</label><input class="input num" id="ce" name="exp" inputmode="numeric" autocomplete="cc-exp" placeholder="MM/YY" maxlength="5" required></div>
              <div class="field"><label for="cv">CVV</label><input class="input num" id="cv" name="cvv" inputmode="numeric" autocomplete="cc-csc" placeholder="•••" maxlength="4" required></div>
            </div>` : tab === 'mobilebank' ? `
            <div class="field"><label for="bk">ธนาคาร</label><select class="input" id="bk" name="bank">${['กสิกรไทย', 'ไทยพาณิชย์', 'กรุงเทพ', 'กรุงไทย', 'กรุงศรีอยุธยา', 'ทหารไทยธนชาต'].map(b => `<option>${b}</option>`).join('')}</select>
              <span class="hint">ระบบจะพาไปยืนยันการชำระในแอปธนาคารทุกครั้ง</span></div>` : `
            <div class="field"><label for="ph">${tab === 'promptpay' ? 'เบอร์โทรศัพท์หรือเลขประจำตัวผู้เสียภาษีที่ผูกพร้อมเพย์' : 'เบอร์โทรศัพท์ที่ผูก TrueMoney Wallet'}</label><input class="input num" id="ph" name="phone" inputmode="numeric" placeholder="08X-XXX-XXXX" required></div>`}
          <label class="check mt"><input type="checkbox" name="def"> ตั้งเป็นช่องทางชำระเงินหลัก</label>
          <div class="form-err mt" hidden></div>
          <div class="secure-note">${ic('shield')}<span>ต้นแบบนี้จำลองการ tokenize: เก็บเฉพาะยี่ห้อและเลข 4 หลักท้าย ไม่เก็บเลขบัตรเต็มหรือ CVV — ระบบจริงต้องส่งข้อมูลบัตรตรงไปยัง Payment Gateway (เช่น Omise, 2C2P, Stripe) เท่านั้น</span></div>
          <div class="sheet-foot"><button class="btn primary block" type="submit">บันทึก</button></div>
        </form>`);
      const num = $('#cn', sh.body), exp = $('#ce', sh.body);
      num?.addEventListener('input', () => {
        const d = num.value.replace(/\D/g, '').slice(0, 19);
        num.value = d.replace(/(.{4})/g, '$1 ').trim();
        const br = detectBrand(d); $('#brandHint', sh.body).textContent = br ? `ตรวจพบ: ${br}` : 'รองรับ Visa, Mastercard, JCB, UnionPay, Amex';
      });
      exp?.addEventListener('input', () => { const d = exp.value.replace(/\D/g, '').slice(0, 4); exp.value = d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d; });
    };
    paint();
    sh.body.addEventListener('click', e => { const b = e.target.closest('[data-s="tab"]'); if (b) { tab = b.dataset.v; paint(); } });
    sh.body.addEventListener('submit', e => {
      e.preventDefault();
      const f = e.target, fd = new FormData(f), errBox = $('.form-err', f);
      const fail = (msg, field) => { errBox.textContent = msg; errBox.hidden = false; $$('[aria-invalid]', f).forEach(x => x.removeAttribute('aria-invalid')); if (field) { const el = f.elements[field]; el.setAttribute('aria-invalid', 'true'); el.focus(); } };
      const userId = db.currentUserId;
      let m = { id: uid('pm'), userId, kind: tab, isDefault: !!fd.get('def') || !db.methods.some(x => x.userId === userId), createdAt: Date.now() };
      if (tab === 'card') {
        const n = String(fd.get('number')).replace(/\D/g, '');
        const brand = detectBrand(n);
        if (n.length < 13 || !luhn(n) || !brand) return fail('หมายเลขบัตรไม่ถูกต้อง', 'number');
        if (!String(fd.get('holder')).trim()) return fail('กรุณากรอกชื่อบนบัตร', 'holder');
        const [mm, yy] = String(fd.get('exp')).split('/').map(Number);
        const expEnd = new Date(2000 + (yy || 0), mm || 0, 1).getTime();
        if (!mm || mm > 12 || !yy || expEnd <= Date.now()) return fail('วันหมดอายุไม่ถูกต้องหรือบัตรหมดอายุแล้ว', 'exp');
        if (!/^\d{3,4}$/.test(String(fd.get('cvv')))) return fail('CVV ต้องเป็นตัวเลข 3–4 หลัก', 'cvv');
        Object.assign(m, { brand, last4: n.slice(-4), exp: fd.get('exp'), holder: String(fd.get('holder')).toUpperCase().trim() });
      } else if (tab === 'mobilebank') {
        Object.assign(m, { bank: fd.get('bank'), last4: '' });
      } else {
        const p = String(fd.get('phone')).replace(/\D/g, '');
        if (!(p.length === 10 || p.length === 13)) return fail('กรุณากรอกเบอร์โทรศัพท์ 10 หลัก (หรือเลขผู้เสียภาษี 13 หลัก)', 'phone');
        Object.assign(m, { last4: p.slice(-4) });
      }
      if (m.isDefault) db.methods.forEach(x => { if (x.userId === userId) x.isDefault = false; });
      db.methods.push(m); save();
      toast(`เพิ่ม ${esc(methodName(m))} แล้ว`, 'ok', 'card');
      finish(m); closeSheet(sh);
      if (route.name === 'wallet') render();
    });
  });
}

async function payPending(paymentId) {
  const p = db.payments.find(x => x.id === paymentId); if (!p) return;
  const res = await openPay({ amount: p.amount, title: 'ชำระยอดค้าง', desc: p.desc });
  if (!res.ok) return;
  Object.assign(p, { status: 'paid', methodId: res.methodId, paidAt: Date.now(), note: '' });
  save();
  notify(p.userId, { type: 'ok', title: 'ชำระยอดค้างสำเร็จ', body: `${p.desc} · ${baht(p.amount)}`, icon: 'wallet' });
  render();
}

/* =========================================================
   Charging (จำลองการสื่อสารกับเครื่องชาร์จแบบเรียลไทม์)
   ========================================================= */
const FAULTS = ['ตรวจพบความร้อนสูงผิดปกติที่หัวชาร์จ', 'การสื่อสารระหว่างรถกับเครื่องชาร์จขัดข้อง', 'แรงดันไฟฟ้าขาเข้าไม่เสถียร', 'หัวชาร์จหลุดออกจากช่องชาร์จของรถ'];

function openStartCharge(stationId, bookingId = null, preConnId = null) {
  const user = me();
  if (!user) { requireLogin(() => openStartCharge(stationId, bookingId, preConnId)); return; }
  if (activeSession()) { toast('คุณมีการชาร์จที่กำลังดำเนินอยู่แล้ว', 'warn'); go('charging'); return; }
  const booking = bookingId ? db.bookings.find(b => b.id === bookingId) : null;
  const st = stationById(booking ? booking.stationId : stationId);
  const veh = vehicleSpec();
  const usable = c => booking ? c.id === booking.connectorId : connStatus(c) === 'available';
  const state = {
    connectorId: booking?.connectorId || (preConnId && usable(connById(preConnId)) ? preConnId : null) || (st.connectors.find(c => usable(c) && c.type === veh.plug) || st.connectors.find(usable))?.id,
    target: settings().target,
  };
  const sh = openSheet('', { label: 'เริ่มชาร์จ' });
  const paint = () => {
    const c = connById(state.connectorId), pm = defaultMethod(user.id);
    const compat = c && (c.type === veh.plug || c.type === 'Type 2');
    sh.set(`${sheetHead('เริ่มชาร์จ', esc(st.name))}
      ${booking ? `<div class="status-banner ok">${ic('calendar')}<span>เช็คอินการจอง ${fmtTime(booking.start)} น. · ค่ามัดจำ ${baht(booking.deposit)} จะหักจากค่าชาร์จ</span></div>` : ''}
      <div class="lbl strong mt">หัวชาร์จ</div>
      <div class="opt-grid mt">${st.connectors.map(x => { const cs = booking ? (x.id === booking.connectorId ? 'available' : 'notBooked') : connStatus(x); return `<button class="opt ${state.connectorId === x.id ? 'on' : ''}" data-s="conn" data-v="${x.id}" ${usable(x) ? '' : 'disabled'}><span class="t">หัว ${x.no} · ${x.type}</span><span class="s">${x.power} kW · ${baht(x.price)}/kWh</span><span class="s">${STATUS_TXT[cs][0]}</span></button>`; }).join('')}</div>
      ${c && !compat ? `<div class="form-err mt">หัว ${esc(c.type)} อาจไม่รองรับ ${esc(veh.model)} (${esc(veh.plug)}) — ตรวจสอบก่อนเสียบ</div>` : ''}
      <div class="lbl strong mt-lg row between"><span>ชาร์จถึงระดับ</span><span class="num">${state.target}%</span></div>
      <input type="range" min="50" max="100" step="5" value="${state.target}" data-s="target" aria-label="ระดับแบตเตอรี่เป้าหมาย">
      <div class="card tight mt">
        <div class="kv"><span class="k">รถ</span><span class="v">${esc(veh.model)} · ${veh.battery} kWh</span></div>
        <div class="kv"><span class="k">อัตราค่าบริการ</span><span class="v">${c ? baht(c.price) + '/kWh' : '-'}</span></div>
        <div class="kv"><span class="k">ชำระอัตโนมัติด้วย</span><span class="v">Wallet (คงเหลือ ${baht(user.wallet || 0)})<br><span class="tiny muted">ถ้ายอดไม่พอ: ${pm ? esc(methodName(pm)) : 'ค้างชำระ'}</span></span></div>
      </div>
      <ol class="small muted mt" style="padding-left:18px;margin-bottom:0"><li>จอดรถให้ตรงช่องและดับเครื่อง</li><li>เสียบหัวชาร์จ หัว ${c?.no ?? '-'} เข้ากับรถให้แน่น</li><li>กด “เริ่มชาร์จ” ด้านล่าง (หรือสแกน QR ที่ตู้ชาร์จ)</li></ol>
      <div class="sheet-foot"><button class="btn primary block" data-s="start" ${c ? '' : 'disabled'}>${ic('zap')} เริ่มชาร์จ</button></div>`);
  };
  paint();
  sh.body.addEventListener('input', e => { if (e.target.dataset.s === 'target') { state.target = +e.target.value; e.target.closest('.sheet-body').querySelector('.lbl .num').textContent = state.target + '%'; } });
  sh.body.addEventListener('click', e => {
    const b = e.target.closest('[data-s]'); if (!b || b.disabled || b.tagName === 'INPUT') return;
    if (b.dataset.s === 'conn') { state.connectorId = b.dataset.v; paint(); }
    if (b.dataset.s === 'start') {
      const c = connById(state.connectorId);
      const s = {
        id: uid('cs'), userId: user.id, stationId: st.id, connectorId: c.id, bookingId: booking?.id || null, status: 'connecting',
        startedAt: Date.now(), endedAt: null, startSoc: Math.round(15 + Math.random() * 25), targetSoc: state.target,
        kwh: 0, cost: 0, price: c.price, power: 0, simElapsed: 0, log: [], near: false,
      };
      s.soc = s.startSoc;
      if (booking) { booking.status = 'active'; booking.sessionId = s.id; }
      db.sessions.push(s); db.connectorStatus[c.id] = 'charging';
      save(); closeAllSheets(); drawMarkers(); updateBadges(); go('charging');
      setTimeout(() => {
        if (s.status !== 'connecting') return;
        s.status = 'charging'; save();
        notify(user.id, { type: 'ok', title: 'เริ่มชาร์จแล้ว ⚡', body: `${st.name} หัว ${c.no} · แบตเตอรี่ ${s.startSoc}% → ${s.targetSoc}%`, icon: 'zap' });
        render();
      }, 2200);
    }
  });
}

function sessionPower(s) {
  const c = connById(s.connectorId), veh = vehicleSpecFor(s.userId);
  const cap = Math.min(c.power, c.kind === 'DC' ? veh.maxDC : veh.maxAC);
  const taper = c.kind === 'AC' ? (s.soc < 95 ? 1 : 0.5) : s.soc < 50 ? 1 : s.soc < 80 ? 0.78 : 0.42;
  return r2(cap * taper * (0.96 + Math.random() * 0.04));
}
function vehicleSpecFor(userId) {
  const v = db.users.find(u => u.id === userId)?.vehicle;
  const m = EV_MODELS.find(x => x.model === v?.model) || EV_MODELS[EV_MODELS.length - 1];
  return { ...m, ...(v || {}) };
}
function stepSession(s, realSec) {
  const user = db.users.find(u => u.id === s.userId);
  const speed = user?.settings?.simSpeed || 30;
  const simSec = realSec * speed;
  const veh = vehicleSpecFor(s.userId);
  s.power = sessionPower(s);
  const dk = s.power * simSec / 3600;
  s.kwh = r2(s.kwh + dk);
  s.soc = Math.min(100, s.soc + dk / veh.battery * 100);
  s.simElapsed += simSec;
  s.cost = r2(s.kwh * s.price);
  s.log.push(Math.round(s.power)); if (s.log.length > 60) s.log.shift();
  const st = stationById(s.stationId);
  if (!s.near && s.soc >= s.targetSoc - 5 && s.targetSoc - s.startSoc > 8) {
    s.near = true;
    notify(s.userId, { type: 'info', title: 'ใกล้ชาร์จเสร็จแล้ว', body: `แบตเตอรี่ ${Math.round(s.soc)}% · อีกประมาณ ${fmtDur(etaSec(s))} จะถึง ${s.targetSoc}%`, icon: 'battery' });
  }
  if (s.soc >= s.targetSoc) { s.soc = s.targetSoc; finishSession(s, 'completed'); notifyDone(s, st); }
}
function etaSec(s) {
  const veh = vehicleSpecFor(s.userId);
  const remain = Math.max(0, (s.targetSoc - s.soc) / 100 * veh.battery);
  const p = s.power || connById(s.connectorId).power * 0.8;
  return remain / p * 3600;
}
function finishSession(s, status) {
  s.status = status; s.endedAt = Date.now(); s.power = 0;
  const st = stationById(s.stationId);
  db.connectorStatus[s.connectorId] = 'available';
  const b = s.bookingId ? db.bookings.find(x => x.id === s.bookingId) : null;
  if (b) b.status = 'completed';
  const deposit = b?.depositPaid ? b.deposit : 0;
  s.depositApplied = r2(Math.min(deposit, s.cost));
  const due = r2(s.cost - s.depositApplied);
  if (deposit > s.cost) {
    const depM = db.payments.find(p => p.refId === b.id && p.kind === 'deposit')?.methodId;
    creditIfWallet(s.userId, depM, r2(deposit - s.cost));
    db.payments.push({ id: uid('pay'), userId: s.userId, kind: 'refund', amount: r2(deposit - s.cost), status: 'paid', methodId: depM, desc: `คืนส่วนต่างมัดจำ · ${st.name}`, refId: s.id, createdAt: Date.now(), paidAt: Date.now() });
  }
  if (due > 0) {
    const owner = db.users.find(x => x.id === s.userId);
    const pm = (owner?.wallet || 0) >= due ? walletMethod() : defaultMethod(s.userId);
    if (pm?.kind === 'wallet') owner.wallet = r2(owner.wallet - due);
    const pay = { id: uid('pay'), userId: s.userId, kind: 'charging', amount: due, status: pm ? 'paid' : 'pending', methodId: pm?.id || null, desc: `ค่าชาร์จ · ${st.name}`, refId: s.id, createdAt: Date.now(), paidAt: pm ? Date.now() : null, note: pm ? '' : 'ยังไม่ได้เพิ่มช่องทางชำระเงิน' };
    db.payments.push(pay); s.paymentId = pay.id;
  }
  save(); drawMarkers(); updateBadges();
}
function notifyDone(s, st) {
  const pay = db.payments.find(p => p.id === s.paymentId);
  notify(s.userId, {
    type: 'ok', title: 'ชาร์จเสร็จสมบูรณ์ ✅',
    body: `${st.name} · แบตเตอรี่ ${Math.round(s.soc)}% · ${s.kwh.toFixed(1)} kWh · ${pay ? (pay.status === 'paid' ? 'ชำระแล้ว ' : 'ค้างชำระ ') + baht(pay.amount) : 'ไม่มียอดเพิ่มเติม'} กรุณาถอดหัวชาร์จและเลื่อนรถภายใน 15 นาที`,
    icon: 'checkCircle',
  });
}
function simulateFault() {
  const s = activeSession(); if (!s || s.status !== 'charging') return;
  s.status = 'fault'; s.power = 0; s.faultMsg = FAULTS[Math.floor(Math.random() * FAULTS.length)];
  save();
  notify(s.userId, { type: 'danger', title: 'การชาร์จหยุดเนื่องจากเกิดปัญหา', body: `${s.faultMsg} — เปิดแอปเพื่อดูวิธีแก้ไข`, icon: 'alert' });
  updateBadges(); render();
}
async function stopCharging() {
  const s = activeSession(); if (!s) return;
  const ok = await confirmDialog({ title: 'หยุดชาร์จตอนนี้?', body: `แบตเตอรี่ปัจจุบัน ${Math.round(s.soc)}% (${s.kwh.toFixed(2)} kWh) ระบบจะเรียกเก็บเงินเฉพาะพลังงานที่ใช้ไปจริง ${baht(s.cost)}`, ok: 'หยุดชาร์จ', danger: true });
  if (!ok || !activeSession()) return;
  finishSession(s, 'stopped');
  const pay = db.payments.find(p => p.id === s.paymentId);
  notify(s.userId, { type: 'info', title: 'หยุดชาร์จแล้ว', body: `${s.kwh.toFixed(2)} kWh · ${pay ? baht(pay.amount) : 'ไม่มียอดเพิ่มเติม'}`, icon: 'stop' });
  render();
}

/* =========================================================
   Router & pages
   ========================================================= */
let route = { name: 'home', arg: null };
let afterLogin = null;
const AUTH_ROUTES = new Set(['insights', 'bookings', 'wallet', 'profile', 'history', 'settings', 'notifications']);
const TAB_OF = { home: 'home', map: 'map', charging: 'scan', insights: 'insights', history: 'insights', bookings: 'home', wallet: 'home', account: 'profile', profile: 'profile', settings: 'profile', help: 'profile', chat: 'profile', report: 'profile', login: 'profile', notifications: '' };

function go(to, replace = false) {
  const h = '#' + to;
  if (location.hash === h) render();
  else if (replace) { history.replaceState(null, '', h); render(); }
  else location.hash = h;
}
let pendingAction = null;
function requireLogin(then = null) { afterLogin = location.hash.slice(1) || 'home'; pendingAction = then; closeAllSheets(); toast('กรุณาเข้าสู่ระบบก่อนใช้งานฟีเจอร์นี้', 'info', 'user'); go('login'); }

const page = () => $('#view-page');
const header = (title, back) => `<header class="page-head">${back ? `<button class="icon-btn" data-act="go" data-to="${back}" aria-label="ย้อนกลับ">${ic('chevL')}</button>` : ''}<h1>${title}</h1>${db.currentUserId ? `<button class="icon-btn bell" data-act="go" data-to="notifications" aria-label="การแจ้งเตือน">${ic('bell')}</button>` : ''}</header>`;
const gate = (title, text) => `${header(title)}<div class="empty"><div class="empty-ic">${ic('user', 'lg')}</div><h2>เข้าสู่ระบบเพื่อใช้งาน</h2><p>${text}</p><button class="btn primary" data-act="loginFrom">เข้าสู่ระบบ / สมัครสมาชิก</button></div>`;

function render() {
  const [name, ...rest] = (location.hash.slice(1) || 'home').split('/');
  clearInterval(promoTimer);
  route = { name: PAGES[name] || name === 'map' ? name : 'home', arg: rest.join('/') || null };
  $$('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === TAB_OF[route.name]));
  $$('.tab').forEach(t => t.setAttribute('aria-current', t.dataset.tab === TAB_OF[route.name] ? 'page' : 'false'));
  if (route.name === 'map') {
    page().hidden = true; $('#view-map').hidden = false;
    setTimeout(() => map?.invalidateSize(), 50);
  } else {
    $('#view-map').hidden = true; page().hidden = false;
    if (stationSheet) closeSheet(stationSheet);
    if (AUTH_ROUTES.has(route.name) && !me()) {
      page().className = 'view page';
      page().innerHTML = gate({ bookings: 'การจองของฉัน', wallet: 'การชำระเงิน', notifications: 'การแจ้งเตือน' }[route.name] || 'บัญชี', 'เข้าสู่ระบบเพื่อจองสถานี ชำระเงิน และดูประวัติการใช้งานของคุณ');
    } else {
      const keepScroll = page().dataset.route === location.hash ? page().scrollTop : 0;
      page().className = 'view page';
      page().innerHTML = PAGES[route.name](route.arg);
      page().dataset.route = location.hash;
      page().scrollTop = keepScroll;
      PAGE_MOUNT[route.name]?.(route.arg);
    }
  }
  updateBadges();
}

/* ---------- การจอง ---------- */
let bookingTab = 'upcoming';
function pageBookings() {
  refreshBookings();
  const all = mine('bookings').sort((a, b) => a.start - b.start);
  const up = all.filter(b => ['upcoming', 'active'].includes(b.status));
  const past = all.filter(b => !['upcoming', 'active'].includes(b.status)).reverse();
  const list = bookingTab === 'upcoming' ? up : past;
  return `${header('การจองของฉัน', 'home')}
    <div class="seg"><button class="${bookingTab === 'upcoming' ? 'on' : ''}" data-act="bookingTab" data-v="upcoming">กำลังจะถึง (${up.length})</button><button class="${bookingTab === 'past' ? 'on' : ''}" data-act="bookingTab" data-v="past">ที่ผ่านมา</button></div>
    <div class="mt">${list.length ? list.map(bookingCard).join('') : `<div class="empty"><div class="empty-ic">${ic('calendar', 'lg')}</div><h2>${bookingTab === 'upcoming' ? 'ยังไม่มีการจอง' : 'ยังไม่มีประวัติการจอง'}</h2><p>จองหัวชาร์จล่วงหน้าเพื่อการันตีว่ามีที่ชาร์จเมื่อคุณไปถึง</p><button class="btn primary" data-act="go" data-to="map">${ic('map')} ค้นหาสถานี</button></div>`}</div>`;
}
const BK_STATUS = { upcoming: ['ยืนยันแล้ว', 'ok'], active: ['กำลังชาร์จ', 'ok'], completed: ['เสร็จสิ้น', 'info'], cancelled: ['ยกเลิกแล้ว', ''], expired: ['หมดอายุ (ไม่มาตามนัด)', 'danger'] };
function bookingCard(b) {
  const st = stationById(b.stationId), c = connById(b.connectorId);
  const [t, cls] = BK_STATUS[b.status];
  const now = Date.now(), end = b.start + b.duration * MIN;
  const canCheckIn = b.status === 'upcoming' && now <= b.start + GRACE_MIN * MIN && now >= b.start - 60 * MIN;
  return `<div class="card bk-card">
    <div class="row between"><span class="pill ${cls}">${t}</span>${b.status === 'upcoming' ? `<span class="countdown">${relUntil(b.start - now)}</span>` : `<span class="tiny muted">#${esc(b.id.slice(-6).toUpperCase())}</span>`}</div>
    <div class="bk-time mt">${fmtDay(b.start)} · ${fmtTime(b.start)}–${fmtTime(end)} น.</div>
    <div class="strong mt" style="margin-top:4px">${esc(st.name)}</div>
    <div class="small muted">หัว ${c.no} · ${c.type} · ${c.power} kW · ${baht(c.price)}/kWh</div>
    <div class="small muted">มัดจำ ${baht(b.deposit)}${b.refunded ? ' · คืนเงินแล้ว' : b.status === 'expired' ? ' · ไม่คืนมัดจำ' : ''}</div>
    ${b.status === 'upcoming' ? `
      <div class="btn-row mt">
        <button class="btn sm" data-act="editBooking" data-id="${b.id}">${ic('edit', 'sm')} แก้ไข</button>
        <button class="btn sm ghost-danger" data-act="cancelBooking" data-id="${b.id}">${ic('x', 'sm')} ยกเลิก</button>
        <a class="btn sm" href="https://www.google.com/maps/dir/?api=1&destination=${st.lat},${st.lng}" target="_blank" rel="noopener">${ic('nav', 'sm')} นำทาง</a>
      </div>
      <button class="btn primary block mt" data-act="checkIn" data-id="${b.id}" ${canCheckIn ? '' : 'disabled'}>${ic('zap')} เช็คอินและเริ่มชาร์จ</button>
      ${canCheckIn ? '' : '<p class="hint center mt">เช็คอินได้ตั้งแต่ 60 นาทีก่อนเวลาจอง</p>'}` : ''}
    ${b.status === 'active' ? `<button class="btn primary block mt" data-act="go" data-to="charging">${ic('zap')} ดูสถานะการชาร์จ</button>` : ''}
    ${b.status === 'completed' && b.sessionId ? `<button class="btn sm block mt" data-act="receipt" data-id="${b.sessionId}">${ic('receipt', 'sm')} ดูใบเสร็จ</button>` : ''}
  </div>`;
}
function refreshBookings() {
  const now = Date.now(); let changed = false;
  db.bookings.forEach(b => {
    if (b.status !== 'upcoming') return;
    if (!b.reminded && b.start > now && b.start - now <= 30 * MIN) {
      b.reminded = true; changed = true;
      const u = db.users.find(x => x.id === b.userId);
      if (u?.settings?.reminder !== false) notify(b.userId, { type: 'info', title: 'ใกล้ถึงเวลาจองแล้ว', body: `${stationById(b.stationId).name} · ${fmtTime(b.start)} น. (${relUntil(b.start - now)})`, icon: 'calendar' });
    }
    if (now > b.start + GRACE_MIN * MIN) {
      b.status = 'expired'; changed = true;
      notify(b.userId, { type: 'warn', title: 'การจองหมดอายุ', body: `ไม่ได้เช็คอินภายใน ${GRACE_MIN} นาที ที่ ${stationById(b.stationId).name} ค่ามัดจำไม่ได้รับคืน`, icon: 'calendar' });
    }
  });
  if (changed) save();
}

/* ---------- การชาร์จ ---------- */
function currentChargeView() {
  const a = activeSession(); if (a) return a;
  return mine('sessions').filter(s => ['completed', 'stopped'].includes(s.status) && !s.dismissed).sort((a, b) => b.endedAt - a.endedAt)[0] || null;
}
function pageCharging() {
  if (!me()) return gate('การชาร์จ', 'เข้าสู่ระบบเพื่อเริ่มชาร์จและติดตามสถานะแบบเรียลไทม์');
  const s = currentChargeView();
  if (!s) {
    const near = filteredStations().filter(st => summary(st).avail > 0).slice(0, 3);
    return `${header('การชาร์จ', 'home')}
      <div class="empty" style="padding-bottom:20px"><div class="empty-ic">${ic('zap', 'lg')}</div><h2>ยังไม่มีการชาร์จที่กำลังดำเนินอยู่</h2><p>เลือกสถานีแล้วกด “เริ่มชาร์จ” หรือเช็คอินจากการจองของคุณ</p>
        <div class="btn-row"><button class="btn primary" data-act="go" data-to="map">${ic('map')} หาสถานี</button><button class="btn" data-act="go" data-to="bookings">${ic('calendar')} การจองของฉัน</button></div></div>
      <div class="section-title">สถานีว่างใกล้คุณ</div>
      <div class="card tight">${near.map(stationRow).join('') || '<p class="muted small">ไม่มีสถานีว่างในขณะนี้</p>'}</div>`;
  }
  const st = stationById(s.stationId), c = connById(s.connectorId);
  const R = 96, CIRC = 2 * Math.PI * R;
  const done = ['completed', 'stopped'].includes(s.status);
  const label = { connecting: 'กำลังเชื่อมต่อกับรถ…', charging: 'กำลังชาร์จ', fault: 'เกิดปัญหา', completed: 'ชาร์จเสร็จสมบูรณ์', stopped: 'หยุดชาร์จแล้ว' }[s.status];
  const tAngle = (s.targetSoc / 100) * 2 * Math.PI;
  const tx = 110 + R * Math.cos(tAngle), ty = 110 + R * Math.sin(tAngle);
  const pay = db.payments.find(p => p.id === s.paymentId);
  return `${header('การชาร์จ', 'home')}
    <div class="card center">
      <div class="small muted">${esc(st.name)} · หัว ${c.no} · ${c.type} ${c.power} kW</div>
      <div class="ring-wrap">
        <svg viewBox="0 0 220 220" aria-hidden="true">
          <circle class="ring-bg" cx="110" cy="110" r="${R}" fill="none" stroke-width="14"/>
          <circle id="ringFg" class="ring-fg ${s.status === 'fault' ? 'fault' : done ? 'done' : ''}" cx="110" cy="110" r="${R}" fill="none" stroke-width="14" stroke-linecap="round" stroke-dasharray="${CIRC}" stroke-dashoffset="${CIRC * (1 - s.soc / 100)}"/>
          <circle class="ring-target" cx="${tx}" cy="${ty}" r="5" fill="currentColor"/>
        </svg>
        <div class="ring-center" role="status" aria-live="polite">
          <div class="pct"><span id="lvSoc">${Math.floor(s.soc)}</span><small>%</small></div>
          <div class="lbl ${s.status === 'charging' ? 'charging-anim' : ''}">${s.status === 'charging' ? ic('zap', 'sm') : ''}<span>${label}</span></div>
          <div class="tiny muted" style="margin-top:2px">เป้าหมาย ${s.targetSoc}%</div>
        </div>
      </div>
      ${s.status === 'charging' ? `<div class="small muted">เสร็จในอีกประมาณ <b id="lvEta">${fmtDur(etaSec(s))}</b></div>` : ''}
    </div>
    ${s.status === 'fault' ? `<div class="status-banner danger">${ic('alert')}<div><b>${esc(s.faultMsg)}</b><br><span class="small">ระบบหยุดจ่ายไฟเพื่อความปลอดภัย ลองถอดแล้วเสียบหัวชาร์จใหม่ จากนั้นกด “ลองอีกครั้ง”</span></div></div>` : ''}
    ${done ? `<div class="status-banner ok">${ic('checkCircle')}<div><b>${s.status === 'completed' ? 'ชาร์จถึงระดับเป้าหมายแล้ว' : 'หยุดชาร์จตามคำสั่งของคุณ'}</b><br><span class="small">กรุณาถอดหัวชาร์จและเลื่อนรถภายใน 15 นาทีเพื่อเปิดทางให้ผู้ใช้ถัดไป</span></div></div>` : ''}
    <div class="stat-grid mt">
      <div class="stat"><div class="v" id="lvPower">${s.power.toFixed(1)}</div><div class="l">kW ขณะนี้</div></div>
      <div class="stat"><div class="v" id="lvKwh">${s.kwh.toFixed(2)}</div><div class="l">kWh ที่ได้</div></div>
      <div class="stat"><div class="v" id="lvCost">${baht(s.cost)}</div><div class="l">ค่าใช้จ่าย</div></div>
    </div>
    <div class="stat-grid two mt">
      <div class="stat"><div class="v" id="lvTime">${fmtClock(s.simElapsed)}</div><div class="l">เวลาชาร์จ</div></div>
      <div class="stat"><div class="v">${s.startSoc}% → ${s.targetSoc}%</div><div class="l">แบตเตอรี่</div></div>
    </div>
    ${!done ? `<div class="card tight mt"><div class="row between small"><span class="strong">กำลังไฟ (kW)</span><span class="muted">ย้อนหลัง 60 วินาที</span></div><svg class="spark mt" id="spark" viewBox="0 0 300 60" preserveAspectRatio="none">${sparkPath(s.log, c.power)}</svg></div>` : ''}
    ${s.status === 'charging' ? `
      <div class="card tight mt"><div class="row between"><span class="strong small">ปรับระดับเป้าหมาย</span><span class="num strong" id="tgtVal">${s.targetSoc}%</span></div>
      <input type="range" min="${Math.min(100, Math.ceil(s.soc / 5) * 5 + 5)}" max="100" step="5" value="${s.targetSoc}" data-change="setTarget" aria-label="ระดับเป้าหมาย"></div>` : ''}
    ${done ? `
      <div class="card mt">
        <div class="kv"><span class="k">พลังงานที่ใช้</span><span class="v">${s.kwh.toFixed(2)} kWh</span></div>
        <div class="kv"><span class="k">ค่าชาร์จ (${baht(s.price)}/kWh)</span><span class="v">${baht(s.cost)}</span></div>
        ${s.depositApplied ? `<div class="kv"><span class="k">หักมัดจำการจอง</span><span class="v">−${baht(s.depositApplied)}</span></div>` : ''}
        <div class="kv total"><span class="k">ยอดชำระ</span><span class="v">${baht(pay?.amount || 0)}</span></div>
        <div class="kv"><span class="k">สถานะ</span><span class="v">${pay ? payStatusPill(pay.status) : '<span class="pill ok">ไม่มียอดเพิ่มเติม</span>'}</span></div>
      </div>
      <div class="btn-row mt">${pay?.status === 'pending' ? `<button class="btn primary" data-act="payPending" data-id="${pay.id}">ชำระตอนนี้</button>` : ''}<button class="btn" data-act="receipt" data-id="${s.id}">${ic('receipt')} ใบเสร็จ</button><button class="btn ${pay?.status === 'pending' ? '' : 'primary'}" data-act="dismissSession" data-id="${s.id}">เสร็จสิ้น</button></div>` : `
      <div class="btn-row mt">
        ${s.status === 'fault' ? `<button class="btn primary" data-act="retryCharge">${ic('play')} ลองอีกครั้ง</button>` : ''}
        <button class="btn danger" data-act="stopCharge" ${s.status === 'connecting' ? 'disabled' : ''}>${ic('stop')} หยุดชาร์จ</button>
      </div>
      ${s.status === 'fault' ? `<div class="btn-row mt"><button class="btn" data-act="go" data-to="report/${st.id}">${ic('flag')} รายงานปัญหา</button><a class="btn" href="tel:021234567">${ic('phone')} โทรหาเจ้าหน้าที่</a></div>` : ''}
      <div class="dev-tools"><div class="tiny muted strong">เครื่องมือทดสอบ (ต้นแบบ)</div>
        <div class="row mt between"><span class="small">ความเร็วจำลอง</span><div class="seg" style="width:180px">${[1, 30, 120].map(v => `<button class="${settings().simSpeed === v ? 'on' : ''}" data-act="simSpeed" data-v="${v}">${v}×</button>`).join('')}</div></div>
        <button class="btn sm block mt" data-act="simFault" ${s.status === 'charging' ? '' : 'disabled'}>${ic('alert', 'sm')} จำลองการเกิดปัญหา</button></div>`}`;
}
function sparkPath(log, max) {
  if (log.length < 2) return '';
  const w = 300, h = 60, n = 60, step = w / (n - 1), off = n - log.length;
  const pts = log.map((v, i) => [((i + off) * step).toFixed(1), (h - 4 - (v / max) * (h - 8)).toFixed(1)]);
  const line = 'M' + pts.map(p => p.join(',')).join('L');
  return `<path class="a" d="${line}L${pts[pts.length - 1][0]},${h}L${pts[0][0]},${h}Z"/><path class="l" d="${line}"/>`;
}
let lastChargeStatus = null;
function updateChargingLive() {
  const s = currentChargeView(), status = s?.status ?? null;
  if (status !== lastChargeStatus) { lastChargeStatus = status; render(); return; }
  if (!s || !$('#lvSoc')) return;
  const c = connById(s.connectorId), CIRC = 2 * Math.PI * 96;
  $('#lvSoc').textContent = Math.floor(s.soc);
  $('#ringFg')?.setAttribute('stroke-dashoffset', CIRC * (1 - s.soc / 100));
  $('#lvPower').textContent = s.power.toFixed(1);
  $('#lvKwh').textContent = s.kwh.toFixed(2);
  $('#lvCost').textContent = baht(s.cost);
  $('#lvTime').textContent = fmtClock(s.simElapsed);
  if ($('#lvEta')) $('#lvEta').textContent = fmtDur(etaSec(s));
  if ($('#spark')) $('#spark').innerHTML = sparkPath(s.log, c.power);
}

/* ---------- ชำระเงิน ---------- */
let walletTab = 'all';
const PAY_STATUS = { paid: ['สำเร็จ', 'ok'], pending: ['ค้างชำระ', 'warn'], refunded: ['คืนเงินแล้ว', 'info'], failed: ['ไม่สำเร็จ', 'danger'] };
const payStatusPill = st => `<span class="pill ${PAY_STATUS[st][1]}">${PAY_STATUS[st][0]}</span>`;
function pageWallet() {
  const pays = mine('payments').sort((a, b) => b.createdAt - a.createdAt);
  const pending = pays.filter(p => p.status === 'pending');
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const spent = pays.filter(p => p.status === 'paid' && p.kind !== 'refund' && p.kind !== 'topup' && p.createdAt >= monthStart.getTime()).reduce((a, p) => a + p.amount, 0)
    - pays.filter(p => p.kind === 'refund' && p.createdAt >= monthStart.getTime()).reduce((a, p) => a + p.amount, 0);
  const filt = { all: () => true, pending: p => p.status === 'pending', paid: p => p.status === 'paid' && p.kind !== 'refund', refund: p => p.kind === 'refund' || p.status === 'refunded' }[walletTab];
  const list = pays.filter(filt);
  return `${header('การชำระเงิน', 'home')}
    <div class="card hero">
      <div class="row between"><div><div class="small muted">Flashpoint Wallet</div><div class="num" style="font-size:30px;font-weight:700">${baht(me().wallet || 0)}</div></div>
        <button class="btn sm" style="background:#fff;color:#0b4f8f;border:0" data-act="topup">${ic('topup', 'sm')} เติมเงิน</button></div>
      <p class="tiny muted mt">ค่าชาร์จจะตัดจาก Wallet ก่อนอัตโนมัติ ถ้ายอดไม่พอจะใช้ช่องทางหลัก</p>
    </div>
    <div class="card mt">
      <div class="row between"><div><div class="small muted">ยอดค้างชำระ</div><div class="num" style="font-size:28px;font-weight:700">${baht(pending.reduce((a, p) => a + p.amount, 0))}</div></div>
      ${pending.length ? `<button class="btn sm primary" data-act="payPending" data-id="${pending[0].id}">ชำระเลย</button>` : `<span class="pill ok">${ic('check', 'sm')} ไม่มียอดค้าง</span>`}</div>
      <div class="stat-grid two mt"><div class="stat"><div class="v">${baht(Math.max(0, spent))}</div><div class="l">ใช้จ่ายเดือนนี้</div></div><div class="stat"><div class="v">${pays.filter(p => p.kind === 'charging').length}</div><div class="l">ครั้งที่ชาร์จทั้งหมด</div></div></div>
    </div>
    <div class="section-title">ช่องทางชำระเงิน <button class="link-btn" data-act="addMethod">${ic('plus', 'sm')} เพิ่ม</button></div>
    ${myMethods().map(m => `<div class="pm-card">${methodLogo(m)}<span class="grow"><span class="strong">${esc(methodName(m))}</span><br><span class="tiny muted">${m.kind === 'card' ? `หมดอายุ ${esc(m.exp)}` : 'เชื่อมต่อแล้ว'}${m.isDefault ? ' · <b style="color:var(--brand)">ค่าเริ่มต้น</b>' : ''}</span></span>
      ${m.isDefault ? '' : `<button class="btn sm" data-act="defaultMethod" data-id="${m.id}">ตั้งเป็นหลัก</button>`}
      <button class="icon-btn sm" data-act="removeMethod" data-id="${m.id}" aria-label="ลบ ${esc(methodName(m))}">${ic('trash', 'sm')}</button></div>`).join('') || `<div class="card center muted small">ยังไม่มีช่องทางชำระเงิน เพิ่มบัตรหรือ e-Wallet เพื่อชำระอัตโนมัติหลังชาร์จเสร็จ</div>`}
    <div class="secure-note">${ic('shield')}<span>ระบบชำระเงินที่ปลอดภัย: เข้ารหัส TLS 1.2+, tokenization ตามมาตรฐาน PCI DSS, ยืนยัน 3‑D Secure — แอปไม่เก็บเลขบัตรเต็มหรือ CVV</span></div>
    <div class="section-title">ประวัติธุรกรรม</div>
    <div class="chips flat" style="padding-top:0">${[['all', 'ทั้งหมด'], ['pending', `ค้างชำระ${pending.length ? ` (${pending.length})` : ''}`], ['paid', 'สำเร็จ'], ['refund', 'คืนเงิน']].map(([k, t]) => `<button class="chip ${walletTab === k ? 'on' : ''}" data-act="walletTab" data-v="${k}">${t}</button>`).join('')}</div>
    <div class="card tight mt">${list.length ? list.map(txRow).join('') : '<p class="muted small center" style="padding:16px 0">ไม่มีรายการ</p>'}</div>`;
}
function txRow(p) {
  const icon = { charging: ['zap', ''], deposit: ['calendar', 'info'], refund: ['refund', 'gray'], topup: ['topup', 'info'] }[p.kind];
  const plus = p.kind === 'refund';
  return `<div class="tx"><div class="li-ic ${p.status === 'pending' ? 'warn' : icon[1]}">${ic(icon[0])}</div>
    <div class="grow"><div class="strong small ellipsis">${esc(p.desc)}</div><div class="tiny muted">${fmtDT(p.createdAt)} · ${esc(methodName(methodById(p.methodId)))}</div>${p.note ? `<div class="tiny" style="color:var(--warn)">${esc(p.note)}</div>` : ''}</div>
    <div class="stack" style="gap:4px;align-items:flex-end"><span class="amt ${plus ? 'plus' : ''}">${plus ? '+' : ''}${baht(p.amount)}</span>${p.status === 'pending' ? `<button class="btn sm primary" data-act="payPending" data-id="${p.id}">ชำระ</button>` : payStatusPill(p.status)}</div></div>`;
}

/* ---------- บัญชี ---------- */
function pageAccount() {
  const u = me();
  if (!u) return pageLogin();
  const ss = mine('sessions').filter(s => ['completed', 'stopped'].includes(s.status));
  const kwh = ss.reduce((a, s) => a + s.kwh, 0);
  const item = (to, icon, title, sub, cls = '') => `<button class="list-item" data-act="go" data-to="${to}"><span class="li-ic ${cls}">${ic(icon)}</span><span class="grow"><span class="strong">${title}</span>${sub ? `<br><span class="small muted">${sub}</span>` : ''}</span>${ic('chevR', 'li-chev')}</button>`;
  return `${header('บัญชี')}
    <div class="card hero">
      <div class="profile-card"><div class="avatar">${esc(initials(u.name))}</div><div class="grow"><h2 style="font-size:19px">${esc(u.name)}</h2><div class="small muted ellipsis">${esc(u.email)}</div><div class="small muted">${ic('car', 'sm')} ${esc(u.vehicle?.model || 'ยังไม่ระบุรถ')} · ${esc(u.vehicle?.plug || '')}</div></div></div>
      <div class="stat-grid mt"><div class="stat"><div class="v">${ss.length}</div><div class="l">ครั้งที่ชาร์จ</div></div><div class="stat"><div class="v">${kwh.toFixed(0)}</div><div class="l">kWh รวม</div></div><div class="stat"><div class="v">${(kwh * 0.45).toFixed(0)}</div><div class="l">kg CO₂ ที่ลดได้*</div></div></div>
    </div>
    <p class="tiny muted mt">* ประมาณการเทียบกับรถยนต์สันดาปที่ระยะทางเท่ากัน</p>
    <div class="section-title">บัญชีของฉัน</div>
    <div class="list">
      ${item('profile', 'edit', 'แก้ไขโปรไฟล์', 'ข้อมูลส่วนตัว รถ และรหัสผ่าน')}
      ${item('bookings', 'calendar', 'การจองของฉัน', 'ดู แก้ไข หรือยกเลิกการจอง')}
      ${item('history', 'history', 'ประวัติการใช้งาน', 'การจองและการชาร์จที่ผ่านมา')}
      ${item('wallet', 'wallet', 'การชำระเงิน', 'ช่องทางชำระเงินและธุรกรรม')}
      ${item('notifications', 'bell', 'การแจ้งเตือน', unreadCount() ? `ยังไม่ได้อ่าน ${unreadCount()} รายการ` : 'อ่านครบแล้ว')}
      ${item('settings', 'settings', 'ตั้งค่าแอป', 'การแจ้งเตือน ธีม และการชาร์จ')}
    </div>
    <div class="section-title">ช่วยเหลือ</div>
    <div class="list">
      ${item('help', 'help', 'ศูนย์ช่วยเหลือ', 'คำถามที่พบบ่อย แชท และโทรศัพท์', 'info')}
      ${item('report', 'flag', 'รายงานปัญหา', 'แจ้งปัญหาสถานีหรือข้อผิดพลาดในแอป', 'warn')}
    </div>
    <button class="btn block mt-lg ghost-danger" data-act="logout">${ic('logout')} ออกจากระบบ</button>
    <p class="tiny muted center mt"><span class="wordmark">Flashpoint</span> · เวอร์ชันต้นแบบ 0.1.0</p>`;
}

let authTab = 'login';
function pageLogin() {
  if (me()) return pageAccount();
  return `${header('บัญชี')}
    <img class="brand-banner" src="assets/flashpoint-logo.jpg" alt="Flashpoint – ชาร์จรถไฟฟ้า">
    <p class="center muted">ค้นหา จอง และชำระค่าชาร์จรถไฟฟ้าในแอปเดียว</p>
    <div class="seg mt-lg"><button class="${authTab === 'login' ? 'on' : ''}" data-act="authTab" data-v="login">เข้าสู่ระบบ</button><button class="${authTab === 'register' ? 'on' : ''}" data-act="authTab" data-v="register">สมัครสมาชิก</button></div>
    ${authTab === 'login' ? `
    <form class="mt-lg" data-form="login" novalidate>
      <div class="field"><label for="le">อีเมล</label><input class="input" id="le" name="email" type="email" autocomplete="email" placeholder="you@example.com" required></div>
      <div class="field"><label for="lp">รหัสผ่าน</label><input class="input" id="lp" name="password" type="password" autocomplete="current-password" required></div>
      <div class="row between mt"><label class="check"><input type="checkbox" name="remember" checked> จดจำฉัน</label><button type="button" class="link-btn" data-act="forgot">ลืมรหัสผ่าน?</button></div>
      <div class="form-err mt" hidden></div>
      <button class="btn primary block mt" type="submit">เข้าสู่ระบบ</button>
    </form>` : `
    <form class="mt-lg" data-form="register" novalidate>
      <div class="field"><label for="rn">ชื่อ–นามสกุล</label><input class="input" id="rn" name="name" autocomplete="name" required></div>
      <div class="field"><label for="re">อีเมล</label><input class="input" id="re" name="email" type="email" autocomplete="email" required></div>
      <div class="field"><label for="rph">เบอร์โทรศัพท์</label><input class="input" id="rph" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="08X-XXX-XXXX"></div>
      <div class="field"><label for="rp">รหัสผ่าน</label><input class="input" id="rp" name="password" type="password" autocomplete="new-password" required><span class="hint">อย่างน้อย 8 ตัวอักษร มีทั้งตัวอักษรและตัวเลข</span></div>
      <div class="field"><label for="rp2">ยืนยันรหัสผ่าน</label><input class="input" id="rp2" name="password2" type="password" autocomplete="new-password" required></div>
      <label class="check mt"><input type="checkbox" name="terms"> ยอมรับข้อกำหนดการใช้งานและนโยบายความเป็นส่วนตัว (PDPA)</label>
      <div class="form-err mt" hidden></div>
      <button class="btn primary block mt" type="submit">สมัครสมาชิก</button>
    </form>`}
    <div class="divider">หรือดำเนินการต่อด้วย</div>
    <div class="social-grid">
      <button class="social-btn" data-act="social" data-v="Google"><span class="sl" style="background:#4285f4">G</span>Google</button>
      <button class="social-btn" data-act="social" data-v="Facebook"><span class="sl" style="background:#1877f2">f</span>Facebook</button>
      <button class="social-btn" data-act="social" data-v="LINE"><span class="sl" style="background:#06c755">L</span>LINE</button>
      <button class="social-btn" data-act="social" data-v="Apple"><span class="sl" style="background:#111">A</span>Apple</button>
    </div>
    <button class="btn soft block mt-lg" data-act="demoLogin">${ic('user')} ทดลองใช้ด้วยบัญชีตัวอย่าง</button>
    <p class="tiny muted center mt">ต้นแบบนี้เก็บข้อมูลไว้ในเบราว์เซอร์ของคุณเท่านั้น</p>`;
}

function setFormErr(form, msg, field) {
  const box = $('.form-err', form);
  $$('[aria-invalid]', form).forEach(x => x.removeAttribute('aria-invalid'));
  if (!msg) { box.hidden = true; return; }
  box.textContent = msg; box.hidden = false;
  if (field && form.elements[field]) { form.elements[field].setAttribute('aria-invalid', 'true'); form.elements[field].focus(); }
}
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function openSocial(provider) {
  // จำลองหน้าขออนุญาต OAuth – ระบบจริงใช้ OAuth 2.0 / OpenID Connect ของผู้ให้บริการ
  const sh = openSheet(`${sheetHead(`เข้าสู่ระบบด้วย ${esc(provider)}`, 'หน้าจอจำลองการขอสิทธิ์ (OAuth)')}
    <p class="muted small"><b>Flashpoint</b> ต้องการเข้าถึง: ชื่อ, อีเมล และรูปโปรไฟล์ของคุณจาก ${esc(provider)}</p>
    <form class="mt" data-local="social" novalidate>
      <div class="field"><label for="sn">ชื่อที่แสดง</label><input class="input" id="sn" name="name" required placeholder="ชื่อของคุณ"></div>
      <div class="field"><label for="se">อีเมลของบัญชี ${esc(provider)}</label><input class="input" id="se" name="email" type="email" required placeholder="you@example.com"></div>
      <div class="form-err mt" hidden></div>
      <div class="btn-row mt-lg"><button type="button" class="btn" data-act="closeSheet">ยกเลิก</button><button class="btn primary" type="submit">อนุญาตและดำเนินการต่อ</button></div>
    </form>`, { label: 'เข้าสู่ระบบด้วยบัญชีโซเชียล' });
  sh.body.addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target, name = f.elements.name.value.trim(), email = f.elements.email.value.trim().toLowerCase();
    if (!name) return setFormErr(f, 'กรุณากรอกชื่อ', 'name');
    if (!EMAIL_RE.test(email)) return setFormErr(f, 'อีเมลไม่ถูกต้อง', 'email');
    let u = db.users.find(x => x.email === email);
    if (u && u.provider !== provider) return setFormErr(f, `อีเมลนี้ลงทะเบียนด้วย${u.provider === 'email' ? 'อีเมลและรหัสผ่าน' : ' ' + u.provider} แล้ว`, 'email');
    if (!u) { u = newUser({ name, email, provider }); db.users.push(u); save(); }
    closeSheet(sh); signIn(u);
  });
}
function newUser({ name, email, phone = '', provider = 'email', salt = '', passHash = '' }) {
  return { id: uid('u'), email, name, phone, provider, salt, passHash, vehicle: { model: 'BYD Atto 3', battery: 60.5, plug: 'CCS2', plate: '' }, settings: defaultSettings(), createdAt: Date.now() };
}

/* ---------- แก้ไขโปรไฟล์ ---------- */
function pageProfile() {
  const u = me(), v = u.vehicle || {};
  return `${header('แก้ไขโปรไฟล์', 'account')}
    <div class="center" style="padding:6px 0 14px"><div class="avatar lg">${esc(initials(u.name))}</div><div class="small muted mt">${u.provider === 'email' ? 'บัญชีอีเมล' : 'เชื่อมต่อกับ ' + esc(u.provider)} · สมาชิกตั้งแต่ ${fmtDate(u.createdAt)}</div></div>
    <form data-form="profile" novalidate>
      <div class="card">
        <div class="lbl strong">ข้อมูลส่วนตัว</div>
        <div class="field mt"><label for="pn">ชื่อ–นามสกุล</label><input class="input" id="pn" name="name" value="${esc(u.name)}" autocomplete="name" required></div>
        <div class="field"><label for="pe">อีเมล</label><input class="input" id="pe" name="email" type="email" value="${esc(u.email)}" ${u.provider !== 'email' ? 'readonly' : ''} autocomplete="email"></div>
        <div class="field"><label for="pp">เบอร์โทรศัพท์</label><input class="input" id="pp" name="phone" type="tel" value="${esc(u.phone)}" autocomplete="tel"></div>
      </div>
      <div class="card">
        <div class="lbl strong">ข้อมูลรถ</div>
        <div class="field mt"><label for="pm">รุ่นรถ</label><select class="input" id="pm" name="model" data-change="modelPick">${EV_MODELS.map(m => `<option ${m.model === v.model ? 'selected' : ''}>${esc(m.model)}</option>`).join('')}</select></div>
        <div class="two-col mt">
          <div class="field"><label for="pb">ความจุแบตเตอรี่ (kWh)</label><input class="input num" id="pb" name="battery" type="number" min="10" max="200" step="0.1" value="${v.battery || 60}"></div>
          <div class="field"><label for="pg">หัวชาร์จ DC</label><select class="input" id="pg" name="plug">${['CCS2', 'CHAdeMO', 'GB/T'].map(p => `<option ${p === v.plug ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
        </div>
        <div class="field mt"><label for="pl">ทะเบียนรถ</label><input class="input" id="pl" name="plate" value="${esc(v.plate || '')}" placeholder="เช่น กข 1234 กรุงเทพฯ"></div>
      </div>
      <div class="form-err mt" hidden></div>
      <button class="btn primary block mt" type="submit">บันทึกข้อมูล</button>
    </form>
    ${u.provider === 'email' ? `
    <div class="section-title">เปลี่ยนรหัสผ่าน</div>
    <form class="card" data-form="password" novalidate>
      <div class="field"><label for="op">รหัสผ่านปัจจุบัน</label><input class="input" id="op" name="old" type="password" autocomplete="current-password"></div>
      <div class="field"><label for="np">รหัสผ่านใหม่</label><input class="input" id="np" name="pw" type="password" autocomplete="new-password"></div>
      <div class="field"><label for="np2">ยืนยันรหัสผ่านใหม่</label><input class="input" id="np2" name="pw2" type="password" autocomplete="new-password"></div>
      <div class="form-err mt" hidden></div>
      <button class="btn block mt" type="submit">เปลี่ยนรหัสผ่าน</button>
    </form>` : ''}
    <button class="btn block mt-lg ghost-danger" data-act="deleteAccount">${ic('trash')} ลบบัญชีผู้ใช้</button>`;
}

/* ---------- ตั้งค่า ---------- */
function pageSettings() {
  const s = settings();
  const sw = (key, title, sub) => `<label class="switch-row"><span class="grow"><span class="strong">${title}</span>${sub ? `<br><span class="small muted">${sub}</span>` : ''}</span><span class="switch"><input type="checkbox" data-change="setting" data-k="${key}" ${s[key] ? 'checked' : ''}><span></span></span></label>`;
  const perm = 'Notification' in window ? Notification.permission : 'unsupported';
  return `${header('ตั้งค่าแอป', 'account')}
    <div class="section-title" style="margin-top:6px">การแจ้งเตือน</div>
    <div class="list">
      ${sw('inApp', 'แจ้งเตือนในแอป', 'แสดงแบนเนอร์เมื่อชาร์จเสร็จ เกิดปัญหา หรือการจองเปลี่ยนแปลง')}
      ${sw('push', 'แจ้งเตือนแบบพุช', perm === 'denied' ? '<span style="color:var(--danger)">เบราว์เซอร์บล็อกการแจ้งเตือนไว้ — เปิดสิทธิ์ในการตั้งค่าเบราว์เซอร์</span>' : perm === 'unsupported' ? 'อุปกรณ์นี้ไม่รองรับ' : 'แจ้งเตือนแม้ไม่ได้เปิดแอปอยู่')}
      ${sw('reminder', 'เตือนก่อนเวลาจอง', 'แจ้งเตือน 30 นาทีก่อนเวลาเริ่มการจอง')}
    </div>
    <div class="section-title">การแสดงผล</div>
    <div class="list">
      ${sw('dark', 'โหมดมืด', 'ลดแสงสว่างหน้าจอ เหมาะกับการใช้งานตอนกลางคืน')}
      <div class="switch-row"><span class="grow strong">ภาษา</span><select class="input" style="width:auto;min-height:38px" disabled aria-label="ภาษา"><option>ไทย</option><option>English (เร็ว ๆ นี้)</option></select></div>
    </div>
    <div class="section-title">การชาร์จ</div>
    <div class="card"><div class="row between"><span class="strong">ระดับแบตเตอรี่เป้าหมายเริ่มต้น</span><span class="num strong" id="tgtDef">${s.target}%</span></div>
      <input class="mt" type="range" min="50" max="100" step="5" value="${s.target}" data-change="defTarget" aria-label="ระดับเป้าหมายเริ่มต้น">
      <p class="hint">แนะนำ 80% สำหรับการใช้งานประจำวันเพื่อถนอมแบตเตอรี่และชาร์จได้เร็วกว่า</p></div>
    <div class="section-title">ข้อมูล</div>
    <div class="list">
      <button class="list-item" data-act="resetApp"><span class="li-ic danger">${ic('trash')}</span><span class="grow"><span class="strong">รีเซ็ตข้อมูลต้นแบบ</span><br><span class="small muted">ล้างข้อมูลทั้งหมดในเบราว์เซอร์นี้และเริ่มใหม่</span></span></button>
    </div>`;
}

/* ---------- ประวัติการใช้งาน ---------- */
let historyTab = 'all';
function pageHistory() {
  const sessions = mine('sessions').filter(s => ['completed', 'stopped'].includes(s.status));
  const bookings = mine('bookings').filter(b => !['upcoming', 'active'].includes(b.status));
  const kwh = sessions.reduce((a, s) => a + s.kwh, 0), cost = sessions.reduce((a, s) => a + s.cost, 0);
  const items = [
    ...(historyTab !== 'booking' ? sessions.map(s => ({ t: s.endedAt, kind: 'charge', s })) : []),
    ...(historyTab !== 'charge' ? bookings.map(b => ({ t: b.start, kind: 'booking', b })) : []),
  ].sort((a, b) => b.t - a.t);
  let lastMonth = '';
  const rows = items.map(it => {
    const m = new Date(it.t).toLocaleDateString('th-TH', { month: 'long', year: 'numeric' });
    const head = m !== lastMonth ? `${lastMonth ? '</div>' : ''}<div class="section-title">${m}</div><div class="list">` : '';
    lastMonth = m;
    if (it.kind === 'charge') {
      const s = it.s, st = stationById(s.stationId);
      return head + `<button class="list-item" data-act="receipt" data-id="${s.id}"><span class="li-ic">${ic('zap')}</span><span class="grow"><span class="strong ellipsis" style="display:block">${esc(st.name)}</span><span class="small muted">${fmtDT(s.startedAt)} · ${s.kwh.toFixed(1)} kWh · ${fmtDur(s.simElapsed)}${s.status === 'stopped' ? ' · หยุดเอง' : ''}</span></span><span class="strong num">${baht(s.cost)}</span></button>`;
    }
    const b = it.b, st = stationById(b.stationId), [t, cls] = BK_STATUS[b.status];
    return head + `<div class="list-item"><span class="li-ic info">${ic('calendar')}</span><span class="grow"><span class="strong ellipsis" style="display:block">จอง · ${esc(st.name)}</span><span class="small muted">${fmtDay(b.start)} ${fmtTime(b.start)} น. · ${b.duration} นาที</span></span><span class="pill ${cls}">${t}</span></div>`;
  }).join('') + (items.length ? '</div>' : '');
  return `${header('ประวัติการใช้งาน', 'insights')}
    <div class="stat-grid"><div class="stat"><div class="v">${sessions.length}</div><div class="l">ครั้งที่ชาร์จ</div></div><div class="stat"><div class="v">${kwh.toFixed(1)}</div><div class="l">kWh รวม</div></div><div class="stat"><div class="v">${baht(cost).replace('.00', '')}</div><div class="l">ค่าชาร์จรวม</div></div></div>
    <div class="seg mt">${[['all', 'ทั้งหมด'], ['charge', 'การชาร์จ'], ['booking', 'การจอง']].map(([k, t]) => `<button class="${historyTab === k ? 'on' : ''}" data-act="historyTab" data-v="${k}">${t}</button>`).join('')}</div>
    ${rows || `<div class="empty"><div class="empty-ic">${ic('history', 'lg')}</div><h2>ยังไม่มีประวัติ</h2><p>ประวัติการชาร์จและการจองจะแสดงที่นี่</p></div>`}`;
}
function openReceipt(id) {
  const s = db.sessions.find(x => x.id === id); if (!s) return;
  const st = stationById(s.stationId), c = connById(s.connectorId);
  const pay = db.payments.find(p => p.id === s.paymentId);
  openSheet(`${sheetHead('ใบเสร็จการชาร์จ', `เลขที่ ${esc(s.id.slice(-8).toUpperCase())}`)}
    <div class="card tight">
      <div class="kv"><span class="k">สถานี</span><span class="v">${esc(st.name)}</span></div>
      <div class="kv"><span class="k">หัวชาร์จ</span><span class="v">หัว ${c.no} · ${c.type} ${c.power} kW</span></div>
      <div class="kv"><span class="k">เริ่ม</span><span class="v">${fmtDT(s.startedAt)}</span></div>
      <div class="kv"><span class="k">ระยะเวลา</span><span class="v">${fmtDur(s.simElapsed)}</span></div>
      <div class="kv"><span class="k">แบตเตอรี่</span><span class="v">${s.startSoc}% → ${Math.round(s.soc)}%</span></div>
      <div class="kv"><span class="k">พลังงาน</span><span class="v">${s.kwh.toFixed(2)} kWh × ${baht(s.price)}</span></div>
      <div class="kv"><span class="k">ค่าชาร์จ</span><span class="v">${baht(s.cost)}</span></div>
      ${s.depositApplied ? `<div class="kv"><span class="k">หักมัดจำการจอง</span><span class="v">−${baht(s.depositApplied)}</span></div>` : ''}
      <div class="kv total"><span class="k">ยอดชำระ</span><span class="v">${baht(pay?.amount || 0)}</span></div>
      <div class="kv"><span class="k">ชำระด้วย</span><span class="v">${pay ? esc(methodName(methodById(pay.methodId))) : '-'} ${pay ? payStatusPill(pay.status) : ''}</span></div>
    </div>
    <p class="tiny muted mt">ราคารวมภาษีมูลค่าเพิ่มแล้ว</p>
    <div class="btn-row mt">${pay?.status === 'pending' ? `<button class="btn primary" data-act="payPending" data-id="${pay.id}">ชำระตอนนี้</button>` : ''}<button class="btn" data-act="taxInvoice">${ic('mail')} ขอใบกำกับภาษี</button></div>`, { label: 'ใบเสร็จ' });
}

/* ---------- การแจ้งเตือน ---------- */
function pageNotifications() {
  const list = mine('notifications').sort((a, b) => b.createdAt - a.createdAt);
  const icon = { ok: ['checkCircle', ''], danger: ['alert', 'danger'], warn: ['alert', 'warn'], info: ['bell', 'info'] };
  return `${header('การแจ้งเตือน', 'account')}
    ${list.some(n => !n.read) ? `<div class="row between"><span class="small muted">ยังไม่ได้อ่าน ${list.filter(n => !n.read).length} รายการ</span><button class="link-btn" data-act="readAll">อ่านทั้งหมด</button></div>` : ''}
    <div class="list mt">${list.map(n => `<div class="notif ${n.read ? '' : 'unread'}"><span class="li-ic ${icon[n.type]?.[1] || ''}">${ic(icon[n.type]?.[0] || 'bell')}</span><div class="grow"><div class="strong">${esc(n.title)}</div><div class="small muted">${esc(n.body)}</div><div class="tiny muted mt" style="margin-top:4px">${relAgo(n.createdAt)}</div></div></div>`).join('') || `<div class="empty"><div class="empty-ic">${ic('bell', 'lg')}</div><h2>ไม่มีการแจ้งเตือน</h2></div>`}</div>`;
}

/* ---------- ศูนย์ช่วยเหลือ ---------- */
let faqQuery = '';
function pageHelp() {
  const q = norm(faqQuery);
  const list = FAQ.filter(f => !q || norm(f.q + f.a + f.cat).includes(q));
  const cats = [...new Set(list.map(f => f.cat))];
  return `${header('ศูนย์ช่วยเหลือ', 'account')}
    <div class="search-box" style="box-shadow:none;border:1px solid var(--line)">${ic('search')}<input type="search" placeholder="ค้นหาคำถาม เช่น ยกเลิก, ชำระเงิน" value="${esc(faqQuery)}" data-input="faq" aria-label="ค้นหาคำถาม"></div>
    <div class="section-title">ติดต่อเรา (24 ชั่วโมง)</div>
    <div class="contact-grid">
      <button class="contact" data-act="go" data-to="chat"><span class="li-ic">${ic('chat')}</span>แชทสด</button>
      <a class="contact" href="tel:021234567"><span class="li-ic info">${ic('phone')}</span>โทร 02-123-4567</a>
      <a class="contact" href="mailto:support@flashpoint.example?subject=${encodeURIComponent('ขอความช่วยเหลือ')}"><span class="li-ic gray">${ic('mail')}</span>อีเมล</a>
    </div>
    <div id="faqList">${faqHtml(list, cats)}</div>
    <button class="btn block mt-lg ghost-danger" data-act="go" data-to="report">${ic('flag')} รายงานปัญหาหรือข้อผิดพลาด</button>`;
}
function faqHtml(list, cats) {
  return cats.map(c => `<div class="section-title">${esc(c)}</div><div class="list faq">${list.filter(f => f.cat === c).map(f => `<details><summary>${esc(f.q)}</summary><div class="ans">${esc(f.a)}</div></details>`).join('')}</div>`).join('')
    || `<div class="empty"><h2>ไม่พบคำถามที่ตรงกัน</h2><p>ลองแชทกับเจ้าหน้าที่ของเราได้เลย</p><button class="btn primary" data-act="go" data-to="chat">${ic('chat')} เริ่มแชท</button></div>`;
}

/* ---------- แชท ---------- */
const chatKey = () => db.currentUserId || 'guest';
function chatLog() {
  if (!db.chats[chatKey()]) db.chats[chatKey()] = [{ me: false, text: `สวัสดีค่ะ${me() ? ' คุณ' + me().name.split(' ')[0] : ''} 👋 ทีมงาน Flashpoint ยินดีให้บริการ\nมีอะไรให้ช่วยเหลือเกี่ยวกับการชาร์จ การจอง หรือการชำระเงินไหมคะ?`, t: Date.now() }];
  return db.chats[chatKey()];
}
function pageChat() {
  return `${header('แชทกับเจ้าหน้าที่', 'help')}
    <div class="row small muted" style="margin-top:-4px"><i class="dot" style="color:var(--brand)"></i> ออนไลน์ · ตอบกลับโดยเฉลี่ย 1 นาที</div>
    <div class="chat-log" id="chatLog">${chatLog().map(msgHtml).join('')}</div>
    <div class="quick" id="quick">${['ยกเลิกการจอง', 'หัวชาร์จไม่จ่ายไฟ', 'คืนเงินมัดจำ', 'ยอดค้างชำระ'].map(q => `<button class="chip" data-act="chatQuick" data-v="${q}">${q}</button>`).join('')}</div>
    <form class="chat-input" data-form="chat"><input class="input" name="msg" placeholder="พิมพ์ข้อความ…" autocomplete="off" aria-label="ข้อความ" maxlength="500"><button class="btn primary" type="submit" aria-label="ส่ง">${ic('send')}</button></form>`;
}
const msgHtml = m => `<div class="msg ${m.me ? 'me' : 'bot'}">${esc(m.text)}<span class="t">${fmtTime(m.t)}</span></div>`;
function botReply(text) {
  const t = text.toLowerCase();
  if (/ยกเลิก|แก้ไข|เลื่อน/.test(t)) return 'คุณสามารถยกเลิกหรือแก้ไขการจองได้ที่แท็บ "การจอง" ค่ะ หากยกเลิกก่อนเวลาเริ่มอย่างน้อย 1 ชั่วโมงจะได้รับมัดจำ 20 บาทคืนเต็มจำนวน';
  if (/ไม่จ่ายไฟ|ไม่ชาร์จ|เสีย|ปัญหา|error|หยุด/.test(t)) return 'ขออภัยในความไม่สะดวกค่ะ 🙏 รบกวนลองถอดและเสียบหัวชาร์จใหม่ แล้วกด "ลองอีกครั้ง" ในหน้าชาร์จ หากยังไม่ได้ เจ้าหน้าที่ภาคสนามสามารถรีสตาร์ทเครื่องจากระยะไกลได้ ช่วยแจ้งชื่อสถานีและหมายเลขหัวชาร์จด้วยนะคะ';
  if (/คืนเงิน|refund|มัดจำ/.test(t)) return 'เงินมัดจำที่คืนจะเข้าบัญชีภายใน 3–7 วันทำการตามรอบของธนาคารผู้ออกบัตรค่ะ ตรวจสอบสถานะได้ที่ แท็บชำระเงิน > ประวัติธุรกรรม > คืนเงิน';
  if (/ค้าง|ชำระ|จ่าย|บัตร|เงิน/.test(t)) return 'รายการค้างชำระสามารถชำระได้ที่แท็บ "ชำระเงิน" โดยกดปุ่ม "ชำระ" ที่รายการนั้น รองรับบัตร พร้อมเพย์ และ e-Wallet ค่ะ';
  if (/จอง/.test(t)) return 'จองได้โดยแตะสถานีบนแผนที่ > "จองล่วงหน้า" เลือกหัวชาร์จ วันที่และเวลา จองล่วงหน้าได้สูงสุด 7 วันค่ะ';
  if (/ขอบคุณ|thank/.test(t)) return 'ยินดีค่ะ 😊 ขอให้เดินทางปลอดภัยนะคะ';
  return 'รับทราบค่ะ ขณะนี้กำลังส่งต่อเรื่องให้เจ้าหน้าที่ดูแล จะตอบกลับภายในไม่กี่นาทีนะคะ หากเร่งด่วนโทร 02-123-4567 ได้ตลอด 24 ชั่วโมงค่ะ';
}
function sendChat(text) {
  text = text.trim(); if (!text) return;
  const log = chatLog();
  log.push({ me: true, text, t: Date.now() }); save();
  const box = $('#chatLog'); if (!box) return;
  box.insertAdjacentHTML('beforeend', msgHtml(log[log.length - 1]) + '<div class="msg bot typing" id="typing"><span></span><span></span><span></span></div>');
  box.scrollTop = box.scrollHeight;
  setTimeout(() => {
    log.push({ me: false, text: botReply(text), t: Date.now() }); save();
    $('#typing')?.remove();
    const b = $('#chatLog'); if (b) { b.insertAdjacentHTML('beforeend', msgHtml(log[log.length - 1])); b.scrollTop = b.scrollHeight; }
  }, 1100);
}

/* ---------- รายงานปัญหา ---------- */
const REPORT_STATUS = { received: ['รับเรื่องแล้ว', 'info'], progress: ['กำลังดำเนินการ', 'warn'], resolved: ['แก้ไขแล้ว', 'ok'] };
function reportStatus(r) { if (r.status === 'resolved') return 'resolved'; return Date.now() - r.createdAt > 2 * MIN ? 'progress' : 'received'; }
function pageReport(stationId) {
  const mineR = db.currentUserId ? mine('reports').sort((a, b) => b.createdAt - a.createdAt) : [];
  return `${header('รายงานปัญหา', 'help')}
    <form class="card" data-form="report" novalidate>
      <div class="field"><label for="rc">ประเภทปัญหา</label><select class="input" id="rc" name="category" required><option value="">— เลือกประเภท —</option>${REPORT_CATEGORIES.map(c => `<option>${esc(c)}</option>`).join('')}</select></div>
      <div class="field"><label for="rs">สถานีที่เกี่ยวข้อง (ถ้ามี)</label><select class="input" id="rs" name="station"><option value="">— ไม่ระบุ —</option>${STATIONS.map(s => `<option value="${s.id}" ${s.id === stationId ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>
      <div class="field"><label for="rsub">หัวข้อ</label><input class="input" id="rsub" name="subject" maxlength="100" required placeholder="สรุปปัญหาสั้น ๆ"></div>
      <div class="field"><label for="rd">รายละเอียด</label><textarea class="input" id="rd" name="desc" maxlength="1000" required placeholder="เกิดอะไรขึ้น เมื่อไหร่ หัวชาร์จหมายเลขใด"></textarea></div>
      <div class="field"><label for="ra">แนบรูปภาพ (ไม่บังคับ)</label><input class="input" id="ra" name="file" type="file" accept="image/*"><span class="hint">ภาพหน้าจอหรือรูปถ่ายตู้ชาร์จ ขนาดไม่เกิน 5 MB</span></div>
      ${me() ? '' : `<div class="field"><label for="rem">อีเมลสำหรับติดต่อกลับ</label><input class="input" id="rem" name="email" type="email" required></div>`}
      <div class="form-err mt" hidden></div>
      <button class="btn primary block mt" type="submit">${ic('send')} ส่งรายงาน</button>
    </form>
    ${mineR.length ? `<div class="section-title">รายงานของฉัน</div><div class="list">${mineR.map(r => { const [t, c] = REPORT_STATUS[reportStatus(r)]; return `<div class="list-item"><span class="li-ic warn">${ic('flag')}</span><span class="grow"><span class="strong">${esc(r.subject)}</span><br><span class="small muted">#${esc(r.id)} · ${esc(r.category)}${r.stationId ? ' · ' + esc(stationById(r.stationId)?.name) : ''} · ${relAgo(r.createdAt)}</span></span><span class="pill ${c}">${t}</span></div>`; }).join('')}</div>` : ''}`;
}

/* ---------- Home ---------- */
let promoTimer = null, promoIdx = 0;
const fmtNum = n => Number(n).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function pageHome() {
  const u = me();
  const s = u ? activeSession() : null;
  const next = u ? mine('bookings').filter(b => b.status === 'upcoming').sort((a, b) => a.start - b.start)[0] : null;
  const pendingN = u ? mine('payments').filter(p => p.status === 'pending').length : 0;
  const R = 24, C = 2 * Math.PI * R;
  return `<div class="home-head">
      <div class="home-top">
        <div class="brand"><img src="assets/flashpoint-mark.png" alt=""><span class="brand-word">FLASHPOINT</span></div>
        <button class="wallet-pill" data-act="${u ? 'go' : 'loginFrom'}" data-to="wallet" aria-label="Flashpoint Wallet">
          <span class="wp-l">Wallet</span><span class="wp-r">${ic('wallet')}<b class="num">${u ? fmtNum(u.wallet || 0) : '—'}</b></span></button>
        <button class="icon-btn bell home-bell" data-act="go" data-to="notifications" aria-label="การแจ้งเตือน">${ic('bell')}</button>
      </div>
      <p class="home-hi">${u ? `สวัสดี คุณ${esc(u.name.split(' ')[0])} 👋 พร้อมชาร์จแล้วหรือยัง?` : 'ค้นหา จอง และชำระค่าชาร์จรถไฟฟ้าในแอปเดียว'}</p>
    </div>
    <div class="promo-wrap">
      <div class="promo-track" id="promoTrack">${PROMOS.map((p, i) => `
        <button class="promo ${p.cls}" data-act="promo" data-i="${i}" aria-label="${esc(p.title)}">
          <span class="tag">${esc(p.tag)}</span>
          <span class="p-title">${esc(p.title)}</span>
          <span class="p-big"><b>${esc(p.big)}</b>${p.unit ? `<span>${esc(p.unit)}</span>` : ''}</span>
          <span class="p-sub">${esc(p.sub)}</span>
          <span class="p-foot"><span>${esc(p.foot)}</span><span class="p-cta">${esc(p.cta)}</span></span>
        </button>`).join('')}</div>
      <div class="dots" id="promoDots">${PROMOS.map((_, i) => `<button data-act="promoDot" data-i="${i}" class="${i === promoIdx ? 'on' : ''}" aria-label="แบนเนอร์ ${i + 1}"></button>`).join('')}</div>
    </div>
    ${s ? `<button class="card live-card" data-act="go" data-to="charging">
      <div class="mini-ring"><svg viewBox="0 0 58 58"><circle cx="29" cy="29" r="${R}" fill="none" stroke="var(--line)" stroke-width="6"/><circle id="hcRing" cx="29" cy="29" r="${R}" fill="none" stroke="${s.status === 'fault' ? 'var(--danger)' : 'var(--brand)'}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - s.soc / 100)}"/></svg><b class="num" id="hcSoc">${Math.floor(s.soc)}%</b></div>
      <div class="grow"><div class="strong">${s.status === 'fault' ? '⚠️ การชาร์จเกิดปัญหา' : s.status === 'connecting' ? 'กำลังเชื่อมต่อ…' : '⚡ กำลังชาร์จ'}</div>
        <div class="small muted ellipsis">${esc(stationById(s.stationId).name)}</div>
        <div class="small num"><span id="hcKw">${s.power.toFixed(1)}</span> kW · <span id="hcCost">${baht(s.cost)}</span></div></div>${ic('chevR', 'li-chev')}</button>` : ''}
    ${next ? `<button class="card live-card" style="box-shadow:none;border-color:var(--line)" data-act="go" data-to="bookings">
      <div class="li-ic info">${ic('calendar')}</div>
      <div class="grow"><div class="strong">การจองถัดไป · ${relUntil(next.start - Date.now())}</div>
        <div class="small muted ellipsis">${esc(stationById(next.stationId).name)} · หัว ${connById(next.connectorId).no}</div>
        <div class="small">${fmtDay(next.start)} ${fmtTime(next.start)} น.</div></div>${ic('chevR', 'li-chev')}</button>` : ''}
    <div class="quick-grid">
      <button class="quick" data-act="go" data-to="map"><span class="q-ic">${ic('search')}</span>ค้นหาสถานี</button>
      <button class="quick" data-act="go" data-to="bookings"><span class="q-ic">${ic('calendar')}</span>การจอง</button>
      <button class="quick" data-act="go" data-to="wallet"><span class="q-ic acc">${ic('wallet')}${pendingN ? `<span class="badge">${pendingN}</span>` : ''}</span>ชำระเงิน</button>
      <button class="quick" data-act="go" data-to="help"><span class="q-ic">${ic('help')}</span>ช่วยเหลือ</button>
    </div>
    <div class="section-title" style="margin-top:26px">ความเคลื่อนไหว</div>
    ${NEWS.map(n => `<button class="news" data-act="news" data-id="${n.id}">
      <span class="news-thumb ${n.cls}">${ic(n.icon)}<small>FLASHPOINT</small></span>
      <span class="grow"><span class="n-title">${esc(n.title)}</span><span class="n-ex">${esc(n.excerpt)}</span><span class="n-date" style="display:block">${new Date(n.date).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })} · ${esc(n.tag)}</span></span></button>`).join('')}`;
}
function mountHome() {
  page().classList.add('home-page');
  const track = $('#promoTrack'); if (!track) return;
  track.scrollLeft = promoIdx * track.clientWidth;
  const setDots = () => $$('#promoDots button').forEach((d, i) => d.classList.toggle('on', i === promoIdx));
  track.addEventListener('scroll', () => { const i = Math.round(track.scrollLeft / track.clientWidth); if (i !== promoIdx) { promoIdx = i; setDots(); } }, { passive: true });
  let paused = false;
  track.addEventListener('pointerdown', () => { paused = true; });
  track.addEventListener('pointerup', () => { setTimeout(() => { paused = false; }, 4000); });
  clearInterval(promoTimer);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    promoTimer = setInterval(() => {
      if (paused || sheets.length || !document.body.contains(track)) return;
      promoIdx = (promoIdx + 1) % PROMOS.length;
      track.scrollTo({ left: promoIdx * track.clientWidth, behavior: 'smooth' });
      setDots();
    }, 5000);
  }
}
function updateHomeLive() {
  const s = activeSession(); if (!s || !$('#hcSoc')) return;
  const C = 2 * Math.PI * 24;
  $('#hcSoc').textContent = Math.floor(s.soc) + '%';
  $('#hcRing')?.setAttribute('stroke-dashoffset', C * (1 - s.soc / 100));
  $('#hcKw').textContent = s.power.toFixed(1);
  $('#hcCost').textContent = baht(s.cost);
}
function openNews(id) {
  const n = NEWS.find(x => x.id === id); if (!n) return;
  openSheet(`<div class="news-thumb ${n.cls}" style="width:100%;height:150px;border-radius:18px;margin-top:6px">${ic(n.icon)}<small>FLASHPOINT</small></div>
    ${sheetHead(esc(n.title), `${new Date(n.date).toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' })} · ${esc(n.tag)}`)}
    <p style="line-height:1.7">${esc(n.body)}</p>
    ${n.id === 'nw1' ? `<button class="btn primary block mt-lg" data-act="focusStation" data-id="s19">${ic('pin')} ดูสถานีบนแผนที่</button>` : ''}`, { label: n.title });
}
function runPromo(i) {
  const p = PROMOS[i]; if (!p) return;
  if (p.act === 'station') focusStation(p.id);
  else if (p.act === 'topup') { if (me()) openTopUp(); else requireLogin(openTopUp); }
  else go(p.act);
}

/* ---------- Wallet top-up ---------- */
function openTopUp() {
  const u = me(); if (!u) { requireLogin(openTopUp); return; }
  let amt = 500;
  const bonusOf = a => a >= 500 ? Math.min(r2(a * 0.05), 200) : 0;
  const sh = openSheet('', { label: 'เติมเงิน Wallet' });
  const paint = () => sh.set(`${sheetHead('เติมเงิน Flashpoint Wallet', `คงเหลือ ${baht(u.wallet || 0)}`)}
    <div class="lbl strong">เลือกจำนวนเงิน</div>
    <div class="opt-grid mt">${[100, 300, 500, 1000].map(a => `<button class="opt ${amt === a ? 'on' : ''}" data-s="amt" data-v="${a}"><span class="t num">${baht(a)}</span><span class="s">${bonusOf(a) ? `รับเพิ่ม ${baht(bonusOf(a))}` : '&nbsp;'}</span></button>`).join('')}</div>
    <div class="card tight mt-lg">
      <div class="kv"><span class="k">ชำระ</span><span class="v">${baht(amt)}</span></div>
      <div class="kv"><span class="k">โบนัส (5% เมื่อเติม 500 ขึ้นไป)</span><span class="v">+${baht(bonusOf(amt))}</span></div>
      <div class="kv total"><span class="k">ยอดใน Wallet หลังเติม</span><span class="v">${baht(r2((u.wallet || 0) + amt + bonusOf(amt)))}</span></div>
    </div>
    <div class="sheet-foot"><button class="btn primary block" data-s="go">${ic('topup')} เติมเงิน ${baht(amt)}</button></div>`);
  paint();
  sh.body.addEventListener('click', async e => {
    const b = e.target.closest('[data-s]'); if (!b) return;
    if (b.dataset.s === 'amt') { amt = +b.dataset.v; paint(); return; }
    if (b.dataset.s !== 'go') return;
    const res = await openPay({ amount: amt, title: 'เติมเงิน Wallet', desc: 'Flashpoint Wallet', allowWallet: false });
    if (!res.ok) return;
    const bonus = bonusOf(amt);
    u.wallet = r2((u.wallet || 0) + amt + bonus);
    db.payments.push({ id: uid('pay'), userId: u.id, kind: 'topup', amount: amt, status: 'paid', methodId: res.methodId, desc: `เติมเงิน Flashpoint Wallet${bonus ? ` (+โบนัส ${baht(bonus)})` : ''}`, refId: null, createdAt: Date.now(), paidAt: Date.now() });
    save(); closeSheet(sh);
    notify(u.id, { type: 'ok', title: 'เติมเงินสำเร็จ', body: `Wallet คงเหลือ ${baht(u.wallet)}`, icon: 'wallet' });
    render();
  });
}

/* ---------- Scan (สแกน QR ที่ตู้ชาร์จ) ---------- */
const connCode = c => `FP-${c.id.toUpperCase()}`;
function onScan() {
  if (!me()) { requireLogin(onScan); return; }
  const v = currentChargeView();
  if (v) { go('charging'); return; }
  openScan();
}
function openScan() {
  const near = filteredStations().filter(st => summary(st).avail > 0).slice(0, 3);
  const sh = openSheet(`${sheetHead('สแกนเพื่อเริ่มชาร์จ', 'สแกน QR Code ที่ตู้ชาร์จ หรือกรอกรหัสหัวชาร์จ')}
    <div class="viewfinder" aria-hidden="true"><i></i><i></i><i></i><i></i><span class="vf-ic">${ic('qr')}</span><span class="beam"></span></div>
    <button class="btn soft block" data-s="sim">${ic('scan')} จำลองการสแกน (หัวว่างที่ใกล้ที่สุด)</button>
    <form class="row mt" data-local="code" novalidate>
      <input class="input grow num" name="code" placeholder="รหัสหัวชาร์จ เช่น FP-S1-1" autocomplete="off" aria-label="รหัสหัวชาร์จ" style="text-transform:uppercase">
      <button class="btn primary" type="submit">ตกลง</button>
    </form>
    <div class="form-err mt" hidden></div>
    <div class="section-title">หัวชาร์จว่างใกล้คุณ</div>
    <div class="card tight">${near.map(st => { const c = st.connectors.find(x => connStatus(x) === 'available'); return `<button class="st-card" data-s="pick" data-st="${st.id}" data-c="${c.id}"><div class="st-logo">${ic('zap', 'fill')}</div><div class="grow"><div class="strong ellipsis">${esc(st.name)}</div><div class="small muted">${fmtKm(distanceTo(st))} · หัว ${c.no} ${c.type} ${c.power} kW</div><div class="code-chip">${connCode(c)}</div></div>${ic('chevR', 'li-chev')}</button>`; }).join('') || '<p class="muted small">ไม่มีหัวชาร์จว่างในขณะนี้</p>'}</div>
    <p class="hint mt">ในแอปจริง ปุ่มนี้จะเปิดกล้องเพื่ออ่าน QR Code บนตู้ชาร์จ</p>`, { label: 'สแกนเพื่อเริ่มชาร์จ' });
  const start = (stId, cId) => { closeSheet(sh); setTimeout(() => openStartCharge(stId, null, cId), 280); };
  sh.body.addEventListener('click', e => {
    const b = e.target.closest('[data-s]'); if (!b) return;
    if (b.dataset.s === 'pick') start(b.dataset.st, b.dataset.c);
    if (b.dataset.s === 'sim') { const st = near[0]; if (!st) { toast('ไม่มีหัวชาร์จว่างในขณะนี้', 'warn'); return; } toast('สแกนสำเร็จ: ' + esc(connCode(st.connectors.find(x => connStatus(x) === 'available'))), 'ok', 'qr'); start(st.id, st.connectors.find(x => connStatus(x) === 'available').id); }
  });
  sh.body.addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target, code = f.elements.code.value.trim().toUpperCase().replace(/\s+/g, '');
    const id = code.replace(/^FP-?/, '').toLowerCase();
    const c = connById(id), err = $('.form-err', sh.body);
    if (!c) { err.textContent = 'ไม่พบรหัสหัวชาร์จนี้ ตรวจสอบรหัสบนตู้ชาร์จอีกครั้ง'; err.hidden = false; return; }
    if (connStatus(c) !== 'available') { err.textContent = `หัวชาร์จ ${connCode(c)} ${STATUS_TXT[connStatus(c)][0]} ไม่สามารถเริ่มชาร์จได้`; err.hidden = false; return; }
    start(stationOfConn(c.id).id, c.id);
  });
}

/* ---------- Insights ---------- */
function pageInsights() {
  const ss = mine('sessions').filter(s => ['completed', 'stopped'].includes(s.status));
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1); return { start: d.getTime(), end: new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime(), label: d.toLocaleDateString('th-TH', { month: 'short' }), full: d.toLocaleDateString('th-TH', { month: 'long', year: 'numeric' }) }; });
  months.forEach(m => { const inM = ss.filter(s => s.startedAt >= m.start && s.startedAt < m.end); m.kwh = r2(inM.reduce((a, s) => a + s.kwh, 0)); m.cost = r2(inM.reduce((a, s) => a + s.cost, 0)); m.n = inM.length; });
  const cur = months[5];
  const kwhAll = ss.reduce((a, s) => a + s.kwh, 0), costAll = ss.reduce((a, s) => a + s.cost, 0);
  const dcKwh = ss.filter(s => connById(s.connectorId).kind === 'DC').reduce((a, s) => a + s.kwh, 0);
  const dcPct = kwhAll ? Math.round(dcKwh / kwhAll * 100) : 0;
  const favCount = {}; ss.forEach(s => { favCount[s.stationId] = (favCount[s.stationId] || 0) + 1; });
  const fav = Object.entries(favCount).sort((a, b) => b[1] - a[1])[0];
  const avgMin = ss.length ? ss.reduce((a, s) => a + s.simElapsed, 0) / ss.length : 0;
  // แผนภูมิแท่ง kWh รายเดือน (ชุดข้อมูลเดียว → สีเดียว ไม่ต้องมีคำอธิบายสัญลักษณ์)
  const W = 320, H = 190, padL = 30, padB = 22, padT = 18, plotW = W - padL, plotH = H - padB - padT;
  const max = Math.max(10, ...months.map(m => m.kwh));
  const step = Math.ceil(max / 4 / 10) * 10, top = step * 4;
  const bw = plotW / 6 * 0.56, gap = plotW / 6;
  const y = v => padT + plotH - (v / top) * plotH;
  const barPath = (x, v) => { const h = Math.max(0, plotH - (y(v) - padT)); if (h < 1) return ''; const r = Math.min(4, h); const yt = y(v); return `M${x},${padT + plotH}V${yt + r}Q${x},${yt} ${x + r},${yt}H${x + bw - r}Q${x + bw},${yt} ${x + bw},${yt + r}V${padT + plotH}Z`; };
  const svg = `<svg class="bars" viewBox="0 0 ${W} ${H}" role="img" aria-label="พลังงานที่ชาร์จรายเดือน 6 เดือนล่าสุด">
    ${[0, 1, 2, 3, 4].map(i => `<line class="grid" x1="${padL}" x2="${W}" y1="${y(step * i)}" y2="${y(step * i)}"/><text class="axis-t" x="${padL - 6}" y="${y(step * i) + 4}" text-anchor="end">${step * i}</text>`).join('')}
    ${months.map((m, i) => { const x = padL + i * gap + (gap - bw) / 2; return `<rect class="hit" x="${padL + i * gap}" y="${padT}" width="${gap}" height="${plotH}" tabindex="0" data-tip="${esc(m.full)}: ${m.kwh} kWh · ${m.n} ครั้ง · ${baht(m.cost)}"/><path class="bar ${i === 5 ? 'cur' : ''}" d="${barPath(x, m.kwh)}"/>${i === 5 || m.kwh === Math.max(...months.map(z => z.kwh)) ? `<text class="val" x="${x + bw / 2}" y="${y(m.kwh) - 5}" text-anchor="middle">${Math.round(m.kwh)}</text>` : ''}<text class="axis-t" x="${x + bw / 2}" y="${H - 5}" text-anchor="middle">${m.label}</text>`; }).join('')}
  </svg>`;
  return `${header('Insights')}
    <div class="card hero">
      <div class="small muted">เดือนนี้ · ${esc(cur.full)}</div>
      <div class="row" style="align-items:baseline;gap:6px;margin-top:2px"><span class="num" style="font-size:34px;font-weight:700">${cur.kwh.toFixed(1)}</span><span>kWh</span></div>
      <div class="stat-grid mt"><div class="stat"><div class="v">${cur.n}</div><div class="l">ครั้งที่ชาร์จ</div></div><div class="stat"><div class="v">${baht(cur.cost).replace('.00', '')}</div><div class="l">ค่าชาร์จ</div></div><div class="stat"><div class="v">${(cur.kwh * 0.45).toFixed(0)}</div><div class="l">kg CO₂ ที่ลดได้*</div></div></div>
    </div>
    <div class="section-title">พลังงานที่ชาร์จ (kWh) รายเดือน</div>
    <div class="card chart-card" style="position:relative" id="chartBox">${svg}
      <details class="table-view"><summary>ดูเป็นตาราง</summary><table><thead><tr><th>เดือน</th><th>ครั้ง</th><th>kWh</th></tr></thead><tbody>${months.map(m => `<tr><td>${esc(m.full)}</td><td>${m.n}</td><td>${m.kwh.toFixed(1)}</td></tr>`).join('')}</tbody></table></details>
    </div>
    <div class="section-title">สัดส่วนการชาร์จ (ตามพลังงาน)</div>
    <div class="card">
      <div class="split-bar" role="img" aria-label="ชาร์จเร็ว DC ${dcPct}% ชาร์จปกติ AC ${100 - dcPct}%">${dcPct ? `<span class="dc" style="width:${dcPct}%${dcPct === 100 ? ';border-radius:7px' : ''}"></span>` : ''}${100 - dcPct ? `<span class="ac" style="width:${100 - dcPct}%${dcPct === 0 ? ';border-radius:7px' : ''}"></span>` : ''}</div>
      <div class="legend"><span><i style="background:var(--brand)"></i>ชาร์จเร็ว DC <b>${dcPct}%</b></span><span><i style="background:var(--accent)"></i>ชาร์จปกติ AC <b>${100 - dcPct}%</b></span></div>
    </div>
    <div class="section-title">ภาพรวมทั้งหมด</div>
    <div class="stat-grid two">
      <div class="stat"><div class="v">${kwhAll.toFixed(0)} kWh</div><div class="l">พลังงานรวม (${ss.length} ครั้ง)</div></div>
      <div class="stat"><div class="v">${baht(kwhAll ? costAll / kwhAll : 0)}</div><div class="l">ราคาเฉลี่ยต่อ kWh</div></div>
      <div class="stat"><div class="v">${fmtDur(avgMin)}</div><div class="l">เวลาชาร์จเฉลี่ย</div></div>
      <div class="stat"><div class="v">${(kwhAll * 0.45).toFixed(0)} kg</div><div class="l">CO₂ ที่ลดได้รวม*</div></div>
    </div>
    ${fav ? `<div class="card mt row"><div class="li-ic">${ic('star')}</div><div class="grow"><div class="small muted">สถานีที่ใช้บ่อยที่สุด</div><div class="strong">${esc(stationById(fav[0]).name)}</div><div class="small muted">${fav[1]} ครั้ง</div></div><button class="btn sm" data-act="focusStation" data-id="${fav[0]}">${ic('nav', 'sm')} ไป</button></div>` : ''}
    <p class="tiny muted mt">* ประมาณการเทียบกับรถยนต์สันดาปที่ระยะทางเท่ากัน</p>
    <button class="btn block mt" data-act="go" data-to="history">${ic('history')} ประวัติการใช้งานทั้งหมด</button>`;
}
function mountInsights() {
  const box = $('#chartBox'); if (!box) return;
  const tip = document.createElement('div'); tip.className = 'chart-tip'; tip.hidden = true; box.append(tip);
  const show = el => { const r = el.getBoundingClientRect(), b = box.getBoundingClientRect(), bar = el.nextElementSibling.getBoundingClientRect(); tip.textContent = el.dataset.tip; tip.style.left = (r.left - b.left + r.width / 2) + 'px'; tip.style.top = (Math.min(bar.top, r.bottom - 10) - b.top) + 'px'; tip.hidden = false; };
  $$('.hit', box).forEach(el => { el.addEventListener('pointerenter', () => show(el)); el.addEventListener('focus', () => show(el)); el.addEventListener('click', () => show(el)); el.addEventListener('pointerleave', () => { tip.hidden = true; }); el.addEventListener('blur', () => { tip.hidden = true; }); });
}

const PAGES = { home: pageHome, insights: pageInsights, bookings: pageBookings, charging: pageCharging, wallet: pageWallet, account: pageAccount, login: pageLogin, profile: pageProfile, settings: pageSettings, history: pageHistory, notifications: pageNotifications, help: pageHelp, chat: pageChat, report: pageReport };
const PAGE_MOUNT = {
  home: mountHome,
  insights: mountInsights,
  chat: () => { const b = $('#chatLog'); b.scrollTop = b.scrollHeight; page().classList.add('chat-page'); },
  notifications: () => { if (db.currentUserId) { mine('notifications').forEach(n => { n.read = true; }); save(); setTimeout(updateBadges, 0); } },
  charging: () => { lastChargeStatus = currentChargeView()?.status ?? null; },
};

/* =========================================================
   Global event delegation
   ========================================================= */
const ACTIONS = {
  scan: () => { closeAllSheets(); onScan(); },
  topup: () => openTopUp(),
  promo: el => runPromo(+el.dataset.i),
  promoDot: el => { promoIdx = +el.dataset.i; const t = $('#promoTrack'); t?.scrollTo({ left: promoIdx * t.clientWidth, behavior: 'smooth' }); $$('#promoDots button').forEach((d, i) => d.classList.toggle('on', i === promoIdx)); },
  news: el => openNews(el.dataset.id),
  go: el => { closeAllSheets(); go(el.dataset.to); },
  closeSheet: () => closeSheet(),
  loginFrom: () => { afterLogin = location.hash.slice(1); go('login'); },
  // map
  openFilters, openList, locate,
  clearSearch: () => { $('#q').value = ''; filters.q = ''; applyFilters(); $('#q').focus(); },
  chipSpeed: el => { filters.speed = el.dataset.v; applyFilters(); },
  chipAvail: () => { filters.availableOnly = !filters.availableOnly; applyFilters(); },
  chipOpen: () => { filters.openNow = !filters.openNow; applyFilters(); },
  chipPlug: el => { const v = el.dataset.v, i = filters.plugs.indexOf(v); i < 0 ? filters.plugs.push(v) : filters.plugs.splice(i, 1); applyFilters(); },
  resetFilters: () => { Object.assign(filters, { q: '', speed: 'all', plugs: [], availableOnly: false, openNow: false, amenities: [] }); $('#q').value = ''; applyFilters(); closeAllSheets(); },
  focusStation: el => { closeAllSheets(); $('#suggest').hidden = true; $('#q').blur(); focusStation(el.dataset.id); },
  searchArea: el => { $('#q').value = el.dataset.v; filters.q = el.dataset.v; $('#q').blur(); applyFilters(); $('#suggest').hidden = true; fitTo(filteredStations()); },
  book: el => openBooking(el.dataset.id),
  startCharge: el => openStartCharge(el.dataset.id),
  // bookings
  bookingTab: el => { bookingTab = el.dataset.v; render(); },
  editBooking: el => openBooking(null, el.dataset.id),
  cancelBooking: el => cancelBooking(el.dataset.id),
  checkIn: el => openStartCharge(null, el.dataset.id),
  // charging
  stopCharge: stopCharging,
  simFault: simulateFault,
  retryCharge: () => { const s = activeSession(); if (s?.status === 'fault') { s.status = 'charging'; s.faultMsg = ''; save(); toast('กำลังเริ่มจ่ายไฟใหม่…', 'ok', 'zap'); updateBadges(); render(); } },
  simSpeed: el => { const u = me(); if (u) { u.settings.simSpeed = +el.dataset.v; save(); render(); } },
  dismissSession: el => { const s = db.sessions.find(x => x.id === el.dataset.id); if (s) { s.dismissed = true; save(); render(); } },
  receipt: el => openReceipt(el.dataset.id),
  taxInvoice: () => toast(`ส่งคำขอใบกำกับภาษีไปยัง ${esc(me()?.email || 'อีเมลของคุณ')} แล้ว`, 'ok', 'mail'),
  // wallet
  walletTab: el => { walletTab = el.dataset.v; render(); },
  payPending: el => { closeAllSheets(); payPending(el.dataset.id); },
  addMethod: () => openAddMethod(),
  defaultMethod: el => { mine('methods').forEach(m => { m.isDefault = m.id === el.dataset.id; }); save(); toast('ตั้งเป็นช่องทางหลักแล้ว', 'ok'); render(); },
  removeMethod: async el => {
    const m = db.methods.find(x => x.id === el.dataset.id); if (!m) return;
    if (!await confirmDialog({ title: 'ลบช่องทางชำระเงิน?', body: esc(methodName(m)), ok: 'ลบ', danger: true })) return;
    db.methods = db.methods.filter(x => x.id !== m.id);
    if (m.isDefault) { const n = mine('methods')[0]; if (n) n.isDefault = true; }
    save(); render();
  },
  // account
  authTab: el => { authTab = el.dataset.v; render(); },
  social: el => openSocial(el.dataset.v),
  demoLogin: () => { const u = db.users.find(x => x.email === DEMO_EMAIL); if (u) signIn(u); else toast('บัญชีตัวอย่างถูกลบไปแล้ว', 'warn'); },
  forgot: () => { const e = $('#le')?.value.trim(); toast(EMAIL_RE.test(e || '') ? `ถ้ามีบัญชี ${esc(e)} ระบบจะส่งลิงก์ตั้งรหัสผ่านใหม่ไปให้` : 'กรอกอีเมลก่อน แล้วกด "ลืมรหัสผ่าน?" อีกครั้ง', 'info', 'mail'); },
  logout: async () => { if (await confirmDialog({ title: 'ออกจากระบบ?', ok: 'ออกจากระบบ' })) signOut(); },
  historyTab: el => { historyTab = el.dataset.v; render(); },
  readAll: () => { mine('notifications').forEach(n => { n.read = true; }); save(); render(); },
  resetApp: async () => {
    if (!await confirmDialog({ title: 'รีเซ็ตข้อมูลทั้งหมด?', body: 'บัญชี การจอง ประวัติ และการตั้งค่าในเบราว์เซอร์นี้จะถูกลบ และกลับไปใช้ข้อมูลตัวอย่าง ไม่สามารถย้อนกลับได้', ok: 'รีเซ็ต', danger: true })) return;
    localStorage.removeItem(KEY); db = seed(); save(); applyTheme(); drawMarkers(); go('home'); toast('รีเซ็ตข้อมูลแล้ว', 'ok');
  },
  deleteAccount: async () => {
    const u = me(); if (!u) return;
    if (activeSession()) { toast('ไม่สามารถลบบัญชีระหว่างกำลังชาร์จ', 'danger'); return; }
    if (!await confirmDialog({ title: 'ลบบัญชีถาวร?', body: 'ข้อมูลส่วนตัว ช่องทางชำระเงิน และการจองที่ยังไม่ถึงจะถูกลบ (ประวัติธุรกรรมจะถูกเก็บตามที่กฎหมายกำหนด) ไม่สามารถย้อนกลับได้', ok: 'ลบบัญชี', danger: true })) return;
    db.bookings.filter(b => b.userId === u.id && b.status === 'upcoming').forEach(b => { b.status = 'cancelled'; });
    db.methods = db.methods.filter(m => m.userId !== u.id);
    db.users = db.users.filter(x => x.id !== u.id);
    db.currentUserId = null; save(); toast('ลบบัญชีแล้ว'); go('home');
  },
  chatQuick: el => sendChat(el.dataset.v),
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = ACTIONS[el.dataset.act];
  if (fn) { if (el.tagName !== 'A') e.preventDefault(); fn(el, e); }
});

const CHANGES = {
  setTarget: el => { const s = activeSession(); if (s) { s.targetSoc = +el.value; s.near = false; save(); $('#tgtVal').textContent = el.value + '%'; } },
  setting: async el => {
    const u = me(), s = u ? u.settings : db.guestSettings, k = el.dataset.k;
    if (k === 'push' && el.checked) {
      if (!('Notification' in window)) { el.checked = false; toast('อุปกรณ์นี้ไม่รองรับการแจ้งเตือนแบบพุช', 'warn'); return; }
      const p = await Notification.requestPermission();
      if (p !== 'granted') { el.checked = false; toast('ไม่ได้รับอนุญาตให้แสดงการแจ้งเตือน', 'warn'); render(); return; }
    }
    s[k] = el.checked; save();
    if (k === 'dark') applyTheme();
    toast('บันทึกการตั้งค่าแล้ว', 'ok');
  },
  defTarget: el => { const u = me(); if (u) { u.settings.target = +el.value; save(); $('#tgtDef').textContent = el.value + '%'; } },
  modelPick: el => { const m = EV_MODELS.find(x => x.model === el.value); const f = el.form; if (m && f) { f.battery.value = m.battery; f.plug.value = m.plug; } },
};
document.addEventListener('change', e => { const k = e.target.dataset?.change; if (k && CHANGES[k]) CHANGES[k](e.target); });
document.addEventListener('input', e => {
  if (e.target.dataset?.change === 'setTarget') $('#tgtVal').textContent = e.target.value + '%';
  if (e.target.dataset?.change === 'defTarget') $('#tgtDef').textContent = e.target.value + '%';
  if (e.target.dataset?.input === 'faq') {
    faqQuery = e.target.value;
    const q = norm(faqQuery), list = FAQ.filter(f => !q || norm(f.q + f.a + f.cat).includes(q));
    $('#faqList').innerHTML = faqHtml(list, [...new Set(list.map(f => f.cat))]);
  }
});

const FORMS = {
  async login(f) {
    const email = f.email.value.trim().toLowerCase(), pw = f.password.value;
    if (!EMAIL_RE.test(email)) return setFormErr(f, 'กรุณากรอกอีเมลให้ถูกต้อง', 'email');
    if (!pw) return setFormErr(f, 'กรุณากรอกรหัสผ่าน', 'password');
    const u = db.users.find(x => x.email === email);
    if (u && u.provider !== 'email') return setFormErr(f, `บัญชีนี้ลงทะเบียนด้วย ${u.provider} — กรุณาใช้ปุ่ม ${u.provider} ด้านล่าง`);
    if (!u || u.passHash !== await hashPw(u.salt, pw)) return setFormErr(f, 'อีเมลหรือรหัสผ่านไม่ถูกต้อง', 'password');
    signIn(u);
  },
  async register(f) {
    const name = f.elements.name.value.trim(), email = f.elements.email.value.trim().toLowerCase(), phone = f.phone.value.trim(), pw = f.password.value;
    if (name.length < 2) return setFormErr(f, 'กรุณากรอกชื่อ–นามสกุล', 'name');
    if (!EMAIL_RE.test(email)) return setFormErr(f, 'รูปแบบอีเมลไม่ถูกต้อง', 'email');
    if (db.users.some(u => u.email === email)) return setFormErr(f, 'อีเมลนี้มีบัญชีอยู่แล้ว — กรุณาเข้าสู่ระบบ', 'email');
    if (phone && !/^0\d{8,9}$/.test(phone.replace(/\D/g, ''))) return setFormErr(f, 'เบอร์โทรศัพท์ไม่ถูกต้อง', 'phone');
    if (pw.length < 8 || !/[a-zA-Z]/.test(pw) || !/\d/.test(pw)) return setFormErr(f, 'รหัสผ่านต้องมีอย่างน้อย 8 ตัว และมีทั้งตัวอักษรและตัวเลข', 'password');
    if (pw !== f.password2.value) return setFormErr(f, 'รหัสผ่านยืนยันไม่ตรงกัน', 'password2');
    if (!f.terms.checked) return setFormErr(f, 'กรุณายอมรับข้อกำหนดการใช้งาน', 'terms');
    const salt = Math.random().toString(36).slice(2, 12);
    const u = newUser({ name, email, phone, provider: 'email', salt, passHash: await hashPw(salt, pw) });
    db.users.push(u);
    db.notifications.push({ id: uid('n'), userId: u.id, type: 'info', title: 'ยินดีต้อนรับสู่ Flashpoint ⚡', body: 'ตั้งค่ารุ่นรถของคุณในโปรไฟล์ เพื่อให้เราแนะนำสถานีที่รองรับ', read: false, createdAt: Date.now() });
    save(); authTab = 'login'; signIn(u);
  },
  profile(f) {
    const u = me(), name = f.elements.name.value.trim();
    if (name.length < 2) return setFormErr(f, 'กรุณากรอกชื่อ', 'name');
    const email = f.email.value.trim().toLowerCase();
    if (u.provider === 'email') {
      if (!EMAIL_RE.test(email)) return setFormErr(f, 'รูปแบบอีเมลไม่ถูกต้อง', 'email');
      if (db.users.some(x => x.email === email && x.id !== u.id)) return setFormErr(f, 'อีเมลนี้ถูกใช้แล้ว', 'email');
      u.email = email;
    }
    const bat = +f.battery.value;
    if (!(bat >= 10 && bat <= 200)) return setFormErr(f, 'ความจุแบตเตอรี่ควรอยู่ระหว่าง 10–200 kWh', 'battery');
    Object.assign(u, { name, phone: f.phone.value.trim() });
    u.vehicle = { model: f.model.value, battery: bat, plug: f.plug.value, plate: f.plate.value.trim() };
    save(); setFormErr(f, ''); toast('บันทึกโปรไฟล์แล้ว', 'ok'); drawMarkers();
  },
  async password(f) {
    const u = me();
    if (u.passHash !== await hashPw(u.salt, f.old.value)) return setFormErr(f, 'รหัสผ่านปัจจุบันไม่ถูกต้อง', 'old');
    const pw = f.pw.value;
    if (pw.length < 8 || !/[a-zA-Z]/.test(pw) || !/\d/.test(pw)) return setFormErr(f, 'รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัว และมีทั้งตัวอักษรและตัวเลข', 'pw');
    if (pw !== f.pw2.value) return setFormErr(f, 'รหัสผ่านยืนยันไม่ตรงกัน', 'pw2');
    u.salt = Math.random().toString(36).slice(2, 12); u.passHash = await hashPw(u.salt, pw);
    save(); f.reset(); setFormErr(f, ''); toast('เปลี่ยนรหัสผ่านแล้ว', 'ok', 'shield');
  },
  chat(f) { sendChat(f.msg.value); f.msg.value = ''; f.msg.focus(); },
  report(f) {
    const cat = f.category.value, subject = f.subject.value.trim(), desc = f.desc.value.trim();
    if (!cat) return setFormErr(f, 'กรุณาเลือกประเภทปัญหา', 'category');
    if (subject.length < 3) return setFormErr(f, 'กรุณากรอกหัวข้อ', 'subject');
    if (desc.length < 10) return setFormErr(f, 'กรุณาอธิบายรายละเอียดอย่างน้อย 10 ตัวอักษร', 'desc');
    const file = f.file.files[0];
    if (file && file.size > 5 * 1024 * 1024) return setFormErr(f, 'ไฟล์แนบต้องมีขนาดไม่เกิน 5 MB', 'file');
    if (!me() && !EMAIL_RE.test(f.email.value.trim())) return setFormErr(f, 'กรุณากรอกอีเมลสำหรับติดต่อกลับ', 'email');
    const r = { id: 'FP-' + Math.floor(10000 + Math.random() * 89999), userId: db.currentUserId, category: cat, stationId: f.station.value || null, subject, desc, attachment: file?.name || '', status: 'received', createdAt: Date.now() };
    db.reports.push(r); save();
    if (db.currentUserId) notify(db.currentUserId, { type: 'ok', title: `ได้รับรายงาน #${r.id} แล้ว`, body: 'ทีมงานจะตรวจสอบและติดต่อกลับภายใน 24 ชั่วโมง', icon: 'flag' });
    else toast(`ได้รับรายงาน #${esc(r.id)} แล้ว ทีมงานจะติดต่อกลับทางอีเมล`, 'ok', 'flag');
    render();
  },
};
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]'); if (!f) return;
  e.preventDefault(); FORMS[f.dataset.form]?.(f);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheets.length) closeSheet(); });

/* ---------- Map search input ---------- */
const qInput = $('#q');
qInput.addEventListener('input', () => { filters.q = qInput.value; applyFilters(); });
qInput.addEventListener('focus', renderSuggest);
qInput.addEventListener('blur', () => setTimeout(() => { $('#suggest').hidden = true; }, 200));
qInput.addEventListener('keydown', e => { if (e.key === 'Enter') { qInput.blur(); $('#suggest').hidden = true; fitTo(filteredStations()); } });

/* =========================================================
   Simulation loop (แทนที่ WebSocket/MQTT จากเครื่องชาร์จจริง)
   ========================================================= */
let ticks = 0, lastTick = Date.now();
function tick() {
  const now = Date.now(), dt = Math.min(5, (now - lastTick) / 1000); lastTick = now; ticks++;
  let dirty = false;
  db.sessions.filter(s => s.status === 'charging').forEach(s => { stepSession(s, dt); dirty = true; });
  if (dirty) save();
  if (ticks % 15 === 0) simulateNetwork();
  if (ticks % 10 === 0) refreshBookings();
  if (route.name === 'charging' && !sheets.length) updateChargingLive();
  else if (route.name === 'charging' && currentChargeView()?.status !== lastChargeStatus) updateChargingLive();
  if (route.name === 'home' && dirty) updateHomeLive();
  if (ticks % 30 === 0 && route.name === 'home' && !sheets.length && !activeSession() !== !$('#hcSoc')) render();
  if (ticks % 30 === 0 && route.name === 'bookings' && !sheets.length) render();
  if (dirty || ticks % 5 === 0) updateBadges();
}
function simulateNetwork() {
  const all = STATIONS.flatMap(s => s.connectors);
  for (let i = 0; i < 4; i++) {
    const c = all[Math.floor(Math.random() * all.length)];
    const st = db.connectorStatus[c.id];
    if (st === 'offline' || db.sessions.some(s => s.connectorId === c.id && ['connecting', 'charging', 'fault'].includes(s.status))) continue;
    db.connectorStatus[c.id] = st === 'available' ? 'charging' : 'available';
  }
  save(); drawMarkers(); paintStationSheetSafe();
}
function paintStationSheetSafe() {
  // อัปเดตข้อมูลสถานีที่เปิดอยู่ โดยคงตำแหน่งการเลื่อน
  if (!stationSheet || sheets[sheets.length - 1] !== stationSheet) return;
  const top = stationSheet.body.scrollTop; paintStationSheet(); stationSheet.body.scrollTop = top;
}

/* =========================================================
   Boot
   ========================================================= */
function applyTheme() { document.documentElement.classList.toggle('dark', !!settings().dark); }
function boot() {
  $$('[data-icon]').forEach(el => { el.innerHTML = ic(el.dataset.icon); });
  $('.search-ic').innerHTML = ic('search');
  $('#qclear').innerHTML = ic('x', 'sm');
  $('#btnBell').innerHTML = ic('bell');
  $('#btnLocate').innerHTML = ic('locate');
  applyTheme();
  renderChips();
  initMap();
  window.addEventListener('hashchange', render);
  render();
  // ทำการชาร์จที่ค้างอยู่ระหว่างปิดแอปให้ทำงานต่อ
  db.sessions.filter(s => s.status === 'connecting').forEach(s => { s.status = 'charging'; });
  setInterval(tick, 1000);
}
boot();

})();
