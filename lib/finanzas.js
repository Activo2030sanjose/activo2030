/* Finanzas · Club Activo 20-30 San José #532
 * Carteras de proyectos (una por proyecto) con grupos, columnas editables, subtareas, cronograma,
 * comentarios, archivos e historial. Todo cifrado con la llave de proyectos y guardado en la rama `datos`.
 * Permisos por persona (se asignan en Tesorería → Usuarios): admin, editor, lector. */
(function () {
'use strict';
const A = window.Almacen;
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const ini = n => String(n || '?').split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const num = v => { const x = parseFloat(String(v == null ? '' : v).replace(/[₡$,\s]/g, '')); return isNaN(x) ? 0 : x; };
const col = n => '₡' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const hoyISO = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const fCorta = iso => { if (!iso) return ''; const d = new Date(iso + 'T12:00:00'); return d.toLocaleDateString('es-CR', { day: '2-digit', month: 'short', year: '2-digit' }).replace('.', ''); };
const fHora = t => new Date(t).toLocaleString('es-CR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
const addD = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const diffD = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
const IC = {
  nota: '<path d="M5 3h14v12l-6 6H5z"/><path d="M13 21v-6h6M8 8h8M8 12h5"/>',
  mas: '<path d="M12 5v14M5 12h14"/>', buscar: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  car: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 4v16"/>', tabla: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>',
  crono: '<path d="M4 6h9M7 12h11M5 18h7"/>', cand: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  salir: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3"/>', bajar: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  subir: '<path d="M12 21V9M7 14l5-5 5 5M5 3h14"/>', atras: '<path d="m15 18-6-6 6-6"/>', barras: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', inicio: '<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'
};
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
const oscuro = c => { const h = String(c || '').replace('#', ''); if (h.length !== 6) return c; const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16); const l = (0.299 * r + 0.587 * g + 0.114 * b) / 255; if (l < .55) return c; if (r > 200 && g > 170 && b < 90) return '#7a5c00'; const k = .38 / l; return '#' + [r, g, b].map(v => Math.round(v * k).toString(16).padStart(2, '0')).join(''); };
const PAL = ['#001489', '#da291c', '#fedd00', '#12804a', '#747576', '#0a24b8', '#c25e00', '#7b3fb8', '#0d8aa8', '#e8618c'];
const TIPOS = { texto: 'Texto', largo: 'Texto largo', numero: 'Número', monto: 'Monto (₡)', estado: 'Estado / etiquetas', persona: 'Personas', fecha: 'Fecha', crono: 'Cronograma (inicio y fin)', avance: 'Avance %', prioridad: 'Prioridad (estrellas)', casilla: 'Casilla', enlace: 'Enlace' };
const ETQ = [{ t: 'Sin iniciar', c: '#747576' }, { t: 'En curso', c: '#0a24b8' }, { t: 'Detenido', c: '#da291c' }, { t: 'Listo', c: '#12804a' }];

/* ---------- Estado ---------- */
let S = null, K = null, menuAbierto = null, editando = false;
const SES = 'sesion-finanzas', INACT = 5 * 60000;
const ED = () => !!S;
let tt; function toast(m, ms) { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, ms || 3000); }
const app = () => $('#app');

/* ---------- Acceso ---------- */
async function iniciar() {
  let g = null; try { g = JSON.parse(sessionStorage.getItem(SES) || 'null'); } catch (_) { }
  if (g && g.S && g.K && Date.now() - g.t < INACT) { S = g.S; K = g.K; if (g.tok) A.ponerToken(g.tok); await entrarApp(); return; }
  pintarLogin();
}
function pintarLogin(msg) {
  app().innerHTML = `<div class="login"><section class="brand"><div style="display:flex;align-items:center;gap:12px"><img src="../img/logo-color.png" alt="Activo 20-30 Internacional San José #532"><b style="letter-spacing:.06em">CLUB ACTIVO 20-30<br>SAN JOSÉ #532</b><span style="flex:1"></span><button class="tema-btn" id="tema-btn" type="button"></button></div>
  <div><h1>Finanzas <span>del Club.</span></h1><p>Cuentas bancarias y certificados a plazo, con sus montos al día.</p></div><p style="opacity:.85">La juventud para ser servida, <b style="color:var(--amarillo)">debe servir.</b></p></section>
  <form id="f-login" autocomplete="on"><h2>Iniciar sesión</h2><p style="color:var(--muted);margin:0">Entrá con el mismo usuario y contraseña del portal.</p>
  <label for="l-u">Correo o usuario</label><input class="input" id="l-u" autocomplete="username" required>
  <label for="l-p">Contraseña</label><input class="input" id="l-p" type="password" autocomplete="current-password" required>
  <p class="err" id="l-err">${esc(msg || '')}</p><button class="btn b-rj" style="width:100%;justify-content:center;padding:13px" type="submit">Entrar</button>
  <p style="margin-top:16px;font-size:.85rem"><a href="../" style="color:var(--azul);font-weight:800">← Volver al inicio</a></p></form></div>`;
  montarTema();
}
function montarTema() { if (window.__temaMontar) window.__temaMontar(); else { const b = $('#tema-btn'); if (b && !b.innerHTML) b.textContent = '◐'; } }
const BLOQ = 'bloqueo-finanzas';
async function login(f) {
  const u = $('#l-u').value.trim(), p = $('#l-p').value, err = $('#l-err'), btn = f.querySelector('button');
  let b = {}; try { b = JSON.parse(localStorage.getItem(BLOQ) || '{}'); } catch (_) { }
  if (b.hasta && Date.now() < b.hasta) { err.textContent = 'Demasiados intentos. Probá de nuevo en ' + Math.ceil((b.hasta - Date.now()) / 60000) + ' minutos.'; return; }
  btn.disabled = true; err.textContent = 'Verificando…';
  try {
    const DIR = await A.leer('usuarios.json'), r = DIR && await A.abrir(DIR, u, p);
    if (!r) { const n = (b.n || 0) + 1; try { localStorage.setItem(BLOQ, JSON.stringify(n >= 5 ? { n: 0, hasta: Date.now() + 15 * 60000 } : { n })); } catch (_) { } err.textContent = n >= 5 ? 'Demasiados intentos. El acceso queda bloqueado 15 minutos.' : 'Usuario o contraseña incorrectos.'; return; }
    if (r.inactivo) { err.textContent = 'Tu usuario está desactivado.'; return; }
    if (!r.fin) { err.textContent = 'No tenés acceso a Finanzas. Consultá con los administradores del portal.'; return; }
    try { localStorage.removeItem(BLOQ); } catch (_) { }
    S = { id: r.id, nombre: r.nombre || u }; K = r.fin;
    let tok = null, pub = null; if (DIR.fin) { try { const q = await A.descifrar(K, DIR.fin); tok = q.escritura; pub = q.rsaPub; } catch (_) { } }
    if (tok) A.ponerToken(tok);
    if (tok && pub) A.sha('ingreso|' + r.id).then(async h => A.guardar({ ['ingresos/' + h.slice(0, 24) + '.json']: await A.sellar(pub, { uid: r.id, t: Date.now(), sitio: 'finanzas' }) }, 'Ingreso')).catch(() => { });
    guardarSes(tok); await entrarApp();
  } catch (e) { console.error(e); err.textContent = 'No se pudo conectar. Revisá tu internet.'; }
  finally { btn.disabled = false; }
}
function guardarSes(tok) { try { sessionStorage.setItem(SES, JSON.stringify({ S, K, tok: tok !== undefined ? tok : (JSON.parse(sessionStorage.getItem(SES) || '{}').tok || null), t: Date.now() })); } catch (_) { } }
function salir() { try { sessionStorage.removeItem(SES); } catch (_) { } location.reload(); }
let tInact; function vigilar() { const r = () => { clearTimeout(tInact); tInact = setTimeout(bloquear, INACT); guardarSes(); }; ['pointerdown', 'keydown', 'touchstart'].forEach(e => addEventListener(e, r, { passive: true })); r(); }
function bloquear() {
  if ($('#lock')) return; const d = document.createElement('div'); d.id = 'lock';
  const h = () => { const n = new Date(); return n.toLocaleTimeString('es-CR', { hour: '2-digit', minute: '2-digit' }); };
  d.innerHTML = `<div><div class="hr" id="lk-h">${h()}</div><p>${new Date().toLocaleDateString('es-CR', { weekday: 'long', day: 'numeric', month: 'long' })} · Pantalla bloqueada</p><form id="f-lock"><input class="input" id="lk-p" type="password" placeholder="Tu contraseña" autocomplete="current-password"><button class="btn b-am" type="submit">Desbloquear</button></form><p class="err" id="lk-e" style="color:#ffb3ab"></p><button class="btn b-sf" id="lk-salir" type="button" style="margin-top:8px">Cerrar sesión</button></div>`;
  document.body.appendChild(d); $('#lk-p').focus(); const iv = setInterval(() => { const x = $('#lk-h'); if (!x) return clearInterval(iv); x.textContent = h(); }, 15000);
}
async function desbloquear() {
  const p = $('#lk-p').value; $('#lk-e').textContent = 'Verificando…';
  try { const DIR = await A.leer('usuarios.json'); let ok = false;
    for (const e of Object.values(DIR.usuarios)) if (e.id === S.id && await abrirEntrada(e, p)) { ok = true; break; }
    if (ok) { $('#lock').remove(); vigilar(); } else $('#lk-e').textContent = 'Contraseña incorrecta.';
  } catch (_) { $('#lk-e').textContent = 'No se pudo verificar.'; }
}
async function abrirEntrada(e, clave) { try { const te = new TextEncoder(); const ub = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const base = await crypto.subtle.importKey('raw', te.encode(clave), 'PBKDF2', false, ['deriveKey']);
  const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: ub(e.sal), iterations: 600000 }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  return await A.descifrar(k, e.llaves); } catch (_) { return null; } }

function menu(anchor, html) {
  cerrarMenu(); const m = document.createElement('div'); m.className = 'menu'; m.innerHTML = html; document.body.appendChild(m);
  const r = anchor.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight;
  m.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left)) + 'px'; m.style.top = (r.bottom + h + 8 > innerHeight ? Math.max(8, r.top - h - 4) : r.bottom + 4) + 'px';
  menuAbierto = m; return m;
}
function cerrarMenu() { if (menuAbierto) { menuAbierto.remove(); menuAbierto = null; } }
function modal(html) { cerrarModal(); const s = document.createElement('div'); s.className = 'scrim'; s.id = 'scrim'; const m = document.createElement('div'); m.className = 'modal'; m.id = 'modal'; m.setAttribute('role', 'dialog'); m.innerHTML = html; document.body.append(s, m); const f = m.querySelector('input,textarea,select'); f && f.focus(); editando = true; return m; }
function cerrarModal() { ['#modal', '#scrim'].forEach(s => { const x = $(s); x && x.remove(); }); editando = !!$('.panel'); }

/* ================= Finanzas: cuentas bancarias y CDPs ================= */
const RUTA = 'finanzas/datos.json';
const BANCOS = { bcr: 'BCR', bn: 'Banco Nacional', bac: 'BAC Credomatic', popular: 'Banco Popular', mutual: 'Grupo Mutual', mucap: 'Mucap', acobo: 'ACOBO', otro: 'Otro' };
const logoB = k => k && k !== 'otro' && BANCOS[k] ? `<img class="blogo" src="../img/bancos/${k}.png" alt="${BANCOS[k]}">` : `<span class="bsin">${esc(BANCOS[k] || k || '—')}</span>`;
const usd = n => 'US$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const milesTxt = (n, dec) => Number(num(n)).toLocaleString('en-US', { minimumFractionDigits: dec ? 2 : 0, maximumFractionDigits: 2 });
const crc = n => '₡' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const TIPOSF = { texto: 'Texto', largo: 'Texto largo', crc: 'Monto en colones (₡)', usd: 'Monto en dólares (US$)', numero: 'Número', pct: 'Porcentaje (%)', fecha: 'Fecha', lista: 'Lista de opciones', banco: 'Banco (con logo)' };
const EST_CDP = ['Vigente', 'Por liberar', 'Vencido – sin liberar', 'Liberado', 'Renovado'];
const estCls = e => /^liberado/i.test(e) ? 'lib' : /por liberar/i.test(e) ? 'por' : /vencid/i.test(e) ? 'ven' : /vigente/i.test(e) ? 'vig' : 'otr';
function normF(d) { const c = d && d.cdps && d.cdps.cols.find(x => x.id === 'estado'); if (c && c.tipo === 'calc') { c.tipo = 'estcdp'; c.ancho = 170; c.opciones = EST_CDP.slice(); } return d; }
function nuevoDatos() {
  return { rev: 0, tc: 0, base: 365, ret: 0,
    cuentas: { cols: [
      { id: 'banco', nombre: 'Banco', tipo: 'banco', ancho: 150 }, { id: 'nombre', nombre: 'Nombre', tipo: 'texto', ancho: 260 },
      { id: 'iban', nombre: 'Cuenta IBAN', tipo: 'texto', ancho: 230 }, { id: 'sinpe', nombre: 'Cuenta SINPE', tipo: 'texto', ancho: 170 },
      { id: 'num', nombre: 'Número de cuenta', tipo: 'texto', ancho: 150 }, { id: 'crc', nombre: 'Colones', tipo: 'crc', ancho: 160 },
      { id: 'usd', nombre: 'Dólares', tipo: 'usd', ancho: 140 }, { id: 'act', nombre: 'Actualizado', tipo: 'fecha', ancho: 140 } ], filas: [] },
    cdps: { cols: [
      { id: 'banco', nombre: 'Banco', tipo: 'banco', ancho: 150 }, { id: 'cert', nombre: 'Certificado', tipo: 'texto', ancho: 120 },
      { id: 'obj', nombre: 'Objetivo', tipo: 'texto', ancho: 220 }, { id: 'tipo', nombre: 'Tipo', tipo: 'lista', ancho: 120, opciones: ['Tasa fija', 'Tasa variable'] },
      { id: 'mon', nombre: 'Moneda', tipo: 'lista', ancho: 110, opciones: ['Colones', 'Dólares'] }, { id: 'monto', nombre: 'Monto invertido', tipo: 'monto', ancho: 160 },
      { id: 'tasa', nombre: 'Tasa', tipo: 'pct', ancho: 100 }, { id: 'emi', nombre: 'Fecha de emisión', tipo: 'fecha', ancho: 140 },
      { id: 'venc', nombre: 'Fecha de liberación', tipo: 'fecha', ancho: 150 }, { id: 'plazo', nombre: 'Plazo (días)', tipo: 'calc', ancho: 100 },
      { id: 'faltan', nombre: 'Días para liberar', tipo: 'calc', ancho: 120 }, { id: 'interes', nombre: 'Interés estimado', tipo: 'calc', ancho: 150 },
      { id: 'total', nombre: 'Total al liberar', tipo: 'calc', ancho: 160 }, { id: 'estado', nombre: 'Estado', tipo: 'estcdp', ancho: 170, opciones: EST_CDP.slice() },
      { id: 'freq', nombre: 'Frecuencia de pago', tipo: 'lista', ancho: 150, opciones: ['Al vencimiento', 'Mensual', 'Trimestral', 'Semestral'] },
      { id: 'modo', nombre: 'Modo de cálculo', tipo: 'texto', ancho: 130 }, { id: 'renov', nombre: 'Renovación', tipo: 'lista', ancho: 150, opciones: ['No se renueva', 'Renovación automática', 'CDPS físicos'] },
      { id: 'ibanI', nombre: 'IBAN intereses', tipo: 'texto', ancho: 230 }, { id: 'ibanC', nombre: 'IBAN capital', tipo: 'texto', ancho: 230 }, { id: 'dueno', nombre: 'Dueño', tipo: 'texto', ancho: 280 } ], filas: [] } };
}
let F = null, TAB = 'resumen', pendF = [], baseRevF = 0, guardandoF = false, tGF = null;
async function leerF() { const p = await A.leer(RUTA); return normF(p ? await A.descifrar(K, p) : nuevoDatos()); }
async function entrarApp() {
  try { F = await leerF(); baseRevF = F.rev || 0; } catch (e) { console.error(e); try { sessionStorage.removeItem(SES); } catch (_) { } S = null; return pintarLogin('No se pudieron abrir los datos. Volvé a iniciar sesión.'); }
  vigilar(); pintar(); setInterval(sincronizar, 30000);
}
function hacer(op) { op(F); pendF.push(op); clearTimeout(tGF); $('#sync') && ($('#sync').textContent = 'Guardando…'); tGF = setTimeout(guardarF, 600); }
async function guardarF() {
  if (guardandoF) { tGF = setTimeout(guardarF, 600); return; } if (!pendF.length) return;
  if (!A.hayToken()) return toast('No hay llave de guardado. Consultá con los administradores del portal.', 6000);
  guardandoF = true; const ops = pendF.slice();
  try { const rem = await A.leer(RUTA) ? await leerF() : null; let base = F;
    if (rem && (rem.rev || 0) !== baseRevF) { base = rem; ops.forEach(o => { try { o(base); } catch (e) { console.warn(e); } }); }
    base.rev = (rem ? rem.rev || 0 : 0) + 1; await A.guardar({ [RUTA]: await A.cifrar(K, base) }, 'Finanzas');
    pendF = pendF.slice(ops.length); baseRevF = base.rev; if (base !== F) { F = base; pintar(); } $('#sync') && ($('#sync').textContent = '✓ Guardado');
  } catch (e) { console.error(e); $('#sync') && ($('#sync').textContent = 'Sin conexión · reintentando'); tGF = setTimeout(guardarF, 15000); }
  finally { guardandoF = false; if (pendF.length) { clearTimeout(tGF); tGF = setTimeout(guardarF, 600); } }
}
async function sincronizar() { if (!S || $('#lock') || guardandoF || pendF.length || document.hidden || $('#modal') || (document.activeElement && document.activeElement.classList.contains('ci'))) return; try { const r = await leerF(); if ((r.rev || 0) !== baseRevF) { F = r; baseRevF = r.rev || 0; pintar(); } } catch (_) { } }

/* ---------- Cálculos ---------- */
const fCortaA = iso => iso ? new Date(iso + 'T12:00:00').toLocaleDateString('es-CR', { day: '2-digit', month: 'short', year: 'numeric' }).replace('.', '') : '';
const esUSD = r => /d[oó]lar|usd|\$/i.test(r.v.mon || '');
function calc(r) {
  const v = r.v, m = num(v.monto), t = num(v.tasa), plazo = v.emi && v.venc ? diffD(v.emi, v.venc) : null, faltan = v.venc ? diffD(hoyISO(), v.venc) : null;
  const bruto = plazo != null ? m * t / 100 * plazo / (num(F.base) || 365) : 0, neto = bruto * (1 - num(F.ret) / 100);
  const auto = !v.venc ? '' : faltan < 0 ? 'Vencido – sin liberar' : faltan <= 30 ? 'Por liberar' : 'Vigente', estado = v.estado || auto;
  return { plazo, faltan, bruto, neto, total: m + neto, estado, auto, manual: !!v.estado, usd: esUSD(r) };
}
function totales() {
  const tc = num(F.tc), c = F.cuentas.filas, d = F.cdps.filas;
  const colsC = t => F.cuentas.cols.filter(x => x.tipo === t).map(x => x.id);
  const sumC = t => c.reduce((a, r) => a + colsC(t).reduce((b, id) => b + num(r.v[id]), 0), 0);
  const ctaCRC = sumC('crc'), ctaUSD = sumC('usd');
  const vig = d.filter(r => calc(r).estado !== 'Liberado');
  const cdpCRC = vig.filter(r => !esUSD(r)).reduce((a, r) => a + num(r.v.monto), 0), cdpUSD = vig.filter(esUSD).reduce((a, r) => a + num(r.v.monto), 0);
  const intCRC = vig.filter(r => !esUSD(r)).reduce((a, r) => a + calc(r).neto, 0), intUSD = vig.filter(esUSD).reduce((a, r) => a + calc(r).neto, 0);
  return { tc, ctaCRC, ctaUSD, cdpCRC, cdpUSD, intCRC, intUSD, totCRC: ctaCRC + cdpCRC + (ctaUSD + cdpUSD) * tc, prox: vig.filter(r => r.v.venc).sort((a, b) => a.v.venc.localeCompare(b.v.venc))[0] };
}

/* ---------- Pantallas ---------- */
function marco(cuerpo) {
  return `<header class="top"><div class="in"><a href="../" title="Inicio del portal"><img src="../img/logo-color.png" alt="Activo 20-30 San José #532"></a><div class="tt"><small>Finanzas</small><b>${{ resumen: 'Resumen', cuentas: 'Cuentas bancarias', cdps: 'Certificados a plazo (CDP)', teleton: 'Teletón', notas: 'Notas' }[TAB]}</b></div>
  <span class="sync" id="sync">✓ Al día</span><button class="ib" id="b-lock" title="Bloquear pantalla" aria-label="Bloquear pantalla">${svg('cand')}</button><button class="tema-btn" id="tema-btn" type="button"></button><button class="av" id="b-cuenta" aria-label="Mi cuenta">${esc(ini(S.nombre))}</button></div></header>
  <main><nav class="tabsF">${[['resumen', '📊 Resumen'], ['cuentas', '🏦 Cuentas'], ['cdps', '📈 CDPs'], ['teleton', '💙 Teletón'], ['notas', '📝 Notas']].map(([k, l]) => `<button class="${TAB === k ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('')}</nav>${cuerpo}</main>
  <nav class="bnav" aria-label="Menú">${[['resumen', 'inicio', 'Resumen'], ['cuentas', 'car', 'Cuentas'], ['cdps', 'crono', 'CDPs'], ['teleton', 'barras', 'Teletón'], ['notas', 'nota', 'Notas']].map(([k, i, l]) => `<button class="${TAB === k ? 'on' : ''}" data-tab="${k}">${svg(i)}<span>${l}</span></button>`).join('')}<button data-act="salir">${svg('salir')}<span>Salir</span></button></nav>`;
}
function pintar() {
  const fa = document.activeElement, foco = fa && fa.dataset && fa.dataset.fc ? `[data-fc="${fa.dataset.fc}"]` : fa && fa.id && /^(f-tc|f-base|f-ret)$/.test(fa.id) ? '#' + fa.id : null, sx = document.scrollingElement.scrollTop, tw = $('.tw') ? $('.tw').scrollLeft : 0;
  app().innerHTML = marco(TAB === 'resumen' ? resumen() : TAB === 'teleton' ? teleton() : TAB === 'notas' ? notas() : tabla(TAB)); montarTema(); if (TAB === 'teleton') montarTel();
  document.scrollingElement.scrollTop = sx; if ($('.tw')) $('.tw').scrollLeft = tw; if (foco) { const e = $(foco); e && e.focus(); }
}
function resumen() {
  const t = totales(), porBanco = {};
  F.cuentas.filas.forEach(r => { const b = r.v.banco || 'otro', x = porBanco[b] = porBanco[b] || { crc: 0, usd: 0, n: 0, cdp: 0, cdpU: 0, nc: 0 }; x.n++; F.cuentas.cols.forEach(c => { if (c.tipo === 'crc') x.crc += num(r.v[c.id]); if (c.tipo === 'usd') x.usd += num(r.v[c.id]); }); });
  F.cdps.filas.forEach(r => { if (calc(r).estado === 'Liberado') return; const b = r.v.banco || 'otro', x = porBanco[b] = porBanco[b] || { crc: 0, usd: 0, n: 0, cdp: 0, cdpU: 0, nc: 0 }; x.nc++; if (esUSD(r)) x.cdpU += num(r.v.monto); else x.cdp += num(r.v.monto); });
  const lib = F.cdps.filas.map(r => ({ r, c: calc(r) })).filter(x => x.c.estado && x.c.estado !== 'Liberado').sort((a, b) => a.c.faltan - b.c.faltan).slice(0, 6);
  return `<section class="hero"><div><small>Club Activo 20-30 San José #532</small><h1>Patrimonio en bancos</h1><p>Cuentas y certificados a plazo. Total en colones con el tipo de cambio ₡${t.tc || 0}.</p></div><div class="hero-tot"><small>Total en colones</small><b class="nw">${crc(t.totCRC)}</b></div></section>
  ${!t.tc && (t.ctaUSD || t.cdpUSD) ? '<p class="aviso">⚠ Falta el tipo de cambio: los dólares no se están sumando al total en colones.</p>' : ''}
  <div class="kpis"><div class="kpi"><small>Cuentas en colones</small><b class="nw">${crc(t.ctaCRC)}</b><span>${F.cuentas.filas.length} cuentas</span></div><div class="kpi"><small>Cuentas en dólares</small><b class="nw">${usd(t.ctaUSD)}</b><span class="nw">≈ ${crc(t.ctaUSD * t.tc)}</span></div>
  <div class="kpi"><small>CDPs vigentes</small><b class="nw">${crc(t.cdpCRC)}</b><span class="nw">+ ${usd(t.cdpUSD)}</span></div><div class="kpi"><small>Intereses por recibir${num(F.ret) ? ' (netos)' : ''}</small><b class="nw">${crc(t.intCRC)}</b><span class="nw">+ ${usd(t.intUSD)}</span></div>
  <div class="kpi"><small>Próxima liberación</small><b>${t.prox ? fCortaA(t.prox.v.venc) : '—'}</b><span>${t.prox ? esc(t.prox.v.cert || '') + ' · ' + (esUSD(t.prox) ? usd(t.prox.v.monto) : crc(t.prox.v.monto)) : 'Sin CDPs vigentes'}</span></div></div>
  <div class="cfg"><label>Tipo de cambio (₡ por US$1)<input class="input" id="f-tc" type="number" step="any" value="${esc(F.tc || '')}" placeholder="Ej.: 505" ${ED() ? '' : 'disabled'}></label></div>
  <h2 class="sh">Por banco</h2><div class="bancos">${Object.entries(porBanco).sort((a, b) => (b[1].crc + b[1].cdp + (b[1].usd + b[1].cdpU) * t.tc) - (a[1].crc + a[1].cdp + (a[1].usd + a[1].cdpU) * t.tc)).map(([b, x]) => `<div class="bco"><div class="bco-l">${logoB(b)}</div><div class="bco-r"><div><small>Cuentas (${x.n})</small><b class="nw">${crc(x.crc)}</b>${x.usd ? `<b class="nw">${usd(x.usd)}</b>` : ''}</div><div><small>CDPs (${x.nc})</small><b class="nw">${crc(x.cdp)}</b>${x.cdpU ? `<b class="nw">${usd(x.cdpU)}</b>` : ''}</div></div></div>`).join('') || '<div class="vacio">Agregá tus cuentas en la pestaña Cuentas.</div>'}</div>
  ${lib.length ? `<h2 class="sh">Próximas liberaciones de CDP</h2><div class="libs">${lib.map(({ r, c }) => `<div class="lib ${c.faltan <= 30 ? 'pr' : ''}"><span class="ld"><b>${c.faltan}</b><small>días</small></span><span class="lt">${logoB(r.v.banco)}<span><b>${esc(r.v.obj || 'CDP ' + (r.v.cert || ''))}</b><small>Certificado ${esc(r.v.cert || '—')} · libera ${fCortaA(r.v.venc)}</small></span></span><span class="lm nw"><b>${c.usd ? usd(c.total) : crc(c.total)}</b><small>${c.usd ? usd(r.v.monto) : crc(r.v.monto)} + intereses</small></span></div>`).join('')}</div>` : ''}`;
}
// Fecha a formato del calendario (aaaa-mm-dd), acepta dd/mm/aaaa
const isoF = v => { const s = String(v || '').trim(); let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[0]; m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; };
const esFechaC = c => c.tipo === 'fecha' || (c.tipo === 'texto' && /fecha|actualiz/i.test(c.nombre || ''));
function celdaF(sec, r, c) {
  const v = r.v[c.id], ed = ED(), k = `${sec}|${r.id}|${c.id}`;
  if (ed && esFechaC(c)) return `<td class="fch"><div class="fch-w"><input class="ci" data-fc="${k}" type="date" value="${esc(isoF(v))}" aria-label="${esc(c.nombre)}"><button type="button" class="hoy" data-hoy="${k}" title="Poner la fecha de hoy">Hoy</button></div></td>`;
  if (c.tipo === 'estcdp') { const x = calc(r), b = x.estado ? `<span class="est-p ${estCls(x.estado)}">${esc(x.estado)}</span>` : '';
    if (!ed) return `<td class="nw">${b}</td>`; const ops = [...new Set((c.opciones || EST_CDP).concat(v ? [v] : []))];
    return `<td class="nw"><div class="esel">${b || '<span class="muted">—</span>'}<select class="ci" data-fc="${k}" aria-label="Estado"><option value="">${x.auto ? 'Automático (' + esc(x.auto) + ')' : 'Automático'}</option>${ops.map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}<option value="__nuevo">＋ Agregar estado…</option></select></div></td>`; }
  if (c.tipo === 'calc') { const x = calc(r); const f = { plazo: x.plazo != null ? x.plazo + ' días' : '', faltan: x.faltan == null ? '' : x.faltan < 0 ? 'Venció hace ' + (-x.faltan) + ' días' : x.faltan + ' días', interes: x.plazo != null ? (x.usd ? usd(x.neto) : crc(x.neto)) : '', total: x.plazo != null ? (x.usd ? usd(x.total) : crc(x.total)) : '', estado: x.estado ? `<span class="est-p ${estCls(x.estado)}">${x.estado}</span>` : '' }[c.id] || ''; return `<td class="calc nw">${f}</td>`; }
  if (!ed) { const t = c.tipo === 'banco' ? logoB(v) : c.tipo === 'crc' ? (v != null && v !== '' ? crc(v) : '') : c.tipo === 'usd' ? (v != null && v !== '' ? usd(v) : '') : c.tipo === 'monto' ? (v != null && v !== '' ? (esUSD(r) ? usd(v) : crc(v)) : '') : c.tipo === 'pct' ? (v != null && v !== '' ? num(v).toFixed(4) + '%' : '') : c.tipo === 'fecha' ? fCortaA(v) : esc(v || ''); return `<td class="${/crc|usd|monto|numero|pct/.test(c.tipo) ? 'num' : ''} nw">${t}</td>`; }
  if (c.tipo === 'banco') return `<td class="bc"><div class="bsel">${logoB(v)}<select class="ci" data-fc="${k}" aria-label="Banco"><option value="">Elegir…</option>${Object.entries(BANCOS).map(([a, b]) => `<option value="${a}" ${v === a ? 'selected' : ''}>${b}</option>`).join('')}</select></div></td>`;
  if (c.tipo === 'lista') { const ops = [...new Set((c.opciones || []).concat(v ? [v] : []))]; return `<td><select class="ci" data-fc="${k}"><option value=""></option>${ops.map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></td>`; }
  const num1 = /crc|usd|monto|numero|pct/.test(c.tipo), pre = c.tipo === 'crc' || (c.tipo === 'monto' && !esUSD(r)) ? '₡' : c.tipo === 'usd' || (c.tipo === 'monto' && esUSD(r)) ? 'US$' : c.tipo === 'pct' ? '%' : '';
  return `<td class="${num1 ? 'num' : ''}">${pre ? `<span class="pre">${pre}</span>` : ''}<input class="ci" data-fc="${k}" type="${c.tipo === 'fecha' ? 'date' : c.tipo === 'pct' ? 'number' : 'text'}" ${c.tipo === 'pct' ? 'step="any"' : num1 ? 'inputmode="decimal"' : ''} value="${esc(v == null || v === '' ? '' : num1 && c.tipo !== 'pct' ? milesTxt(v, c.tipo !== 'numero') : v)}"></td>`;
}
function tabla(sec) {
  const T = F[sec], cols = T.cols.filter(c => !c.oculta), ed = ED(), filas = T.filas;
  const tot = cols.map(c => { if (/crc|usd/.test(c.tipo)) { const s = filas.reduce((a, r) => a + num(r.v[c.id]), 0); return `<td class="num nw"><b>${c.tipo === 'crc' ? crc(s) : usd(s)}</b></td>`; }
    if (c.tipo === 'monto') { const a = filas.filter(r => !esUSD(r)).reduce((x, r) => x + num(r.v.monto), 0), b = filas.filter(esUSD).reduce((x, r) => x + num(r.v.monto), 0); return `<td class="num nw"><b>${crc(a)}</b>${b ? `<br><b>${usd(b)}</b>` : ''}</td>`; }
    if (c.id === 'interes' || c.id === 'total') { const a = filas.filter(r => !esUSD(r)).reduce((x, r) => x + (c.id === 'interes' ? calc(r).neto : calc(r).total), 0), b = filas.filter(esUSD).reduce((x, r) => x + (c.id === 'interes' ? calc(r).neto : calc(r).total), 0); return `<td class="num nw"><b>${crc(a)}</b>${b ? `<br><b>${usd(b)}</b>` : ''}</td>`; }
    return '<td></td>'; }).join('');
  const titulo = sec === 'cuentas' ? 'Cuentas bancarias' : 'Certificados de depósito a plazo (CDP)';
  return `<div class="sec-h"><div><h2>${titulo}</h2><p class="muted">${sec === 'cuentas' ? 'Editá los montos directamente en la tabla. Podés agregar líneas y columnas.' : 'El plazo, los días para liberar y el interés se calculan solos. El estado se sugiere por fecha y lo podés cambiar (Liberado, Renovado o uno nuevo).'}</p></div>
  <div class="acts">${ed ? `<button class="btn b-az" data-nfila="${sec}">＋ Agregar ${sec === 'cuentas' ? 'cuenta' : 'CDP'}</button><button class="btn b-sf" data-ncol="${sec}">＋ Columna</button><button class="btn b-sf" data-pegar="${sec}">📋 Pegar desde el banco</button><button class="btn b-sf" data-importar="${sec}">Importar Excel</button>` : ''}<button class="btn b-sf" data-exportar>Exportar Excel</button></div></div>
  ${sec === 'cdps' ? `<div class="cfg"><label>Base de cálculo (días por año)<select class="input" id="f-base" ${ed ? '' : 'disabled'}>${[365, 360].map(n => `<option ${num(F.base || 365) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label>Retención sobre intereses (%)<input class="input" id="f-ret" type="number" step="any" value="${esc(F.ret || 0)}" ${ed ? '' : 'disabled'}></label><label>Tipo de cambio (₡ por US$1)<input class="input" id="f-tc" type="number" step="any" value="${esc(F.tc || '')}" ${ed ? '' : 'disabled'}></label></div>` : ''}
  <div class="tw"><table class="t ft"><thead><tr>${ed ? '<th style="width:30px"></th>' : ''}${cols.map(c => `<th style="min-width:${c.ancho || 140}px" ${ed ? `data-dcol="${sec}|${c.id}"` : ''}><div class="thi"><span ${ed ? 'class="dgc" title="Arrastrá para mover la columna"' : ''}>${esc(c.nombre)}</span>${ed ? `<button class="cm" data-fcol="${sec}|${c.id}" aria-label="Opciones de ${esc(c.nombre)}">⋯</button>` : ''}</div></th>`).join('')}${ed || sec === 'cdps' ? `<th style="width:${sec === 'cdps' && ed ? 80 : 44}px"></th>` : ''}</tr></thead>
  <tbody>${filas.map(r => `<tr data-drow="${sec}|${r.id}">${ed ? '<td class="dgr" title="Arrastrá para mover la línea">⠿</td>' : ''}${cols.map(c => celdaF(sec, r, c)).join('')}${ed || sec === 'cdps' ? `<td class="nw">${sec === 'cdps' ? `<button class="ic" data-fdet="${r.id}" title="Ver detalle del CDP" aria-label="Ver detalle">🔍</button>` : ''}${ed ? `<button class="ic" data-ffdel="${sec}|${r.id}" title="Eliminar línea" style="color:var(--rojo)">✕</button>` : ''}</td>` : ''}</tr>`).join('') || `<tr><td colspan="${cols.length + 2}" class="muted" style="padding:18px">Todavía no hay líneas.</td></tr>`}</tbody>
  ${filas.length ? `<tfoot><tr class="ftot">${ed ? '<td></td>' : ''}${tot}${ed || sec === 'cdps' ? '<td></td>' : ''}</tr></tfoot>` : ''}</table></div>`;
}

/* ---------- Columnas ---------- */
function nuevaCol(sec, btn) {
  const m = menu(btn, Object.entries(TIPOSF).map(([k, l]) => `<button data-t="${k}">${l}</button>`).join(''));
  m.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; cerrarMenu(); const t = b.dataset.t, n = prompt('Nombre de la columna', TIPOSF[t].replace(/ \(.*\)/, '')); if (!n || !n.trim()) return;
    let ops = null; if (t === 'lista') { const o = prompt('Opciones separadas por coma', 'Opción 1, Opción 2'); ops = (o || '').split(',').map(x => x.trim()).filter(Boolean); }
    const id = uid(); hacer(d => d[sec].cols.push(Object.assign({ id, nombre: n.trim(), tipo: t, ancho: t === 'largo' ? 240 : 150 }, ops ? { opciones: ops } : {}))); pintar(); });
}
function menuCol(sec, id, btn) {
  const T = F[sec], c = T.cols.find(x => x.id === id), vis = T.cols.filter(x => !x.oculta), i = vis.indexOf(c);
  const m = menu(btn, `<button data-a="ren">Renombrar</button>${c.tipo === 'lista' || c.tipo === 'estcdp' ? '<button data-a="ops">Editar opciones</button>' : ''}${i > 0 ? '<button data-a="izq">Mover a la izquierda</button>' : ''}${i < vis.length - 1 ? '<button data-a="der">Mover a la derecha</button>' : ''}<hr><button class="dl" data-a="del">Eliminar columna</button>`);
  m.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; cerrarMenu();
    if (a === 'ren') { const n = prompt('Nombre de la columna', c.nombre); if (n && n.trim()) hacer(d => d[sec].cols.find(x => x.id === id).nombre = n.trim()); }
    if (a === 'ops') { const o = prompt('Opciones separadas por coma', (c.opciones || []).join(', ')); if (o != null) hacer(d => d[sec].cols.find(x => x.id === id).opciones = o.split(',').map(x => x.trim()).filter(Boolean)); }
    if (a === 'izq' || a === 'der') hacer(d => { const L = d[sec].cols, k = L.findIndex(x => x.id === id), j = L.findIndex(x => x.id === vis[i + (a === 'izq' ? -1 : 1)].id); [L[k], L[j]] = [L[j], L[k]]; });
    if (a === 'del' && confirm('¿Eliminar la columna «' + c.nombre + '»? Sus datos dejan de verse.')) hacer(d => d[sec].cols.find(x => x.id === id).oculta = true);
    pintar(); });
}

/* ---------- Pegar desde el banco ---------- */
const fechaCR = s => { const m = String(s || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; };
// Encuentra la línea existente que corresponde a un dato importado (para actualizarla en vez de duplicarla)
const dgF = x => String(x || '').replace(/\D/g, '');
function buscarFila(filas, v, sec) {
  if (sec !== 'cuentas') { const c = dgF(v.cert); return c ? filas.find(r => dgF(r.v.cert) === c) : null; }
  const ib = dgF(v.iban), nu = dgF(v.num), si = dgF(v.sinpe);
  return filas.find(r => { const rib = dgF(r.v.iban), rnu = dgF(r.v.num), rsi = dgF(r.v.sinpe);
    if (ib && rib) return ib === rib;
    if (nu && rnu && nu === rnu) return true;
    if (si && rsi && si.length >= 15 && si === rsi) return true;
    if (ib && rnu && rnu.length > 8 && ib.endsWith(rnu.slice(-10))) return true;
    if (nu && rib && nu.length > 8 && rib.endsWith(nu.slice(-10))) return true;
    return false; }) || null;
}
// Al actualizar: montos y fechas se reemplazan; nombres, alias y demás textos solo se llenan si estaban vacíos
function fusionar(T, ex, v) {
  Object.entries(v).forEach(([k, x]) => { if (x === '' || x == null) return;
    const c = T.cols.find(y => y.id === k), tipo = c ? c.tipo : 'texto', actual = ex.v[k];
    if (/crc|usd|monto|numero|pct|fecha/.test(tipo) || actual === '' || actual == null) ex.v[k] = x; });
}
const montoTxt = s => num(String(s || '').replace(/[^\d.,-]/g, '').replace(/,/g, ''));
function pegarModal(sec) {
  modal(`<h2>Pegar desde el banco</h2><p class="muted" style="margin:-6px 0 10px">${sec === 'cuentas' ? 'Copiá la tabla de cuentas del banco en línea (selección con el mouse → Ctrl+C) y pegala aquí.' : 'Pegá la tabla de CDPs (Número Certificado, Fechas, Moneda, Monto, Plazo, Tasa) o el «Detalle del CDP» (Información General). Podés pegar varios detalles seguidos.'}</p>
  <div class="fld"><label>Banco</label><select class="input" id="pg-b">${Object.entries(BANCOS).map(([a, b]) => `<option value="${a}">${b}</option>`).join('')}</select></div>
  <textarea class="input" id="pg-t" rows="10" placeholder="Pegá aquí…"></textarea><div class="ft"><button class="btn b-sf" data-cerrar>Cancelar</button><button class="btn b-az" id="pg-ok" data-sec="${sec}">Agregar</button></div>`);
}
function procesarPegado(sec, banco, txt) {
  const nuevos = [];
  if (sec === 'cuentas') {
    txt.split(/\n/).forEach(l => { const p = l.split('\t').map(x => x.trim());
      // Formato «Saldos confirmados» del Banco Nacional: Nombre · Cuenta 100-01-000-182700-5 · Moneda · Saldo · …
      const ctaBN = p.find(x => /^\d{3}-\d{2}-\d{3}-\d{6}-\d$/.test(x));
      if (ctaBN) { const i = p.indexOf(ctaBN), mon = p[i + 1] || '', saldo = p.find((x, k) => k > i + 1 && /^-?[\d,]+\.\d{2}$/.test(x)) || p[i + 2];
        const v = { banco: banco === 'otro' ? 'bn' : banco, num: ctaBN, nombre: p.slice(0, i).filter(Boolean).join(' '), act: hoyISO() };
        if (/d[oó]lar/i.test(mon)) v.usd = montoTxt(saldo); else v.crc = montoTxt(saldo); nuevos.push(v); return; }
      const iban = p.find(x => /^(CC-)?CR\d{6,}/i.test(x)); if (!iban) return; const sinpe = p.find(x => /^\d{15,}$/.test(x)) || '', cta = p.find(x => /^CC-\d{3}-\d+/.test(x)) || '';
      const nombre = p.find(x => x && !/^[₡$\d.,\s-]+$/.test(x) && x !== iban && x !== cta && !/^CC-/.test(x)) || '', montos = p.filter(x => /[₡$]/.test(x));
      const v = { banco, iban, sinpe, num: cta, nombre, act: hoyISO() }; montos.forEach(m => { if (m.includes('$')) v.usd = montoTxt(m); else v.crc = montoTxt(m); }); nuevos.push(v); });
  } else {
    if (/Certificado\s*:/i.test(txt)) {
      txt.split(/(?<!de )(?=Certificado\s*:)/i).forEach(b => { const g = re => { const m = b.match(re); return m ? m[1].trim() : ''; };
        const cert = g(/Certificado\s*:\s*(\d+)/i); if (!cert) return; const mon = /d[oó]lar/i.test(g(/Moneda\s*:\s*([^\t\n]+)/i)) ? 'Dólares' : 'Colones';
        nuevos.push({ banco, cert, tipo: /fija/i.test(g(/Tipo de Certificado\s*:\s*([^\t\n]+)/i)) ? 'Tasa fija' : g(/Tipo de Certificado\s*:\s*([^\t\n]+)/i), mon, monto: montoTxt(g(/Monto Invertido\s*:\s*([^\t\n]+)/i)), tasa: num(g(/Tasa\s*:\s*([\d.,]+)/i).replace(',', '.')),
          emi: fechaCR(g(/Fecha de Emisi[oó]n\s*:\s*([\d/]+)/i)), venc: fechaCR(g(/Fecha de Vencimiento\s*:\s*([\d/]+)/i)), freq: g(/Frecuencia de Pago\s*:\s*([^\t\n]+)/i), modo: g(/Modo de C[aá]lculo\s*:\s*([^\t\n]+)/i), renov: g(/Tipo de Renovaci[oó]n\s*:\s*([^\t\n]+)/i),
          ibanI: g(/Acreditar Intereses\s*:\s*([^\t\n]+)/i), ibanC: g(/Acreditar Capital\s*:\s*([^\t\n]+)/i), dueno: g(/Due[nñ]o\s*:\s*([^\t]+?)(?:\t|\n\s*Fecha|$)/i).replace(/\s*\n\s*/g, ' ') }); });
    } else txt.split(/\n/).forEach(l => { const p = l.split('\t').map(x => x.trim()); if (!/^\d{5,}$/.test(p[0] || '')) return;
      nuevos.push({ banco, cert: p[0], emi: fechaCR(p[1]), venc: fechaCR(p[2]), mon: /d[oó]lar/i.test(p[3]) ? 'Dólares' : 'Colones', monto: montoTxt(p[4]), tasa: num(String(p[6] || '').replace(/[^\d.]/g, '')), tipo: /fija/i.test(p[6]) ? 'Tasa fija' : '' }); });
  }
  if (!nuevos.length) return toast('No encontré datos en lo que pegaste. Revisá que copiaras la tabla completa.', 5000);
  let add = 0, upd = 0;
  hacer(d => nuevos.forEach(v => { const ex = buscarFila(d[sec].filas, v, sec);
    if (ex) { fusionar(d[sec], ex, v); upd++; } else { d[sec].filas.push({ id: uid(), v }); add++; } }));
  cerrarModal(); pintar(); toast(`${add} agregado${add === 1 ? '' : 's'}${upd ? ` · ${upd} actualizado${upd === 1 ? '' : 's'}` : ''}`, 4000);
}

/* ---------- Excel ---------- */
async function exportarF() {
  const wb = new ExcelJS.Workbook();
  ['cuentas', 'cdps'].forEach(sec => { const ws = wb.addWorksheet(sec === 'cuentas' ? 'Cuentas' : 'CDPs'), cols = F[sec].cols.filter(c => !c.oculta);
    ws.addRow(cols.map(c => c.nombre)); ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }; ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF001489' } };
    F[sec].filas.forEach(r => ws.addRow(cols.map(c => { if (c.tipo === 'estcdp') return calc(r).estado; if (c.tipo === 'calc') { const x = calc(r); return { plazo: x.plazo, faltan: x.faltan, interes: Math.round(x.neto * 100) / 100, total: Math.round(x.total * 100) / 100, estado: x.estado }[c.id]; } if (c.tipo === 'banco') return BANCOS[r.v[c.id]] || r.v[c.id] || ''; const v = r.v[c.id]; return /crc|usd|monto|numero|pct/.test(c.tipo) ? (v === '' || v == null ? '' : num(v)) : (v || ''); })));
    ws.columns.forEach(c => c.width = 20); });
  const t = totales(), wr = wb.addWorksheet('Resumen'); [['Tipo de cambio', t.tc], ['Cuentas ₡', t.ctaCRC], ['Cuentas US$', t.ctaUSD], ['CDPs vigentes ₡', t.cdpCRC], ['CDPs vigentes US$', t.cdpUSD], ['Total en colones', t.totCRC], ['Exportado', new Date().toLocaleString('es-CR') + ' por ' + S.nombre]].forEach(r => wr.addRow(r)); wr.getColumn(1).width = 24; wr.getColumn(2).width = 22;
  const buf = await wb.xlsx.writeBuffer(), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })); a.download = 'Finanzas_Activo2030_' + hoyISO() + '.xlsx'; a.click();
}
async function importarF(sec, file) {
  try { const wb = new ExcelJS.Workbook(); await wb.xlsx.load(await file.arrayBuffer());
    const ws = wb.worksheets.find(w => new RegExp(sec === 'cuentas' ? 'cuenta' : 'cdp', 'i').test(w.name)) || wb.worksheets[0];
    const tx = v => v == null ? '' : v instanceof Date ? v.toISOString().slice(0, 10) : typeof v === 'object' ? String(v.result != null ? v.result : v.text || '') : String(v).trim();
    const enc = ws.getRow(1).values.slice(1).map(tx); let n = 0, act = 0;
    hacer(d => { const T = d[sec]; const mapa = enc.map(h => { if (!h) return null; let c = T.cols.find(x => x.nombre.toLowerCase() === h.toLowerCase()); if (c && c.tipo === 'calc') return null; if (!c) { c = { id: uid(), nombre: h, tipo: 'texto', ancho: 150 }; T.cols.push(c); } return c; });
      ws.eachRow((row, rn) => { if (rn === 1) return; const vals = row.values.slice(1); if (!vals.some(x => tx(x))) return; const v = {};
        mapa.forEach((c, i) => { if (!c) return; let x = vals[i]; if (x == null || x === '') return; if (c.tipo === 'banco') { const s = tx(x).toLowerCase(); x = Object.keys(BANCOS).find(k => BANCOS[k].toLowerCase() === s || k === s) || 'otro'; } else if (/crc|usd|monto|numero|pct/.test(c.tipo)) x = num(tx(x)); else if (c.tipo === 'fecha') x = tx(x).slice(0, 10); else x = tx(x); v[c.id] = x; });
        if (!Object.keys(v).length) return; const ex = buscarFila(T.filas, v, sec);
        if (ex) { fusionar(T, ex, v); act++; } else { T.filas.push({ id: uid(), v }); n++; } }); });
    pintar(); toast(`${act} actualizada${act === 1 ? '' : 's'} · ${n} nueva${n === 1 ? '' : 's'}`, 5000);
  } catch (e) { console.error(e); toast('No se pudo leer el Excel'); }
}

/* ---------- Notas ---------- */
const COL_N = { am: ['Amarillo', '#fff4b8', '#e6c200'], ro: ['Rosado', '#ffd9e2', '#e8738f'], ve: ['Verde', '#d6f5dc', '#3fae5a'], ce: ['Celeste', '#d8ecff', '#3b8fe0'], li: ['Lila', '#e9ddff', '#8a63d2'], na: ['Naranja', '#ffe2c6', '#ef8a2e'], gr: ['Gris', '#eceef2', '#8a90a0'] };
let FN = '', FC = '';
function notas() {
  const ns = (F.notas || []).filter(n => (!FC || n.c === FC) && (!FN || (n.n + ' ' + n.d).toLowerCase().includes(FN.toLowerCase()))).sort((a, b) => (b.fijo ? 1 : 0) - (a.fijo ? 1 : 0) || b.f - a.f);
  return `<div class="sec-h"><div><h2>Notas</h2><p class="muted">Post-its con nombres y detalles. Tocá una nota para editarla.</p></div><div class="acts"><button class="btn b-az" data-nnota>＋ Nueva nota</button></div></div>
  <div class="n-fil"><input class="input" id="n-bus" placeholder="Buscar nombre o detalle…" value="${esc(FN)}"><div class="n-cols"><button class="n-sw ${FC ? '' : 'on'}" data-nfc="" title="Todos">Todas</button>${Object.entries(COL_N).map(([k, c]) => `<button class="n-sw ${FC === k ? 'on' : ''}" data-nfc="${k}" title="${c[0]}" style="background:${c[1]};border-color:${c[2]}"></button>`).join('')}</div></div>
  <div class="n-grid">${ns.length ? ns.map(n => { const c = COL_N[n.c] || COL_N.am; return `<button class="n-card" data-enota="${n.id}" style="background:${c[1]};border-top-color:${c[2]}">${n.fijo ? '<span class="n-pin">📌</span>' : ''}<b>${esc(n.n || 'Sin nombre')}</b><p>${esc(n.d || '').replace(/\n/g, '<br>')}</p><small>${esc(n.por || '')} · ${fHora(n.f)}</small></button>`; }).join('') : `<p class="muted">${(F.notas || []).length ? 'Ninguna nota coincide.' : 'Todavía no hay notas.'}</p>`}</div>`;
}
function editarNota(id) {
  const n = (F.notas || []).find(x => x.id === id) || { c: 'am' };
  const m = modal(`<h3>${id ? 'Editar nota' : 'Nueva nota'}</h3><div class="fld"><label>Nombre</label><input class="input" id="n-n" value="${esc(n.n || '')}" maxlength="80"></div>
  <div class="fld"><label>Detalles</label><textarea class="input" id="n-d" rows="7">${esc(n.d || '')}</textarea></div>
  <div class="fld"><label>Color</label><div class="n-cols">${Object.entries(COL_N).map(([k, c]) => `<button type="button" class="n-sw ${n.c === k ? 'on' : ''}" data-ncol="${k}" title="${c[0]}" style="background:${c[1]};border-color:${c[2]}"></button>`).join('')}</div></div>
  <label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" id="n-f" ${n.fijo ? 'checked' : ''}> 📌 Fijar arriba</label>
  <div class="ft">${id ? `<button class="btn b-sf" data-dnota="${id}" style="color:var(--rojo);margin-right:auto">Eliminar</button>` : ''}<button class="btn b-sf" data-cerrar>Cancelar</button><button class="btn b-az" data-gnota="${id || ''}">Guardar</button></div>`);
  m.dataset.col = n.c || 'am';
}

/* ---------- Eventos ---------- */
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'f-login') login(e.target); if (e.target.id === 'f-lock') desbloquear(); });
document.addEventListener('input', e => { if (e.target.id === 'n-bus') { FN = e.target.value; const q = FN.toLowerCase(); $$('.n-card').forEach(c => c.hidden = !!q && !c.textContent.toLowerCase().includes(q)); } });
document.addEventListener('change', e => { const t = e.target;
  if (t.dataset.fc) { const [sec, id, col] = t.dataset.fc.split('|'), c = F[sec].cols.find(x => x.id === col); let v = t.value;
    if (v === '__nuevo') { const n = (prompt('Nombre del nuevo estado') || '').trim(); if (!n) { pintar(); return; } v = n; hacer(d => { const cc = d[sec].cols.find(x => x.id === col); cc.opciones = [...new Set((cc.opciones || EST_CDP).concat(n))]; }); }
    if (/crc|usd|monto|numero|pct/.test(c.tipo)) v = v === '' ? null : num(v);
    hacer(d => { const r = d[sec].filas.find(x => x.id === id); if (r) { if (v === '' || v == null) delete r.v[col]; else r.v[col] = v; } }); setTimeout(pintar, 0); }
  if (t.id === 'f-tc') { const v = num(t.value); hacer(d => d.tc = v); setTimeout(pintar, 0); }
  if (t.id === 'f-base') { const v = num(t.value); hacer(d => d.base = v); setTimeout(pintar, 0); }
  if (t.id === 'f-ret') { const v = num(t.value); hacer(d => d.ret = v); setTimeout(pintar, 0); }
  if (t.id === 't-imp' && t.files[0]) return cargarArchivoTel(t.files[0]);
  if (t.id === 't-mes') { TEL = { mes: t.value, D: null, rows: null, P: null, cargando: null }; return pintar(); }
  if (t.id === 'f-imp' && t.files[0]) importarF(t.dataset.sec, t.files[0]);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (menuAbierto) return cerrarMenu(); if ($('#modal')) return cerrarModal(); } if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('ci') && e.target.tagName === 'INPUT') e.target.blur(); });
// Abre el calendario al tocar cualquier parte de la celda de fecha
document.addEventListener('click', e => { const t = e.target; if (t && t.matches && t.matches('input.ci[type=date]') && t.showPicker) { try { t.showPicker(); } catch (_) { } }
  const h = t && t.closest && t.closest('[data-hoy]'); if (h) { const i = h.parentNode.querySelector('input[type=date]'); if (i) { i.value = hoyISO(); i.dispatchEvent(new Event('change', { bubbles: true })); } } });
document.addEventListener('click', e => {
  if (menuAbierto && !menuAbierto.contains(e.target)) cerrarMenu();
  const t = e.target.closest('button'); if (!t) { if (e.target.id === 'scrim') cerrarModal(); return; } const d = t.dataset;
  if (t.id === 'tema-btn') return;
  if (d.cerrar !== undefined) return cerrarModal();
  if (t.id === 'b-lock' || d.act === 'lock') return bloquear();
  if (d.act === 'salir' || t.id === 'lk-salir') return salir();
  if (t.id === 'b-cuenta') return menu(t, `<div style="padding:8px 10px"><b>${esc(S.nombre)}</b><br><small style="color:var(--muted)">Finanzas</small></div><hr><button data-act="lock">🔒 Bloquear pantalla</button><button data-go="portal">↩ Volver al portal</button><button data-act="salir">Cerrar sesión</button>`);
  if (d.go === 'portal') { location.href = '../'; return; }
  if (d.tab) { TAB = d.tab; cerrarMenu(); return pintar(); }
  if (d.nnota !== undefined) return editarNota('');
  if (d.enota) return editarNota(d.enota);
  if (d.nfc !== undefined) { FC = d.nfc; return pintar(); }
  if (d.ncol && t.classList.contains('n-sw')) { $('#modal').dataset.col = d.ncol; $$('#modal .n-sw').forEach(b => b.classList.toggle('on', b === t)); return; }
  if (d.gnota !== undefined) { const v = { n: $('#n-n').value.trim(), d: $('#n-d').value.trim(), c: $('#modal').dataset.col, fijo: $('#n-f').checked }; if (!v.n && !v.d) return toast('Escribí un nombre o un detalle.'); const id = d.gnota;
    hacer(x => { x.notas = x.notas || []; const z = id && x.notas.find(q => q.id === id); if (z) Object.assign(z, v, { f: Date.now(), por: S.nombre }); else x.notas.push(Object.assign({ id: uid(), f: Date.now(), por: S.nombre }, v)); }); cerrarModal(); return pintar(); }
  if (d.dnota) { if (!confirm('¿Eliminar esta nota?')) return; hacer(x => x.notas = (x.notas || []).filter(q => q.id !== d.dnota)); cerrarModal(); return pintar(); }
  if (d.nfila) { const sec = d.nfila, v = sec === 'cuentas' ? { act: hoyISO() } : { mon: 'Colones', tipo: 'Tasa fija', freq: 'Al vencimiento', emi: hoyISO() }; hacer(x => x[sec].filas.push({ id: uid(), v })); pintar(); const l = $$('tbody tr'); l.length && l[l.length - 1].scrollIntoView({ block: 'center' }); return; }
  if (d.ffdel) { const [sec, id] = d.ffdel.split('|'), r = F[sec].filas.find(x => x.id === id), n = r.v.nombre || r.v.cert || 'esta línea'; if (confirm('¿Eliminar «' + n + '»?')) { hacer(x => x[sec].filas = x[sec].filas.filter(z => z.id !== id)); pintar(); } return; }
  if (d.ncol) return nuevaCol(d.ncol, t);
  if (d.fdet) return detalleCDP(d.fdet);
  if (d.tsubir !== undefined) return subirTel();
  if (d.tborrar) return borrarMesTel(d.tborrar);
  if (d.fcol) { const [sec, id] = d.fcol.split('|'); return menuCol(sec, id, t); }
  if (d.pegar) return pegarModal(d.pegar);
  if (t.id === 'pg-ok') return procesarPegado(d.sec, $('#pg-b').value, $('#pg-t').value);
  if (d.importar) { let i = $('#f-imp'); if (!i) { i = document.createElement('input'); i.type = 'file'; i.id = 'f-imp'; i.accept = '.xlsx'; i.hidden = true; document.body.appendChild(i); } i.dataset.sec = d.importar; i.value = ''; i.click(); return; }
  if (d.exportar !== undefined) return exportarF();
});
addEventListener('beforeunload', e => { if (pendF.length) { e.preventDefault(); e.returnValue = ''; } });
/* ---------- Arrastrar columnas y líneas (mouse y táctil) ---------- */
(function () { let D = null;
  const fin = () => { document.querySelectorAll('.dg-on,.dg-ov').forEach(x => x.classList.remove('dg-on', 'dg-ov', 'dg-a', 'dg-b')); document.body.classList.remove('dg-mv'); };
  document.addEventListener('pointerdown', e => { if (e.button > 0) return; const g = e.target.closest('.dgr, .dgc'); if (!g) return;
    const fila = g.classList.contains('dgr'), el = fila ? g.closest('tr') : g.closest('th');
    D = { fila, el, x: e.clientX, y: e.clientY, on: false, tgt: null, ref: fila ? el.dataset.drow : el.dataset.dcol }; if (fila) e.preventDefault(); });
  document.addEventListener('pointermove', e => { if (!D) return;
    if (!D.on) { if (Math.abs(e.clientX - D.x) + Math.abs(e.clientY - D.y) < 6) return; D.on = true; D.el.classList.add('dg-on'); document.body.classList.add('dg-mv'); }
    e.preventDefault(); const u = document.elementFromPoint(e.clientX, e.clientY); const t = u && u.closest(D.fila ? 'tr[data-drow]' : 'th[data-dcol]');
    document.querySelectorAll('.dg-ov').forEach(x => x.classList.remove('dg-ov', 'dg-a', 'dg-b'));
    if (t && t !== D.el && (D.fila ? t.dataset.drow : t.dataset.dcol).split('|')[0] === D.ref.split('|')[0]) { const r = t.getBoundingClientRect(); const desp = D.fila ? e.clientY > r.top + r.height / 2 : e.clientX > r.left + r.width / 2;
      t.classList.add('dg-ov', desp ? 'dg-b' : 'dg-a'); D.tgt = { id: (D.fila ? t.dataset.drow : t.dataset.dcol).split('|')[1], desp }; } else D.tgt = null; }, { passive: false });
  const soltar = () => { if (!D) return; const d0 = D; D = null; fin(); if (!d0.on || !d0.tgt) return; const [sec, id] = d0.ref.split('|');
    hacer(d => { const L = d0.fila ? d[sec].filas : d[sec].cols, k = L.findIndex(x => x.id === id); if (k < 0) return; const [it] = L.splice(k, 1); let j = L.findIndex(x => x.id === d0.tgt.id); if (j < 0) { L.splice(k, 0, it); return; } L.splice(j + (d0.tgt.desp ? 1 : 0), 0, it); });
    pintar(); };
  document.addEventListener('pointerup', soltar); document.addEventListener('pointercancel', () => { D = null; fin(); });
})();

/* ---------- Detalle de un CDP ---------- */
function detalleCDP(id) {
  const r = F.cdps.filas.find(x => x.id === id); if (!r) return; const v = r.v, x = calc(r), m = n => x.usd ? usd(n) : crc(n);
  const val = c => { const y = v[c.id]; if (c.tipo === 'estcdp') return esc(x.estado || '—') + (x.estado && !x.manual ? ' <small class="muted">(automático)</small>' : ''); if (c.tipo === 'calc') return { plazo: x.plazo != null ? x.plazo + ' días' : '—', faltan: x.faltan == null ? '—' : x.faltan < 0 ? 'Venció hace ' + (-x.faltan) + ' días' : x.faltan + ' días', interes: x.plazo != null ? m(x.neto) : '—', total: x.plazo != null ? m(x.total) : '—', estado: x.estado || '—' }[c.id] || '—';
    if (y == null || y === '') return '—'; if (c.tipo === 'banco') return BANCOS[y] || y; if (c.tipo === 'monto') return m(y); if (c.tipo === 'crc') return crc(y); if (c.tipo === 'usd') return usd(y); if (c.tipo === 'pct') return num(y).toFixed(4) + ' %'; if (c.tipo === 'fecha') return fCortaA(y); return esc(y); };
  const pct = x.plazo ? Math.max(0, Math.min(100, Math.round((x.plazo - Math.max(x.faltan, 0)) / x.plazo * 100))) : 0;
  const cols = F.cdps.cols.filter(c => !c.oculta && c.id !== 'banco' && c.id !== 'cert');
  modal(`<div class="det-h">${logoB(v.banco)}<div><small>Certificado</small><h3>${esc(v.cert || 'Sin número')}</h3></div>${x.estado ? `<span class="est-p ${estCls(x.estado)}">${x.estado}</span>` : ''}</div>
  <div class="det-k"><div><small>Monto invertido</small><b class="nw">${v.monto ? m(v.monto) : '—'}</b></div><div><small>Interés estimado</small><b class="nw">${x.plazo != null ? m(x.neto) : '—'}</b></div><div><small>Total al liberar</small><b class="nw">${x.plazo != null ? m(x.total) : '—'}</b></div></div>
  ${x.plazo ? `<div class="det-p"><div class="det-pb"><i style="width:${pct}%"></i></div><span>${pct}% del plazo transcurrido · ${x.faltan < 0 ? 'venció hace ' + (-x.faltan) + ' días' : 'faltan ' + x.faltan + ' días'}</span></div>` : ''}
  <h4 class="det-t">Información general</h4><dl class="det-g">${cols.map(c => `<div><dt>${esc(c.nombre)}</dt><dd>${val(c)}</dd></div>`).join('')}</dl>
  <div class="ft"><button class="btn b-az" data-cerrar>Cerrar</button></div>`).classList.add('det');
}
/* ---------- Teletón: dashboard de movimientos por mes ---------- */
const MESES_T = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
const nomMes = id => { const [y, m] = String(id).split('-'); return MESES_T[+m - 1] ? MESES_T[+m - 1][0].toUpperCase() + MESES_T[+m - 1].slice(1) + ' ' + y : id; };
const rutaTel = id => 'finanzas/teleton-' + id + '.json';
const telMeses = () => ((F.teleton && F.teleton.meses) || []).slice().sort((a, b) => a.id < b.id ? 1 : -1);
let TEL = { mes: null, D: null, rows: null, P: null, cargando: null };
async function gzB64(str) { const b = new Uint8Array(await new Response(new Blob([str]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); }
async function unGzB64(b64) { const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); return new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
function extraerD(txt) { const i = txt.indexOf('const D='); if (i < 0) return null; const j = txt.indexOf('{', i); let dep = 0, str = false, es = false;
  for (let k = j; k < txt.length; k++) { const c = txt[k]; if (str) { if (es) es = false; else if (c === '\\') es = true; else if (c === '"') str = false; continue; }
    if (c === '"') str = true; else if (c === '{') dep++; else if (c === '}' && !--dep) return JSON.parse(txt.slice(j, k + 1)); } return null; }
function csvAD(txt) { const L = txt.replace(/^﻿/, '').split(/\r?\n/).filter(Boolean); if (L.length < 2) return null; const sep = L[0].includes(';') ? ';' : ',';
  const parse = l => { const o = []; let c = '', q = false; for (let i = 0; i < l.length; i++) { const ch = l[i]; if (q) { if (ch === '"' && l[i + 1] === '"') { c += '"'; i++; } else if (ch === '"') q = false; else c += ch; } else if (ch === '"') q = true; else if (ch === sep) { o.push(c); c = ''; } else c += ch; } o.push(c); return o; };
  const h = parse(L[0]).map(x => x.toLowerCase()), ix = re => h.findIndex(x => re.test(x)), iF = ix(/fecha/), iD = ix(/documento/), iN = ix(/movimiento/), iG = ix(/grupo/), iT = ix(/tipo/), iDe = ix(/descrip/), iO = ix(/oficina/), iM = ix(/monto/);
  if (iF < 0 || iM < 0) return null; const t = [], r = [];
  L.slice(1).forEach(l => { const p = parse(l), tp = iT >= 0 ? p[iT] : 'Sin tipo'; let k = t.indexOf(tp); if (k < 0) { t.push(tp); k = t.length - 1; }
    const m = Math.abs(num(String(p[iM]).replace(/\./g, '').replace(',', '.'))) || Math.abs(num(p[iM]));
    r.push([String(p[iF]).replace('T', ' ').slice(0, 16), iD >= 0 ? p[iD] : '', iN >= 0 && /egreso|d[eé]bito/i.test(p[iN]) ? 0 : 1, iG >= 0 ? (/^sin/i.test(p[iG]) ? 0 : 1) : (/sinpe/i.test(tp) ? 1 : 0), k, iDe >= 0 ? p[iDe] : '', iO >= 0 ? p[iO] : '', m]); });
  return { t, r }; }
function mesDe(D) { const c = {}; D.r.forEach(a => { const k = String(a[0]).slice(0, 7); c[k] = (c[k] || 0) + 1; }); return Object.keys(c).sort((a, b) => c[b] - c[a])[0]; }
function subirTel() { let i = $('#t-imp'); if (!i) { i = document.createElement('input'); i.type = 'file'; i.id = 't-imp'; i.accept = '.html,.htm,.csv'; i.hidden = true; document.body.appendChild(i); } i.value = ''; i.click(); }
async function cargarArchivoTel(file) {
  try { const txt = await file.text(); const D = /\.csv$/i.test(file.name) ? csvAD(txt) : extraerD(txt);
    if (!D || !Array.isArray(D.t) || !Array.isArray(D.r) || !D.r.length) return toast('No encontré movimientos en ese archivo. Usá el HTML del dashboard o un CSV de movimientos.', 6000);
    const id = mesDe(D); if (F.teleton && (F.teleton.meses || []).some(x => x.id === id) && !confirm(`Ya hay datos de ${nomMes(id)}. ¿Reemplazarlos con este archivo?`)) return;
    toast('Cifrando y guardando ' + D.r.length.toLocaleString('es-CR') + ' movimientos…', 20000);
    await A.guardar({ [rutaTel(id)]: await A.cifrar(K, { gz: await gzB64(JSON.stringify(D)) }) }, 'Finanzas: movimientos Teletón ' + id);
    const ing = D.r.filter(a => a[2]).reduce((s, a) => s + a[7], 0), egr = D.r.filter(a => !a[2]).reduce((s, a) => s + a[7], 0);
    hacer(d => { d.teleton = d.teleton || { meses: [] }; d.teleton.meses = d.teleton.meses.filter(x => x.id !== id).concat({ id, n: D.r.length, ing, egr, archivo: file.name, act: hoyISO(), por: S.nombre }); });
    D.__mes = id; TEL = { mes: id, D, rows: null, P: null, cargando: null }; TAB = 'teleton'; pintar(); toast(`${nomMes(id)}: ${D.r.length.toLocaleString('es-CR')} movimientos guardados (cifrados)`, 5000);
  } catch (e) { console.error(e); toast('No se pudo cargar el archivo: ' + (e.message || e), 6000); }
}
async function abrirMesTel(id) { if (TEL.cargando === id) return; TEL = { mes: id, D: null, rows: null, P: null, cargando: id };
  try { const p = await A.leer(rutaTel(id)); if (!p) throw new Error('No encontré el archivo del mes'); const o = await A.descifrar(K, p); const D = o.gz ? JSON.parse(await unGzB64(o.gz)) : o;
    if (TEL.cargando !== id) return; D.__mes = id; TEL.D = D; } catch (e) { console.error(e); toast('No se pudo abrir ' + nomMes(id) + ': ' + (e.message || e), 6000); }
  TEL.cargando = null; if (TAB === 'teleton') pintar(); }
function borrarMesTel(id) { if (!confirm(`¿Eliminar los movimientos de ${nomMes(id)}? Esto no se puede deshacer.`)) return;
  A.guardar({ [rutaTel(id)]: null }, 'Finanzas: elimina movimientos Teletón ' + id).catch(() => { });
  hacer(d => { if (d.teleton) d.teleton.meses = d.teleton.meses.filter(x => x.id !== id); }); TEL = { mes: null, D: null, rows: null, P: null, cargando: null }; pintar(); }
function teleton() {
  const ms = telMeses(), ed = ED(); if (!TEL.mes || !ms.some(x => x.id === TEL.mes)) TEL.mes = ms[0] ? ms[0].id : null;
  const cab = `<div class="sec-h"><div><h2>Teletón${TEL.mes ? ' · ' + nomMes(TEL.mes) : ''}</h2><p class="muted">Movimientos de la cuenta por mes: filtrá por fechas, horas, tipo o texto y tocá las barras para profundizar.</p></div>
    <div class="acts">${ms.length > 1 ? `<select class="input" id="t-mes" aria-label="Mes">${ms.map(x => `<option value="${x.id}" ${x.id === TEL.mes ? 'selected' : ''}>${nomMes(x.id)}</option>`).join('')}</select>` : ''}${ed ? `<button class="btn b-az" data-tsubir>＋ Cargar movimientos</button>${TEL.mes ? `<button class="btn b-sf" data-tborrar="${TEL.mes}" style="color:var(--rojo)">Eliminar mes</button>` : ''}` : ''}</div></div>`;
  if (!TEL.mes) return cab + `<div class="card tel-v"><h3>Todavía no hay movimientos cargados</h3><p class="muted">Tocá <b>＋ Cargar movimientos</b> y elegí el HTML del dashboard de movimientos (o un CSV con Fecha y hora, Documento, Movimiento, Tipo, Descripción, Oficina y Monto). Se cifra en tu navegador antes de guardarse; cada mes queda aparte.</p></div>`;
  if (!TEL.D || TEL.D.__mes !== TEL.mes) { if (TEL.D && TEL.D.__mes !== TEL.mes) TEL.D = null; if (!TEL.D) { setTimeout(() => abrirMesTel(TEL.mes), 0); return cab + '<div class="card tel-v"><p class="muted">Descifrando los movimientos del mes…</p></div>'; } }
  const info = ms.find(x => x.id === TEL.mes) || {};
  return cab + `<div class="tel">
  <p class="muted tel-sub">Con los filtros actuales hay <b class="nw" id="rC"></b> movimientos por <b class="nw" id="rM"></b>; <b class="nw" id="rS"></b> son por SINPE.</p>
  <div class="card"><h3>Escenario</h3><p class="hint">Combiná fechas, horas del día, tipo y texto. También podés tocar una barra de los gráficos para filtrar por esa hora, día o tipo.</p>
  <div class="filters"><label>Desde<input class="input" type="datetime-local" id="fDesde"></label><label>Hasta<input class="input" type="datetime-local" id="fHasta"></label>
  <label>Horas del día<span class="hrs"><select class="input" id="fHIni"></select>a<select class="input" id="fHFin"></select></span></label>
  <label>Movimiento<select class="input" id="fNat"><option value="Ingreso">Ingresos</option><option value="Egreso">Egresos</option><option value="">Todos</option></select></label>
  <label>Grupo<select class="input" id="fGrupo"><option value="">SINPE y sin SINPE</option><option value="SINPE">Solo SINPE</option><option value="Sin SINPE">Solo sin SINPE</option></select></label>
  <label>Tipo<select class="input" id="fTipo"></select></label><label>Buscar en descripción u oficina<input class="input" type="search" id="fQ" placeholder="Ej.: teleton, Grecia, team 1"></label>
  <label>Gráficos en<select class="input" id="fMed"><option value="c">Cantidad</option><option value="m">Monto (₡)</option></select></label><button class="btn b-sf" id="fReset" type="button">Restablecer filtros</button></div></div>
  <div class="tcards"><div class="card"><div class="lbl">Total del escenario</div><div class="big" id="kTM"></div><div class="lbl"><span class="nw" id="kTC"></span> movimientos</div></div>
  <div class="card"><div class="lbl">SINPE</div><div class="big" id="kSM"></div><div class="lbl"><span class="nw" id="kSC"></span> movimientos</div></div>
  <div class="card"><div class="lbl">Sin SINPE</div><div class="big" id="kOM"></div><div class="lbl"><span class="nw" id="kOC"></span> movimientos</div></div>
  <div class="card"><div class="lbl">Promedio por movimiento</div><div class="big" id="kP"></div><div class="lbl">Hora con más movimientos: <span class="nw" id="kPico"></span></div></div></div>
  <div class="g2"><div class="card"><h3>Por hora del día</h3><p class="hint">Tocá una hora para quedarte solo con ella.</p><div class="leg"><span><i class="sw" style="background:var(--c1)"></i>SINPE</span><span><i class="sw" style="background:var(--c2)"></i>Sin SINPE</span></div><div class="chart" id="chHora"></div></div>
  <div class="card"><h3>Por día</h3><p class="hint">Tocá un día para quedarte solo con ese día.</p><div class="leg"><span><i class="sw" style="background:var(--c1)"></i>SINPE</span><span><i class="sw" style="background:var(--c2)"></i>Sin SINPE</span></div><div class="chart" id="chDia"></div></div></div>
  <div class="card"><h3>Por tipo</h3><p class="hint">Tocá un tipo para ver solo ese en el detalle.</p><div class="chart" id="chTipo"></div></div>
  <div class="card" id="detalle"><div class="row"><h3>Detalle de movimientos</h3><button class="btn b-sf" id="csv" type="button">Descargar CSV del escenario</button></div><p class="hint" id="nota"></p>
  <div class="ttw"><table class="tt2"><thead><tr><th>Fecha y hora</th><th>Documento</th><th>Movimiento</th><th>Tipo</th><th>Descripción</th><th>Oficina</th><th class="n">Monto (₡)</th></tr></thead><tbody id="tb"></tbody></table></div></div>
  <p class="hint">Fuente: ${esc(info.archivo || 'archivo cargado')} · cargado ${info.act ? 'el ' + fCortaA(info.act) : ''}${info.por ? ' por ' + esc(info.por) : ''} · ${(info.n || 0).toLocaleString('es-CR')} movimientos.</p></div>`;
}
function montarTel() {
  const box = $('.tel'); if (!box || !TEL.D) return; const D = TEL.D, g = id => document.getElementById(id);
  if (!TEL.rows) TEL.rows = D.r.map(a => ({ f: a[0], h: +String(a[0]).slice(11, 13), doc: a[1], nat: a[2] ? 'Ingreso' : 'Egreso', sin: a[3] ? 'SINPE' : 'Sin SINPE', tipo: D.t[a[4]], desc: a[5] || '', ofi: a[6] || '', m: +a[7] || 0 }));
  const ROWS = TEL.rows, fechas = ROWS.map(r => r.f).sort(), DEF = { desde: fechas[0].slice(0, 10) + 'T00:00', hasta: fechas[fechas.length - 1].slice(0, 10) + 'T23:59', hIni: 0, hFin: 23, nat: 'Ingreso', grupo: '', tipo: '', q: '', med: 'c' };
  if (!TEL.P) TEL.P = { ...DEF }; const P = TEL.P, NB = ' ';
  const fc = v => Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, NB), fm = v => '₡' + fc(v), f2 = v => { const [i, d] = v.toFixed(2).split('.'); return fc(+i) + ',' + d; };
  const fs = v => v >= 1e6 ? (v / 1e6).toFixed(1).replace('.', ',') + NB + 'M' : v >= 1e3 ? fc(v / 1e3) + NB + 'k' : fc(v), fd = s => s.slice(8, 10) + '/' + s.slice(5, 7), p2 = h => String(h).padStart(2, '0');
  const NS = 'http://www.w3.org/2000/svg', el = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); p && p.appendChild(e); return e; };
  g('fDesde').min = g('fHasta').min = DEF.desde; g('fDesde').max = g('fHasta').max = DEF.hasta;
  for (let h = 0; h < 24; h++) { g('fHIni').add(new Option(p2(h), h)); g('fHFin').add(new Option(h == 23 ? '23:59' : p2(h), h)); }
  g('fTipo').add(new Option('Todos los tipos', '')); [...D.t].sort().forEach(t => g('fTipo').add(new Option(t, t)));
  const MAP = { fDesde: 'desde', fHasta: 'hasta', fHIni: 'hIni', fFin: 'x', fHFin: 'hFin', fNat: 'nat', fGrupo: 'grupo', fTipo: 'tipo', fMed: 'med' }; delete MAP.fFin;
  const sync = () => { for (const id in MAP) g(id).value = String(P[MAP[id]]); if (document.activeElement !== g('fQ')) g('fQ').value = P.q; };
  for (const id in MAP) g(id).addEventListener('change', e => { const v = e.target.value; if (e.target.type === 'datetime-local' && !(v && e.target.validity.valid)) return; P[MAP[id]] = /hIni|hFin/.test(MAP[id]) ? +v : v; render(); });
  let qt; g('fQ').addEventListener('input', () => { clearTimeout(qt); qt = setTimeout(() => { P.q = g('fQ').value; render(); }, 300); });
  g('fReset').onclick = () => { Object.assign(P, DEF); sync(); render(); };
  const setP = o => { Object.assign(P, o); sync(); render(); };
  const filt = () => { const d0 = P.desde.replace('T', ' '), d1 = P.hasta.replace('T', ' ') + '￿', hi = P.hIni, hf = P.hFin, q = P.q.toLowerCase().trim();
    return ROWS.filter(r => r.f >= d0 && r.f <= d1 && (hi <= hf ? r.h >= hi && r.h <= hf : r.h >= hi || r.h <= hf) && (!P.nat || r.nat === P.nat) && (!P.grupo || r.sin === P.grupo) && (!P.tipo || r.tipo === P.tipo) && (!q || (r.desc + ' ' + r.ofi).toLowerCase().includes(q))); };
  const sum = a => a.reduce((s, r) => s + r.m, 0);
  const tipOf = b => { let t = b.querySelector('.tip'); if (!t) { t = document.createElement('div'); t.className = 'tip'; b.appendChild(t); } return t; };
  const showTip = (b, e, txt) => { const t = tipOf(b), r = b.getBoundingClientRect(); t.textContent = txt; t.style.display = 'block'; const x = e.clientX - r.left, y = e.clientY - r.top; t.style.left = Math.max(0, Math.min(x + 10, r.width - t.offsetWidth)) + 'px'; t.style.top = (y + 14) + 'px'; };
  function stacked(b, data, lab, click, aria) { b.innerHTML = ''; if (!data.length) { b.textContent = 'No hay movimientos con estos filtros.'; return; }
    const med = P.med, W = b.clientWidth || 400, H = 260, m = { t: 12, r: 6, b: 28, l: 52 }, iw = W - m.l - m.r, ih = H - m.t - m.b;
    const sv = v => med === 'm' ? v.sm : v.sc, ov = v => med === 'm' ? v.om : v.oc, fmt = med === 'm' ? fm : fc;
    let mx = Math.max(1, ...data.map(d => sv(d) + ov(d))); const st = Math.pow(10, Math.floor(Math.log10(mx))); mx = Math.ceil(mx / st) * st;
    const s = el('svg', { viewBox: `0 0 ${W} ${H}`, height: H, role: 'img', 'aria-label': aria }, b), y = v => m.t + ih - v / mx * ih;
    for (let i = 0; i <= 4; i++) { const v = mx * i / 4; el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: 'var(--line)' }, s); el('text', { x: m.l - 6, y: y(v) + 4, 'text-anchor': 'end' }, s).textContent = med === 'm' ? fs(v) : fc(v); }
    const bw = iw / data.length, every = Math.ceil(data.length / Math.max(1, Math.floor(iw / (String(data[0].k).length > 2 ? 52 : 30))));
    data.forEach((d, i) => { const x = m.l + i * bw, gg = el('g', { class: 'clk' }, s), pad = bw * 0.12; el('rect', { x, y: m.t, width: bw, height: ih, fill: 'transparent' }, gg);
      el('rect', { x: x + pad, y: y(sv(d)), width: bw - 2 * pad, height: ih + m.t - y(sv(d)), fill: 'var(--c1)', rx: 2 }, gg);
      el('rect', { x: x + pad, y: y(sv(d) + ov(d)), width: bw - 2 * pad, height: y(sv(d)) - y(sv(d) + ov(d)), fill: 'var(--c2)', rx: 2 }, gg);
      if (i % every === 0) el('text', { x: x + bw / 2, y: H - 8, 'text-anchor': 'middle' }, s).textContent = lab(d.k);
      gg.addEventListener('mousemove', e => showTip(b, e, `${lab(d.k)}: SINPE ${fmt(sv(d))} · sin SINPE ${fmt(ov(d))}`)); gg.addEventListener('mouseleave', () => tipOf(b).style.display = 'none'); gg.addEventListener('click', () => click(d.k)); }); }
  const agg = (rows, key) => { const M = new Map(); rows.forEach(r => { const k = key(r); let o = M.get(k); if (!o) M.set(k, o = { k, sc: 0, sm: 0, oc: 0, om: 0 }); if (r.sin === 'SINPE') { o.sc++; o.sm += r.m; } else { o.oc++; o.om += r.m; } }); return M; };
  let CUR = [];
  function render() { const r = CUR = filt(), s = r.filter(x => x.sin === 'SINPE'), o = r.filter(x => x.sin !== 'SINPE'), tot = sum(r);
    g('rC').textContent = g('kTC').textContent = fc(r.length); g('rM').textContent = g('kTM').textContent = fm(tot); g('rS').textContent = g('kSC').textContent = fc(s.length);
    g('kSM').textContent = fm(sum(s)); g('kOM').textContent = fm(sum(o)); g('kOC').textContent = fc(o.length); g('kP').textContent = r.length ? fm(tot / r.length) : '—';
    const hm = agg(r, x => x.h), hrs = [...Array(24).keys()].map(h => hm.get(h) || { k: h, sc: 0, sm: 0, oc: 0, om: 0 });
    const pk = hrs.reduce((a, b) => (b.sc + b.oc) > (a.sc + a.oc) ? b : a); g('kPico').textContent = (pk.sc + pk.oc) ? p2(pk.k) + ':00 (' + fc(pk.sc + pk.oc) + ')' : '—';
    stacked(g('chHora'), r.length ? hrs : [], p2, h => setP({ hIni: h, hFin: h }), 'Barras por hora del día');
    stacked(g('chDia'), [...agg(r, x => x.f.slice(0, 10)).values()].sort((a, b) => a.k < b.k ? -1 : 1), fd, d => setP({ desde: d + 'T00:00', hasta: d + 'T23:59' }), 'Barras por día');
    const b = g('chTipo'); b.innerHTML = ''; const tm = new Map(); r.forEach(x => { let t = tm.get(x.tipo); if (!t) tm.set(x.tipo, t = { tipo: x.tipo, sin: x.sin, c: 0, m: 0 }); t.c++; t.m += x.m; });
    const tl = [...tm.values()].sort((a, c) => c.m - a.m); if (!tl.length) b.textContent = 'No hay movimientos con estos filtros.'; else {
      const W = b.clientWidth || 400, rh = 30, H = tl.length * rh + 6, lw = Math.min(230, W * .42), mx = Math.max(1, ...tl.map(t => t.m)), bw = v => Math.max(2, v / mx * Math.max(40, W - lw - 110));
      const s2 = el('svg', { viewBox: `0 0 ${W} ${H}`, height: H, role: 'img', 'aria-label': 'Barras por tipo' }, b);
      tl.forEach((t, i) => { const gg = el('g', { class: 'clk', transform: `translate(0,${i * rh + 3})` }, s2); el('rect', { x: 0, y: 0, width: W, height: rh, fill: 'transparent' }, gg);
        const tx = el('text', { y: rh / 2 + 4 }, gg); tx.textContent = t.tipo; let st = t.tipo; while (tx.getComputedTextLength() > lw - 8 && st.length > 3) { st = st.slice(0, -2); tx.textContent = st + '…'; }
        el('rect', { x: lw, y: 4, height: rh - 12, rx: 3, width: bw(t.m), fill: t.sin === 'SINPE' ? 'var(--c1)' : 'var(--c2)', opacity: !P.tipo || P.tipo === t.tipo ? 1 : .35 }, gg);
        el('text', { x: lw + bw(t.m) + 6, y: rh / 2 + 4 }, gg).textContent = fc(t.c) + ' · ' + fs(t.m);
        gg.addEventListener('mousemove', e => showTip(b, e, `${t.tipo}: ${fc(t.c)} mov. · ${fm(t.m)}`)); gg.addEventListener('mouseleave', () => tipOf(b).style.display = 'none');
        gg.addEventListener('click', () => { setP({ tipo: P.tipo === t.tipo ? '' : t.tipo }); g('detalle').scrollIntoView({ behavior: 'smooth' }); }); }); }
    const MAX = 2000; g('nota').textContent = r.length > MAX ? `Mostrando los primeros ${fc(MAX)} de ${fc(r.length)} movimientos. El CSV trae todos.` : `${fc(r.length)} movimientos.`;
    const fr = document.createDocumentFragment(); r.slice(0, MAX).forEach(x => { const tr = document.createElement('tr');
      [[fd(x.f) + ' ' + x.f.slice(11), 'f'], [x.doc, ''], [x.nat, ''], [x.tipo, ''], [x.desc, ''], [x.ofi, ''], [(x.nat === 'Egreso' ? '−' : '') + f2(x.m), x.nat === 'Egreso' ? 'n neg' : 'n']].forEach(([v, c]) => { const td = document.createElement('td'); td.className = c; td.textContent = v; tr.appendChild(td); }); fr.appendChild(tr); });
    g('tb').replaceChildren(fr); }
  g('csv').onclick = () => { const q = v => '"' + String(v).replace(/"/g, '""') + '"'; const lines = ['Fecha y hora;Documento;Movimiento;Grupo;Tipo;Descripción;Oficina;Monto'].concat(CUR.map(x => [x.f, x.doc, x.nat, x.sin, x.tipo, x.desc, x.ofi, x.m.toFixed(2).replace('.', ',')].map(q).join(';')));
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv' })); a.download = 'Teleton_' + TEL.mes + '_escenario.csv'; a.click(); };
  sync(); render();
}
let rtT; addEventListener('resize', () => { clearTimeout(rtT); rtT = setTimeout(() => { if (TAB === 'teleton' && $('.tel')) montarTel(); }, 250); });
iniciar();
})();
