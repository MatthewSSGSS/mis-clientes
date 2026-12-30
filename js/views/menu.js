// =============================================================================
// views/menu.js — Menú: todo lo que tiene la app, por grupos y con colores.
// Ruta: #/menu (en computador las secciones están en la barra lateral)
// =============================================================================

import { atajos, usarAtajo, GRUPOS } from '../atajos.js';
import { videoFondo, conectarFondos } from '../videos.js';
import { icon, cabecera } from '../ui.js';
import { esc } from '../util.js';

export function render(root) {
  const lista = atajos();
  const mosaico = (a) => `
    <button class="mos" type="button" data-atajo="${a.id}" data-color="${a.color}">
      <span class="mos-ic">${icon(a.icono)}</span>
      <b>${esc(a.titulo)}</b><span class="small">${esc(a.sub)}</span>
    </button>`;
  const grande = (a) => `
    <button class="mos mos-grande" type="button" data-atajo="${a.id}">
      ${videoFondo('curvas')}
      <span class="mos-ic">${icon(a.icono)}</span>
      <b>${esc(a.titulo)}</b><span class="small">${esc(a.sub)}</span>
    </button>`;

  root.innerHTML = `
    ${cabecera({ titulo: 'Menú', sub: 'Todo lo que puedes hacer' })}
    <div class="page">
      <button class="search-falso" type="button" data-buscar-todo>${icon('search')} Buscar en toda la app</button>
      ${GRUPOS.map((g) => {
        const suyos = lista.filter((a) => a.grupo === g.id);
        return suyos.length ? `
        <section class="section">
          <h2 class="section-title mb-12">${esc(g.nombre)}</h2>
          <div class="mosaico">${suyos.map((a) => (a.id === 'carros' ? grande(a) : mosaico(a))).join('')}</div>
        </section>` : '';
      }).join('')}
      <button class="btn btn-outline btn-block btn-lg mt-24" type="button" data-cerrar-sesion>${icon('logout')} Cerrar sesión</button>
    </div>`;
  conectarFondos(root);
  root.querySelectorAll('[data-atajo]').forEach((b) => b.addEventListener('click', () => usarAtajo(b.dataset.atajo)));
}
