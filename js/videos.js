// =============================================================================
// videos.js — Videos de la app. No usa los datos de la app (carro.html lo comparte).
//   • Fondos: carreteras de Mixkit (licencia gratuita), guardados en video/.
//   • Un video de cada carro: SOLO del canal oficial de Nissan Colombia en YouTube
//     (@NissanColombiaOficial). En otros países cambian la forma y las versiones.
//     Se muestran con el reproductor de YouTube; nunca se copian al repositorio.
//
// Solo carros: `ini` y `fin` (segundos) dejan por fuera las partes donde habla o
// aparece una persona. Si cambias un video, revisa ese tramo completo.
// `alto`: grabado con el celular parado · `mudo`: el tramo empieza a mitad de una
// frase, así que arranca sin sonido · `enfoque`: qué altura de la foto se ve (0–100).
// =============================================================================

import { esc, icon } from './util.js';

const YT = 'https://www.youtube-nocookie.com';
const foto = (id, cual) => `https://i.ytimg.com/vi/${id}/${cual}.jpg`;

export const VIDEOS = {
  xtrail:     { yt: 'i6hEAO0Gebo', ini: 6, fin: 15, alto: true, mudo: true, foto: foto('i6hEAO0Gebo', 'oar3'), enfoque: 60 },
  qashqai:    { yt: '-7j1evBi3E0', ini: 0, fin: 13, alto: true, nota: 'Grabado en la Costa: sale junto a la Ventana al Mundo, en Barranquilla.', foto: foto('-7j1evBi3E0', 'oar1'), enfoque: 74 },
  pathfinder: { yt: 'dAAXM8o3Kg0', ini: 1, fin: 33, alto: true, foto: foto('dAAXM8o3Kg0', 'oar1'), enfoque: 70 },
  kait:       { yt: '-5IUk0Sz5rU', ini: 0, fin: 16, alto: true, foto: foto('-5IUk0Sz5rU', 'oar3'), enfoque: 50 },
  kicks:      { yt: 'DgvTRoCCI5M', ini: 20, fin: 32, alto: true, mudo: true, foto: foto('DgvTRoCCI5M', 'oar3'), enfoque: 42 },
  versa:      { yt: 'a_rpJ6_w3Qo', ini: 0, fin: 21, alto: true, foto: foto('98pOq09doeQ', 'oar1'), enfoque: 56 },
  frontier:   { yt: 'FeAqY-ZDPik', ini: 0, fin: 37, alto: true, foto: foto('FeAqY-ZDPik', 'oar1'), enfoque: 46 },
  sede:       { yt: 'OlL0vlhhWv8', ini: 0, fin: 39, alto: true, foto: foto('OlL0vlhhWv8', 'oar3'), enfoque: 52 },
};

/** La vitrina de Barranquilla: va al final de Carros. */
export const SEDE = { id: 'sede', nombre: 'Nissan en Barranquilla', tipo: 'Vitrina de la sede Prado' };

// --- Fondos en movimiento -----------------------------------------------------------
export const FONDOS = ['autopista', 'curvas', 'atardecer', 'puente'];
/** Uno distinto cada día. */
export const fondoDelDia = () => FONDOS[Math.floor(Date.now() / 86400000) % FONDOS.length];

// Con "Reducir movimiento" o "Ahorro de datos" se queda la foto
const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || !!navigator.connection?.saveData;

/** Lugar del fondo de carretera. Hay que llamar a `conectarFondos` después. */
export const videoFondo = (nombre) => `<div class="vf" data-fondo="${nombre}" aria-hidden="true"></div>`;

// Andan solo mientras se ven (cuida la batería)
const vigia = 'IntersectionObserver' in window ? new IntersectionObserver((xs) => xs.forEach(({ target: v, isIntersecting }) => {
  if (isIntersecting) v.play().catch(() => {}); else v.pause();
})) : null;

// Los fondos ya armados se reutilizan: la pantalla se vuelve a dibujar con cada
// cambio de datos y, si se rehicieran, el video parpadearía y empezaría de cero.
const armados = new Map();
function armarFondo(clave, nombre) {
  if (!armados.has(clave)) {
    const caja = document.createElement('div');
    caja.innerHTML = `<img src="video/${nombre}.jpg" alt="">${quieto() || !vigia ? '' : `<video src="video/${nombre}.mp4" muted loop playsinline preload="metadata" tabindex="-1"></video>`}`;
    const v = caja.querySelector('video');
    if (v) {
      v.muted = true; // iPhone solo lo deja arrancar en silencio
      v.addEventListener('playing', () => v.classList.add('listo'), { once: true });
      vigia.observe(v);
    }
    armados.set(clave, caja);
  }
  return armados.get(clave);
}

/** Pone los fondos en los lugares que dejó `videoFondo`. */
export function conectarFondos(root) {
  root.querySelectorAll('[data-fondo]').forEach((el) => {
    const nombre = el.dataset.fondo;
    // La bienvenida se ve encima de Inicio: cada una necesita el suyo
    el.replaceChildren(armarFondo(`${nombre}${el.closest('.welcome') ? '-bienvenida' : ''}`, nombre));
  });
}

// --- Video de un carro ------------------------------------------------------------------
/** Portada con botón de reproducir. El video se pide a YouTube solo al tocarla. */
export function cajaVideo(carro, { grande = false } = {}) {
  const v = VIDEOS[carro.id];
  if (!v) return '';
  return `
    <figure class="vc ${grande ? 'vc-grande' : ''} ${v.alto ? 'vc-alto' : ''}" data-video="${carro.id}">
      <button class="vc-tapa" type="button" aria-label="Ver el video de ${esc(carro.nombre)}">
        <img src="${v.foto}" alt="" loading="lazy" referrerpolicy="no-referrer"${v.enfoque ? ` style="object-position:50% ${v.enfoque}%"` : ''}>
        <span class="vc-play">${icon('play')}</span>
        <span class="vc-txt">Ver el video</span>
      </button>
      ${grande ? `<figcaption class="hint">Video oficial de Nissan Colombia.${v.nota ? ` ${esc(v.nota)}` : ''}</figcaption>` : ''}
    </figure>`;
}

/** Conecta las portadas dentro de `root` (sirve también para las que aparezcan después). */
export function conectarCajas(root) {
  root.addEventListener('error', (e) => { // sin internet, o YouTube quitó la foto
    if (e.target.matches?.('.vc-tapa img')) e.target.closest('.vc').classList.add('sin-foto');
  }, true);
  root.addEventListener('click', (e) => {
    const tapa = e.target.closest('.vc-tapa');
    if (tapa) reproducir(tapa.closest('.vc'), root);
  });
}

function reproducir(caja, root) {
  const v = VIDEOS[caja.dataset.video];
  const tapa = caja.querySelector('.vc-tapa');
  if (!navigator.onLine) { caja.querySelector('.vc-txt').textContent = 'Necesitas internet para verlo'; return; }
  root.querySelectorAll('.vc iframe').forEach((f) => f.dispatchEvent(new Event('cerrar'))); // uno a la vez
  const p = new URLSearchParams({ autoplay: 1, playsinline: 1, rel: 0, enablejsapi: 1, origin: location.origin, hl: 'es' });
  if (v.ini) p.set('start', v.ini);
  if (v.fin) p.set('end', v.fin);
  if (v.mudo) p.set('mute', 1);
  const f = document.createElement('iframe');
  f.src = `${YT}/embed/${v.yt}?${p}`;
  f.title = tapa.getAttribute('aria-label');
  f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  f.allowFullscreen = true;

  // Al terminar vuelve la portada, para que YouTube no ofrezca otros videos
  const cerrar = () => {
    window.removeEventListener('message', oir);
    f.remove(); tapa.hidden = false;
    caja.querySelector('.vc-txt').textContent = 'Verlo otra vez';
  };
  let empezo = false;
  const oir = (e) => {
    if (!f.isConnected) { window.removeEventListener('message', oir); return; }
    if (e.source !== f.contentWindow || e.origin !== YT) return;
    let estado;
    try { const m = JSON.parse(e.data); estado = m.event === 'onStateChange' ? m.info : m.info?.playerState; } catch { return; }
    if (estado === 1) empezo = true;
    if (estado === 0 && empezo) cerrar();
  };
  window.addEventListener('message', oir);
  f.addEventListener('cerrar', cerrar);
  f.addEventListener('load', () => f.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1 }), YT));
  tapa.hidden = true;
  caja.prepend(f);
  if (v.alto) caja.scrollIntoView({ block: 'center', behavior: 'smooth' }); // al abrirse crece hacia abajo
}
