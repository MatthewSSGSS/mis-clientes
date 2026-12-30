// =============================================================================
// views/aprender.js — Lista de lecciones para practicar (js/tutorial.js).
// Ruta: #/aprender
// =============================================================================

import { LECCIONES, terminadas, abrirLeccion } from '../tutorial.js';
import { usarAtajo } from '../atajos.js';
import { abrirBuscador } from '../buscar.js';
import { FOTOS } from '../config.js';
import { icon, cabecera } from '../ui.js';
import { esc, plural } from '../util.js';

/** "Hacerlo de verdad": la acción real de cada lección. */
function hacer(real) {
  if (real === 'buscar') abrirBuscador();
  else if (real === 'inicio') location.hash = '#/hoy';
  else usarAtajo(real);
}

/** Abre una lección; al salir se redibuja la pantalla donde estaba. */
export const practicar = (id, redibujar) => abrirLeccion(id, { alSalir: redibujar, hacer });

export function render(root) {
  const listas = terminadas();
  const n = LECCIONES.filter((l) => listas.includes(l.id)).length;
  const sig = LECCIONES.find((l) => !listas.includes(l.id));
  root.innerHTML = `
    ${cabecera({
      titulo: 'Aprende a usarla', foto: FOTOS.aprender,
      sub: 'Practica tocando, con personas inventadas. No se envía nada ni se cambian tus clientes.',
      extra: `<div class="cab-avance"><div class="meta-bar"><span style="width:${Math.max(4, (n / LECCIONES.length) * 100)}%"></span></div><b>${n} de ${LECCIONES.length}</b></div>`,
    })}
    <div class="page">
      ${sig ? `<button class="btn btn-sec btn-lg btn-block mt-16" type="button" data-leccion="${sig.id}">${icon('play')} ${n ? 'Seguir' : 'Empezar'}: ${esc(sig.titulo)}</button>` : ''}
      <ol class="lecciones mt-16">
        ${LECCIONES.map((l, i) => `
          <li><button class="leccion" type="button" data-leccion="${l.id}" data-color="${l.color}">
            <span class="mos-ic">${icon(l.icono)}</span>
            <span class="li-body"><b>${i + 1}. ${esc(l.titulo)}</b><span class="small muted">${esc(l.sub)} · ${plural(l.pasos.length, 'paso', 'pasos')}</span></span>
            ${listas.includes(l.id) ? `<span class="leccion-ok">${icon('check', 'i-sm')} Hecha</span>` : icon('chev-r', 'chev')}
          </button></li>`).join('')}
      </ol>
    </div>`;
  root.querySelectorAll('[data-leccion]').forEach((b) => b.addEventListener('click', () => practicar(b.dataset.leccion, () => { if (root.isConnected) render(root); })));
}
