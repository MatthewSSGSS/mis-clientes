// =============================================================================
// carro-publico.js — Lo que ve el cliente al leer el código QR (carro.html).
// No necesita cuenta y no lee ni guarda datos de la app.
//   carro.html#c=xtrail&n=Nombre&t=573001234567
// =============================================================================

import { CARROS, carroDe, silueta } from './carros.js';
import { cajaVideo, conectarCajas } from './videos.js';
import { destacados, boton3dOficial, fichaCarro, montarMecanica } from './carro-vista.js';
import { esc, icon, esMovil, esInstalada } from './util.js';

const $pagina = document.getElementById('pagina');
let mecanica = null;

function pintar() {
  mecanica?.destruir(); mecanica = null;
  const q = new URLSearchParams(location.hash.slice(1));
  const carro = carroDe(q.get('c'));
  const nombre = (q.get('n') || '').trim().slice(0, 40);
  const tel = /^\d{10,15}$/.test(q.get('t') || '') ? q.get('t') : '';
  const con = (id) => { const p = new URLSearchParams({ c: id }); if (nombre) p.set('n', nombre); if (tel) p.set('t', tel); return `#${p}`; };
  const otros = `
    <div class="carros-grid">${CARROS.filter((c) => c !== carro).map((c) => `
      <a class="carro-card" href="${esc(con(c.id))}">${silueta(c)}<b>${esc(c.nombre)}</b><span class="small muted">${esc(c.tipo)}</span></a>`).join('')}</div>`;
  const pie = `<p class="hint center mt-24">${nombre ? `Página de ${esc(nombre)} para sus clientes. ` : ''}No es una página oficial de Nissan. Nissan y los nombres de los carros son marcas de sus dueños.</p>`;
  const volver = esInstalada() ? `<a class="btn btn-ghost btn-sm" href="./#/carros">${icon('chev-l')} Volver a la app</a>` : '';

  document.title = carro ? `Nissan ${carro.nombre}` : 'Carros Nissan';
  if (!carro) {
    $pagina.innerHTML = `${volver}<header class="page-head"><div><h1>¿Qué carro quieres ver?</h1><p>${nombre ? `Te los comparte ${esc(nombre)}` : 'Elige uno para ver su mecánica y sus datos'}</p></div></header>${otros}${pie}`;
    return;
  }
  const mensaje = `Hola${nombre ? ` ${nombre}` : ''}, vi la información del Nissan ${carro.nombre} y quiero saber más.`;
  const wa = `${esMovil ? 'whatsapp://send?phone=' : 'https://wa.me/'}${tel}${esMovil ? '&' : '?'}text=${encodeURIComponent(mensaje)}`;
  $pagina.innerHTML = `
    ${volver}
    <header class="page-head"><div>
      ${nombre ? `<p class="carro-de">Te lo comparte <b>${esc(nombre)}</b></p>` : ''}
      <h1>Nissan ${esc(carro.nombre)}</h1><p>${esc(carro.lema)}</p>
    </div></header>
    ${cajaVideo(carro, { grande: true })}
    ${destacados(carro)}
    <h2 class="bib-sub">Mira cómo funciona</h2>
    <div data-mecanica></div>
    <div class="mt-24">${boton3dOficial(carro)}</div>
    ${fichaCarro(carro)}
    <h2 class="bib-sub">Otros carros</h2>${otros}${pie}
    ${tel ? `<div class="carro-pie"><a class="btn btn-wa btn-lg btn-block" href="${esc(wa)}" ${esMovil ? '' : 'target="_blank" rel="noopener"'}>${icon('chat')} <span class="una-linea">Escribirle a ${esc(nombre || 'tu asesor')}</span></a></div>` : ''}`;
  $pagina.classList.toggle('con-pie', !!tel);
  mecanica = montarMecanica($pagina.querySelector('[data-mecanica]'), carro);
}

conectarCajas($pagina);
window.addEventListener('hashchange', () => { pintar(); window.scrollTo(0, 0); });
pintar();
