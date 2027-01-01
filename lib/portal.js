/* Portal de socios · Club Activo 20-30 San José #532
 * Roles: superadmin, tesorero, asociado, colaborador. Datos reales cifrados (ver almacen.js). */
(function () {
'use strict';
const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s), root = document.documentElement;
const A = window.Almacen, EC = window.EstadoCuenta;
const fmt = n => '₡' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmt2 = n => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const bigAmount = n => { const [i, d] = fmt2(n).split('.'); return `<span class="sym">₡</span>${i}<span class="dec">.${d}</span>`; };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const numDe = v => { const x = parseFloat(String(v == null ? '' : v).replace(/[₡$,\s]/g, '')); return isNaN(x) ? NaN : x; };
const still = () => root.classList.contains('still') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const hoy = new Date(), hoyISO = EC.iso(hoy);
const ROL = { superadmin: 'Superadmin', director: 'Director Ejecutivo', supervisor: 'Supervisor', tesorero: 'Tesorero', asociado: 'Asociado', colaborador: 'Colaborador' };
const ESTADOS = { activo: 'Activo', vitalicio: 'Vitalicio (sin membresía)', porConfirmar: 'Por confirmar', juvenil: 'Socio juvenil', incobrable: 'Incobrable', inactivo: 'Inactivo' };
const avColors = ['#001489', '#da291c', '#0a1fa8', '#b3241a', '#747576'];
const ini = n => String(n || '?').split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const slug = n => String(n).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
const estadoPill = t => t === 0 ? ['ok', 'Al día'] : t >= 30000 ? ['bad', 'Moroso'] : ['warn', 'Pendiente'];

/* ---------- Saludo y frase motivacional ---------- */
const FRASES = ["Cada día es una oportunidad para aportar algo mejor.","Las grandes mejoras comienzan con pequeñas iniciativas.","Hoy podés dar un nuevo paso hacia la excelencia.","Cada idea positiva puede convertirse en una gran mejora.","Crecer profesionalmente significa evolucionar constantemente.","Tu trabajo siempre puede alcanzar un nuevo nivel.","Cada jornada trae nuevas oportunidades para mejorar.","La excelencia se construye con acciones diarias.","Cada mejora aporta valor a nuestro trabajo.","La evolución comienza con la iniciativa de hacer las cosas mejor.","Hoy es un buen día para implementar nuevas ideas.","Cada pequeño avance construye grandes resultados.","La mejora continua transforma el potencial en resultados.","Hacé de la excelencia un hábito diario.","Cada proceso tiene nuevas oportunidades para evolucionar.","Tu iniciativa puede marcar la diferencia en cada actividad.","Mejorar es avanzar con propósito.","Cada día podemos encontrar nuevas formas de generar valor.","La calidad crece con cada mejora implementada.","El progreso se construye con compromiso y constancia.","Una buena idea puede impulsar grandes transformaciones.","La mejora continua es parte de nuestro crecimiento.","Cada acción positiva fortalece nuestros resultados.","Hoy tenés una nueva oportunidad para aportar valor.","Las iniciativas de hoy construyen la excelencia de mañana.","Crecer es convertir cada experiencia en una oportunidad.","La innovación comienza con una idea y se fortalece con la acción.","Siempre hay una nueva manera de alcanzar mejores resultados.","Cada avance cuenta en el camino hacia la excelencia.","Hacé de cada día una oportunidad para evolucionar.","Organizá tus prioridades y alcanzá grandes resultados.","Cada actividad es una oportunidad para generar valor.","La productividad crece con planificación y enfoque.","Aprovechá cada recurso para obtener mejores resultados.","Una buena organización impulsa grandes logros.","Optimizar el tiempo es potenciar el talento.","Trabajá con propósito y avanzá con determinación.","Cada proceso eficiente fortalece el desempeño.","La productividad comienza con una meta clara.","Planificar mejor es avanzar con inteligencia.","Cada minuto puede convertirse en una oportunidad de crecimiento.","La eficiencia transforma el esfuerzo en resultados.","Hacé de la organización tu aliada para alcanzar tus objetivos.","Cada tarea bien ejecutada suma valor.","La productividad se fortalece con buenos hábitos.","Enfocá tu energía en generar resultados extraordinarios.","Una buena planificación impulsa mejores decisiones.","Optimizá tus actividades y potenciá tus capacidades.","Cada jornada es una oportunidad para alcanzar nuevas metas.","Trabajar con enfoque impulsa resultados de calidad.","La eficiencia se construye con acciones inteligentes.","Administrá tu tiempo y maximizá tu potencial.","Los buenos hábitos generan grandes resultados.","Cada actividad organizada impulsa el crecimiento.","La planificación convierte los objetivos en logros.","Trabajá de manera inteligente y construí resultados sostenibles.","La productividad comienza con una actitud proactiva.","Cada proceso optimizado genera nuevas oportunidades.","Hacé que tu trabajo diario refleje excelencia y eficiencia.","La excelencia está presente en cada detalle.","Cada entrega es una oportunidad para demostrar calidad.","La calidad se construye con compromiso diario.","Hacé de cada actividad un ejemplo de excelencia.","Los grandes resultados nacen de un trabajo bien realizado.","Cada detalle suma para alcanzar la excelencia.","La calidad es el resultado de buenas prácticas.","Trabajá con precisión y generá valor.","Cada proceso puede alcanzar nuevos estándares de calidad.","La excelencia comienza con una ejecución comprometida.","La calidad es una práctica que se fortalece diariamente.","Cada tarea representa una oportunidad para destacar por sus resultados.","Los mejores resultados se construyen con dedicación.","La excelencia es parte de nuestra cultura de trabajo.","Cada mejora eleva nuestros estándares.","La atención al detalle impulsa resultados extraordinarios.","Hacé de la calidad una prioridad en cada actividad.","La precisión fortalece el desempeño.","Cada jornada es una oportunidad para elevar la calidad.","La excelencia se demuestra en nuestras acciones.","El compromiso con la calidad genera grandes resultados.","Cada proceso bien ejecutado aporta valor.","La calidad crece con dedicación y constancia.","Siempre podemos alcanzar un nuevo nivel de excelencia.","Cada buena práctica fortalece nuestro trabajo.","La excelencia se construye paso a paso.","Un trabajo de calidad genera resultados duraderos.","La mejora constante fortalece nuestros estándares.","La calidad comienza con el compromiso de hacer las cosas bien.","Cada día podemos entregar resultados de mayor valor.","Cada nuevo conocimiento fortalece el desarrollo profesional.","Aprender es avanzar hacia nuevas oportunidades.","El conocimiento impulsa mejores resultados.","Desarrollá nuevas habilidades y ampliá tu potencial.","Cada experiencia aporta valor a tu crecimiento.","El aprendizaje continuo fortalece la excelencia.","Hoy podés adquirir una habilidad que transforme tu trabajo.","Cada capacitación representa una oportunidad para crecer.","Aprendé, aplicá y compartí tus conocimientos.","El desarrollo profesional comienza con el aprendizaje diario.","Cada habilidad nueva abre nuevas posibilidades.","Invertí en conocimiento y multiplicá tu potencial.","Aprender constantemente nos permite evolucionar.","Cada jornada puede aportar una nueva enseñanza.","El crecimiento profesional se construye con dedicación.","Compartí lo que sabés y multiplicá el conocimiento.","El aprendizaje impulsa la innovación.","Cada conocimiento aplicado genera valor.","Desarrollar nuevas capacidades fortalece el futuro.","Aprendé hoy y transformá tus resultados mañana.","La formación continua es una inversión en excelencia.","Cada nueva habilidad representa una oportunidad de crecimiento.","Cultivá el conocimiento y fortalecé tu desempeño.","La experiencia y el aprendizaje impulsan grandes resultados.","Crecer profesionalmente es una decisión diaria.","Cada día podés descubrir nuevas formas de aportar valor.","El conocimiento compartido fortalece a todo el equipo.","Aprendé continuamente y alcanzá nuevas metas.","La evolución profesional comienza con una actitud de aprendizaje.","Cada aprendizaje es una oportunidad para avanzar.","El compromiso transforma las metas en resultados.","Cada responsabilidad es una oportunidad para aportar valor.","La dedicación diaria construye grandes logros.","Trabajá con propósito y compromiso.","Cada acción responsable fortalece el desempeño.","El compromiso se refleja en la calidad de cada actividad.","La disciplina impulsa resultados extraordinarios.","Cumplir los objetivos fortalece el crecimiento.","Cada tarea merece dedicación y excelencia.","La responsabilidad es parte de una cultura de calidad.","Tu compromiso diario impulsa grandes resultados.","Cada jornada es una oportunidad para demostrar profesionalismo.","La constancia convierte los objetivos en logros.","Trabajá con responsabilidad y generá confianza.","El compromiso con la excelencia comienza en cada actividad.","La iniciativa fortalece el desempeño profesional.","Cada acción cuenta para alcanzar nuestros objetivos.","La responsabilidad impulsa el crecimiento colectivo.","Hacé de la puntualidad y la organización tus aliadas.","Cada compromiso cumplido fortalece nuestros resultados.","La disciplina diaria construye un futuro de oportunidades.","Trabajá con dedicación y aportá lo mejor de tus capacidades.","La responsabilidad convierte las buenas intenciones en resultados.","Cada actividad realizada con compromiso genera valor.","La constancia es una herramienta poderosa de crecimiento.","El profesionalismo se demuestra en las acciones cotidianas.","Cada día es una oportunidad para fortalecer el compromiso.","La excelencia comienza con la responsabilidad individual.","Tus acciones de hoy construyen los resultados del mañana.","Una nueva idea puede abrir grandes oportunidades.","La innovación impulsa el crecimiento.","Cada propuesta positiva puede transformar nuestros procesos.","Las buenas ideas se convierten en grandes resultados.","La creatividad es una fuente de mejora continua.","Atrevete a proponer nuevas formas de generar valor.","Cada iniciativa puede impulsar una transformación positiva.","Innovar es encontrar nuevas oportunidades para crecer.","Las ideas se fortalecen cuando se convierten en acciones.","La creatividad impulsa mejores soluciones.","Cada propuesta aporta nuevas posibilidades.","La innovación comienza con la iniciativa.","Compartí tus ideas y contribuí a la evolución.","Las nuevas perspectivas enriquecen nuestros procesos.","Una propuesta puede convertirse en una gran oportunidad.","La creatividad transforma nuestro entorno laboral.","Cada idea positiva merece convertirse en una iniciativa.","Innovar es avanzar hacia mejores resultados.","Las grandes transformaciones comienzan con pequeñas ideas.","Proponé, construí e impulsá nuevas oportunidades.","La innovación es una herramienta para alcanzar la excelencia.","Cada iniciativa suma al crecimiento de nuestra organización.","Pensá en grande y transformá las ideas en acciones.","Las propuestas constructivas generan valor.","La creatividad nos permite alcanzar nuevas metas.","Cada idea compartida puede inspirar una mejora.","Innovar es construir nuevas posibilidades.","Tu iniciativa puede impulsar grandes avances.","Las mejores ideas crecen cuando se ponen en práctica.","Hoy es una oportunidad para proponer algo extraordinario.","Juntos construimos mejores resultados.","Cada aporte fortalece el crecimiento del equipo.","Compartir ideas impulsa nuevas oportunidades.","La colaboración multiplica el potencial.","Un equipo unido construye grandes logros.","Cada persona aporta valor a nuestros objetivos.","Compartir conocimientos fortalece la excelencia.","La comunicación positiva impulsa mejores resultados.","Trabajar en equipo nos permite alcanzar nuevas metas.","Cada iniciativa colectiva genera nuevas oportunidades.","La cooperación fortalece nuestros procesos.","Juntos podemos construir soluciones extraordinarias.","Cada aporte cuenta en el crecimiento colectivo.","Compartir buenas prácticas impulsa la mejora continua.","La colaboración transforma ideas en resultados.","Un equipo que aprende crece constantemente.","La unión de talentos genera grandes oportunidades.","Cada esfuerzo suma al éxito colectivo.","La comunicación efectiva fortalece el trabajo diario.","Compartir experiencias enriquece el conocimiento.","Juntos impulsamos una cultura de excelencia.","La colaboración construye resultados sostenibles.","Cada integrante aporta nuevas oportunidades de crecimiento.","Trabajar unidos multiplica las capacidades.","Las buenas ideas crecen cuando se comparten.","El conocimiento colectivo fortalece la organización.","Cada colaboración genera valor.","La coordinación impulsa mejores resultados.","Compartir objetivos fortalece los logros.","El crecimiento del equipo comienza con cada aporte individual.","Cada objetivo es una oportunidad para alcanzar nuevos logros.","Definí tus metas y transformá las ideas en resultados.","La acción constante construye grandes resultados.","Cada avance acerca a nuevas oportunidades.","Trabajá con enfoque y alcanzá tus objetivos.","Los resultados extraordinarios nacen de una buena planificación.","Cada meta cumplida abre nuevas posibilidades.","La constancia impulsa el cumplimiento de objetivos.","Enfocate en generar valor en cada actividad.","Cada resultado positivo es un paso hacia la excelencia.","La planificación fortalece el desempeño.","Convertí los objetivos en acciones concretas.","Cada avance merece convertirse en el impulso del siguiente.","Trabajá con dirección y alcanzá nuevas metas.","Los objetivos claros impulsan resultados efectivos.","Cada jornada suma al cumplimiento de los propósitos.","La dedicación transforma los planes en resultados.","Mantené el enfoque y fortalecé la productividad.","Cada meta alcanzada representa una nueva oportunidad.","Los buenos resultados se construyen diariamente.","Definí las prioridades y avanzá con determinación.","Cada acción orientada a resultados genera valor.","La excelencia se refleja en el cumplimiento de objetivos.","Trabajá con propósito y celebrá cada avance.","Cada indicador representa una oportunidad para crecer.","El compromiso diario fortalece los resultados.","Planificá, ejecutá y alcanzá nuevas metas.","Cada logro es una base para nuevos objetivos.","La productividad impulsa resultados sostenibles.","Hoy es una nueva oportunidad para alcanzar la excelencia.","Cada cambio abre nuevas oportunidades de crecimiento.","Evolucionar es parte de la cultura de excelencia.","La adaptabilidad fortalece el desarrollo profesional.","Cada nueva experiencia amplía las capacidades.","Las nuevas oportunidades impulsan la evolución.","Crecer significa estar preparado para nuevos desafíos.","La flexibilidad permite alcanzar nuevas metas.","Cada transformación genera posibilidades de mejora.","Evolucioná, aprendé y alcanzá nuevos resultados.","La capacidad de adaptación impulsa la innovación.","Cada etapa representa una oportunidad para crecer.","Nuevas herramientas permiten alcanzar mejores resultados.","La evolución comienza con una actitud positiva.","Adoptá nuevas oportunidades y fortalecé las habilidades.","Cada cambio positivo impulsa el desarrollo.","La transformación construye nuevas posibilidades.","Mantené una mentalidad abierta al crecimiento.","Evolucionar continuamente fortalece el futuro.","Cada nueva metodología puede potenciar el trabajo.","La adaptabilidad es una fortaleza profesional.","Crecer es avanzar con nuevas perspectivas.","Cada experiencia prepara para nuevas oportunidades.","La evolución constante impulsa mejores resultados.","Las nuevas formas de trabajar generan nuevas posibilidades.","Cada actualización fortalece las capacidades.","El crecimiento requiere aprendizaje y evolución.","Adaptá las habilidades y ampliá el potencial.","Cada nueva etapa es una oportunidad para destacar por los resultados.","La transformación positiva comienza con la iniciativa.","Evolucionar es construir mejores oportunidades.","Cada propuesta positiva puede generar grandes resultados.","Las soluciones innovadoras impulsan el crecimiento.","Una iniciativa puede transformar una actividad cotidiana.","Proponé ideas que generen valor.","Cada propuesta es una oportunidad para evolucionar.","Las buenas soluciones nacen de la creatividad.","Aportá ideas que fortalezcan los procesos.","Cada iniciativa positiva contribuye a la excelencia.","Las propuestas constructivas impulsan mejores resultados.","Convertí las ideas en oportunidades de mejora.","La creatividad permite desarrollar nuevas soluciones.","Cada propuesta suma al crecimiento organizacional.","Compartí iniciativas que impulsen la eficiencia.","Las ideas innovadoras construyen mejores experiencias laborales.","Proponé nuevas alternativas para alcanzar grandes resultados.","Cada solución aporta valor al trabajo.","La iniciativa es el comienzo de una mejora.","Las propuestas positivas fortalecen la cultura organizacional.","Una buena idea puede optimizar todo un proceso.","Cada aporte genera nuevas posibilidades.","La creatividad transforma las oportunidades en resultados.","Compartí las propuestas y contribuí a la excelencia.","Cada iniciativa construye un entorno laboral más eficiente.","Las ideas bien implementadas generan grandes avances.","Proponer mejoras es construir un mejor futuro.","Cada solución representa una oportunidad de crecimiento.","La innovación se fortalece con propuestas constructivas.","Aportá ideas que impulsen la productividad.","Cada propuesta puede convertirse en un logro colectivo.","Las mejores mejoras comienzan con una iniciativa.","El liderazgo comienza con acciones que generan valor.","Cada iniciativa impulsa nuevas oportunidades.","Liderar es construir resultados con propósito.","La proactividad fortalece el crecimiento profesional.","Cada decisión positiva puede generar grandes avances.","Tomá la iniciativa y contribuí a la excelencia.","El liderazgo se construye con compromiso y conocimiento.","Cada acción puede inspirar mejores prácticas.","La autonomía fortalece el desempeño.","Liderar es impulsar el crecimiento colectivo.","La iniciativa transforma objetivos en resultados.","Cada talento tiene nuevas oportunidades para aportar valor.","La proactividad es una herramienta de crecimiento.","Desarrollá el liderazgo a través de acciones positivas.","Cada jornada es una oportunidad para fortalecer las capacidades.","Liderar es construir soluciones y generar oportunidades.","La iniciativa impulsa la evolución profesional.","Organizá, planificá y ejecutá con excelencia.","Cada decisión consciente fortalece los resultados.","La autonomía impulsa la productividad.","El liderazgo positivo construye grandes equipos.","Cada iniciativa fortalece la cultura de mejora.","Sé parte activa de la evolución organizacional.","El compromiso y la iniciativa generan grandes resultados.","Cada propuesta de valor fortalece el futuro.","Desarrollá nuevas capacidades y ampliá el liderazgo.","La proactividad convierte las oportunidades en logros.","Liderá con el ejemplo y trabajá con excelencia.","Cada aporte puede impulsar una transformación positiva.","El liderazgo comienza con la disposición de crecer.","Cada logro representa una oportunidad para alcanzar algo más.","La mejora continua construye resultados duraderos.","Cada avance es el comienzo de una nueva meta.","Celebrá los logros y seguí construyendo excelencia.","Cada experiencia fortalece el crecimiento.","Los resultados de hoy impulsan las oportunidades de mañana.","Siempre existen nuevas metas por alcanzar.","Cada ciclo representa una oportunidad para evolucionar.","La excelencia se construye durante todo el año.","Cada aprendizaje impulsa nuevos resultados.","La mejora continua es el camino hacia nuevas oportunidades.","Construí sobre los logros y alcanzá nuevas metas.","Cada iniciativa positiva deja una huella de crecimiento.","El compromiso con la excelencia se renueva cada día.","Cada experiencia aporta valor al futuro.","La evolución profesional se construye con constancia.","Los buenos resultados son el comienzo de nuevos desafíos.","Cada mejora implementada fortalece la organización.","La innovación y el compromiso construyen grandes logros.","Cada día podemos elevar los estándares.","Los objetivos alcanzados abren nuevas oportunidades.","El crecimiento es el resultado de la mejora constante.","Cada jornada aporta una nueva oportunidad para avanzar.","La excelencia se fortalece con cada iniciativa.","Construí nuevas metas a partir de los logros.","Cada esfuerzo positivo genera valor.","La mejora continua transforma el futuro.","Cada proceso optimizado impulsa nuevos resultados.","Sigamos construyendo una cultura de excelencia.","Cada nuevo día trae oportunidades para innovar.","La evolución es el resultado de pequeñas mejoras constantes.","Hacé de la mejora continua la mejor práctica.","Cada iniciativa contribuye a construir un mejor entorno laboral.","El crecimiento organizacional comienza con acciones individuales.","Siempre hay nuevas oportunidades para generar valor.","Cada día es una oportunidad para hacer el trabajo aún mejor."];

function saludoHora() {
  // Costa Rica es UTC-6, sin cambio de hora
  const h = (new Date().getUTCHours() - 6 + 24) % 24;
  if (h >= 5 && h < 12) return 'Buenos días';
  if (h >= 12 && h < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

function fraseDia(uid) {
  // Clave en localStorage por usuario: orden mezclado, índice actual, fecha del último avance
  const KEY = 'frase_v1_' + (uid || 'x');
  let st; try { st = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { st = null; }
  const hoyStr = new Date().toISOString().slice(0, 10); // YYYY-MM-DD local no importa, usamos UTC
  if (!st || !Array.isArray(st.orden) || st.orden.length !== FRASES.length) {
    // Primera vez: crear orden mezclado Fisher-Yates
    const ord = Array.from({ length: FRASES.length }, (_, i) => i);
    for (let i = ord.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; }
    st = { orden: ord, idx: 0, fecha: hoyStr };
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {}
  } else if (st.fecha !== hoyStr) {
    // Nuevo día: avanzar al siguiente índice
    st.idx = (st.idx + 1) % FRASES.length;
    // Si completó el ciclo, re-mezclar
    if (st.idx === 0) { for (let i = st.orden.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [st.orden[i], st.orden[j]] = [st.orden[j], st.orden[i]]; } }
    st.fecha = hoyStr;
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {}
  }
  return FRASES[st.orden[st.idx]];
}

/* ---------- Estado de la sesión ---------- */
let DIR = null;          // usuarios.json
let S = null;            // sesión: {id, rol, socioId, socio(Ks), maestra, macero}
let D = null;            // datos completos (solo superadmin / tesorero)
let MAC = null;          // paquete de macero {directorio, cfg, envios}
let MIO = null;          // {socio, cfg} del socio que inició sesión
let ACT = null;          // actividad: últimos ingresos, suscripciones, contraseñas cambiadas, historial de notificaciones
let claveIngreso = '', vistaTrasClave = null;
const esAdmin = () => S && (S.rol === 'superadmin' || S.rol === 'tesorero');
const esSuper = () => S && S.rol === 'superadmin';
const cfgCompleta = () => Object.assign({}, D.config, { sesiones: D.sesiones });

let tt; function toast(m, ms) { const t = $('#toast'); t.textContent = m; t.hidden = false; t.style.animation = 'none'; t.offsetHeight; t.style.animation = ''; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, ms || 3200); }
function ocupado(btn, si) { if (btn) si ? btn.setAttribute('aria-busy', 'true') : btn.removeAttribute('aria-busy'); }

/* ---------- Vistas ---------- */
let HIST = [], VACT = null;
document.addEventListener('click', e => { if (e.target.id === 'h-logo' && !S) location.href = '../'; });
function show(v) {
  if (!S || v === 'login') HIST = [];
  else if (v !== VACT) { const i = HIST.indexOf(v); if (i >= 0) HIST = HIST.slice(0, i); else if (VACT && !['login', 'clave'].includes(VACT)) HIST.push(VACT); }
  VACT = v;
  const atras = HIST[HIST.length - 1], hb = $('#h-back');
  hb.hidden = !atras; hb.removeAttribute('data-go'); hb.removeAttribute('data-rhgo');
  if (atras) hb.setAttribute(['prc', 'timeoff', 'payroll', 'rh'].includes(atras) ? 'data-rhgo' : 'data-go', atras);
  $('#h-logo').classList.toggle('link', !S);
  ['login', 'clave', 'socio', 'inicio-socio', 'admin', 'macero', 'colab', 'prc', 'timeoff', 'payroll', 'rh'].forEach(k => { const el = $('#v-' + k); if (el) el.hidden = k !== v; });
  $('#h-title').textContent = { admin: ADM ? 'Administración' : 'Tesorería', macero: 'Soy Macero', colab: 'Colaboradores', prc: 'People Resource Center', timeoff: 'Time Off', payroll: 'Payroll', rh: 'Administración de personal', clave: 'Contraseña' }[v] || (ADM ? 'Administración' : SITIO === 'colab' ? 'Colaboradores' : 'Estados de cuenta');
  let nav = '';
  if (S) {
    const cruza = exento(S), aqui = k => !ADM && (cruza || (k === 'colab' ? SITIO === 'colab' : SITIO === 'socios'));
    if (esAdmin() && aqui('socios')) nav += `<button class="chip" data-go="admin"><span class="lbl">Tesorería</span></button>`;
    if ((S.rh || S.colab) && aqui('colab')) nav += `<button class="chip" data-go="colab"><span class="lbl">Colaboradores</span></button>`;
    if (S.socioId && aqui('socios')) nav += `<button class="chip" data-go="socio"><span class="lbl">Mi estado</span></button>`;
    if (puedeMacero() && aqui('socios')) nav += `<button class="chip" data-go="macero"><span class="lbl">Soy Macero</span></button>`;
    nav += `<button class="chip" data-go="hub"><span class="lbl">The Hub</span></button>`;
    if (v !== 'clave') nav += `<button class="chip" id="ir-clave" aria-label="Cambiar contraseña" title="Cambiar contraseña"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg></button>`;
    nav += `<button class="chip" id="salir"><span class="avatar">${esc(ini(nombreUsuario()))}</span><span class="lbl">Cerrar sesión</span></button>`;
  }
  $('#h-user').innerHTML = nav;
  pintarBnav(v);
  closeSheet(); scrollTo(0, 0);
  $$('.rv').forEach(el => { el.style.animation = 'none'; el.offsetHeight; el.style.animation = ''; });
  requestAnimationFrame(sizeDots);
}
function nombreUsuario() { if (D && D.usuarios[S.id]) return D.usuarios[S.id].nombre; if (MIO) return MIO.socio.nombre; if (window.RH && window.RH.nombre()) return window.RH.nombre(); return S.nombre || ''; }
const buzonDest = () => { const b = esAdmin() && D ? D.config.buzon : MAC && MAC.buzon; return b && b.repo && b.token ? { repo: b.repo, token: b.token } : null; };
const tokenSocio = () => buzonDest();
function puedeMacero() { return esAdmin() || (S && S.rol === 'asociado' && !!S.socioId && !!MAC); }
const hayBuzon = () => !!(MAC && MAC.buzon && MAC.buzon.token && MAC.rsaPub);

/* ---------- Inicio ---------- */
async function iniciar() {
  try { DIR = await A.leer('usuarios.json'); }
  catch (e) { $('#login-err').textContent = 'No se pudo conectar. Revisá tu internet y recargá la página.'; show('login'); return; }
  if (!DIR) $('#login-err').textContent = 'El portal se está actualizando. Probá de nuevo en unos minutos.';
  else if (await restaurarSesion()) return;
  show('login');
}

/* Configuración inicial: solo si todavía no existe ningún usuario. Requiere el token del repositorio. */
async function configurar(f) {
  const tok = $('#st-token').value.trim(), usu = $('#st-usuario').value.trim(), nom = $('#st-nombre').value.trim(), cor = $('#st-correo').value.trim().toLowerCase();
  const c1 = $('#st-clave').value, c2 = $('#st-clave2').value, btn = f.querySelector('button[type=submit]');
  if (!tok || !usu || !nom || !cor) return toast('Completá todos los campos');
  if (c1.length < 10) return toast('La contraseña debe tener al menos 10 caracteres');
  if (c1 !== c2) return toast('Las contraseñas no coinciden');
  ocupado(btn, true); toast('Verificando el token…', 60000);
  try {
    if (!(await A.probarToken(tok))) { toast('El token no tiene permiso de escritura sobre ' + A.REPO); return; }
    A.ponerToken(tok);
    await A.crearRama();
    if (await A.leer('usuarios.json')) { toast('El sistema ya está configurado. Iniciá sesión.'); location.reload(); return; }
    let ini0 = null; const file = $('#st-datos').files[0];
    if (file) ini0 = JSON.parse(await new Promise((ok, ko) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = ko; fr.readAsText(file); }));
    D = nuevoD(ini0);
    const maestra = await A.nuevaLlave(), macero = await A.nuevaLlave();
    D.macero = macero; D.maestra = maestra;
    for (const id of Object.keys(D.socios)) D.llaves[id] = await A.nuevaLlave();
    const socioId = Object.keys(D.socios).find(id => normal(D.socios[id].nombre) === normal(nom)) || null;
    const id = 'u-' + slug(usu);
    D.usuarios[id] = { id, usuario: usu, nombre: nom, correo: cor, rol: 'superadmin', socioId, activo: true, clave: c1 };
    if (socioId && !D.socios[socioId].correo) D.socios[socioId].correo = cor;
    D.config.token = tok;
    if (ini0 && ini0.usuarios) importarUsuarios(ini0.usuarios);
    DIR = { v: 1, sal: A.b64(A.azar(16)), usuarios: {} };
    toast('Creando el acceso cifrado…', 60000);
    await persistir({ datos: true, socios: 'todos', usuarios: 'todos' }, 'Configuración inicial');
    toast('Listo. Ya podés iniciar sesión.'); setTimeout(() => location.reload(), 1500);
  } catch (e) { console.error(e); toast('No se pudo completar la configuración: ' + e.message); }
  finally { ocupado(btn, false); }
}
const normal = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
function nuevoD(x) {
  const base = {
    config: {
      club: 'Club Activo 20-30 de San José', tesoreria: 'Tesorería', periodo: '2026-2027', emitidoPor: 'David Solís Miranda -Tesorero 2026-2027',
      cuentaNombre: 'ASOCIACIÓN CLUB ACTIVO VEINTE TREINTA INTERNACIONAL SAN JOSÉ', iban: '', sinpe: '8401-2030',
      inicioPeriodo: '2026-07-01', mesesPorPeriodo: 13, sesionInicial: 2355, sesionFinal: 2384,
      cuotaMensual: 6000, maceriaMinima: 1000, inasistenciaJustificada: 1000, inasistenciaInjustificada: 5000,
      etiquetaJustificada: 'Inasistencia justificada a sesión (Aprobado en sesion 2357):',
      otrosMontos: [{ concepto: 'Chaleco nuevo socio:', monto: 21000 }, { concepto: 'Cuota de ingreso socios:', monto: 35000 }],
      envios: null, token: null
    },
    sesiones: {}, socios: {}, usuarios: {}, llaves: {}, revisar: [], macero: null, maestra: null
  };
  if (x) { Object.assign(base.config, x.config || {}); base.sesiones = x.sesiones || {}; base.socios = x.socios || {}; base.revisar = x.revisar || []; }
  return base;
}

/* ---------- Acceso ---------- */
const BLOQ = 'bloqueo-acceso';
function bloqueo() { try { return JSON.parse(localStorage.getItem(BLOQ) || '{}'); } catch (_) { return {}; } }
/* Cada portal es solo para su tipo de usuario; el superadmin y el usuario de prueba entran a ambos. */
const SITIO = /\/colaboradores\//.test(location.pathname) ? 'colab' : /\/administracion\//.test(location.pathname) ? 'admin' : 'socios';
const ADM = SITIO === 'admin';
const ROLES_COLAB = ['director', 'supervisor', 'colaborador'];
const exento = u => !!u && (u.rol === 'superadmin' || !!u.prueba);
const esDeColab = u => ROLES_COLAB.includes(u.rol) || (!u.socioId && !!(u.colab || u.rh) && !['tesorero', 'asociado', 'superadmin'].includes(u.rol));
const puedeSitio = u => ADM ? (u.rol === 'superadmin' || u.rol === 'tesorero') : exento(u) || (SITIO === 'colab' ? esDeColab(u) : !esDeColab(u));
const msjSitio = () => ADM ? 'Administración es solo para el superadmin y la Tesorería.' : SITIO === 'colab' ? 'Este usuario es de socios. Ingresá por el portal de socios.' : 'Este usuario es de colaboradores. Ingresá por el portal de colaboradores.';
async function entrar(f) {
  const login = $('#l-mail').value.trim(), clave = $('#l-pass').value, err = $('#login-err'), btn = f.querySelector('button[type=submit]');
  err.textContent = '';
  const b = bloqueo();
  if (b.hasta && Date.now() < b.hasta) { err.textContent = 'Acceso bloqueado por intentos fallidos. Probá de nuevo en ' + Math.ceil((b.hasta - Date.now()) / 60000) + ' minutos.'; return; }
  if (!login || !clave) { err.textContent = 'Escribí tu correo o usuario y tu contraseña.'; return; }
  ocupado(btn, true); err.textContent = 'Verificando…';
  try {
    DIR = await A.leer('usuarios.json');
    const r = DIR && await A.abrir(DIR, login, clave);
    if (!r) {
      const n = (b.n || 0) + 1, nb = n >= 5 ? { n: 0, hasta: Date.now() + 15 * 60000 } : { n };
      try { localStorage.setItem(BLOQ, JSON.stringify(nb)); } catch (_) { }
      err.textContent = n >= 5 ? 'Demasiados intentos. El acceso queda bloqueado 15 minutos.' : 'Correo, usuario o contraseña incorrectos. Te quedan ' + (5 - n) + ' intentos.';
      return;
    }
    if (r.inactivo) { err.textContent = 'Tu usuario está desactivado. Consultá con la Tesorería del club.'; return; }
    if (normal(login) === 'pperez') r.prueba = true;
    if (!puedeSitio(r)) { err.textContent = msjSitio(); return; }
    try { localStorage.removeItem(BLOQ); } catch (_) { }
    S = r; err.textContent = ''; claveIngreso = clave; guardarSesion();
    if (S.macero && DIR.macero) { try { MAC = await A.descifrar(S.macero, DIR.macero); } catch (_) { MAC = null; } }
    enviarBuzon('ingreso', {}).catch(() => { });
    if (S.debeCambiar && !(await claveYaPedida())) { vistaTrasClave = 'inicio'; mostrarClave(true); vigilarInactividad(); return; }
    await abrirVista();
    registrarIngreso().catch(() => { });
    vigilarInactividad();
  } catch (e) { console.error(e); err.textContent = 'No se pudo iniciar sesión. Revisá tu conexión e intentá de nuevo.'; }
  finally { ocupado(btn, false); $('#l-pass').value = ''; }
}
/* Davidsm004 tiene acceso a todo; los superadmin reciben siempre la llave de proyectos. */
const SIEMPRE_SUPER = ['davidsm004'];
const esDavid = u => [u.usuario, u.correo].concat(u.alias || []).filter(Boolean).some(x => SIEMPRE_SUPER.includes(normal(x)));
const tieneFin = u => u.activo !== false && (esDavid(u) || u.fin === true);
async function asegurarSuper() {
  if (!D || !A.hayToken()) return;
  const cambio = [];
  Object.values(D.usuarios).forEach(u => { if ([u.usuario, u.correo].concat(u.alias || []).filter(Boolean).some(x => SIEMPRE_SUPER.includes(normal(x))) && (u.rol !== 'superadmin' || u.activo === false)) { u.rol = 'superadmin'; u.activo = true; cambio.push(u.id); } });
  Object.values(D.usuarios).forEach(u => { const sc = u.socioId && D.socios[u.socioId]; const c = sc && String(sc.correo || '').trim().toLowerCase();
    if (!u.correo && c && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c) && !Object.values(D.usuarios).some(x => x !== u && normal(x.correo) === normal(c))) { u.correo = c; if (!cambio.includes(u.id)) cambio.push(u.id); } });
  Object.values(D.usuarios).forEach(u => { if (tieneFin(u) && (!D.finKey || (u.id === S.id && !S.fin)) && !cambio.includes(u.id)) cambio.push(u.id); });
  if (!D.proyKey) Object.values(D.usuarios).forEach(u => { if (u.rol === 'superadmin' && !cambio.includes(u.id)) cambio.push(u.id); });
  else if (S.rol === 'superadmin' && !S.proy && !cambio.includes(S.id)) cambio.push(S.id);
  if (!cambio.length) return;
  try { await persistir({ usuarios: cambio, actividad: true }, 'Accesos de superadmin'); } catch (e) { console.warn('super', e); }
}
/* Registro de ingresos: cada inicio de sesión deja un sobre sellado que solo la administración puede abrir. */
async function registrarIngreso() {
  let pub = null, tok = null;
  if (D) { pub = D.rsaPub; tok = D.config.token; } else if (MAC) { pub = MAC.rsaPub; tok = MAC.escritura; }
  if ((!pub || !tok) && S && S.colab && window.RH && window.RH.enviarIngreso) { await window.RH.enviarIngreso(ctxPortal()); return; }
  if (!pub || !tok || !S) return;
  if (!A.hayToken()) A.ponerToken(tok);
  const f = 'ingresos/' + (await A.sha('ingreso|' + S.id)).slice(0, 24) + '.json';
  await A.guardar({ [f]: await A.sellar(pub, { uid: S.id, t: Date.now(), sitio: SITIO }) }, 'Ingreso');
}
let ingresosCargados = false;
let clavesCargadas = false;
async function cargarClavesNuevas() {
  if (clavesCargadas || !D || !D.config.token || !ACT) return; clavesCargadas = true;
  try { const fs = await leerCarpeta({ token: D.config.token }, 'claves'), borrar = {}; let n = 0;
    for (const f of fs) { const uid = f.path.split('/').pop().replace(/\.json$/, ''), k = D.llavesUsuario && D.llavesUsuario[uid];
      try { if (k && D.usuarios[uid]) { const v = await A.descifrar(k, f.j.c); ACT.claves = ACT.claves || {}; ACT.claves[uid] = v.clave; D.usuarios[uid].debeCambiar = false; n++; } } catch (_) { }
      borrar[f.path] = null; }
    if (fs.length) { await persistir({ actividad: true, extra: borrar }, 'Registrar contraseñas cambiadas por los socios'); if (n && tab === 'claves') renderAdmin(); }
  } catch (e) { console.warn('claves', e); }
}
async function cargarIngresos() {
  if (ingresosCargados || !D || !D.rsaPriv || !D.config.token) return; ingresosCargados = true;
  try { for (const f of await leerCarpeta({ token: D.config.token }, 'ingresos')) { try { const v = await A.abrirSello(D.rsaPriv, f.j); ACT.ingresos[v.uid] = Math.max(ACT.ingresos[v.uid] || 0, v.t); } catch (_) { } } } catch (e) { console.warn('ingresos', e); }
}
async function abrirVista() {
    const err = $('#login-err');
    if (ADM) { D = await A.descifrar(S.maestra, await A.leer('datos.json')); if (D.config.token) A.ponerToken(D.config.token); setTimeout(() => { if (esSuper() && S.rh) cargarRHD(); }, 2000); setTimeout(asegurarBuzonSocios, 3500); setTimeout(cargarClavesNuevas, 2500); const act = await A.leer('actividad.json'); ACT = act ? await A.descifrar(S.maestra, act) : null; ACT = Object.assign({ ingresos: {}, push: {}, claves: {}, historial: [] }, ACT || {}); tab = 'usuarios'; await cargarRHD(); renderAdmin(); show('admin'); asegurarSuper(); cargarIngresos().then(() => renderAdmin()); cargarPagos().then(() => renderAdmin()); if (D.rsaPub && D.config.token) { A.leer('pagos/llave.json').then(v => { if (!v) ponerArchivo('pagos/llave.json', { rsaPub: D.rsaPub, ts: Date.now() }, { token: D.config.token }, 'Ranura de pagos'); }).catch(() => {}); } return; }
    if (SITIO === 'colab' && (S.rh || S.colab)) { await window.RH.iniciar(ctxPortal()); return; }
    if (SITIO === 'colab' && !esAdmin()) { $('#col-cont').innerHTML = '<div class="card pad-x" style="padding:24px;max-width:640px;margin:0 auto"><h2>Tu usuario todavía no tiene perfil de colaborador</h2><p class="muted">El administrador debe asignártelo desde <b>RH → Colaboradores</b> (ficha del colaborador → Perfiles y accesos). Cuando esté listo, cerrá sesión y volvé a entrar.</p></div>'; show('colab'); return; }
    if (SITIO === 'socios' && S.prueba && S.socioId && !esAdmin()) { const paq = await A.leer('socios/' + S.socioId + '.json'); if (paq) { MIO = await A.descifrar(S.socio, paq); renderSocio(); show('socio'); return; } }
    if (esAdmin()) {
      D = await A.descifrar(S.maestra, await A.leer('datos.json'));
      if (D.config.token) A.ponerToken(D.config.token);
      const act = await A.leer('actividad.json'); ACT = act ? await A.descifrar(S.maestra, act) : null;
      ACT = Object.assign({ ingresos: {}, push: {}, claves: {}, historial: [] }, ACT || {});
      if (!D.config.token && esSuper()) tab = 'config';
      renderAdmin(); show('admin'); asegurarSuper();
      consolidarSesiones().then(() => recibirMacero()).catch(e => console.warn('macero', e));
      cargarPagos().then(() => { const n = $('#pag-n'); n && renderAdmin(); }).catch(e => console.warn('pagos', e));
      // Publicar la ranura de pagos (llave pública) si todavía no existe
      if (D.rsaPub && D.config.token) { A.leer('pagos/llave.json').then(v => { if (!v) ponerArchivo('pagos/llave.json', { rsaPub: D.rsaPub, ts: Date.now() }, { token: D.config.token }, 'Ranura de pagos'); }).catch(e => console.warn('ranura', e)); }
    } else if (S.rh || S.colab) { await window.RH.iniciar(ctxPortal()); }
    else if (S.rol === 'colaborador') { show('colab'); }
    else {
      const paq = await A.leer('socios/' + S.socioId + '.json');
      if (!paq) { show('login'); err.textContent = 'Tu estado de cuenta todavía no está publicado. Consultá con la Tesorería.'; S = null; return; }
      MIO = await A.descifrar(S.socio, paq);
      try { for (const x of await sesionesEnviadas()) if (x.p && !((MIO.cfg.sesiones || {})[x.p.n] || {}).aplicada) integrarSesion(x.p); } catch (e) { console.warn(e); }
      renderInicieSocio(); show('inicio-socio');
    }
}
/* Sesión: se mantiene al recargar la página y se cierra tras 5 minutos sin uso. Solo vive en esta pestaña. */
const SES = 'sesion-portal', INACT = 5 * 60000;
function guardarSesion() { try { if (S) sessionStorage.setItem(SES, JSON.stringify({ S, t: Date.now() })); } catch (_) { } }
function salir(manual) { try { sessionStorage.removeItem(SES); if (manual === true) borrarBorrador(); } catch (_) { } location.reload(); }
let inact, ultimoGuardado0 = 0; function vigilarInactividad() {
  const reset = () => { clearTimeout(inact); inact = setTimeout(salir, INACT); if (Date.now() - ultimoGuardado0 > 15000) { ultimoGuardado0 = Date.now(); guardarSesion(); } };
  ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(ev => addEventListener(ev, reset, { passive: true })); reset();
}
async function restaurarSesion() {
  let g = null; try { g = JSON.parse(sessionStorage.getItem(SES) || 'null'); } catch (_) { }
  if (!g || !g.S || Date.now() - g.t > INACT) { try { sessionStorage.removeItem(SES); } catch (_) { } return false; }
  if (!puedeSitio(g.S)) { try { sessionStorage.removeItem(SES); } catch (_) { } return false; }
  S = g.S; if (S.macero && DIR.macero) { try { MAC = await A.descifrar(S.macero, DIR.macero); } catch (_) { MAC = null; } }
  try { await abrirVista(); vigilarInactividad(); const b = puedeMacero() && leerBorrador(); if (b) { mc = b; ultimoGuardado = null; renderMacero(); show('macero'); toast('Recuperamos el registro que estabas llenando.'); } return true; } catch (e) { console.error(e); S = null; try { sessionStorage.removeItem(SES); } catch (_) { } return false; }
}

/* ---------- Buzón: mensajes firmados y sellados que procesa el proceso automático ---------- */
async function enviarBuzon(tipo, datos) {
  if (!hayBuzon() || !S || !S.firma) return false;
  const msg = { uid: S.uid || S.id, tipo, datos, ts: Date.now() };
  const paq = await A.sellar(MAC.rsaPub, { msg, firma: await A.firmar(S.firma, JSON.stringify(msg)) });
  const nombre = 'entrada/' + Date.now() + '-' + A.b64(A.azar(6)).replace(/[^a-z0-9]/gi, '') + '.json';
  const r = await fetch('https://api.github.com/repos/' + MAC.buzon.repo + '/contents/' + nombre, { method: 'PUT', cache: 'no-store',
    headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + MAC.buzon.token, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: tipo, content: btoa(JSON.stringify(paq)) }) });
  if (!r.ok) throw new Error('Buzón ' + r.status);
  return true;
}

/* ---------- Cambio de contraseña ---------- */
function mostrarClave(obligatorio) {
  $('#cl-titulo').textContent = obligatorio ? 'Creá tu contraseña' : 'Cambiar contraseña';
  $('#cl-sub').textContent = obligatorio ? 'Es tu primer ingreso. Por seguridad, cambiá la contraseña inicial antes de continuar.' : 'Elegí una contraseña nueva. Vas a usarla la próxima vez que entrés.';
  $('#cl-cancelar').hidden = obligatorio; $('#cl-n1').value = $('#cl-n2').value = ''; show('clave');
}
// El cambio de contraseña se pide solo en el primer ingreso: si ya la cambió y falta aplicarla, no se vuelve a pedir
const marcaClave = async () => 'clave-pend-' + (await A.sha('clave|' + (S.uid || S.id))).slice(0, 16);
async function claveYaPedida() {
  try { const v = +localStorage.getItem(await marcaClave()); if (v && Date.now() - v < 30 * 864e5) return true; } catch (_) { }
  return !!(S.colab && window.RH && window.RH.clavePendiente && await window.RH.clavePendiente(ctxPortal()));
}
async function cambiarClave(f) {
  const n1 = $('#cl-n1').value, n2 = $('#cl-n2').value, btn = f.querySelector('[type=submit]');
  if (n1.length < 8) return toast('La contraseña debe tener al menos 8 caracteres');
  if (!/[A-Za-z]/.test(n1) || !/\d/.test(n1)) return toast('Usá letras y números');
  if (n1 !== n2) return toast('Las contraseñas no coinciden');
  if (n1 === claveIngreso) return toast('La contraseña nueva debe ser distinta a la actual');
  ocupado(btn, true);
  try {
    const uid = S.uid || S.id; let r;
    if (esAdmin() && A.hayToken()) {
      if (!D) D = await A.descifrar(S.maestra, await A.leer('datos.json'));
      D.usuarios[uid].clave = n1; D.usuarios[uid].debeCambiar = false; if (ACT) delete ACT.claves[uid];
      if (!(await guardarCon(btn, { usuarios: [uid], actividad: true, socios: [] }, 'Cambio de contraseña', 'Contraseña actualizada'))) return;
    } else if (!S.colab && !S.rh && MAC && MAC.escritura && D === null) {
      // Socios: la contraseña nueva queda activa al instante (se reescribe su propia entrada).
      // La nueva va cifrada con su llave personal para que la administración la registre y no se revierta.
      try { A.ponerToken(MAC.escritura); const dir = await A.leer('usuarios.json');
      const e = await A.entrada({ id: uid, nombre: S.nombre, rol: S.rol, socioId: S.socioId, colabId: S.colabId, debeCambiar: false, activo: true }, n1, S);
      let n = 0; Object.keys(dir.usuarios).forEach(h => { if (dir.usuarios[h].id === uid) { dir.usuarios[h] = e; n++; } }); if (!n) throw new Error('sin entrada');
      await A.guardar({ 'usuarios.json': dir, ['claves/' + uid + '.json']: { t: Date.now(), c: await A.cifrar(S.firma, { clave: n1 }) } }, 'Cambio de contraseña');
      DIR = dir; toast('Contraseña actualizada', 4000);
      } catch (e) { console.error(e); toast('Por ahora seguí usando tu contraseña actual. Más adelante podrás cambiarla desde el candado.', 7000);
        S.debeCambiar = false; try { localStorage.setItem(await marcaClave(), String(Date.now())); } catch (_) { }
        if (vistaTrasClave === 'inicio') { vistaTrasClave = null; await abrirVista(); } else show('socio'); return; }
    } else {
      if (hayBuzon()) {
        const u = { id: uid, rol: S.rol, socioId: S.socioId, activo: true, debeCambiar: false };
        const entrada = await A.entrada(u, n1, { socio: S.socio, maestra: S.maestra, macero: S.macero, firma: S.firma });
        await enviarBuzon('clave', { entrada, clave: n1 });
        toast('Listo. Tu contraseña nueva queda activa en uno o dos minutos.', 6000);
      } else if ((S.colab || S.rh) && window.RH && window.RH.enviarClave && (r = await window.RH.enviarClave(ctxPortal(), n1))) {
        if (r !== 'directo') toast('Listo. Tu contraseña nueva queda activa cuando el administrador ingrese al sistema; mientras tanto seguí usando la actual.', 8000);
      } else { // Sin canal para guardar el cambio: no se bloquea a la persona; sigue con su contraseña actual
        toast('Por ahora seguí usando tu contraseña actual. Más adelante podrás cambiarla desde el candado.', 7000);
        S.debeCambiar = false; try { localStorage.setItem(await marcaClave(), String(Date.now())); } catch (_) { }
        if (vistaTrasClave === 'inicio') { vistaTrasClave = null; await abrirVista(); } else show(esAdmin() ? 'admin' : (S.rh || S.colab) ? 'colab' : 'socio');
        return;
      }
    }
    claveIngreso = n1; S.debeCambiar = false; try { localStorage.setItem(await marcaClave(), String(Date.now())); } catch (_) { }
    if (vistaTrasClave === 'inicio') { vistaTrasClave = null; await abrirVista(); } else show(esAdmin() ? 'admin' : (S.rh || S.colab) ? 'colab' : 'socio');
  } catch (e) { console.error(e); toast('No se pudo cambiar la contraseña. Intentá de nuevo.'); }
  finally { ocupado(btn, false); }
}

/* ---------- Notificaciones web ---------- */
const b64url = s => { const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
/* ---------- Notificaciones web ---------- */
function pushCfg() {
  const dest = buzonDest(), vapid = esAdmin() && D ? D.config.vapidPublica : (MAC && MAC.vapid) || (MIO && MIO.cfg && MIO.cfg.vapidPublica), rsaPub = esAdmin() && D ? D.rsaPub : (MAC && MAC.rsaPub) || (MIO && MIO.rsaPub);
  return dest && vapid && rsaPub ? { vapid, dest, rsaPub } : null;
}
const API_DATOS = 'https://api.github.com/repos/' + A.REPO + '/contents/';
/* dest: {repo, token} del buzón privado, o {token} para la rama de datos del portal. */
const urlDe = (dest, ruta) => dest.repo ? 'https://api.github.com/repos/' + dest.repo + '/contents/' + ruta : API_DATOS + ruta;
const refDe = dest => dest.repo ? '' : 'ref=datos&';
async function ponerArchivo(ruta, obj, dest, msg) {
  const h = { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + dest.token, 'Content-Type': 'application/json' };
  const cuerpo = { message: msg, content: btoa(unescape(encodeURIComponent(JSON.stringify(obj)))) }; if (!dest.repo) cuerpo.branch = 'datos';
  let r = await fetch(urlDe(dest, ruta), { method: 'PUT', cache: 'no-store', headers: h, body: JSON.stringify(cuerpo) });
  if (r.status === 422 || r.status === 409) { const g = await fetch(urlDe(dest, ruta) + '?' + refDe(dest) + 't=' + Date.now(), { headers: h, cache: 'no-store' }); if (g.ok) { cuerpo.sha = (await g.json()).sha; r = await fetch(urlDe(dest, ruta), { method: 'PUT', cache: 'no-store', headers: h, body: JSON.stringify(cuerpo) }); } }
  if (!r.ok) throw new Error('Guardar ' + ruta + ' ' + r.status);
}
async function leerCarpeta(dest, carpeta) {
  const h = { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + dest.token };
  const r = await fetch(urlDe(dest, carpeta) + '?' + refDe(dest) + 't=' + Date.now(), { headers: h, cache: 'no-store' }); if (r.status === 404) return []; if (!r.ok) throw new Error(carpeta + ' ' + r.status);
  const out = [];
  for (const f of (await r.json()).filter(f => f.name.endsWith('.json')).sort((a, b) => a.name.localeCompare(b.name))) {
    try { const g = await fetch(urlDe(dest, f.path) + '?' + refDe(dest) + 't=1', { headers: h, cache: 'no-store' }); out.push({ path: f.path, j: JSON.parse(decodeURIComponent(escape(atob((await g.json()).content.replace(/\n/g, ''))))) }); } catch (e) { console.warn(e); }
  }
  return out;
}
async function activarNotificaciones(btn) {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return toast('Este navegador no permite notificaciones. En iPhone, primero agregá la página a la pantalla de inicio.', 7000);
  const pc = pushCfg(); if (!pc) return toast('Las notificaciones todavía no están habilitadas.');
  ocupado(btn, true);
  try {
    const perm = await Notification.requestPermission(); if (perm !== 'granted') return toast('No diste permiso para las notificaciones.');
    const reg = await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64url(pc.vapid) });
    const uid = S.uid || S.id, nombre = (await A.sha(uid + '|' + sub.endpoint)).slice(0, 24);
    await ponerArchivo('notif/subs/' + nombre + '.json', { sello: await A.sellar(pc.rsaPub, { uid, sub: sub.toJSON(), ts: Date.now() }) }, pc.dest, 'Notificaciones activadas');
    try { localStorage.setItem('notif-ok', '1'); } catch (_) { }
    closeSheet(); $$('[data-notif]').forEach(b => b.hidden = true); toast('Listo, vas a recibir las notificaciones del club en este dispositivo.', 5000);
  } catch (e) { console.error(e); const m = String(e && (e.message || e.name) || e); toast('No se pudieron activar las notificaciones (' + (/push service|AbortError|Registration failed/i.test(m) ? 'el navegador no tiene acceso al servicio de notificaciones; probá con Chrome o Edge' : /Guardar/.test(m) ? 'no se pudo guardar el registro: ' + m.replace(/.* /, '') : m) + ').', 9000); } finally { ocupado(btn, false); }
}
function notifPosible() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && !!pushCfg(); }
function botonNotif() { let ok = false; try { ok = !!localStorage.getItem('notif-ok') && Notification.permission === 'granted'; } catch (_) { } return !ok && notifPosible() && Notification.permission !== 'denied'; }
function preguntarNotif() {
  if (!botonNotif() || Notification.permission !== 'default') return;
  try { if (sessionStorage.getItem('notif-preg')) return; sessionStorage.setItem('notif-preg', '1'); const no = +localStorage.getItem('notif-no') || 0; if (Date.now() - no < 7 * 864e5) return; } catch (_) { }
  setTimeout(() => openSheet(`<h2>¿Querés recibir notificaciones del club?</h2><p class="sub">Te avisamos cuando tu estado de cuenta esté listo y de recordatorios importantes de la Tesorería. Las podés desactivar cuando quieras desde el navegador.</p>
    <div class="foot"><button type="button" class="btn btn-soft" id="notif-no">Ahora no</button><button type="button" class="btn btn-red" data-notif-si>Activar notificaciones</button></div>`), 900);
}

/* ---------- Guardado ---------- */
/* Lo que recibe cada socio: su propia información y la configuración pública, sin llaves ni datos de otros socios. */
function cfgSocio() {
  const c = Object.assign({}, D.config, { token: null, buzon: null, envios: null, notifAuto: null }); c.sesiones = {};
  for (const [n, x] of Object.entries(D.sesiones || {})) { const y = Object.assign({}, x); delete y.filas; delete y.registradoPor; delete y.macero; c.sesiones[n] = y; }
  return c;
}
async function snapshotSocio(id) { return A.cifrar(D.llaves[id], { socio: D.socios[id], cfg: cfgSocio(), rsaPub: D.rsaPub || null }); }
// Una sola vez: crea la llave del buzón (si nunca se creó) y republica el paquete que reciben los socios,
// para que puedan cambiar su contraseña, registrar ingresos y activar notificaciones
async function asegurarBuzonSocios() {
  try { if (!esAdmin() || !D || (D.rsaPub && D.macV === 2)) return;
    if (!A.hayToken()) return toast('Buzón de socios: falta el token de GitHub en Configuración.', 9000);
    if (!(D.config.buzon && D.config.buzon.repo && D.config.buzon.token)) return toast('Buzón de socios sin activar: falta el repositorio y el token del buzón en Configuración → Buzón automático.', 12000);
    if (!D.rsaPub || !D.rsaPriv) { const p = await A.parRSA(); D.rsaPub = p.pub; D.rsaPriv = p.priv; }
    D.macV = 2; await guardarCon(null, { socios: 'todos', usuarios: [] }, 'Activar buzón de socios', 'Buzón de socios activado');
  } catch (e) { console.warn('buzón socios', e); } }
async function paqueteMacero() {
  const directorio = Object.keys(D.socios).filter(id => !['inactivo', 'incobrable', 'prueba'].includes(D.socios[id].estado)).map(id => ({ id, nombre: D.socios[id].nombre })).sort((a, b) => a.nombre.localeCompare(b.nombre));
  const bz = D.config.buzon && D.config.buzon.repo && D.config.buzon.token ? { repo: D.config.buzon.repo, token: D.config.buzon.token } : null;
  return A.cifrar(D.macero, { directorio, cfg: Object.assign({}, cfgCompleta(), { token: null, envios: null, buzon: null, notifAuto: null }), buzon: bz, rsaPub: D.rsaPub || null, vapid: D.config.vapidPublica || null, escritura: D.config.token || null });
}
/* cambios: {datos, socios:[ids]|'todos', usuarios:[ids]|'todos', borrarSocios:[ids], borrarUsuarios:[ids]} */
async function persistir(c, msg) {
  const arch = {};
  if (D.maestra && DIR && DIR.v) { const rem = await A.leer('datos.json'); if (rem) { const r = await A.descifrar(D.maestra, rem); if ((r.rev || 0) !== (D.rev || 0)) { const e = new Error('conflicto'); e.conflicto = true; throw e; } } }
  D.rev = (D.rev || 0) + 1;
  const remDir = await A.leer('usuarios.json'); if (remDir) DIR = remDir;
  if (c.datos !== false) arch['datos.json'] = await A.cifrar(D.maestra, D);
  const ids = c.socios === 'todos' ? Object.keys(D.socios) : (c.socios || []);
  for (const id of ids) { if (!D.llaves[id]) D.llaves[id] = await A.nuevaLlave(); arch['socios/' + id + '.json'] = await snapshotSocio(id); }
  (c.borrarSocios || []).forEach(id => arch['socios/' + id + '.json'] = null);
  const uids = c.usuarios === 'todos' ? Object.keys(D.usuarios) : (c.usuarios || []);
  for (const uid of uids) await escribirAcceso(uid);
  (c.borrarUsuarios || []).forEach(uid => quitarAcceso(uid));
  DIR.macero = await paqueteMacero();
  if (D.finKey) DIR.fin = await A.cifrar(D.finKey, { escritura: D.config.token || null, rsaPub: D.rsaPub || null });
  if (D.proyKey) DIR.proy = await A.cifrar(D.proyKey, { escritura: D.config.token || null, rsaPub: D.rsaPub || null });
  arch['usuarios.json'] = DIR;
  if (c.actividad && ACT) arch['actividad.json'] = await A.cifrar(D.maestra, ACT);
  Object.assign(arch, c.archivos || {});
  Object.assign(arch, c.extra || {}); await A.guardar(arch, msg || 'Actualizar datos');
}
function quitarAcceso(uid) { Object.keys(DIR.usuarios).forEach(h => { if (DIR.usuarios[h].id === uid) delete DIR.usuarios[h]; }); }
async function escribirAcceso(uid) {
  const u0 = D.usuarios[uid]; quitarAcceso(uid); if (!u0) return;
  D.llavesUsuario = D.llavesUsuario || {}; if (!D.llavesUsuario[uid]) D.llavesUsuario[uid] = await A.nuevaLlave();
  const nueva = ACT && ACT.claves && ACT.claves[uid], u = Object.assign({}, u0, nueva ? { debeCambiar: false } : {});
  const admin = u.rol === 'superadmin' || u.rol === 'tesorero';
  const proyRol = u.rol === 'superadmin' ? 'admin' : (u.proy || null);
  if (proyRol && !D.proyKey) D.proyKey = await A.nuevaLlave();
  const fin = tieneFin(u); if (fin && !D.finKey) D.finKey = await A.nuevaLlave();
  const e = await A.entrada(u, nueva || u.clave, { socio: u.socioId ? D.llaves[u.socioId] : null, maestra: admin ? D.maestra : null, macero: D.macero, firma: D.llavesUsuario[uid], rh: u.rol === 'superadmin' ? D.rhKey || null : null, proy: proyRol ? D.proyKey : null, proyRol, fin: fin ? D.finKey : null });
  for (const login of [u.usuario, u.correo].concat(u.alias || []).filter(Boolean)) DIR.usuarios[await A.claveBusqueda(DIR, login)] = e;
}
async function guardarCon(btn, c, msg, ok) {
  if (!A.hayToken()) { toast('Primero guardá el token de GitHub en Tesorería → Configuración', 6000); if (esSuper()) { tab = 'config'; renderAdmin(); } return false; }
  ocupado(btn, true); toast('Guardando…', 60000);
  try { await persistir(c, msg); toast(ok || 'Cambios guardados'); return true; }
  catch (e) { console.error(e); if (e.conflicto) { toast('Hubo cambios desde otro lugar mientras tenías la página abierta. Recargá la página y volvé a hacer el cambio.', 9000); D.rev = (D.rev || 1) - 1; } else toast('No se pudo guardar. Revisá tu conexión e intentá de nuevo.'); return false; }
  finally { ocupado(btn, false); }
}

/* Sesiones que enviaron los socios maceros: se integran al estado de cuenta de cada socio al momento. */
function integrarSesion(p) {
  if (MAC && MAC.cfg) { MAC.cfg.sesiones = MAC.cfg.sesiones || {}; MAC.cfg.sesiones[p.n] = Object.assign(MAC.cfg.sesiones[p.n] || {}, { fecha: p.fecha, filas: p.filas, campos: p.campos, conv: p.conv, hora: p.hora, macero: p.macero, extraordinaria: p.extraordinaria, cobra: p.cobra, tc: p.tc, registrado: p.registrado }); }
  if (MIO && MIO.socio && MIO.cfg) { const Dx = { sesiones: MIO.cfg.sesiones = MIO.cfg.sesiones || {}, socios: { [S.socioId]: MIO.socio }, revisar: [] }; const q = Object.assign({}, p, { filas: p.filas.filter(f => f.socioId === S.socioId) }); window.Operaciones.aplicarSesion(Dx, q); delete Dx.sesiones[p.n].filas; }
}
async function sesionesEnviadas() {
  if (!S || !S.macero) return [];
  const tok = (MAC && MAC.escritura) || (D && D.config && D.config.token); if (!tok) return [];
  const out = [];
  for (const f of await leerCarpeta({ token: tok }, 'macero/sesiones')) { try { out.push(Object.assign({ path: f.path }, await A.descifrar(S.macero, f.j))); } catch (e) { console.warn(e); } }
  return out;
}

/* Registros de macero que enviaron los socios: se aplican cuando entra Tesorería o un administrador. */
async function consolidarSesiones() {
  if (!D.config.token || !D.macero) return;
  const fs = await leerCarpeta({ token: D.config.token }, 'macero/sesiones'); if (!fs.length) return;
  const ns = [], borrar = {};
  for (const f of fs) {
    try {
      const v = await A.descifrar(D.macero, f.j), u = D.usuarios[v.uid], llave = D.llavesUsuario && D.llavesUsuario[v.uid];
      if (u && u.activo !== false && v.p && v.p.n && llave && v.firma && v.firma === await A.firmar(llave, JSON.stringify(v.p))) { v.p.registradoPor = v.uid; if (u.rol === 'asociado' && !ELIGEN_MACERO.includes(v.uid)) v.p.macero = u.socioId; aplicarSesion(v.p); ns.push(v.p.n); }
    } catch (e) { console.warn(e); }
    borrar[f.path] = null;
  }
  try { await persistir({ socios: 'todos', archivos: borrar }, 'Consolidar sesiones de macero'); if (ns.length) { toast('Sesiones de macero consolidadas: ' + [...new Set(ns)].join(', ') + '.', 6000); renderAdmin(); } }
  catch (e) { console.error(e); if (e.conflicto) D.rev = (D.rev || 1) - 1; }
}
async function recibirMacero() {
  const dest = buzonDest(); if (!dest || !D.rsaPriv) return;
  const fs = await leerCarpeta(dest, 'macero/entrantes'); if (!fs.length) return;
  const ns = [], malos = [];
  for (const f of fs) {
    try {
      const v = await A.abrirSello(D.rsaPriv, f.j.sello), u = D.usuarios[v.uid], llave = D.llavesUsuario && D.llavesUsuario[v.uid];
      const valida = u && u.activo !== false && v.p && v.p.n && llave && v.firma && v.firma === await A.firmar(llave, JSON.stringify(v.p));
      if (valida) { v.p.registradoPor = v.uid; if (u.rol === 'asociado' && !ELIGEN_MACERO.includes(v.uid)) v.p.macero = u.socioId; aplicarSesion(v.p); ns.push(v.p.n); } else malos.push(f.path);
    } catch (e) { console.warn(e); malos.push(f.path); }
  }
  try {
    if (ns.length) { await persistir({ socios: 'todos' }, 'Aplicar registros de macero'); toast('Se aplicaron los registros de macero de la sesión ' + [...new Set(ns)].join(', ') + '.', 7000); renderAdmin(); }
    if (malos.length) toast(malos.length + ' registro(s) de macero no tenían una firma válida y se descartaron.', 7000);
    const h = { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + dest.token, 'Content-Type': 'application/json' };
    for (const f of fs) { const g = await fetch(urlDe(dest, f.path) + '?t=' + Date.now(), { headers: h, cache: 'no-store' }); if (g.ok) await fetch(urlDe(dest, f.path), { method: 'DELETE', headers: h, body: JSON.stringify({ message: 'Registro procesado', sha: (await g.json()).sha }) }); }
  } catch (e) { console.error(e); if (e.conflicto) D.rev = (D.rev || 1) - 1; }
}

/* ---------- Vista del socio ---------- */
function datosSocio() { return esAdmin() ? { socio: D.socios[S.socioId], cfg: cfgCompleta() } : MIO; }
function mesesDisponibles(cfg) {
  return EC.mesesPeriodo(cfg).filter(m => m <= hoy).map(m => ({ clave: m.getFullYear() + '-' + m.getMonth(), corte: EC.corteMes(m.getFullYear(), m.getMonth(), hoy), m })).reverse();
}
function renderInicieSocio() {
  const ds = datosSocio(); if (!ds || !ds.socio) return;
  const nombre = ds.socio.nombre.split(' ')[0];
  const el = $('#is-hola'); if (el) el.textContent = 'Hola, ' + nombre + '.';
  const sub = $('#is-sub'); if (sub) sub.textContent = '¿Qué querés consultar hoy?';
  const cont = $('#is-cont');
  if (cont) cont.innerHTML = `
    <div class="apps">
      <button class="app" data-go="socio">
        <span class="app-ico prc"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M7 13h4M7 17h7"/></svg><small>ESTADOS DE CUENTA</small></span>
        <span class="app-t">Mi estado de cuenta</span>
        <span class="app-d">Consultá tus cuotas, pagos y saldo pendiente.</span>
      </button>
      <a class="app" href="../the-hub/" style="text-decoration:none">
        <span class="app-ico hub"><svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><circle cx="4.5" cy="5" r="2"/><circle cx="19.5" cy="5" r="2"/><circle cx="4.5" cy="19" r="2"/><circle cx="19.5" cy="19" r="2"/><path d="M6 6.4 9.8 10M18 6.4 14.2 10M6 17.6 9.8 14M18 17.6 14.2 14"/></svg></span>
        <span class="app-t">The Hub 2030</span>
        <span class="app-d">Intranet: políticas, recursos y noticias del Club.</span>
      </a>
    </div>`;
}
function renderSocio() {
  const ds = datosSocio(); if (!ds || !ds.socio) return;
  const { socio, cfg } = ds, e = EC.calcular(socio, cfg, hoyISO);
  // Saludo por hora y frase motivacional
  const sel = $('#s-eyebrow'); if (sel) sel.textContent = saludoHora() + ',';
  const sf = $('#s-frase'); if (sf) { sf.textContent = fraseDia(S && S.id); sf.hidden = false; }
  $('#s-nombre').textContent = socio.nombre;
  $('#s-sub').textContent = 'Estado de cuenta de ' + e.mesCorte + ' · corte al ' + e.corteLarga;
  $('#s-label').textContent = 'Total por pagar al ' + e.corteLarga;
  $('#s-amount').innerHTML = bigAmount(e.totalPendiente);
  $('#s-usd').hidden = !e.usdPendiente; $('#s-usd').textContent = e.usdPendiente ? '+ US$' + fmt(e.usdPendiente).replace('₡', '') + ' por pagar en dólares' : '';
  const [c, t] = estadoPill(e.totalPendiente); $('#s-pill').className = 'pill ' + c; $('#s-pill').textContent = t;
  $('#m-amt').textContent = fmt(e.totalPendiente);
  const max = Math.max(1, e.totalPendiente), col = ['var(--azul)', 'var(--amarillo)', 'var(--rojo)'];
  $('#s-break').innerHTML = (e.totalPendiente ? `<div class="bar">${e.resumen.map((r, i) => `<i style="width:${r.pendiente / max * 100}%;background:${col[i]}"></i>`).join('')}</div>` : '') +
    e.resumen.map((r, i) => `<div class="row"><span><i class="dot" style="background:${col[i]}"></i>${r.concepto}</span><b>${i === 2 && e.usdPendiente ? (r.pendiente ? fmt(r.pendiente) + ' + ' : '') + 'US$' + fmt(e.usdPendiente).replace('₡', '') : fmt(r.pendiente)}</b></div>`).join('') +
    (e.favor ? `<div class="row"><span><i class="dot" style="background:var(--ok)"></i>Saldo a favor aplicado</span><b>-${fmt(Math.min(e.favor, e.favor - e.saldoFavor))}</b></div>` : '') + (e.saldoFavor ? `<div class="row"><span>Saldo a favor disponible</span><b>${fmt(e.saldoFavor)}</b></div>` : '') +
    `<div class="row tot"><span>Pagado en el periodo</span><b>${fmt(e.totalPagado)}</b></div>`;
  $('#s-periodo').textContent = 'Periodo ' + cfg.periodo;
  $('#s-meses').innerHTML = e.cuotas.map(q => { const k = q.pago >= cfg.cuotaMensual ? 'p' : q.pendiente ? 'd' : 'f'; return `<div class="mes ${k}">${q.mes}<small>${k === 'p' ? 'Pagada' : k === 'd' ? fmt(q.pendiente) : '—'}</small></div>`; }).join('');
  const pct = Math.round(e.asistencia * 100); $('#s-ring').style.setProperty('--v', pct); $('#s-ring-v').textContent = pct + '%';
  $('#s-asis').innerHTML = `<b>Calificación de asistencia</b><br>${e.sesionesRealizadas} sesiones registradas en el periodo.`;
  const box = $('#count');
  box.innerHTML = e.totalPendiente ? `<p class="txt" style="max-width:none">Podés pagar por SINPE Móvil al ${esc(cfg.sinpe)} o por transferencia a la cuenta del club.</p>` : '<p class="txt" style="max-width:none">Estás al día con el club. ¡Gracias por tu compromiso!</p>';
  $('#s-hist').innerHTML = mesesDisponibles(cfg).slice(0, 2).map((x, i) => {
    const h = EC.calcular(socio, cfg, x.corte), mes = EC.MES_LARGO[x.m.getMonth()];
    return `<li><div class="doc">PDF</div><div><div class="t">${mes.replace(/^./, c => c.toUpperCase())} ${x.m.getFullYear()}${i === 0 ? ' · en curso' : ''}</div><div class="d num">Por pagar ${fmt(h.totalPendiente)} · corte ${EC.corta(x.corte)}</div></div><button class="dl" data-pdfmes="${x.corte}" aria-label="Descargar estado de cuenta de ${mes}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M12 3v12m0 0-5-5m5 5 5-5M4 21h16"/></svg></button></li>`;
  }).join('');
  $('#s-macero').hidden = !puedeMacero();
  $$('[data-notif]').forEach(b => b.hidden = !botonNotif()); preguntarNotif();
}

/* ---------- Librerías bajo demanda ---------- */
const cargadas = {};
function cargar(srcs) {
  return srcs.reduce((p, src) => p.then(() => cargadas[src] || (cargadas[src] = new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { delete cargadas[src]; ko(new Error(src)); }; document.head.appendChild(s); }))), Promise.resolve());
}
const LIB_PDF = ['../lib/jspdf.umd.min.js', '../lib/jspdf.plugin.autotable.min.js', '../lib/fuentes-pdf.js'];
let logoData = null;
async function logo() {
  if (logoData) return logoData;
  const b = await (await fetch('../img/logo-color.png')).blob();
  return logoData = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
}
function bajar(blob, nombre) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
async function pdfSocios(lista, cfg, corte, btn, nombre) {
  ocupado(btn, true); toast('Generando el PDF…', 60000);
  try {
    await cargar(LIB_PDF); const lg = await logo(); let doc = null, archivo = nombre;
    lista.forEach(s => { const r = EC.generar(s, cfg, corte, lg, doc); doc = r.doc; archivo = archivo || r.archivo; });
    doc.save(archivo); toast('Listo: ' + archivo);
  } catch (e) { console.error(e); toast('No se pudo generar el PDF. Intentá de nuevo.'); } finally { ocupado(btn, false); }
}
async function excelSocios(lista, cfg, corte, btn, nombre, general) {
  ocupado(btn, true); toast('Generando el Excel…', 60000);
  try { await cargar(['../lib/exceljs.min.js', '../lib/estado-excel.js']); bajar(await EstadoExcel.generar(lista, cfg, corte, await logo(), general), nombre); toast('Listo: ' + nombre); }
  catch (e) { console.error(e); toast('No se pudo generar el Excel. Intentá de nuevo.'); } finally { ocupado(btn, false); }
}
const mesArchivo = corte => { const d = EC.corta(corte).split('-'); return d[1].replace(/^./, c => c.toUpperCase()) + '_' + d[2]; };

/* ---------- Tesorería ---------- */
let tab = 'dashboard', filtroSocios = 'activos';
function renderAdmin() {
  $$('#a-tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab));
  if (ADM && !['usuarios', 'claves'].includes(tab)) tab = 'usuarios'; if (!ADM && ['usuarios', 'claves'].includes(tab)) tab = 'dashboard';
  const adm = ADM, va = $('#v-admin'), hero = $('#v-admin .a-hero');
  if (!hero.dataset.fin) hero.dataset.fin = hero.innerHTML;
  va.classList.toggle('modo-adm', adm); $('#h-title').textContent = adm ? 'Administración' : (VACT === 'admin' ? 'Tesorería' : $('#h-title').textContent);
  if (adm) { const l = todosUsuarios(), act = l.filter(u => u.activo !== false);
    setTimeout(() => $$('[data-kfil]').forEach(x => x.classList.toggle('on', x.dataset.kfil === filtroUsu.tipo)));
    hero.innerHTML = `<span class="eyebrow">Administración</span><h1>Usuarios y contraseñas</h1><div class="kpis num"><div class="kpi kclick" data-kfil="activos" role="button" tabindex="0"><small>Usuarios activos</small><b>${act.length}</b></div><div class="kpi kclick" data-kfil="socios" role="button" tabindex="0"><small>Socios y Tesorería</small><b>${l.filter(u => !esRH(u.rol)).length}</b></div><div class="kpi kclick" data-kfil="colab" role="button" tabindex="0"><small>Colaboradores</small><b>${RHD ? l.filter(u => esRH(u.rol)).length : '…'}</b></div><div class="kpi kclick" data-kfil="sincorreo" role="button" tabindex="0"><small>Sin correo</small><b>${l.filter(u => !u.correo).length}</b></div></div>`; }
  else if (hero.dataset.fin && !hero.querySelector('#a-n')) {
    hero.innerHTML = hero.dataset.fin;
    // Inyectar saludo y frase en el hero de Tesorería
    const ey = hero.querySelector('.eyebrow'); if (ey) ey.textContent = saludoHora();
    let af = hero.querySelector('#a-frase');
    if (!af) { af = document.createElement('p'); af.id = 'a-frase'; af.className = 'a-frase rv'; hero.insertBefore(af, hero.querySelector('.kpis') || null); }
    af.textContent = fraseDia(S && S.id);
  }
  $$('.a-panel').forEach(p => p.hidden = p.id !== 'p-' + tab);
  $('#tab-usuarios').hidden = !ADM; $('#tab-config').hidden = !esSuper() || ADM; const tc = $('#tab-claves'); if (tc) tc.hidden = !ADM || !esSuper(); if (tab === 'claves' && !esSuper()) tab = 'usuarios';
  const ids = Object.keys(D.socios), act = ids.filter(id => ['activo', 'vitalicio'].includes(D.socios[id].estado || 'activo'));
  const tot = id => EC.calcular(D.socios[id], cfgCompleta(), hoyISO).totalPendiente;
  const ok = act.filter(id => tot(id) === 0).length;
  if (!adm) { $('#a-n').textContent = act.length; $('#a-tot').textContent = fmt(ids.reduce((a, id) => a + tot(id), 0));
  $('#a-ok').textContent = ok + ' de ' + act.length; $('#a-meter').style.width = (act.length ? ok / act.length * 100 : 0) + '%'; }
  const rev = revisiones(); $('#rev-n').textContent = rev.length; $('#rev-n').hidden = !rev.length;
  ({ dashboard: renderDashboard, notificaciones: renderNotif, socios: renderSocios, sesiones: renderSesiones, revision: renderRevision, pagos: renderPagos, descargas: renderDescargas, montos: renderMontos, usuarios: renderUsuarios, claves: renderClaves, config: renderConfig })[tab]();
}
/* Dashboard mejorado: estado actual + línea de morosidad + ranking de puntualidad + historial de pagos */
function renderDashboard() {
  const cfg = cfgCompleta();
  const activos = Object.keys(D.socios).filter(id => ['activo', 'vitalicio', 'porConfirmar'].includes(D.socios[id].estado || 'activo'));
  const filas = activos.map(id => {
    const s = D.socios[id], e = EC.calcular(s, cfg, hoyISO), meses = e.cuotas.filter(c => c.usado && c.pendiente > 0).length;
    return { id, nombre: s.nombre, e, meses, total: e.totalPendiente };
  }).sort((a, b) => b.meses - a.meses || b.total - a.total || a.nombre.localeCompare(b.nombre));

  const noVotan = filas.filter(f => f.meses >= 3), conDeuda = filas.filter(f => f.total > 0), alDia = filas.length - conDeuda.length;
  const totalDeuda = filas.reduce((a, f) => a + f.total, 0), totalUSD = filas.reduce((a, f) => a + (f.e.usdPendiente || 0), 0);

  // ---- Meses del periodo pasados ----
  const mesesP = EC.mesesPeriodo(cfg).filter(m => m <= hoy);
  const nomMes = m => EC.MES_LARGO[m.getMonth()].slice(0,3).replace(/^./, c => c.toUpperCase()) + ' ' + String(m.getFullYear()).slice(2);

  // ---- Línea de morosidad mensual ----
  const histMora = mesesP.map(m => {
    const corte = EC.corteMes(m.getFullYear(), m.getMonth(), hoy);
    const tot = activos.reduce((s, id) => s + EC.calcular(D.socios[id], cfg, corte).totalPendiente, 0);
    return { mes: nomMes(m), tot };
  });

  // ---- Ranking de puntualidad: % meses al día desde ingreso ----
  const ranking = activos.map(id => {
    const s = D.socios[id];
    let total = 0, alDiaM = 0;
    mesesP.forEach(m => {
      const corte = EC.corteMes(m.getFullYear(), m.getMonth(), hoy);
      const e = EC.calcular(s, cfg, corte);
      const aplica = e.cuotas.some(c => c.usado);
      if (!aplica) return;
      total++;
      if (e.totalPendiente === 0) alDiaM++;
    });
    const pct = total ? Math.round(alDiaM / total * 100) : 0;
    return { id, nombre: s.nombre, pct, alDiaM, total };
  }).filter(r => r.total > 0).sort((a, b) => b.pct - a.pct || b.alDiaM - a.alDiaM || a.nombre.localeCompare(b.nombre));

  // ---- Historial de pagos: cuotas pagadas + otrasCuotas ----
  const pagosH = [];
  activos.forEach(id => {
    const s = D.socios[id];
    // Cuotas de membresía pagadas
    Object.entries(s.cuotas || {}).forEach(([mes, p]) => {
      if (p && +p.pago) pagosH.push({ fecha: p.fecha || '', nombre: s.nombre, concepto: 'Membresía ' + mes, monto: +p.pago, medio: p.medio || '—' });
    });
    // Pagos extras (otrasCuotas)
    (s.otrasCuotas || []).forEach(p => {
      if (p.monto < 0) pagosH.push({ fecha: p.fecha || '', nombre: s.nombre, concepto: p.concepto || 'Pago', monto: -p.monto, medio: p.medio || '—' });
    });
  });
  pagosH.sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));

  // ---- SVG línea de morosidad ----
  const svgMora = (() => {
    if (histMora.length < 2) return '<p class="muted">Todavía no hay suficientes meses para la gráfica.</p>';
    const W = 560, H = 160, ml = 64, mr = 12, mt = 10, mb = 28;
    const iw = W - ml - mr, ih = H - mt - mb;
    const maxV = Math.max(1, ...histMora.map(h => h.tot));
    const x = i => ml + i / (histMora.length - 1) * iw;
    const y = v => mt + ih - v / maxV * ih;
    const pts = histMora.map((h, i) => `${x(i)},${y(h.tot)}`).join(' ');
    const area = `M${x(0)},${y(0)} ` + histMora.map((h, i) => `L${x(i)},${y(h.tot)}`).join(' ') + ` L${x(histMora.length-1)},${mt+ih} L${x(0)},${mt+ih} Z`;
    const ticks = histMora.map((h, i) => i % Math.max(1, Math.floor(histMora.length / 6)) === 0 ? `<text x="${x(i)}" y="${H - 6}" text-anchor="middle" fill="#667085" font-size="10">${h.mes}</text>` : '').join('');
    const yticks = [0, 0.25, 0.5, 0.75, 1].map(f => {
      const v = maxV * f, yy = y(v);
      const lbl = v >= 1e6 ? (v/1e6).toFixed(1)+'M' : v >= 1000 ? Math.round(v/1000)+'k' : Math.round(v);
      return `<line x1="${ml}" x2="${W-mr}" y1="${yy}" y2="${yy}" stroke="#e3e6eb"/><text x="${ml-6}" y="${yy+4}" text-anchor="end" fill="#667085" font-size="10">${lbl}</text>`;
    }).join('');
    const dots = histMora.map((h, i) => `<circle cx="${x(i)}" cy="${y(h.tot)}" r="3.5" fill="var(--azul)" stroke="#fff" stroke-width="1.5"><title>${h.mes}: ${fmt(h.tot)}</title></circle>`).join('');
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block">
      <defs><linearGradient id="mg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--azul)" stop-opacity=".18"/><stop offset="100%" stop-color="var(--azul)" stop-opacity="0"/></linearGradient></defs>
      ${yticks}${ticks}
      <path d="${area}" fill="url(#mg)"/>
      <polyline points="${pts}" fill="none" stroke="var(--azul)" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
      ${dots}</svg>`;
  })();

  const max = Math.max(1, ...filas.map(f => f.total));
  $('#dash').innerHTML = `
  <div class="tools" style="padding:18px 22px 0"><h2>Dashboard de Tesorería</h2><span class="muted">Corte al ${esc(EC.larga(hoyISO))}</span></div>

  <div class="dash-kpis" style="padding:14px 22px">
    <div class="dash-kpi"><small>Socios activos</small><b>${filas.length}</b></div>
    <div class="dash-kpi bien"><small>Al día hoy</small><b>${alDia}</b></div>
    <div class="dash-kpi mal"><small>No pueden votar</small><b>${noVotan.length}</b></div>
    <div class="dash-kpi"><small>Total por cobrar</small><b class="num" style="font-size:1.1rem;white-space:nowrap">${fmt(totalDeuda)}</b>${totalUSD ? `<span class="usd-mini">+ US$${fmt(totalUSD).replace('₡','')}</span>` : ''}</div>
  </div>

  <div class="dash-ed" style="padding:0 22px 14px"><label for="dash-sel">Editar el estado de cuenta de</label><select class="input" id="dash-sel" style="max-width:280px"><option value="">Elegí un socio…</option>${Object.keys(D.socios).sort((a,b)=>D.socios[a].nombre.localeCompare(D.socios[b].nombre)).map(id=>`<option value="${id}">${esc(D.socios[id].nombre)}</option>`).join('')}</select><button type="button" class="btn btn-blue" id="dash-ed">Editar</button></div>

  <div style="padding:0 22px 6px"><h3 style="font-size:.95rem;margin:0 0 10px;font-weight:700;color:var(--fg)">Morosidad acumulada por mes <span class="muted" style="font-weight:400;font-size:.82rem">(desde inicio del periodo)</span></h3>
    ${svgMora}
  </div>

  <div style="display:grid;grid-template-columns:1fr 1fr;gap:0;border-top:1px solid var(--line);margin-top:14px">
    <div style="padding:18px 22px;border-right:1px solid var(--line)">
      <h3 style="font-size:.95rem;margin:0 0 12px;font-weight:700">Ranking de puntualidad</h3>
      <ul style="list-style:none;margin:0;padding:0">
        ${ranking.slice(0,10).map((r,i)=>`<li style="display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid var(--line)">
          <span style="width:20px;text-align:right;color:var(--muted);font-size:.82rem">${i+1}</span>
          <span style="flex:1;font-size:.88rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(r.nombre)}</span>
          <span style="width:56px;background:var(--surface-2);border-radius:6px;overflow:hidden;height:8px"><span style="display:block;height:100%;width:${r.pct}%;background:${r.pct===100?'var(--ok)':r.pct>=70?'var(--azul)':'var(--bad)'}"></span></span>
          <span class="num" style="width:36px;text-align:right;font-size:.82rem;font-weight:700;color:${r.pct===100?'var(--ok)':r.pct>=70?'var(--azul)':'var(--bad)'}">${r.pct}%</span>
        </li>`).join('')}
        ${ranking.length>10?`<li style="padding:6px 0 0;color:var(--muted);font-size:.82rem">…y ${ranking.length-10} socios más</li>`:''}
      </ul>
    </div>
    <div style="padding:18px 22px">
      <h3 style="font-size:.95rem;margin:0 0 12px;font-weight:700">Estado actual por socio</h3>
      <p style="font-size:.8rem;color:var(--muted);margin:0 0 8px">Ordenados de mayor a menor deuda. Con ≥3 meses pendientes no pueden votar.</p>
      <ul class="dash-list" style="max-height:340px;overflow:auto">${filas.map((f,i)=>{
        const v = f.meses>=3?['no','No puede votar']:f.meses===2?['casi','2 meses pendientes']:['si',f.total?'Puede votar':'Al día'];
        return `<li style="grid-template-columns:22px 1fr auto auto;padding:7px 0"><span class="n">${i+1}</span>
          <span class="who" style="min-width:0"><b style="font-size:.88rem">${esc(f.nombre)}</b></span>
          <span class="barc" style="width:70px"><span class="bar"><i style="width:${f.total/max*100}%"></i></span></span>
          <span class="tot" style="text-align:right;min-width:90px"><span class="num" style="font-size:.88rem;white-space:nowrap">${fmt(f.total)}</span><br><span class="voto ${v[0]}" style="font-size:.72rem">${v[1]}</span><br><button type="button" class="mini" data-edsocio="${f.id}" style="margin-top:3px">Editar</button></span></li>`;
      }).join('')||'<li class="empty">Sin socios activos.</li>'}</ul>
    </div>
  </div>

  <div style="padding:18px 22px;border-top:1px solid var(--line)">
    <h3 style="font-size:.95rem;margin:0 0 12px;font-weight:700">Historial de pagos recibidos <span class="muted" style="font-weight:400;font-size:.82rem">(${pagosH.length} registros)</span></h3>
    ${pagosH.length ? `<div style="max-height:320px;overflow:auto;border:1px solid var(--line);border-radius:10px">
      <table style="width:100%;border-collapse:collapse;font-size:.82rem">
        <thead><tr style="position:sticky;top:0;background:var(--surface-2)"><th style="padding:7px 10px;text-align:left;font-weight:600">Fecha</th><th style="padding:7px 10px;text-align:left;font-weight:600">Socio</th><th style="padding:7px 10px;text-align:left;font-weight:600">Concepto</th><th style="padding:7px 10px;text-align:left;font-weight:600">Medio</th><th style="padding:7px 10px;text-align:right;font-weight:600">Monto</th></tr></thead>
        <tbody>${pagosH.map(p=>`<tr style="border-top:1px solid var(--line)"><td style="padding:6px 10px;white-space:nowrap;color:var(--muted)">${esc(EC.corta(p.fecha)||'—')}</td><td style="padding:6px 10px">${esc(p.nombre)}</td><td style="padding:6px 10px">${esc(p.concepto)}</td><td style="padding:6px 10px">${esc(p.medio)}</td><td style="padding:6px 10px;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap">${fmt(p.monto)}</td></tr>`).join('')}</tbody>
      </table></div>` : '<p class="muted">No hay pagos registrados todavía.</p>'}
  </div>`;
}
function renderSocios() {
  const q = normal($('#a-q').value), cfg = cfgCompleta();
  const lista = Object.keys(D.socios).map(id => ({ id, s: D.socios[id] })).filter(x => {
    const e = x.s.estado || 'activo';
    return (filtroSocios === 'todos' || (filtroSocios === 'activos' ? ['activo', 'vitalicio', 'porConfirmar'].includes(e) : e === filtroSocios)) && normal(x.s.nombre + ' ' + (x.s.correo || '')).includes(q);
  }).sort((a, b) => a.s.nombre.localeCompare(b.s.nombre));
  $('#a-rows').innerHTML = `<li class="hd"><span>Socio</span><span>Ingreso</span><span>Estado</span><span style="text-align:right">Por pagar</span><span style="text-align:right">Acciones</span></li>` +
    (lista.map(({ id, s }, i) => {
      const t = EC.calcular(s, cfg, hoyISO).totalPendiente, [c, tx] = estadoPill(t), est = s.estado || 'activo';
      return `<li><div class="who"><span class="av" style="background:${avColors[i % 5]}">${esc(ini(s.nombre))}</span><div style="min-width:0"><b>${esc(s.nombre)}</b><span>${esc(s.correo || 'Sin correo')}</span></div></div>
      <div class="pass">${s.ingreso ? EC.corta(s.ingreso) : '—'}</div>
      <div class="stt">${est === 'activo' ? `<span class="pill ${c}">${tx}</span>` : `<span class="pill ${est === 'incobrable' ? 'bad' : 'warn'}">${ESTADOS[est]}</span>`}</div>
      <div class="money num">${est === 'juvenil' ? 'Sin estado de cuenta' : fmt(t)}<small>${est === 'juvenil' ? 'Ver reporte de aportes' : 'Corte ' + EC.corta(hoyISO)}</small></div>
      <div class="acts">${est === 'juvenil' ? '' : `<button class="ibtn up" data-pdfsocio="${id}" title="Estado de cuenta en PDF" aria-label="PDF de ${esc(s.nombre)}">PDF</button><button class="ibtn" data-xlsocio="${id}" title="Estado de cuenta en Excel" aria-label="Excel de ${esc(s.nombre)}">XLS</button>`}<button class="ibtn" data-edsocio="${id}" title="Editar" aria-label="Editar a ${esc(s.nombre)}">✎</button></div></li>`;
    }).join('') || `<li class="empty">No hay socios en esta lista.</li>`);
}
function sesionesLista() { const c = D.config, o = []; for (let n = +c.sesionInicial; n <= +c.sesionFinal; n++) o.push(n); return o; }
function renderSesiones() {
  $('#ses-rows').innerHTML = sesionesLista().map(n => {
    const m = D.sesiones[n] || {}, reg = !!m.registrado, p = reg ? Object.values(D.socios).filter(s => s.sesiones && s.sesiones[n] && s.sesiones[n].asistencia === 'A').length : 0;
    const pasada = m.fecha && m.fecha <= hoyISO;
    return `<li class="ses-row"><b class="num">${n}</b>
      <input class="input" type="date" data-sfecha="${n}" value="${esc(m.fecha || '')}" aria-label="Fecha de la sesión ${n}">
      <input class="input" type="time" data-shora="${n}" value="${esc(m.hora || '19:00')}" aria-label="Hora de la sesión ${n}">
      <label class="chk"><input type="checkbox" data-sextra="${n}" ${m.extraordinaria ? 'checked' : ''}> Extraordinaria</label>
      <label class="chk"><input type="checkbox" data-scobra="${n}" ${m.cobra === false ? 'checked' : ''}> Sin cobro</label>
      <span class="pill ${reg ? 'ok' : pasada ? 'bad' : 'warn'}">${reg ? p + ' presentes' : pasada ? 'Sin registrar' : 'Programada'}</span>
      <div class="acts"><button class="mini" data-sguardar="${n}">Guardar</button><button class="mini" data-sasis="${n}">${reg ? 'Editar asistencia' : 'Pasar lista'}</button>${reg && m.filas ? `<button class="mini" data-pdfses="${n}">PDF</button>` : ''}</div></li>`;
  }).join('');
}
function revisiones() {
  const out = [], cfg = cfgCompleta();
  sesionesLista().forEach(n => {
    const m = D.sesiones[n] || {};
    if (m.fecha && m.fecha <= hoyISO && !m.registrado) out.push({ t: `Sesión ${n} (${EC.corta(m.fecha)}) sin asistencia registrada.`, go: 'ses' + n });
    if (!m.fecha && n <= Math.max(0, ...Object.keys(D.sesiones).filter(k => D.sesiones[k].fecha).map(Number))) out.push({ t: `Sesión ${n} sin fecha.`, go: 'ses' + n });
    if (m.registrado && m.cobra !== false) Object.keys(D.socios).forEach(id => {
      const s = D.socios[id], e = s.estado || 'activo';
      if (['activo', 'vitalicio', 'porConfirmar'].includes(e) && (!s.ingreso || s.ingreso <= m.fecha) && !(s.sesiones && s.sesiones[n])) out.push({ t: `${s.nombre} no tiene registro en la sesión ${n}.`, go: 'soc' + id });
    });
  });
  Object.keys(D.socios).forEach(id => { const s = D.socios[id];
    if (s.estado === 'porConfirmar') out.push({ t: `${s.nombre}: confirmar si es socio y su fecha de ingreso.`, go: 'soc' + id });
    if ((s.estado || 'activo') === 'activo' && !Object.values(D.usuarios).some(u => u.socioId === id)) out.push({ t: `${s.nombre} todavía no tiene usuario para entrar.`, go: 'usu' });
  });
  if (!D.config.token) out.unshift({ t: 'Falta el token de GitHub: sin él no se pueden guardar cambios. Agregalo en Configuración.', go: 'cfg' });
  if (!cfg.iban) out.push({ t: 'Falta el IBAN de la cuenta del club en Montos y datos.', go: 'mon' });
  (D.revisar || []).forEach((r, i) => out.push({ t: r.texto, nota: i }));
  return out;
}
/* ---- Buzón de pagos sellados ---- */
let pagosEntrantes = [];
async function cargarPagos() {
  if (!D || !D.rsaPriv || !D.config || !D.config.token) return;
  pagosEntrantes = [];
  try {
    const fs = await leerCarpeta({ token: D.config.token }, 'pagos/entrantes');
    for (const f of fs) {
      try {
        const v = await A.abrirSello(D.rsaPriv, f.j.sello);
        pagosEntrantes.push(Object.assign({ _path: f.path }, v));
      } catch (e) { console.warn('pago ilegible', f.path, e); }
    }
  } catch (e) { console.warn('cargarPagos', e); }
  const n = pagosEntrantes.length;
  $('#pag-n').textContent = n; $('#pag-n').hidden = !n;
}
function renderPagos() {
  const wrap = $('#pagos-wrap');
  if (!pagosEntrantes.length) {
    wrap.innerHTML = '<h2>Pagos por aplicar</h2><p class="muted">No hay pagos pendientes en el buzón.</p>'; return;
  }
  const socios = Object.keys(D.socios).map(id => ({ id, nombre: D.socios[id].nombre })).sort((a, b) => a.nombre.localeCompare(b.nombre));
  wrap.innerHTML = `<h2>Pagos por aplicar <span class="badge-n" style="display:inline-flex">${pagosEntrantes.length}</span></h2>
    <p class="muted">Estos pagos llegaron por el buzón sellado. Revisá cada uno y aplicalo o descartalo.</p>
    ${pagosEntrantes.map((p, i) => {
      const fmtM = n => '₡' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
      const socioMatch = socios.find(s => s.nombre.toLowerCase().includes((p.socio || '').toLowerCase().split(' ')[0].toLowerCase()));
      return `<div class="card" style="margin-bottom:14px" id="pago-card-${i}">
        <div class="tools" style="margin-bottom:8px"><h3 style="font-size:1rem">${esc(p.socio || 'Socio no identificado')}</h3><span class="pill ok">${fmtM(p.monto)}</span></div>
        <dl class="pago-dl">
          <dt>Fecha</dt><dd>${esc(p.fecha || '—')}</dd>
          <dt>Medio</dt><dd>${esc(p.medio || '—')}</dd>
          <dt>Referencia</dt><dd class="num">${esc(p.ref || '—')}</dd>
          <dt>Descripción</dt><dd>${esc(p.desc || '—')}</dd>
          ${p.foto ? `<dt>Foto</dt><dd><a href="${esc(p.foto)}" target="_blank" rel="noopener">Ver comprobante</a></dd>` : ''}
        </dl>
        <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <label style="font-size:.88rem;color:var(--muted)">Aplicar a:</label>
          <select class="input" id="pago-soc-${i}" style="max-width:220px">
            <option value="">Elegí el socio…</option>
            ${socios.map(s => `<option value="${s.id}"${socioMatch && socioMatch.id === s.id ? ' selected' : ''}>${esc(s.nombre)}</option>`).join('')}
          </select>
          <input class="input" id="pago-desc-${i}" placeholder="Descripción del pago" value="${esc(p.desc || '')}" style="max-width:220px">
          <button class="btn btn-blue" data-aplicar="${i}">Aplicar</button>
          <button class="btn btn-soft" data-descartar="${i}">Descartar</button>
        </div>
      </div>`;
    }).join('')}`;
}
async function aplicarPago(idx) {
  const p = pagosEntrantes[idx];
  const socId = $(`#pago-soc-${idx}`).value, desc = $(`#pago-desc-${idx}`).value.trim();
  if (!socId) { toast('Elegí el socio al que aplicar el pago.'); return; }
  const soc = D.socios[socId]; if (!soc) return;
  const btn = $(`[data-aplicar="${idx}"]`); ocupado(btn, true);
  try {
    // Registrar el pago en el estado de cuenta del socio
    if (!soc.otrasCuotas) soc.otrasCuotas = [];
    soc.otrasCuotas.push({ concepto: desc || p.desc || 'Pago recibido', monto: -(Number(p.monto) || 0), fecha: p.fecha || hoyISO, medio: p.medio || 'SINPE Móvil', ref: p.ref || '', ts: Date.now() });
    // Borrar el archivo del buzón
    const borrar = {}; borrar[p._path] = null;
    if (await guardarCon(btn, { socios: [socId], archivos: borrar }, 'Aplicar pago ' + soc.nombre, 'Pago aplicado a ' + soc.nombre)) {
      pagosEntrantes.splice(idx, 1);
      const n = pagosEntrantes.length; $('#pag-n').textContent = n; $('#pag-n').hidden = !n;
      renderPagos();
    }
  } catch (e) { console.error(e); toast('Error al aplicar el pago.'); } finally { ocupado(btn, false); }
}
async function descartarPago(idx) {
  const p = pagosEntrantes[idx];
  if (!confirm('¿Descartás este pago? No se va a aplicar a ningún estado de cuenta.')) return;
  const btn = $(`[data-descartar="${idx}"]`); ocupado(btn, true);
  try {
    const borrar = {}; borrar[p._path] = null;
    if (await guardarCon(btn, { archivos: borrar }, 'Descartar pago', 'Pago descartado')) {
      pagosEntrantes.splice(idx, 1);
      const n = pagosEntrantes.length; $('#pag-n').textContent = n; $('#pag-n').hidden = !n;
      renderPagos();
    }
  } catch (e) { console.error(e); toast('Error al descartar el pago.'); } finally { ocupado(btn, false); }
}

function renderRevision() {
  const r = revisiones();
  $('#rev-rows').innerHTML = r.length ? r.map(x => `<li><span>${esc(x.t)}</span>${x.nota != null ? `<button class="mini" data-resuelto="${x.nota}">Marcar resuelto</button>` : x.go ? `<button class="mini" data-ir="${esc(x.go)}">Revisar</button>` : ''}</li>`).join('') : '<li class="empty">No hay detalles pendientes.</li>';
}
function renderDescargas() {
  const meses = mesesDisponibles(cfgCompleta());
  $('#dl-mes').innerHTML = meses.map((x, i) => `<option value="${x.corte}">${EC.MES_LARGO[x.m.getMonth()].replace(/^./, c => c.toUpperCase())} ${x.m.getFullYear()}${i === 0 ? ' (en curso)' : ''} · corte ${EC.corta(x.corte)}</option>`).join('');
  $('#dl-socio').innerHTML = `<option value="">Todos los socios (consolidado)</option>` + Object.keys(D.socios).filter(id => D.socios[id].estado !== 'juvenil').sort((a, b) => D.socios[a].nombre.localeCompare(D.socios[b].nombre)).map(id => `<option value="${id}">${esc(D.socios[id].nombre)}${D.socios[id].estado === 'incobrable' ? ' · incobrable' : ''}</option>`).join('');
}
function descargaElegida(tipo, btn) {
  const corte = $('#dl-mes').value, id = $('#dl-socio').value, cfg = cfgCompleta(), inc = $('#dl-inc').checked;
  const lista = id ? [D.socios[id]] : Object.keys(D.socios).map(k => D.socios[k]).filter(s => s.estado !== 'inactivo' && s.estado !== 'juvenil' && (inc || s.estado !== 'incobrable')).sort((a, b) => a.nombre.localeCompare(b.nombre));
  if (!lista.length) return toast('No hay socios para descargar');
  const base = id ? EC.nombreArchivo(lista[0], corte).replace('.pdf', '') : 'Estados_de_cuenta_' + mesArchivo(corte);
  tipo === 'pdf' ? pdfSocios(lista, cfg, corte, btn, base + '.pdf') : excelSocios(lista, cfg, corte, btn, base + '.xlsx', !id);
}
/* Paquete mensual para Power Automate: un PDF por socio + envio.xlsx (tabla «Envio»). */
async function paqueteEnvio(btn) {
  const corte = $('#dl-mes').value, cfg = cfgCompleta(), inc = $('#dl-inc').checked;
  const lista = Object.keys(D.socios).map(k => D.socios[k]).filter(s => !['inactivo', 'juvenil', 'prueba'].includes(s.estado) && (inc || s.estado !== 'incobrable')).sort((a, b) => a.nombre.localeCompare(b.nombre));
  ocupado(btn, true); toast('Armando el paquete…', 120000);
  try {
    await cargar(LIB_PDF.concat('../lib/jszip.min.js', '../lib/exceljs.min.js')); const lg = await logo(), zip = new JSZip(), filas = [], mes = EC.corteMes ? mesArchivo(corte) : corte;
    const correoDe = s => s.correo || (Object.values(D.usuarios).find(u => D.socios[u.socioId] === s && u.correo) || {}).correo || '';
    for (const s of lista) {
      const r = EC.generar(s, cfg, corte, lg); zip.file(r.archivo, r.doc.output('arraybuffer'));
      filas.push([s.nombre, correoDe(s), r.archivo, r.estado.totalPendiente, r.estado.usdPendiente || 0, EC.MES_LARGO[new Date(corte + 'T12:00:00').getMonth()] + ' ' + corte.slice(0, 4), 'No']);
    }
    const wb = new ExcelJS.Workbook(), ws = wb.addWorksheet('Envio');
    ws.addTable({ name: 'Envio', ref: 'A1', headerRow: true, style: { theme: 'TableStyleMedium2', showRowStripes: true },
      columns: ['Nombre', 'Correo', 'Archivo', 'Saldo', 'Dolares', 'Mes', 'Enviado'].map(n => ({ name: n, filterButton: true })), rows: filas });
    ws.columns = [{ width: 34 }, { width: 32 }, { width: 26 }, { width: 14, style: { numFmt: '"₡"#,##0.00' } }, { width: 12, style: { numFmt: '"US$"#,##0.00' } }, { width: 18 }, { width: 10 }];
    zip.file('envio.xlsx', await wb.xlsx.writeBuffer());
    const blob = await zip.generateAsync({ type: 'blob' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'Envio_estados_' + mes + '.zip'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    const sin = filas.filter(f => !f[1]).length;
    toast(`Listo: ${filas.length} estados de cuenta.` + (sin ? ` Ojo: ${sin} socios no tienen correo; agregalo en su ficha.` : ''), 9000);
  } catch (e) { console.error(e); toast('No se pudo armar el paquete. Intentá de nuevo.'); } finally { ocupado(btn, false); }
}
/* Envío de estados de cuenta desde el correo institucional (Microsoft Graph, permiso Mail.Send). */
function listaEnvio() {
  const inc = $('#dl-inc').checked, correoDe = s => s.correo || (Object.values(D.usuarios).find(u => D.socios[u.socioId] === s && u.correo) || {}).correo || '';
  return Object.keys(D.socios).map(k => D.socios[k]).filter(s => !['inactivo', 'juvenil', 'prueba'].includes(s.estado) && (inc || s.estado !== 'incobrable')).sort((a, b) => a.nombre.localeCompare(b.nombre)).map(s => ({ s, correo: correoDe(s) }));
}
// Microsoft: la ventana de inicio de sesión debe abrirse en el mismo toque, sin esperas antes; por eso MSAL se prepara al abrir el modal
let MSAPP = null;
function msApp() { const c = D.config; if (!MSAPP && window.msal) MSAPP = new msal.PublicClientApplication({ auth: { clientId: c.msClientId, authority: 'https://login.microsoftonline.com/' + c.msTenantId, redirectUri: location.origin + location.pathname.replace(/[^/]*$/, '') + 'blank.html' }, cache: { cacheLocation: 'sessionStorage' } }); return MSAPP; }
async function tokenMS(req) { const app = msApp(), cuenta = app.getAllAccounts()[0];
  if (!cuenta) return app.acquireTokenPopup(req); // primera llamada, dentro del toque
  try { return await app.acquireTokenSilent(Object.assign({ account: cuenta }, req)); } catch (_) { return app.acquireTokenPopup(req); } }
function prepararCorreo() {
  if (!D.config.msClientId || !D.config.msTenantId) return toast('Falta configurar Microsoft en «Montos y datos» (Id. de aplicación y de directorio).', 8000);
  MSAPP = null; cargar(LIB_PDF.concat('../lib/msal-browser.min.js')).then(msApp).catch(() => { });
  const l = listaEnvio(), con = l.filter(x => x.correo), sin = l.filter(x => !x.correo), mes = $('#dl-mes').selectedOptions[0].textContent.split(' · ')[0].replace(' (en curso)', '');
  openSheet(`<h2>Enviar estados de cuenta de ${esc(mes)}</h2><p class="sub">Se envían desde tu correo institucional, con el PDF de cada socio adjunto y los datos actuales del portal.</p>
    <p><b>${con.length}</b> socios recibirán su estado de cuenta.${sin.length ? ` <b>${sin.length}</b> no tienen correo y no se les envía: ${esc(sin.map(x => x.s.nombre.split(' ').slice(0, 2).join(' ')).join(', '))}.` : ''}</p>
    <div class="field"><label for="mail-cc">Con copia a</label><input class="input" id="mail-cc" value="${esc(D.config.mailCC || '')}" placeholder="correo1@…, correo2@…"></div>
    <div class="field"><label for="mail-nota">Nota para este envío (sale en el correo y en el PDF)</label><textarea class="input" id="mail-nota" rows="2" placeholder="Opcional">${esc(D.config.notaEnvio || '')}</textarea></div>
    <ul class="regs" style="max-height:32vh;overflow:auto">${con.map(x => `<li><div><div class="t">${esc(x.s.nombre)}</div><div class="d">${esc(x.correo)}</div></div></li>`).join('')}</ul>
    <div class="foot"><button type="button" class="btn btn-soft" data-close>Cancelar</button><button type="button" class="btn btn-red" id="mail-ok" ${con.length ? '' : 'disabled'}>Enviar ${con.length} correos</button></div>`, true);
}
async function enviarCorreos(btn) {
  const c = D.config, nota = ($('#mail-nota') || {}).value ? $('#mail-nota').value.trim() : '', ccs = (($('#mail-cc') || {}).value || '').split(/[,;\s]+/).map(x => x.trim()).filter(x => /@/.test(x)), corte = $('#dl-mes').value, cfg = Object.assign(cfgCompleta(), { notaEnvio: nota }), mes = $('#dl-mes').selectedOptions[0].textContent.split(' · ')[0].replace(' (en curso)', ''), l = listaEnvio().filter(x => x.correo);
  if (!msApp()) return toast('Esperá un segundo a que cargue Microsoft y volvé a tocar Enviar.');
  let tokP; try { tokP = tokenMS({ scopes: ['Mail.Send'] }); } catch (e) { return toast('No se pudo conectar con Microsoft: ' + e.message, 8000); }
  ocupado(btn, true);
  if (nota !== (c.notaEnvio || '') || ccs.join(', ') !== (c.mailCC || '')) { c.notaEnvio = nota; c.mailCC = ccs.join(', '); try { await persistir({ socios: [] }, 'Datos del envío por correo'); } catch (e) { console.warn(e); } }
  try {
    await cargar(LIB_PDF);
    const tok = await tokP;
    const lg = await logo(), ok = [], mal = [], portal = location.origin + location.pathname;
    let firma = null; try { const fb = await (await fetch('../img/firma-tesoreria.gif', { cache: 'no-store' })).arrayBuffer(); let bs = ''; new Uint8Array(fb).forEach(b => bs += String.fromCharCode(b)); firma = btoa(bs); } catch (_) { }
    for (let i = 0; i < l.length; i++) {
      const x = l[i]; btn.textContent = `Enviando ${i + 1} de ${l.length}…`;
      try {
        const r = EC.generar(x.s, cfg, corte, lg), e = r.estado, b64 = r.doc.output('datauristring').split(',')[1];
        const html = `<p>Hola ${esc(x.s.nombre.split(' ')[0])},</p><p>Adjunto encontrarás tu estado de cuenta de <b>${esc(mes)}</b>.</p><p>Saldo por pagar: <b>${fmt(e.totalPendiente)}</b>${e.usdPendiente ? ' + <b>US$' + fmt2(e.usdPendiente) + '</b>' : ''}.</p>${nota ? `<p style="padding:10px 14px;border-left:4px solid #fedd00;background:#fff8d6;color:#5a4400"><b>Nota:</b> ${esc(nota)}</p>` : ''}<p>Podés pagar por SINPE Móvil al ${esc(c.sinpe || '')} y ver el detalle en el portal: <a href="${portal}">${portal}</a></p><p>Saludos,</p>${firma ? '<p><img src="cid:firma-tesoreria" alt="David Solís · Tesorero · Club Activo 20-30 Internacional de San José #532" width="600" style="max-width:100%;height:auto"></p>' : `<p>${esc(c.tesoreria || 'Tesorería')} · ${esc(c.club || '')}</p>`}`;
        const res = await fetch('https://graph.microsoft.com/v1.0/me/sendMail', { method: 'POST', headers: { Authorization: 'Bearer ' + tok.accessToken, 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: { subject: `Estado de cuenta de ${mes} · ${c.club || 'Club Activo 20-30'}`, body: { contentType: 'HTML', content: html }, toRecipients: [{ emailAddress: { address: x.correo, name: x.s.nombre } }], ccRecipients: ccs.map(a => ({ emailAddress: { address: a } })),
            attachments: [{ '@odata.type': '#microsoft.graph.fileAttachment', name: r.archivo, contentType: 'application/pdf', contentBytes: b64 }].concat(firma ? [{ '@odata.type': '#microsoft.graph.fileAttachment', name: 'firma.gif', contentType: 'image/gif', contentBytes: firma, isInline: true, contentId: 'firma-tesoreria' }] : []) }, saveToSentItems: true }) });
        if (res.status === 202) ok.push(x); else mal.push([x, res.status + ' ' + ((await res.json().catch(() => ({}))).error || {}).message]);
      } catch (e) { mal.push([x, e.message]); }
      if (i < l.length - 1) { for (let k = 5; k > 0; k--) { btn.textContent = `Enviado ${i + 1} de ${l.length} · siguiente en ${k} s`; await new Promise(r => setTimeout(r, 1000)); } }
    }
    openSheet(`<h2>Envío terminado</h2><p class="sub">${ok.length} enviados${mal.length ? ' · ' + mal.length + ' con error' : ''}. Los ves en <b>Elementos enviados</b> de tu Outlook.</p>
      ${mal.length ? `<ul class="regs">${mal.map(([x, m]) => `<li><div><div class="t">${esc(x.s.nombre)}</div><div class="d">${esc(x.correo)} · ${esc(m)}</div></div></li>`).join('')}</ul>` : ''}<div class="foot"><button type="button" class="btn btn-red" data-close>Listo</button></div>`);
  } catch (e) { console.error(e); toast('No se pudo conectar con Microsoft: ' + (e.errorMessage || e.message || e).toString().slice(0, 140), 10000); } finally { ocupado(btn, false); }
}
async function reporteJuveniles(btn) {
  const js = Object.values(D.socios).filter(s => s.estado === 'juvenil').sort((a, b) => a.nombre.localeCompare(b.nombre));
  if (!js.length) return toast('No hay socios juveniles registrados');
  const filas = [];
  js.forEach(s => {
    Object.keys(s.cuotas || {}).forEach(k => { const c = s.cuotas[k]; if (+c.pago) filas.push([s.nombre, c.fecha ? EC.corta(c.fecha) : '', 'Membresía ' + k, c.medio || '', +c.pago, c.obs || '']); });
    Object.keys(s.sesiones || {}).forEach(n => { const r = s.sesiones[n]; if (+r.monto) filas.push([s.nombre, EC.corta(r.fechaPago || (D.sesiones[n] || {}).fecha || ''), 'Macería sesión ' + n, r.medio || '', +r.monto, r.obs || '']); });
    (s.otras || []).forEach(o => { if (+o.pagado) filas.push([s.nombre, o.fecha ? EC.corta(o.fecha) : '', o.concepto, o.metodo || '', +o.pagado, '']); });
  });
  ocupado(btn, true);
  try {
    await cargar(LIB_PDF); const { jsPDF } = window.jspdf, doc = new jsPDF({ unit: 'mm', format: 'a4' }), F = window.FUENTES_PDF;
    doc.addFileToVFS('A.ttf', F.regular); doc.addFont('A.ttf', 'Arimo', 'normal'); doc.addFileToVFS('B.ttf', F.bold); doc.addFont('B.ttf', 'Arimo', 'bold');
    doc.addImage(await logo(), 'PNG', 18, 12, 22, 22); doc.setFont('Arimo', 'bold'); doc.setFontSize(12); doc.text(D.config.club.toUpperCase(), 44, 20);
    doc.setFontSize(10); doc.text('REPORTE DE APORTES · SOCIOS JUVENILES', 44, 26); doc.setFont('Arimo', 'normal'); doc.setFontSize(9); doc.text('Periodo ' + D.config.periodo + ' · generado el ' + EC.larga(hoyISO), 44, 31);
    const tot = filas.reduce((a, f) => a + f[4], 0);
    doc.autoTable({ startY: 40, theme: 'grid', styles: { font: 'Arimo', fontSize: 8 }, headStyles: { fillColor: [0, 32, 96], fontStyle: 'bold' },
      head: [['Socio', 'Fecha', 'Concepto', 'Medio', 'Monto', 'Comprobante']], columnStyles: { 4: { halign: 'right' } },
      body: (filas.length ? filas : [['Sin aportes registrados', '', '', '', 0, '']]).map(f => f.slice(0, 4).concat(fmt(f[4]), f[5])).concat([[{ content: 'TOTAL', colSpan: 4, styles: { fontStyle: 'bold', fillColor: [255, 192, 0] } }, { content: fmt(tot), styles: { fontStyle: 'bold', halign: 'right', fillColor: [255, 192, 0] } }, { content: '', styles: { fillColor: [255, 192, 0] } }]]) });
    doc.save('Aportes_socios_juveniles_' + mesArchivo(hoyISO) + '.pdf'); toast('Reporte listo');
  } catch (e) { console.error(e); toast('No se pudo generar el reporte.'); } finally { ocupado(btn, false); }
}
async function leerSubs() {
  const dest = buzonDest(); if (!dest || !D.rsaPriv) return [];
  const out = [];
  for (const f of await leerCarpeta(dest, 'notif/subs')) { try { const v = await A.abrirSello(D.rsaPriv, f.j.sello); out.push({ uid: v.uid, sub: v.sub, archivo: f.path }); } catch (e) { console.warn(e); } }
  return out;
}
function renderNotif() {
  const socios = Object.values(D.usuarios).filter(u => u.activo !== false).sort((x, y) => x.nombre.localeCompare(y.nombre));
  const hist = ((ACT && ACT.historial) || []).slice(-15).reverse();
  $('#notif-form').innerHTML = `${!D.vapid || !D.config.token || !buzonDest() ? '<div class="confirm">Las notificaciones necesitan el buzón privado. Configuralo en la pestaña Configuración.</div>' : ''}
   <p class="muted" id="notif-cuenta">Contando dispositivos con notificaciones activadas…</p>
   <h3 class="sub-h">Enviar una notificación</h3>
   <div class="field"><label for="nm-titulo">Título</label><input class="input" id="nm-titulo" placeholder="Ej. Tu estado de cuenta de noviembre ya está disponible"></div>
   <div class="field"><label for="nm-msg">Mensaje</label><textarea class="input" id="nm-msg" rows="3" placeholder="Ej. Entrá al portal para ver tu saldo y descargar el PDF."></textarea></div>
   <div class="field"><label for="nm-dest">Para</label><select class="input" id="nm-dest"><option value="todos">Todos los usuarios</option><option value="saldo">Socios con saldo pendiente</option><option value="algunos">Elegir usuarios…</option></select></div>
   <div class="nm-lista" id="nm-lista" hidden>${socios.map(u => `<label class="chk"><input type="checkbox" value="${u.id}"> ${esc(u.nombre)}</label>`).join('')}</div>
   <div class="foot" style="justify-content:flex-start"><button type="button" class="btn btn-blue" id="nm-enviar">Enviar notificación</button></div>
   <h3 class="sub-h">Últimas enviadas</h3>
   <ul class="regs">${hist.length ? hist.map(h => `<li><div><div class="t">${esc(h.titulo)}</div><div class="d">${EC.corta(EC.iso(new Date(h.fecha)))} ${new Date(h.fecha).toTimeString().slice(0, 5)} · ${h.enviadas} dispositivos</div></div></li>`).join('') : '<li class="empty">Todavía no se han enviado notificaciones.</li>'}</ul>`;
  if (buzonDest() && D.rsaPriv) leerSubs().then(l => { const u = new Set(l.map(x => x.uid)); const el = $('#notif-cuenta'); if (el) el.textContent = `${u.size} de ${socios.length} usuarios tienen las notificaciones activadas (${l.length} dispositivos).`; }).catch(() => { const el = $('#notif-cuenta'); if (el) el.textContent = 'No se pudo contar los dispositivos.'; });
}
async function enviarNotif(btn) {
  const titulo = $('#nm-titulo').value.trim(), mensaje = $('#nm-msg').value.trim(), dest = $('#nm-dest').value;
  if (!titulo || !mensaje) return toast('Escribí el título y el mensaje');
  if (!D.vapid || !D.config.token) return toast('Las notificaciones todavía no están configuradas.');
  let uids = null;
  if (dest === 'algunos') { uids = [...$$('#nm-lista input:checked')].map(i => i.value); if (!uids.length) return toast('Elegí al menos un usuario'); }
  if (dest === 'saldo') uids = Object.values(D.usuarios).filter(u => u.socioId && D.socios[u.socioId] && EC.calcular(D.socios[u.socioId], cfgCompleta(), hoyISO).totalPendiente > 0).map(u => u.id);
  ocupado(btn, true);
  try {
    const subs = (await leerSubs()).filter(x => !uids || uids.includes(x.uid));
    if (!subs.length) return toast('Ninguno de esos usuarios tiene las notificaciones activadas todavía.', 5000);
    const sol = await WebPush.preparar(subs, { titulo, mensaje, url: location.origin + location.pathname }, D.vapid);
    await ponerArchivo('notif/salida/' + Date.now() + '.json', sol.map(x => Object.assign({}, x, { archivo: undefined })), { token: D.config.token }, 'Enviar notificación');
    if (ACT) { ACT.historial = (ACT.historial || []).concat({ titulo, fecha: Date.now(), enviadas: sol.length, tipo: 'manual' }).slice(-50); try { await A.guardar({ 'actividad.json': await A.cifrar(S.maestra, ACT) }, 'Historial de notificaciones'); } catch (_) { } }
    toast(`Notificación enviada a ${sol.length} dispositivos. Llega en uno o dos minutos.`, 6000); $('#nm-titulo').value = $('#nm-msg').value = ''; renderNotif();
  } catch (e) { console.error(e); toast('No se pudo enviar la notificación.'); } finally { ocupado(btn, false); }
}
function renderMontos() {
  const c = D.config, campo = (k, l, tipo) => `<div class="field"><label for="cf-${k}">${l}</label><input class="input${tipo === 'm' ? ' num' : ''}" id="cf-${k}" data-cf="${k}" ${tipo === 'm' ? 'inputmode="decimal"' : tipo === 'n' ? 'type="number"' : tipo === 'd' ? 'type="date"' : ''} value="${esc(tipo === 'm' ? fmt2(c[k]) : c[k] || '')}"></div>`;
  $('#mon-form').innerHTML = `<h3 class="sub-h">Montos establecidos</h3><div class="fgrid">
    ${campo('cuotaMensual', 'Cuota de membresía mensual (₡)', 'm')}${campo('maceriaMinima', 'Mínimo macería por sesión (₡)', 'm')}
    ${campo('inasistenciaJustificada', 'Inasistencia justificada (₡)', 'm')}${campo('inasistenciaInjustificada', 'Inasistencia injustificada (₡)', 'm')}
    <div class="field wide"><label for="cf-etiquetaJustificada">Texto de la inasistencia justificada en el PDF</label><input class="input" id="cf-etiquetaJustificada" data-cf="etiquetaJustificada" value="${esc(c.etiquetaJustificada || '')}"></div></div>
    <h3 class="sub-h">Otros montos</h3><div id="otros">${(c.otrosMontos || []).map((m, i) => `<div class="row2 otro"><input class="input" data-oc="${i}" value="${esc(m.concepto)}" aria-label="Concepto"><div class="mt"><input class="input num" data-om="${i}" value="${fmt2(m.monto)}" inputmode="decimal" aria-label="Monto"><button type="button" class="x" data-odel="${i}" aria-label="Quitar">×</button></div></div>`).join('')}</div>
    <button type="button" class="btn btn-soft" id="otro-add" style="padding:.5rem 1rem;margin-top:8px">+ Agregar monto</button>
    <h3 class="sub-h">Datos del estado de cuenta</h3><div class="fgrid">
    ${campo('club', 'Nombre del club')}${campo('tesoreria', 'Área')}${campo('periodo', 'Periodo')}${campo('emitidoPor', 'Emitido por')}
    <div class="field wide"><label for="cf-cuentaNombre">Cuenta bancaria (titular)</label><input class="input" id="cf-cuentaNombre" data-cf="cuentaNombre" value="${esc(c.cuentaNombre)}"></div>
    ${campo('iban', 'IBAN')}${campo('sinpe', 'SINPE Móvil')}${campo('inicioPeriodo', 'Inicio del periodo', 'd')}${campo('mesesPorPeriodo', 'Meses del periodo', 'n')}
    ${campo('sesionInicial', 'Primera sesión del periodo', 'n')}${campo('sesionFinal', 'Última sesión del periodo', 'n')}</div>
    <h3 class="sub-h">Envío por correo (Microsoft)</h3><div class="fgrid">${campo('msClientId', 'Id. de aplicación (cliente)')}${campo('msTenantId', 'Id. de directorio (inquilino)')}</div>
    <div class="foot" style="margin-top:16px"><button type="button" class="btn btn-red" id="mon-guardar">Guardar montos y datos</button></div>`;
}
/* Usuarios: todos (socios, Tesorería y colaboradores) en un solo lugar. El acceso es con el correo. */
let RHD = null, filtroUsu = { q: '', tipo: '' };
const PERFIL = { asociado: 'Socio', superadmin: 'Superadmin (acceso total)', colaborador: 'Colaborador', supervisor: 'Supervisor de colaboradores', director: 'Director Ejecutivo' };
const TIPO_USU = { asociado: 'Socio', tesorero: 'Tesorería', superadmin: 'Superadmin', colaborador: 'Colaborador', supervisor: 'Supervisor', director: 'Director Ejecutivo' };
const esRH = r => ['colaborador', 'supervisor', 'director'].includes(r);
async function cargarRHD() { if (RHD || !esSuper() || !S.rh || !window.RH || !window.RH.adm) return; try { RHD = await window.RH.adm.cargar(ctxPortal()); } catch (e) { console.warn('rh', e); RHD = null; return; }
  // Los colaboradores usan el buzón para cambiar su contraseña y enviar solicitudes: se copia a RH si falta o cambió
  try { const bz = D && D.config && D.config.buzon, cfg = RHD.config = RHD.config || {}; let cambio = false;
    if (bz && bz.repo && bz.token && JSON.stringify({ repo: bz.repo, token: bz.token }) !== JSON.stringify(cfg.buzon || null)) { cfg.buzon = { repo: bz.repo, token: bz.token }; cambio = true; }
    if (!cfg.token && D && D.config && D.config.token) { cfg.token = D.config.token; cambio = true; }
    if (cambio) await window.RH.adm.guardar({ colabs: 'todos' }, 'Buzón de solicitudes de colaboradores', null, 'Buzón de colaboradores actualizado');
  } catch (e) { console.warn('buzón rh', e); } }
function todosUsuarios() {
  const l = Object.values(D.usuarios).map(u => Object.assign({ src: 'd', key: u.id }, u));
  if (RHD) Object.values(RHD.usuarios || {}).forEach(u => { const c = (RHD.colaboradores || {})[u.colabId] || {}; l.push(Object.assign({ src: 'r', key: 'r:' + u.id, puesto: c.puesto || '' }, u, { rol: u.rol || 'colaborador' })); });
  return l.sort((a, b) => String(a.nombre).localeCompare(String(b.nombre)));
}
function modulos(u) { const m = [], sup = u.rol === 'superadmin';
  if (sup || u.socioId) m.push('Socios'); if (sup || u.rol === 'tesorero') m.push('Tesorería'); if (sup || esRH(u.rol)) m.push('Colaboradores');
  if (u.src !== 'r' && tieneFin(u)) m.push('Finanzas'); const pr = sup ? 'admin' : u.proy; if (pr) m.push('Proyectos: ' + { admin: 'Admin', editor: 'Editor', lector: 'Lector' }[pr]); if (sup || u.rol === 'tesorero') m.push('Administración'); return m; }
function renderUsuarios() {
  if (esSuper() && !RHD && S.rh) { cargarRHD().then(() => { if (tab === 'usuarios') renderAdmin(); }); }
  const todos = todosUsuarios(), q = normal(filtroUsu.q);
  const pasa = u => { const f = filtroUsu.tipo; if (!f) return true; if (f === 'colab') return esRH(u.rol); if (f === 'activos') return u.activo !== false; if (f === 'socios') return !esRH(u.rol); if (f === 'sincorreo') return !u.correo; return u.rol === f; };
  const lista = todos.filter(u => pasa(u) && (!q || normal([u.nombre, u.correo, u.usuario].join(' ')).includes(q)));
  const n = t => todos.filter(u => t === 'colab' ? esRH(u.rol) : u.rol === t).length;
  const bar = $('#usu-bar') || (() => { const d = document.createElement('div'); d.id = 'usu-bar'; d.className = 'usu-bar'; $('#usu-rows').before(d); return d; })();
  bar.innerHTML = `<input class="input" id="usu-q" placeholder="Buscar por nombre o correo…" value="${esc(filtroUsu.q)}"><div class="usu-f">${[['', 'Todos', todos.length], ['asociado', 'Socios', n('asociado')], ['tesorero', 'Tesorería', n('tesorero')], ['superadmin', 'Superadmin', n('superadmin')], ['colab', 'Colaboradores', n('colab')], ['sincorreo', 'Sin correo', todos.filter(u => !u.correo).length]].concat(['activos', 'socios'].includes(filtroUsu.tipo) ? [[filtroUsu.tipo, filtroUsu.tipo === 'activos' ? 'Activos' : 'Socios y Tesorería', todos.filter(pasa).length]] : []).map(([k, l, c]) => `<button class="chip-f ${filtroUsu.tipo === k ? 'on' : ''}" data-ufil="${k}">${l} <b>${c}</b></button>`).join('')}</div>${esSuper() && !RHD && S.rh ? '<p class="muted" style="margin:6px 0 0;font-size:.82rem">Cargando colaboradores…</p>' : ''}`;
  $('#usu-rows').innerHTML = lista.map((u, i) => { const pr = u.rol === 'superadmin' ? 'admin' : u.proy;
    return `<li><div class="who"><span class="av" style="background:${esRH(u.rol) ? '#c99700' : avColors[i % 5]}">${esc(ini(u.nombre))}</span><div style="min-width:0"><b>${esc(u.nombre)}</b><span>${u.correo ? esc(u.correo) + (u.usuario && normal(u.usuario) !== normal(u.correo) ? ' · usuario: ' + esc(u.usuario) : '') : 'Usuario: ' + esc(u.usuario) + ' <em class="muted">· sin correo registrado</em>'}${u.puesto ? ' · ' + esc(u.puesto) : ''}</span></div></div>
    <div class="stt"><span class="pill ${u.activo === false ? 'bad' : esRH(u.rol) ? 'warn' : 'ok'}">${TIPO_USU[u.rol] || u.rol}${u.activo === false ? ' · inactivo' : ''}</span><span class="mods">${modulos(u).map(m => `<i>${m}</i>`).join('')}</span>${u.src === 'd' && u.debeCambiar && !(ACT && ACT.claves[u.id]) ? ' <span class="pill warn">Clave inicial</span>' : ''}<small class="ult ${ACT && ACT.ingresos && ACT.ingresos[u.id] ? '' : 'nunca'}">${esRH(u.rol) && !(ACT && ACT.ingresos && ACT.ingresos[u.id]) ? 'Ingresos de colaboradores: sin registro' : ultimo(u.id)}</small></div>
    <div class="pass">${esSuper() ? `<code data-clv="${u.key}">••••••••</code><button class="mini" data-verclave="${u.key}">Ver</button>` : ''}</div>
    <div class="acts">${(u.src === 'd' ? puedeEditarUsuario(u) : esSuper()) ? `<button class="ibtn" data-edusu="${u.key}" aria-label="Editar a ${esc(u.nombre)}">✎</button>` : ''}${esSuper() && u.id !== S.id ? `<button class="ibtn del" data-delusu="${u.key}" aria-label="Eliminar a ${esc(u.nombre)}">🗑</button>` : ''}</div></li>`; }).join('') || '<li><span class="muted">No hay usuarios con ese filtro.</span></li>';
}
let clvTodas = false;
function renderClaves() {
  if (!esSuper()) return;
  if (!RHD && S.rh) cargarRHD().then(() => { if (tab === 'claves') renderAdmin(); });
  const l = todosUsuarios();
  $('#clv-todas').textContent = clvTodas ? 'Ocultar todas' : 'Mostrar todas';
  $('#clv-rows').innerHTML = `<div class="clv-x"><table class="clv-t"><thead><tr><th>Nombre</th><th>Correo</th><th>Usuario</th><th>Tipo</th><th>Ingreso</th><th>Contraseña</th><th></th></tr></thead><tbody>${l.map(u => { const c = claveVigente(u.key) || '';
    return `<tr><td><b>${esc(u.nombre)}</b>${u.activo === false ? ' <span class="pill bad">inactivo</span>' : ''}</td><td>${u.correo ? esc(u.correo) : '<em class="muted">Sin correo</em>'}</td><td>${esc(u.usuario || '')}${(u.alias || []).length ? `<br><small class="muted">también: ${esc(u.alias.join(', '))}</small>` : ''}</td><td>${TIPO_USU[u.rol] || u.rol}</td><td><small class="${ACT && ACT.ingresos && ACT.ingresos[u.id] ? '' : 'nunca'}">${esRH(u.rol) && !(ACT && ACT.ingresos && ACT.ingresos[u.id]) ? 'Sin registro' : ultimo(u.id)}</small></td>
    <td><code data-clv="${u.key}">${clvTodas ? esc(c) : '••••••••'}</code>${(u.src === 'd' && ACT && ACT.claves && ACT.claves[u.id]) || (u.src === 'r' && u.claveTs) ? '<br><small class="muted">La cambió la persona</small>' : u.debeCambiar ? '<br><small class="muted">Clave inicial</small>' : ''}</td>
    <td><div class="bt"><button class="mini" data-verclave="${u.key}">${clvTodas ? 'Ocultar' : 'Ver'}</button><button class="mini" data-copclave="${u.key}">Copiar</button><button class="mini" data-nuevaclave="${u.key}">Nueva</button></div></td></tr>`; }).join('')}</tbody></table></div>`;
}
async function nuevaClaveUsuario(key, btn) {
  const c = genClave(), rh = key.startsWith('r:'), id = rh ? key.slice(2) : key;
  if (rh) { const u = RHD.usuarios[id]; u.clave = c; u.debeCambiar = true; if (D.proyKey) RHD.proyKey = D.proyKey; if (!(await window.RH.adm.guardar({ usuarios: [id] }, 'Nueva contraseña', btn, 'Contraseña cambiada'))) return; }
  else { const u = D.usuarios[id]; u.clave = c; u.debeCambiar = true; if (ACT) delete ACT.claves[id]; if (!(await guardarCon(btn, { usuarios: [id], actividad: true }, 'Nueva contraseña', 'Contraseña cambiada'))) return; }
  renderAdmin(); const u = rh ? RHD.usuarios[id] : D.usuarios[id]; verAcceso(u.nombre, u.correo || u.usuario, c);
}
const ultimo = uid => { const ru = RHD && RHD.usuarios && RHD.usuarios[uid], t = Math.max((ACT && ACT.ingresos && ACT.ingresos[uid]) || 0, (ru && ru.ultimoIngreso) || 0); if (!t) return 'Nunca ha ingresado'; const d = new Date(t); return 'Último ingreso: ' + EC.corta(EC.iso(d)) + ' ' + d.toTimeString().slice(0, 5); };
const claveVigente = uid => uid.startsWith('r:') ? ((RHD.usuarios[uid.slice(2)] || {}).clave || '') : (ACT && ACT.claves && ACT.claves[uid]) || D.usuarios[uid].clave;
const puedeEditarUsuario = u => esSuper() || (S.rol === 'tesorero' && u.rol !== 'superadmin');
function renderConfig() {
  const e = D.config.buzon || {};
  $('#cfg-form').innerHTML = `<h3 class="sub-h">Token del repositorio principal</h3><p class="muted">Se guarda cifrado. Cambialo antes de que venza.</p>
    <div class="field"><label for="cfg-token">Token nuevo (opcional)</label><input class="input" id="cfg-token" type="password" autocomplete="off" placeholder="github_pat_…"></div>
    <h3 class="sub-h">Buzón automático</h3><p class="muted">Permite que los socios cambien su contraseña, reciban notificaciones, registren su ingreso y pasen lista como maceros. Usa el repositorio privado «activo2030-buzon» y un token fine-grained solo para ese repositorio con «Contents: Read and write».</p>
    <div class="fgrid"><div class="field"><label for="cfg-erepo">Repositorio del buzón</label><input class="input" id="cfg-erepo" placeholder="Activo2030sanjose/activo2030-buzon" value="${esc(e.repo || '')}"></div>
    <div class="field"><label for="cfg-etoken">Token del buzón ${e.token ? '(ya configurado)' : ''}</label><input class="input" id="cfg-etoken" type="password" autocomplete="off" placeholder="github_pat_…"></div></div>
    <div class="foot" style="margin-top:16px"><button type="button" class="btn btn-red" id="cfg-guardar">Guardar configuración</button></div>`;
}

/* ---------- Edición de socio ---------- */
function socioForm(id) {
  const s = id ? D.socios[id] : { nombre: '', correo: '', ingreso: D.config.inicioPeriodo, estado: 'activo', cuotas: {}, sesiones: {}, otras: [], observaciones: '' };
  const cfg = cfgCompleta(), meses = EC.mesesPeriodo(cfg);
  const medios = (v) => ['', 'SINPE', 'Efectivo', 'Transferencia'].map(m => `<option value="${m}" ${v === m ? 'selected' : ''}>${m || '—'}</option>`).join('');
  const filasMes = meses.map(m => { const k = EC.claveMes(m), p = (s.cuotas || {})[k] || {};
    return `<tr><th>${k}</th><td><input class="input num" data-cp="${k}" value="${p.pago ? fmt2(p.pago) : ''}" inputmode="decimal" placeholder="₡0.00" aria-label="Pago ${k}"></td><td><input class="input" type="date" data-cf2="${k}" value="${esc(p.fecha || '')}" aria-label="Fecha ${k}"></td><td><select class="input" data-cm="${k}" aria-label="Medio ${k}">${medios(p.medio)}</select></td><td><input class="input" data-co="${k}" value="${esc(p.obs || '')}" aria-label="Observación ${k}"></td></tr>`; }).join('');
  const filasSes = sesionesLista().filter(n => (D.sesiones[n] || {}).fecha).map(n => { const r = (s.sesiones || {})[n] || {}, m = D.sesiones[n];
    return `<tr><th>${n}<small>${EC.corta(m.fecha)}${m.extraordinaria ? ' · extraordinaria' : ''}${m.cobra === false ? ' · sin cobro' : ''}</small></th>
      <td><select class="input" data-sa="${n}" aria-label="Asistencia ${n}"><option value="">—</option>${[['A', 'Presente'], ['J', 'Justificada'], ['I', 'Injustificada']].map(([v, l]) => `<option value="${v}" ${r.asistencia === v ? 'selected' : ''}>${l}</option>`).join('')}</select></td>
      <td><input class="input num" data-sc="${n}" value="${r.cargo != null && r.cargo !== '' ? fmt2(r.cargo) : ''}" inputmode="decimal" placeholder="Según montos" aria-label="Cargo ${n}"></td>
      <td><input class="input num" data-sp="${n}" value="${r.monto ? fmt2(r.monto) : ''}" inputmode="decimal" placeholder="₡0.00" aria-label="Pagado ${n}"></td>
      <td><input class="input" type="date" data-sf="${n}" value="${esc(r.fechaPago || '')}" aria-label="Fecha de pago ${n}"></td>
      <td><select class="input" data-sm="${n}" aria-label="Medio ${n}">${medios(r.medio)}</select></td>
      <td><input class="input" data-so="${n}" value="${esc(r.obs || '')}" aria-label="Observación ${n}"></td></tr>`; }).join('');
  const otras = (s.otras || []).map((o, i) => filaOtra(o, i)).join('');
  return `<h2>${id ? 'Editar socio' : 'Nuevo socio'}</h2><p class="sub">Los cambios recalculan el estado de cuenta actual y los de meses anteriores.</p>
  <form id="f-socio" data-id="${id || ''}" class="wide-sheet">
   <div class="fgrid">
    <div class="field wide"><label for="es-nombre">Nombre completo</label><input class="input" id="es-nombre" value="${esc(s.nombre)}"></div>
    <div class="field"><label for="es-correo">Correo</label><input class="input" id="es-correo" type="email" value="${esc(s.correo || '')}"></div>
    <div class="field"><label for="es-ingreso">Fecha de ingreso</label><input class="input" id="es-ingreso" type="date" value="${esc(s.ingreso || '')}"></div>
    <div class="field"><label for="es-estado">Estado</label><select class="input" id="es-estado">${Object.keys(ESTADOS).map(k => `<option value="${k}" ${(s.estado || 'activo') === k ? 'selected' : ''}>${ESTADOS[k]}</option>`).join('')}</select></div>
   </div>
   <details class="blk" open><summary>Cuotas de membresía</summary><div class="tbl-x"><table class="ed"><thead><tr><th>Mes</th><th>Pago</th><th>Fecha</th><th>Medio</th><th>Observación</th></tr></thead><tbody>${filasMes}</tbody></table></div></details>
   <details class="blk"><summary>Macerías e inasistencias</summary>${filasSes ? `<div class="tbl-x"><table class="ed"><thead><tr><th>Sesión</th><th>Asistencia</th><th>Cargo</th><th>Pagado</th><th>Fecha pago</th><th>Medio</th><th>Observación</th></tr></thead><tbody>${filasSes}</tbody></table></div>` : '<p class="muted">Todavía no hay sesiones con fecha.</p>'}</details>
   <details class="blk"><summary>Otras cuotas</summary><div id="es-otras">${otras}</div><button type="button" class="btn btn-soft" id="es-otra-add" style="padding:.5rem 1rem">+ Agregar cuota</button></details>
   <div class="field" style="margin-top:12px"><label for="es-obs">Observaciones del estado de cuenta</label><textarea class="input" id="es-obs" rows="3">${esc(s.observaciones || '')}</textarea></div>
   <div class="foot"><button type="button" class="btn btn-soft" data-close>Cancelar</button><button class="btn btn-red" type="submit">Guardar</button></div>
  </form>`;
}
function filaOtra(o, i) {
  return `<div class="otra" data-oi="${i}"><input class="input" data-ok="concepto" value="${esc(o.concepto || '')}" placeholder="Concepto" aria-label="Concepto"><input class="input num" data-ok="monto" value="${o.monto ? fmt2(o.monto) : ''}" placeholder="Monto ₡" inputmode="decimal" aria-label="Monto">
   <input class="input num" data-ok="pagado" value="${o.pagado ? fmt2(o.pagado) : ''}" placeholder="Pagado ₡" inputmode="decimal" aria-label="Pagado"><input class="input" type="date" data-ok="fecha" value="${esc(o.fecha || o.vence || '')}" aria-label="Fecha"><input class="input" data-ok="metodo" value="${esc(o.metodo || '')}" placeholder="Método" aria-label="Método"><button type="button" class="x" data-otradel aria-label="Quitar">×</button></div>`;
}
async function guardarSocio(f) {
  const id0 = f.dataset.id, nombre = $('#es-nombre').value.trim(); if (!nombre) return toast('Escribí el nombre del socio');
  let id = id0 || slug(nombre); if (!id0) { let k = id, i = 2; while (D.socios[k]) k = id + '-' + i++; id = k; }
  const s = id0 ? D.socios[id0] : { cuotas: {}, sesiones: {}, otras: [] };
  s.nombre = nombre; s.correo = $('#es-correo').value.trim().toLowerCase(); s.ingreso = $('#es-ingreso').value; s.estado = $('#es-estado').value; s.observaciones = $('#es-obs').value;
  s.cuotas = {}; $$('[data-cp]').forEach(i => { const k = i.dataset.cp, v = numDe(i.value), fch = $(`[data-cf2="${k}"]`).value, m = $(`[data-cm="${k}"]`).value, o = $(`[data-co="${k}"]`).value.trim();
    if (v > 0 || o) s.cuotas[k] = { pago: v > 0 ? v : 0, fecha: fch || (v > 0 ? hoyISO : ''), medio: m, obs: o }; });
  const ses = {}; $$('[data-sa]').forEach(sel => { const n = sel.dataset.sa, prev = (s.sesiones || {})[n] || {}, a = sel.value, c = numDe($(`[data-sc="${n}"]`).value), p = numDe($(`[data-sp="${n}"]`).value);
    if (!a) return; ses[n] = Object.assign({}, prev, { asistencia: a, cargo: isNaN(c) ? null : c, monto: p > 0 ? p : 0, fechaPago: $(`[data-sf="${n}"]`).value || (p > 0 ? D.sesiones[n].fecha : ''), medio: $(`[data-sm="${n}"]`).value, obs: $(`[data-so="${n}"]`).value.trim() });
    if (!(p > 0)) { delete ses[n].moneda; delete ses[n].montoUSD; delete ses[n].tc; } });
  Object.keys(s.sesiones || {}).forEach(n => { if (!$(`[data-sa="${n}"]`)) ses[n] = s.sesiones[n]; });
  s.sesiones = ses;
  s.otras = [...$$('#es-otras .otra')].map(r => { const g = k => r.querySelector(`[data-ok="${k}"]`).value; return { concepto: g('concepto').trim(), monto: numDe(g('monto')) || 0, pagado: numDe(g('pagado')) || 0, fecha: g('fecha'), metodo: g('metodo').trim() }; }).filter(o => o.concepto && (o.monto || o.pagado));
  D.socios[id] = s;
  if (await guardarCon(f.querySelector('[type=submit]'), { socios: [id] }, (id0 ? 'Editar' : 'Crear') + ' socio', 'Socio guardado')) { closeSheet(); renderAdmin(); }
}

/* ---------- Usuarios ---------- */
function usuarioForm(key) {
  const rh = key && key.startsWith('r:'), uid = key ? (rh ? key.slice(2) : key) : null;
  const u = uid ? (rh ? Object.assign({}, RHD.usuarios[uid]) : D.usuarios[uid]) : { usuario: '', nombre: '', correo: '', rol: 'asociado', socioId: '', activo: true, clave: genClave() };
  const col = rh ? (RHD.colaboradores || {})[u.colabId] || {} : {};
  const tipos = esSuper() ? (uid ? (rh ? ['colaborador', 'supervisor', 'director'] : ['asociado', 'superadmin'].concat(RHD ? ['colaborador', 'supervisor', 'director'] : [])) : ['asociado', 'superadmin'].concat(RHD ? ['colaborador', 'supervisor', 'director'] : [])) : ['asociado'];
  const rolSel = u.rol === 'tesorero' ? 'asociado' : u.rol;
  const socios = Object.keys(D.socios).sort((a, b) => D.socios[a].nombre.localeCompare(D.socios[b].nombre));
  const pr = u.rol === 'superadmin' ? 'admin' : (u.proy || '');
  return `<h2>${uid ? 'Editar usuario' : 'Nuevo usuario'}</h2><p class="sub">Puede entrar con su <b>correo</b> o con su <b>usuario</b>, y la contraseña.</p>
  <form id="f-usu" data-id="${esc(key || '')}">
   <div class="row2"><div class="field"><label for="u-m">Correo</label><input class="input" id="u-m" type="email" value="${esc(u.correo || '')}" required autocomplete="off"></div>
   <div class="field"><label for="u-u">Usuario</label><input class="input" id="u-u" value="${esc(u.usuario && u.usuario !== u.correo ? u.usuario : '')}" placeholder="Ej.: dsolis" autocomplete="off" autocapitalize="none"></div></div>
   <div class="field"><label for="u-n">Nombre completo</label><input class="input" id="u-n" value="${esc(u.nombre || '')}" required></div>
   <div class="row2"><div class="field"><label for="u-rol">Perfil</label><select class="input" id="u-rol" ${uid === S.id || (!esSuper() && uid) ? 'disabled' : ''}>${tipos.map(r => `<option value="${r}" ${rolSel === r ? 'selected' : ''}>${PERFIL[r]}</option>`).join('')}</select></div>
   <div class="field"><label for="u-act">Acceso</label><select class="input" id="u-act" ${!esSuper() || uid === S.id ? 'disabled' : ''}><option value="1" ${u.activo !== false ? 'selected' : ''}>Activo</option><option value="0" ${u.activo === false ? 'selected' : ''}>Desactivado</option></select></div></div>
   <h3 class="mod-h">Módulos a los que puede ingresar</h3>
   <div class="field" id="u-socio-f"><label for="u-vinc">Portal de socios · socio vinculado</label><select class="input" id="u-vinc"><option value="">Sin socio</option>${socios.map(id => `<option value="${id}" ${u.socioId === id ? 'selected' : ''}>${esc(D.socios[id].nombre)}</option>`).join('')}</select></div>
   <label class="chk mod-c" id="u-tes-f"><input type="checkbox" id="u-tes" ${u.rol === 'tesorero' ? 'checked' : ''} ${esSuper() && uid !== S.id ? '' : 'disabled'}> <span><b>Tesorería</b><br><small class="muted">Además puede entrar a Administración (sin ver contraseñas).</small></span></label>
   <p class="muted mod-i" id="u-colab-i"><b>Portal de colaboradores</b> · People Resource Center.</p>
   <div class="row2" id="u-colab-f"><div class="field"><label for="u-pue">Puesto</label><input class="input" id="u-pue" value="${esc(col.puesto || '')}"></div><div class="field"><label for="u-dep">Departamento</label><input class="input" id="u-dep" value="${esc(col.departamento || '')}"></div>
   <label class="chk mod-c" style="grid-column:1/-1"><input type="checkbox" id="u-rrhh" ${Array.isArray(u.perfiles) && u.perfiles.includes('rh') ? 'checked' : ''}> <span><b>Administración RRHH</b><br><small class="muted">Nómina, boletas, horas extra, incapacidades y colaboradores (como Carmen).</small></span></label></div>
   <div class="field"><label for="u-proy">Gestión de proyectos</label><select class="input" id="u-proy" ${u.rol === 'superadmin' ? 'disabled' : ''}>${[['', 'Sin acceso'], ['lector', 'Lector (solo ver)'], ['editor', 'Editor (crear, editar, mover y eliminar)'], ['admin', 'Admin (todo, incluidas las carteras)']].map(([v, l]) => `<option value="${v}" ${pr === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
   ${esSuper() && !rh ? `<label class="chk mod-c"><input type="checkbox" id="u-fin" ${tieneFin(u) ? 'checked' : ''} ${esDavid(u) ? 'disabled' : ''}> <span><b>Finanzas</b><br><small class="muted">Cuentas bancarias y CDPs del Club.${esDavid(u) ? ' Siempre activo para este usuario.' : ''}</small></span></label>` : ''}
   <p class="muted mod-i" id="u-adm-i"><b>Administración</b>: el superadmin tiene acceso a todos los módulos, a Usuarios y a Contraseñas.</p>
   <div class="field"><label for="u-p">Contraseña ${uid ? '(dejala vacía para no cambiarla)' : ''}</label><div class="pw"><input class="input" id="u-p" type="text" value="${uid ? '' : esc(u.clave)}" placeholder="${uid ? 'Sin cambios' : ''}" autocomplete="off"><button type="button" id="u-gen">Generar</button></div></div>
   <input type="checkbox" id="u-cambiar" hidden ${!uid || u.debeCambiar ? 'checked' : ''}><p class="sub" style="margin:4px 0 14px">La persona debe cambiar la contraseña en su primer ingreso y cada vez que se le asigne una nueva.</p>
   <div class="foot"><button type="button" class="btn btn-soft" data-close>Cancelar</button><button class="btn btn-blue" type="submit">Guardar</button></div></form>`;
}
function tipoUsuarioCampos() { const r = $('#u-rol') && $('#u-rol').value; if (!r) return; $('#u-socio-f').hidden = esRH(r); $('#u-colab-f').hidden = $('#u-colab-i').hidden = !esRH(r); $('#u-tes-f').hidden = r !== 'asociado'; $('#u-adm-i').hidden = r !== 'superadmin'; const p = $('#u-proy'); if (p) { p.disabled = r === 'superadmin'; if (r === 'superadmin') p.value = 'admin'; } }
async function guardarUsuario(f) {
  const key = f.dataset.id, rh0 = key && key.startsWith('r:'), uid0 = key ? (rh0 ? key.slice(2) : key) : null;
  const nombre = $('#u-n').value.trim(), correo = $('#u-m').value.trim().toLowerCase(), usuarioIn = $('#u-u').value.trim().toLowerCase().replace(/\s+/g, ''), usuario = usuarioIn || correo.split('@')[0], clave = $('#u-p').value, rol = $('#u-rol').value === 'asociado' && $('#u-tes').checked ? 'tesorero' : $('#u-rol').value, proy = $('#u-proy').disabled ? null : ($('#u-proy').value || null);
  if (!nombre || !correo) return toast('Completá el correo y el nombre');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return toast('Revisá el correo');
  if ((!uid0 || clave) && clave.length < 8) return toast('La contraseña debe tener al menos 8 caracteres');
  const pasaRH = !rh0 && uid0 && esRH(rol); // un usuario del portal que pasa a ser colaborador
  const usados = todosUsuarios().filter(u => !(u.id === uid0 && (pasaRH || u.src === (rh0 ? 'r' : 'd')))).flatMap(u => [u.usuario, u.correo].concat(u.alias || []).filter(Boolean).map(normal));
  if (usados.includes(normal(correo))) return toast('Ese correo ya lo usa otro usuario');
  if (usados.includes(normal(usuario))) return toast('El usuario «' + usuario + '» ya existe. Escribí otro.');
  if (usuario.includes('@')) return toast('El usuario no lleva @; el correo va en su propio campo');
  const btn = f.querySelector('[type=submit]');
  if (esRH(rol)) {
    if (!RHD) return toast('No se pudieron cargar los colaboradores. Recargá la página.');
    if (D.proyKey) RHD.proyKey = D.proyKey;
    const nuevo = !uid0 || pasaRH; let u = uid0 && rh0 ? RHD.usuarios[uid0] : null;
    const claveN = clave || (pasaRH && D.usuarios[uid0] && D.usuarios[uid0].clave) || '';
    if (!u) { const cid = 'c-' + slug(correo.split('@')[0]) + '-' + A.b64(A.azar(3)).replace(/[^a-z0-9]/gi, '').toLowerCase(); RHD.colaboradores[cid] = { id: cid, nombre, usuario, puesto: $('#u-pue').value.trim(), departamento: $('#u-dep').value.trim(), cedula: '', ingreso: hoyISO, salario: 0, vacaciones: 0, banco: '', cuenta: '' };
      u = { id: 'r-' + slug(usuario) + '-' + A.b64(A.azar(3)).replace(/[^a-z0-9]/gi, '').toLowerCase(), colabId: cid, usuario, clave: claveN, debeCambiar: true, activo: true }; RHD.usuarios[u.id] = u; }
    const c = RHD.colaboradores[u.colabId]; if (c) Object.assign(c, { nombre, puesto: $('#u-pue').value.trim() || c.puesto, departamento: $('#u-dep').value.trim() || c.departamento });
    Object.assign(u, { nombre, correo, rol, proy, usuario }); const cc = RHD.colaboradores[u.colabId]; if (cc) cc.usuario = usuario; if (clave) u.clave = clave; u.debeCambiar = clave ? true : $('#u-cambiar').checked;
    if (!$('#u-act').disabled) u.activo = $('#u-act').value === '1';
    if (rol === 'colaborador') u.perfiles = $('#u-rrhh').checked ? ['colab', 'rh'] : ['colab']; else if (Array.isArray(u.perfiles)) { u.perfiles = u.perfiles.filter(x => x !== 'rh'); if ($('#u-rrhh').checked) u.perfiles.push('rh'); }
    if (!(await window.RH.adm.guardar({ colabs: [u.colabId], usuarios: [u.id] }, (nuevo ? 'Crear' : 'Editar') + ' colaborador', btn, 'Usuario guardado'))) return;
    if (pasaRH) { delete D.usuarios[uid0]; if (ACT && ACT.claves) delete ACT.claves[uid0]; if (!(await guardarCon(btn, { usuarios: [], borrarUsuarios: [uid0], actividad: true }, 'Usuario pasa a colaborador', 'Ahora es colaborador'))) return; }
    closeSheet(); renderAdmin(); if (nuevo) verAcceso(nombre, correo, claveN || clave, usuario);
    return;
  }
  const uid = uid0 || 'u-' + slug(correo.split('@')[0]) + '-' + A.b64(A.azar(3)).replace(/[^a-z0-9]/gi, '').toLowerCase();
  const u = uid0 ? D.usuarios[uid0] : { id: uid };
  if (u.rol === 'superadmin' && !esSuper()) return toast('No tenés permiso para editar a este usuario');
  if (u.usuario && ![usuario, correo].map(normal).includes(normal(u.usuario)) && !(u.alias || []).map(normal).includes(normal(u.usuario))) u.alias = (u.alias || []).concat(u.usuario);
  Object.assign(u, { nombre, usuario, correo, socioId: $('#u-vinc').value || null });
  if (!$('#u-rol').disabled) u.rol = rol; if (!u.rol) u.rol = 'asociado';
  if (!$('#u-act').disabled) u.activo = $('#u-act').value === '1'; if (u.activo == null) u.activo = true;
  if (!$('#u-proy').disabled) u.proy = proy;
  if ($('#u-fin') && !$('#u-fin').disabled) u.fin = $('#u-fin').checked;
  if (clave) { u.clave = clave; if (ACT) delete ACT.claves[uid]; }
  u.debeCambiar = clave ? true : $('#u-cambiar').checked;
  if (u.socioId && !D.socios[u.socioId].correo) D.socios[u.socioId].correo = correo;
  D.usuarios[uid] = u;
  if (await guardarCon(btn, { usuarios: [uid], socios: u.socioId ? [u.socioId] : [], actividad: !!clave }, (uid0 ? 'Editar' : 'Crear') + ' usuario', 'Usuario guardado')) { closeSheet(); renderAdmin(); if (!uid0) verAcceso(nombre, correo, clave, usuario); }
}
function verAcceso(nombre, correo, clave, usuario) { openSheet(`<h2>Acceso de ${esc(nombre)}</h2><p class="sub">Entregale estos datos de forma privada.</p><div class="confirm" style="background:var(--surface-2);color:var(--fg)">Portal: <b>activo2030sanjose.github.io/activo2030</b><br>Entra con: <b>${esc(correo)}</b>${usuario && usuario !== correo ? ' o <b>' + esc(usuario) + '</b>' : ''}<br>Contraseña inicial: <b>${esc(clave)}</b></div><div class="foot"><button type="button" class="btn btn-soft" data-close>Cerrar</button></div>`); }
function genClave() { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789#$%*'; let p = ''; crypto.getRandomValues(new Uint32Array(12)).forEach(x => p += c[x % c.length]); return p; }
/* Importa usuarios {usuarios:[{usuario, nombre, socioId, clave, rol}]}. Si el socio ya tiene usuario, el nuevo nombre queda como alias. */
function importarUsuarios(lista) {
  const cambiados = [], socios = [];
  (lista || []).forEach(x => {
    if (!x || !x.usuario || !x.clave) return;
    const usado = Object.values(D.usuarios).some(u => [u.usuario, u.correo].concat(u.alias || []).filter(Boolean).map(normal).includes(normal(x.usuario)));
    if (usado) return;
    const dueno = x.socioId && Object.values(D.usuarios).find(u => u.socioId === x.socioId);
    if (dueno) { dueno.alias = (dueno.alias || []).concat(x.usuario); cambiados.push(dueno.id); return; }
    if (x.socioId && !D.socios[x.socioId]) return;
    const id = 'u-' + slug(x.usuario);
    D.usuarios[id] = { id, usuario: x.usuario, nombre: x.nombre || (D.socios[x.socioId] || {}).nombre || x.usuario, correo: (x.correo || '').toLowerCase(), rol: x.rol || 'asociado', socioId: x.socioId || null, activo: true, clave: x.clave };
    cambiados.push(id); if (x.socioId) socios.push(x.socioId);
  });
  return { cambiados, socios };
}

/* ---------- Soy Macero ---------- */
let mc = null, ultimoGuardado = null;
/* Borrador del macero: se guarda en esta pestaña y sobrevive a una recarga. */
const BKEY = () => 'borrador-macero-' + (S && (S.uid || S.id));
function guardarBorrador() { if (!mc || !S) return; try { sessionStorage.setItem(BKEY(), JSON.stringify(mc)); } catch (_) { } }
function leerBorrador() { try { const b = JSON.parse(sessionStorage.getItem(BKEY()) || 'null'); return b && b.filas ? b : null; } catch (_) { return null; } }
function borrarBorrador() { try { sessionStorage.removeItem(BKEY()); } catch (_) { } }
['input', 'change', 'click'].forEach(ev => document.addEventListener(ev, e => { if (e.target.closest && e.target.closest('#v-macero')) setTimeout(guardarBorrador, 0); }));
const cfgMac = () => esAdmin() ? cfgCompleta() : MAC.cfg;
const dirMac = () => esAdmin() ? Object.keys(D.socios).filter(id => !['inactivo', 'incobrable'].includes(D.socios[id].estado)).map(id => ({ id, nombre: D.socios[id].nombre })).sort((a, b) => a.nombre.localeCompare(b.nombre)) : MAC.directorio;
function nuevaFila(id, nombre) { return { socioId: id, nombre, estado: null, cargo: fmt2(cfgMac().maceriaMinima), pagado: '', medio: '', moneda: 'CRC', extras: {} }; }
/* Siguiente sesión después de la última registrada: los huecos anteriores quedan para Tesorería. */
function siguienteSesion() { const c = cfgMac(); let u = +c.sesionInicial - 1; for (let n = +c.sesionInicial; n <= +c.sesionFinal; n++) if ((c.sesiones[n] || {}).registrado) u = n; return Math.min(u + 1, +c.sesionFinal); }
function primeraLibre() { const c = cfgMac(); for (let n = +c.sesionInicial; n <= +c.sesionFinal; n++) if (!(c.sesiones[n] || {}).registrado) return n; return +c.sesionFinal; }
function cargarSesion(n) {
  const c = cfgMac(), m = c.sesiones[n] || {}, previo = esAdmin() && m.filas ? JSON.parse(JSON.stringify(m.filas)) : null;
  const macPrev = mc && mc.macero;
  mc = { n, macero: S.socioId || '', fecha: m.fecha || hoyISO, hora: m.hora || '19:00', conv: m.conv || '1', extra: !!m.extraordinaria, cobra: m.cobra !== false, tc: m.tc ? fmt2(m.tc) : '', campos: (m.campos || []).slice(), filas: [] };
  if (m.macero) mc.macero = m.macero; else if (macPrev && eligeMacero()) mc.macero = macPrev;
  dirMac().forEach(x => { const p = previo && previo.find(f => f.socioId === x.id); mc.filas.push(p || nuevaFila(x.id, x.nombre)); });
  if (previo) previo.filter(f => !f.socioId).forEach(f => mc.filas.push(f));
  renderMacero();
}
/* Solo Tesorería, el superadmin y dsolis pueden registrar a otro socio como macero. */
const ELIGEN_MACERO = ['u-dsolis'];
const eligeMacero = () => esAdmin() || ELIGEN_MACERO.includes(S && (S.uid || S.id));
function renderMacero() {
  const c = cfgMac(), dir = dirMac();
  if (!eligeMacero()) mc.macero = S.socioId;
  $('#mc-macero').disabled = !eligeMacero();
  $('#mc-macero').innerHTML = `<option value="">Elegí el macero</option>` + dir.map(x => `<option value="${x.id}" ${mc.macero === x.id ? 'selected' : ''}>${esc(x.nombre)}${x.id === S.socioId ? ' (vos)' : ''}</option>`).join('');
  const desde = esAdmin() ? +c.sesionInicial : siguienteSesion(); if (!esAdmin() && mc.n < desde) mc.n = desde;
  let ops = ''; for (let n = desde; n <= +c.sesionFinal; n++) { const m = c.sesiones[n] || {}; if (!esAdmin() && m.registrado) continue; ops += `<option value="${n}" ${n === mc.n ? 'selected' : ''}>${n}${m.fecha ? ' · ' + EC.corta(m.fecha) : ''}${m.registrado ? ' · registrada' : ''}</option>`; }
  $('#mc-sesion').innerHTML = ops; $('#mc-fecha').value = mc.fecha; $('#mc-hora').value = mc.hora;
  { const ay = new Date(hoyISO + 'T12:00:00'); ay.setDate(ay.getDate() - 1); $('#mc-fecha').min = esAdmin() ? '' : EC.iso(ay); }
  $$('#mc-conv button').forEach(b => b.setAttribute('aria-pressed', b.dataset.conv === mc.conv));
  $$('#mc-tipo button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.tipo === '1') === mc.extra));
  $('#mc-cobra').checked = !mc.cobra; $('#mc-tc').value = mc.tc;
  $('#mc-manual').hidden = !esAdmin(); $('#mc-ok').hidden = ultimoGuardado !== mc.n;
  const reg = (c.sesiones[mc.n] || {}).registrado; $('#mc-estado').className = 'pill ' + (reg ? 'ok' : 'warn'); $('#mc-estado').textContent = reg ? 'Registrada · podés editarla' : 'Nueva';
  $('#mc-guardar').textContent = esAdmin() ? 'Guardar y aplicar' : 'Enviar registro';
  $('#mc-campos').innerHTML = mc.campos.length ? '<span>Campos adicionales:</span>' + mc.campos.map((k, i) => `<span class="campo-tag"><input value="${esc(k)}" data-campo="${i}" aria-label="Nombre del campo ${i + 1}"><button type="button" data-delcampo="${i}" aria-label="Quitar campo">×</button></span>`).join('') : '<span>Sin campos adicionales.</span>';
  renderFilas(); resumenMacero();
}
const cargoDe = f => !mc.cobra ? 0 : f.estado === 'J' ? +cfgMac().inasistenciaJustificada : f.estado === 'I' ? +cfgMac().inasistenciaInjustificada : 0;
function renderFilas() {
  const q = normal($('#mc-q').value);
  $('#mc-filas').innerHTML = mc.filas.map((f, k) => {
    if (q && !normal(f.nombre).includes(q)) return '';
    const st = ['A', 'J', 'I'].map(v => `<button type="button" data-st="${k}" data-v="${v}" aria-pressed="${f.estado === v}">${v === 'A' ? 'Presente · 1' : v === 'J' ? 'Justificada · 0,5' : 'Injustificada · 0'}</button>`).join('');
    let monto = '';
    if (f.estado === 'A' && mc.cobra) monto = `<div class="mt">
      <label class="mini-l">Macería (₡)<input class="input num" data-cargo="${k}" inputmode="decimal" value="${esc(f.cargo)}"></label>
      ${f.medio === 'Pendiente' ? `<label class="mini-l">Pendiente<input class="input num pend-in" value="${esc(fmt(numDe(f.cargo) || 0))}" readonly tabindex="-1" aria-label="Monto pendiente"></label>` : `<label class="mini-l">Pagó<input class="input num" data-pagado="${k}" inputmode="decimal" value="${esc(f.pagado)}" placeholder="0.00"></label>`}
      <label class="mini-l">Moneda<select class="input" data-mon="${k}"><option value="CRC" ${f.moneda === 'CRC' ? 'selected' : ''}>₡</option><option value="USD" ${f.moneda === 'USD' ? 'selected' : ''}>US$</option></select></label>
      <label class="mini-l">Medio de pago<select class="input medio${f.falta ? ' falta' : ''}" data-medio="${k}"><option value="" ${!f.medio ? 'selected' : ''}>Elegí…</option><option value="SINPE" ${f.medio === 'SINPE' ? 'selected' : ''}>SINPE</option><option value="Efectivo" ${f.medio === 'Efectivo' ? 'selected' : ''}>Efectivo</option><option value="Pendiente" ${f.medio === 'Pendiente' ? 'selected' : ''}>Pendiente</option></select></label>${(() => { const pend = Math.max(0, (numDe(f.cargo) || 0) - (f.moneda === 'USD' ? 0 : numDe(f.pagado) || 0)); return pend > 0 && f.moneda !== 'USD' ? `<span class="pend-l">Queda pendiente ${fmt(pend)} en su estado de cuenta</span>` : ''; })()}</div>`;
    else if (f.estado === 'A') monto = '<div class="cargo"><small>Sesión sin cobro de macería</small></div>';
    else if (f.estado) monto = `<div class="cargo num">${mc.cobra ? 'Cargo ' + fmt(cargoDe(f)) : 'No se cobra'}<small>${f.estado === 'J' ? 'Inasistencia justificada' : 'Inasistencia injustificada'}</small></div>`;
    else monto = '<div class="cargo"><small>Marcá la asistencia</small></div>';
    const nm = f.socioId ? `<span class="av" style="display:grid;width:34px;height:34px;border-radius:50%;place-items:center;color:#fff;font-weight:900;font-size:.75rem;background:${avColors[k % 5]};flex:none">${esc(ini(f.nombre))}</span><b>${esc(f.nombre)}</b>`
      : `<input class="input" data-nombre="${k}" value="${esc(f.nombre)}" placeholder="Nombre" aria-label="Nombre de la persona agregada"><span class="tag-inv">Agregado</span>`;
    const ex = mc.campos.length ? `<div class="ar-extra">${mc.campos.map((cp, j) => `<label>${esc(cp || 'Campo ' + (j + 1))}<input class="input" data-extra="${k}" data-j="${j}" value="${esc(f.extras[j] || '')}"></label>`).join('')}</div>` : '';
    return `<div class="ar ${f.estado ? '' : 'sin'}"><div class="nm">${nm}</div><div class="st" role="group" aria-label="Asistencia">${st}</div>${monto}${f.socioId ? '<span></span>' : `<button type="button" class="x" data-delfila="${k}" aria-label="Quitar fila">×</button>`}${ex}</div>`;
  }).join('') || '<p class="empty">No hay compañeros que coincidan.</p>';
}
function resumenMacero() {
  const c = { A: 0, J: 0, I: 0, N: 0 }; let crc = 0, usd = 0, sin = 0, efe = 0, cargos = 0;
  mc.filas.forEach(f => { c[f.estado || 'N']++; if (f.estado === 'A' && mc.cobra) { const v = numDe(f.pagado) || 0; if (f.moneda === 'USD') usd += v; else { crc += v; if (f.medio === 'SINPE') sin += v; if (f.medio === 'Efectivo') efe += v; } } else if (f.estado) cargos += cargoDe(f); });
  $('#mc-tc-box').hidden = !mc.filas.some(f => f.estado === 'A' && f.moneda === 'USD' && numDe(f.pagado) > 0);
  $('#mc-cts').innerHTML = `<span><i class="dot" style="background:var(--ok)"></i><b>${c.A}</b> presentes</span><span><i class="dot" style="background:#c98a00"></i><b>${c.J}</b> justificadas</span><span><i class="dot" style="background:var(--rojo)"></i><b>${c.I}</b> injustificadas</span>${c.N ? `<span><i class="dot" style="background:var(--line)"></i><b>${c.N}</b> sin marcar</span>` : ''}<span class="tot">Recaudado ${fmt(crc)}${usd ? ' + US$' + fmt2(usd) : ''} (SINPE ${fmt(sin)} · Efectivo ${fmt(efe)}) · Cargos ${fmt(cargos)}</span>`;
  { const el = $('#mc-info-n'); if (el) el.textContent = (mc.filas.length - c.N) + '/' + mc.filas.length; }
}
function validarMacero() {
  if (!esAdmin()) { const ay = new Date(hoyISO + 'T12:00:00'); ay.setDate(ay.getDate() - 1); if (mc.fecha < EC.iso(ay)) return 'No se pueden registrar sesiones pasadas.'; if (mc.n < siguienteSesion()) return 'Esa sesión ya pasó o ya fue registrada.'; }
  if (!mc.macero) return 'Elegí quién es el macero en turno';
  if (!mc.fecha) return 'Elegí la fecha de la sesión'; if (!mc.hora) return 'Indicá la hora de inicio';
  if (mc.filas.some(f => !f.socioId && !f.nombre.trim())) return 'Escribí el nombre de la persona agregada o quitá la fila';
  if (!mc.filas.some(f => f.estado)) return 'Marcá la asistencia de al menos un compañero';
  for (const f of mc.filas) { if (f.estado !== 'A' || !mc.cobra) continue;
    const c = numDe(f.cargo), p = numDe(f.pagado || 0);
    if (isNaN(c) || c <= 0) return 'La macería de ' + f.nombre + ' no puede quedar en cero. Si la sesión no cobra, marcá «Esta sesión no cobra macería».'; if (isNaN(p) || p < 0) return 'Revisá lo que pagó ' + f.nombre;
    if (f.medio === 'Pendiente' && p > 0) return 'Si ' + f.nombre + ' pagó algo, elegí SINPE o Efectivo; «Pendiente» es cuando no pagó.';
    f.falta = !f.medio; if (f.falta) { renderFilas(); return 'Elegí SINPE, Efectivo o Pendiente para ' + f.nombre; } }
  if (!$('#mc-tc-box').hidden && !(numDe(mc.tc) > 0)) return 'Indicá el tipo de cambio (colones por cada dólar)';
  return null;
}
function payloadMacero() {
  return { n: mc.n, fecha: mc.fecha, hora: mc.hora, conv: mc.conv, extraordinaria: mc.extra, cobra: mc.cobra, tc: numDe(mc.tc) || 0, campos: mc.campos.slice(), macero: mc.macero,
    registradoPor: S.id, rolRegistro: S.rol, registrado: new Date().toISOString(), filas: JSON.parse(JSON.stringify(mc.filas.filter(f => f.estado).map(f => Object.assign({}, f, { falta: undefined })))) };
}
function aplicarSesion(p) { window.Operaciones.aplicarSesion(D, p); }
async function guardarMacero(btn) {
  const err = validarMacero(); if (err) return toast(err);
  const p = payloadMacero();
  if (esAdmin()) { aplicarSesion(p); if (!(await guardarCon(btn, { socios: 'todos' }, 'Registrar sesión ' + p.n, 'Sesión ' + p.n + ' aplicada a los estados de cuenta'))) return; renderAdmin(); }
  else {
    ocupado(btn, true); toast('Enviando…', 60000);
    try {
      const firma = S.firma ? await A.firmar(S.firma, JSON.stringify(p)) : null;
      if (MAC.escritura && S.macero) {
        await ponerArchivo('macero/sesiones/' + p.n + '.json', await A.cifrar(S.macero, { p, uid: S.uid || S.id, firma, ts: Date.now() }), { token: MAC.escritura }, 'Registro de macero, sesión ' + p.n);
        integrarSesion(p);
        borrarBorrador(); ultimoGuardado = p.n; renderMacero(); descargarAsistencia(p.n, $('#mc-pdf')).catch(e => console.warn(e));
        $('#mc-ok-t').textContent = 'Sesión ' + p.n + ' registrada'; $('#mc-ok-d').textContent = mc.filas.filter(f => f.estado === 'A').length + ' presentes. Ya se cargó en el estado de cuenta de cada socio.';
        $('#mc-ok').hidden = false; toast('Sesión ' + p.n + ' cargada en los estados de cuenta.', 6000); return;
      }
      if (!tokenSocio() || !MAC.rsaPub) {
        MAC.cfg.sesiones[p.n] = Object.assign(MAC.cfg.sesiones[p.n] || {}, { fecha: p.fecha, filas: p.filas, campos: p.campos, conv: p.conv, hora: p.hora, macero: p.macero, extraordinaria: p.extraordinaria, cobra: p.cobra, tc: p.tc, registrado: p.registrado });
        borrarBorrador(); ultimoGuardado = p.n; renderMacero(); await descargarAsistencia(p.n, $('#mc-pdf'));
        $('#mc-ok-t').textContent = 'Registro de la sesión ' + p.n + ' listo'; $('#mc-ok-d').textContent = 'Se descargó el PDF. Entregalo firmado a la Tesorería para que lo aplique: el envío automático todavía no está activado.';
        $('#mc-ok').hidden = false; toast('PDF descargado. Entregalo a la Tesorería.', 7000); return;
      }
      await ponerArchivo('macero/entrantes/' + p.n + '-' + Date.now() + '.json', { sello: await A.sellar(MAC.rsaPub, { p, uid: S.uid || S.id, firma }) }, tokenSocio(), 'Registro de macero, sesión ' + p.n);
      MAC.cfg.sesiones[p.n] = Object.assign(MAC.cfg.sesiones[p.n] || {}, { fecha: p.fecha, filas: p.filas, campos: p.campos, conv: p.conv, hora: p.hora, macero: p.macero, extraordinaria: p.extraordinaria, cobra: p.cobra, tc: p.tc, registrado: p.registrado, enviado: true });
      toast('Registro enviado a la Tesorería.', 5000);
    } catch (e) { console.error(e); toast('No se pudo enviar. Revisá tu conexión e intentá de nuevo.'); return; } finally { ocupado(btn, false); }
  }
  borrarBorrador(); ultimoGuardado = p.n; renderMacero();
  descargarAsistencia(p.n, $('#mc-pdf')).catch(e => console.warn(e));
  $('#mc-ok-t').textContent = `Sesión ${p.n} ${esAdmin() ? 'registrada' : 'enviada'}`;
  $('#mc-ok-d').textContent = mc.filas.filter(f => f.estado === 'A').length + ' presentes. ' + (esAdmin() ? 'Ya quedó aplicado en los estados de cuenta.' : 'Se aplica a los estados de cuenta en cuanto la Tesorería ingrese al portal.');
  $('#mc-ok').scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'center' });
}
function datosAsistencia(n) {
  const c = cfgMac(), r = c.sesiones[n], tc = r.tc || 0, t = { A: 0, J: 0, I: 0, sinpe: 0, efectivo: 0, total: 0, cargos: 0, usd: 0 };
  const nombreDe = id => (dirMac().find(x => x.id === id) || {}).nombre || '';
  const filas = r.filas.map(f => { const v = f.estado === 'A' && r.cobra !== false ? numDe(f.pagado) || 0 : 0, crcV = f.moneda === 'USD' ? Math.round(v * tc * 100) / 100 : v;
    const cargo = f.estado === 'A' ? (r.cobra !== false ? numDe(f.cargo) || 0 : 0) : (r.cobra === false ? 0 : f.estado === 'J' ? +c.inasistenciaJustificada : +c.inasistenciaInjustificada);
    const pend = f.estado === 'A' && r.cobra !== false ? Math.max(0, cargo - crcV) : 0; t.pendiente = (t.pendiente || 0) + pend;
    t[f.estado]++; if (f.estado === 'A') { t.total += crcV; if (f.medio === 'SINPE') t.sinpe += crcV; else if (crcV) t.efectivo += crcV; if (f.moneda === 'USD') t.usd += v; } else t.cargos += cargo;
    return { nombre: f.nombre, agregado: !f.socioId, estado: f.estado, medio: f.medio, moneda: f.moneda, monto: v, montoCRC: crcV, cargo, pendiente: pend, extras: f.extras || {} }; });
  const g = new Date(r.registrado || Date.now());
  return { n, fechaLarga: EC.larga(r.fecha), fechaCorta: EC.corta(r.fecha), hora: r.hora, conv: r.conv === '2' ? 'Segunda convocatoria' : 'Primera convocatoria', extraordinaria: !!r.extraordinaria,
    macero: nombreDe(r.macero), registradoPor: esAdmin() && D.usuarios[r.registradoPor] ? D.usuarios[r.registradoPor].nombre + ' (' + ROL[D.usuarios[r.registradoPor].rol] + ')' : nombreDe(r.macero), tc,
    campos: (r.campos || []).map((x, j) => x || 'Campo ' + (j + 1)), filas, totales: t, generado: EC.larga(EC.iso(g)) + ' ' + g.toTimeString().slice(0, 5) };
}
async function descargarAsistencia(n, btn) {
  ocupado(btn, true);
  try { await cargar(LIB_PDF.concat('../lib/asistencia-pdf.js')); const r = AsistenciaPDF.generar(datosAsistencia(n), cfgMac(), await logo()); r.doc.save(r.archivo); toast('Listo: ' + r.archivo); }
  catch (e) { console.error(e); toast('No se pudo generar el PDF.'); } finally { ocupado(btn, false); }
}
function correoForm(n) {
  const r = cfgMac().sesiones[n], para = [esAdmin() && D.socios[r.macero] ? D.socios[r.macero].correo : '', esAdmin() ? D.usuarios[S.id].correo : ''].filter((x, i, a) => x && a.indexOf(x) === i).join(', ');
  return `<h2>Enviar por correo</h2><p class="sub">Archivo de asistencia de la sesión ${n}</p><form id="f-mail" data-n="${n}">
  <div class="field"><label for="ml-para">Para</label><input class="input" id="ml-para" value="${esc(para)}" placeholder="correo@ejemplo.com, otro@ejemplo.com"></div>
  <div class="field"><label for="ml-msg">Mensaje</label><textarea class="input" id="ml-msg" rows="4">Adjunto el registro de asistencia de la sesión ${n} del ${EC.larga(r.fecha)}.</textarea></div>
  <div class="secure" style="margin:0 0 14px"><span>En el celular se abre tu app de correo con el PDF adjunto. En la computadora se descarga el PDF y se abre tu correo para adjuntarlo.</span></div>
  <div class="foot"><button type="button" class="btn btn-soft" data-close>Cancelar</button><button class="btn btn-blue">Enviar</button></div></form>`;
}
async function enviarAsistencia(n, para, msg, btn) {
  ocupado(btn, true);
  try { await cargar(LIB_PDF.concat('../lib/asistencia-pdf.js')); const r = AsistenciaPDF.generar(datosAsistencia(n), cfgMac(), await logo()), asunto = 'Registro de asistencia · Sesión ' + n;
    const file = new File([r.doc.output('blob')], r.archivo, { type: 'application/pdf' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: asunto, text: msg }); closeSheet(); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    r.doc.save(r.archivo); closeSheet();
    location.href = 'mailto:' + para.split(',').map(x => encodeURIComponent(x.trim())).join(',') + '?subject=' + encodeURIComponent(asunto) + '&body=' + encodeURIComponent(msg + '\n\n(Adjuntá el archivo ' + r.archivo + ' que se acaba de descargar.)');
    toast('Se descargó ' + r.archivo + '. Adjuntalo en el correo.');
  } catch (e) { console.error(e); toast('No se pudo preparar el correo.'); } finally { ocupado(btn, false); }
}


/* Botonera inferior (celular), estilo Pasaporte Digital */
var BN_IC = {
  hub: '<circle cx="12" cy="12" r="3"/><circle cx="5" cy="5" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M6.5 6.5l3.4 3.4M17.5 6.5l-3.4 3.4M6.5 17.5l3.4-3.4M17.5 17.5l-3.4-3.4"/>',
  socio: '<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  admin: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  colab: '<circle cx="9" cy="8" r="3.5"/><circle cx="17" cy="9" r="2.5"/><path d="M2.5 20c1-3.5 3.8-5.5 6.5-5.5s5.5 2 6.5 5.5M15.5 14.5c2.6.1 4.8 1.9 5.5 5"/>',
  macero: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM8.5 12l2 2 4-4M8.5 17h7"/>',
  claves: '<circle cx="8" cy="15" r="4"/><path d="m10.8 12.2 9-9M17 6l3 3M15 8l2 2"/>',
  usuarios: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.8-5.5 6.5-5.5s5.5 2 6.5 5.5"/><path d="M19 8v6M16 11h6"/>',
  clave: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  salir: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3"/>'
};
function pintarBnav(v) {
  let bn = document.getElementById('bnav');
  if (!bn) { bn = document.createElement('nav'); bn.id = 'bnav'; bn.className = 'bnav'; bn.setAttribute('aria-label', 'Menú principal'); document.body.appendChild(bn); }
  let av = document.getElementById('h-av');
  if (!S) { bn.innerHTML = ''; bn.hidden = true; document.body.classList.remove('con-bnav'); if (av) av.remove(); return; }
  const cruza = exento(S), aqui = k => !ADM && (cruza || (k === 'colab' ? SITIO === 'colab' : SITIO === 'socios'));
  const it = [];
  if (S.socioId && aqui('socios')) it.push(['socio', 'Inicio']);
  if (esAdmin() && aqui('socios')) it.push(['admin', 'Tesorería']);
  if ((S.rh || S.colab) && aqui('colab')) it.push(['colab', 'Inicio']);
  if (puedeMacero() && aqui('socios')) it.push(['macero', 'Macero']);
  if (ADM) { it.push(['usuarios', 'Usuarios']); if (esSuper()) it.push(['claves', 'Contraseñas']); }
  it.push(['hub', 'The Hub'], ['clave', 'Clave'], ['salir', 'Salir']);
  const act = ['prc', 'timeoff', 'payroll', 'rh'].includes(v) ? 'colab' : (v === 'admin' && ADM) ? tab : v;
  bn.innerHTML = it.map(([k, l]) => `<button type="button" class="bn${k === act ? ' on' : ''}" ${['clave', 'salir', 'usuarios', 'claves'].includes(k) ? 'data-bn="' + k + '"' : 'data-go="' + k + '"'}${k === act ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${BN_IC[k]}</svg><span>${l}</span></button>`).join('');
  bn.hidden = false; document.body.classList.add('con-bnav');
  if (!av) { av = document.createElement('span'); av.id = 'h-av'; av.className = 'h-av'; av.setAttribute('aria-hidden', 'true'); $('.head .wrap').appendChild(av); }
  av.textContent = ini(nombreUsuario());
}

document.addEventListener('change', e => { if (e.target.id === 'u-rol') tipoUsuarioCampos(); });
let tqU; document.addEventListener('input', e => { if (e.target.id === 'usu-q') { clearTimeout(tqU); tqU = setTimeout(() => { filtroUsu.q = e.target.value; const p = e.target.selectionStart; renderUsuarios(); const q = $('#usu-q'); q.focus(); q.setSelectionRange(p, p); }, 250); } });
document.addEventListener('click', e => { const k = e.target.closest('[data-kfil]'); if (!k) return; filtroUsu.tipo = filtroUsu.tipo === k.dataset.kfil ? '' : k.dataset.kfil; filtroUsu.q = ''; tab = 'usuarios'; renderAdmin(); const b = $('#usu-bar'); b && b.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.kfil) e.target.click(); });
/* ---------- Panel lateral ---------- */
const sheet = $('#sheet'), scrim = $('#scrim');
function openSheet(h, ancho) { sheet.innerHTML = '<button class="x" data-close aria-label="Cerrar">×</button>' + h; sheet.classList.toggle('ancho', !!ancho); sheet.hidden = scrim.hidden = false; const f = sheet.querySelector('input:not([type=hidden]),select'); f && f.focus(); }
function closeSheet() { sheet.hidden = scrim.hidden = true; }
scrim.addEventListener('click', closeSheet);
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeSheet(); $('#a11y').hidden = true; } });

/* ---------- Eventos ---------- */
document.addEventListener('click', async e => {
  const t = e.target.closest('button'); if (!t) return; const d = t.dataset;
  if (t.id === 'salir') return salir(true);
  if (d.bn === 'salir') return salir(true);
  if (d.bn === 'usuarios' || d.bn === 'claves') { tab = d.bn; renderAdmin(); show('admin'); return; }
  if (d.bn === 'clave') { vistaTrasClave = null; mostrarClave(false); }
  if (t.id === 'ir-clave') { vistaTrasClave = null; mostrarClave(false); }
  if (t.id === 'cl-cancelar') show(ADM || esAdmin() ? 'admin' : (S.rh || S.colab) ? 'colab' : 'socio');
  if (d.notif !== undefined) activarNotificaciones(t);
  if (t.id === 'na-guardar') { D.config.notifAuto = { activa: $('#na-activa').checked, titulo: $('#na-titulo').value.trim(), mensaje: $('#na-msg').value.trim() }; if (!D.config.notifAuto.titulo || !D.config.notifAuto.mensaje) return toast('Escribí el título y el mensaje'); if (await guardarCon(t, { socios: [] }, 'Notificación automática', 'Notificación automática guardada')) renderAdmin(); }
  if (t.id === 'nm-enviar') enviarNotif(t);
  if (t.hasAttribute('data-notif-si')) return activarNotificaciones(t);
  if (t.id === 'notif-no') { try { localStorage.setItem('notif-no', String(Date.now())); } catch (_) { } return closeSheet(); }
  if (d.go === 'admin') {  renderAdmin(); show('admin'); }
  if (d.go === 'colab') { await window.RH.iniciar(ctxPortal()); }
  if (d.go === 'inicio-socio') { renderInicieSocio(); show('inicio-socio'); }
  if (d.go === 'socio') { renderSocio(); show('socio'); }
  if (d.go === 'hub') { location.href = '../the-hub/'; return; }
  if (d.go === 'hub-externo') { window.location.href = location.href.replace(/(socios|colaboradores|administracion)(\/[^#?]*)?/, 'the-hub/'); }
  if (d.go === 'macero') { ultimoGuardado = null; const b = leerBorrador(); if (b) { mc = b; renderMacero(); toast('Seguís con el registro que estabas llenando.'); } else cargarSesion(esAdmin() ? primeraLibre() : siguienteSesion()); show('macero'); }
  if (d.peek) { const i = document.getElementById(d.peek), v = i.type === 'password'; i.type = v ? 'text' : 'password'; t.textContent = v ? 'Ocultar' : 'Mostrar'; }
  if (d.pdfmes) { const ds = datosSocio(); pdfSocios([ds.socio], ds.cfg, d.pdfmes === '__HOY__' ? hoyISO : d.pdfmes, t); }
  if (d.tab) { tab = d.tab; renderAdmin(); }
  if (d.f) { filtroSocios = d.f; $$('#a-filtro button').forEach(b => b.setAttribute('aria-pressed', b === t)); renderSocios(); }
  if (d.pdfsocio) pdfSocios([D.socios[d.pdfsocio]], cfgCompleta(), hoyISO, t);
  if (d.xlsocio) excelSocios([D.socios[d.xlsocio]], cfgCompleta(), hoyISO, t, EC.nombreArchivo(D.socios[d.xlsocio], hoyISO).replace('.pdf', '.xlsx'), false);
  if (d.edsocio) openSheet(socioForm(d.edsocio), true);
  if (t.id === 'dash-ed') { const id = $('#dash-sel').value; if (!id) return toast('Elegí un socio'); openSheet(socioForm(id), true); }
  if (t.id === 'a-new') openSheet(socioForm(null), true);
  if (t.id === 'es-otra-add') $('#es-otras').insertAdjacentHTML('beforeend', filaOtra({}, Date.now()));
  if (d.otradel !== undefined) t.closest('.otra').remove();
  if (d.sguardar) { const n = d.sguardar, m = D.sesiones[n] = D.sesiones[n] || {}; m.fecha = $(`[data-sfecha="${n}"]`).value; m.hora = $(`[data-shora="${n}"]`).value; m.extraordinaria = $(`[data-sextra="${n}"]`).checked; m.cobra = !$(`[data-scobra="${n}"]`).checked;
    if (!m.fecha) { delete D.sesiones[n]; } if (await guardarCon(t, { socios: 'todos' }, 'Actualizar sesión ' + n, 'Sesión ' + n + ' actualizada')) renderAdmin(); }
  if (d.sasis) { ultimoGuardado = null; cargarSesion(+d.sasis); show('macero'); }
  if (d.pdfses) descargarAsistencia(+d.pdfses, t);
  if (d.resuelto !== undefined) { D.revisar.splice(+d.resuelto, 1); if (await guardarCon(t, { socios: [] }, 'Revisión resuelta', 'Marcado como resuelto')) renderAdmin(); }
  if (d.aplicar !== undefined) { await aplicarPago(+d.aplicar); return; }
  if (d.descartar !== undefined) { await descartarPago(+d.descartar); return; }
  if (d.ir) { const g = d.ir; if (g.startsWith('soc')) openSheet(socioForm(g.slice(3)), true); else if (g.startsWith('ses')) { tab = 'sesiones'; renderAdmin(); } else if (g === 'usu') { tab = 'usuarios'; renderAdmin(); } else if (g === 'mon') { tab = 'montos'; renderAdmin(); } else if (g === 'cfg') { tab = 'config'; renderAdmin(); } }
  if (t.id === 'dl-pdf') descargaElegida('pdf', t);
  if (t.id === 'dl-xls') descargaElegida('xls', t);
  if (t.id === 'dl-envio') return paqueteEnvio(t);
  if (t.id === 'dl-mail') return prepararCorreo();
  if (t.id === 'mail-ok') return enviarCorreos(t);
  if (t.id === 'dl-juv') reporteJuveniles(t);
  if (t.id === 'otro-add') { leerMontos(); D.config.otrosMontos.push({ concepto: '', monto: 0 }); renderMontos(); }
  if (d.odel !== undefined) { leerMontos(); D.config.otrosMontos.splice(+d.odel, 1); renderMontos(); }
  if (t.id === 'mon-guardar') { const er = leerMontos(); if (er) return toast(er); if (await guardarCon(t, { socios: 'todos' }, 'Actualizar montos', 'Montos y datos guardados')) renderAdmin(); }
  if (t.id === 'usu-new') { await cargarRHD(); openSheet(usuarioForm(null)); tipoUsuarioCampos(); }
  if (d.ufil !== undefined) { filtroUsu.tipo = d.ufil; renderUsuarios(); }
  if (t.id === 'usu-imp') $('#usu-file').click();
  if (d.edusu) { openSheet(usuarioForm(d.edusu)); tipoUsuarioCampos(); }
  if (t.id === 'u-gen') $('#u-p').value = genClave();
  if (t.id === 'clv-todas') { clvTodas = !clvTodas; renderClaves(); }
  if (d.copclave) { try { await navigator.clipboard.writeText(claveVigente(d.copclave)); toast('Contraseña copiada'); } catch (_) { toast('No se pudo copiar'); } }
  if (d.nuevaclave) { const k = d.nuevaclave; openSheet(`<h2>Nueva contraseña</h2><p class="sub">Se genera una contraseña nueva y la persona deberá cambiarla al ingresar.</p><div class="foot"><button type="button" class="btn btn-soft" data-close>Cancelar</button><button class="btn btn-red" data-nuevaclaveok="${esc(k)}">Generar</button></div>`); }
  if (d.nuevaclaveok) await nuevaClaveUsuario(d.nuevaclaveok, t);
  if (d.verclave) { const c = (t.closest('li,tr') || document).querySelector(`[data-clv="${d.verclave}"]`), ver = t.textContent === 'Ver'; c.textContent = ver ? claveVigente(d.verclave) : '••••••••'; t.textContent = ver ? 'Ocultar' : 'Ver'; }
  if (d.delusu) openSheet(`<h2>Eliminar usuario</h2><p class="sub">${esc((d.delusu.startsWith('r:') ? RHD.usuarios[d.delusu.slice(2)] : D.usuarios[d.delusu]).nombre)}</p><div class="confirm">Pierde el acceso al portal. Su estado de cuenta como socio se conserva.</div><div class="foot"><button type="button" class="btn btn-soft" data-close>Cancelar</button><button class="btn btn-red" data-delusuok="${d.delusu}">Eliminar</button></div>`);
  if (d.delusuok && d.delusuok.startsWith('r:')) { const u = d.delusuok.slice(2); delete RHD.usuarios[u]; if (await window.RH.adm.guardar({ usuarios: [u] }, 'Eliminar usuario', t, 'Usuario eliminado')) { closeSheet(); renderAdmin(); } return; }
  if (d.delusuok) { const u = d.delusuok; delete D.usuarios[u]; if (await guardarCon(t, { borrarUsuarios: [u] }, 'Eliminar usuario', 'Usuario eliminado')) { closeSheet(); renderAdmin(); } }
  if (t.id === 'cfg-guardar') guardarConfig(t);
  if (t.hasAttribute('data-close')) closeSheet();
  /* Macero */
  if (d.st !== undefined) { const f = mc.filas[+d.st]; f.estado = f.estado === d.v ? null : d.v; if (f.estado === 'A' && f.pagado === '') f.pagado = '0.00'; renderFilas(); resumenMacero(); }
  if (d.conv) { mc.conv = d.conv; $$('#mc-conv button').forEach(x => x.setAttribute('aria-pressed', x === t)); }
  if (d.tipo) { mc.extra = d.tipo === '1'; if (mc.extra) mc.cobra = false; $$('#mc-tipo button').forEach(x => x.setAttribute('aria-pressed', x === t)); $('#mc-cobra').checked = !mc.cobra; renderFilas(); resumenMacero(); }
  if (t.id === 'mc-todos') { mc.filas.forEach(f => { if (!f.estado) { f.estado = 'A'; if (f.pagado === '') f.pagado = '0.00'; } }); renderFilas(); resumenMacero(); }
  if (t.id === 'mc-addrow') { mc.filas.push(nuevaFila(null, '')); renderFilas(); resumenMacero(); }
  if (t.id === 'mc-addcampo') { mc.campos.push('Campo ' + (mc.campos.length + 1)); renderMacero(); }
  if (d.delcampo !== undefined) { const j = +d.delcampo; mc.campos.splice(j, 1); mc.filas.forEach(f => { const nx = {}; Object.keys(f.extras).forEach(k => { k = +k; if (k < j) nx[k] = f.extras[k]; else if (k > j) nx[k - 1] = f.extras[k]; }); f.extras = nx; }); renderMacero(); }
  if (d.delfila !== undefined) { mc.filas.splice(+d.delfila, 1); renderFilas(); resumenMacero(); }
  if (t.id === 'mc-guardar') guardarMacero(t);
  if (t.id === 'mc-guardar2') { closeSheet(); guardarMacero($('#mc-guardar')); }
  if (t.id === 'mc-info') openSheet(`<h2>Resumen de la sesión ${mc.n}</h2><div class="cts-pop num">${$('#mc-cts').innerHTML}</div><div class="foot"><button type="button" class="btn btn-soft" data-close>Cerrar</button><button type="button" class="btn btn-red" id="mc-guardar2">Enviar registro</button></div>`);
  if (t.id === 'mc-pdf' && ultimoGuardado) descargarAsistencia(ultimoGuardado, t);
  if (t.id === 'mc-mail' && ultimoGuardado) openSheet(correoForm(ultimoGuardado));
  if (t.id === 'notice-ok') { $('#notice').hidden = true; try { localStorage.setItem('aviso-ok', '1'); } catch (_) { } }
});
function leerMontos() {
  const c = D.config; let er = null;
  $$('[data-cf]').forEach(i => { const k = i.dataset.cf; if (['cuotaMensual', 'maceriaMinima', 'inasistenciaJustificada', 'inasistenciaInjustificada', 'tipoCambio'].includes(k)) { const v = numDe(i.value); if (isNaN(v) || v < 0) er = 'Revisá los montos'; else c[k] = v; } else if (['mesesPorPeriodo', 'sesionInicial', 'sesionFinal'].includes(k)) c[k] = parseInt(i.value, 10) || c[k]; else c[k] = i.value.trim(); });
  $$('[data-oc]').forEach(i => { const j = +i.dataset.oc; c.otrosMontos[j] = { concepto: i.value.trim(), monto: numDe($(`[data-om="${j}"]`).value) || 0 }; });
  if (+c.sesionFinal < +c.sesionInicial) er = 'La última sesión no puede ser menor que la primera';
  return er;
}
async function guardarConfig(btn) {
  const tok = $('#cfg-token').value.trim(), repo = $('#cfg-erepo').value.trim(), etok = $('#cfg-etoken').value.trim();
  if (tok) { if (!(await A.probarToken(tok))) return toast('Ese token no tiene permiso de escritura sobre ' + A.REPO); D.config.token = tok; A.ponerToken(tok); }
  if (repo || etok) D.config.buzon = { repo: repo || (D.config.buzon || {}).repo, token: etok || (D.config.buzon || {}).token };
  if (await guardarCon(btn, { socios: 'todos' }, 'Actualizar configuración', 'Configuración guardada')) renderAdmin();
}
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target;
  if (f.id === 'f-login') entrar(f);
  if (f.id === 'f-clave') cambiarClave(f);
  if (f.id === 'f-socio') guardarSocio(f);
  if (f.id === 'f-usu') guardarUsuario(f);
  if (f.id === 'f-mail') { const para = $('#ml-para').value.trim(); if (!/^\s*[^\s@,]+@[^\s@,]+\.[^\s@,]+\s*(,\s*[^\s@,]+@[^\s@,]+\.[^\s@,]+\s*)*$/.test(para)) return toast('Revisá los correos: separalos con coma'); enviarAsistencia(+f.dataset.n, para, $('#ml-msg').value, f.querySelector('.btn-blue')); }
});
document.addEventListener('input', e => { const t = e.target, d = t.dataset;
  if (t.id === 'a-q') renderSocios();
  if (!mc || !t.closest('#v-macero')) return;
  if (d.cargo !== undefined) { const f = mc.filas[+d.cargo]; f.cargo = t.value; const row = t.closest('.ar'); if (row) { const pi = row.querySelector('.pend-in'); if (pi) pi.value = fmt(numDe(f.cargo) || 0); const pl = row.querySelector('.pend-l'); if (pl) pl.textContent = 'Queda pendiente ' + fmt(Math.max(0, (numDe(f.cargo) || 0) - (numDe(f.pagado) || 0))) + ' en su estado de cuenta'; } resumenMacero(); }
  if (d.pagado !== undefined) { mc.filas[+d.pagado].pagado = t.value; resumenMacero(); }
  if (d.nombre !== undefined) mc.filas[+d.nombre].nombre = t.value;
  if (d.extra !== undefined) mc.filas[+d.extra].extras[+d.j] = t.value;
  if (d.campo !== undefined) mc.campos[+d.campo] = t.value;
  if (t.id === 'mc-fecha') mc.fecha = t.value; if (t.id === 'mc-hora') mc.hora = t.value; if (t.id === 'mc-tc') mc.tc = t.value;
  if (t.id === 'mc-q') renderFilas();
});
document.addEventListener('change', async e => { const t = e.target, d = t.dataset;
  if (t.id === 'nm-dest') { $('#nm-lista').hidden = t.value !== 'algunos'; return; }
  if (t.id === 'usu-file' && t.files[0]) {
    try { const j = JSON.parse(await new Promise((ok, ko) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = ko; fr.readAsText(t.files[0]); }));
      const r = importarUsuarios(j.usuarios); t.value = '';
      if (!r.cambiados.length) return toast('No había usuarios nuevos para importar');
      if (await guardarCon($('#usu-imp'), { usuarios: r.cambiados, socios: r.socios }, 'Importar usuarios', r.cambiados.length + ' usuarios listos')) renderAdmin();
    } catch (er) { console.error(er); toast('El archivo no es válido'); }
    return;
  }
  if (!mc || !t.closest('#v-macero')) return;
  if (t.id === 'mc-sesion') { ultimoGuardado = null; cargarSesion(+t.value); }
  if (t.id === 'mc-macero') mc.macero = t.value;
  if (t.id === 'mc-cobra') { mc.cobra = !t.checked; renderFilas(); resumenMacero(); }
  if (d.medio !== undefined) { const f = mc.filas[+d.medio]; f.medio = t.value; f.falta = false; t.classList.remove('falta'); if (f.medio === 'Pendiente') f.pagado = '0.00'; renderFilas(); resumenMacero(); }
  if (d.mon !== undefined) { mc.filas[+d.mon].moneda = t.value; resumenMacero(); }
});
document.addEventListener('focusout', e => { const t = e.target; if (t.matches && t.matches('input.num')) { const v = numDe(t.value); if (!isNaN(v) && t.value.trim() !== '') { t.value = fmt2(v); t.dispatchEvent(new Event('input', { bubbles: true })); } } });

/* ---------- Semitono animado ---------- */
let canv = [];
function sizeDots() { canv = [...$$('canvas[data-dots]')].filter(c => c.offsetParent !== null).map(c => { const r = c.getBoundingClientRect(), dp = Math.min(devicePixelRatio || 1, 2); c.width = r.width * dp; c.height = r.height * dp; const x = c.getContext('2d'); x.setTransform(dp, 0, 0, dp, 0, 0); return { x, w: r.width, h: r.height }; }); draw(performance.now()); }
function draw(t) { canv.forEach(({ x, w, h }) => { x.clearRect(0, 0, w, h); const g = 20, tt = t / 1000;
  for (let yy = g / 2; yy < h; yy += g) for (let xx = g / 2; xx < w; xx += g) { let s = Math.max(0, 1 - Math.hypot(xx / w - .92, (yy / h + .1) * .9) * 1.25); if (s <= 0) continue;
    s *= .75 + .25 * Math.sin(tt * 1.1 + xx * .035 + yy * .02); const rr = s * 4.2; if (rr < .35) continue; const hs = (Math.sin(xx * 12.9898 + yy * 78.233) * 43758.5453) % 1;
    x.fillStyle = hs > .9 ? 'rgba(254,221,0,.9)' : hs < -.94 ? 'rgba(218,41,28,.85)' : 'rgba(255,255,255,' + (.12 + s * .25) + ')'; x.beginPath(); x.arc(xx, yy, rr, 0, 6.283); x.fill(); } }); }
(function loop(t) { if (!still()) draw(t || 0); requestAnimationFrame(loop); })();
addEventListener('resize', sizeDots);

/* ---------- Accesibilidad ---------- */
const ab = $('#a11y-btn'), ap = $('#a11y');
ab.addEventListener('click', () => { ap.hidden = !ap.hidden; ab.setAttribute('aria-expanded', !ap.hidden); });
const pref = { sz: 1, tg: {} }; try { Object.assign(pref, JSON.parse(localStorage.getItem('a11y') || '{}')); } catch (_) { }
function applyA11y() { root.style.setProperty('--scale', pref.sz);
  $$('.a11y .sz button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.sz === +pref.sz));
  $$('.a11y .tg').forEach(b => { const on = !!pref.tg[b.dataset.tg]; b.setAttribute('aria-pressed', on); if (b.dataset.tg !== 'guide') root.classList.toggle(b.dataset.tg, on); });
  $('#guide').hidden = !pref.tg.guide; try { localStorage.setItem('a11y', JSON.stringify(pref)); } catch (_) { } setTimeout(sizeDots, 50); }
ap.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.sz) pref.sz = +b.dataset.sz; if (b.dataset.tg) pref.tg[b.dataset.tg] = !pref.tg[b.dataset.tg]; if (b.id === 'a11y-reset') { pref.sz = 1; pref.tg = {}; } applyA11y(); });
addEventListener('pointermove', e => { if (pref.tg.guide) $('#guide').style.top = (e.clientY - 22) + 'px'; });
applyA11y();
try { if (localStorage.getItem('aviso-ok')) $('#notice').hidden = true; } catch (_) { }

function ctxPortal() { return { buzon: () => (D && D.config && D.config.buzon) || null, S, A, EC, show, toast, esc, fmt, fmt2, numDe, cargar, LIB_PDF, logo, bajar, ocupado, hoyISO, openSheet, closeSheet, normal, slug, genClave, getDir: () => DIR, setDir: d => { DIR = d; } }; }
window.__portal = { datosAsistencia: n => datosAsistencia(n) };
iniciar();
})();
