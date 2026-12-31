// =============================================================================
// views/carros.js — Vitrina de carros: video, mecánica en 3D, ficha y código QR.
// La ve cualquier cuenta (son datos públicos). Las lecciones de cada carro solo
// salen si la cuenta puede ver la biblioteca.
// Rutas: #/carros · #/carros/<id>
// =============================================================================

import { CARROS, carroDe, silueta } from '../carros.js';
import { destacados, boton3dOficial, fichaCarro, montarMecanica } from '../carro-vista.js';
import { compartirCarro } from '../compartir-carro.js';
import { cajaVideo, conectarCajas, SEDE } from '../videos.js';
import { tieneAcceso } from '../biblioteca.js';
import { ponerLecciones } from './biblioteca.js';
import { FOTOS } from '../config.js';
import { icon, cabecera } from '../ui.js';
import { esc } from '../util.js';

let detalle = null; // { id, acceso, cuerpo, mecanica } del carro abierto (se reutiliza al redibujar)

export function render(root, { params }) {
  const carro = carroDe(params[0]);
  if (carro) pintarCarro(root, carro); else pintarVitrina(root);
}

function pintarVitrina(root) {
  root.innerHTML = `
    ${cabecera({ titulo: 'Carros', sub: 'Míralos en video y muéstraselos a tu cliente', foto: FOTOS.carros })}
    <div class="page page-wide">
      <div class="vitrina">
        ${CARROS.map((c) => `
          <article class="vit">
            ${cajaVideo(c)}
            <div class="vit-txt">
              <div><h2>${esc(c.nombre)}</h2><p class="small muted">${esc(c.tipo)}</p></div>
              <dl class="vit-datos">${c.destacados.slice(0, 3).map(([v, t]) => `<div><dd>${esc(v)}</dd><dt>${esc(t)}</dt></div>`).join('')}</dl>
              <div class="vit-acc">
                <a class="btn btn-sec" href="#/carros/${c.id}">${icon('cube')} Conocerlo</a>
                <button class="btn btn-outline btn-icon" type="button" data-compartir="${c.id}" aria-label="Compartir ${esc(c.nombre)} con un cliente">${icon('qr')}</button>
              </div>
            </div>
          </article>`).join('')}
        <article class="vit">
          ${cajaVideo(SEDE)}
          <div class="vit-txt"><div><h2>${esc(SEDE.nombre)}</h2><p class="small muted">${esc(SEDE.tipo)}</p></div></div>
        </article>
      </div>
    </div>`;
  conectarCajas(root);
  root.querySelectorAll('[data-compartir]').forEach((b) => b.addEventListener('click', () => compartirCarro(carroDe(b.dataset.compartir))));
}

function pintarCarro(root, carro) {
  const acceso = tieneAcceso();
  // Si los datos de la app cambian, se conserva el modelo 3D que ya está armado
  if (detalle?.id !== carro.id || detalle.acceso !== acceso || !detalle.mecanica.vivo()) {
    detalle?.mecanica.destruir();
    const cuerpo = document.createElement('div');
    cuerpo.innerHTML = `
      ${cajaVideo(carro, { grande: true })}
      ${destacados(carro)}
      <div class="carro-acciones">
        <button class="btn btn-primary btn-lg btn-block" type="button" data-compartir>${icon('qr')} Compartir con el cliente</button>
      </div>
      <h2 class="bib-sub">Mecánica</h2>
      <div data-mecanica></div>
      <div class="mt-24 oficial">${boton3dOficial(carro)}</div>
      ${fichaCarro(carro)}
      ${acceso ? `
      <h2 class="bib-sub">Tus lecciones de ${esc(carro.nombre)}</h2>
      <p class="hint mb-12">Solo para ti: el cliente no las ve.</p>
      <div data-lecciones></div>` : ''}`;
    conectarCajas(cuerpo);
    cuerpo.querySelector('[data-compartir]').addEventListener('click', () => compartirCarro(carro));
    detalle = { id: carro.id, acceso, cuerpo, mecanica: montarMecanica(cuerpo.querySelector('[data-mecanica]'), carro) };
  }
  root.innerHTML = `
    ${cabecera({ titulo: carro.nombre, sub: carro.lema, volver: '#/carros' })}
    <div class="page carro-pag"></div>`;
  root.querySelector('.carro-pag').append(detalle.cuerpo);
  if (acceso) ponerLecciones(detalle.cuerpo.querySelector('[data-lecciones]'), carro);
}

/** Tira de carros para Inicio. */
export const tiraCarros = () => `
  <div class="tira">${CARROS.map((c) => `<a class="tira-c" href="#/carros/${c.id}">${silueta(c)}<b>${esc(c.nombre)}</b><span class="small">${esc(c.tipo)}</span></a>`).join('')}</div>`;
