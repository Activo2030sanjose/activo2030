#!/usr/bin/env node
/**
 * sellar-pago.js  –  Sella un comprobante de pago con la llave pública del portal
 * y lo sube a pagos/entrantes/ en la rama datos del repositorio.
 *
 * Uso:
 *   node sellar-pago.js \
 *     --socio "David Solís Miranda" \
 *     --monto 9000 \
 *     --fecha "2026-11-30" \
 *     --medio "SINPE Móvil" \
 *     --ref "202611300283002836730318" \
 *     --desc "Membresía noviembre y macerías" \
 *     --foto "/ruta/a/foto.jpg"   (opcional)
 *
 * Requisitos:
 *   - GITHUB_TOKEN en env con permisos de escritura al repo
 *   - La llave pública en pagos/llave.json (rama datos) o se pasa con --pub <archivo>
 */

const fs = require('fs');
const https = require('https');
const path = require('path');
const { subtle } = globalThis.crypto || require('crypto').webcrypto;

const REPO = 'Activo2030sanjose/activo2030';
const BRANCH = 'datos';

// ---- Parsear argumentos ----
const args = {};
process.argv.slice(2).forEach((v, i, a) => { if (v.startsWith('--')) args[v.slice(2)] = a[i + 1]; });

const necesario = ['socio', 'monto', 'fecha', 'medio', 'ref', 'desc'];
const falta = necesario.filter(k => !args[k]);
if (falta.length) { console.error('Faltan parámetros: ' + falta.join(', ')); process.exit(1); }

const TOKEN = process.env.GITHUB_TOKEN;
if (!TOKEN) { console.error('Falta GITHUB_TOKEN'); process.exit(1); }

// ---- Helpers ----
function ghApi(metodo, ruta, cuerpo) {
  return new Promise((ok, fail) => {
    const opts = {
      hostname: 'api.github.com', path: '/repos/' + REPO + ruta, method: metodo,
      headers: { 'User-Agent': 'sellar-pago', 'Authorization': 'token ' + TOKEN, 'Content-Type': 'application/json', 'Accept': 'application/vnd.github.v3+json' }
    };
    const req = https.request(opts, res => {
      let d = ''; res.on('data', c => d += c); res.on('end', () => { try { ok(JSON.parse(d)); } catch (e) { ok(d); } });
    });
    req.on('error', fail);
    if (cuerpo) req.write(JSON.stringify(cuerpo));
    req.end();
  });
}

async function leerArchivo(ruta) {
  const r = await ghApi('GET', '/contents/' + ruta + '?ref=' + BRANCH);
  if (r.message) return null;
  return JSON.parse(Buffer.from(r.content, 'base64').toString('utf8'));
}

async function subirArchivo(ruta, obj, sha) {
  const contenido = Buffer.from(JSON.stringify(obj)).toString('base64');
  const body = { message: 'Pago sellado: ' + args.socio + ' ' + args.fecha, content: contenido, branch: BRANCH };
  if (sha) body.sha = sha;
  return ghApi('PUT', '/contents/' + ruta, body);
}

// ---- Cifrado RSA-OAEP (igual que almacen.js) ----
async function sellar(rsaPubJwk, datos) {
  const llave = await subtle.importKey('jwk', rsaPubJwk, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
  // 1. Generar llave AES-GCM efímera
  const aes = await subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']);
  const aesRaw = await subtle.exportKey('raw', aes);
  // 2. Cifrar datos con AES
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cifrado = await subtle.encrypt({ name: 'AES-GCM', iv }, aes, new TextEncoder().encode(JSON.stringify(datos)));
  // 3. Cifrar la llave AES con RSA
  const llaveEnv = await subtle.encrypt({ name: 'RSA-OAEP' }, llave, aesRaw);
  // 4. Empaquetar como en almacen.js
  const b64 = ab => Buffer.from(ab).toString('base64');
  return { v: 2, llave: b64(llaveEnv), iv: b64(iv), datos: b64(cifrado) };
}

// ---- Main ----
(async () => {
  console.log('Leyendo la llave pública del portal…');
  let pub = null;

  if (args.pub) {
    pub = JSON.parse(fs.readFileSync(args.pub, 'utf8'));
  } else {
    const paq = await leerArchivo('pagos/llave.json');
    if (!paq || !paq.rsaPub) {
      console.error('No encontré pagos/llave.json en la rama datos. Entrá al portal como admin para publicarla, o pasala con --pub archivo.json');
      process.exit(1);
    }
    pub = paq.rsaPub;
  }

  const payload = {
    socio: args.socio,
    monto: parseFloat(String(args.monto).replace(/[₡,\s]/g, '')),
    fecha: args.fecha,
    medio: args.medio,
    ref: args.ref,
    desc: args.desc,
    ts: Date.now()
  };

  if (args.foto) {
    const fotoData = fs.readFileSync(args.foto);
    const ext = path.extname(args.foto).replace('.', '') || 'jpg';
    payload.foto = 'data:image/' + ext + ';base64,' + fotoData.toString('base64');
  }

  console.log('Sellando…');
  const sello = await sellar(pub, payload);

  const id = Date.now() + '-' + Math.random().toString(36).slice(2, 8);
  const ruta = 'pagos/entrantes/' + id + '.json';

  console.log('Subiendo a ' + ruta + '…');
  const r = await subirArchivo(ruta, { sello }, null);

  if (r.content && r.content.name) {
    console.log('✓ Pago sellado y subido correctamente.');
    console.log('  Archivo: ' + r.content.path);
    console.log('  Aparecerá en Tesorería → Pagos al próximo login de admin.');
  } else {
    console.error('Error al subir:', JSON.stringify(r, null, 2));
    process.exit(1);
  }
})();
