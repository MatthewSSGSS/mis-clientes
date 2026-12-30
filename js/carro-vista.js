// =============================================================================
// carro-vista.js — Un carro en pantalla: modelo 3D de la mecánica, explicación de
// cada parte y ficha. Lo usan la biblioteca (js/views/biblioteca.js) y la página
// que ve el cliente (carro.html). No depende de los datos de la app.
// =============================================================================

import { SISTEMAS, REVISADO, partesDe, pasosDe } from './carros.js';
import { esc, icon } from './util.js';

const VISTAS = [['esquina', 'Esquina'], ['lado', 'Lado'], ['arriba', 'Arriba'], ['frente', 'Frente']];
const MS_PASO = 3200;

export const destacados = (carro) => `
  <dl class="carro-datos">${carro.destacados.map(([v, t]) => `<div><dt>${esc(t)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;

export const boton3dOficial = (carro) => `
  <a class="btn btn-primary btn-lg btn-block" href="${esc(carro.showroom)}" target="_blank" rel="noopener">${icon('cube')} Verlo por fuera y por dentro en 3D</a>
  <p class="hint center mt-8">Abre el Showroom oficial de Nissan Colombia. Elige la versión y toca “Interior” o “Personaliza”.</p>`;

export function fichaCarro(carro) {
  const tabla = (filas) => `<dl class="ficha-t">${filas.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
  const lista = (xs) => `<ul class="ficha-l">${xs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const { todas, segun } = carro.seguridad;
  return `
    <h2 class="bib-sub">Ficha</h2>
    ${carro.nota ? `<p class="small muted mb-12">${esc(carro.nota)}</p>` : ''}
    <div class="grouped">
      ${carro.ficha.map(([t, filas], i) => `<details class="ficha-g" ${i ? '' : 'open'}><summary>${esc(t)}${icon('chev-r', 'chev')}</summary>${tabla(filas)}</details>`).join('')}
      <details class="ficha-g"><summary>Seguridad${icon('chev-r', 'chev')}</summary>
        <p class="small muted">En todas las versiones</p>${lista(todas)}
        ${segun.length ? `<p class="small muted mt-12">Según la versión</p>${lista(segun)}` : ''}
      </details>
      <details class="ficha-g"><summary>Versiones${icon('chev-r', 'chev')}</summary>${lista(carro.versiones)}</details>
    </div>
    <p class="hint mt-12">Datos del <a href="${esc(carro.catalogo)}" target="_blank" rel="noopener">catálogo</a> y la <a href="${esc(carro.pagina)}" target="_blank" rel="noopener">página</a> de Nissan Colombia, revisados en ${REVISADO}. Pueden cambiar según la versión y el año: confírmalos antes de comprar.</p>`;
}

/**
 * Dibuja la mecánica de un carro dentro de `el`.
 * Devuelve { vivo(), destruir() }. Se limpia solo si la pantalla cambia.
 */
export function montarMecanica(el, carro) {
  const partes = partesDe(carro), pasos = pasosDe(carro);
  const sistemas = SISTEMAS.filter((s) => partes.some((p) => p.sistema === s.id));
  const color = Object.fromEntries(SISTEMAS.map((s) => [s.id, s.hex]));
  const num = (p) => `<span class="m3-num fijo" style="--m3:${color[p.sistema]}"><b>${p.n}</b></span>`;
  let sistema = '', pieza = '', paso = -1, conCuerpo = true, modelo = null, reloj = 0, vivo = true;

  el.innerHTML = `
    <div class="m3-escena" data-escena>
      <p class="m3-estado" role="status" data-estado>Armando el modelo…</p>
      <div class="m3-barra" hidden data-barra>
        <div class="m3-vistas" role="group" aria-label="Desde dónde verlo">${VISTAS.map(([v, t]) => `<button type="button" data-vista="${v}">${t}</button>`).join('')}</div>
        <button type="button" class="m3-cuerpo" data-cuerpo-carro aria-pressed="true">Carrocería</button>
      </div>
    </div>
    <div class="chips m3-chips" role="group" aria-label="Sistemas del carro">
      <button class="chip" type="button" data-sistema="">Todo</button>
      ${sistemas.map((s) => `<button class="chip" type="button" data-sistema="${s.id}" style="--m3:${s.hex}"><span class="m3-punto"></span>${esc(s.corto)}</button>`).join('')}
    </div>
    <div class="card card-pad m3-panel" data-panel-mec aria-live="polite"></div>
    <details class="card m3-lista" data-lista>
      <summary>Las ${partes.length} partes, en orden${icon('chev-r', 'chev')}</summary>
      ${sistemas.map((s) => `<h3 style="--m3:${s.hex}"><span class="m3-punto"></span>${esc(s.nombre)}</h3>
        ${partes.filter((p) => p.sistema === s.id).map((p) => `<button type="button" class="m3-fila" data-pieza="${p.id}">${num(p)}<span><b>${esc(p.nombre)}</b>${p.dato ? `<span class="small muted">${esc(p.dato)}</span>` : ''}</span></button>`).join('')}`).join('')}
    </details>
    <p class="hint mt-8">Dibujo ilustrativo hecho para explicar: la forma y el lugar de las piezas son aproximados.</p>`;

  const $ = (s) => el.querySelector(s);
  const escena = $('[data-escena]'), panel = $('[data-panel-mec]');

  function pintar() {
    el.querySelectorAll('[data-sistema]').forEach((b) => b.setAttribute('aria-pressed', !pieza && paso < 0 && b.dataset.sistema === sistema));
    el.querySelectorAll('.m3-fila').forEach((b) => b.setAttribute('aria-current', b.dataset.pieza === pieza));
    if (paso >= 0) {
      panel.innerHTML = `
        <h3>Cómo se mueve</h3>
        <ol class="m3-pasos">${pasos.map((x, i) => `<li ${i === paso ? 'class="on" aria-current="step"' : ''}><button type="button" data-paso-mec="${i}">${esc(x.texto)}</button></li>`).join('')}</ol>
        <button class="btn btn-outline btn-block" type="button" data-parar>Terminar</button>`;
    } else if (pieza) {
      const p = partes.find((x) => x.id === pieza);
      panel.innerHTML = `
        <div class="m3-titulo">${num(p)}<div><h3>${esc(p.nombre)}</h3>${p.dato ? `<p class="small m3-dato">${esc(p.dato)}</p>` : ''}</div></div>
        <p>${esc(p.texto)}</p>
        <div class="m3-nav">
          <button class="btn btn-outline btn-sm" type="button" data-mover="-1" aria-label="Parte anterior">${icon('chev-l')}</button>
          <button class="btn btn-ghost btn-sm" type="button" data-sistema="">Ver todo</button>
          <button class="btn btn-outline btn-sm" type="button" data-mover="1" aria-label="Parte siguiente">${icon('chev-r')}</button>
        </div>`;
    } else {
      const s = SISTEMAS.find((x) => x.id === sistema);
      panel.innerHTML = `
        <p>${s ? `<b>${esc(s.nombre)}.</b> Toca un número para saber qué hace.` : '<b>Gíralo con el dedo</b> y toca un número para saber qué hace esa parte.'}</p>
        ${s ? `<div class="m3-atajos">${partes.filter((p) => p.sistema === sistema).map((p) => `<button type="button" class="m3-fila" data-pieza="${p.id}">${num(p)}<b>${esc(p.nombre)}</b></button>`).join('')}</div>`
          : `<button class="btn btn-block mt-12" type="button" data-andar>${icon('play')} Ver cómo se mueve</button>`}`;
    }
    modelo?.mostrar(paso >= 0 ? { sistema: '', pieza: '', flujo: true, foco: pasos[paso].pieza } : { sistema, pieza, flujo: false, foco: '' });
  }
  const elegir = (id) => { parar(); pieza = id || ''; pintar(); };
  const parar = () => { clearInterval(reloj); reloj = 0; paso = -1; };
  const andar = (i = 0) => {
    clearInterval(reloj); paso = i; pintar();
    reloj = setInterval(() => { if (!el.isConnected) { parar(); return; } paso = (paso + 1) % pasos.length; pintar(); }, MS_PASO);
  };

  el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if ('sistema' in d) { sistema = d.sistema; elegir(''); }
    else if (d.pieza) {
      elegir(d.pieza);
      if (escena.getBoundingClientRect().top < 0) escena.scrollIntoView({ block: 'start', behavior: 'smooth' });
    } else if (d.mover) {
      const i = partes.findIndex((p) => p.id === pieza);
      elegir(partes[(i + Number(d.mover) + partes.length) % partes.length].id);
      panel.querySelector(`[data-mover="${d.mover}"]`).focus({ preventScroll: true });
    } else if ('andar' in d) andar();
    else if ('pasoMec' in d) andar(Number(d.pasoMec));
    else if ('parar' in d) elegir('');
    else if (d.vista) modelo?.vista(d.vista);
    else if ('cuerpoCarro' in d) { conCuerpo = !conCuerpo; b.setAttribute('aria-pressed', conCuerpo); modelo?.cuerpo(conCuerpo); }
  });
  pintar();

  function destruir() {
    if (!vivo) return;
    vivo = false; parar(); modelo?.destruir(); modelo = null;
    window.removeEventListener('hashchange', revisar);
  }
  const revisar = () => setTimeout(() => { if (!el.isConnected) destruir(); }, 0);
  window.addEventListener('hashchange', revisar);

  // La librería 3D pesa: se pide solo aquí, y si el equipo no puede, queda la lista
  import('./modelo3d.js').then((m) => {
    if (!vivo) return;
    modelo = m.montar(escena, carro, { alTocar: (id) => { if (id || pieza) elegir(id); } });
    $('[data-estado]').remove(); $('[data-barra]').hidden = false;
    pintar();
  }).catch((e) => {
    console.warn('modelo 3D', e);
    if (!vivo) return;
    $('[data-estado]').textContent = navigator.onLine ? 'Este equipo no pudo mostrar el modelo 3D. Abajo están todas las partes explicadas.' : 'Sin internet no se puede abrir el modelo. Abajo están todas las partes explicadas.';
    $('[data-lista]').open = true;
  });
  return { vivo: () => vivo, destruir };
}
