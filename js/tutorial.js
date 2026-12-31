// =============================================================================
// tutorial.js — Lecciones para practicar la app con ejemplos inventados.
//
// Todo pasa en una pantalla de práctica: no toca los clientes de verdad, no envía
// nada por WhatsApp y no guarda más que las lecciones terminadas (en este equipo).
//
// Una lección es una lista de pasos: { ver, texto, toca, escribe? }
//   ver:     HTML de la pantalla de práctica (se arma con las clases de la app)
//   toca:    selector de lo que brilla y hay que tocar
//   escribe: al tocarlo, el texto se escribe solo
// Si cambias una pantalla de la app, revisa que aquí se siga viendo igual.
// =============================================================================

import { icon, avatar } from './ui.js';
import { CARROS, silueta } from './carros.js';
import { esc, esDemo } from './util.js';

const CLAVE = esDemo ? 'misclientes:tutorial-demo' : 'misclientes:tutorial';
const guardado = () => (esDemo ? sessionStorage : localStorage); // en la vista previa, solo mientras está abierta
export const terminadas = () => { try { return JSON.parse(guardado().getItem(CLAVE)) || []; } catch { return []; } };
function guardarTerminada(id) {
  try { guardado().setItem(CLAVE, JSON.stringify([...new Set([...terminadas(), id])])); } catch { /* sin espacio: no importa */ }
}

// --- Piezas de las pantallas de práctica -----------------------------------------------
const barra = (activa) => `
  <div class="p-barra">
    ${[['hoy', 'home', 'Inicio'], ['clientes', 'users', 'Clientes'], ['mas', 'plus', ''], ['mensajes', 'message', 'Mensajes'], ['menu', 'grid', 'Menú']].map(([id, ic, t]) =>
      `<button type="button" data-p="${id}" class="${id === 'mas' ? 'p-mas' : ''} ${id === activa ? 'on' : ''}" ${id === 'mas' ? 'aria-label="Nuevo cliente"' : ''}>${icon(ic)}${t ? `<span>${t}</span>` : ''}</button>`).join('')}
  </div>`;
const cab = (titulo, sub = '') => `<div class="p-cab"><b>${titulo}</b>${sub ? `<span>${sub}</span>` : ''}</div>`;
const campo = (id, nombre, valor = '', ayuda = '') => `
  <button type="button" class="p-campo" data-p="${id}"><span>${nombre}</span><b class="${valor ? '' : 'p-vacio'}" data-valor>${valor || ayuda}</b></button>`;
const boton = (id, texto, ic, clase = 'btn-primary') => `<button type="button" class="btn ${clase} btn-block" data-p="${id}">${icon(ic)} ${texto}</button>`;
const cliente = (id, nombre, sub, fin = '') => `
  <button type="button" class="list-item" data-p="${id}">${avatar(nombre)}<span class="li-body"><span class="li-title">${nombre}</span><span class="li-sub">${sub}</span></span>${fin}</button>`;
const pastilla = (color, t) => `<span class="pill" data-color="${color}">${t}</span>`;
const opcion = (id, t, on = false) => `<button type="button" class="chip" data-p="${id}" aria-pressed="${on}">${t}</button>`;
const mosaico = (id, ic, color, t) => `<button type="button" class="quick" data-p="${id}" data-color="${color}"><span class="icon-badge" data-color="${color}">${icon(ic)}</span>${t}</button>`;
const buscador = (valor = '') => `<button type="button" class="p-buscar" data-p="buscar">${icon('search')}<b class="${valor ? '' : 'p-vacio'}" data-valor>${valor || 'Busca un cliente, una cita, un carro…'}</b></button>`;

const inicio = (dentro) => `${cab('¡Buenos días!', 'Hoy tienes 1 mensaje para enviar')}<div class="p-cuerpo">${dentro}</div>${barra('hoy')}`;
const rapidos = `<div class="quick-grid">${mosaico('venta', 'star', 'green', 'Registrar venta')}${mosaico('pasar', 'upload', 'amber', 'Pasar clientes')}${mosaico('programar', 'send', 'violet', 'Programar mensaje')}${mosaico('cita', 'calendar', 'blue', 'Agendar cita')}</div>`;
const LAURA = 'Laura Restrepo';
const MENSAJE = '¡Feliz cumpleaños, Laura! 🎉 Que tengas un día muy lindo.';
const kicks = CARROS.find((c) => c.id === 'kicks');

const formulario = ({ nombre, tel, carro } = {}) => `
  ${cab('Nuevo cliente')}
  <div class="p-cuerpo">
    ${campo('nombre', 'Nombre', nombre, 'Toca para escribir')}
    ${campo('tel', 'Celular / WhatsApp', tel, 'Toca para escribir')}
    <div class="p-campo"><span>Vehículo de interés</span><div class="chips chips-wrap">${opcion('kicks', 'Kicks', carro)}${opcion('versa', 'Versa')}${opcion('frontier', 'Frontier')}</div></div>
    ${boton('guardar', 'Guardar', 'check')}
  </div>`;
const cita = ({ dia, hora } = {}) => `
  ${cab('Agendar cita con Andrés')}
  <div class="p-cuerpo">
    <div class="p-campo"><span>Tipo de cita</span><div class="chips chips-wrap">${opcion('prueba', 'Prueba de manejo', true)}${opcion('visita', 'Visita')}</div></div>
    <div class="p-campo"><span>Día</span><div class="chips chips-wrap">${opcion('hoy2', 'Hoy')}${opcion('manana', 'Mañana', dia)}</div></div>
    ${campo('hora', 'Hora', hora, 'Toca para elegir')}
    ${boton('agendar', 'Agendar', 'check')}
  </div>`;
const programar = ({ texto, todos } = {}) => `
  ${cab('Programar mensaje')}
  <div class="p-cuerpo">
    <button type="button" class="p-campo p-alto" data-p="texto"><span>Tu mensaje</span><b class="${texto ? '' : 'p-vacio'}" data-valor>${texto || 'Toca para escribir'}</b></button>
    <div class="p-campo"><span>¿Qué día?</span><b>24 de diciembre</b></div>
    <div class="p-campo"><span>¿A quién?</span><div class="chips chips-wrap">${opcion('todos', 'Todos', todos)}${opcion('etapa', 'Por etapa')}${opcion('elegir', 'Elegir')}</div></div>
    ${boton('guardar', 'Programar', 'check')}
  </div>`;
const ficha = `
  <div class="p-cab p-ficha"><span class="p-quien">${avatar(LAURA)}<b>${LAURA}</b></span><span>Kicks · 300 000 0000</span>
    <div class="p-acc"><button type="button" data-p="wa">${icon('chat')} WhatsApp</button><button type="button" data-p="llamar">${icon('phone')} Llamar</button><button type="button" data-p="cita">${icon('calendar')} Cita</button></div></div>
  <div class="p-cuerpo"><div class="p-campo"><span>Etapa</span><div class="chips chips-wrap">${opcion('e1', 'Nuevo')}${opcion('e2', 'Cotizado', true)}${opcion('e3', 'Negociando')}</div></div>
  <div class="p-campo"><span>Próximo seguimiento</span><b>Mañana</b></div></div>`;
const chat = (enviado) => `
  <div class="p-chat"><div class="p-chat-top">${avatar(LAURA)}<b>${LAURA}</b></div>
    <div class="p-chat-in">${enviado ? `<div class="bubble">${MENSAJE} <small>✓✓</small></div>` : ''}</div>
    <div class="p-chat-pie"><span>${enviado ? 'Mensaje' : MENSAJE}</span><button type="button" data-p="mandar" aria-label="Enviar">${icon('send')}</button></div></div>`;

// --- Lecciones -----------------------------------------------------------------------------
export const LECCIONES = [
  {
    id: 'registrar', titulo: 'Registrar un cliente', sub: 'Con su nombre, celular y carro', icono: 'users', color: 'blue', real: 'nuevo',
    final: 'Laura ya quedó en tu lista. La app te va a recordar cuándo escribirle.',
    pasos: [
      { ver: inicio(`${buscador()}${rapidos}`), toca: 'mas', texto: 'Laura entró a la vitrina y quiere un Kicks. Toca el botón <b>+</b> para registrarla.' },
      { ver: formulario(), toca: 'nombre', escribe: LAURA, texto: 'Aquí va su nombre. <b>Toca el campo</b> y se escribe solo.' },
      { ver: formulario({ nombre: LAURA }), toca: 'tel', escribe: '300 000 0000', texto: 'Ahora su <b>celular</b>. Con él le escribes por WhatsApp.' },
      { ver: formulario({ nombre: LAURA, tel: '300 000 0000' }), toca: 'kicks', texto: '¿Qué carro le gustó? Elige <b>Kicks</b>.' },
      { ver: formulario({ nombre: LAURA, tel: '300 000 0000', carro: true }), toca: 'guardar', texto: 'Solo falta <b>Guardar</b>.' },
    ],
  },
  {
    id: 'buscar', titulo: 'Encontrar a alguien', sub: 'Escribes una parte y aparece', icono: 'search', color: 'violet', real: 'buscar',
    final: 'El buscador también encuentra citas, mensajes programados y carros. Cada cosa sale en su grupo.',
    pasos: [
      { ver: inicio(`${buscador()}${rapidos}`), toca: 'buscar', escribe: 'laura', texto: 'Laura te está llamando y no recuerdas qué carro quería. <b>Toca el buscador</b>.' },
      { ver: inicio(`${buscador('laura')}<div class="search-results p-res"><section class="r-grupo"><h3 class="r-tit" data-color="blue">${icon('users')} Clientes <span class="count">1</span></h3>${cliente('laura', LAURA, 'Kicks · 300 000 0000', pastilla('violet', 'Cotizado'))}</section><section class="r-grupo"><h3 class="r-tit" data-color="violet">${icon('calendar')} Citas <span class="count">1</span></h3>${cliente('ct', LAURA, 'Prueba de manejo · Mañana')}</section></div>`), toca: 'laura', texto: 'Ahí está, con su cita también. <b>Toca su nombre</b>.' },
      { ver: ficha, toca: 'wa', texto: 'Esta es su ficha: el carro, la etapa y cuándo escribirle. Desde aquí puedes tocar <b>WhatsApp</b>.' },
    ],
  },
  {
    id: 'whatsapp', titulo: 'Enviar un WhatsApp', sub: 'La app te dice a quién y cuándo', icono: 'chat', color: 'green', real: 'inicio',
    final: 'En la app pasa igual: tú escribes, WhatsApp se abre con el mensaje listo y tú decides si lo envías.',
    pasos: [
      { ver: inicio(`<p class="p-tit">Para hoy</p><div class="group-label" data-color="pink">${icon('gift')} Cumpleaños</div><div class="task">${avatar(LAURA)}<span class="li-body"><span class="li-title">${LAURA}</span><span class="li-sub">Cumple años hoy</span></span><button type="button" class="btn btn-wa btn-sm" data-p="enviar">${icon('chat', 'i-sm')} Enviar</button></div>`), toca: 'enviar', texto: 'Hoy cumple años Laura y la app te avisa sola. Toca <b>Enviar</b>.' },
      { ver: `${cab('Cumpleaños')}<div class="p-cuerpo"><button type="button" class="p-campo p-alto" data-p="texto"><span>Tu mensaje</span><b class="p-vacio" data-valor>Toca para escribir</b></button>${boton('abrir', 'Enviar por WhatsApp', 'send', 'btn-wa')}</div>`, toca: 'texto', escribe: MENSAJE, texto: 'Escribe lo que le quieres decir. <b>Toca el cuadro</b>.' },
      { ver: `${cab('Cumpleaños')}<div class="p-cuerpo"><button type="button" class="p-campo p-alto" data-p="texto"><span>Tu mensaje</span><b data-valor>${MENSAJE}</b></button>${boton('abrir', 'Enviar por WhatsApp', 'send', 'btn-wa')}</div>`, toca: 'abrir', texto: 'Toca <b>Enviar por WhatsApp</b>. Tu mensaje pasa a WhatsApp ya escrito.' },
      { ver: chat(false), toca: 'mandar', texto: 'Se abre WhatsApp con el mensaje listo. Toca la <b>flecha</b> para mandarlo.' },
    ],
  },
  {
    id: 'cita', titulo: 'Agendar una cita', sub: 'Pruebas de manejo y visitas', icono: 'calendar', color: 'amber', real: 'cita',
    final: 'El día antes te aparece en Inicio un mensaje para confirmarle la cita.',
    pasos: [
      { ver: inicio(`${buscador()}${rapidos}`), toca: 'cita', texto: 'Andrés quiere probar la Frontier. Toca <b>Agendar cita</b>.' },
      { ver: `${cab('¿Con quién es la cita?')}<div class="p-cuerpo"><div class="list">${cliente('andres', 'Andrés Ruiz', 'Frontier', pastilla('amber', 'Negociando'))}${cliente('l', LAURA, 'Kicks', pastilla('violet', 'Cotizado'))}</div></div>`, toca: 'andres', texto: 'Elige a <b>Andrés</b>.' },
      { ver: cita(), toca: 'manana', texto: '¿Qué día viene? Toca <b>Mañana</b>.' },
      { ver: cita({ dia: true }), toca: 'hora', escribe: '10:00 a. m.', texto: 'Ahora la <b>hora</b>.' },
      { ver: cita({ dia: true, hora: '10:00 a. m.' }), toca: 'agendar', texto: 'Toca <b>Agendar</b> y listo.' },
    ],
  },
  {
    id: 'programar', titulo: 'Programar un mensaje', sub: 'Un saludo para todos tus clientes', icono: 'send', color: 'pink', real: 'programar',
    final: 'Ese día sale en Inicio la lista de clientes. Vas tocando “Enviar” uno por uno, con el mensaje ya escrito.',
    pasos: [
      { ver: inicio(`${buscador()}${rapidos}`), toca: 'mensajes', texto: 'Quieres saludar a todos en Navidad. Abajo, toca <b>Mensajes</b>.' },
      { ver: `${cab('Mensajes', 'Escríbelo hoy, envíalo ese día')}<div class="p-cuerpo">${boton('nuevo', 'Programar mensaje', 'calendar')}</div>${barra('mensajes')}`, toca: 'nuevo', texto: 'Toca <b>Programar mensaje</b>.' },
      { ver: programar(), toca: 'texto', escribe: '¡Feliz Navidad, {nombre}! 🎄', texto: 'Escribe el saludo. Donde dice <b>{nombre}</b>, cada cliente ve el suyo.' },
      { ver: programar({ texto: '¡Feliz Navidad, {nombre}! 🎄' }), toca: 'todos', texto: '¿A quién? Toca <b>Todos</b>.' },
      { ver: programar({ texto: '¡Feliz Navidad, {nombre}! 🎄', todos: true }), toca: 'guardar', texto: 'Toca <b>Programar</b>.' },
    ],
  },
  {
    id: 'carro', titulo: 'Mostrar un carro', sub: 'Con video, 3D y un código QR', icono: 'car', color: 'cyan', real: 'carros',
    final: 'El cliente apunta la cámara al código y ve el carro en su celular. También se lo puedes enviar por WhatsApp.',
    pasos: [
      { ver: inicio(`${buscador()}${rapidos}`), toca: 'menu', texto: 'Un cliente quiere ver el Kicks. Toca <b>Menú</b>: ahí está todo.' },
      { ver: `${cab('Menú', 'Todo lo que puedes hacer')}<div class="p-cuerpo"><div class="mosaico">${[['carros', 'car', 'amber', 'Carros', 'Videos, 3D y QR'], ['b', 'calendar', 'blue', 'Agendar cita', 'Prueba de manejo'], ['c', 'upload', 'green', 'Pasar clientes', 'Del cuaderno'], ['d', 'sliders', 'gray', 'Ajustes', 'Tu nombre']].map(([id, ic, col, t, s]) => `<button type="button" class="mos" data-p="${id}" data-color="${col}"><span class="mos-ic">${icon(ic)}</span><b>${t}</b><span class="small">${s}</span></button>`).join('')}</div></div>${barra('menu')}`, toca: 'carros', texto: 'Toca <b>Carros</b>.' },
      { ver: `${cab('Carros')}<div class="p-cuerpo"><div class="carros-grid">${CARROS.filter((c) => ['kicks', 'kait', 'versa', 'frontier'].includes(c.id)).map((c) => `<button type="button" class="carro-card" data-p="${c.id}">${silueta(c)}<b>${esc(c.nombre)}</b></button>`).join('')}</div></div>`, toca: 'kicks', texto: 'Elige el <b>Kicks</b>.' },
      { ver: `${cab(esc(kicks.nombre), esc(kicks.tipo))}<div class="p-cuerpo"><div class="p-carro">${silueta(kicks)}</div>${boton('compartir', 'Compartir con el cliente', 'qr')}</div>`, toca: 'compartir', texto: 'Aquí están el video, la mecánica en 3D y la ficha. Toca <b>Compartir</b>.' },
    ],
  },
];

// --- La práctica -----------------------------------------------------------------------------
const espera = (ms) => new Promise((r) => { setTimeout(r, ms); });

/**
 * Abre una lección a pantalla completa.
 * @param {string} id
 * @param {{alSalir?:()=>void, hacer?:(real:string)=>void}} [o] hacer: "hacerlo de verdad"
 */
export function abrirLeccion(id, { alSalir, hacer } = {}) {
  if (document.querySelector('.tut')) return;
  let leccion = LECCIONES.find((l) => l.id === id) || LECCIONES[0];
  let paso = 0, ocupado = false, turno = 0;
  const app = document.getElementById('app');
  const el = document.createElement('div');
  el.className = 'tut';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  document.body.append(el);
  app.inert = true;
  document.body.style.overflow = 'hidden';
  history.pushState({ tutorial: true }, ''); // el botón "atrás" del celular cierra la lección

  const objetivo = () => el.querySelector(`.tut-cel [data-p="${leccion.pasos[paso].toca}"]`);

  function pintar() {
    turno++; ocupado = false;
    const p = leccion.pasos[paso];
    el.setAttribute('aria-label', `Lección: ${leccion.titulo}`);
    el.innerHTML = `
      <header class="tut-top">
        <div class="li-body"><b>${esc(leccion.titulo)}</b><span class="small">Práctica con personas inventadas</span></div>
        <button class="btn btn-glass btn-icon" type="button" data-t="cerrar" aria-label="Salir de la práctica">${icon('x')}</button>
      </header>
      <div class="tut-pasos" role="img" aria-label="Paso ${paso + 1} de ${leccion.pasos.length}">${leccion.pasos.map((_, i) => `<span class="${i < paso ? 'si' : i === paso ? 'on' : ''}"></span>`).join('')}</div>
      <p class="tut-texto" role="status"><span class="tut-n">${paso + 1}</span><span>${p.texto}</span></p>
      <div class="tut-cel">${p.ver}</div>
      <footer class="tut-pie">
        <button class="btn btn-glass" type="button" data-t="atras" ${paso ? '' : 'disabled'}>${icon('chev-l')} Atrás</button>
        <button class="btn btn-glass" type="button" data-t="solo">Hazlo por mí ${icon('chev-r')}</button>
      </footer>`;
    const o = objetivo();
    // Solo se puede tocar lo que brilla; lo demás es de adorno
    el.querySelectorAll('.tut-cel button').forEach((b) => { if (b !== o) b.tabIndex = -1; });
    o.classList.add('tut-aqui');
    const cel = el.querySelector('.tut-cel');
    const abajo = o.getBoundingClientRect().bottom - cel.getBoundingClientRect().bottom;
    if (abajo > -12) cel.scrollTop = abajo + 60;
    o.focus({ preventScroll: true });
  }

  async function avanzar() {
    if (ocupado) return;
    ocupado = true;
    const mio = turno;
    const p = leccion.pasos[paso], o = objetivo();
    o.classList.remove('tut-aqui'); o.classList.add('tut-ya');
    if (p.escribe) {
      const donde = o.querySelector('[data-valor]');
      donde.classList.remove('p-vacio'); donde.classList.add('p-escribe');
      donde.textContent = '';
      for (const letra of p.escribe) { donde.textContent += letra; await espera(p.escribe.length > 25 ? 22 : 55); if (mio !== turno) return; }
      donde.classList.remove('p-escribe');
      await espera(380);
    } else await espera(260);
    if (mio !== turno || !el.isConnected) return;
    if (paso < leccion.pasos.length - 1) { paso++; pintar(); } else fin();
  }

  function fin() {
    turno++; ocupado = false;
    guardarTerminada(leccion.id);
    const listas = terminadas();
    const sig = LECCIONES.find((l) => !listas.includes(l.id));
    el.innerHTML = `
      <header class="tut-top"><div class="li-body"><b>${esc(leccion.titulo)}</b></div>
        <button class="btn btn-glass btn-icon" type="button" data-t="cerrar" aria-label="Salir de la práctica">${icon('x')}</button></header>
      <div class="tut-fin">
        <div class="tut-chispas" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<i style="--g:${i * 25.7}deg;--k:${i % 5}"></i>`).join('')}</div>
        <span class="tut-bien">${icon('check')}</span>
        <h2>¡Muy bien!</h2>
        <p>${esc(leccion.final)}</p>
        <p class="small">${sig ? `Llevas ${listas.length} de ${LECCIONES.length} lecciones` : 'Terminaste todas las lecciones'}</p>
      </div>
      <footer class="tut-pie tut-pie-fin">
        ${sig ? `<button class="btn btn-primary btn-lg btn-block" type="button" data-t="sig" data-id="${sig.id}">Siguiente: ${esc(sig.titulo)}</button>` : ''}
        <button class="btn ${sig ? 'btn-glass' : 'btn-primary'} btn-lg btn-block" type="button" data-t="real">Hacerlo de verdad</button>
      </footer>`;
    el.querySelector('.tut-pie button').focus({ preventScroll: true });
  }

  let despues = null; // qué hacer cuando ya se cerró
  const quitar = () => {
    window.removeEventListener('popstate', quitar);
    document.removeEventListener('keydown', tecla);
    turno++;
    el.remove();
    app.inert = false;
    document.body.style.overflow = '';
    alSalir?.();
    despues?.();
  };
  const tecla = (e) => { if (e.key === 'Escape') history.back(); };
  window.addEventListener('popstate', quitar);
  document.addEventListener('keydown', tecla);

  el.addEventListener('click', (e) => {
    const t = e.target.closest('[data-t]')?.dataset;
    if (t) {
      if (t.t === 'cerrar') history.back();
      else if (t.t === 'atras') { paso--; pintar(); }
      else if (t.t === 'solo') avanzar();
      else if (t.t === 'sig') { leccion = LECCIONES.find((l) => l.id === t.id); paso = 0; pintar(); }
      else if (t.t === 'real') { const real = leccion.real; despues = () => hacer?.(real); history.back(); }
      return;
    }
    if (!e.target.closest('.tut-cel') || ocupado) return;
    if (objetivo()?.contains(e.target)) { avanzar(); return; }
    // Tocó otra cosa: recordarle dónde es
    const txt = el.querySelector('.tut-texto');
    txt.classList.remove('tut-no'); void txt.offsetWidth; txt.classList.add('tut-no');
  });
  pintar();
}
