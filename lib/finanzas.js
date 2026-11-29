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
const hoyISO = () => new Date().toISOString().slice(0, 10);
const fCorta = iso => { if (!iso) return ''; const d = new Date(iso + 'T12:00:00'); return d.toLocaleDateString('es-CR', { day: '2-digit', month: 'short', year: '2-digit' }).replace('.', ''); };
const fHora = t => new Date(t).toLocaleString('es-CR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
const addD = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const diffD = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
const IC = {
  mas: '<path d="M12 5v14M5 12h14"/>', buscar: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  car: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 4v16"/>', tabla: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>',
  crono: '<path d="M4 6h9M7 12h11M5 18h7"/>', cand: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  salir: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3"/>', bajar: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  subir: '<path d="M12 21V9M7 14l5-5 5 5M5 3h14"/>', atras: '<path d="m15 18-6-6 6-6"/>', inicio: '<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'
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
  return `<header class="top"><div class="in"><a href="../" title="Inicio del portal"><img src="../img/logo-color.png" alt="Activo 20-30 San José #532"></a><div class="tt"><small>Finanzas</small><b>${{ resumen: 'Resumen', cuentas: 'Cuentas bancarias', cdps: 'Certificados a plazo (CDP)' }[TAB]}</b></div>
  <span class="sync" id="sync">✓ Al día</span><button class="ib" id="b-lock" title="Bloquear pantalla" aria-label="Bloquear pantalla">${svg('cand')}</button><button class="tema-btn" id="tema-btn" type="button"></button><button class="av" id="b-cuenta" aria-label="Mi cuenta">${esc(ini(S.nombre))}</button></div></header>
  <main><nav class="tabsF">${[['resumen', '📊 Resumen'], ['cuentas', '🏦 Cuentas'], ['cdps', '📈 CDPs']].map(([k, l]) => `<button class="${TAB === k ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('')}</nav>${cuerpo}</main>
  <nav class="bnav" aria-label="Menú">${[['resumen', 'inicio', 'Resumen'], ['cuentas', 'car', 'Cuentas'], ['cdps', 'crono', 'CDPs']].map(([k, i, l]) => `<button class="${TAB === k ? 'on' : ''}" data-tab="${k}">${svg(i)}<span>${l}</span></button>`).join('')}<button data-act="salir">${svg('salir')}<span>Salir</span></button></nav>`;
}
function pintar() {
  const fa = document.activeElement, foco = fa && fa.dataset && fa.dataset.fc ? `[data-fc="${fa.dataset.fc}"]` : fa && fa.id && /^(f-tc|f-base|f-ret)$/.test(fa.id) ? '#' + fa.id : null, sx = document.scrollingElement.scrollTop, tw = $('.tw') ? $('.tw').scrollLeft : 0;
  app().innerHTML = marco(TAB === 'resumen' ? resumen() : tabla(TAB)); montarTema();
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
function celdaF(sec, r, c) {
  const v = r.v[c.id], ed = ED(), k = `${sec}|${r.id}|${c.id}`;
  if (c.tipo === 'estcdp') { const x = calc(r), b = x.estado ? `<span class="est-p ${estCls(x.estado)}">${esc(x.estado)}</span>` : '';
    if (!ed) return `<td class="nw">${b}</td>`; const ops = [...new Set((c.opciones || EST_CDP).concat(v ? [v] : []))];
    return `<td class="nw"><div class="esel">${b || '<span class="muted">—</span>'}<select class="ci" data-fc="${k}" aria-label="Estado"><option value="">${x.auto ? 'Automático (' + esc(x.auto) + ')' : 'Automático'}</option>${ops.map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}<option value="__nuevo">＋ Agregar estado…</option></select></div></td>`; }
  if (c.tipo === 'calc') { const x = calc(r); const f = { plazo: x.plazo != null ? x.plazo + ' días' : '', faltan: x.faltan == null ? '' : x.faltan < 0 ? 'Venció hace ' + (-x.faltan) + ' días' : x.faltan + ' días', interes: x.plazo != null ? (x.usd ? usd(x.neto) : crc(x.neto)) : '', total: x.plazo != null ? (x.usd ? usd(x.total) : crc(x.total)) : '', estado: x.estado ? `<span class="est-p ${estCls(x.estado)}">${x.estado}</span>` : '' }[c.id] || ''; return `<td class="calc nw">${f}</td>`; }
  if (!ed) { const t = c.tipo === 'banco' ? logoB(v) : c.tipo === 'crc' ? (v != null && v !== '' ? crc(v) : '') : c.tipo === 'usd' ? (v != null && v !== '' ? usd(v) : '') : c.tipo === 'monto' ? (v != null && v !== '' ? (esUSD(r) ? usd(v) : crc(v)) : '') : c.tipo === 'pct' ? (v != null && v !== '' ? num(v).toFixed(4) + '%' : '') : c.tipo === 'fecha' ? fCortaA(v) : esc(v || ''); return `<td class="${/crc|usd|monto|numero|pct/.test(c.tipo) ? 'num' : ''} nw">${t}</td>`; }
  if (c.tipo === 'banco') return `<td class="bc"><div class="bsel">${logoB(v)}<select class="ci" data-fc="${k}" aria-label="Banco"><option value="">Elegir…</option>${Object.entries(BANCOS).map(([a, b]) => `<option value="${a}" ${v === a ? 'selected' : ''}>${b}</option>`).join('')}</select></div></td>`;
  if (c.tipo === 'lista') { const ops = [...new Set((c.opciones || []).concat(v ? [v] : []))]; return `<td><select class="ci" data-fc="${k}"><option value=""></option>${ops.map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></td>`; }
  const num1 = /crc|usd|monto|numero|pct/.test(c.tipo), pre = c.tipo === 'crc' || (c.tipo === 'monto' && !esUSD(r)) ? '₡' : c.tipo === 'usd' || (c.tipo === 'monto' && esUSD(r)) ? 'US$' : c.tipo === 'pct' ? '%' : '';
  return `<td class="${num1 ? 'num' : ''}">${pre ? `<span class="pre">${pre}</span>` : ''}<input class="ci" data-fc="${k}" type="${c.tipo === 'fecha' ? 'date' : num1 ? 'number' : 'text'}" ${num1 ? 'step="any"' : ''} value="${esc(v == null ? '' : v)}"></td>`;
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
const montoTxt = s => num(String(s || '').replace(/[^\d.,-]/g, '').replace(/,/g, ''));
function pegarModal(sec) {
  modal(`<h2>Pegar desde el banco</h2><p class="muted" style="margin:-6px 0 10px">${sec === 'cuentas' ? 'Copiá la tabla de cuentas del banco en línea (selección con el mouse → Ctrl+C) y pegala aquí.' : 'Pegá la tabla de CDPs (Número Certificado, Fechas, Moneda, Monto, Plazo, Tasa) o el «Detalle del CDP» (Información General). Podés pegar varios detalles seguidos.'}</p>
  <div class="fld"><label>Banco</label><select class="input" id="pg-b">${Object.entries(BANCOS).map(([a, b]) => `<option value="${a}">${b}</option>`).join('')}</select></div>
  <textarea class="input" id="pg-t" rows="10" placeholder="Pegá aquí…"></textarea><div class="ft"><button class="btn b-sf" data-cerrar>Cancelar</button><button class="btn b-az" id="pg-ok" data-sec="${sec}">Agregar</button></div>`);
}
function procesarPegado(sec, banco, txt) {
  const nuevos = [];
  if (sec === 'cuentas') {
    txt.split(/\n/).forEach(l => { const p = l.split('\t').map(x => x.trim()); const iban = p.find(x => /^(CC-)?CR\d{6,}/i.test(x)); if (!iban) return; const sinpe = p.find(x => /^\d{15,}$/.test(x)) || '', cta = p.find(x => /^CC-\d{3}-\d+/.test(x)) || '';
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
  hacer(d => nuevos.forEach(v => { const key = sec === 'cuentas' ? 'iban' : 'cert'; const ex = d[sec].filas.find(r => r.v[key] && r.v[key] === v[key]);
    if (ex) { Object.entries(v).forEach(([k, x]) => { if (x !== '' && x != null) ex.v[k] = x; }); upd++; } else { d[sec].filas.push({ id: uid(), v }); add++; } }));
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
    const enc = ws.getRow(1).values.slice(1).map(tx); let n = 0;
    hacer(d => { const T = d[sec]; const mapa = enc.map(h => { if (!h) return null; let c = T.cols.find(x => x.nombre.toLowerCase() === h.toLowerCase()); if (c && c.tipo === 'calc') return null; if (!c) { c = { id: uid(), nombre: h, tipo: 'texto', ancho: 150 }; T.cols.push(c); } return c; });
      ws.eachRow((row, rn) => { if (rn === 1) return; const vals = row.values.slice(1); if (!vals.some(x => tx(x))) return; const v = {};
        mapa.forEach((c, i) => { if (!c) return; let x = vals[i]; if (x == null || x === '') return; if (c.tipo === 'banco') { const s = tx(x).toLowerCase(); x = Object.keys(BANCOS).find(k => BANCOS[k].toLowerCase() === s || k === s) || 'otro'; } else if (/crc|usd|monto|numero|pct/.test(c.tipo)) x = num(tx(x)); else if (c.tipo === 'fecha') x = tx(x).slice(0, 10); else x = tx(x); v[c.id] = x; });
        const key = sec === 'cuentas' ? 'iban' : 'cert'; const ex = v[key] && T.filas.find(r => r.v[key] === v[key]); if (ex) Object.assign(ex.v, v); else T.filas.push({ id: uid(), v }); n++; }); });
    pintar(); toast(n + ' líneas importadas');
  } catch (e) { console.error(e); toast('No se pudo leer el Excel'); }
}

/* ---------- Eventos ---------- */
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'f-login') login(e.target); if (e.target.id === 'f-lock') desbloquear(); });
document.addEventListener('change', e => { const t = e.target;
  if (t.dataset.fc) { const [sec, id, col] = t.dataset.fc.split('|'), c = F[sec].cols.find(x => x.id === col); let v = t.value;
    if (v === '__nuevo') { const n = (prompt('Nombre del nuevo estado') || '').trim(); if (!n) { pintar(); return; } v = n; hacer(d => { const cc = d[sec].cols.find(x => x.id === col); cc.opciones = [...new Set((cc.opciones || EST_CDP).concat(n))]; }); }
    if (/crc|usd|monto|numero|pct/.test(c.tipo)) v = v === '' ? null : num(v);
    hacer(d => { const r = d[sec].filas.find(x => x.id === id); if (r) { if (v === '' || v == null) delete r.v[col]; else r.v[col] = v; } }); setTimeout(pintar, 0); }
  if (t.id === 'f-tc') { const v = num(t.value); hacer(d => d.tc = v); setTimeout(pintar, 0); }
  if (t.id === 'f-base') { const v = num(t.value); hacer(d => d.base = v); setTimeout(pintar, 0); }
  if (t.id === 'f-ret') { const v = num(t.value); hacer(d => d.ret = v); setTimeout(pintar, 0); }
  if (t.id === 'f-imp' && t.files[0]) importarF(t.dataset.sec, t.files[0]);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (menuAbierto) return cerrarMenu(); if ($('#modal')) return cerrarModal(); } if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('ci') && e.target.tagName === 'INPUT') e.target.blur(); });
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
  if (d.nfila) { const sec = d.nfila, v = sec === 'cuentas' ? { act: hoyISO() } : { mon: 'Colones', tipo: 'Tasa fija', freq: 'Al vencimiento', emi: hoyISO() }; hacer(x => x[sec].filas.push({ id: uid(), v })); pintar(); const l = $$('tbody tr'); l.length && l[l.length - 1].scrollIntoView({ block: 'center' }); return; }
  if (d.ffdel) { const [sec, id] = d.ffdel.split('|'), r = F[sec].filas.find(x => x.id === id), n = r.v.nombre || r.v.cert || 'esta línea'; if (confirm('¿Eliminar «' + n + '»?')) { hacer(x => x[sec].filas = x[sec].filas.filter(z => z.id !== id)); pintar(); } return; }
  if (d.ncol) return nuevaCol(d.ncol, t);
  if (d.fdet) return detalleCDP(d.fdet);
  if (d.fcol) { const [sec, id] = d.fcol.split('|'); return menuCol(sec, id, t); }
  if (d.pegar) return pegarModal(d.pegar);
  if (t.id === 'pg-ok') return procesarPegado(d.sec, $('#pg-b').value, $('#pg-t').value);
  if (d.importar) { let i = $('#f-imp'); if (!i) { i = document.createElement('input'); i.type = 'file'; i.id = 'f-imp'; i.accept = '.xlsx'; i.hidden = true; document.body.appendChild(i); } i.dataset.sec = d.importar; i.value = ''; i.click(); return; }
  if (d.exportar !== undefined) return exportarF();
});
addEventListener('beforeunload', e => { if (pendF.length) { e.preventDefault(); e.returnValue = ''; } });
iniciar();
})();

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
