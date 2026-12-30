// =============================================================================
// buscar.js — El buscador de toda la app. Los resultados salen siempre en el
// mismo orden y separados por tipo: clientes, citas, mensajes programados,
// carros, lecciones y cosas para hacer.
// =============================================================================

import * as store from './store.js';
import { tipoCita, horaCita, proximaFecha } from './engine.js';
import { abrirCita } from './citas.js';
import { abrirFormularioProgramado } from './views/mensajes.js';
import { buscarClientes } from './views/clientes.js';
import { buscarLecciones, contarLecciones } from './views/biblioteca.js';
import { abrirFormularioCliente } from './cliente-form.js';
import { atajos, usarAtajo } from './atajos.js';
import { CARROS, carrosEn, silueta } from './carros.js';
import { icon, avatar, etapa as infoEtapa, badgeCategoria, abrirHoja, cerrarHoja } from './ui.js';
import { esc, norm, plural, relativo, telefonoBonito, hoy, coincideCliente } from './util.js';

const MAX = 4;

const fila = (ir, marca, titulo, sub, fin = '') => `
  <button class="g-row" type="button" data-r="${esc(ir)}">
    ${marca}
    <span class="li-body"><span class="li-title">${esc(titulo)}</span><span class="li-sub">${esc(sub)}</span></span>
    ${fin || icon('chev-r', 'chev')}
  </button>`;
const marcaIcono = (ic, color) => `<span class="icon-badge" data-color="${color}">${icon(ic)}</span>`;

const filaCliente = (c) => {
  const e = infoEtapa(c.etapa);
  return fila(`cliente:${c.id}`, avatar(c.nombre), c.nombre,
    [c.vehiculoComprado || c.vehiculoInteres, telefonoBonito(c.telefono)].filter(Boolean).join(' · ') || 'Sin más datos',
    `<span class="pill" data-color="${e.color}">${esc(e.nombre)}</span>`);
};

/** Grupos con resultados: [{ titulo, icono, color, n, filas, mas }] */
function grupos(texto) {
  const q = norm(texto);
  const tiene = (...xs) => xs.some((x) => norm(x).includes(q));
  const out = [];
  const poner = (titulo, icono, color, lista, dibujar, mas = '') => {
    if (lista.length) out.push({ titulo, icono, color, n: lista.length, filas: lista.slice(0, MAX).map(dibujar).join(''), mas: lista.length > MAX ? mas : '' });
  };

  const clientes = store.clientes().filter((c) => coincideCliente(c, texto))
    .sort((a, b) => norm(b.nombre).startsWith(q) - norm(a.nombre).startsWith(q)); // primero por nombre
  poner('Clientes', 'users', 'blue', clientes, filaCliente, 'clientes');

  const citas = store.citas().filter((ct) => ct.estado === 'pendiente' && ct.fecha >= hoy()
    && tiene(store.cliente(ct.clienteId)?.nombre, ct.vehiculo, ct.notas, tipoCita(ct.tipo).nombre, 'cita'))
    .sort((a, b) => `${a.fecha}${a.hora}`.localeCompare(`${b.fecha}${b.hora}`));
  poner('Citas', 'calendar', 'violet', citas, (ct) => fila(`cita:${ct.id}`, marcaIcono(tipoCita(ct.tipo).icon, tipoCita(ct.tipo).color),
    `${tipoCita(ct.tipo).nombre} · ${store.cliente(ct.clienteId)?.nombre || ''}`, `${relativo(ct.fecha)} · ${horaCita(ct.hora)}`));

  const mensajes = store.programados().filter((p) => tiene(p.titulo, p.texto));
  poner('Mensajes programados', 'send', 'green', mensajes, (p) => {
    const prox = proximaFecha(p, hoy());
    return fila(`mensaje:${p.id}`, badgeCategoria(p.categoria), p.titulo || 'Mensaje programado', p.activa === false ? 'Pausado' : prox ? relativo(prox) : 'Ya pasó');
  });

  const carros = [...new Set([...carrosEn(texto), ...CARROS.filter((c) => tiene(c.nombre, c.tipo))])];
  poner('Carros', 'car', 'amber', carros, (c) => fila(`carro:${c.id}`, `<span class="r-carro">${silueta(c)}</span>`, c.nombre, 'Video, mecánica en 3D, ficha y QR'));

  const lecciones = contarLecciones(texto);
  if (lecciones) {
    out.push({ titulo: 'Biblioteca Nissan', icono: 'book', color: 'violet', n: lecciones, mas: '',
      filas: fila('lecciones:', marcaIcono('book', 'violet'), `Ver ${plural(lecciones, 'diapositiva', 'diapositivas')}`, `Las que hablan de “${texto.trim()}”`) });
  }

  poner('Para hacer', 'sparkles', 'cyan', atajos().filter((a) => tiene(a.titulo, a.sub, a.palabras)),
    (a) => fila(`atajo:${a.id}`, marcaIcono(a.icono, a.color), a.titulo, a.sub));
  return out;
}

const bloque = (g) => `
  <section class="r-grupo">
    <h3 class="r-tit" data-color="${g.color}">${icon(g.icono)} ${esc(g.titulo)} <span class="count">${g.n}</span></h3>
    ${g.filas}
    ${g.mas === 'clientes' ? `<button class="r-mas" type="button" data-r="todos:">Ver los ${g.n} clientes</button>` : ''}
  </section>`;

/** Llena `caja` con lo que coincide. Devuelve cuántos grupos salieron. */
export function pintarResultados(caja, texto) {
  const gs = grupos(texto);
  caja.innerHTML = gs.length ? gs.map(bloque).join('') : `
    <div class="r-nada">
      <div class="li-body"><b>No encontré “${esc(texto.trim())}”</b><span class="small muted">¿Es un cliente nuevo?</span></div>
      <button class="btn btn-primary btn-sm" type="button" data-r="registrar:" data-registrar>${icon('plus', 'i-sm')} Registrar</button>
    </div>`;
  return gs.length;
}

/** Abre lo que se tocó. `ir` viene de data-r: "tipo:id". */
function abrir(ir, texto) {
  const [tipo, id] = ir.split(/:(.*)/s);
  if (tipo === 'cliente') location.hash = `#/cliente/${id}`;
  else if (tipo === 'carro') location.hash = `#/carros/${id}`;
  else if (tipo === 'todos') { buscarClientes(texto); location.hash = '#/clientes'; }
  else if (tipo === 'lecciones') { buscarLecciones(texto); location.hash = '#/biblioteca'; }
  else if (tipo === 'cita') abrirCita(id);
  else if (tipo === 'mensaje') abrirFormularioProgramado(id);
  else if (tipo === 'atajo') usarAtajo(id);
  else if (tipo === 'registrar') {
    const t = texto.trim();
    abrirFormularioCliente(null, { campos: { nombre: /\d/.test(t) ? '' : t, telefono: t.replace(/\D/g, '').length >= 6 ? t : '' } });
  }
}

/**
 * Conecta un campo de búsqueda con la caja donde salen los resultados.
 * @param {{vacio?:string, antes?:()=>void}} [o] vacio: qué mostrar sin texto · antes: se llama antes de abrir algo
 */
export function conectarBuscador(input, caja, { vacio = '', antes } = {}) {
  const pintar = () => {
    const hay = !!norm(input.value).trim();
    if (hay) pintarResultados(caja, input.value); else caja.innerHTML = vacio;
    caja.hidden = !hay && !vacio;
  };
  input.addEventListener('input', pintar);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); const p = caja.querySelector('[data-r]'); if (p && input.value.trim()) p.click(); }
    if (e.key === 'Escape' && input.value) { e.stopPropagation(); input.value = ''; pintar(); }
  });
  caja.addEventListener('click', (e) => {
    const b = e.target.closest('[data-r]');
    if (!b) return;
    antes?.();
    abrir(b.dataset.r, input.value);
  });
  pintar();
}

/** Ventana de búsqueda, para abrirla desde cualquier pantalla. */
export function abrirBuscador() {
  const recientes = [...store.clientes()].sort((a, b) => (b.actualizado || b.creado || '').localeCompare(a.actualizado || a.creado || '')).slice(0, 5);
  const vacio = recientes.length
    ? `<section class="r-grupo"><h3 class="r-tit" data-color="blue">${icon('clock')} Últimos clientes</h3>${recientes.map(filaCliente).join('')}</section>`
    : '<p class="muted small center r-ayuda">Escribe un nombre, un carro o lo que quieras hacer.</p>';
  abrirHoja({
    titulo: 'Buscar',
    alta: true,
    cuerpo: `
      <label class="search r-campo">${icon('search')}<span class="sr-only">Buscar en toda la app</span>
        <input class="input" type="search" placeholder="Cliente, cita, carro…" data-buscar-global autocomplete="off" enterkeyhint="search" autofocus>
      </label>
      <div class="r-lista" data-r-lista></div>`,
    montar: (el) => conectarBuscador(el.querySelector('[data-buscar-global]'), el.querySelector('[data-r-lista]'), { vacio, antes: () => cerrarHoja() }),
  });
}
