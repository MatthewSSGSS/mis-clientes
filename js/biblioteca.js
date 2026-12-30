// =============================================================================
// biblioteca.js — Biblioteca Nissan: permisos, descarga, buscador y carga.
//
// El material (diapositivas de capacitación) es privado y NO está en este
// repositorio: vive en Supabase Storage, en el espacio privado `biblioteca`
// (ver supabase/biblioteca.sql). Solo lo ven las cuentas autorizadas.
//   datos.json      { version, decks, slides, glossary }
//   s/<deck>/<n>.jpg  una imagen por diapositiva
// Lo que ya se abrió queda guardado en el equipo para verlo sin internet, y se
// borra al cerrar sesión, al cambiar de cuenta o si se quita el permiso.
// =============================================================================

import * as nube from './nube.js';

const ESPACIO = 'biblioteca';
const CACHE_BIB = 'biblioteca-mis-clientes'; // no empieza por "mis-clientes-": sw.js no la borra
const CLAVE = 'misclientes:biblioteca'; // { uid, puedeSubir } de la cuenta con permiso

let permiso = null; // { uid, puedeSubir }
let datos = null;
let indice = null;
let cargando = null;
const urls = new Map(); // ruta → URL temporal de la imagen
const bajando = new Map(); // ruta → promesa (para no pedir dos veces la misma)

const espacio = () => nube.cliente().storage.from(ESPACIO);

// --- Permiso ------------------------------------------------------------------------
function leerPermiso() {
  try { return JSON.parse(localStorage.getItem(CLAVE)); } catch { return null; }
}

export const tieneAcceso = () => !!permiso && permiso.uid === nube.usuarioActual()?.id;
export const puedeSubir = () => tieneAcceso() && permiso.puedeSubir;

/** Usa el permiso guardado en el equipo (para no esperar a internet al abrir). */
export async function recordarAcceso() {
  const uid = nube.usuarioActual()?.id;
  const guardado = leerPermiso();
  if (guardado && guardado.uid !== uid) await olvidar(); // era de otra cuenta
  else permiso = guardado;
}

/** Pregunta a la nube si la cuenta tiene permiso. Devuelve true si algo cambió. */
export async function revisarAcceso() {
  const uid = nube.usuarioActual()?.id;
  if (!uid || !navigator.onLine) return false;
  const antes = JSON.stringify(permiso);
  const { data, error } = await nube.cliente().from('biblioteca_acceso').select('puede_subir').eq('user_id', uid).maybeSingle();
  if (error) {
    // Sin la tabla (no se ha ejecutado biblioteca.sql) nadie tiene acceso.
    // Con cualquier otro error se deja lo que ya se sabía.
    if (error.code !== 'PGRST205' && error.code !== '42P01') return false;
  }
  if (nube.usuarioActual()?.id !== uid) return false;
  if (data) {
    permiso = { uid, puedeSubir: !!data.puede_subir };
    try { localStorage.setItem(CLAVE, JSON.stringify(permiso)); } catch { /* */ }
  } else if (permiso) await olvidar();
  return JSON.stringify(permiso) !== antes;
}

async function borrarGuardado() {
  urls.forEach((u) => URL.revokeObjectURL(u));
  urls.clear();
  bajando.clear();
  try { await caches.delete(CACHE_BIB); } catch { /* sin caché disponible */ }
}

/** Borra de este equipo todo lo de la biblioteca. */
export async function olvidar() {
  permiso = null; datos = null; indice = null; cargando = null;
  try { localStorage.removeItem(CLAVE); } catch { /* */ }
  await borrarGuardado();
}

// --- Copia en el equipo ----------------------------------------------------------------
const llave = (ruta) => `./__biblioteca/${ruta}`;
async function leerGuardado(ruta) {
  try { return (await (await caches.open(CACHE_BIB)).match(llave(ruta))) || null; } catch { return null; }
}
async function guardar(ruta, blob) {
  try { await (await caches.open(CACHE_BIB)).put(llave(ruta), new Response(blob)); } catch { /* sin espacio */ }
}

// --- Datos (textos, presentaciones y glosario) --------------------------------------------
export const datosListos = () => datos;

function usarDatos(d) { datos = d; indice = null; }

async function bajarDatos() {
  const { data, error } = await espacio().download('datos.json');
  if (error) {
    const estado = String(error.status || error.statusCode || error.originalError?.status || '');
    if (estado === '404' || (estado === '400' && /not.?found/i.test(error.message || ''))) return null; // todavía no se ha cargado
    throw error;
  }
  return { d: JSON.parse(await data.text()), blob: data };
}

/** Trae lo que haya en la nube; si es una versión nueva, bota las imágenes viejas. */
async function actualizar() {
  const uid = permiso?.uid;
  const r = await bajarDatos();
  if (!r || permiso?.uid !== uid || r.d.version === datos?.version) return false;
  if (datos) await borrarGuardado();
  usarDatos(r.d);
  await guardar('datos.json', r.blob);
  return true;
}

/**
 * Carga la biblioteca. Primero la copia del equipo, y busca novedades por detrás.
 * @param {()=>void} [alCambiar] se llama si después llega una versión nueva
 * @returns {Promise<object|null>} null si todavía no se ha cargado contenido
 */
export function cargar(alCambiar) {
  if (cargando) return cargando;
  cargando = (async () => {
    const copia = await leerGuardado('datos.json');
    if (copia) {
      try { usarDatos(await copia.json()); } catch { /* copia dañada: se baja otra vez */ }
    }
    if (datos) actualizar().then((si) => si && alCambiar?.()).catch(() => {});
    else await actualizar();
    return datos;
  })();
  cargando.then((d) => { if (!d) cargando = null; }, () => { cargando = null; });
  return cargando;
}

// --- Imágenes ----------------------------------------------------------------------------
export const rutaImagen = (deck, n) => `s/${deck.id}/${n}.jpg`;

/** URL temporal de una imagen (la baja solo la primera vez). */
export function imagen(ruta) {
  if (urls.has(ruta)) return Promise.resolve(urls.get(ruta));
  if (bajando.has(ruta)) return bajando.get(ruta);
  const p = (async () => {
    let blob = await (await leerGuardado(ruta))?.blob();
    if (!blob) {
      const { data, error } = await espacio().download(ruta);
      if (error) throw error;
      blob = data;
      if (bajando.get(ruta) === p) await guardar(ruta, blob);
    }
    const u = URL.createObjectURL(blob);
    if (bajando.get(ruta) === p) urls.set(ruta, u);
    return u;
  })().finally(() => { if (bajando.get(ruta) === p) bajando.delete(ruta); });
  bajando.set(ruta, p);
  return p;
}

// --- Buscador ------------------------------------------------------------------------------
// El texto se leyó de las imágenes, así que trae errores: se busca por comienzo
// de palabra, por sinónimos y aceptando una letra distinta.
const normal = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/(\d)[.,](\d)/g, '$1$2').replace(/[^a-z0-9]+/g, ' ').trim();

const VACIAS = new Set(('de del la las el los un una unos unas y o u e en que cual cuales cuantos cuantas cuanto cuanta cantidad '
  + 'tiene tienen tener es son por para con sin al a x como se lo le mas me mi su sus hay dime numero nissan carro vehiculo '
  + 'modelo sobre donde esta este estos entre vs versus').split(' '));
const SINONIMOS = {
  cilindros: ['cilindro'], cilindro: ['cilindros'], potencia: ['hp', 'caballos'], caballos: ['hp', 'potencia'], hp: ['potencia'],
  torque: ['nm', 'par'], baul: ['maletero', 'cajuela', 'carga'], maletero: ['baul'], cajuela: ['baul'],
  llantas: ['rines', 'rin', 'neumaticos'], rines: ['llantas', 'rin'], caja: ['transmision'], transmision: ['caja'],
  camara: ['camaras'], camaras: ['camara'], traccion: ['4x4', '4x2', 'awd', '4wd'], frenos: ['freno'], freno: ['frenos'],
  pasajeros: ['puestos', 'asientos'], puestos: ['pasajeros'], dimensiones: ['largo', 'ancho', 'altura'],
  motor: ['motorizacion'], combustible: ['gasolina', 'diesel'],
};
// Nombres de dos palabras que se buscan como una sola
const COMPUESTOS = { xtrail: ['x', 'trail'], epower: ['power', 'epower'], testdrive: ['test', 'drive'] };

function armarIndice() {
  const laminas = datos.slides.map(([d, n, t]) => ({ d, n, t }));
  const porPalabra = new Map();
  laminas.forEach((s, i) => new Set(normal(s.t).split(' ').filter(Boolean)).forEach((w) => {
    if (!porPalabra.has(w)) porPalabra.set(w, []);
    porPalabra.get(w).push(i);
  }));
  return { laminas, porPalabra, textoDeck: datos.decks.map((d) => ` ${normal(`${d.title} ${d.kw} ${d.course}`)} `) };
}

/** ¿Son iguales o cambian en una sola letra? */
function casiIguales(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, e = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++e > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return e + (a.length - i) + (b.length - j) <= 1;
}

function palabrasPara(termino) {
  const out = new Set();
  for (const a of [termino, ...(SINONIMOS[termino] || [])]) {
    for (const w of indice.porPalabra.keys()) {
      if (w === a || (a.length >= 3 && w.startsWith(a))
        || (a.length >= 5 && (casiIguales(w.slice(0, a.length + 1), a) || casiIguales(w, a)))) out.add(w);
    }
  }
  return out;
}

/**
 * Busca diapositivas.
 * @returns {{palabras:Set<string>, completas:object[], parciales:object[]}}
 *   cada resultado: { d: posición de la presentación, n: número, t: texto }
 */
export function buscar(consulta) {
  indice ??= armarIndice();
  const q = normal(consulta).replace(/\bx trail\b/g, 'xtrail').replace(/\be power\b/g, 'epower').replace(/\btest drive\b/g, 'testdrive');
  const terminos = [...new Set(q.split(' ').filter((t) => t && !VACIAS.has(t)))];
  const palabras = new Set();
  const info = terminos.map((t) => {
    const partes = COMPUESTOS[t] || [t];
    const laminas = new Set();
    partes.forEach((p) => palabrasPara(p).forEach((w) => {
      palabras.add(w);
      // "x" sola aparece en todas partes: para X-Trail manda la palabra "trail"
      if (t !== 'xtrail' || p === 'trail') indice.porPalabra.get(w).forEach((i) => laminas.add(i));
    }));
    const decks = new Set(indice.textoDeck.flatMap((txt, k) => (partes.every((p) => txt.includes(p)) ? [k] : [])));
    return { laminas, decks };
  });
  const lista = [];
  indice.laminas.forEach((s, i) => {
    let enTexto = 0, enTitulo = 0;
    info.forEach((x) => { if (x.laminas.has(i)) enTexto++; else if (x.decks.has(s.d)) enTitulo++; });
    if (enTexto) lista.push({ ...s, i, enTexto, todas: enTexto + enTitulo === terminos.length });
  });
  lista.sort((a, b) => b.enTexto - a.enTexto || a.i - b.i);
  return { palabras, completas: lista.filter((x) => x.todas), parciales: lista.filter((x) => !x.todas) };
}

/** Partes del texto donde está lo buscado: [[{t, marca}], …], máximo 3 renglones. */
export function extracto(texto, palabras) {
  const esta = (s) => normal(s).split(' ').some((w) => palabras.has(w));
  const renglones = texto.split('\n');
  const mejores = renglones.map((r, k) => ({ r, k, h: normal(r).split(' ').filter((w) => palabras.has(w)).length }))
    .filter((x) => x.h).sort((a, b) => b.h - a.h || a.k - b.k).slice(0, 3).sort((a, b) => a.k - b.k).map((x) => x.r);
  return (mejores.length ? mejores : renglones.slice(0, 2)).map((r) => r.split(/(\s+)/).map((t) => ({ t, marca: esta(t) })));
}

// --- Cargar el contenido (solo cuentas con puede_subir) --------------------------------------
/**
 * Saca un `const NOMBRE = {…};` del HTML exportado, sin ejecutar nada de ese archivo.
 * En ese archivo cada uno ocupa un solo renglón.
 */
function sacarObjeto(html, nombre) {
  const marca = `const ${nombre} = `;
  const i = html.indexOf(marca);
  if (i < 0) return null;
  const fin = html.indexOf('\n', i);
  return JSON.parse(html.slice(i + marca.length, fin < 0 ? undefined : fin).trim().replace(/;$/, ''));
}

/** Lee el archivo "Biblioteca_Nissan_….html" y revisa que esté completo. */
export async function leerArchivo(archivo) {
  let d = null, img = null;
  try {
    const html = await archivo.text();
    d = sacarObjeto(html, 'DATA');
    img = sacarObjeto(html, 'IMG');
  } catch { /* no tiene la forma esperada */ }
  if (!Array.isArray(d?.decks) || !Array.isArray(d.slides) || !Array.isArray(d.glossary)) throw new Error('Ese archivo no es la biblioteca. Elige el archivo HTML que descargaste.');
  if (!img) throw new Error('Ese archivo no trae las imágenes adentro. Elige el HTML grande (unos 30 MB).');
  const imagenes = [];
  for (const deck of d.decks) {
    if (!/^[\w-]+$/.test(deck.id)) throw new Error('El archivo tiene una presentación con un nombre no válido.');
    for (let n = 1; n <= deck.n; n++) {
      const uri = img[`${deck.id}/${n}`];
      if (!uri?.startsWith('data:image/jpeg;base64,')) throw new Error(`Falta la diapositiva ${n} de "${deck.title}".`);
      imagenes.push({ ruta: rutaImagen(deck, n), uri });
    }
  }
  return { datos: { decks: d.decks, slides: d.slides, glossary: d.glossary }, imagenes };
}

function aBlob(uri) {
  const bin = atob(uri.slice(uri.indexOf(',') + 1));
  return new Blob([Uint8Array.from(bin, (c) => c.charCodeAt(0))], { type: 'image/jpeg' });
}

async function subirUno(ruta, blob, intentos = 3) {
  for (let i = 1; ; i++) {
    const { error } = await espacio().upload(ruta, blob, { upsert: true, contentType: blob.type, cacheControl: '0' });
    if (!error) return;
    if (i >= intentos) throw error;
    await new Promise((r) => setTimeout(r, 800 * i));
  }
}

/**
 * Sube todo. Los textos van de últimos: si se corta a la mitad, la biblioteca
 * sigue como estaba y basta con volver a cargar el archivo.
 */
export async function subir({ datos: d, imagenes }, alAvanzar) {
  let siguiente = 0, hechas = 0, fallo = null;
  const trabajar = async () => {
    while (!fallo && siguiente < imagenes.length) {
      const { ruta, uri } = imagenes[siguiente++];
      try { await subirUno(ruta, aBlob(uri)); } catch (e) { fallo ??= e; return; }
      alAvanzar?.(++hechas, imagenes.length);
    }
  };
  await Promise.all(Array.from({ length: 6 }, trabajar));
  if (fallo) throw fallo;
  const nuevos = { version: Date.now(), ...d };
  const blob = new Blob([JSON.stringify(nuevos)], { type: 'application/json' });
  await subirUno('datos.json', blob);
  await borrarGuardado();
  usarDatos(nuevos);
  await guardar('datos.json', blob);
}
