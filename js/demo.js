// =============================================================================
// demo.js — Vista previa: la app de verdad con personas inventadas y un
// recorrido que explica cada pantalla. Se abre con el botón de la pantalla de
// iniciar sesión o con el enlace …/?demo (el del README).
//
//   • No lee ni guarda nada en el equipo: store.js, con `esDemo`, deja todo en
//     memoria. Al recargar, los datos inventados vuelven a empezar.
//   • No se conecta a ninguna cuenta y no abre WhatsApp ni llamadas.
//
// Para cambiar el recorrido edita PASOS. Si cambia una pantalla, revisa su `mira`.
// =============================================================================

import * as store from './store.js';
import { FORMATO_CUADERNO } from './config.js';
import { pendientesHoy } from './engine.js';
import { modoSerie } from './enviar.js';
import { abrirLista } from './cuaderno.js';
import { aviso, icon } from './ui.js';
import { hoy, sumarDias, sumarMeses } from './util.js';

const REPOSITORIO = 'https://github.com/MatthewSSGSS/mis-clientes';

// --- Personas inventadas ----------------------------------------------------------
function datosInventados() {
  const h = hoy();
  const mmdd = (f) => f.slice(5);
  const enMes = (dias) => { const f = sumarDias(h, -dias); return f.slice(0, 7) === h.slice(0, 7) ? f : `${h.slice(0, 7)}-01`; };
  const hace = (dias, hora = 10) => { const d = new Date(); d.setDate(d.getDate() - dias); if (dias) d.setHours(hora, 15, 0, 0); return d.toISOString(); };
  const tel = (n) => `300 000 ${String(n).padStart(4, '0')}`; // números que no son de nadie
  const mensaje = (dias, titulo, texto, categoria = 'seguimiento') => ({ id: `h_${dias}_${titulo.length}`, fecha: hace(dias, 11), tipo: 'mensaje', titulo, texto, categoria });

  const gente = [
    { id: 'demo_laura', nombre: 'Laura Restrepo', vehiculoInteres: 'Kicks', etapa: 'cotizado', cumple: mmdd(h), proximoSeguimiento: h, origen: 'Vitrina',
      version: 'Exclusive', color: 'Gris', precio: 109990000, formaPago: 'credito', banco: 'Bancolombia', montoCredito: 60000000,
      notas: 'Le gustó el gris. Lo quiere para llevar a los niños al colegio.',
      documentos: [['Cédula', true], ['Certificado laboral o de ingresos', true], ['Extractos bancarios (3 meses)', false], ['Formulario de crédito firmado', false]].map(([nombre, listo], k) => ({ id: `demo_doc_${k}`, nombre, listo })),
      dias: 12, historial: [mensaje(3, 'Mensaje', 'Hola Laura, te envío la cotización del Kicks que vimos. ¿Alguna pregunta?'), { id: 'h_nota', fecha: hace(8, 16), tipo: 'nota', texto: 'Vino a la vitrina con su esposo. Le gustó el espacio de atrás.' }] },
    { id: 'demo_andres', nombre: 'Andrés Felipe Ruiz', vehiculoInteres: 'Frontier', etapa: 'negociando', proximoSeguimiento: sumarDias(h, -2), origen: 'Referido',
      version: 'LE 4x4', color: 'Blanco', precio: 189990000, formaPago: 'contado', retoma: 'Camioneta 2017', dias: 9 },
    { nombre: 'Natalia Gómez', vehiculoInteres: 'Versa', etapa: 'nuevo', proximoSeguimiento: h, origen: 'WhatsApp', dias: 2 },
    { nombre: 'Santiago Cárdenas', vehiculoInteres: 'Kait', etapa: 'nuevo', proximoSeguimiento: sumarDias(h, 4), cumple: mmdd(sumarDias(h, 9)), origen: 'Redes sociales', dias: 1 },
    { nombre: 'Valentina Rojas', vehiculoInteres: 'Qashqai', etapa: 'negociando', proximoSeguimiento: sumarDias(h, 2), precio: 159990000, formaPago: 'credito', origen: 'Vitrina', dias: 6 },
    { nombre: 'Paola Andrea Vélez', vehiculoInteres: 'Qashqai', etapa: 'cotizado', origen: 'Evento', notas: 'Pidió cotización y no volvió a escribir.', dias: 21 },
    { nombre: 'Mauricio Peña', vehiculoInteres: 'X-Trail', etapa: 'cotizado', proximoSeguimiento: sumarDias(h, 1), precio: 179990000, origen: 'Referido', dias: 5 },
    { nombre: 'Ricardo Salazar', vehiculoInteres: 'Pathfinder', etapa: 'perdido', notas: 'Prefirió esperar hasta el otro año.', dias: 40 },
    { nombre: 'Diana Marcela Ortiz', vehiculoComprado: 'Kicks', etapa: 'vendido', fechaCompra: enMes(6), precio: 112500000, comision: 900000, pedido: '1042', poliza: 'si', origen: 'Referido', cumple: mmdd(sumarDias(h, 3)), dias: 30 },
    { nombre: 'Jorge Iván Pardo', vehiculoComprado: 'Versa', etapa: 'vendido', fechaCompra: enMes(14), precio: 89900000, comision: 700000, pedido: '1038', poliza: 'no', dias: 45 },
    { nombre: 'Carolina Mejía', vehiculoComprado: 'X-Trail', etapa: 'vendido', fechaCompra: sumarMeses(h, -12), precio: 172000000, comision: 1300000, pedido: '0977', poliza: 'si', origen: 'Redes sociales', dias: 380 },
    { nombre: 'Hernán Castillo', vehiculoComprado: 'Frontier', etapa: 'vendido', fechaCompra: sumarMeses(h, -6), precio: 185000000, comision: 1400000, pedido: '1001', poliza: 'si', dias: 200 },
  ];

  const d = store.datosVacios();
  d.clientes = gente.map(({ dias, ...c }, i) => {
    const x = store.nuevoCliente({ id: `demo_${i}`, telefono: tel(i + 1), creado: hace(dias), actualizado: hace(dias), ...c });
    x.historial = [...(c.historial || []), { id: `demo_h_${i}`, fecha: hace(dias), tipo: 'creado', texto: 'Cliente registrado' }];
    return x;
  });
  Object.assign(d.ajustes, {
    nombre: 'Marcela', miWhatsApp: '300 000 0000', metaVentas: 5, bienvenidaVista: true, ocultarPasos: true,
    ultimoRespaldo: hace(0), formato: structuredClone(FORMATO_CUADERNO),
  });
  const cita = (id, n, tipo, dias, hora, vehiculo, notas = '') => ({ id, clienteId: d.clientes[n].id, tipo, fecha: sumarDias(h, dias), hora, vehiculo, notas, estado: 'pendiente', creado: hace(2), actualizado: hace(2) });
  d.citas = [
    cita('demo_c1', 1, 'visita', 0, '16:30', 'Frontier', 'Trae su camioneta para el avalúo.'),
    cita('demo_c2', 0, 'prueba', 1, '10:00', 'Kicks', 'Viene con su esposo.'),
    cita('demo_c3', 4, 'prueba', 3, '11:00', 'Qashqai'),
  ];
  const prog = (id, titulo, categoria, dias, repetir, destino, texto) => ({ id, titulo, categoria, fecha: sumarDias(h, dias), repetir, destino, texto, activa: true, creado: hace(5), actualizado: hace(5) });
  d.programados = [
    prog('demo_p1', 'Entrega de placas', 'postventa', 0, 'no', { tipo: 'clientes', ids: [d.clientes[8].id] }, 'Hola {nombre}, ya llegaron las placas de tu {vehiculo}. ¿Qué día pasas por ellas? {mi_nombre}'),
    prog('demo_p2', 'Feria de fin de semana', 'ofertas', 5, 'no', { tipo: 'etapas', etapas: ['cotizado', 'negociando'] }, 'Hola {nombre}, este fin de semana tenemos feria en la vitrina. ¿Te separo un espacio para ver el {vehiculo}? {mi_nombre}'),
    prog('demo_p3', 'Saludo a quienes ya compraron', 'especiales', 12, 'anual', { tipo: 'etapas', etapas: ['vendido'] }, '¡Hola {nombre}! Gracias por confiar en mí. ¿Cómo vas con tu {vehiculo}? {mi_nombre}'),
  ];
  d.envios = [
    { key: 'demo_e1', clienteId: d.clientes[3].id, categoria: 'seguimiento', titulo: 'Mensaje', texto: 'Hola Santiago, soy Marcela.', estado: 'enviado', fecha: hace(0) },
    { key: 'demo_e2', clienteId: d.clientes[0].id, categoria: 'seguimiento', titulo: 'Mensaje', texto: 'Hola Laura, te envío la cotización del Kicks que vimos. ¿Alguna pregunta?', estado: 'enviado', fecha: hace(3, 11) },
  ];
  // Una hoja del cuaderno ya leída: así queda la tabla para revisar
  const fila = (pedido, vehiculoComprado, nombre, poliza, n, precio, dias, comision, dudasIA = []) => ({
    linea: '', dudasIA, editados: [], elegido: true, pasada: false, repetido: false,
    pedido, vehiculoComprado, nombre, poliza, cedula: `0000000${n}`, telefono: tel(900 + n), precio, fechaCompra: sumarDias(h, -dias), comision, fechaPagoComision: '',
  });
  d.lecturas = [{
    id: 'demo_cuaderno', nombre: 'Hoja del cuaderno', origen: 'Importado del cuaderno', fuente: 'ia', creado: hace(1), actualizado: hace(1),
    columnas: structuredClone(FORMATO_CUADERNO),
    filas: [
      fila('0951', 'Kicks', 'Gloria Patricia Lemus', 'si', 1, 104900000, 70, 850000),
      fila('0954', 'Versa', 'Óscar Iván Bermúdez', 'no', 2, 86500000, 66, 700000),
      fila('0958', 'X-Trail', 'Luz Dary Quintero', 'si', 3, 174000000, 61, 1300000, ['telefono']),
      fila('0963', 'Frontier', 'Camilo Andrés Nieto', 'si', 4, 182500000, 55, 1400000),
      fila('0966', 'Qashqai', 'Marta Lucía Barrera', 'no', 5, 156000000, 52, 1200000, ['precio']),
    ],
  }];
  return d;
}

// --- Recorrido ----------------------------------------------------------------------
// { ruta, mira: selector de lo que se señala, margen?: espacio que se deja arriba,
//   titulo, texto, probar?: { texto, fn } }
const PASOS = [
  { ruta: '#/hoy', mira: '.tablero', titulo: 'Un cuaderno que avisa',
    texto: 'La hice para mi mamá, que vende carros y anotaba todo en un cuaderno. Al abrirla ve sus citas, los mensajes por enviar y las ventas del mes.' },
  { ruta: '#/hoy', mira: '.home-main .list:has([data-enviar])', titulo: 'A quién escribirle hoy',
    texto: 'Cumpleaños, seguimientos, citas y mantenimientos salen solos. Escribe el mensaje, y WhatsApp se abre con el texto listo.',
    probar: { texto: 'Probar', fn: () => modoSerie(pendientesHoy().sort((a, b) => !!b.texto - !!a.texto)) } },
  { ruta: '#/clientes', mira: '#view .list', margen: 190, titulo: 'Todos los clientes',
    texto: 'Cada uno con su carro y su etapa: nuevo, cotizado, negociando o vendido. Se buscan por nombre, celular o carro.' },
  { ruta: '#/cliente/demo_laura', mira: '.profile', titulo: 'La ficha de cada persona',
    texto: 'Qué carro quiere, cómo lo paga, qué documentos faltan y todo lo que han hablado.' },
  { ruta: '#/mensajes', mira: '#view .list', titulo: 'Mensajes programados',
    texto: 'Se escriben una vez y salen el día elegido, para una persona o para muchas, cada una con su nombre.' },
  { ruta: '#/menu', mira: '[data-atajo="listas"]', titulo: 'Del cuaderno a la app',
    texto: 'Con una cuenta, la app lee la foto de una hoja con IA y arma una tabla para revisar. También recibe Excel, Word, PDF y contactos.',
    probar: { texto: 'Ver una hoja', fn: () => abrirLista('demo_cuaderno') } },
  { ruta: '#/carros', mira: '.vit', titulo: 'Carros para mostrar',
    texto: 'Cada carro tiene video, mecánica en 3D y ficha. El cliente los abre en su celular con un código QR.',
    probar: { texto: 'Ver en 3D', fn: () => { location.hash = '#/carros/kicks'; senalar('[data-mecanica]'); } } },
  { ruta: '#/hoy', titulo: 'Ahora explora tú',
    texto: 'Toca lo que quieras: las personas son inventadas, no se envía nada y al recargar todo vuelve a empezar. Está hecha con HTML, CSS y JavaScript, sin frameworks.' },
];

let paso = 0;
let abierto = true;
let turno = 0; // para olvidar lo que se iba a señalar si ya se cambió de paso
let guia;

export function salirDemo() { location.replace(location.pathname); }

const quitarMarca = () => document.querySelectorAll('.demo-mira').forEach((x) => x.classList.remove('demo-mira'));

/** Señala una parte de la pantalla y la deja a la vista, sin que la tape la guía. */
function senalar(selector, margen = 84) {
  const mio = ++turno;
  quitarMarca();
  if (!selector) return;
  let intentos = 0;
  const buscar = () => {
    if (mio !== turno) return;
    const el = document.querySelector(selector);
    if (!el) { if (++intentos < 25) setTimeout(buscar, 80); return; }
    el.classList.add('demo-mira');
    const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - margen), behavior: suave ? 'smooth' : 'auto' });
  };
  setTimeout(buscar, 120); // la pantalla nueva se dibuja un instante después
}

function irA(n) {
  paso = Math.max(0, Math.min(PASOS.length - 1, n));
  const p = PASOS[paso];
  document.getElementById('toast').hidden = true; // un aviso del paso anterior taparía lo que se señala
  pintarGuia();
  if ((location.hash || '#/hoy') !== p.ruta) location.hash = p.ruta;
  else window.scrollTo(0, 0);
  senalar(p.mira, p.margen);
}

function pintarGuia() {
  const p = PASOS[paso];
  const ultimo = paso === PASOS.length - 1;
  document.body.classList.toggle('demo-abierta', abierto);
  guia.innerHTML = !abierto ? `
    <div class="demo-mini">
      <span><b>Vista previa</b> <span class="small muted">Datos inventados</span></span>
      <button class="btn btn-sm btn-glass" type="button" data-abrir>${icon('play', 'i-sm')} Recorrido</button>
      <button class="btn btn-sm btn-ghost" type="button" data-salir>Salir</button>
    </div>` : `
    <div class="demo-top">
      <span class="small muted">Vista previa · ${paso + 1} de ${PASOS.length}</span>
      <button class="btn btn-sm btn-ghost" type="button" data-salir>Salir</button>
      <button class="btn btn-sm btn-ghost btn-icon" type="button" data-cerrar-guia aria-label="Ocultar el recorrido">${icon('x')}</button>
    </div>
    <div class="demo-pasos" aria-hidden="true">${PASOS.map((_, i) => `<span class="${i <= paso ? 'si' : ''}"></span>`).join('')}</div>
    <div aria-live="polite"><h2>${p.titulo}</h2><p>${p.texto}</p></div>
    <div class="demo-pie">
      ${paso ? `<button class="btn btn-glass btn-icon" type="button" data-atras aria-label="Paso anterior">${icon('chev-l')}</button>` : ''}
      ${p.probar ? `<button class="btn btn-glass" type="button" data-probar>${p.probar.texto}</button>` : ''}
      ${ultimo ? `<a class="btn btn-glass" href="${REPOSITORIO}" target="_blank" rel="noopener">Ver el código</a>` : ''}
      <button class="btn btn-primary" type="button" data-sigue>${ultimo ? 'Explorar' : `Siguiente ${icon('chev-r')}`}</button>
    </div>`;
}

function minimizar() { abierto = false; turno++; quitarMarca(); pintarGuia(); }

/** Llena la app con los datos inventados y muestra el recorrido. */
export function iniciarDemo() {
  store.reemplazarTodo(datosInventados());
  document.body.classList.add('demo');
  document.querySelector('.nav-salir span').textContent = 'Salir de la vista previa';

  // Nada sale de la app: ni WhatsApp, ni llamadas, ni recordatorios en el calendario
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href^="whatsapp:"], a[href^="https://wa.me"], a[href^="tel:"], a[href^="mailto:"], a[href^="cal/"]');
    if (!a) return;
    e.preventDefault();
    const href = a.getAttribute('href');
    const que = /^(whatsapp:|https:\/\/wa)/.test(href) ? 'se abre WhatsApp con el mensaje escrito'
      : href.startsWith('tel:') ? 'empieza la llamada' : href.startsWith('cal/') ? 'se agrega el recordatorio al calendario' : 'se abre el correo';
    setTimeout(() => aviso(`En la app real, aquí ${que}. En la vista previa no se envía nada.`, { icono: 'shield', ms: 5000 }), 0);
  }, true);

  guia = document.createElement('section');
  guia.className = 'demo-guia panel';
  guia.setAttribute('aria-label', 'Vista previa de la app');
  document.body.appendChild(guia);
  guia.addEventListener('click', (e) => {
    const en = (s) => e.target.closest(s);
    if (en('[data-salir]')) salirDemo();
    else if (en('[data-abrir]')) { abierto = true; irA(paso === PASOS.length - 1 ? 0 : paso); }
    else if (en('[data-cerrar-guia]')) minimizar();
    else if (en('[data-atras]')) irA(paso - 1);
    else if (en('[data-probar]')) { turno++; quitarMarca(); PASOS[paso].probar.fn(); }
    else if (en('[data-sigue]')) { if (paso === PASOS.length - 1) minimizar(); else irA(paso + 1); }
  });
  irA(0);
}
