// =============================================================================
// compartir-carro.js — Código QR y enlace para que el cliente vea un carro.
//
// El enlace lleva a carro.html. El nombre y el WhatsApp de quien comparte van
// después del "#", así que no llegan a ningún servidor ni quedan en el repositorio.
// =============================================================================

import * as store from './store.js';
import { abrirHoja, cerrarHoja, aviso } from './ui.js';
import { esc, icon, telefonoInternacional, telefonoBonito, esDemo } from './util.js';
import { enlaceTexto, atributos } from './whatsapp.js';

const miNumero = () => { const a = store.ajustes(); return telefonoInternacional(a.miWhatsApp, a.codigoPais); };
const sirve = (n) => n.length >= 10 && n.length <= 15;

export function enlaceCarro(carro) {
  const url = new URL('carro.html', location.href.split('#')[0]);
  url.search = '';
  const q = new URLSearchParams({ c: carro.id });
  const nombre = store.ajustes().nombre.trim().slice(0, 40);
  if (nombre) q.set('n', nombre);
  if (sirve(miNumero()) && !esDemo) q.set('t', miNumero());
  url.hash = q.toString();
  return url.href;
}

/** Dibuja el QR como SVG (negro sobre blanco, para que lo lea cualquier cámara). */
export async function dibujarQR(texto) {
  const { default: qrcode } = await import('./vendor/qrcode.js');
  const qr = qrcode(0, 'M');
  qr.addData(texto); qr.make();
  const n = qr.getModuleCount(), b = 4;
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x + b} ${y + b}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n + 2 * b} ${n + 2 * b}" shape-rendering="crispEdges" role="img" aria-label="Código QR"><path fill="#fff" d="M0 0h${n + 2 * b}v${n + 2 * b}H0z"/><path fill="#000" d="${d}"/></svg>`;
}

/** Pide el nombre y el WhatsApp la primera vez (o para cambiarlos). */
function pedirDatos(carro) {
  const a = store.ajustes();
  abrirHoja({
    titulo: 'Tus datos para el cliente',
    cuerpo: `
      <p class="muted mb-12">El cliente los verá al abrir el carro, para que te escriba a ti.</p>
      <form id="f-mis-datos">
        <div class="field"><label for="c-nombre">Tu nombre</label><input id="c-nombre" class="input" value="${esc(a.nombre)}" autocapitalize="words" autocomplete="name" maxlength="40"></div>
        <div class="field"><label for="c-wa">Tu WhatsApp</label><input id="c-wa" class="input" type="tel" inputmode="tel" value="${esc(a.miWhatsApp)}" placeholder="300 123 4567" autocomplete="tel">
          <span class="field-error" role="alert" hidden>Escribe el número completo, por ejemplo 300 123 4567.</span></div>
      </form>`,
    pie: '<button class="btn btn-primary btn-block" type="submit" form="f-mis-datos">Guardar y ver el código</button>',
    montar: (el) => el.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      const miWhatsApp = el.querySelector('#c-wa').value.trim();
      if (!sirve(telefonoInternacional(miWhatsApp, a.codigoPais))) { el.querySelector('.field-error').hidden = false; el.querySelector('#c-wa').focus(); return; }
      store.actualizarAjustes({ nombre: el.querySelector('#c-nombre').value.trim(), miWhatsApp });
      compartirCarro(carro);
    }),
  });
}

export async function compartirCarro(carro) {
  if (!sirve(miNumero())) { pedirDatos(carro); return; }
  const a = store.ajustes(), url = enlaceCarro(carro);
  let qr;
  try { qr = await dibujarQR(url); } catch (e) { console.error('qr', e); aviso('No se pudo crear el código. Revisa tu conexión a internet.', { icono: 'x' }); return; }
  const mensaje = `Mira el Nissan ${carro.nombre}: cómo es por dentro y por fuera, su mecánica y sus datos.\n${url}`;
  abrirHoja({
    titulo: `Compartir ${carro.nombre}`,
    cuerpo: `
      <div class="qr-caja">${qr}<b>Nissan ${esc(carro.nombre)}</b></div>
      <p class="center muted mt-12">Pídele al cliente que apunte la cámara de su celular al código.</p>
      <p class="center small muted mt-8">Verá tu nombre${a.nombre ? ` (${esc(a.nombre)})` : ''} y tu WhatsApp ${esc(telefonoBonito(a.miWhatsApp)).replaceAll(' ', '&nbsp;')}. <button class="link-btn" type="button" data-cambiar>Cambiar</button></p>
      <p class="center mt-8"><a class="link-btn" href="${esc(url)}">Ver lo que ve el cliente</a></p>`,
    pie: `
      <button class="btn btn-outline" type="button" data-copiar>${icon('copy')} Copiar</button>
      <a class="btn btn-wa" href="${esc(enlaceTexto(mensaje))}" ${atributos()} data-enviar>${icon('send')} WhatsApp</a>`,
    montar: (el) => {
      el.querySelector('[data-cambiar]').addEventListener('click', () => pedirDatos(carro));
      el.querySelector('[data-enviar]').addEventListener('click', () => setTimeout(cerrarHoja, 300));
      el.querySelector('[data-copiar]').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(url); aviso('Enlace copiado'); } catch { aviso('No se pudo copiar. Usa el botón de WhatsApp.', { icono: 'x' }); }
      });
    },
  });
}
