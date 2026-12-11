/* Colaboradores · People Resource Center (PRC)
 * Roles: superadmin y director (aprueban vacaciones), supervisor (carga datos, boletas, horas extra), colaborador (consulta y solicita).
 * rh/datos.json va cifrado con la llave de RH; rh/colab/<id>.json con la llave propia de cada colaborador.
 * Las solicitudes de los colaboradores viajan selladas por el buzón (solo la Dirección las puede abrir). */
(function () {
'use strict';
let X = null, RH = null, MIA = null, mesVista = null, sel = null, arrastre = false, tabRH = 'colaboradores', tabPay = 'boletas', perBol = null;
const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
const DIAS = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'], MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const fecha = s => { const p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
const antig = s => { const a = new Date(s + 'T12:00:00'), h = new Date(); if (isNaN(a)) return ''; let m = (h.getFullYear() - a.getFullYear()) * 12 + h.getMonth() - a.getMonth() - (h.getDate() < a.getDate() ? 1 : 0); if (m < 0) return ''; const y = Math.floor(m / 12); m %= 12; return [y ? y + (y === 1 ? ' año' : ' años') : '', m ? m + (m === 1 ? ' mes' : ' meses') : ''].filter(Boolean).join(' y ') || 'menos de 1 mes'; };
const tipoBol = b => b.tipo === 'Q1' ? 'Primera quincena' : b.tipo === 'AG' ? 'Aguinaldo' : b.tipo === 'TM' ? 'Total del mes' : 'Segunda quincena';
const mesTxt = per => { const m = MESES[+String(per).slice(5, 7) - 1] || ''; return m ? m[0].toUpperCase() + m.slice(1) + ' ' + String(per).slice(0, 4) : per; };
// Nombre de la línea de préstamo con el banco al que se paga
const etiq = (l, b, col) => /^préstamo bancario$/i.test(l.d) && (b.prestamoBanco || col.prestamoBanco) ? 'Préstamo bancario · ' + (b.prestamoBanco || col.prestamoBanco) : l.d;
const siNo = v => v === 'Sí' ? 'Sí' : 'No';
const dmy = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '';
const largo = s => { const d = fecha(s); return DIAS[(d.getDay() + 6) % 7] + ', ' + d.getDate() + ' ' + MESES[d.getMonth()].slice(0, 3) + ' ' + d.getFullYear(); };
const r2 = n => Math.round(n * 100) / 100;
const puedeRH = () => !!(X && X.S.rh);
// Helpers compatibles con perfiles[] nuevo y rol string antiguo
const tieneP = p => X && (Array.isArray(X.S.perfiles) ? X.S.perfiles.includes(p) : X.S.rol === p || (p === 'supervisor' && X.S.rol === 'director') || X.S.rol === 'superadmin');
const esDirector = () => tieneP('director') || (X && X.S.rol === 'superadmin');
const esSupervisor = () => tieneP('supervisor') || tieneP('director') || (X && X.S.rol === 'superadmin');
const cfgMia = () => (MIA && MIA.config) || (RH && RH.config) || {};
/* ---------- Vacaciones acumuladas día a día ----------
 * c.vacaciones es el saldo a la fecha c.vacCorte. Cada día calendario suma (días por mes ÷ 30); el día se acredita completo a las 6 p. m.
 * Ej.: ingreso 04/11/2026 con 0 días → el 04/12/2026 a las 6 p. m. tiene 1 día. */
const vacTasa = () => (+(cfgMia().vacMes != null ? cfgMia().vacMes : 1)) / 30;
function vacCuenta(c) { if (!c || !c.vacCorte) return { n: 0, hasta: null }; const [y, m, d] = String(c.vacCorte).slice(0, 10).split('-').map(Number); const base = new Date(y, m - 1, d, 18, 0, 0);
  const n = Math.max(0, Math.floor((Date.now() - base) / 864e5)); return { n, hasta: iso(new Date(y, m - 1, d + n)) }; }
const vacSaldo = c => r2((+(c && c.vacaciones) || 0) + vacCuenta(c).n * vacTasa());
const vacTxt = v => { const x = r2(v); return String(x).replace('.', ',') + (x === 1 ? ' día' : ' días'); };
function vacFijar(c, saldo) { c.vacaciones = r2(saldo); c.vacCorte = X.hoyISO; }
function vacRestar(c, dias) { const { n, hasta } = vacCuenta(c); c.vacaciones = r2((+c.vacaciones || 0) + n * vacTasa() - dias); c.vacCorte = hasta || X.hoyISO; }

/* ---------- Números en letras (constancias) ---------- */
function letras(n) {
  const U = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
  const D = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'], C = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
  const cien = x => x === 100 ? 'cien' : (C[Math.floor(x / 100)] + ' ' + (x % 100 < 30 ? U[x % 100] : D[Math.floor(x % 100 / 10)] + (x % 10 ? ' y ' + U[x % 10] : ''))).trim();
  const mil = x => { const m = Math.floor(x / 1000), r = x % 1000; return ((m ? (m === 1 ? 'mil' : cien(m).replace(/uno$/, 'un') + ' mil') : '') + ' ' + cien(r)).trim(); };
  const e = Math.floor(n), c = Math.round((n - e) * 100), mill = Math.floor(e / 1e6), resto = e % 1e6;
  let t = ((mill ? (mill === 1 ? 'un millón' : mil(mill).replace(/uno$/, 'un') + ' millones') : '') + ' ' + mil(resto)).trim() || 'cero';
  t = t.replace(/uno$/, 'un') + ' colones';
  return c ? t + ' con ' + cien(c).replace(/uno$/, 'un') + ' céntimos' : t;
}

/* ---------- Calendario laboral ---------- */
const feriados = () => (cfgMia().feriados || []);
const esFeriado = s => feriados().find(f => f.fecha === s);
const diasNoLab = () => (cfgMia().diasNoLab || [0, 6]); // 0=dom,6=sáb por defecto
const laborable = d => { const w = d.getDay(); return !diasNoLab().includes(w) && !esFeriado(iso(d)); };
function diasHabiles(a, b) { let n = 0; for (let d = fecha(a); d <= fecha(b); d.setDate(d.getDate() + 1)) if (laborable(d)) n++; return n; }
function reincorporacion(b) { const d = fecha(b); do d.setDate(d.getDate() + 1); while (!laborable(d)); return iso(d); }

/* ---------- Datos ---------- */
async function cargarDatos() {
  const A = X.A;
  if (X.S.rh) { RH = await A.descifrar(X.S.rh, await A.leer('rh/datos.json')); if (RH.config && (+RH.config.ccss === 10.67 || !RH.config.ccss)) RH.config.ccss = 10.83; RH.nominas = RH.nominas || {};
    { const sin = Object.values(RH.colaboradores || {}).filter(c => !c.vacCorte); if (sin.length) { sin.forEach(c => { c.vacCorte = X.hoyISO; }); try { await guardarRH({ colabs: sin.map(c => c.id) }, 'Inicio de acumulación diaria de vacaciones', null, null); } catch (_) { } } } if (RH.config.token) A.ponerToken(RH.config.token);
    const bz = X.buzon && X.buzon(); if (bz && bz.repo && bz.token && JSON.stringify(bz) !== JSON.stringify(RH.config.buzon || null)) { RH.config.buzon = { repo: bz.repo, token: bz.token }; await guardarRH({ colabs: 'todos' }, 'Buzón de solicitudes', null, 'Solicitudes de colaboradores listas'); }
    await recibirSolicitudes(); }
  if (X.S.colab && X.S.colabId) { const p = await A.leer('rh/colab/' + X.S.colabId + '.json'); MIA = p ? await A.descifrar(X.S.colab, p) : null; }
}
const colabRH = id => RH.colaboradores[id];
function snapshot(id) {
  const c = RH.config;
  return { colaborador: RH.colaboradores[id], boletas: RH.boletas[id] || [], solicitudes: RH.solicitudes[id] || [],
    config: { empresa: c.empresa, cedulaJuridica: c.cedulaJuridica, ciudad: c.ciudad, firmante: c.firmante, contacto: c.contacto, ccss: c.ccss, vacMes: c.vacMes, feriados: c.feriados, solicitudes: c.solicitudes || null, escritura: c.buzon && c.buzon.repo && c.buzon.token ? { repo: c.buzon.repo, token: c.buzon.token } : null, rsaPub: RH.rsaPub } };
}
async function guardarRH(c, msg, btn, ok) {
  const A = X.A; if (!A.hayToken()) { X.toast('Falta el token de GitHub de RH. Pedile al administrador que lo configure.', 6000); return false; }
  X.ocupado(btn, true); X.toast('Guardando…', 60000);
  try {
    const rem = await A.leer('rh/datos.json');
    if (rem) { const r = await A.descifrar(X.S.rh, rem); if ((r.rev || 0) !== (RH.rev || 0)) { X.toast('Hubo cambios desde otro lugar. Recargá la página y volvé a hacer el cambio.', 8000); return false; } }
    RH.rev = (RH.rev || 0) + 1;
    const arch = { 'rh/datos.json': await A.cifrar(X.S.rh, RH) };
    const ids = c.colabs === 'todos' ? Object.keys(RH.colaboradores) : (c.colabs || []);
    for (const id of ids) { if (!RH.llaves[id]) RH.llaves[id] = await A.nuevaLlave(); arch['rh/colab/' + id + '.json'] = await A.cifrar(RH.llaves[id], snapshot(id)); }
    if (c.usuarios && c.usuarios.length) {
      const dir = await A.leer('usuarios.json');
      for (const uid of c.usuarios) {
        Object.keys(dir.usuarios).forEach(h => { if (dir.usuarios[h].id === uid) delete dir.usuarios[h]; });
        const u = RH.usuarios[uid]; if (!u) continue;
        if (!RH.llavesUsuario[uid]) RH.llavesUsuario[uid] = await A.nuevaLlave();
        const ups = Array.isArray(u.perfiles) ? u.perfiles : (u.rol ? [u.rol] : ['colab']);
        const tieneRhAcceso = ups.some(p => ['rh', 'director', 'supervisor'].includes(p)) || ['director','supervisor'].includes(u.rol);
        const e = await A.entrada(u, u.clave, { colab: u.colabId ? RH.llaves[u.colabId] : null, rh: tieneRhAcceso ? X.S.rh : null, firma: RH.llavesUsuario[uid], proy: u.proy && RH.proyKey ? RH.proyKey : null, proyRol: u.proy && RH.proyKey ? u.proy : null });
        for (const l of [u.usuario, u.correo].filter(Boolean)) dir.usuarios[await A.claveBusqueda(dir, l)] = e;
      }
      arch['usuarios.json'] = dir; X.setDir(dir);
    }
    Object.assign(arch, c.extra || {}); arch['rh/datos.json'] = await A.cifrar(X.S.rh, RH);
    await A.guardar(arch, msg); X.toast(ok || 'Cambios guardados'); return true;
  } catch (e) { console.error(e); RH.rev = (RH.rev || 1) - 1; X.toast('No se pudo guardar. Revisá tu conexión e intentá de nuevo.'); return false; }
  finally { X.ocupado(btn, false); }
}

/* ---------- Solicitudes dentro del mismo repositorio (sección Issues) ----------
 * El token de solicitudes solo tiene permiso de Issues: no puede tocar el sitio ni los datos.
 * Cada solicitud va sellada (solo la Dirección la abre) y con una copia cifrada para el colaborador. */
const ISS = 'https://api.github.com/repos/Activo2030sanjose/activo2030/issues';
async function iss(metodo, ruta, cuerpo, tok) {
  const t = tok || cfgMia().solicitudes; if (!t) return null;
  const r = await fetch(ISS + ruta, { method: metodo, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
  if (!r.ok) throw new Error('Solicitudes ' + r.status); return r.json();
}
/* Las solicitudes se guardan selladas en rh/entrantes/ de la rama de datos del portal. */
async function ent(metodo, ruta, cuerpo, dest) {
  const d = dest || cfgMia().escritura; if (!d || !d.token || !d.repo) return null;
  const r = await fetch('https://api.github.com/repos/' + d.repo + '/contents/rh/entrantes' + ruta, { method: metodo, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + d.token, 'Content-Type': 'application/json' }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
  if (r.status === 404) return null; if (!r.ok) throw new Error('Solicitudes ' + r.status); return r.json();
}
const lista = async tok => ((await ent('GET', '?t=' + Date.now(), null, tok)) || []).filter(f => f.name.endsWith('.json'));
const leerEnt = async (f, tok) => { const j = await ent('GET', '/' + f.name, null, tok); let b = j.content;
  if (!b) { const d = tok || cfgMia().escritura, r = await fetch('https://api.github.com/repos/' + d.repo + '/git/blobs/' + j.sha, { cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + d.token } }); b = (await r.json()).content; } // archivos de más de 1 MB
  return JSON.parse(decodeURIComponent(escape(atob(b.replace(/\n/g, ''))))); };
async function enviarSolicitud(tipo, datos, adjData) {
  const c = cfgMia(), sol = Object.assign({ id: Date.now().toString(36) + X.A.b64(X.A.azar(3)).replace(/[^a-z0-9]/gi, ''), tipo, estado: 'pendiente', creado: new Date().toISOString() }, datos);
  // Quien tiene acceso de RRHH (como Carmen) registra su solicitud directo, sin pasar por el buzón
  if (X.S.rh && RH && X.A.hayToken() && RH.colaboradores[X.S.colabId]) { (RH.solicitudes[X.S.colabId] = RH.solicitudes[X.S.colabId] || []).push(sol);
    const extra = adjData ? { ['rh/adj/' + sol.id + '.json']: await X.A.cifrar(X.S.rh, adjData) } : {};
    if (!(await guardarRH({ colabs: [X.S.colabId], extra }, 'Solicitud ' + tipo, null, 'Solicitud enviada'))) { RH.solicitudes[X.S.colabId] = RH.solicitudes[X.S.colabId].filter(x => x.id !== sol.id); return false; }
    return sol; }
  if (!c.escritura || !c.escritura.token || !c.rsaPub) { X.toast('Las solicitudes todavía no están habilitadas: el administrador debe entrar a Administración → Usuarios para activar el buzón de colaboradores.', 8000); return false; }
  const paq = { sello: await X.A.sellar(c.rsaPub, adjData ? { colabId: X.S.colabId, sol, adjData } : { colabId: X.S.colabId, sol }), mio: await X.A.cifrar(X.S.colab, sol) };
  await ent('PUT', '/' + sol.id + '.json', { message: 'Solicitud PRC', content: btoa(JSON.stringify(paq)) });
  return sol;
}
let pendientesMias = [];
async function misPendientes() {
  pendientesMias = []; if (!cfgMia().escritura) return;
  try { for (const f of await lista()) { try { pendientesMias.push(await X.A.descifrar(X.S.colab, (await leerEnt(f)).mio)); } catch (_) { } } } catch (_) { }
}
// El colaborador cambia su contraseña: va sellada y firmada por el buzón de RH y se aplica al procesarlo
let motivo = '';
async function enviarClave(ctx, nueva) {
  if (!X) X = ctx;
  // Usuario con acceso de RRHH (como Carmen): cambia su contraseña directo, sin esperar a nadie
  if (ctx.S.rh) { try { if (!RH) { RH = await ctx.A.descifrar(ctx.S.rh, await ctx.A.leer('rh/datos.json')); if (RH.config && RH.config.token) ctx.A.ponerToken(RH.config.token); }
      const uid = ctx.S.uid || ctx.S.id, u = RH.usuarios && RH.usuarios[uid];
      if (!u) motivo = 'usuario no encontrado en RH'; else if (!ctx.A.hayToken()) motivo = 'RH sin token'; if (u && ctx.A.hayToken()) { u.clave = nueva; u.debeCambiar = false; u.claveTs = Date.now(); if (await guardarRH({ usuarios: [uid] }, 'Cambio de contraseña', null, 'Contraseña actualizada')) return 'directo'; }
    } catch (e) { console.error(e); } }
  if (!MIA && ctx.S.colab && ctx.S.colabId) { try { const p = await ctx.A.leer('rh/colab/' + ctx.S.colabId + '.json'); MIA = p ? await ctx.A.descifrar(ctx.S.colab, p) : null; } catch (_) { } }
  const c = cfgMia(), uid = ctx.S.uid || ctx.S.id; motivo = !MIA ? 'sin ficha de colaborador' : !c.escritura || !c.escritura.token ? 'buzón sin activar' : !c.rsaPub ? 'falta la llave de RH' : !ctx.S.firma ? 'falta la firma del usuario' : ''; if (motivo) return false;
  const msg = { uid, colabId: ctx.S.colabId, clave: nueva, ts: Date.now() }, firma = await ctx.A.firmar(ctx.S.firma, JSON.stringify(msg));
  const paq = { sello: await ctx.A.sellar(c.rsaPub, Object.assign({ firma }, msg)), mio: ctx.S.colab ? await ctx.A.cifrar(ctx.S.colab, { tipo: 'clave', ts: msg.ts }) : null };
  await ent('PUT', '/clave-' + msg.ts + '-' + ctx.A.b64(ctx.A.azar(3)).replace(/[^a-z0-9]/gi, '') + '.json', { message: 'Cambio de contraseña', content: btoa(JSON.stringify(paq)) });
  return true;
}
// Registro del ingreso del colaborador (para que la administración vea su último ingreso)
// ¿Ya pidió el cambio de contraseña y está pendiente de aplicarse? (para no volver a pedírselo en cada ingreso)
async function clavePendiente(ctx) {
  try { if (!X) X = ctx; if (!MIA && ctx.S.colab && ctx.S.colabId) { const p = await ctx.A.leer('rh/colab/' + ctx.S.colabId + '.json'); MIA = p ? await ctx.A.descifrar(ctx.S.colab, p) : null; }
    if (!cfgMia().escritura || !ctx.S.colab) return false;
    for (const f of (await lista()).filter(f => f.name.startsWith('clave-'))) { try { const j = await leerEnt(f); if (j.mio && (await ctx.A.descifrar(ctx.S.colab, j.mio)).tipo === 'clave') return true; } catch (_) { } }
  } catch (_) { } return false;
}
async function enviarIngreso(ctx) {
  if (!X) X = ctx;
  if (!MIA && ctx.S.colab && ctx.S.colabId) { try { const p = await ctx.A.leer('rh/colab/' + ctx.S.colabId + '.json'); MIA = p ? await ctx.A.descifrar(ctx.S.colab, p) : null; } catch (_) { } }
  const c = cfgMia(), uid = ctx.S.uid || ctx.S.id; if (!c.escritura || !c.escritura.token || !c.rsaPub || !ctx.S.firma) return false;
  const msg = { uid, colabId: ctx.S.colabId, ingreso: Date.now() }, firma = await ctx.A.firmar(ctx.S.firma, JSON.stringify(msg));
  await ent('PUT', '/ingreso-' + msg.ingreso + '-' + ctx.A.b64(ctx.A.azar(3)).replace(/[^a-z0-9]/gi, '') + '.json', { message: 'Ingreso', content: btoa(JSON.stringify({ sello: await ctx.A.sellar(c.rsaPub, Object.assign({ firma }, msg)) })) });
  return true;
}
async function recibirSolicitudes() {
  const t = RH.config.buzon && RH.config.buzon.token ? RH.config.buzon : null; if (!t || !esDirector() && !esSupervisor() && !puedeRH()) return; const extra = {};
  try {
    const l = await lista(t); if (!l.length) return; let n = 0; const uids = [];
    for (const f of l) {
      try { const o = await X.A.abrirSello(RH.rsaPriv, (await leerEnt(f, t)).sello), { colabId, sol } = o;
        if (o.ingreso) { const u = RH.usuarios[o.uid], k = RH.llavesUsuario[o.uid];
          if (u && k && u.colabId === colabId && o.firma === await X.A.firmar(k, JSON.stringify({ uid: o.uid, colabId, ingreso: o.ingreso })) && o.ingreso > (u.ultimoIngreso || 0)) { u.ultimoIngreso = o.ingreso; if (!uids.includes(o.uid)) uids.push(o.uid); }
        } else if (o.clave) { // Cambio de contraseña del propio colaborador: se valida con su firma personal
          const u = RH.usuarios[o.uid], k = RH.llavesUsuario[o.uid];
          if (u && k && u.colabId === colabId && o.firma === await X.A.firmar(k, JSON.stringify({ uid: o.uid, colabId, clave: o.clave, ts: o.ts })) && (!u.claveTs || o.ts > u.claveTs)) { u.clave = o.clave; u.debeCambiar = false; u.claveTs = o.ts; if (!uids.includes(o.uid)) uids.push(o.uid); }
        } else if (RH.colaboradores[colabId]) { const l2 = RH.solicitudes[colabId] = RH.solicitudes[colabId] || []; if (!l2.some(s => s.id === sol.id)) { l2.push(sol); n++; if (o.adjData) extra['rh/adj/' + sol.id + '.json'] = await X.A.cifrar(X.S.rh, o.adjData); } }
      } catch (_) { }
      await ent('DELETE', '/' + f.name, { message: 'Solicitud recibida', sha: f.sha }, t);
    }
    if (n || uids.length) await guardarRH({ colabs: n ? 'todos' : [], usuarios: uids, extra }, 'Recibir solicitudes', null, n ? n + ' solicitudes nuevas por revisar' : null);
  } catch (e) { console.error(e); }
}

/* ---------- PDF ---------- */
async function pdfBase(alto) {
  await X.cargar(X.LIB_PDF); const doc = new window.jspdf.jsPDF(alto ? { unit: 'mm', format: [210, alto], orientation: alto >= 210 ? 'p' : 'l' } : { unit: 'mm', format: 'a4' }), F = window.FUENTES_PDF;
  doc.addFileToVFS('A.ttf', F.regular); doc.addFont('A.ttf', 'Arimo', 'normal'); doc.addFileToVFS('B.ttf', F.bold); doc.addFont('B.ttf', 'Arimo', 'bold'); doc.setFont('Arimo', 'normal');
  return doc;
}
const FMT = n => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// La boleta se genera del tamaño de su contenido (no tamaño carta): se mide en una primera pasada y se dibuja en una hoja a la medida
async function pdfBoleta(col, b, cfg) {
  const m = await dibujarBoleta(await pdfBase(), col, b, cfg), doc = await pdfBase(Math.ceil(m.y + 10));
  await dibujarBoleta(doc, col, b, cfg);
  return { doc, archivo: m.archivo };
}
async function dibujarBoleta(doc, col, b, cfg) {
  const lg = await X.logo(), X0 = 16, W = 178, AZ = [0, 20, 137], NO = [0, 10, 71], AM = [254, 221, 0], RO = [218, 41, 28], GR = [95, 101, 132], OS = [28, 33, 64];
  const ti = b.lineas.reduce((a, l) => a + (+l.i || 0), 0), tx = b.lineas.reduce((a, l) => a + (+l.x || 0), 0), neto = ti - tx;
  const tit = b.tipo === 'AG' ? 'Aguinaldo ' + b.periodo.slice(0, 4) : tipoBol(b) + ' · ' + mesTxt(b.periodo);
  // Encabezado azul con logo
  doc.setFillColor(...NO); doc.roundedRect(X0, 12, W, 30, 3, 3, 'F'); doc.setFillColor(...AZ); doc.roundedRect(X0 + W * .55, 12, W * .45, 30, 3, 3, 'F'); doc.rect(X0 + W * .55, 12, 6, 30, 'F');
  doc.setFillColor(255, 255, 255); doc.circle(X0 + 16, 27, 11.5, 'F'); doc.addImage(lg, 'PNG', X0 + 6.5, 17.5, 19, 19);
  doc.setTextColor(255); doc.setFont('Arimo', 'bold'); doc.setFontSize(10.5); doc.text(doc.splitTextToSize(cfg.empresa, 80), X0 + 32, 23.5);
  doc.setFont('Arimo', 'normal'); doc.setFontSize(8); doc.setTextColor(205, 212, 245); doc.text((cfg.cedulaJuridica ? 'Cédula jurídica ' + cfg.cedulaJuridica + ' · ' : '') + 'Costa Rica', X0 + 32, 36);
  doc.setFont('Arimo', 'bold'); doc.setFontSize(13); doc.setTextColor(...AM); doc.text('BOLETA DE PAGO', X0 + W - 7, 23.5, { align: 'right' });
  doc.setFont('Arimo', 'normal'); doc.setFontSize(9); doc.setTextColor(255); doc.text(tit, X0 + W - 7, 29.5, { align: 'right' });
  if (b.recibo) { doc.setFontSize(7.5); doc.setTextColor(205, 212, 245); doc.text('Recibo N.º ' + b.recibo, X0 + W - 7, 35.5, { align: 'right' }); }
  [[AM, 0, .34], [RO, .34, .33], [AZ, .67, .33]].forEach(([c, a0, w]) => { doc.setFillColor(...c); doc.rect(X0 + W * a0, 44, W * w, 1.3, 'F'); });
  // Datos del colaborador
  const datos = [['Colaborador', col.nombre, 2], ['Código', col.usuario], ['Cédula', col.cedula || '—'], ['Puesto', col.puesto || '—'], ['Departamento', b.depto || col.departamento || '—'],
    ['Periodo', dmy(b.inicio) + ' al ' + dmy(b.fin)], ['Fecha de pago', b.pagoTxt || dmy(b.pago)], ['Salario mensual', '₡' + FMT(b.sal != null ? b.sal : col.salario)], ['Embargo', siNo(b.embargo || col.embargo)]];
  if (siNo(b.prestamo || col.prestamo) === 'Sí') datos.push(['Rebajo por préstamo', 'Sí' + ((b.prestamoBanco || col.prestamoBanco) ? ' · ' + (b.prestamoBanco || col.prestamoBanco) : '')]);
  const cw = W / 3; let cx = 0, cy = 0; const pos = []; datos.forEach(d => { const span = d[2] || 1; if (cx + span > 3) { cx = 0; cy++; } pos.push([d, cx, cy, span]); cx += span; });
  const filas = cy + 1, alto = filas * 11 + 4; doc.setFillColor(244, 246, 252); doc.roundedRect(X0, 49, W, alto, 2.5, 2.5, 'F');
  pos.forEach(([d, c0, r0, span]) => { const x = X0 + 5 + c0 * cw, y = 55 + r0 * 11; doc.setFont('Arimo', 'bold'); doc.setFontSize(6.5); doc.setTextColor(...GR); doc.text(d[0].toUpperCase(), x, y);
    doc.setTextColor(...OS); let fs = 9, t = String(d[1]), mw = cw * span - 6; doc.setFontSize(fs); while (doc.getTextWidth(t) > mw && fs > 6.5) { fs -= .25; doc.setFontSize(fs); } while (doc.getTextWidth(t) > mw && t.length > 3) t = t.slice(0, -2) + '…'; doc.text(t, x, y + 4.6); });
  // Detalle
  doc.autoTable({ startY: 49 + alto + 5, margin: { left: X0, right: 210 - X0 - W }, theme: 'plain', styles: { font: 'Arimo', fontSize: 8.8, textColor: OS, cellPadding: { top: 2, bottom: 2, left: 3, right: 3 } },
    headStyles: { fillColor: AZ, textColor: 255, fontStyle: 'bold', fontSize: 8 }, alternateRowStyles: { fillColor: [248, 249, 253] },
    columnStyles: { 0: { cellWidth: 82 }, 1: { cellWidth: 32, halign: 'center', textColor: GR, fontSize: 8 }, 2: { cellWidth: 32, halign: 'right' }, 3: { cellWidth: 32, halign: 'right', textColor: [179, 36, 26] } },
    head: [['Descripción', 'Cantidad', { content: 'Ingresos', styles: { halign: 'right' } }, { content: 'Deducciones', styles: { halign: 'right' } }]],
    body: b.lineas.map(l => [etiq(l, b, col), l.c || '', +l.i ? FMT(l.i) : '', +l.x ? FMT(l.x) : '']).concat([[{ content: 'Totales', colSpan: 2, styles: { fontStyle: 'bold', fillColor: [234, 237, 248] } }, { content: FMT(ti), styles: { fontStyle: 'bold', fillColor: [234, 237, 248] } }, { content: FMT(tx), styles: { fontStyle: 'bold', fillColor: [234, 237, 248] } }]]) });
  // Neto y cuenta
  let y = doc.lastAutoTable.finalY + 5;
  doc.setFillColor(...AM); doc.roundedRect(X0 + W - 74, y, 74, 20, 3, 3, 'F');
  doc.setFont('Arimo', 'bold'); doc.setFontSize(7.5); doc.setTextColor(...NO); doc.text(b.tipo === 'TM' ? 'TOTAL DEPOSITADO EN EL MES' : 'NETO A DEPOSITAR', X0 + W - 70, y + 6.5); doc.setFontSize(15); doc.text('₡' + FMT(neto), X0 + W - 4, y + 15, { align: 'right' });
  doc.setFontSize(6.5); doc.setTextColor(...GR); doc.text('DEPOSITADO EN', X0 + 1, y + 6.5); doc.setFont('Arimo', 'normal'); doc.setFontSize(9); doc.setTextColor(...OS);
  doc.text(b.cuenta || [col.banco, col.cuenta].filter(Boolean).join(' · ') || '—', X0 + 1, y + 11.5); doc.setFontSize(8); doc.setTextColor(...GR); doc.text((b.pagoTxt ? 'Fechas de pago: ' + b.pagoTxt : 'Fecha de pago: ' + dmy(b.pago)), X0 + 1, y + 16.5);
  let yF = y + 26;
  if (b.nota) { doc.setFont('Arimo', 'bold'); doc.setFontSize(8.5); const nl = doc.splitTextToSize(b.nota, W - 12), nh = nl.length * 4 + 6; doc.setFillColor(255, 248, 214); doc.setDrawColor(...AM); doc.setLineWidth(0.4); doc.roundedRect(X0, yF - 4, W, nh, 2, 2, 'FD'); doc.setTextColor(...NO); doc.text(nl, X0 + 6, yF + 1.5); doc.setFont('Arimo', 'normal'); yF += nh + 4; }
  if (b.horas && (b.horas.s || b.horas.d)) { doc.setFontSize(8); doc.setTextColor(...OS); doc.setFont('Arimo', 'bold'); doc.text('Detalle de horas extra:', X0 + 1, yF); doc.setFont('Arimo', 'normal'); doc.text('sencillas ' + (b.horas.s || 0) + ' h · dobles ' + (b.horas.d || 0) + ' h', X0 + 36, yF); yF += 7; }
  if (b.recibo) { doc.setDrawColor(...GR); doc.setLineWidth(0.25); doc.setFontSize(7.5); doc.setTextColor(...OS); const fy = yF + 14;
    [['Recibí conforme', 'Firma del colaborador'], ['Dirección Ejecutiva', 'Firma y sello'], ['Contabilidad', 'Firma y sello']].forEach(([a1, a2], k) => { const x = X0 + k * (W / 3) + 6, w = W / 3 - 12; doc.line(x, fy, x + w, fy); doc.setFont('Arimo', 'bold'); doc.text(a1, x + w / 2, fy + 4, { align: 'center' }); doc.setFont('Arimo', 'normal'); doc.setTextColor(...GR); doc.text(a2, x + w / 2, fy + 7.5, { align: 'center' }); doc.setTextColor(...OS); });
    yF = fy + 14; }
  doc.setDrawColor(225, 228, 240); doc.setLineWidth(0.3); doc.line(X0, yF - 3, X0 + W, yF - 3);
  doc.setFontSize(6.5); doc.setTextColor(140); doc.text('Documento de uso personal y confidencial', X0 + W / 2, yF + 1, { align: 'center' });
  return { y: yF + 2, archivo: 'Boleta_' + col.usuario + '_' + b.periodo + (b.tipo === 'Q1' ? '_primera_quincena' : b.tipo === 'AG' ? '_aguinaldo' : b.tipo === 'TM' ? '_total_mes' : '_segunda_quincena') + '.pdf' };
}
// Datos de las constancias: neto base (CCSS + ISR por tramos), embargo y salario de los últimos 12 meses (sin aguinaldo)
const TRAMOS_ISR = [[918000, 0], [1347000, .10], [2364000, .15], [4727000, .20], [Infinity, .25]];
// Tramos editables desde Nómina (RH.config.tramos: [[hasta, tasa], …, [null, tasa]]); si no hay, los de 2026
const tramos = () => { const t = RH && RH.config && RH.config.tramos; return Array.isArray(t) && t.length ? t.map(([h, p]) => [h == null ? Infinity : +h, +p]) : TRAMOS_ISR; };
const isrMes = b => { let r = 0, ant = 0; for (const [h, t] of tramos()) { if (b > ant) r += (Math.min(b, h) - ant) * t; ant = h; } return r2(r); };
const MES_C = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
function datosCarta(col, cfg, boletas) {
  const sal = +col.salario || 0, neto = r2(sal - r2(sal * (+cfg.ccss || 0) / 100) - isrMes(sal)), bs = (boletas || []).filter(b => b.tipo !== 'AG' && b.periodo);
  // Año completo: los 12 meses que terminan en el último mes cerrado, del más antiguo al más reciente; solo desde el ingreso
  let [y, m] = X.hoyISO.slice(0, 7).split('-').map(Number); m -= 12; if (m < 1) { m += 12; y--; }
  const desdeIng = String(col.ingreso || '').slice(0, 7), meses = [];
  for (let k = 0; k < 12; k++) { const per0 = y + '-' + String(m).padStart(2, '0'); if (desdeIng && per0 < desdeIng) { m++; if (m > 12) { m = 1; y++; } continue; } const per = y + '-' + String(m).padStart(2, '0'), lb = bs.filter(b => b.periodo === per);
    const bruto = lb.reduce((a, b) => a + b.lineas.reduce((x, l) => x + (/ajuste por redondeo/i.test(l.d) ? 0 : +l.i || 0) - (/adelanto/i.test(l.d) ? +l.x || 0 : 0), 0), 0);
    const nt = lb.reduce((a, b) => a + netoBol(b), 0); meses.push({ mes: MES_C[m - 1] + ' ' + y, bruto: lb.length ? r2(bruto) : null, neto: lb.length ? r2(nt) : null }); m++; if (m > 12) { m = 1; y++; } }
  return { sal, neto, embargo: siNo(col.embargo) === 'Sí', meses };
}
// Texto con negritas, justificado
function parrafoRico(doc, partes, x, y, w, lh) {
  // Palabras con su estilo; «sp» indica que después hay un espacio (la puntuación pegada a una negrita no lleva espacio)
  const pal = []; partes.forEach(([t, bo]) => String(t).split(/(\s+)/).forEach(s => { if (!s) return; if (/^\s+$/.test(s)) { if (pal.length) pal[pal.length - 1].sp = true; } else pal.push({ s, bo }); }));
  const ancho = p => { doc.setFont('Arimo', p.bo ? 'bold' : 'normal'); return doc.getTextWidth(p.s); }; doc.setFont('Arimo', 'normal'); const E1 = doc.getTextWidth(' ');
  const lineas = []; let cur = [], cw = 0;
  pal.forEach(p => { const pw = ancho(p), sep = cur.length && cur[cur.length - 1].sp ? E1 : 0; if (cw + sep + pw > w && cur.length) { lineas.push(cur); cur = [p]; cw = pw; } else { cur.push(p); cw += sep + pw; } }); if (cur.length) lineas.push(cur);
  lineas.forEach((ln, i) => { const tw = ln.reduce((a, p) => a + ancho(p), 0), huecos = ln.slice(0, -1).filter(p => p.sp).length, ult = i === lineas.length - 1, gap = !ult && huecos ? (w - tw) / huecos : E1; let cx = x;
    ln.forEach((p, k) => { doc.setFont('Arimo', p.bo ? 'bold' : 'normal'); doc.text(p.s, cx, y); cx += doc.getTextWidth(p.s) + (k < ln.length - 1 && p.sp ? gap : 0); }); y += lh; });
  doc.setFont('Arimo', 'normal'); return y;
}
const CLUB_CARTA = 'Club Activo 20-30 Internacional de San José';
// Nombre de quien firma: el «Firmante» de Configuración o, si falta, el colaborador con puesto de Dirección Ejecutiva
const firmanteCarta = cfg => cfg.firmante || (RH && Object.values(RH.colaboradores || {}).find(c => /director/i.test(c.puesto || '')) || {}).nombre || '';
function partesCarta(col, tipo, cfg, d) {
  const base = [['El '], [CLUB_CARTA + ',', 1], [cfg.cedulaJuridica ? ' cédula jurídica ' : ''], [cfg.cedulaJuridica ? '# ' + cfg.cedulaJuridica : '', 1], [' hace constar que ' + col.nombre + (col.cedula ? ', cédula de identidad número ' + col.cedula : '') + ', labora para esta organización desde el '], [dmy(col.ingreso) + ',', 1],
    [' desempeñando el puesto de '], [(col.puesto || '') + ',', 1], [' devengando un salario base mensual de '], ['₡ ' + FMT(d.sal) + ' (' + letras(d.sal) + ')', 1]];
  const emb = d.embargo ? [['. El cual se encuentra '], ['sujeto a embargo.', 1]] : [['. El cual se encuentra '], ['libre de embargo.', 1]];
  if (tipo === 'anual') return [base.concat([[', el salario base neto mensual una vez hechas las deducciones de ley, es de '], ['₡ ' + FMT(d.neto) + ' (' + letras(d.neto) + ')', 1]], emb)];
  return [base.concat(emb), [['El salario neto mensual una vez hechas las deducciones, es de '], ['₡ ' + FMT(d.neto) + ' (' + letras(d.neto) + ').', 1]]];
}
async function pdfCarta(col, tipo, dirigida, cfg, boletas) {
  const doc = await pdfBase(), lg = await X.logo(), X0 = 24, W = 162, d = datosCarta(col, cfg, boletas);
  doc.addImage(lg, 'PNG', 210 - X0 - 26, 14, 26, 26);
  doc.setFontSize(10.5); doc.setTextColor(20); doc.setFont('Arimo', 'bold'); doc.text((dirigida || 'A quien pueda interesar').toUpperCase() + ',', X0, 62); doc.setFont('Arimo', 'normal');
  let y = 72; partesCarta(col, tipo, cfg, d).forEach(p => { y = parrafoRico(doc, p, X0, y, W, 5.6) + 5; });
  if (tipo === 'anual') {
    doc.text('Se detalla el salario percibido por la persona trabajadora en los últimos 12 meses:', X0, y); y += 3;
    doc.autoTable({ startY: y, margin: { left: X0, right: 210 - X0 - W }, theme: 'grid', styles: { font: 'Arimo', fontSize: 9.5, lineColor: 30, lineWidth: 0.25, textColor: 20, cellPadding: 1.1 },
      headStyles: { fillColor: [255, 255, 255], textColor: 20, fontStyle: 'bold', halign: 'center' }, columnStyles: { 0: { halign: 'center', cellWidth: W / 3 }, 1: { halign: 'right' }, 2: { halign: 'right' } },
      head: [['Salario últimos 12 Meses', 'Salario Bruto', 'Salario Neto']], body: d.meses.map(r => [r.mes, r.bruto == null ? '—' : FMT(r.bruto), r.neto == null ? '—' : FMT(r.neto)]) });
    y = doc.lastAutoTable.finalY + 10;
  }
  y = parrafoRico(doc, [[`Se extiende la presente constancia a solicitud del interesado en la ciudad de ${cfg.ciudad || 'San José'}, el día ${dmy(X.hoyISO)}.`]], X0, y + 2, W, 5.6);
  y = Math.max(y + 26, tipo === 'anual' ? y + 26 : 200);
  const fir = firmanteCarta(cfg); doc.setDrawColor(40); doc.setLineWidth(0.3); doc.line(105 - 35, y - 5, 105 + 35, y - 5);
  doc.setFont('Arimo', 'bold'); doc.setFontSize(11); if (fir) { doc.text(fir, 105, y, { align: 'center' }); y += 5.5; }
  doc.text('Dirección Ejecutiva', 105, y, { align: 'center' }); doc.text(CLUB_CARTA, 105, y + 5.5, { align: 'center' });
  doc.setFont('Arimo', 'normal'); doc.setFontSize(9); if (cfg.contacto) { doc.text('La verificación de esta constancia se debe realizar al correo electrónico o teléfono:', 105, y + 11, { align: 'center' }); doc.text(cfg.contacto, 105, y + 15.5, { align: 'center' }); }
  return { doc, archivo: (tipo === 'anual' ? 'Constancia_de_Ingresos_Anuales_' : 'Constancia_Salarial_') + col.usuario + '.pdf' };
}
function previaBoleta(col, b, cfg) {
  const ti = b.lineas.reduce((a, l) => a + (+l.i || 0), 0), tx = b.lineas.reduce((a, l) => a + (+l.x || 0), 0), E = X.esc;
  const tit = b.tipo === 'AG' ? 'Aguinaldo ' + b.periodo.slice(0, 4) : tipoBol(b) + ' · ' + mesTxt(b.periodo);
  const datos = [['Colaborador', col.nombre, 'w2'], ['Código', col.usuario], ['Cédula', col.cedula || '—'], ['Puesto', col.puesto || '—'], ['Departamento', b.depto || col.departamento || '—'], ['Periodo', dmy(b.inicio) + ' al ' + dmy(b.fin)], ['Fecha de pago', b.pagoTxt || dmy(b.pago)], ['Salario mensual', '₡' + FMT(b.sal != null ? b.sal : col.salario)], ['Embargo', siNo(b.embargo || col.embargo)]].concat(siNo(b.prestamo || col.prestamo) === 'Sí' ? [['Rebajo por préstamo', 'Sí' + ((b.prestamoBanco || col.prestamoBanco) ? ' · ' + (b.prestamoBanco || col.prestamoBanco) : '')]] : []);
  return `<div class="hoja bp"><div class="bp-top"><span class="bp-logo"><img src="../img/logo-color.png" alt=""></span><div class="bp-emp"><b>${E(cfg.empresa)}</b><small>${cfg.cedulaJuridica ? 'Cédula jurídica ' + E(cfg.cedulaJuridica) + ' · ' : ''}Costa Rica</small></div><div class="bp-tit"><b>BOLETA DE PAGO</b><span>${E(tit)}</span>${b.recibo ? `<small>Recibo N.º ${E(b.recibo)}</small>` : ''}</div></div><div class="bp-raya"></div>
   <div class="bp-datos">${datos.map(d => `<div class="${d[2] || ''}"><i>${d[0]}</i>${E(d[1])}</div>`).join('')}</div>
   <div class="tbl-x"><table class="bp-tab"><thead><tr><th>Descripción</th><th>Cantidad</th><th>Ingresos</th><th>Deducciones</th></tr></thead><tbody>${b.lineas.map(l => `<tr><td>${E(etiq(l, b, col))}${l.c ? `<small class="bp-cm">${E(l.c)}</small>` : ''}</td><td class="c">${E(l.c || '')}</td><td>${+l.i ? FMT(l.i) : ''}</td><td class="x">${+l.x ? FMT(l.x) : ''}</td></tr>`).join('')}<tr class="tot"><td colspan="2">Totales</td><td>${FMT(ti)}</td><td>${FMT(tx)}</td></tr></tbody></table></div>
   <div class="bp-pie"><div><i>Depositado en</i>${E(b.cuenta || [col.banco, col.cuenta].filter(Boolean).join(' · ') || '—')}<small>Fecha de pago: ${dmy(b.pago)}</small></div><div class="bp-neto"><i>${b.tipo === 'TM' ? 'Total depositado en el mes' : 'Neto a depositar'}</i><b class="nw">₡${FMT(ti - tx)}</b></div></div>
   ${b.nota ? `<p class="h-hx" style="background:#fff8d6;border:1px solid #fedd00;border-radius:10px;padding:10px 12px;color:#000a47"><b>${E(b.nota)}</b></p>` : ''}${b.horas && (b.horas.s || b.horas.d) ? `<p class="h-hx"><b>Detalle de horas extra:</b> sencillas ${b.horas.s || 0} h · dobles ${b.horas.d || 0} h</p>` : ''}${b.recibo ? '<div class="h-firmas"><span>Recibí conforme<br><small>Firma del colaborador</small></span><span>Dirección Ejecutiva<br><small>Firma y sello</small></span><span>Contabilidad<br><small>Firma y sello</small></span></div>' : ''}</div>`;
}
function previaCarta(col, tipo, dirigida, cfg, boletas) {
  const E = X.esc, d = datosCarta(col, cfg, boletas), html = p => '<p>' + p.map(([t, bo]) => bo ? '<b>' + E(t) + '</b>' : E(t)).join('') + '</p>';
  const tabla = tipo === 'anual' ? `<p>Se detalla el salario percibido por la persona trabajadora en los últimos 12 meses:</p><table class="c-tab"><thead><tr><th>Salario últimos 12 Meses</th><th>Salario Bruto</th><th>Salario Neto</th></tr></thead><tbody>${d.meses.map(r => `<tr><td>${r.mes}</td><td>${r.bruto == null ? '—' : FMT(r.bruto)}</td><td>${r.neto == null ? '—' : FMT(r.neto)}</td></tr>`).join('')}</tbody></table>` : '';
  return `<div class="hoja carta"><div class="c-top"><img src="../img/logo-color.png" alt=""></div><p><b>${E((dirigida || 'A quien pueda interesar').toUpperCase())},</b></p>${partesCarta(col, tipo, cfg, d).map(html).join('')}${tabla}<p>Se extiende la presente constancia a solicitud del interesado en la ciudad de ${E(cfg.ciudad || 'San José')}, el día ${dmy(X.hoyISO)}.</p>
   <div class="c-firma">${firmanteCarta(cfg) ? `<b>${E(firmanteCarta(cfg))}</b>` : ''}<b>Dirección Ejecutiva</b><b>${E(CLUB_CARTA)}</b>${cfg.contacto ? `<small>La verificación de esta constancia se debe realizar a: ${E(cfg.contacto)}</small>` : ''}</div></div>`;
}
function visor(r, previa) {
  X.openSheet(`<h2>${X.esc(r.archivo.replace(/_/g, ' ').replace('.pdf', ''))}</h2><p class="sub">Vista previa. Descargalo en PDF para guardarlo o enviarlo.</p>
    <div class="previa">${previa}</div>
    <div class="foot"><button type="button" class="btn btn-soft" data-close>Cerrar</button><button type="button" class="btn btn-red" id="rh-bajar">Descargar PDF</button></div>`, true);
  $('#rh-bajar').onclick = () => r.doc.save(r.archivo);
}
function visorViejo(r) {
  const url = URL.createObjectURL(r.doc.output('blob'));
  X.openSheet(`<h2>${X.esc(r.archivo.replace(/_/g, ' ').replace('.pdf', ''))}</h2><p class="sub">Vista previa del documento. Si no se ve en tu celular, usá Descargar.</p>
    <iframe class="visor" src="${url}#view=FitH" title="Vista previa"></iframe>
    <div class="foot"><button type="button" class="btn btn-soft" data-close>Cerrar</button><button type="button" class="btn btn-red" id="rh-bajar">Descargar PDF</button></div>`, true);
  $('#rh-bajar').onclick = () => r.doc.save(r.archivo);
}

/* ---------- Vistas ---------- */
function iniciales(n) { return String(n || '?').split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase(); }
function renderSelectorPerfil() {
  const c = MIA.colaborador;
  $('#col-hola').textContent = 'Hola, ' + c.nombre.split(' ')[0];
  $('#col-sub').textContent = c.puesto;
  $('#col-cont').innerHTML = `
    <p class="muted" style="text-align:center;margin-bottom:24px;font-size:.9375rem">¿Con cuál perfil querés continuar?</p>
    <div class="apps">
      <button class="app" data-rhgo="prc-flow">
        <span class="app-ico prc">${document.querySelector('.prc-ico').outerHTML}<small>PEOPLE RESOURCE CENTER</small></span>
        <span class="app-t">Colaborador</span>
        <span class="app-d">Vacaciones, boletas de pago y constancias.</span>
      </button>
      <button class="app" data-rhgo="rh">
        <span class="app-ico adm"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="8" r="3.5"/><circle cx="17" cy="9" r="2.8"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M15 14.2c3.3-.3 6.5 1.7 6.5 5.3"/></svg></span>
        <span class="app-t">Administración RRHH</span>
        <span class="app-d">Colaboradores, boletas, solicitudes y aprobaciones.</span>
      </button>
      <button class="app" data-rhgo="planilla">
        <span class="app-ico adm"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M12 18v-6M9 15l3-3 3 3"/></svg></span>
        <span class="app-t">Nómina</span>
        <span class="app-d">Revisá la nómina calculada, publicala, descargá el Excel o subí correcciones.</span>
      </button>
    </div>`;
  X.show('colab');
}
function renderInicio() {
  // Si tiene ambos roles → selector de perfil primero
  if (MIA && puedeRH()) { renderSelectorPerfil(); return; }
  const c = MIA && MIA.colaborador, apps = [];
  if (MIA) apps.push({ go: 'prc', t: 'People Resource Center', d: 'Vacaciones, boletas de pago y constancias.', ico: 'prc' });
  if (MIA) apps.push({ go: 'perfil', t: 'Mi perfil', d: 'Tu información personal y foto de perfil.', ico: 'usr' });
  apps.push({ go: 'hub', t: 'The Hub 2030', d: 'Intranet: políticas, recursos y noticias del Club.', ico: 'hub' });
  if (puedeRH()) apps.push({ go: 'rh', t: 'Administración de personal', d: 'Colaboradores, boletas, solicitudes y aprobaciones.', ico: 'adm' });
  if (puedeRH()) apps.push({ go: 'planilla', t: 'Nómina', d: 'Revisá la nómina calculada, publicala, descargá el Excel o subí correcciones.', ico: 'pla' });
  $('#col-hola').textContent = c ? 'Hola, ' + c.nombre.split(' ')[0] : 'Colaboradores';
  $('#col-sub').textContent = c ? c.puesto : (tieneP('superadmin') || X.S.rol === 'superadmin' ? 'Administración general' : '');
  const icoApp = ico => {
    if (ico === 'prc') return document.querySelector('.prc-ico').outerHTML + '<small>PEOPLE RESOURCE CENTER</small>';
    if (ico === 'hub') return '<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><circle cx="4.5" cy="5" r="2"/><circle cx="19.5" cy="5" r="2"/><circle cx="4.5" cy="19" r="2"/><circle cx="19.5" cy="19" r="2"/><path d="M6 6.4 9.8 10M18 6.4 14.2 10M6 17.6 9.8 14M18 17.6 14.2 14"/></svg>';
    if (ico === 'pla') return '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M12 18v-6M9 15l3-3 3 3"/></svg>';
    if (ico === 'adm') return '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="8" r="3.5"/><circle cx="17" cy="9" r="2.8"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M15 14.2c3.3-.3 6.5 1.7 6.5 5.3"/></svg>';
    if (ico === 'usr') { const foto = MIA && MIA.colaborador && MIA.colaborador.foto; return foto ? `<img src="${foto}" style="width:56px;height:56px;border-radius:50%;object-fit:cover;border:2px solid var(--line)">` : '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>'; }
    return '';
  };
  $('#col-cont').innerHTML = `<div class="apps" id="col-apps"></div>`;
  $('#col-apps').innerHTML = apps.map(a => `<button class="app" data-rhgo="${a.go}"><span class="app-ico ${a.ico}">${icoApp(a.ico)}</span><span class="app-t">${a.t}</span><span class="app-d">${a.d}</span></button>`).join('') || '<p class="muted">No tenés aplicaciones asignadas.</p>';
  X.show('colab');
}
function renderPRC() {
  const c = MIA.colaborador, pend = (MIA.solicitudes || []).filter(s => s.estado === 'pendiente').length + pendientesMias.length;
  $('#prc-perfil').innerHTML = `<span class="av" style="background:#da291c">${X.esc(iniciales(c.nombre))}</span><div><b>${X.esc(c.nombre)}</b><span>${X.esc(c.puesto)} · ${X.esc(c.usuario)}</span></div>`;
  const tiles = [['timeoff', 'Time Off', 'Solicitá y consultá tus vacaciones', 'cal'], ['payroll:boletas', 'Boletas de pago', 'Quincena, fin de mes y aguinaldo', 'doc'], ['payroll:cartas', 'Cartas', 'Constancias salariales', 'mail'], ['payroll:horas', 'Horas extra', 'Registrá tus horas extra', 'reloj'], ['payroll:incap', 'Incapacidades', 'Subí tu comprobante para aprobación', 'med']];
  if (esDirector() || esSupervisor()) tiles.push(['rh', 'Aprobaciones', 'Solicitudes de tu equipo', 'ok']);
  const ic = { cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 14h2M14 14h2M8 18h2"/>', doc: '<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h6M9 17h6"/>', mail: '<path d="M3 6h18v12H3z"/><path d="m3 7 9 6 9-6"/>', reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', ok: '<path d="M4 12l5 5L20 6"/>', med: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M9 6V4h6v2M12 10v6M9 13h6"/>' };
  $('#prc-tiles').innerHTML = tiles.map(([g, t, d, i]) => `<button class="tile" data-rhgo="${g}"><span class="tile-top"><svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4">${ic[i]}</svg></span><span class="tile-b"><b>${t}</b><small>${d}</small></span></button>`).join('');
  $('#prc-pend').textContent = pend ? pend + ' solicitudes pendientes de aprobación' : 'Sin solicitudes pendientes';
  const ult = (MIA.boletas || []).slice().sort((x, y) => y.fin.localeCompare(x.fin))[0], neto = ult ? ult.lineas.reduce((t, l) => t + (+l.i || 0) - (+l.x || 0), 0) : 0;
  $('#prc-hola').textContent = 'Hola, ' + c.nombre.split(' ')[0];
  $('#prc-kpis').innerHTML = `<div class="prc-kpi"><small>Vacaciones disponibles</small><b>${vacTxt(vacSaldo(c))}</b></div>`;
  X.show('prc');
}
function eventosMios() { return (MIA.solicitudes || []).filter(s => s.tipo === 'vacaciones').concat(pendientesMias.filter(s => s.tipo === 'vacaciones' && !(MIA.solicitudes || []).some(x => x.id === s.id))); }
function estadoDia(s) { for (const e of eventosMios()) if (e.estado !== 'rechazado' && s >= e.inicio && s <= e.fin) return e.estado; return null; }
function renderTimeOff() {
  if (!mesVista) { const h = fecha(X.hoyISO); mesVista = new Date(h.getFullYear(), h.getMonth(), 1); }
  const meses = [0, 1].map(k => new Date(mesVista.getFullYear(), mesVista.getMonth() + k, 1));
  $('#to-cal').innerHTML = meses.map(m => {
    let h = `<div class="mes-cal"><div class="mes-t"><b>${MESES[m.getMonth()]}</b><span>${m.getFullYear()}</span></div><div class="dias">${DIAS.map(d => `<i>${d}</i>`).join('')}`;
    const pad = (m.getDay() + 6) % 7; for (let i = 0; i < pad; i++) h += '<span></span>';
    for (let d = new Date(m); d.getMonth() === m.getMonth(); d.setDate(d.getDate() + 1)) {
      const s = iso(d), fer = esFeriado(s), est = estadoDia(s), enSel = sel && s >= sel.a && s <= (sel.b || sel.a), cls = [!laborable(d) ? 'nl' : '', fer ? 'fer' : '', s === X.hoyISO ? 'hoy' : '', est === 'aprobado' ? 'apr' : est === 'pendiente' ? 'pen' : '', enSel ? 'sel' : '', s < X.hoyISO ? 'pas' : s < minVac() ? 'blo' : ''].join(' ');
      h += `<span class="d ${cls}" data-dia="${s}" title="${fer ? X.esc(fer.nombre) : ''}">${d.getDate()}</span>`;
    }
    return h + '</div></div>';
  }).join('');
  const c = MIA.colaborador, prox = eventosMios().filter(e => e.fin >= X.hoyISO && e.estado !== 'rechazado').sort((a, b) => a.inicio.localeCompare(b.inicio));
  const fer = feriados().filter(f => f.fecha >= X.hoyISO).slice(0, 3);
  $('#to-side').innerHTML = `<h3>Saldos</h3><div class="saldo-row"><span>Vacaciones</span><b>${vacTxt(vacSaldo(c))}</b></div>
    <h3>Próximo tiempo libre</h3>${prox.length ? prox.map(e => `<div class="prox"><div><b>Vacaciones (${e.dias} ${e.dias === 1 ? 'día' : 'días'})</b><small>${largo(e.inicio)} – ${largo(e.fin)}</small></div><span class="pill ${e.estado === 'aprobado' ? 'ok' : 'warn'}">${e.estado === 'aprobado' ? 'Aprobado' : 'Pendiente'}</span></div>`).join('') : '<p class="muted">No tenés vacaciones programadas.</p>'}
    ${fer.map(f => `<div class="prox"><div><b>${X.esc(f.nombre)} (1 día)</b><small>${largo(f.fecha)}</small></div><span class="pill">Feriado</span></div>`).join('')}`;
  X.show('timeoff');
}
function formAusencia(a, b) {
  const c = MIA.colaborador;
  X.openSheet(`<h2>Crear ausencia</h2><p class="sub">Los fines de semana y feriados no cuentan como días de vacaciones.</p>
  <form id="f-aus"><div class="confirm" id="aus-err" hidden></div>
   <div class="field"><label>Tipo de tiempo</label><input class="input" value="Vacaciones" disabled></div>
   <div class="field"><label>Saldo disponible</label><input class="input" value="${vacTxt(vacSaldo(c))}" disabled></div>
   <div class="row2"><div class="field"><label for="aus-i">Fecha de inicio</label><input class="input" type="date" id="aus-i" min="${minVac()}" value="${a || ''}"><small style="color:var(--muted);font-size:.78rem">Mínimo 8 días de anticipación</small></div><div class="field"><label for="aus-f">Fecha de finalización</label><input class="input" type="date" id="aus-f" min="${X.hoyISO}" value="${b || ''}"></div></div>
   <div class="row2"><div class="field"><label>Solicitud</label><input class="input" id="aus-n" value="0 días" disabled></div><div class="field"><label>Reincorporación al trabajo</label><input class="input" id="aus-r" disabled></div></div>
   <div class="field"><label for="aus-c">Comentario</label><textarea class="input" id="aus-c" rows="3"></textarea></div>
   <div class="foot"><button type="button" class="btn btn-soft" data-close>Cancelar</button><button class="btn btn-red" type="submit">Enviar</button></div></form>`);
  if (a && b) calcAus();
}
function minVac() { const d = new Date(X.hoyISO + 'T12:00:00'); d.setDate(d.getDate() + 8); return iso(d); }
function calcAus() {
  const a = $('#aus-i').value, b = $('#aus-f').value, err = $('#aus-err'); err.hidden = true;
  if (!a || !b) return null; if (b <= a) { err.textContent = b === a ? 'La fecha de finalización no puede ser igual a la de inicio.' : 'La fecha de finalización no puede ser anterior a la de inicio.'; err.hidden = false; return null; }
  if (a < minVac()) { err.textContent = 'Las vacaciones deben solicitarse con al menos 8 días de anticipación. La fecha más próxima disponible es ' + dmy(minVac()) + '.'; err.hidden = false; return null; }
  const n = diasHabiles(a, b); $('#aus-n').value = n + (n === 1 ? ' día' : ' días'); $('#aus-r').value = dmy(reincorporacion(b));
  if (!n) { err.textContent = 'Tu tiempo libre debe incluir al menos un día laborable. Cambiá las fechas.'; err.hidden = false; return null; }
  if (n > vacSaldo(MIA.colaborador)) { err.textContent = 'Solicitás ' + n + ' días y tu saldo es de ' + vacTxt(vacSaldo(MIA.colaborador)) + '.'; err.hidden = false; return null; }
  return { inicio: a, fin: b, dias: n };
}
function renderPayroll() {
  $$('#pay-tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.pay === tabPay));
  const c = MIA.colaborador, el = $('#pay-cont');
  if (tabPay === 'boletas') {
    const bs0 = MIA.boletas || [], bs = bs0.concat([...new Set(bs0.map(b => b.periodo))].map(p => totalMes(bs0, p)).filter(Boolean)).sort((a, b) => b.periodo.localeCompare(a.periodo) || ({ TM: 0, AG: 1, Q2: 2, Q1: 3 }[a.tipo] - { TM: 0, AG: 1, Q2: 2, Q1: 3 }[b.tipo]));
    el.innerHTML = `<h2>Recibos</h2><div class="tbl-x"><table class="tabla"><thead><tr><th>Año</th><th>Periodo</th><th>Fecha inicio</th><th>Fecha fin</th><th>Fecha de pago</th><th>Motivo de pago</th><th>Ver</th></tr></thead><tbody>${bs.map(b => `<tr><td>${b.periodo.slice(0, 4)}</td><td class="nw">${mesTxt(b.periodo).split(' ')[0]} · ${tipoBol(b)}</td><td>${dmy(b.inicio)}</td><td>${dmy(b.fin)}</td><td>${dmy(b.pago)}</td><td>${X.esc(b.motivo)}${b.tipo === 'TM' ? '<br><small class="muted">No es un pago adicional</small>' : ''}</td><td><button class="ibtn up" data-verbol="${b.id}" aria-label="Ver boleta">PDF</button></td></tr>`).join('') || '<tr><td colspan="7" class="muted">Todavía no hay boletas publicadas.</td></tr>'}</tbody></table></div>`;
  } else if (tabPay === 'cartas') {
    el.innerHTML = `<h2>Cartas</h2><div class="field" style="max-width:460px"><label for="ca-t">Seleccioná una carta</label><select class="input" id="ca-t"><option value="salarial">Constancia salarial</option><option value="anual">Constancia de ingresos anuales</option></select></div>
     <div class="field" style="max-width:460px"><label for="ca-d">Dirigida a</label><textarea class="input" id="ca-d" rows="3">A quien interese</textarea></div>
     <div class="foot" style="justify-content:flex-start"><button class="btn btn-red" id="ca-ver">Ver y descargar</button></div>`;
  } else if (tabPay === 'incap') {
    const li = (MIA.solicitudes || []).filter(s => s.tipo === 'incapacidad').concat(pendientesMias.filter(s => s.tipo === 'incapacidad' && !(MIA.solicitudes || []).some(x => x.id === s.id))).sort((a, b) => b.inicio.localeCompare(a.inicio));
    el.innerHTML = `<h2>Subir incapacidad</h2><p class="muted" style="margin:-4px 0 12px">Adjuntá el comprobante (PDF, foto, HTML u otro archivo de hasta 8 MB). Le llega a Recursos Humanos para su aprobación.</p><form id="f-inc" class="fgrid" style="max-width:720px">
     <div class="field"><label for="in-i">Desde</label><input class="input" type="date" id="in-i" value="${X.hoyISO}"></div><div class="field"><label for="in-f">Hasta</label><input class="input" type="date" id="in-f" value="${X.hoyISO}"></div>
     <div class="field"><label for="in-b">N.º de boleta CCSS o INS (opcional)</label><input class="input" id="in-b"></div><div class="field"><label for="in-a">Archivo</label><input class="input" type="file" id="in-a" accept=".pdf,.png,.jpg,.jpeg,.webp,.heic,.html,.htm,.doc,.docx,image/*,application/pdf"></div>
     <div class="field wide"><label for="in-m">Detalle (opcional)</label><input class="input" id="in-m" placeholder="Ej. Incapacidad CCSS por enfermedad"></div><div class="foot" style="grid-column:1/-1;justify-content:flex-start"><button class="btn btn-red" type="submit">Enviar a Recursos Humanos</button></div></form>
     <h2 style="margin-top:24px">Mis incapacidades</h2><ul class="regs">${li.map(s => `<li><div><div class="t">${dmy(s.inicio)} al ${dmy(s.fin)} · ${s.dias} día${s.dias === 1 ? '' : 's'}</div><div class="d">${X.esc([s.boleta ? 'Boleta ' + s.boleta : '', s.motivo, s.adj ? '📎 ' + s.adj.nombre : ''].filter(Boolean).join(' · '))}${s.comentario ? ' · «' + X.esc(s.comentario) + '»' : ''}</div></div><span class="pill ${s.estado === 'aprobado' ? 'ok' : s.estado === 'rechazado' ? 'bad' : 'warn'}">${s.estado}</span></li>`).join('') || '<li class="empty">Sin incapacidades registradas.</li>'}</ul>`;
  } else {
    const hs = (MIA.solicitudes || []).filter(s => s.tipo === 'horas').concat(pendientesMias.filter(s => s.tipo === 'horas' && !(MIA.solicitudes || []).some(x => x.id === s.id))).sort((a, b) => b.fecha.localeCompare(a.fecha));
    el.innerHTML = `<h2>Registrar horas extra</h2><p class="muted" style="margin:-4px 0 12px">Indicá el día, la cantidad de horas y el motivo. Quedan pendientes hasta que tu supervisor o la administración las apruebe.</p><form id="f-horas" class="fgrid" style="max-width:720px"><div class="field"><label for="hx-f">Día</label><input class="input" type="date" id="hx-f" value="${X.hoyISO}"></div><div class="field"><label for="hx-h">Cantidad de horas</label><input class="input num" id="hx-h" inputmode="decimal" placeholder="Ej. 2.5"></div>
     <div class="field"><label for="hx-t">Tipo de hora</label><select class="input" id="hx-t"><option value="s">Sencilla (×1,5)</option><option value="d">Doble (×2)</option></select></div><div class="field wide"><label for="hx-m">Motivo</label><input class="input" id="hx-m" placeholder="Ej. Apoyo en la Teletón"></div><div class="foot" style="grid-column:1/-1;justify-content:flex-start"><button class="btn btn-red" type="submit">Enviar solicitud</button></div></form>
     <h2 style="margin-top:24px">Historial de horas extra</h2><ul class="regs">${hs.map(h => `<li><div><div class="t">${dmy(h.fecha)} · ${h.horas} h ${h.hx === 'd' ? 'dobles' : 'sencillas'}</div><div class="d">${X.esc(h.motivo)}</div></div><span class="pill ${h.estado === 'aprobado' ? 'ok' : h.estado === 'rechazado' ? 'bad' : 'warn'}">${h.estado}</span></li>`).join('') || '<li class="empty">Sin solicitudes registradas.</li>'}</ul>`;
  }
  X.show('payroll');
}

/* ---------- Administración de personal ---------- */
function renderRH() {
  // Botón "Cambiar perfil" para usuarios con doble rol
  const rhBack = $('#rh-back');
  if (rhBack) rhBack.remove();
  if (MIA && puedeRH()) {
    const btn = document.createElement('button');
    btn.id = 'rh-back';
    btn.className = 'back-btn';
    btn.setAttribute('data-rhgo', 'inicio');
    btn.textContent = '← Cambiar perfil';
    btn.style.cssText = 'margin:12px 0 0 0;display:inline-flex;align-items:center;';
    const wrap = document.querySelector('#v-rh .wrap.lift');
    if (wrap) wrap.insertBefore(btn, wrap.firstChild);
  }
  $$('#rh-tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.rhtab === tabRH));
  const el = $('#rh-cont'), cols = Object.values(RH.colaboradores).sort((a, b) => a.nombre.localeCompare(b.nombre));
  const pend = cols.reduce((a, c) => a + (RH.solicitudes[c.id] || []).filter(s => s.estado === 'pendiente').length, 0);
  $('#rh-pend').textContent = pend; $('#rh-pend').hidden = !pend;
  if (tabRH === 'colaboradores') {
    el.innerHTML = `<div class="tools"><h2>Colaboradores</h2><button class="btn btn-soft" id="rh-exp" style="padding:.55rem 1rem">Descargar Excel</button><button class="btn btn-soft" id="rh-imp" style="padding:.55rem 1rem">Cargar Excel</button><input type="file" id="rh-file" accept=".xlsx" hidden>${esSupervisor() ? '<button class="btn btn-blue" id="rh-new" style="padding:.55rem 1rem">+ Nuevo colaborador</button>' : ''}</div>
     <div class="tbl-x"><table class="tabla"><thead><tr><th>Colaborador</th><th>Usuario</th><th>Puesto</th><th>Ingreso</th><th>Vacaciones</th><th style="text-align:right">Salario</th><th>Rol</th><th></th></tr></thead><tbody>${cols.map(c => { const u = Object.values(RH.usuarios).find(x => x.colabId === c.id) || {};
      const ups = Array.isArray(u.perfiles) ? u.perfiles : (u.rol ? [u.rol] : []);
      const PNOM = { colab: 'Colaborador', rh: 'Admin RRHH', supervisor: 'Supervisor', director: 'Director EJ.', superadmin: 'Super Admin' };
      const pLabels = ups.length ? ups.map(p => PNOM[p] || p).join(', ') : (u.rol ? ({ director: 'Director EJ.', supervisor: 'Supervisor', colaborador: 'Colaborador' }[u.rol] || u.rol) : '—');
      return `<tr><td><b>${X.esc(c.nombre)}</b></td><td>${X.esc(c.usuario)}</td><td>${X.esc(c.puesto)}</td><td style="white-space:nowrap">${c.ingreso ? dmy(c.ingreso) + `<br><small class="muted">${antig(c.ingreso)}</small>` : '<span class="muted">—</span>'}</td><td>${vacTxt(vacSaldo(c))}</td><td style="text-align:right">${X.fmt(c.salario)}</td><td style="font-size:.8125rem">${X.esc(pLabels)}</td><td>${esSupervisor() || puedeRH() ? `<button class="mini" data-edcol="${c.id}">Editar</button>` : ''}${esSupervisor() ? ` <button class="mini" data-clvcol="${u.id || ''}">Clave</button>` : ''}</td></tr>`; }).join('') || '<tr><td colspan="8" class="muted">Todavía no hay colaboradores.</td></tr>'}</tbody></table></div>`;
  } else if (tabRH === 'vacaciones') {
    const tots = r2(cols.reduce((a, c) => a + vacSaldo(c), 0));
    el.innerHTML = `<div class="tools"><h2>Vacaciones</h2>
     <button class="btn btn-soft" id="vac-exp-ind" style="padding:.55rem 1rem">Descargar por empleado</button>
     <button class="btn btn-soft" id="vac-exp-mas" style="padding:.55rem 1rem">Descarga masiva</button>
     <button class="btn btn-soft" id="vac-imp" style="padding:.55rem 1rem">Cargar saldos</button>
     <input type="file" id="vac-file" accept=".xlsx" hidden></div>
     <p class="muted pad-x" style="margin-bottom:12px">Podés cargar un Excel con columnas <b>Usuario</b> y <b>Días de vacaciones</b> para actualizar saldos en lote. La descarga masiva incluye todos los empleados en un solo archivo.</p>
     <div class="tbl-x"><table class="tabla"><thead><tr><th>#</th><th>Colaborador</th><th>Puesto</th><th>Días disponibles</th><th>Acciones</th></tr></thead>
     <tbody>${cols.map((c, i) => {
       const vs = vacSaldo(c), semaforo = vs <= 2 ? 'bad' : vs <= 5 ? 'warn' : 'ok';
       return `<tr><td class="muted">${i + 1}</td><td><b>${X.esc(c.nombre)}</b><br><small class="muted">${X.esc(c.usuario)}</small></td><td>${X.esc(c.puesto)}</td>
       <td><span class="pill ${semaforo}">${vacTxt(vs)}</span></td>
       <td><button class="mini" data-edvac="${c.id}" title="Editar días">Editar</button></td></tr>`;
     }).join('') || '<tr><td colspan="5" class="muted">No hay colaboradores.</td></tr>'}</tbody>
     <tfoot><tr><td colspan="3" style="font-weight:900;padding:10px 12px">Total acumulado</td><td style="padding:10px 12px;font-weight:900">${tots} días</td><td></td></tr></tfoot>
     </table></div>`;
  } else if (tabRH === 'boletas') {
    if (!perBol) perBol = X.hoyISO.slice(0, 7);
    const T = tiposMes(perBol), tot = {};
    const filas = cols.map(c => `<tr><td><b>${X.esc(c.nombre)}</b><br><small class="muted">${X.esc(c.usuario)}</small></td>${T.map(([t]) => {
      const b = bolDe(c.id, perBol, t), hx = b ? r2(hxNeto(b)) : 0, v = b ? r2(netoBol(b) - hx) : ''; tot[t] = (tot[t] || 0) + (+v || 0);
      return `<td class="bq"><div class="bq-c"><input class="input num bq-i" inputmode="decimal" data-bq="${c.id}|${t}" value="${v === '' ? '' : X.fmt2(v)}" placeholder="—" aria-label="${X.esc(c.nombre)} ${t}">${b ? `<button class="mini" data-verbolrh="${c.id}|${b.id}" title="Ver boleta">Ver</button>` : ''}</div>${hx ? `<small class="muted nw" style="display:block;text-align:right">+ ${X.fmt(hx)} horas extra</small>` : ''}</td>`; }).join('')}</tr>`).join('');
    el.innerHTML = `<div class="tools"><h2>Boletas de pago</h2><input class="input" type="month" id="bol-per" value="${perBol}" style="width:auto">
       <select class="input" id="bq-tipo" style="width:auto">${T.map(([t, n]) => `<option value="${t}">${n}</option>`).join('')}</select>
       <button class="btn btn-blue" id="pl-imp" style="padding:.55rem 1rem">Subir planilla</button><input type="file" id="pl-file" accept=".xlsx" hidden>
       <button class="btn btn-soft" id="bq-imp" style="padding:.55rem 1rem">Cargar montos (Excel)</button><input type="file" id="bq-file" accept=".xlsx" hidden>
       <button class="btn btn-soft" id="bq-calc" style="padding:.55rem 1rem">Calcular según salario</button>
       <button class="btn btn-soft" id="bq-nom" style="padding:.55rem 1rem">Descargar nómina</button>
       <button class="btn btn-blue" id="bq-save" style="padding:.55rem 1rem" disabled>Guardar cambios</button>
       <button class="btn btn-soft" id="bq-del" style="padding:.55rem 1rem;color:var(--red,#da291c)">Borrar boletas del mes</button></div>
     <p class="muted pad-x"><b>Subir planilla</b>: el Excel de la planilla quincenal genera todas las boletas con su detalle. Montos <b>netos pagados</b> de ${mesTxt(perBol)}. Escribí o cargá desde Excel (Usuario o Nombre · Monto · Fecha de pago, opcional) eligiendo la columna. Al guardar se generan o actualizan las boletas; una celda vacía quita la boleta.${perBol.slice(5, 7) === '12' ? ' En diciembre se agrega la columna de aguinaldo.' : ''}</p>
     <div class="tbl-x"><table class="tabla bq-t"><thead><tr><th>Colaborador</th>${T.map(([, n]) => `<th style="text-align:right">${n}</th>`).join('')}</tr></thead><tbody>${filas || `<tr><td colspan="${T.length + 1}" class="muted">Todavía no hay colaboradores.</td></tr>`}</tbody>
     <tfoot><tr><td style="font-weight:900;padding:10px 12px">Total</td>${T.map(([t]) => `<td style="font-weight:900;text-align:right;padding:10px 12px" data-bqt="${t}">${X.fmt(tot[t] || 0)}</td>`).join('')}</tr></tfoot></table></div>`;
  } else if (tabRH === 'nomina') { renderNomina(el);
  } else if (tabRH === 'horas') {
    // Bitácora de horas extra: día, cantidad de horas y motivo; queda pendiente hasta que un supervisor o administrador la apruebe
    if (!perBol) perBol = X.hoyISO.slice(0, 7);
    const fc = $('#hx-col') ? $('#hx-col').value : '', items = cols.filter(c => !fc || c.id === fc).flatMap(c => (RH.solicitudes[c.id] || []).filter(s => s.tipo === 'horas' && String(s.fecha).slice(0, 7) === perBol).map(s => ({ c, s })))
      .sort((a, b) => (a.s.estado === 'pendiente' ? 0 : 1) - (b.s.estado === 'pendiente' ? 0 : 1) || b.s.fecha.localeCompare(a.s.fecha));
    const tot = {}; items.forEach(({ c, s }) => { const t = tot[c.id] = tot[c.id] || { c, apr: 0, pen: 0 }; if (s.estado === 'aprobado') t.apr += +s.horas || 0; else if (s.estado === 'pendiente') t.pen += +s.horas || 0; });
    const pend = items.filter(i => i.s.estado === 'pendiente').length, puede = esSupervisor() || puedeRH();
    el.innerHTML = `<div class="tools"><h2>Bitácora de horas extra</h2><input class="input" type="month" id="hx-per" value="${perBol}" style="width:auto">
       <select class="input" id="hx-col" style="width:auto"><option value="">Todos los colaboradores</option>${cols.map(c => `<option value="${c.id}"${c.id === fc ? ' selected' : ''}>${X.esc(c.nombre)}</option>`).join('')}</select>
       <button class="btn btn-blue" id="hx-nuevo" style="padding:.55rem 1rem">+ Registrar horas</button><button class="btn btn-soft" id="hx-xls" style="padding:.55rem 1rem">Descargar Excel</button></div>
     <p class="muted pad-x">${mesTxt(perBol)} · ${pend ? `<b>${pend} pendiente${pend === 1 ? '' : 's'} de aprobación</b>` : 'Sin pendientes'}. Las horas aprobadas se pagan solas en la boleta de su quincena (día 1–15: primera · 16–fin: segunda), a salario ÷ 240 × 1,5 (sencilla) o × 2 (doble), con su rebajo de CCSS.</p>
     ${Object.keys(tot).length ? `<div class="tbl-x"><table class="tabla"><thead><tr><th>Colaborador</th><th style="text-align:right">Horas aprobadas</th><th style="text-align:right">Pendientes</th></tr></thead><tbody>${Object.values(tot).map(t => `<tr><td><b>${X.esc(t.c.nombre)}</b></td><td style="text-align:right">${r2(t.apr)} h</td><td style="text-align:right">${t.pen ? r2(t.pen) + ' h' : '—'}</td></tr>`).join('')}</tbody></table></div>` : ''}
     <div class="tbl-x" style="margin-top:14px"><table class="tabla"><thead><tr><th>Día</th><th>Colaborador</th><th style="text-align:right">Horas</th><th>Tipo</th><th>Motivo</th><th>Registró</th><th>Estado</th><th></th></tr></thead><tbody>${items.map(({ c, s }) => `<tr>
       <td class="nw">${dmy(s.fecha)}</td><td><b>${X.esc(c.nombre)}</b></td><td style="text-align:right">${s.horas} h</td><td class="nw">${s.hx === 'd' ? 'Doble ×2' : 'Sencilla ×1,5'}</td><td>${X.esc(s.motivo || '')}${s.comentario ? `<br><small class="muted">«${X.esc(s.comentario)}»</small>` : ''}</td>
       <td><small class="muted">${s.porAdmin ? 'Administración' : 'Colaborador'}</small></td>
       <td><span class="pill ${s.estado === 'aprobado' ? 'ok' : s.estado === 'rechazado' ? 'bad' : 'warn'}">${s.estado}</span>${s.estado === 'aprobado' ? `<br><small class="muted">${estadoPagoHx(c.id, s)}</small>` : ''}</td>
       <td class="nw">${puede ? `<button class="mini" data-hxed="${c.id}|${s.id}">Editar</button> ` : ''}${s.estado === 'pendiente' && puede ? `<button class="mini" data-res="${c.id}|${s.id}|aprobado">Aprobar</button> <button class="mini" data-res="${c.id}|${s.id}|rechazado">Rechazar</button>` : ''}${puede ? ` <button class="mini" data-hxdel="${c.id}|${s.id}" title="Quitar registro">✕</button>` : ''}</td></tr>`).join('') || `<tr><td colspan="8" class="muted">No hay horas extra registradas en ${mesTxt(perBol).toLowerCase()}.</td></tr>`}</tbody></table></div>`;
  } else if (tabRH === 'solicitudes') {
    const items = cols.flatMap(c => (RH.solicitudes[c.id] || []).map(s => ({ c, s }))).sort((a, b) => (a.s.estado === 'pendiente' ? 0 : 1) - (b.s.estado === 'pendiente' ? 0 : 1) || b.s.creado.localeCompare(a.s.creado));
    el.innerHTML = `<div class="tools"><h2>Solicitudes</h2><p class="muted" style="margin:0">La Dirección Ejecutiva aprueba las vacaciones.</p></div>
     <ul class="regs">${items.map(({ c, s }) => { const puede = s.estado === 'pendiente' && (s.tipo === 'vacaciones' ? esDirector() : (c.id !== X.S.colabId || esDirector()) && (s.tipo === 'incapacidad' ? esSupervisor() || puedeRH() : esSupervisor())); // nadie aprueba lo propio, salvo la Dirección
      return `<li><div><div class="t">${X.esc(c.nombre)} · ${s.tipo === 'vacaciones' ? 'Vacaciones' : s.tipo === 'incapacidad' ? 'Incapacidad' : 'Horas extra'}</div><div class="d">${s.tipo === 'incapacidad' ? dmy(s.inicio) + ' al ' + dmy(s.fin) + ' · ' + s.dias + ' días' + (s.boleta ? ' · boleta ' + X.esc(s.boleta) : '') + (s.motivo ? ' · ' + X.esc(s.motivo) : '') + (s.adj ? ` · <button class="mini" data-adj="${s.id}">📎 Ver archivo</button>` : '') : s.tipo === 'vacaciones' ? largo(s.inicio) + ' – ' + largo(s.fin) + ' · ' + s.dias + ' días hábiles · saldo ' + c.vacaciones : dmy(s.fecha) + ' · ' + s.horas + ' h · ' + X.esc(s.motivo)}${s.comentario ? ' · «' + X.esc(s.comentario) + '»' : ''}</div></div>
      ${puede ? `<div class="acts"><button class="mini" data-res="${c.id}|${s.id}|aprobado">Aprobar</button><button class="mini" data-res="${c.id}|${s.id}|rechazado">Rechazar</button></div>` : `<span class="pill ${s.estado === 'aprobado' ? 'ok' : s.estado === 'rechazado' ? 'bad' : 'warn'}">${s.estado}</span>`}</li>`; }).join('') || '<li class="empty">No hay solicitudes.</li>'}</ul>`;
  } else {
    const c = RH.config;
    el.innerHTML = `<div class="pad-x"><h2>Configuración</h2><div class="fgrid">
     <div class="field wide"><label for="rc-emp">Nombre de la organización</label><input class="input" id="rc-emp" value="${X.esc(c.empresa)}"></div>
     <div class="field"><label for="rc-ced">Cédula jurídica</label><input class="input" id="rc-ced" value="${X.esc(c.cedulaJuridica || '')}"></div>
     <div class="field"><label for="rc-ciu">Ciudad</label><input class="input" id="rc-ciu" value="${X.esc(c.ciudad || '')}"></div>
     <div class="field"><label for="rc-fir">Firma de las constancias</label><input class="input" id="rc-fir" value="${X.esc(c.firmante || '')}"></div>
     <div class="field"><label for="rc-con">Contacto para verificar constancias</label><input class="input" id="rc-con" value="${X.esc(c.contacto || '')}"></div>
     <div class="field"><label for="rc-ccss">CCSS (%)</label><input class="input num" id="rc-ccss" value="${c.ccss}"></div><div class="field"><label for="rc-vm">Días de vacaciones por mes trabajado</label><input class="input num" id="rc-vm" inputmode="decimal" value="${c.vacMes != null ? c.vacMes : 1}"></div>
     <div class="field"><label for="rc-q1">Pago de quincena (%)</label><input class="input num" id="rc-q1" value="${c.q1}"></div>
     <div class="field wide"><label for="rc-fer">Feriados (uno por línea: AAAA-MM-DD Nombre)</label><textarea class="input" id="rc-fer" rows="8">${(c.feriados || []).map(f => f.fecha + ' ' + f.nombre).join('\n')}</textarea></div>
     <div class="field wide"><label>Días laborables (para conteo de vacaciones)</label><div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:4px">${['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'].map((d, i) => { const on = !(c.diasNoLab || [1, 0]).includes(i === 6 ? 0 : i + 1); return `<label style="display:flex;align-items:center;gap:6px;cursor:pointer"><input type="checkbox" id="rc-dia-${i}" ${on ? 'checked' : ''} style="width:16px;height:16px;accent-color:var(--azul)"> ${d}</label>`; }).join('')}</div><small class="muted" style="margin-top:4px;display:block">Desmarc&aacute; los d&iacute;as que no cuentan como laborables.</small></div></div>
     <div class="foot" style="justify-content:flex-start"><button class="btn btn-red" id="rc-guardar">Guardar configuración</button></div></div>`;
  }
  X.show('rh');
}
function colForm(id) {
  const c = id ? RH.colaboradores[id] : { nombre: '', usuario: '', puesto: '', departamento: '', cedula: '', ingreso: X.hoyISO, salario: 0, vacaciones: 0, banco: '', cuenta: '', embargo: 'No', prestamo: 'No' };
  const u = id ? (Object.values(RH.usuarios).find(x => x.colabId === id) || {}) : {};
  // Perfiles actuales del usuario (soporta array nuevo y rol string antiguo)
  const pActuales = Array.isArray(u.perfiles) ? u.perfiles : (u.rol ? [u.rol === 'colaborador' ? 'colab' : u.rol] : ['colab']);
  const esSA = tieneP('superadmin') || X.S.rol === 'superadmin';
  // Perfiles disponibles según quien edita
  const PERFILES = [
    { k: 'colab',    l: 'Colaborador (PRC)',       d: 'Vacaciones, boletas y constancias.' },
    { k: 'rh',       l: 'Administración RRHH',     d: 'Gestión de personal y boletas.' },
    { k: 'supervisor', l: 'Supervisor',             d: 'Aprueba horas extra del equipo.' },
    { k: 'director', l: 'Director Ejecutivo',       d: 'Aprueba vacaciones y configura el sistema.' },
    ...(esSA ? [{ k: 'superadmin', l: 'Super Admin', d: 'Acceso total al sistema.' }] : []),
  ];
  const chks = PERFILES.map(p => `<label class="prf-chk"><input type="checkbox" name="prf" value="${p.k}"${pActuales.includes(p.k) ? ' checked' : ''}${esSupervisor() || esSA ? '' : ' disabled'}> <span><b>${p.l}</b><small>${p.d}</small></span></label>`).join('');
  const f = (k, l, t) => `<div class="field"><label for="cf-${k}">${l}</label><input class="input${t === 'm' ? ' num' : ''}" id="cf-${k}" ${t === 'd' ? 'type="date"' : t === 'm' ? 'inputmode="decimal"' : ''} value="${X.esc(t === 'm' ? X.fmt2(k === 'vacaciones' ? vacSaldo(c) : c[k]) : c[k] || '')}"></div>`;
  X.openSheet(`<h2>${id ? 'Editar colaborador' : 'Nuevo colaborador'}</h2><p class="sub">El usuario es la inicial del nombre y el primer apellido.</p><form id="f-col" data-id="${id || ''}">
   ${f('nombre', 'Nombre completo')}<div class="row2">${f('usuario', 'Usuario')}${f('puesto', 'Puesto')}</div>
   <div class="row2">${f('departamento', 'Departamento')}${f('ingreso', 'Fecha de ingreso', 'd')}</div>
   <div class="row2">${f('cedula', 'Cédula')}${f('salario', 'Salario mensual (₡)', 'm')}</div>
   <div class="row2">${f('vacaciones', 'Días vacaciones disponibles', 'm')}${f('banco', 'Banco')}</div>
   ${f('cuenta', 'Cuenta bancaria')}
   <div class="row2"><div class="field"><label for="cf-embargo">¿Tiene embargo?</label><select class="input" id="cf-embargo"><option${siNo(c.embargo) === 'No' ? ' selected' : ''}>No</option><option${siNo(c.embargo) === 'Sí' ? ' selected' : ''}>Sí</option></select></div>
   <div class="field"><label for="cf-prestamo">¿Rebajo adicional por préstamo?</label><select class="input" id="cf-prestamo"><option${siNo(c.prestamo) === 'No' ? ' selected' : ''}>No</option><option${siNo(c.prestamo) === 'Sí' ? ' selected' : ''}>Sí</option></select></div></div>
   <div class="field"><label for="cf-prestamoBanco">Banco del préstamo</label><input class="input" id="cf-prestamoBanco" value="${X.esc(c.prestamoBanco || '')}" placeholder="Ej. Banco Nacional"></div>
   <div class="row2">${f('rebajoQ', 'Embargo o préstamo por quincena (₡)', 'm')}${f('especie', 'Salario en especie por quincena (₡)', 'm')}</div>
   <div class="row2">${f('creditoISR', 'Créditos de renta por mes (₡)', 'm')}<div class="field"><label>&nbsp;</label><small class="muted">Hijos o cónyuge. Se aplican solos en la nómina.</small></div></div>
   <p class="sub" style="margin:-4px 0 10px">En la boleta siempre aparece si tiene embargo; el préstamo solo aparece cuando es «Sí», con el nombre del banco.</p>
   <div class="field" style="margin-top:4px"><label>Perfiles y accesos</label><div class="prf-chks">${chks}</div></div>
   <div class="foot"><button type="button" class="btn btn-soft" data-close>Cancelar</button><button class="btn btn-red" type="submit">Guardar</button></div></form>`);
}
const sugerirUsuario = n => { const w = X.normal(n).split(' ').filter(Boolean); return w.length ? (w[0][0] + (w.length >= 3 ? w[w.length - 2] : w[1] || '')).replace(/[^a-z]/g, '') : ''; };
async function guardarCol(f) {
  const id0 = f.dataset.id, g = k => $('#cf-' + k).value.trim(), nombre = g('nombre'); let usuario = g('usuario').toLowerCase() || sugerirUsuario(nombre);
  if (!nombre || !g('puesto')) return X.toast('Completá el nombre y el puesto');
  const sal = X.numDe(g('salario')), vac = X.numDe(g('vacaciones')); if (!(sal >= 0) || isNaN(vac)) return X.toast('Revisá el salario y los días de vacaciones');
  const choca = Object.values(RH.usuarios).find(u => X.normal(u.usuario) === X.normal(usuario) && u.colabId !== id0); if (choca) return X.toast('Ese usuario ya existe');
  const id = id0 || 'c-' + X.slug(usuario), c = RH.colaboradores[id] = Object.assign(RH.colaboradores[id] || { id }, { nombre, usuario, puesto: g('puesto'), departamento: g('departamento'), cedula: g('cedula'), ingreso: g('ingreso'), salario: sal, banco: g('banco'), cuenta: g('cuenta'), embargo: g('embargo') === 'Sí' ? 'Sí' : 'No', prestamo: g('prestamo') === 'Sí' ? 'Sí' : 'No', prestamoBanco: g('prestamo') === 'Sí' ? g('prestamoBanco') : '', rebajoQ: r2(X.numDe(g('rebajoQ')) || 0), especie: r2(X.numDe(g('especie')) || 0), creditoISR: r2(X.numDe(g('creditoISR')) || 0) });
  if (!id0) { c.vacaciones = r2(vac); c.vacCorte = c.ingreso || X.hoyISO; } else if (r2(vac) !== r2(vacSaldo(c))) vacFijar(c, vac);
  let u = Object.values(RH.usuarios).find(x => x.colabId === id), nuevo = !u;
  if (!u) { u = { id: 'r-' + X.slug(usuario), colabId: id, clave: X.genClave(), debeCambiar: true, activo: true }; RH.usuarios[u.id] = u; }
  const perfiles = [...document.querySelectorAll('#f-col input[name=prf]:checked')].map(x => x.value);
  if (!perfiles.length) return X.toast('Seleccioná al menos un perfil');
  // Compatibilidad: mantener rol para lógica legacy mientras migra
  const rolLegacy = perfiles.includes('director') ? 'director' : perfiles.includes('supervisor') ? 'supervisor' : 'colaborador';
  Object.assign(u, { usuario, nombre, perfiles, rol: rolLegacy });
  if (await guardarRH({ colabs: [id], usuarios: [u.id] }, (id0 ? 'Editar' : 'Crear') + ' colaborador', f.querySelector('[type=submit]'), 'Colaborador guardado')) { X.closeSheet(); renderRH(); if (nuevo) verClave(u.id); }
}
function verClave(uid) { const u = RH.usuarios[uid]; if (!u) return; X.openSheet(`<h2>Acceso de ${X.esc(u.nombre)}</h2><p class="sub">Entregale estos datos de forma privada.</p><div class="confirm" style="background:var(--surface-2);color:var(--fg)">Usuario: <b>${X.esc(u.usuario)}</b><br>Contraseña inicial: <b>${X.esc(u.clave)}</b></div><div class="foot"><button type="button" class="btn btn-soft" data-close>Cerrar</button></div>`); }
/* ---------- Cuadro de boletas: una fila por colaborador; las boletas salen de estos montos ---------- */
const tiposMes = per => [['Q1', 'Primera quincena'], ['Q2', 'Segunda quincena']].concat(String(per).slice(5, 7) === '12' ? [['AG', 'Aguinaldo']] : []);
const idBol = (per, t) => t === 'AG' ? per.slice(0, 4) + '-AG' : per + '-' + t;
const bolDe = (cid, per, t) => (RH.boletas[cid] || []).find(b => b.id === idBol(per, t));
const netoBol = b => b.lineas.reduce((a, l) => a + (+l.i || 0) - (+l.x || 0), 0);
const PAGO_BQ = {};
/* ---------- Horas extra aprobadas → se pagan en la boleta de su quincena (día 1–15: primera; 16–fin: segunda) ----------
 * Valor hora = salario mensual ÷ 240; sencilla ×1,5 y doble ×2; se rebaja la CCSS sobre ese monto. */
const valorHora = c => (+c.salario || 0) / 240;
const quincenaDe = f => ({ per: String(f).slice(0, 7), t: +String(f).slice(8, 10) <= 15 ? 'Q1' : 'Q2' });
const hxAprobadas = (cid, per, t) => (RH.solicitudes[cid] || []).filter(s => s.tipo === 'horas' && s.estado === 'aprobado' && quincenaDe(s.fecha).per === per && quincenaDe(s.fecha).t === t);
const hxNeto = b => (b.lineas || []).filter(l => l.hx).reduce((a, l) => a + (+l.i || 0) - (+l.x || 0), 0);
const planillaConExtras = b => (b.fuente === 'planilla' || b.fuente === 'nomina') && b.lineas.some(l => !l.hx && /horas extra/i.test(l.d));
function aplicarHoras(cid, b) {
  if (!b || (b.tipo !== 'Q1' && b.tipo !== 'Q2')) return; const c = RH.colaboradores[cid]; b.lineas = b.lineas.filter(l => !l.hx);
  if (planillaConExtras(b)) return; const L = hxAprobadas(cid, b.periodo, b.tipo), vh = valorHora(c), nuevas = [];
  [['s', 1.5, 'sencillas'], ['d', 2, 'dobles']].forEach(([k, f, n]) => { const h = r2(L.filter(s => (s.hx || 's') === k).reduce((a, s) => a + (+s.horas || 0), 0)); if (h) { const v = r2(vh * f); nuevas.push({ d: 'Horas extra ' + n, c: String(h).replace('.', ',') + ' h × ' + FMT(v), i: r2(h * v), x: 0, hx: true }); } });
  if (!nuevas.length) return; const tot = nuevas.reduce((a, l) => a + l.i, 0);
  const pos = b.lineas.findIndex(l => (+l.x || 0) > 0 && !(+l.i)); b.lineas.splice(pos < 0 ? b.lineas.length : pos, 0, ...nuevas);
  b.lineas.push({ d: 'CCSS sobre horas extra ' + String(+RH.config.ccss || 0).replace('.', ',') + ' %', c: '', i: 0, x: r2(tot * (+RH.config.ccss || 0) / 100), hx: true });
}
const sincHoras = cid => (RH.boletas[cid] || []).forEach(b => aplicarHoras(cid, b));
function estadoPagoHx(cid, s) {
  if (s.estado !== 'aprobado') return ''; const q = quincenaDe(s.fecha), b = bolDe(cid, q.per, q.t), nom = (q.t === 'Q1' ? '1.ª' : '2.ª') + ' quincena ' + mesTxt(q.per).toLowerCase();
  return !b ? 'Se paga en la ' + nom : planillaConExtras(b) ? 'Incluida en la planilla de la ' + nom : 'Pagada en la boleta de la ' + nom;
}
function armarBoleta(c, per, t, monto, q1) {
  const b = nuevaBoleta(c, per, t, t === 'AG' ? monto : undefined);
  if (t === 'Q1' || t === 'Q2') { if (!(+c.salario > 0)) b.lineas = [{ d: t === 'Q1' ? 'Salario primera quincena' : 'Salario segunda quincena', c: '', i: r2(monto), x: 0 }];
    else { b.lineas = b.lineas.filter(l => !/redondeo/i.test(l.d)); const dif = r2(monto - netoBol(b)); if (Math.abs(dif) >= 0.01) b.lineas.push(Math.abs(dif) < 1 ? { d: 'Ajuste por redondeo', c: '', i: dif > 0 ? dif : 0, x: dif < 0 ? -dif : 0 } : dif > 0 ? { d: 'Otros ingresos', c: '', i: dif, x: 0 } : { d: 'Otros rebajos', c: '', i: 0, x: -dif }); } }
  return b;
}
function bqMarcar() { const b = $('#bq-save'); if (b) b.disabled = false; tiposMes(perBol).forEach(([t]) => { const c = $(`[data-bqt="${t}"]`); if (c) c.textContent = X.fmt([...document.querySelectorAll(`[data-bq$="|${t}"]`)].reduce((a, i) => a + (X.numDe(i.value) || 0), 0)); }); }
async function bqGuardar(btn) {
  const ids = new Set(), val = {};
  document.querySelectorAll('[data-bq]').forEach(i => { const [cid, t] = i.dataset.bq.split('|'); (val[cid] = val[cid] || {})[t] = i.value.trim() === '' ? null : X.numDe(i.value); });
  for (const cid in val) { const c = RH.colaboradores[cid], l = RH.boletas[cid] = RH.boletas[cid] || [];
    for (const [t] of tiposMes(perBol)) { if (!(t in val[cid])) continue; const v = val[cid][t], b = bolDe(cid, perBol, t), id = idBol(perBol, t);
      if (v == null || isNaN(v) || v <= 0) { if (b) { RH.boletas[cid] = l.filter(x => x.id !== id); ids.add(cid); } continue; }
      const q1 = val[cid].Q1 != null && !isNaN(val[cid].Q1) ? val[cid].Q1 : 0, nb = armarBoleta(c, perBol, t, v, q1), pg = PAGO_BQ[cid + '|' + t];
      if (b) { if (r2(netoBol(b) - hxNeto(b)) === r2(v) && !pg && t !== 'Q2') continue; b.lineas = nb.lineas; if (pg) b.pago = pg; }
      else { if (pg) nb.pago = pg; l.push(nb); }
      ids.add(cid); } }
  if (!ids.size) { btn.disabled = true; return X.toast('No hay cambios'); }
  ids.forEach(sincHoras);
  Object.keys(PAGO_BQ).forEach(k => delete PAGO_BQ[k]);
  if (await guardarRH({ colabs: [...ids] }, 'Boletas ' + perBol, btn, 'Boletas de ' + mesTxt(perBol) + ' guardadas')) renderRH();
}
function bqCalcular() { const ccss = RH.config.ccss / 100, q = RH.config.q1 / 100;
  document.querySelectorAll('[data-bq]').forEach(i => { if (i.value.trim()) return; const [cid, t] = i.dataset.bq.split('|'), c = RH.colaboradores[cid], sal = +c.salario || 0; if (!sal) return;
    const v = netoBol(nuevaBoleta(c, perBol, t)); i.value = X.fmt2(r2(v)); });
  bqMarcar(); X.toast('Se llenaron las celdas vacías. Revisá y tocá «Guardar cambios».'); }
async function leerMontosExcel(file) {
  await X.cargar(['../lib/exceljs.min.js']); const wb = new window.ExcelJS.Workbook(); await wb.xlsx.load(await file.arrayBuffer()); const ws = wb.worksheets[0];
  const val = v => v instanceof Date ? iso(new Date(v.getTime() + v.getTimezoneOffset() * 60000)) : v && typeof v === 'object' ? ('result' in v ? v.result : v.text) : v;
  const head = {}; ws.getRow(1).eachCell((c, i) => { const t = X.normal(String(c.value || '')); head[i] = /usuario/.test(t) ? 'usuario' : /nombre|colaborador/.test(t) ? 'nombre' : /fecha/.test(t) ? 'pago' : /monto|aguinaldo|neto|pago|salario/.test(t) ? 'monto' : null; });
  const tok = s => X.normal(String(s || '')).split(/\s+/).filter(Boolean), cols = Object.values(RH.colaboradores);
  const buscar = o => { if (o.usuario) { const c = cols.find(x => X.normal(x.usuario) === X.normal(o.usuario)); if (c) return c; }
    const a = tok(o.nombre); if (a.length < 2) return null; let best = null, bs = 0;
    cols.forEach(c => { const b = tok(c.nombre), n = a.filter(w => b.some(z => z === w || (w.length > 3 && z.startsWith(w)) || (z.length > 3 && w.startsWith(z)))).length; if (n > bs) { bs = n; best = c; } });
    return bs >= Math.min(3, a.length) ? best : null; };
  const filas = [], falta = [];
  ws.eachRow((row, r) => { if (r === 1) return; const o = {}; row.eachCell((c, i) => { if (head[i]) o[head[i]] = val(c.value); }); const m = X.numDe(String(o.monto ?? ''));
    if (!(m > 0) || (!o.usuario && !o.nombre) || /^total/i.test(X.normal(String(o.nombre || '')))) return; const c = buscar(o); if (!c) { falta.push(o.nombre || o.usuario); return; }
    filas.push({ c, monto: m, pago: o.pago ? String(o.pago).slice(0, 10) : null }); });
  return { filas, falta };
}
/* ---------- Planilla quincenal (Excel con hoja «planilla»): una sola subida genera todas las boletas ---------- */
let PLAN = null;
async function leerPlanilla(file) {
  await X.cargar(['../lib/exceljs.min.js']); const wb = new window.ExcelJS.Workbook(); await wb.xlsx.load(await file.arrayBuffer());
  const N = v => X.normal(String(v == null ? '' : v)).replace(/\s+/g, ' ').trim();
  const val = v => v instanceof Date ? iso(new Date(v.getTime() + v.getTimezoneOffset() * 60000)) : v && typeof v === 'object' ? ('result' in v ? v.result : 'richText' in v ? v.richText.map(t => t.text).join('') : v.text) : v;
  const num = v => { const x = typeof v === 'number' ? v : X.numDe(String(v ?? '')); return isNaN(x) ? 0 : x; };
  const ws = wb.worksheets.find(w => N(w.name) === 'planilla') || wb.worksheets.find(w => /planilla/.test(N(w.name)) && !/bcr/.test(N(w.name)));
  if (!ws) throw new Error('El archivo no tiene la hoja «planilla».');
  let hr = 0, titulo = ''; ws.eachRow((row, r) => { const a = N(val(row.getCell(1).value)), b = N(val(row.getCell(2).value)); if (!titulo && /planilla/.test(a) && /quincena/.test(a)) titulo = a; if (!hr && b === 'cuenta') hr = r; });
  if (!hr) throw new Error('No encontré el encabezado (columna «CUENTA») en la hoja planilla.');
  const ncol = ws.columnCount, H = {};
  for (let c = 1; c <= ncol; c++) H[c] = [hr - 3, hr - 2, hr - 1, hr].map(r => r > 0 ? N(val(ws.getRow(r).getCell(c).value)) : '').join(' ').trim();
  const col = (re, desde) => { for (let c = desde || 1; c <= ncol; c++) if (re.test(H[c])) return c; return 0; };
  const cants = []; for (let c = 1; c <= ncol; c++) if (/(^| )cant\.?($| )/.test(H[c])) cants.push(c);
  const K = { ced: col(/cedula/), ing: col(/ingreso/), dep: col(/depto/), sal: col(/mensual/), hrs: col(/hrs/), imp: col(/importe/), vac: col(/vacaciones/),
    retro: col(/retroactivo/), com: col(/comision/), esp: col(/especie/), inc: col(/incapacidad/), dev: col(/devengado/), ccss: col(/ccss/), ret: col(/retencion/),
    isr: col(/i\.?s\.?r/), pop: col(/popular/), ded: col(/total deducciones|^deducciones| deducciones/, col(/popular/)), pagar: col(/pagar/), cta: 2 };
  if (!K.dev || !K.pagar) throw new Error('No encontré las columnas de total devengado y salario a pagar.');
  const tipo = /segunda|ii quincena/.test(titulo) ? 'Q2' : 'Q1', m = MESES.findIndex(x => titulo.includes(x === 'setiembre' ? 'set' : x)), y = (titulo.match(/(20\d\d)/) || [])[1];
  const mes = m >= 0 && y ? y + '-' + String(m + 1).padStart(2, '0') : null;
  const fm = String(file.name).match(/(\d{2})(\d{2})(20\d{2})/), pago = fm ? `${fm[3]}-${fm[2]}-${fm[1]}` : null;
  const filas = []; ws.eachRow((row, r) => { if (r <= hr) return; const g = c => c ? val(row.getCell(c).value) : null, nombre = String(g(1) || '').trim();
    if (!nombre || /^total/i.test(N(nombre)) || !(num(g(K.pagar)) > 0)) return;
    const f = { nombre, cuenta: String(g(K.cta) || '').replace(/\s+/g, ''), ced: String(g(K.ced) || ''), dep: String(g(K.dep) || '').trim(), sal: num(g(K.sal)), hrs: num(g(K.hrs)), imp: num(g(K.imp)), vac: num(g(K.vac)),
      sc: num(g(cants[0])), sv: num(g(cants[0] + 1)), st: num(g(cants[0] + 2)), dc: num(g(cants[1])), dv: num(g(cants[1] + 1)), dt: num(g(cants[1] + 2)),
      retro: num(g(K.retro)), com: num(g(K.com)), esp: num(g(K.esp)), inc: num(g(K.inc)), dev: num(g(K.dev)), ccss: num(g(K.ccss)), ret: num(g(K.ret)), isr: num(g(K.isr)), pop: num(g(K.pop)), ded: num(g(K.ded)), pagar: num(g(K.pagar)) };
    filas.push(f); });
  // Cruce con la hoja del banco (si existe): IBAN y monto
  const wb2 = wb.worksheets.find(w => /bcr|banco/.test(N(w.name))), banco = {};
  if (wb2) wb2.eachRow((row, r) => { const ib = String(val(row.getCell(1).value) || '').replace(/\s+/g, ''), mo = num(val(row.getCell(6).value)); if (/^cr\d/i.test(ib) && mo > 0) banco[ib.toUpperCase()] = mo; });
  return { filas, tipo, mes, pago, titulo, banco };
}
function lineasPlanilla(f, c) {
  const L = [], h = n => String(r2(n)).replace('.', ','), add = (d, cc, i, x) => { if (r2(i) || r2(x)) L.push({ d, c: cc, i: r2(i || 0), x: r2(x || 0) }); };
  add('Horas trabajadas normales', f.hrs ? h(f.hrs) + ' h × ' + FMT(f.imp / f.hrs) : '', f.imp);
  add('Vacaciones', '', f.vac);
  add('Horas extra sencillas', f.sc ? h(f.sc) + ' h × ' + FMT(f.sv) : '', f.st);
  add('Horas extra dobles', f.dc ? h(f.dc) + ' h × ' + FMT(f.dv) : '', f.dt);
  add('Retroactivo', '', f.retro); add('Comisión', '', f.com); add('Salario en especie', '', f.esp); add('Subsidio por incapacidad', '', f.inc);
  const sumI = L.reduce((a, l) => a + l.i, 0); if (Math.abs(r2(f.dev - sumI)) >= 1) add('Otros devengos', '', f.dev - sumI);
  add('CCSS', f.dev ? String(r2(f.ccss / f.dev * 100)).replace('.', ',') + ' %' : '', 0, f.ccss);
  add('Salario en especie (no se deposita)', '', 0, f.esp);
  add('Préstamo Banco Popular', '', 0, f.pop);
  add('Impuesto sobre la renta (ISR)', '', 0, f.isr);
  add(siNo(c.embargo) === 'Sí' ? 'Embargo (rebajo judicial)' : 'Préstamo bancario', '', 0, f.ret);
  const sumX = L.reduce((a, l) => a + l.x, 0); if (f.ded && Math.abs(r2(f.ded - sumX)) >= 1) add('Otras deducciones', '', 0, f.ded - sumX);
  const neto = L.reduce((a, l) => a + l.i - l.x, 0), dif = r2(f.pagar - neto);
  if (Math.abs(dif) >= 0.01) L.push(dif > 0 ? { d: 'Ajuste por redondeo', c: '', i: dif, x: 0 } : { d: 'Ajuste por redondeo', c: '', i: 0, x: -dif });
  return L;
}
async function subirPlanilla(file) {
  try { PLAN = await leerPlanilla(file); PLAN.archivo = file.name;
    const cols = Object.values(RH.colaboradores), dg = x => String(x || '').replace(/\D/g, ''), tok = s => X.normal(String(s || '')).split(/\s+/).filter(Boolean);
    const buscar = f => { const cd = dg(f.ced); if (cd.length >= 9) { const c = cols.find(x => dg(x.cedula) === cd); if (c) return c; }
      const a = tok(f.nombre); let best = null, bs = 0; cols.forEach(c => { const b = tok(c.nombre), n = a.filter(w => b.some(z => z === w || (w.length > 3 && z.startsWith(w)) || (z.length > 3 && w.startsWith(z)))).length; if (n > bs) { bs = n; best = c; } });
      return bs >= Math.min(3, a.length) ? best : null; };
    PLAN.ok = []; PLAN.fuera = []; PLAN.dif = [];
    PLAN.filas.forEach(f => { const c = buscar(f); if (!c) return PLAN.fuera.push(f.nombre); PLAN.ok.push({ f, c });
      const bm = PLAN.banco[f.cuenta.toUpperCase()]; if (Object.keys(PLAN.banco).length && bm != null && Math.abs(bm - f.pagar) >= 1) PLAN.dif.push(`${f.nombre}: planilla ${FMT(f.pagar)} · banco ${FMT(bm)}`); });
    const per = PLAN.mes || perBol, tot = PLAN.ok.reduce((a, o) => a + o.f.pagar, 0), [y, m] = per.split('-').map(Number);
    const pagoDef = PLAN.pago || (PLAN.tipo === 'Q1' ? per + '-15' : iso(new Date(y, m, 0)));
    X.openSheet(`<h2>Subir planilla</h2><p class="sub">${X.esc(PLAN.titulo.toUpperCase() || PLAN.archivo)}</p>
      <div class="row2"><div class="field"><label for="pl-per">Mes</label><input class="input" type="month" id="pl-per" value="${per}"></div>
      <div class="field"><label for="pl-tipo">Quincena</label><select class="input" id="pl-tipo"><option value="Q1"${PLAN.tipo === 'Q1' ? ' selected' : ''}>Primera quincena</option><option value="Q2"${PLAN.tipo === 'Q2' ? ' selected' : ''}>Segunda quincena</option></select></div></div>
      <div class="field"><label for="pl-pago">Fecha de pago</label><input class="input" type="date" id="pl-pago" value="${pagoDef}"></div>
      <div class="confirm" style="background:var(--surface-2);color:var(--fg)">Se generan <b>${PLAN.ok.length} boletas</b> · total a depositar <b class="nw">${FMT(tot)}</b>.</div>
      ${PLAN.fuera.length ? `<p class="sub" style="margin-top:10px"><b>Se omiten</b> (no están en RH): ${PLAN.fuera.map(X.esc).join(', ')}.</p>` : ''}
      ${PLAN.dif.length ? `<p class="sub" style="margin-top:6px;color:var(--red,#da291c)"><b>No coincide con el archivo del banco:</b><br>${PLAN.dif.map(X.esc).join('<br>')}</p>` : ''}
      <div class="foot"><button type="button" class="btn btn-soft" data-close>Cancelar</button><button type="button" class="btn btn-blue" id="pl-ok">Generar ${PLAN.ok.length} boletas</button></div>`);
  } catch (e) { console.error(e); X.toast(e.message || 'No se pudo leer la planilla.', 6000); }
}
async function confirmarPlanilla(btn) {
  const per = $('#pl-per').value, tipo = $('#pl-tipo').value, pago = $('#pl-pago').value; if (!per || !pago) return X.toast('Completá el mes y la fecha de pago');
  const ids = []; PLAN.ok.forEach(({ f, c }, k) => { const l = RH.boletas[c.id] = RH.boletas[c.id] || [], id = per + '-' + tipo, base = nuevaBoleta(c, per, tipo);
    const b = Object.assign(base, { inicio: tipo === 'Q2' ? per + '-16' : base.inicio, pago, motivo: 'Planilla ' + (tipo === 'Q1' ? 'primera' : 'segunda') + ' quincena de ' + mesTxt(per).toLowerCase(), recibo: per + '-' + tipo + '-' + String(k + 1).padStart(3, '0'),
      sal: f.sal, depto: f.dep, cuenta: f.cuenta, horas: { s: r2(f.sc), d: r2(f.dc) }, embargo: siNo(c.embargo), prestamo: f.ret > 0 && siNo(c.embargo) !== 'Sí' ? 'Sí' : siNo(c.prestamo), prestamoBanco: c.prestamoBanco || '', lineas: lineasPlanilla(f, c), fuente: 'planilla' });
    const i = l.findIndex(x => x.id === id); if (i >= 0) l[i] = b; else l.push(b); aplicarHoras(c.id, b); ids.push(c.id); });
  perBol = per; RH.nominas[idNom(per, tipo)] = Object.assign(RH.nominas[idNom(per, tipo)] || {}, { pago, pub: Date.now(), por: X.S.nombre || '', fuente: 'planilla', archivo: PLAN.archivo });
  if (await guardarRH({ colabs: ids }, 'Planilla ' + per + ' ' + tipo, btn, ids.length + ' boletas generadas')) { X.closeSheet(); renderRH(); }
}
/* ---------- Nómina automática ----------
 * Se calcula sola con el salario, las horas extra aprobadas, las incapacidades aprobadas y los montos fijos de la ficha.
 * RRHH la revisa, ajusta lo variable, la publica (genera las boletas) y descarga el Excel con el formato de la planilla. */
const idNom = (per, t) => per + '-' + t;
const iniQ = (per, t) => per + (t === 'Q1' ? '-01' : '-16');
const finQ = (per, t) => t === 'Q1' ? per + '-15' : iso(new Date(+per.slice(0, 4), +per.slice(5, 7), 0));
let perNom = null, tNom = null, nomSucia = false;
const incapDe = (cid, per, t) => (RH.solicitudes[cid] || []).filter(s => s.tipo === 'incapacidad' && s.estado === 'aprobado' && s.inicio <= finQ(per, t) && s.fin >= iniQ(per, t));
const colsNomina = (per, t) => Object.values(RH.colaboradores).filter(c => +c.salario > 0 && (!c.ingreso || c.ingreso <= finQ(per, t))).sort((a, b) => a.nombre.localeCompare(b.nombre));
function datosQ1(c, per) {
  const b = bolDe(c.id, per, 'Q1');
  if (b) return { dev: r2(b.lineas.reduce((a, l) => a + (/redondeo/i.test(l.d) ? 0 : +l.i || 0), 0)), isr: r2(b.lineas.filter(l => /renta|i\.?s\.?r/i.test(l.d)).reduce((a, l) => a + (+l.x || 0), 0)) };
  const f = filaNomina(c, per, 'Q1'); return { dev: f.dev, isr: f.isr };
}
function filaNomina(c, per, t) {
  const N = (RH.nominas || {})[idNom(per, t)], aj = (N && N.aj && N.aj[c.id]) || {}, v = (k, d) => aj[k] != null && aj[k] !== '' ? +aj[k] : d;
  const sal = +c.salario || 0, L = hxAprobadas(c.id, per, t), hs = k => r2(L.filter(s => (s.hx || 's') === k).reduce((a, s) => a + (+s.horas || 0), 0));
  // Ingreso a mitad de quincena: se paga por día (salario ÷ 30)
  const d0 = t === 'Q1' ? 1 : 16, d1 = t === 'Q1' ? 15 : 30, di = c.ingreso && c.ingreso >= iniQ(per, t) ? +c.ingreso.slice(8, 10) : d0, dias = Math.max(0, Math.min(d1, 30) - Math.min(di, 30) + 1);
  const imp = v('imp', dias >= 15 ? Math.round(sal / 2) : Math.round(sal / 30 * dias)), hrs = dias >= 15 ? 120 : dias * 8;
  const sc = v('sc', hs('s')), dc = v('dc', hs('d')), sv = Math.round(sal / 160), dv = 2 * Math.round(sal / 240), st = Math.round(sc * sv), dt = Math.round(dc * dv);
  const vac = v('vac', 0), retro = 0, com = v('com', 0), esp = v('esp', +c.especie || 0), inc = v('inc', 0);
  const dev = r2(imp + vac + st + dt + retro + com + esp + inc), ccss = Math.round((dev - inc) * (+RH.config.ccss || 0) / 100), cred = +c.creditoISR || 0;
  let isr; if (t === 'Q1') isr = r2(Math.max(isrMes(dev * 2) - cred, 0) / 2); else { const q = datosQ1(c, per); isr = r2(Math.max(Math.max(isrMes(q.dev + dev) - cred, 0) - q.isr, 0)); }
  isr = v('isr', isr); const ret = v('ret', +c.rebajoQ || 0), pop = 0, otras = v('otras', 0), ded = r2(ccss + ret + isr + pop + esp + otras);
  return { nombre: c.nombre, cuenta: String(c.cuenta || '').replace(/\s+/g, ''), ced: c.cedula || '', dep: c.departamento || c.puesto || '', ing: c.ingreso || '', sal, hrs, imp, vac, sc, sv, st, dc, dv, dt, retro, com, esp, inc, dev, ccss, ret, isr, pop, otras, ded, pagar: Math.round(dev - ded), incap: incapDe(c.id, per, t), aj };
}
function estadoNomina(per, t) {
  const N = (RH.nominas || {})[idNom(per, t)], hay = Object.keys(RH.boletas).some(cid => bolDe(cid, per, t));
  if (N && N.pub) return `<span class="pill ok">${N.fuente === 'planilla' ? 'Cargada desde Excel' : 'Publicada'}</span> <small class="muted">${new Date(N.pub).toLocaleDateString('es-CR')}${N.por ? ' · ' + X.esc(N.por) : ''}</small>`;
  return hay ? '<span class="pill warn">Hay boletas generadas antes</span>' : '<span class="pill warn">Borrador automático · sin publicar</span>';
}
// En tiempo real: mientras la pestaña Nómina está abierta se vuelven a leer los datos cada minuto (horas aprobadas, incapacidades, fichas)
let nomTimer = null, nomAct = null;
function vigilarNomina() {
  if (nomTimer) return; nomTimer = setInterval(async () => {
    const v = document.getElementById('nom-per'); if (!v || !v.isConnected) { clearInterval(nomTimer); nomTimer = null; return; }
    if (nomSucia || document.hidden || document.activeElement && document.activeElement.dataset && document.activeElement.dataset.nj) return;
    try { await cargarDatos(); nomAct = new Date(); if (tabRH === 'nomina' && document.getElementById('nom-per')) renderRH(); } catch (_) { }
  }, 60000);
}
function renderNomina(el) {
  vigilarNomina(); if (!nomAct) nomAct = new Date();
  if (!perNom) { const d = +X.hoyISO.slice(8, 10); perNom = X.hoyISO.slice(0, 7); tNom = d <= 15 ? 'Q1' : 'Q2'; }
  const per = perNom, t = tNom, N = (RH.nominas || {})[idNom(per, t)] || {}, cols = colsNomina(per, t), F = cols.map(c => ({ c, f: filaNomina(c, per, t) })), tot = {};
  const K = ['imp', 'st', 'dt', 'com', 'esp', 'inc', 'dev', 'ccss', 'isr', 'ret', 'otras', 'pagar']; F.forEach(({ f }) => K.forEach(k => tot[k] = (tot[k] || 0) + f[k]));
  const inp = (c, k, val, w) => `<input class="input num nm-i" inputmode="decimal" data-nj="${c.id}|${k}" value="${val ? X.fmt2(val) : ''}" placeholder="0" style="width:${w || 96}px">`;
  const pago = N.pago || (t === 'Q1' ? per + '-15' : finQ(per, t));
  el.innerHTML = `<h2 class="pad-x" style="margin:0 0 10px">Nómina</h2><div class="card" style="padding:12px 16px;margin:0 0 14px"><b>Porcentajes para todos los colaboradores · CCSS y renta</b>
     <div style="display:flex;flex-wrap:wrap;gap:14px;align-items:flex-end;margin:10px 0">
       <label class="field" style="margin:0">CCSS (%)<input class="input num" id="nom-ccss" inputmode="decimal" value="${RH.config.ccss}" style="width:90px"></label>
       ${tramos().map(([h, p], i, T) => `<label class="field" style="margin:0">${i === 0 ? 'Exento hasta (₡)' : isFinite(h) ? 'Tramo ' + (i + 1) + ': hasta (₡) y %' : 'Exceso de ' + X.fmt(T[i - 1][0]) + ' (%)'}<span style="display:flex;gap:6px">${isFinite(h) ? `<input class="input num" data-trh="${i}" inputmode="decimal" value="${X.fmt2(h)}" style="width:130px">` : ''}${i ? `<input class="input num" data-trp="${i}" inputmode="decimal" value="${r2(p * 100)}" style="width:64px">` : ''}</span></label>`).join('')}
       <button class="btn btn-blue" id="nom-pct" style="padding:.55rem 1rem">Guardar porcentajes</button></div>
     <small class="muted">Aplican a la nómina en adelante; las boletas ya publicadas no cambian (usá «Volver a publicar» si hace falta).</small></div>
   <div class="tools"><input class="input" type="month" id="nom-per" value="${per}" style="width:auto">
     <select class="input" id="nom-t" style="width:auto"><option value="Q1"${t === 'Q1' ? ' selected' : ''}>Primera quincena</option><option value="Q2"${t === 'Q2' ? ' selected' : ''}>Segunda quincena</option></select>
     <label class="muted" style="display:flex;align-items:center;gap:6px">Pago <input class="input" type="date" id="nom-pago" value="${pago}" style="width:auto"></label>
     <button class="btn btn-blue" id="nom-save" style="padding:.55rem 1rem"${nomSucia ? '' : ' disabled'}>Guardar ajustes</button>
     <button class="btn btn-red" id="nom-pub" style="padding:.55rem 1rem">${N.pub ? 'Volver a publicar' : 'Publicar boletas'}</button>
     <button class="btn btn-soft" id="nom-xls" style="padding:.55rem 1rem">Descargar Excel</button>
     <button class="btn btn-soft" id="pl-imp" style="padding:.55rem 1rem">Subir planilla (corrección)</button><input type="file" id="pl-file" accept=".xlsx" hidden></div>
   <p class="muted pad-x">${estadoNomina(per, t)} · <span class="pill ok">● En vivo</span> <small>actualizado ${nomAct.toLocaleTimeString('es-CR', { hour: '2-digit', minute: '2-digit' })}</small> · ${mesTxt(per)}, ${t === 'Q1' ? 'del 01 al 15' : 'del 16 al fin de mes'}. Se calcula sola con el salario, las horas extra aprobadas y los montos fijos de cada ficha (salario en especie, embargo o préstamo y créditos de renta). Ajustá lo variable, tocá <b>Guardar ajustes</b> y luego <b>Publicar boletas</b> para que cada colaborador las vea. Si algo está mal, <b>Subir planilla</b> reemplaza las boletas con el Excel.</p>
   <div class="tbl-x"><table class="tabla nm-t"><thead><tr><th>Colaborador</th><th style="text-align:right">Ordinario</th><th style="text-align:right">H. sencillas</th><th style="text-align:right">H. dobles</th><th style="text-align:right">Extras</th><th style="text-align:right">Comisión / otros</th><th style="text-align:right">Especie</th><th style="text-align:right">Incapacidad</th><th style="text-align:right">Devengado</th><th style="text-align:right">CCSS</th><th style="text-align:right">Renta</th><th style="text-align:right">Embargo / préstamo</th><th style="text-align:right">Otras ded.</th><th style="text-align:right">Neto</th></tr></thead><tbody>
   ${F.map(({ c, f }) => `<tr><td><b>${X.esc(c.nombre)}</b>${f.incap.length ? `<br><small class="pill warn" title="Incapacidad aprobada en esta quincena">🩺 ${f.incap.map(s => dmy(s.inicio).slice(0, 5) + '–' + dmy(s.fin).slice(0, 5)).join(', ')}</small>` : ''}</td>
     <td class="nw" style="text-align:right">${X.fmt(f.imp)}</td><td>${inp(c, 'sc', f.sc, 70)}</td><td>${inp(c, 'dc', f.dc, 70)}</td><td class="nw" style="text-align:right">${X.fmt(f.st + f.dt)}</td>
     <td>${inp(c, 'com', f.com)}</td><td>${inp(c, 'esp', f.esp)}</td><td>${inp(c, 'inc', f.inc)}</td><td class="nw" style="text-align:right"><b>${X.fmt(f.dev)}</b></td><td class="nw" style="text-align:right">${X.fmt(f.ccss)}</td>
     <td>${inp(c, 'isr', f.isr)}</td><td>${inp(c, 'ret', f.ret)}</td><td>${inp(c, 'otras', f.otras)}</td><td class="nw" style="text-align:right"><b>${X.fmt(f.pagar)}</b></td></tr>`).join('') || '<tr><td colspan="14" class="muted">No hay colaboradores con salario.</td></tr>'}</tbody>
   <tfoot><tr><td style="font-weight:900;padding:10px 12px">Total</td><td class="nw" style="text-align:right;font-weight:900">${X.fmt(tot.imp || 0)}</td><td></td><td></td><td class="nw" style="text-align:right;font-weight:900">${X.fmt((tot.st || 0) + (tot.dt || 0))}</td>${['com', 'esp', 'inc', 'dev', 'ccss', 'isr', 'ret', 'otras', 'pagar'].map(k => `<td class="nw" style="text-align:right;font-weight:900">${X.fmt(tot[k] || 0)}</td>`).join('')}</tr></tfoot></table></div>`;
}
function ajustarNomina(inp) {
  const [cid, k] = inp.dataset.nj.split('|'), id = idNom(perNom, tNom), N = (RH.nominas[id] = RH.nominas[id] || {}), aj = (N.aj = N.aj || {}), a = (aj[cid] = aj[cid] || {}), raw = inp.value.trim();
  if (raw === '') delete a[k]; else { const x = X.numDe(raw); if (isNaN(x)) return X.toast('Revisá el monto'); a[k] = r2(x); }
  nomSucia = true; renderRH();
}
async function guardarNomina(btn) { const id = idNom(perNom, tNom), N = (RH.nominas[id] = RH.nominas[id] || {}); N.pago = $('#nom-pago').value || N.pago;
  if (await guardarRH({ colabs: [] }, 'Ajustes de nómina ' + id, btn, 'Ajustes guardados')) { nomSucia = false; renderRH(); } }
async function publicarNomina(btn) {
  const per = perNom, t = tNom, id = idNom(per, t), N = (RH.nominas[id] = RH.nominas[id] || {}), pago = $('#nom-pago').value; if (!pago) return X.toast('Elegí la fecha de pago');
  const ids = []; colsNomina(per, t).forEach(c => { const f = filaNomina(c, per, t); if (!(f.pagar > 0)) return; const l = RH.boletas[c.id] = RH.boletas[c.id] || [];
    const b = Object.assign(nuevaBoleta(c, per, t), { inicio: iniQ(per, t), fin: finQ(per, t), pago, motivo: 'Planilla ' + (t === 'Q1' ? 'primera' : 'segunda') + ' quincena de ' + mesTxt(per).toLowerCase(), recibo: id + '-' + String(ids.length + 1).padStart(3, '0'),
      sal: f.sal, depto: f.dep, cuenta: f.cuenta, horas: { s: r2(f.sc), d: r2(f.dc) }, embargo: siNo(c.embargo), prestamo: f.ret > 0 && siNo(c.embargo) !== 'Sí' ? 'Sí' : siNo(c.prestamo), prestamoBanco: c.prestamoBanco || '', lineas: lineasPlanilla(f, c), fuente: 'nomina' });
    const i = l.findIndex(x => x.id === b.id); if (i >= 0) l[i] = b; else l.push(b); ids.push(c.id); });
  if (!ids.length) return X.toast('No hay montos para publicar');
  Object.assign(N, { pago, pub: Date.now(), por: X.S.nombre || '', fuente: 'nomina' });
  if (await guardarRH({ colabs: ids }, 'Publicar nómina ' + id, btn, ids.length + ' boletas publicadas')) { nomSucia = false; renderRH(); }
}
// Excel con el mismo formato de la planilla (se puede volver a subir con «Subir planilla»)
async function excelNomina(btn) {
  X.ocupado(btn, true);
  try { await X.cargar(['../lib/exceljs.min.js']); const per = perNom, t = tNom, y = per.slice(0, 4), mes = MESES[+per.slice(5, 7) - 1], pago = $('#nom-pago').value || finQ(per, t);
    const R = colsNomina(per, t).map(c => ({ c, f: filaNomina(c, per, t) })).filter(r => r.f.pagar > 0), Q = t === 'Q1' ? 'PRIMERA' : 'SEGUNDA', tit = `PLANILLA ${Q} QUINCENA DE ${mes.toUpperCase()} ${y}`, emp = (RH.config.empresa || '').toUpperCase();
    const wb = new window.ExcelJS.Workbook(), nf = '#,##0.00', B = { bold: true }, AZ = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF001489' } }, W = { bold: true, color: { argb: 'FFFFFFFF' } };
    const cab = (ws, row) => { row.eachCell(c => { c.fill = AZ; c.font = W; c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }; }); row.height = 30; };
    // Archivo BCR
    const wa = wb.addWorksheet('Archivo BCR '); cab(wa, wa.addRow(['Cuenta IBAN', 'Descripción (Motivo)  opcional', 'N° documento  opcional', 'Identificación  opcional', 'Moneda  Colones =1  Dólares = 2', 'Monto', '#']));
    R.forEach(({ f }, i) => wa.addRow([f.cuenta, tit, f.nombre, f.ced, 1, f.pagar, i + 1])); wa.addRow([]); const ta = wa.addRow(['', '', '', '', 'Total', R.reduce((a, r) => a + r.f.pagar, 0)]); ta.font = B;
    [26, 46, 40, 16, 14, 16, 6].forEach((w, i) => wa.getColumn(i + 1).width = w); wa.getColumn(6).numFmt = nf;
    // COMPROBANTES
    const wc = wb.addWorksheet('COMPROBANTES '); wc.getColumn(1).width = 44; [2, 3, 4].forEach(i => wc.getColumn(i).width = 18);
    R.forEach(({ c, f }, i) => { const L = lineasPlanilla(f, c), ti = L.reduce((a, l) => a + l.i, 0), tx = L.reduce((a, l) => a + l.x, 0);
      wc.addRow([RH.config.empresa]).font = B; wc.addRow(['CÉDULA JURÍDICA: ' + (RH.config.cedulaJuridica || ''), '', '', 'COMPROBANTE DE PAGO']).font = B; wc.addRow(['N.º DE RECIBO: ' + idNom(per, t) + '-' + String(i + 1).padStart(3, '0')]);
      wc.addRow(['NOMBRE: ' + f.nombre, '', 'PUESTO / DEPTO.', f.dep]); wc.addRow(['PERÍODO DE PAGO: ' + tit, '', 'SALARIO MENSUAL', f.sal]); wc.addRow(['CÉDULA: ' + f.ced, '', 'CUENTA', f.cuenta]);
      cab(wc, wc.addRow(['Descripción', 'Cantidad', 'Ingresos', 'Deducciones'])); L.forEach(l => wc.addRow([etiq(l, {}, c), l.c || '', l.i || null, l.x || null]));
      const rt = wc.addRow(['Totales', '', ti, tx]); rt.font = B; const rn = wc.addRow(['NETO A DEPOSITAR', '', '', r2(ti - tx)]); rn.font = B;
      wc.addRow([]); wc.addRow(['Recibí conforme: ______________________']); wc.addRow([]); wc.addRow([]); });
    [3, 4].forEach(i => wc.getColumn(i).numFmt = nf); wc.getColumn(4).numFmt = nf;
    // planilla (mismo formato para volver a subir)
    const wp = wb.addWorksheet('planilla'); wp.addRow([emp]).font = B; wp.addRow([tit]).font = B; wp.addRow([]);
    const H1 = ['', '', '', '', '', '', 'Tiempo Ordinario', '', '', 'Sencillas', '', '', 'Dobles', '', '', '', '', '', '', '', '', '% ' + String(RH.config.ccss).replace('.', ','), '', '', '', '', '', ''];
    const H2 = ['', 'CUENTA', 'Depto.', 'CEDULA', 'FECHA DE INGRESO', 'SALARIO MENSUAL', 'Hrs.', 'IMPORTE', 'VACACIONES', 'Cant.', 'Valor', 'Total', 'Cant.', 'Valor', 'Total', 'TOTAL EXTRAS', 'Retroactivo', 'Comision / otros', 'Salario en Especie', 'SUBSIDIO POR INCAPACIDAD', 'TOTAL DEVENGADO', 'CCSS', 'Retenciones (embargo / préstamo)', 'I.S.R.', 'Otras rebajas', 'Bco Popular', 'Total Deducciones', 'Salario a PAGAR'];
    wp.addRow(H1).font = B; cab(wp, wp.addRow(H2));
    R.forEach(({ f }) => wp.addRow([f.nombre, f.cuenta, f.dep, f.ced, f.ing ? new Date(f.ing + 'T12:00:00') : '', f.sal, f.hrs, f.imp, f.vac || 0, f.sc, f.sv, f.st, f.dc, f.dv, f.dt, f.st + f.dt, f.retro, f.com, f.esp, f.inc, f.dev, f.ccss, f.ret, f.isr, f.otras, f.pop, f.ded, f.pagar]));
    const S = k => R.reduce((a, r) => a + (+r.f[k] || 0), 0);
    const tr = wp.addRow(['TOTALES', '', '', '', '', S('sal'), S('hrs'), S('imp'), S('vac'), S('sc'), '', S('st'), S('dc'), '', S('dt'), S('st') + S('dt'), S('retro'), S('com'), S('esp'), S('inc'), S('dev'), S('ccss'), S('ret'), S('isr'), S('otras'), S('pop'), S('ded'), S('pagar')]); tr.font = B;
    wp.getColumn(1).width = 40; wp.getColumn(2).width = 26; wp.getColumn(3).width = 24; wp.getColumn(5).numFmt = 'dd/mm/yyyy'; wp.getColumn(5).width = 12; for (let i = 6; i <= 28; i++) { if (![7, 10, 13].includes(i)) wp.getColumn(i).numFmt = nf; if (i > 5) wp.getColumn(i).width = 14; }
    // Renta
    const wr = wb.addWorksheet('Renta '); wr.addRow([emp]).font = B; wr.addRow(['IMPUESTO AL SALARIO · ' + tit]).font = B; wr.addRow([]);
    cab(wr, wr.addRow(['Nombre', 'I Quincena', 'II Quincena', 'Total mes', 'Impuesto según tramos', 'Créditos (hijos / cónyuge)', 'ISR del mes', 'Retenido en I quincena', 'ISR de esta quincena']));
    R.forEach(({ c, f }) => { const q = t === 'Q2' ? datosQ1(c, per) : { dev: f.dev, isr: 0 }, tm = t === 'Q2' ? q.dev + f.dev : f.dev * 2, im = isrMes(tm), cr = +c.creditoISR || 0;
      wr.addRow([f.nombre, t === 'Q2' ? q.dev : f.dev, t === 'Q2' ? f.dev : null, tm, im, cr, Math.max(im - cr, 0), t === 'Q2' ? q.isr : null, f.isr]); });
    wr.addRow([]); wr.addRow(['Tramos vigentes (mensuales)']).font = B; tramos().forEach(([h, p], i, T) => wr.addRow([i === 0 ? 'Rentas de hasta' : 'Sobre el exceso de ' + X.fmt2(T[i - 1][0]) + (isFinite(h) ? ' y hasta' : ''), isFinite(h) ? h : null, '', p]));
    wr.getColumn(1).width = 40; for (let i = 2; i <= 9; i++) { wr.getColumn(i).width = 18; wr.getColumn(i).numFmt = nf; }
    // Hojas de detalle
    const hoja = (nom, hd, filas, an) => { const w = wb.addWorksheet(nom); cab(w, w.addRow(hd)); filas.forEach(r => w.addRow(r)); hd.forEach((_, i) => w.getColumn(i + 1).width = (an || [])[i] || 18); return w; };
    hoja('Rebajos ', ['Colaborador', 'Banco', 'Monto préstamo', 'Otras rebajas'], R.filter(r => (r.f.ret && siNo(r.c.embargo) !== 'Sí') || r.f.otras).map(({ c, f }) => [f.nombre, c.prestamoBanco || '', siNo(c.embargo) !== 'Sí' ? f.ret : 0, f.otras]), [40, 22, 18, 18]);
    const hx = []; R.forEach(({ c, f }) => hxAprobadas(c.id, per, t).forEach(s => hx.push([f.nombre, dmy(s.fecha), +s.horas, s.hx === 'd' ? 'Doble' : 'Sencilla', s.motivo || '', s.hx === 'd' ? f.dv : f.sv, Math.round(+s.horas * (s.hx === 'd' ? f.dv : f.sv))])));
    hoja('Extras ', ['Colaborador', 'Fecha', 'Horas', 'Tipo', 'Motivo', 'Valor hora', 'Monto'], hx, [40, 12, 8, 10, 40, 14, 14]);
    hoja('COMISIONES ', ['Colaborador', 'Comisión / otros ingresos'], R.filter(r => r.f.com).map(({ f }) => [f.nombre, f.com]), [40, 22]);
    hoja('Rebajos Judiciales', ['Colaborador', 'Monto embargo'], R.filter(r => r.f.ret && siNo(r.c.embargo) === 'Sí').map(({ f }) => [f.nombre, f.ret]), [40, 18]);
    hoja('Incapacidades', ['Colaborador', 'Desde', 'Hasta', 'Días', 'Boleta CCSS', 'Detalle', 'Subsidio en la planilla'], R.flatMap(({ f }) => f.incap.map(s => [f.nombre, dmy(s.inicio), dmy(s.fin), s.dias, s.boleta || '', s.motivo || '', f.inc])), [40, 12, 12, 8, 16, 36, 18]);
    const [py, pm, pd] = pago.split('-'), nom = `${pd}${pm}${py}_Planilla_${t === 'Q1' ? 'I' : 'II'}_Quincena_de_${mes[0].toUpperCase() + mes.slice(1)}_${y}.xlsx`;
    const blob = new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nom; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); X.toast('Listo: ' + nom);
  } catch (e) { console.error(e); X.toast('No se pudo generar el Excel.'); } finally { X.ocupado(btn, false); }
}
/* ---------- Total del mes: suma de la primera y la segunda quincena (no es un pago adicional) ---------- */
function totalMes(bs, per) {
  const q1 = bs.find(b => b.periodo === per && b.tipo === 'Q1'), q2 = bs.find(b => b.periodo === per && b.tipo === 'Q2'); if (!q1 || !q2) return null;
  const L = [], hr = c => { const m = String(c || '').match(/^([\d.,]+) h × (.+)$/); return m ? { h: +m[1].replace(',', '.'), v: m[2] } : null; };
  [q1, q2].forEach(b => b.lineas.forEach(l => { const k = L.find(x => x.d === l.d && !!(+x.i) === !!(+l.i));
    if (!k) return L.push({ d: l.d, c: l.c || '', i: +l.i || 0, x: +l.x || 0 });
    k.i = r2(k.i + (+l.i || 0)); k.x = r2(k.x + (+l.x || 0)); const a = hr(k.c), z = hr(l.c);
    k.c = a && z && a.v === z.v ? String(r2(a.h + z.h)).replace('.', ',') + ' h × ' + a.v : k.c === (l.c || '') ? k.c : ''; }));
  const rk = l => /redondeo/i.test(l.d) ? 2 : +l.i ? 0 : 1; L.sort((a, b) => rk(a) - rk(b));
  const hs = (b, k) => (b.horas && +b.horas[k]) || 0;
  return { id: per + '-TM', tipo: 'TM', periodo: per, inicio: per + '-01', fin: q2.fin, pago: q2.pago, pagoTxt: dmy(q1.pago) + ' y ' + dmy(q2.pago), motivo: 'Total del mes (suma de ambas quincenas)',
    sal: q2.sal != null ? q2.sal : q1.sal, depto: q2.depto || q1.depto, cuenta: q2.cuenta || q1.cuenta, horas: { s: r2(hs(q1, 's') + hs(q2, 's')), d: r2(hs(q1, 'd') + hs(q2, 'd')) },
    embargo: q2.embargo || q1.embargo, prestamo: q2.prestamo || q1.prestamo, prestamoBanco: q2.prestamoBanco || q1.prestamoBanco, lineas: L,
    nota: 'Este documento no es un pago adicional: es la suma de la primera y la segunda quincena de ' + mesTxt(per).toLowerCase() + '.' };
}
/* ---------- Incapacidades: el colaborador sube el comprobante y RRHH lo aprueba ---------- */
const MAX_ADJ = 8 * 1024 * 1024;
const leerArchivo = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });
async function achicarImagen(f) { // fotos grandes: se reducen a JPEG para que suban rápido
  const url = await leerArchivo(f); if (!/^image\/(png|jpe?g|webp)$/.test(f.type) || f.size < 1.2e6) return { data: url, tipo: f.type };
  const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; }), k = Math.min(1, 2000 / Math.max(img.width, img.height));
  const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  return { data: cv.toDataURL('image/jpeg', .82), tipo: 'image/jpeg' };
}
async function verAdjunto(sid, btn) {
  X.ocupado(btn, true);
  try { const p = await X.A.leer('rh/adj/' + sid + '.json'); if (!p) return X.toast('El archivo todavía no está disponible.');
    const a = await X.A.descifrar(X.S.rh, p), bin = atob(a.data.split(',')[1]), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const seguro = /^(application\/pdf|image\/(png|jpe?g|webp|gif))$/.test(a.tipo), blob = new Blob([u8], { type: seguro ? a.tipo : 'application/octet-stream' }), l = document.createElement('a');
    l.href = URL.createObjectURL(blob); if (seguro) l.target = '_blank'; else l.download = a.nombre || 'incapacidad'; document.body.appendChild(l); l.click(); setTimeout(() => { URL.revokeObjectURL(l.href); l.remove(); }, 60000);
  } catch (e) { console.error(e); X.toast('No se pudo abrir el archivo.'); } finally { X.ocupado(btn, false); }
}
async function bqImportar(file) {
  try { const t = $('#bq-tipo').value, { filas, falta } = await leerMontosExcel(file); let n = 0;
    filas.forEach(({ c, monto, pago }) => { const i = document.querySelector(`[data-bq="${c.id}|${t}"]`); if (!i) return; i.value = X.fmt2(r2(monto)); if (pago) PAGO_BQ[c.id + '|' + t] = pago; n++; });
    bqMarcar(); X.toast(n + ' montos cargados en «' + (tiposMes(perBol).find(x => x[0] === t) || [, t])[1] + '». Revisá y tocá «Guardar cambios».', 6000);
    if (falta.length) X.openSheet(`<h2>Sin colaborador en el sistema</h2><p class="sub">Estas personas del Excel no están registradas en RH, así que no se cargaron. Creálas como colaboradores y volvé a cargar el archivo.</p><ul class="regs">${falta.map(n => `<li><span>${X.esc(n)}</span></li>`).join('')}</ul><div class="foot"><button type="button" class="btn btn-soft" data-close>Cerrar</button></div>`);
  } catch (e) { console.error(e); X.toast('No se pudo leer el Excel.'); }
}
function nuevaBoleta(c, per, tipo, monto, pago) {
  if (tipo === 'AG') { const y = +per.slice(0, 4);
    // Aguinaldo: 1 dic del año anterior al 30 nov; sin rebajo de CCSS
    let m = monto; if (m == null) { const ing = (RH.boletas[c.id] || []).filter(b => b.tipo === 'Q2' && b.fin >= (y - 1) + '-12-01' && b.fin <= y + '-11-30').reduce((a, b) => a + b.lineas.reduce((x, l) => x + (+l.i || 0), 0), 0); m = r2(ing ? ing / 12 : +c.salario || 0); }
    return { id: y + '-AG', periodo: y + '-12', tipo, inicio: (y - 1) + '-12-01', fin: y + '-11-30', pago: pago || y + '-12-20', motivo: 'Aguinaldo ' + y, lineas: [{ d: 'Aguinaldo ' + y, c: '', i: r2(m), x: 0 }] }; }
  // Quincenas: siempre con todos los rebajos (CCSS, renta, embargo o préstamo, especie) y las horas extra aprobadas
  const f = filaNomina(c, per, tipo);
  return { id: per + '-' + tipo, periodo: per, tipo, inicio: iniQ(per, tipo), fin: finQ(per, tipo), pago: pago || (tipo === 'Q1' ? per + '-15' : finQ(per, tipo)), motivo: 'Planilla ' + (tipo === 'Q1' ? 'primera' : 'segunda') + ' quincena de ' + mesTxt(per).toLowerCase(),
    sal: f.sal, depto: f.dep, cuenta: f.cuenta, horas: { s: r2(f.sc), d: r2(f.dc) }, embargo: siNo(c.embargo), prestamo: f.ret > 0 && siNo(c.embargo) !== 'Sí' ? 'Sí' : siNo(c.prestamo), prestamoBanco: c.prestamoBanco || '', lineas: lineasPlanilla(f, c), fuente: 'nomina' };
}
function bolForm(cid, bid) {
  const b = (RH.boletas[cid] || []).find(x => x.id === bid), c = RH.colaboradores[cid];
  const fila = (l, i) => `<div class="otra bl" data-bi="${i}"><input class="input" data-bk="d" value="${X.esc(l.d)}" aria-label="Descripción"><input class="input" data-bk="c" value="${X.esc(l.c || '')}" placeholder="Cant." aria-label="Cantidad"><input class="input num" data-bk="i" value="${+l.i ? X.fmt2(l.i) : ''}" placeholder="Ingreso" aria-label="Ingreso"><input class="input num" data-bk="x" value="${+l.x ? X.fmt2(l.x) : ''}" placeholder="Deducción" aria-label="Deducción"><button type="button" class="x" data-bldel aria-label="Quitar">×</button></div>`;
  X.openSheet(`<h2>Editar boleta</h2><p class="sub">${X.esc(c.nombre)} · ${tipoBol(b)} ${b.periodo}</p><form id="f-bol" data-k="${cid}|${bid}">
   <div class="row2"><div class="field"><label for="bo-i">Fecha inicio</label><input class="input" type="date" id="bo-i" value="${b.inicio}"></div><div class="field"><label for="bo-f">Fecha fin</label><input class="input" type="date" id="bo-f" value="${b.fin}"></div></div>
   <div class="row2"><div class="field"><label for="bo-p">Fecha de pago</label><input class="input" type="date" id="bo-p" value="${b.pago}"></div><div class="field"><label for="bo-m">Motivo</label><input class="input" id="bo-m" value="${X.esc(b.motivo)}"></div></div>
   <div id="bo-l">${b.lineas.map(fila).join('')}</div><button type="button" class="btn btn-soft" id="bo-add" style="padding:.5rem 1rem;margin:6px 0 14px">+ Agregar línea</button>
   <div class="foot"><button type="button" class="btn btn-soft" data-close>Cancelar</button><button class="btn btn-red" type="submit">Guardar</button></div></form>`, true);
  $('#bo-add').onclick = () => $('#bo-l').insertAdjacentHTML('beforeend', fila({ d: '', i: 0, x: 0 }, Date.now()));
}

/* ---------- Mi perfil (colaborador) ---------- */
function renderPerfil() {
  const c = MIA.colaborador;
  const foto = c.foto || '';
  const av = foto ? `<img src="${foto}" id="pf-img" style="width:96px;height:96px;border-radius:50%;object-fit:cover;border:3px solid var(--line);display:block">` : `<span class="av" style="width:96px;height:96px;font-size:2rem;line-height:96px;text-align:center;display:block;background:#da291c">${iniciales(c.nombre)}</span>`;
  const rdis = `background:var(--surface-2);color:var(--muted)`;
  $('#col-cont').innerHTML = `
  <div class="prf-wrap">
    <button class="back-btn" data-rhgo="prc">← Volver al PRC</button>
    <div class="prf-av">
      <div style="position:relative">
        ${av}
        <label for="pf-file" title="Cambiar foto" style="position:absolute;bottom:0;right:0;background:var(--azul);color:#fff;border-radius:50%;width:28px;height:28px;display:flex;align-items:center;justify-content:center;cursor:pointer;border:2px solid #fff">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
        </label>
        <input type="file" id="pf-file" accept="image/*" hidden>
      </div>
      <div class="prf-info"><b>${X.esc(c.nombre)}</b><br><span class="muted">${X.esc(c.puesto)}</span></div>
    </div>
    <form id="f-perfil">
      <div style="display:grid;gap:14px">
        <div class="field"><label>Nombre completo</label><input class="input" value="${X.esc(c.nombre)}" disabled style="${rdis}"><small class="muted" style="font-size:.75rem">Contactá a RH para cambiar tu nombre.</small></div>
        <div class="row2"><div class="field"><label>Usuario</label><input class="input" value="${X.esc(c.usuario)}" disabled style="${rdis}"></div>
        <div class="field"><label>Puesto</label><input class="input" value="${X.esc(c.puesto)}" disabled style="${rdis}"></div></div>
        <hr class="prf-sep">
        <p class="muted" style="font-size:.8125rem">Los campos siguientes son opcionales. Solo vos y la administración pueden verlos.</p>
        <div class="row2">
          <div class="field"><label for="pf-ced">Cédula</label><input class="input" id="pf-ced" inputmode="numeric" placeholder="1-1234-5678" value="${X.esc(c.cedula || '')}"></div>
          <div class="field"><label for="pf-tel">Teléfono</label><input class="input" id="pf-tel" type="tel" inputmode="tel" placeholder="8888-8888" value="${X.esc(c.telefono || '')}"></div>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:10px;padding-top:4px">
          <button type="button" class="btn btn-soft" data-rhgo="prc">Cancelar</button>
          <button type="submit" class="btn btn-red">Guardar cambios</button>
        </div>
      </div>
    </form>
  </div>`;
  X.show('colab');
  // Preview de foto antes de guardar
  $('#pf-file').addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return;
    if (f.size > 2 * 1024 * 1024) return X.toast('La imagen debe pesar menos de 2 MB.');
    const r = new FileReader(); r.onload = ev => {
      const src = ev.target.result;
      const img = $('#pf-img') || $('#col-cont').querySelector('.av');
      if ($('#pf-img')) { $('#pf-img').src = src; } else { const newImg = document.createElement('img'); newImg.id = 'pf-img'; newImg.style.cssText = 'width:96px;height:96px;border-radius:50%;object-fit:cover;border:3px solid var(--line);display:block'; newImg.src = src; img.replaceWith(newImg); }
      $('#pf-file')._pendiente = src;
    }; r.readAsDataURL(f);
  });
}

async function guardarPerfil(btn) {
  const c = MIA.colaborador;
  const cedula = $('#pf-ced').value.trim();
  const telefono = $('#pf-tel').value.trim();
  const fotoNueva = $('#pf-file')._pendiente || null;
  // Actualizar en MIA y en RH si está disponible
  if (cedula) c.cedula = cedula; else delete c.cedula;
  if (telefono) c.telefono = telefono; else delete c.telefono;
  if (fotoNueva) c.foto = fotoNueva;
  // Si el admin está activo, guardar también en RH
  if (typeof RH !== 'undefined' && RH && RH.colaboradores && RH.colaboradores[c.id]) {
    Object.assign(RH.colaboradores[c.id], { cedula: c.cedula, telefono: c.telefono, foto: c.foto });
    await guardarRH({ colabs: [c.id] }, 'Actualizar perfil', btn, 'Perfil guardado');
  } else {
    // Guardar solo el snapshot del colaborador con su propia llave
    X.ocupado(btn, true); X.toast('Guardando…', 60000);
    try {
      const A = X.A;
      const snap = { colaborador: c, boletas: MIA.boletas || [], solicitudes: MIA.solicitudes || [], config: MIA.config };
      await A.guardar({ ['rh/colab/' + X.S.colabId + '.json']: await A.cifrar(X.S.colab, snap) }, 'Actualizar perfil');
      X.toast('Perfil guardado');
    } catch (e) { console.error(e); X.toast('No se pudo guardar. Intentá de nuevo.'); }
    finally { X.ocupado(btn, false); }
  }
  renderPerfil();
}

/* ---------- Excel ---------- */
const COLS = [['nombre', 'Nombre'], ['usuario', 'Usuario'], ['puesto', 'Puesto'], ['departamento', 'Departamento'], ['cedula', 'Cédula'], ['ingreso', 'Fecha de ingreso'], ['salario', 'Salario mensual'], ['vacaciones', 'Días de vacaciones'], ['banco', 'Banco'], ['cuenta', 'Cuenta'], ['embargo', 'Embargo'], ['prestamo', 'Rebajo por préstamo'], ['prestamoBanco', 'Banco del préstamo']];
async function exportar(btn) {
  X.ocupado(btn, true);
  try { await X.cargar(['../lib/exceljs.min.js']); const wb = new window.ExcelJS.Workbook(), ws = wb.addWorksheet('Colaboradores');
    ws.columns = COLS.map(([k, t]) => ({ header: t, key: k, width: k === 'nombre' ? 32 : 18 })); ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }; ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF001489' } };
    Object.values(RH.colaboradores).sort((a, b) => a.nombre.localeCompare(b.nombre)).forEach(c => ws.addRow(Object.assign({}, c, { embargo: siNo(c.embargo), prestamo: siNo(c.prestamo) }))); ws.getColumn('salario').numFmt = '"₡"#,##0.00';
    X.bajar(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'Colaboradores.xlsx'); X.toast('Listo: Colaboradores.xlsx');
  } catch (e) { console.error(e); X.toast('No se pudo generar el Excel.'); } finally { X.ocupado(btn, false); }
}
async function importar(file) {
  try { await X.cargar(['../lib/exceljs.min.js']); const wb = new window.ExcelJS.Workbook(); await wb.xlsx.load(await file.arrayBuffer()); const ws = wb.worksheets[0];
    const head = {}; ws.getRow(1).eachCell((c, i) => { const t = X.normal(String(c.value || '')); const k = COLS.find(([, n]) => X.normal(n) === t); if (k) head[i] = k[0]; });
    const ids = [], uids = [], nuevos = [];
    ws.eachRow((row, r) => { if (r === 1) return; const o = {}; row.eachCell((c, i) => { if (head[i]) { let v = c.value; if (v instanceof Date) v = iso(new Date(v.getTime() + v.getTimezoneOffset() * 60000)); else if (v && typeof v === 'object' && 'result' in v) v = v.result; o[head[i]] = v; } });
      if (!o.nombre) return; o.usuario = String(o.usuario || sugerirUsuario(o.nombre)).toLowerCase(); o.salario = X.numDe(o.salario) || 0; o.vacaciones = X.numDe(o.vacaciones) || 0;
      ['embargo', 'prestamo'].forEach(k => { if (o[k] != null && o[k] !== '') o[k] = /^s/i.test(X.normal(String(o[k]))) ? 'Sí' : 'No'; });
      let c = Object.values(RH.colaboradores).find(x => X.normal(x.usuario) === X.normal(o.usuario)); const id = c ? c.id : 'c-' + X.slug(o.usuario);
      RH.colaboradores[id] = Object.assign(c || { id }, o, { id }); ids.push(id);
      let u = Object.values(RH.usuarios).find(x => x.colabId === id); if (!u) { u = { id: 'r-' + X.slug(o.usuario), colabId: id, usuario: o.usuario, nombre: o.nombre, rol: 'colaborador', clave: X.genClave(), debeCambiar: true, activo: true }; RH.usuarios[u.id] = u; uids.push(u.id); nuevos.push(u); } });
    if (!ids.length) return X.toast('El archivo no trae colaboradores. Usá el formato de «Descargar Excel».');
    if (await guardarRH({ colabs: ids, usuarios: uids }, 'Cargar colaboradores desde Excel', null, ids.length + ' colaboradores actualizados')) { renderRH(); if (nuevos.length) X.openSheet(`<h2>Usuarios nuevos</h2><p class="sub">Entregá estos accesos de forma privada.</p><ul class="regs">${nuevos.map(u => `<li><span>${X.esc(u.nombre)}</span><b>${X.esc(u.usuario)} · ${X.esc(u.clave)}</b></li>`).join('')}</ul><div class="foot"><button type="button" class="btn btn-soft" data-close>Cerrar</button></div>`); }
  } catch (e) { console.error(e); X.toast('No se pudo leer el Excel.'); }
}

/* ---------- Aguinaldos desde Excel: Usuario o Nombre · Monto · Fecha de pago ---------- */
async function importarAguinaldos(file) {
  try { await X.cargar(['../lib/exceljs.min.js']); const wb = new window.ExcelJS.Workbook(); await wb.xlsx.load(await file.arrayBuffer()); const ws = wb.worksheets[0];
    const val = v => v instanceof Date ? iso(new Date(v.getTime() + v.getTimezoneOffset() * 60000)) : v && typeof v === 'object' ? ('result' in v ? v.result : v.text) : v;
    const head = {}; ws.getRow(1).eachCell((c, i) => { const t = X.normal(String(c.value || '')); head[i] = /usuario/.test(t) ? 'usuario' : /nombre|colaborador/.test(t) ? 'nombre' : /fecha/.test(t) ? 'pago' : /monto|aguinaldo/.test(t) ? 'monto' : /a.o$/.test(t) ? 'anio' : null; });
    const tok = s => X.normal(String(s || '')).split(/\s+/).filter(Boolean), cols = Object.values(RH.colaboradores);
    const buscar = o => { if (o.usuario) { const c = cols.find(x => X.normal(x.usuario) === X.normal(o.usuario)); if (c) return c; }
      const a = tok(o.nombre); if (a.length < 2) return null; let best = null, bs = 0;
      cols.forEach(c => { const b = tok(c.nombre), n = a.filter(w => b.some(z => z === w || (w.length > 3 && z.startsWith(w)) || (z.length > 3 && w.startsWith(z)))).length; if (n > bs) { bs = n; best = c; } });
      return bs >= Math.min(3, a.length) ? best : null; };
    const anioDef = ($('#bol-per') && $('#bol-per').value || X.hoyISO).slice(0, 4), ids = [], falta = [];
    ws.eachRow((row, r) => { if (r === 1) return; const o = {}; row.eachCell((c, i) => { if (head[i]) o[head[i]] = val(c.value); }); const m = X.numDe(String(o.monto ?? ''));
      if (!(m > 0) || (!o.usuario && !o.nombre)) return; const c = buscar(o); if (!c) { falta.push(o.nombre || o.usuario); return; }
      const y = String(o.anio || (o.pago ? String(o.pago).slice(0, 4) : anioDef)), b = nuevaBoleta(c, y + '-12', 'AG', m, o.pago ? String(o.pago).slice(0, 10) : null), l = RH.boletas[c.id] = RH.boletas[c.id] || [];
      const i = l.findIndex(x => x.id === b.id); if (i >= 0) l[i] = Object.assign(l[i], { pago: b.pago, lineas: b.lineas }); else l.push(b); ids.push(c.id); });
    if (!ids.length) return X.toast('No encontré aguinaldos en el archivo' + (falta.length ? ': ningún nombre coincide con un colaborador.' : '.'), 6000);
    if (await guardarRH({ colabs: ids }, 'Cargar aguinaldos', null, ids.length + ' boletas de aguinaldo publicadas')) { renderRH();
      if (falta.length) X.openSheet(`<h2>Sin colaborador en el sistema</h2><p class="sub">Estos aguinaldos no se cargaron porque la persona no está registrada en RH. Creala como colaborador y volvé a cargar el archivo.</p><ul class="regs">${falta.map(n => `<li><span>${X.esc(n)}</span></li>`).join('')}</ul><div class="foot"><button type="button" class="btn btn-soft" data-close>Cerrar</button></div>`); }
  } catch (e) { console.error(e); X.toast('No se pudo leer el Excel de aguinaldos.'); }
}

/* ---------- Vacaciones: editar, importar, exportar ---------- */
function vacForm(id) {
  const c = RH.colaboradores[id];
  if (!c) return;
  X.openSheet(`<h2>Vacaciones — ${X.esc(c.nombre)}</h2>
    <p class="sub">${X.esc(c.puesto)}${c.departamento ? ' · ' + X.esc(c.departamento) : ''}</p>
    <form id="f-vac" data-id="${id}">
    <div class="field"><label for="fv-dias">Días disponibles</label>
    <input class="input num" id="fv-dias" inputmode="decimal" step="0.5" min="0" value="${vacSaldo(c)}"></div>
    <div class="field"><label for="fv-obs">Observación (opcional)</label>
    <textarea class="input" id="fv-obs" rows="2" placeholder="Ej. Ajuste manual dic 2026"></textarea></div>
    <div class="foot"><button type="button" class="btn btn-soft" data-close>Cancelar</button>
    <button class="btn btn-red" type="submit">Guardar</button></div></form>`);
}

async function exportarVacInd(btn) {
  X.ocupado(btn, true);
  try {
    await X.cargar(['../lib/exceljs.min.js']);
    const cols = Object.values(RH.colaboradores).sort((a, b) => a.nombre.localeCompare(b.nombre));
    const wb = new window.ExcelJS.Workbook();
    // Una hoja por colaborador
    for (const c of cols) {
      const ws = wb.addWorksheet(c.nombre.slice(0, 31).replace(/[*?:/\\[\]]/g, ''));
      ws.columns = [{ header: 'Campo', key: 'k', width: 28 }, { header: 'Valor', key: 'v', width: 24 }];
      ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
      ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF001489' } };
      const datos = [
        ['Nombre', c.nombre], ['Usuario', c.usuario], ['Puesto', c.puesto],
        ['Departamento', c.departamento || ''], ['Días disponibles', vacSaldo(c)],
        ['Días usados', (RH.solicitudes[c.id] || []).filter(s => s.tipo === 'vacaciones' && s.estado === 'aprobado').reduce((a, s) => a + (s.dias || 0), 0)]
      ];
      datos.forEach(([k, v]) => ws.addRow({ k, v }));
      ws.getColumn('v').numFmt = '0.##';
    }
    X.bajar(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'Vacaciones-por-empleado.xlsx');
    X.toast('Listo: Vacaciones-por-empleado.xlsx');
  } catch (e) { console.error(e); X.toast('No se pudo generar el Excel.'); }
  finally { X.ocupado(btn, false); }
}

async function exportarVacMas(btn) {
  X.ocupado(btn, true);
  try {
    await X.cargar(['../lib/exceljs.min.js']);
    const cols = Object.values(RH.colaboradores).sort((a, b) => a.nombre.localeCompare(b.nombre));
    const wb = new window.ExcelJS.Workbook();
    const ws = wb.addWorksheet('Vacaciones');
    ws.columns = [
      { header: '#', key: 'n', width: 5 }, { header: 'Nombre', key: 'nombre', width: 30 },
      { header: 'Usuario', key: 'usuario', width: 18 }, { header: 'Puesto', key: 'puesto', width: 24 },
      { header: 'Departamento', key: 'departamento', width: 20 },
      { header: 'Días disponibles', key: 'disponibles', width: 16 },
      { header: 'Días usados', key: 'usados', width: 14 }
    ];
    ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF001489' } };
    ws.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };
    cols.forEach((c, i) => {
      const usados = (RH.solicitudes[c.id] || []).filter(s => s.tipo === 'vacaciones' && s.estado === 'aprobado').reduce((a, s) => a + (s.dias || 0), 0);
      ws.addRow({ n: i + 1, nombre: c.nombre, usuario: c.usuario, puesto: c.puesto, departamento: c.departamento || '', disponibles: vacSaldo(c), usados: r2(usados) });
    });
    // Fila de total
    const tr = ws.addRow({ n: '', nombre: 'TOTAL', usuario: '', puesto: '', departamento: '', disponibles: r2(cols.reduce((a, c) => a + vacSaldo(c), 0)), usados: '' });
    tr.font = { bold: true }; tr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEF0F8' } };
    ws.getColumn('disponibles').numFmt = '0.##'; ws.getColumn('usados').numFmt = '0.##';
    X.bajar(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'Vacaciones-masivo.xlsx');
    X.toast('Listo: Vacaciones-masivo.xlsx');
  } catch (e) { console.error(e); X.toast('No se pudo generar el Excel.'); }
  finally { X.ocupado(btn, false); }
}

async function importarVac(file) {
  try {
    await X.cargar(['../lib/exceljs.min.js']);
    const wb = new window.ExcelJS.Workbook(); await wb.xlsx.load(await file.arrayBuffer());
    const ws = wb.worksheets[0]; let colU = -1, colD = -1;
    ws.getRow(1).eachCell((c, i) => { const t = X.normal(String(c.value || '')); if (t === X.normal('Usuario')) colU = i; if (t === X.normal('Días de vacaciones') || t === X.normal('Dias de vacaciones') || t === X.normal('Disponibles') || t === X.normal('Días disponibles')) colD = i; });
    if (colU < 0 || colD < 0) return X.toast('El archivo debe tener columnas "Usuario" y "Días de vacaciones".');
    const actualizados = [], ids = [];
    ws.eachRow((row, r) => {
      if (r === 1) return;
      const usr = X.normal(String(row.getCell(colU).value || '')); let dias = row.getCell(colD).value;
      if (typeof dias === 'object' && dias && 'result' in dias) dias = dias.result;
      dias = X.numDe(dias);
      if (!usr || dias == null || isNaN(dias)) return;
      const col = Object.values(RH.colaboradores).find(c => X.normal(c.usuario) === usr);
      if (!col) return;
      vacFijar(col, dias); ids.push(col.id); actualizados.push(col.nombre);
    });
    if (!ids.length) return X.toast('No se encontraron colaboradores que coincidan.');
    if (await guardarRH({ colabs: ids }, 'Cargar saldos de vacaciones', null, actualizados.length + ' saldos actualizados')) renderRH();
  } catch (e) { console.error(e); X.toast('No se pudo leer el Excel.'); }
}

/* ---------- Selección de fechas en el calendario ---------- */
const diaDe = e => { const t = document.elementFromPoint(e.clientX, e.clientY); return t && t.closest && t.closest('#to-cal [data-dia]'); };
function pintarSel() { $$('#to-cal [data-dia]').forEach(x => { const s = x.dataset.dia; x.classList.toggle('sel', !!sel && s >= sel.a && s <= (sel.b || sel.a)); }); }
document.addEventListener('pointerdown', e => { const d = e.target.closest && e.target.closest('#to-cal [data-dia]'); if (!d || !X || d.dataset.dia < minVac()) return;
  e.preventDefault(); arrastre = true; const a0 = d.dataset.dia; sel = { a: a0, b: null, ini0: () => a0 }; pintarSel(); });
document.addEventListener('pointermove', e => { if (!arrastre) return; const d = diaDe(e); if (!d) return; const s = d.dataset.dia;
  sel.b = s >= sel.ini0() ? s : null; if (s < sel.ini0()) { sel.a = s; sel.b = sel.ini0(); } pintarSel(); });
document.addEventListener('pointerup', () => { if (!arrastre) return; arrastre = false;
  if (!sel.b || sel.b === sel.a) { pintarSel(); X.toast('Arrastrá hasta la fecha final, o tocá la fecha final.'); sel.esperando = true; return; }
  formAusencia(sel.a, sel.b); });
document.addEventListener('click', e => { const d = e.target.closest && e.target.closest('#to-cal [data-dia]'); if (!d || !sel || !sel.esperando || arrastre) return;
  const s = d.dataset.dia; if (s < minVac()) return X.toast('Las vacaciones deben solicitarse con al menos 8 días de anticipación.'); if (s === sel.a) return X.toast('La fecha de finalización no puede ser igual a la de inicio.'); const a = s < sel.a ? s : sel.a, b = s < sel.a ? sel.a : s; sel = { a, b }; pintarSel(); formAusencia(a, b); });

/* ---------- Eventos ---------- */
document.addEventListener('click', async e => {
  const t = e.target.closest('button'); if (!t || !X) return; const d = t.dataset;
  if (d.rhgo) { const [v, sub] = d.rhgo.split(':');
    if (v === 'prc') { await misPendientes(); renderPRC(); }
    if (v === 'prc-flow') { // desde el selector de perfil → apps de colaborador
      const c = MIA.colaborador, apps = [];
      apps.push({ go: 'prc', t: 'People Resource Center', d: 'Vacaciones, boletas de pago y constancias.', ico: 'prc' });
      apps.push({ go: 'perfil', t: 'Mi perfil', d: 'Tu información personal y foto de perfil.', ico: 'usr' });
      apps.push({ go: 'hub', t: 'The Hub 2030', d: 'Intranet: políticas, recursos y noticias del Club.', ico: 'hub' });
      $('#col-hola').textContent = 'Hola, ' + c.nombre.split(' ')[0];
      $('#col-sub').textContent = c.puesto;
      const icoApp = ico => { if (ico === 'prc') return document.querySelector('.prc-ico').outerHTML + '<small>PEOPLE RESOURCE CENTER</small>'; if (ico === 'hub') return '<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><circle cx="4.5" cy="5" r="2"/><circle cx="19.5" cy="5" r="2"/><circle cx="4.5" cy="19" r="2"/><circle cx="19.5" cy="19" r="2"/><path d="M6 6.4 9.8 10M18 6.4 14.2 10M6 17.6 9.8 14M18 17.6 14.2 14"/></svg>'; if (ico === 'usr') { const foto = MIA.colaborador.foto; return foto ? `<img src="${foto}" style="width:56px;height:56px;border-radius:50%;object-fit:cover;border:2px solid var(--line)">` : '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>'; } return ''; };
      $('#col-cont').innerHTML = `<div style="margin-bottom:4px"><button class="back-btn" data-rhgo="inicio">← Cambiar perfil</button></div><div class="apps" id="col-apps"></div>`;
      $('#col-apps').innerHTML = apps.map(a => `<button class="app" data-rhgo="${a.go}"><span class="app-ico ${a.ico}">${icoApp(a.ico)}</span><span class="app-t">${a.t}</span><span class="app-d">${a.d}</span></button>`).join('');
      X.show('colab');
    }
    if (v === 'inicio') renderInicio();
    if (v === 'timeoff') { await misPendientes(); renderTimeOff(); }
    if (v === 'payroll') { tabPay = sub || 'boletas'; await misPendientes(); renderPayroll(); }
    if (v === 'rh') { tabRH = sub || (d.rhgo === 'rh' && MIA && !e.target.closest('#col-apps') ? 'solicitudes' : 'colaboradores'); renderRH(); }
    if (v === 'planilla') { tabRH = 'nomina'; renderRH(); }
    if (v === 'perfil') renderPerfil();
    if (v === 'hub') window.location.href = '../the-hub/';
  }
  if (d.pay) { tabPay = d.pay; renderPayroll(); }
  if (d.rhtab) { tabRH = d.rhtab; renderRH(); }
  if (t.id === 'to-prev') { mesVista.setMonth(mesVista.getMonth() - 1); renderTimeOff(); }
  if (t.id === 'to-next') { mesVista.setMonth(mesVista.getMonth() + 1); renderTimeOff(); }
  if (t.id === 'to-crear') formAusencia();
  if (d.verbol) { const b = MIA.boletas.find(x => x.id === d.verbol) || (/-TM$/.test(d.verbol) && totalMes(MIA.boletas, d.verbol.slice(0, 7))); visor(await pdfBoleta(MIA.colaborador, b, MIA.config), previaBoleta(MIA.colaborador, b, MIA.config)); }
  if (t.id === 'ca-ver') { X.ocupado(t, true); try { const t0 = $('#ca-t').value, d0 = $('#ca-d').value.trim(); visor(await pdfCarta(MIA.colaborador, t0, d0, MIA.config, MIA.boletas), previaCarta(MIA.colaborador, t0, d0, MIA.config, MIA.boletas)); } finally { X.ocupado(t, false); } }
  if (t.id === 'rh-new') colForm(null);
  if (d.edcol) colForm(d.edcol);
  if (d.edvac) vacForm(d.edvac);
  if (t.id === 'vac-imp') $('#vac-file').click();
  if (t.id === 'vac-exp-ind') exportarVacInd(t);
  if (t.id === 'vac-exp-mas') exportarVacMas(t);
  if (d.clvcol) verClave(d.clvcol);
  if (t.id === 'rh-exp') exportar(t);
  if (t.id === 'rh-imp') $('#rh-file').click();
  if (t.id === 'bq-imp') $('#bq-file').click();
  if (t.id === 'pl-imp') $('#pl-file').click();
  if (t.id === 'nom-save') guardarNomina(t);
  if (t.id === 'nom-pct') { const cc = X.numDe($('#nom-ccss').value); if (!(cc > 0 && cc < 30)) return X.toast('Revisá el porcentaje de CCSS');
    const T = tramos().map(([h, p], i) => { const hi = $(`[data-trh="${i}"]`), pi = $(`[data-trp="${i}"]`); return [hi ? X.numDe(hi.value) : null, pi ? X.numDe(pi.value) / 100 : p]; });
    if (T.some(([h, p], i) => (h != null && !(h > 0)) || isNaN(p) || p < 0 || p > 1 || (i && h != null && h <= T[i - 1][0]))) return X.toast('Revisá los tramos: cada límite debe ser mayor que el anterior');
    RH.config.ccss = r2(cc); RH.config.tramos = T; if (await guardarRH({ colabs: 'todos' }, 'Porcentajes de CCSS y renta', t, 'Porcentajes guardados')) renderRH(); }
  if (t.id === 'nom-pub') publicarNomina(t);
  if (t.id === 'nom-xls') excelNomina(t);
  if (d.adj) verAdjunto(d.adj, t);
  if (t.id === 'pl-ok') confirmarPlanilla(t);
  if (t.id === 'bq-calc') bqCalcular();
  if (t.id === 'bq-nom') { try { await X.cargar(['../lib/exceljs.min.js']); const wb = new window.ExcelJS.Workbook(), ws = wb.addWorksheet('Nómina ' + perBol), T = tiposMes(perBol);
      ws.columns = [{ header: 'Colaborador', key: 'n', width: 36 }, { header: 'Cédula', key: 'ced', width: 15 }, { header: 'Salario mensual', key: 'sal', width: 16 }]
        .concat(T.map(([t, n]) => ({ header: n + ' (neto)', key: t, width: 18 })), [{ header: 'Horas extra sencillas (h)', key: 'hs', width: 14 }, { header: 'Horas extra dobles (h)', key: 'hd', width: 14 }, { header: 'Monto horas extra', key: 'mx', width: 16 }, { header: 'Total neto del mes', key: 'tot', width: 18 }]);
      ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }; ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF001489' } }; ws.getRow(1).alignment = { wrapText: true, vertical: 'middle' };
      Object.values(RH.colaboradores).sort((a, b) => a.nombre.localeCompare(b.nombre)).forEach(c => { const r = { n: c.nombre, ced: c.cedula || '', sal: +c.salario || 0, hs: 0, hd: 0, mx: 0, tot: 0 };
        T.forEach(([t]) => { const b = bolDe(c.id, perBol, t); r[t] = b ? r2(netoBol(b)) : null; r.tot += r[t] || 0; if (b && t !== 'AG') r.mx += b.lineas.filter(l => l.hx && l.i).reduce((a, l) => a + l.i, 0); });
        ['Q1', 'Q2'].forEach(t => hxAprobadas(c.id, perBol, t).forEach(x => { r[(x.hx === 'd' ? 'hd' : 'hs')] += +x.horas || 0; }));
        r.tot = r2(r.tot); r.mx = r2(r.mx); ws.addRow(r); });
      ws.eachRow((row, i) => { if (i > 1) ['sal', ...T.map(x => x[0]), 'mx', 'tot'].forEach(k => { row.getCell(k).numFmt = '"₡"#,##0.00'; }); });
      X.bajar(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'Nomina_' + perBol + '.xlsx'); } catch (e) { console.error(e); X.toast('No se pudo generar la nómina.'); } }
  if (t.id === 'bq-save') bqGuardar(t);
  if (t.id === 'bq-del') { const n = Object.values(RH.boletas).reduce((a, l) => a + (l || []).filter(b => b.periodo === perBol).length, 0);
    if (!n) return X.toast('No hay boletas en ' + mesTxt(perBol));
    X.openSheet(`<h2>Borrar boletas de ${mesTxt(perBol)}</h2><p class="sub">Se borran las ${n} boletas de este mes${perBol.slice(5, 7) === '12' ? ', incluido el aguinaldo,' : ''} de todos los colaboradores. Los demás meses no se tocan. No se puede deshacer.</p><div class="foot"><button type="button" class="btn btn-soft" data-close>Cancelar</button><button type="button" class="btn btn-red" id="bq-del-ok">Sí, borrar ${n} boletas</button></div>`); }
  if (t.id === 'bq-del-ok') { const ids = []; Object.keys(RH.boletas).forEach(cid => { const l = RH.boletas[cid] || [], q = l.filter(b => b.periodo !== perBol); if (q.length !== l.length) { RH.boletas[cid] = q; ids.push(cid); } });
    if (await guardarRH({ colabs: ids }, 'Borrar boletas ' + perBol, t, 'Boletas de ' + mesTxt(perBol) + ' borradas')) { X.closeSheet(); renderRH(); } }
  if (d.genbol) { const per = $('#bol-per').value; if (!per) return X.toast('Elegí el mes'); if (d.genbol === 'AG' && per.slice(5, 7) !== '12') return X.toast('El aguinaldo solo se registra en diciembre'); let n = 0;
    Object.values(RH.colaboradores).forEach(c => { const l = RH.boletas[c.id] = RH.boletas[c.id] || []; const bid = d.genbol === 'AG' ? per.slice(0, 4) + '-AG' : per + '-' + d.genbol; if (!l.some(b => b.id === bid)) { const nb = nuevaBoleta(c, per, d.genbol); l.push(nb); aplicarHoras(c.id, nb); n++; } });
    if (!n) return X.toast('Ya existen esas boletas para el mes. Editalas desde la lista.');
    if (await guardarRH({ colabs: 'todos' }, 'Generar boletas ' + per, t, n + ' boletas publicadas')) renderRH(); }
  if (d.verbolrh) { const [cid, bid] = d.verbolrh.split('|'); const bb = RH.boletas[cid].find(b => b.id === bid); visor(await pdfBoleta(RH.colaboradores[cid], bb, RH.config), previaBoleta(RH.colaboradores[cid], bb, RH.config)); }
  if (d.edbol) { const [cid, bid] = d.edbol.split('|'); bolForm(cid, bid); }
  if (d.delbol) { const [cid, bid] = d.delbol.split('|'); RH.boletas[cid] = RH.boletas[cid].filter(b => b.id !== bid); if (await guardarRH({ colabs: [cid] }, 'Quitar boleta', t, 'Boleta quitada')) renderRH(); }
  if (d.bldel !== undefined) t.closest('.bl').remove();
  if (t.id === 'hx-nuevo') { const cols = Object.values(RH.colaboradores).sort((a, b) => a.nombre.localeCompare(b.nombre)), fc = $('#hx-col').value;
    X.openSheet(`<h2>Registrar horas extra</h2><p class="sub">Queda pendiente hasta que un supervisor o administrador la apruebe.</p><form id="f-hxadm">
      <div class="field"><label for="hxa-c">Colaborador</label><select class="input" id="hxa-c" required>${cols.map(c => `<option value="${c.id}"${c.id === fc ? ' selected' : ''}>${X.esc(c.nombre)}</option>`).join('')}</select></div>
      <div class="row2"><div class="field"><label for="hxa-f">Día</label><input class="input" type="date" id="hxa-f" value="${X.hoyISO}" required></div><div class="field"><label for="hxa-h">Cantidad de horas</label><input class="input num" id="hxa-h" inputmode="decimal" placeholder="Ej. 2.5" required></div></div>
      <div class="field"><label for="hxa-t">Tipo de hora</label><select class="input" id="hxa-t"><option value="s">Sencilla (×1,5)</option><option value="d">Doble (×2)</option></select></div>
      <div class="field"><label for="hxa-m">Motivo</label><input class="input" id="hxa-m" placeholder="Ej. Montaje del evento de la Teletón" required></div>
      <div class="foot"><button type="button" class="btn btn-soft" data-close>Cancelar</button><button class="btn btn-blue" type="submit">Registrar</button></div></form>`); }
  if (d.hxed) { const [cid, sid] = d.hxed.split('|'), s = (RH.solicitudes[cid] || []).find(x => x.id === sid); if (!s) return;
    X.openSheet(`<h2>Editar horas extra</h2><p class="sub">${X.esc(RH.colaboradores[cid].nombre)}</p><form id="f-hxed" data-k="${cid}|${sid}">
      <div class="row2"><div class="field"><label for="hxe-f">Día</label><input class="input" type="date" id="hxe-f" value="${s.fecha}" required></div><div class="field"><label for="hxe-h">Cantidad de horas</label><input class="input num" id="hxe-h" inputmode="decimal" value="${s.horas}" required></div></div>
      <div class="row2"><div class="field"><label for="hxe-t">Tipo de hora</label><select class="input" id="hxe-t"><option value="s"${s.hx !== 'd' ? ' selected' : ''}>Sencilla (×1,5)</option><option value="d"${s.hx === 'd' ? ' selected' : ''}>Doble (×2)</option></select></div>
      <div class="field"><label for="hxe-e">Estado</label><select class="input" id="hxe-e">${['pendiente', 'aprobado', 'rechazado'].map(e => `<option${s.estado === e ? ' selected' : ''}>${e}</option>`).join('')}</select></div></div>
      <div class="field"><label for="hxe-m">Motivo</label><input class="input" id="hxe-m" value="${X.esc(s.motivo || '')}" required></div>
      <div class="foot"><button type="button" class="btn btn-soft" data-close>Cancelar</button><button class="btn btn-blue" type="submit">Guardar</button></div></form>`); }
  if (d.hxdel) { const [cid, sid] = d.hxdel.split('|'); RH.solicitudes[cid] = (RH.solicitudes[cid] || []).filter(x => x.id !== sid); sincHoras(cid); if (await guardarRH({ colabs: [cid] }, 'Quitar horas extra', t, 'Registro quitado')) renderRH(); }
  if (t.id === 'hx-xls') { try { await X.cargar(['../lib/exceljs.min.js']); const wb = new window.ExcelJS.Workbook(), ws = wb.addWorksheet('Horas extra ' + perBol);
      ws.columns = [{ header: 'Día', key: 'f', width: 12 }, { header: 'Colaborador', key: 'n', width: 36 }, { header: 'Horas', key: 'h', width: 9 }, { header: 'Motivo', key: 'm', width: 48 }, { header: 'Estado', key: 'e', width: 12 }, { header: 'Registró', key: 'r', width: 16 }];
      ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }; ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF001489' } };
      Object.values(RH.colaboradores).forEach(c => (RH.solicitudes[c.id] || []).filter(s => s.tipo === 'horas' && String(s.fecha).slice(0, 7) === perBol).sort((a, b) => a.fecha.localeCompare(b.fecha)).forEach(s => ws.addRow({ f: dmy(s.fecha), n: c.nombre, h: +s.horas, m: s.motivo || '', e: s.estado, r: s.porAdmin ? 'Administración' : 'Colaborador' })));
      X.bajar(new Blob([await wb.xlsx.writeBuffer()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'Horas_extra_' + perBol + '.xlsx'); } catch (e) { console.error(e); X.toast('No se pudo generar el Excel.'); } }
  if (d.res) { const [cid, sid, est] = d.res.split('|'), s = RH.solicitudes[cid].find(x => x.id === sid), c = RH.colaboradores[cid];
    if (est === 'aprobado' && s.tipo === 'vacaciones') { if (s.dias > vacSaldo(c)) return X.toast('No le alcanza el saldo de vacaciones'); vacRestar(c, s.dias); }
    Object.assign(s, { estado: est, resuelto: new Date().toISOString(), resolvio: X.S.uid || X.S.id }); if (s.tipo === 'horas') sincHoras(cid);
    if (await guardarRH({ colabs: [cid] }, 'Resolver solicitud', t, est === 'aprobado' ? 'Solicitud aprobada' : 'Solicitud rechazada')) renderRH(); }
  if (t.id === 'rc-guardar') { const c = RH.config; c.empresa = $('#rc-emp').value.trim(); c.cedulaJuridica = $('#rc-ced').value.trim(); c.ciudad = $('#rc-ciu').value.trim(); c.firmante = $('#rc-fir').value.trim(); c.contacto = $('#rc-con').value.trim();
    c.ccss = X.numDe($('#rc-ccss').value) || 0; { const vm = X.numDe($('#rc-vm').value); if (vm >= 0) c.vacMes = vm; } c.q1 = X.numDe($('#rc-q1').value) || 0; c.q2 = r2(100 - c.q1);
    c.feriados = $('#rc-fer').value.split('\n').map(l => l.trim()).filter(l => /^\d{4}-\d{2}-\d{2}\s+\S/.test(l)).map(l => ({ fecha: l.slice(0, 10), nombre: l.slice(10).trim() })).sort((a, b) => a.fecha.localeCompare(b.fecha));
    // Días no laborables: los que NO están marcados (0=dom,1=lun,...,6=sáb)
    c.diasNoLab = [0,1,2,3,4,5,6].map(i => { const idx = i === 0 ? 6 : i - 1; return !$('#rc-dia-' + idx).checked ? i : null; }).filter(x => x !== null);
    if (await guardarRH({ colabs: 'todos' }, 'Configuración de RH', t, 'Configuración guardada')) renderRH(); }
});
document.addEventListener('input', e => { if (X && e.target.matches && e.target.matches('[data-bq]')) bqMarcar(); });
document.addEventListener('change', e => { if (!X) return; const t = e.target;
  if (t.id === 'aus-i' || t.id === 'aus-f') { if (t.id === 'aus-i' && !$('#aus-f').value) $('#aus-f').value = t.value; calcAus(); }
  if (t.id === 'bol-per') { perBol = t.value; renderRH(); }
  if ((t.id === 'nom-per' && t.value) || t.id === 'nom-t') { if (nomSucia) X.toast('Ajustes sin guardar de la quincena anterior: quedan en memoria hasta que guardés.', 5000); if (t.id === 'nom-per') perNom = t.value; else tNom = t.value; renderRH(); }
  if (t.dataset && t.dataset.nj) ajustarNomina(t);
  if (t.id === 'nom-pago') nomSucia = true, $('#nom-save') && ($('#nom-save').disabled = false);
  if (t.id === 'rh-file' && t.files[0]) { importar(t.files[0]); t.value = ''; }
  if (t.id === 'hx-per' && t.value) { perBol = t.value; renderRH(); }
  if (t.id === 'hx-col') renderRH();
  if (t.id === 'bq-file' && t.files[0]) { bqImportar(t.files[0]); t.value = ''; }
  if (t.id === 'pl-file' && t.files[0]) { subirPlanilla(t.files[0]); t.value = ''; }
  if (t.id === 'vac-file' && t.files[0]) { importarVac(t.files[0]); t.value = ''; }
  if (t.id === 'cf-nombre' && !$('#cf-usuario').value) $('#cf-usuario').value = sugerirUsuario(t.value);
});
document.addEventListener('submit', async e => { if (!X) return; const f = e.target;
  if (f.id === 'f-aus') { e.preventDefault(); const a = calcAus(); if (!a) return; const btn = f.querySelector('[type=submit]'); X.ocupado(btn, true);
    try { const s = await enviarSolicitud('vacaciones', Object.assign(a, { comentario: $('#aus-c').value.trim() })); if (s) { pendientesMias.push(s); X.closeSheet(); X.toast('Solicitud enviada a la Dirección Ejecutiva'); renderTimeOff(); } } catch (er) { console.error(er); X.toast('No se pudo enviar la solicitud.'); } finally { X.ocupado(btn, false); } }
  if (f.id === 'f-hxed') { e.preventDefault(); const [cid, sid] = f.dataset.k.split('|'), s = (RH.solicitudes[cid] || []).find(x => x.id === sid), h = X.numDe($('#hxe-h').value), m = $('#hxe-m').value.trim(), fe = $('#hxe-f').value;
    if (!s || !(h > 0) || h > 24 || !m || !fe) return X.toast('Completá el día, las horas (entre 0 y 24) y el motivo');
    const est = $('#hxe-e').value; Object.assign(s, { fecha: fe, horas: r2(h), hx: $('#hxe-t').value === 'd' ? 'd' : 's', motivo: m, editado: new Date().toISOString(), edito: X.S.uid || X.S.id });
    if (est !== s.estado) Object.assign(s, { estado: est, resuelto: new Date().toISOString(), resolvio: X.S.uid || X.S.id }); sincHoras(cid);
    if (await guardarRH({ colabs: [cid] }, 'Editar horas extra', f.querySelector('[type=submit]'), 'Registro actualizado')) { X.closeSheet(); renderRH(); } return; }
  if (f.id === 'f-hxadm') { e.preventDefault(); const cid = $('#hxa-c').value, h = X.numDe($('#hxa-h').value), m = $('#hxa-m').value.trim(), fe = $('#hxa-f').value;
    if (!cid || !(h > 0) || h > 24 || !m || !fe) return X.toast('Completá el día, las horas (entre 0 y 24) y el motivo');
    const l = RH.solicitudes[cid] = RH.solicitudes[cid] || []; l.push({ id: Date.now().toString(36) + X.A.b64(X.A.azar(3)).replace(/[^a-z0-9]/gi, ''), tipo: 'horas', estado: 'pendiente', creado: new Date().toISOString(), fecha: fe, horas: r2(h), hx: $('#hxa-t').value === 'd' ? 'd' : 's', motivo: m, porAdmin: X.S.uid || X.S.id });
    perBol = fe.slice(0, 7); if (await guardarRH({ colabs: [cid] }, 'Registrar horas extra', f.querySelector('[type=submit]'), 'Horas registradas · pendientes de aprobación')) { X.closeSheet(); renderRH(); } return; }
  if (f.id === 'f-horas') { e.preventDefault(); const h = X.numDe($('#hx-h').value), m = $('#hx-m').value.trim(), fe = $('#hx-f').value; if (!(h > 0) || !m || !fe) return X.toast('Completá la fecha, las horas y el motivo');
    try { const s = await enviarSolicitud('horas', { fecha: fe, horas: h, hx: $('#hx-t').value === 'd' ? 'd' : 's', motivo: m }); if (s) { pendientesMias.push(s); X.toast('Solicitud de horas extra enviada'); renderPayroll(); } } catch (er) { console.error(er); X.toast('No se pudo enviar la solicitud.'); } }
  if (f.id === 'f-inc') { e.preventDefault(); const a = $('#in-i').value, b = $('#in-f').value, fi = $('#in-a').files[0];
    if (!a || !b || b < a) return X.toast('Revisá las fechas'); if (!fi) return X.toast('Adjuntá el comprobante'); if (fi.size > MAX_ADJ) return X.toast('El archivo pesa más de 8 MB');
    const btn = f.querySelector('[type=submit]'); X.ocupado(btn, true);
    try { const { data, tipo } = await achicarImagen(fi), dias = Math.round((fecha(b) - fecha(a)) / 864e5) + 1;
      const s = await enviarSolicitud('incapacidad', { inicio: a, fin: b, dias, boleta: $('#in-b').value.trim(), motivo: $('#in-m').value.trim(), adj: { nombre: fi.name, tipo: tipo || fi.type || '', tam: fi.size } }, { nombre: fi.name, tipo: tipo || fi.type || '', data });
      if (s) { pendientesMias.push(s); X.toast('Incapacidad enviada a Recursos Humanos'); renderPayroll(); } } catch (er) { console.error(er); X.toast('No se pudo enviar. Revisá tu conexión.'); } finally { X.ocupado(btn, false); } }
  if (f.id === 'f-col') { e.preventDefault(); guardarCol(f); }
  if (f.id === 'f-perfil') { e.preventDefault(); await guardarPerfil(f.querySelector('[type=submit]')); return; }
  if (f.id === 'f-vac') { e.preventDefault(); const id = f.dataset.id, dias = X.numDe($('#fv-dias').value);
    if (isNaN(dias) || dias < 0) return X.toast('Ingresá un número de días válido.');
    vacFijar(RH.colaboradores[id], dias);
    const btn = f.querySelector('[type=submit]');
    if (await guardarRH({ colabs: [id] }, 'Ajuste manual de vacaciones', btn, 'Días actualizados')) { X.closeSheet(); renderRH(); } }
  if (f.id === 'f-bol') { e.preventDefault(); const [cid, bid] = f.dataset.k.split('|'), b = RH.boletas[cid].find(x => x.id === bid);
    Object.assign(b, { inicio: $('#bo-i').value, fin: $('#bo-f').value, pago: $('#bo-p').value, motivo: $('#bo-m').value.trim() });
    b.lineas = [...$$('#bo-l .bl')].map(r => { const g = k => r.querySelector(`[data-bk="${k}"]`).value; return { d: g('d').trim(), c: g('c').trim(), i: X.numDe(g('i')) || 0, x: X.numDe(g('x')) || 0 }; }).filter(l => l.d);
    if (await guardarRH({ colabs: [cid] }, 'Editar boleta', f.querySelector('[type=submit]'), 'Boleta guardada')) { X.closeSheet(); renderRH(); } }
}, true);

window.RH = { motivoClave: () => motivo, enviarClave, enviarIngreso, clavePendiente, adm: { async cargar(ctx) { X = ctx; RH = await ctx.A.descifrar(ctx.S.rh, await ctx.A.leer('rh/datos.json')); try { await recibirSolicitudes(); } catch (_) { } return RH; }, datos: () => RH, guardar: (c, msg, btn, ok) => guardarRH(c, msg, btn, ok) }, async iniciar(ctx) { X = ctx; try { await cargarDatos(); } catch (e) { console.error(e); ctx.toast('No se pudieron cargar los datos de colaboradores.'); } try { renderInicio(); } catch (e) { console.error(e); ctx.toast('Error al abrir: ' + (e && e.message || e), 15000); } }, nombre: () => (MIA && MIA.colaborador && MIA.colaborador.nombre) || '', letras, _pdf: { pdfBoleta, pdfCarta } };
})();
