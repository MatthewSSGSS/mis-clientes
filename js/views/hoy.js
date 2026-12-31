// =============================================================================
// views/hoy.js — Pantalla de Inicio.
//   Arriba: saludo sobre un video y un tablero (citas, mensajes por enviar y ventas), buscador de toda la app
//   y accesos rápidos.
//   Columna principal: citas y mensajes de hoy, clientes que se están enfriando,
//   carros y primeros pasos.
//   Columna lateral (debajo en celular), en tres pestañas: Agenda (lo que viene),
//   Números (meta, negociación y embudo) y Actividad (lo último y un consejo).
// =============================================================================

import * as store from '../store.js';
import {
  ETAPAS, ETAPAS_ACTIVAS, DIAS_RECORDAR_RESPALDO, DIAS_ENFRIANDO, CONSEJOS,
} from '../config.js';
import { pendientesHoy, proximos, dineroCorto, documentosPendientes } from '../engine.js';
import { citasDeHoy, proximasCitas, filaCita, conectarCitas, abrirFormularioCita } from '../citas.js';
import { abrirMensaje, modoSerie } from '../enviar.js';
import { abrirFormularioCliente } from '../cliente-form.js';
import { abrirFormularioProgramado } from './mensajes.js';
import { guardarRespaldo } from '../importar.js';
import { menuImportar } from '../documentos.js';
import { abrirRecordatorio } from '../recordatorios.js';
import * as nube from '../nube.js';
import { conectarBuscador } from '../buscar.js';
import { LECCIONES, terminadas } from '../tutorial.js';
import { practicar } from './aprender.js';
import { tiraCarros } from './carros.js';
import { videoFondo, conectarFondos, fondoDelDia } from '../videos.js';
import {
  icon, avatar, etapa as infoEtapa, categoria, badgeCategoria, vacio, botonTema, abrirHoja, cerrarHoja, aviso,
} from '../ui.js';
import {
  esc, hoy, saludo, fechaLarga, relativo, cuando, primerNombre, plural, nombreMes, sumarDias,
  esIOS, esMovil, esInstalada, diasEntre, fechaStr,
  esDemo,
} from '../util.js';

let verTodosProximos = false;
let verTodosHoy = false;
let panel = 'agenda'; // pestaña abierta de "Tu negocio"
const PANELES = [
  { id: 'agenda', nombre: 'Agenda', icono: 'calendar' },
  { id: 'numeros', nombre: 'Números', icono: 'star' },
  { id: 'actividad', nombre: 'Actividad', icono: 'clock' },
];

export function render(root, { navegar }) {
  const a = store.ajustes();
  const clientes = store.clientes();
  const items = clientes.length ? pendientesHoy() : [];
  const prox = clientes.length ? proximos() : [];
  const h = hoy();
  const mes = h.slice(0, 7);

  const activos = clientes.filter((c) => ETAPAS_ACTIVAS.includes(c.etapa)).length;
  const ventasMes = clientes.filter((c) => c.etapa === 'vendido' && (c.fechaCompra || '').startsWith(mes)).length;
  const cumplesMes = clientes.filter((c) => (c.cumple || '').startsWith(mes.slice(5))).length;
  const nombre = primerNombre(a.nombre);
  const pasos = primerosPasos(a, clientes);
  const mostrarPasos = !a.ocultarPasos && pasos.some((p) => !p.hecho);
  const frios = enfriando(clientes);
  const citasHoy = citasDeHoy();
  const citasProx = proximasCitas(7);

  // Tablero: lo que falta hoy en el centro; citas y ventas a los lados
  const nCitas = citasHoy.length;
  const citasHechas = store.citas().filter((ct) => ct.estado === 'hecha' && ct.fecha === h).length;
  const enviadosHoy = store.envios().filter((e) => e.estado === 'enviado' && fechaStr(new Date(e.fecha)) === h).length;
  const meta = Number(a.metaVentas) || 0;
  const porFecha = [...items].sort((x, y) => x.fecha.localeCompare(y.fecha)); // lo atrasado primero
  const listas = terminadas().length;

  // Con clientes van debajo de lo de hoy, para que lo primero sea a quién escribirle
  const practica = listas < LECCIONES.length && (!clientes.length || listas || clientes.every((c) => c.ejemplo) || mostrarPasos);
  const ayudas = (practica ? tarjetaAprender(listas) : '') + avisos(a, clientes, mostrarPasos);

  root.innerHTML = `
    <header class="hero hero-home">
      ${videoFondo(fondoDelDia())}
      <div class="hero-top"><span class="hero-date">${esc(fechaLarga(h))}</span>${botonTema()}</div>
      <div class="hero-inner hero-inner-wide ${clientes.length ? 'con-tablero' : ''}">
        <h1>${esc(saludo())}${nombre ? `, ${esc(nombre)}` : ''}</h1>
        ${clientes.length ? `
        <div class="tablero">
          ${dial({ valor: nCitas, nombre: nCitas === 1 ? 'cita hoy' : 'citas hoy', parte: nCitas / (citasHechas + nCitas), abre: `button type="button" ${nCitas ? 'data-ver-citas' : 'data-agendar'}` })}
          ${dial({
            valor: items.length || icon('check'), nombre: items.length ? (items.length === 1 ? 'mensaje por enviar' : 'mensajes por enviar') : 'Estás al día',
            parte: items.length ? items.length / (enviadosHoy + items.length) : 1, listo: !items.length, grande: true, abre: `button type="button" data-serie ${items.length ? '' : 'disabled'}`,
          })}
          ${dial({ valor: ventasMes, nombre: ventasMes === 1 ? 'venta este mes' : 'ventas este mes', parte: meta ? ventasMes / meta : Math.min(1, ventasMes), abre: 'a href="#/clientes/vendido"' })}
        </div>
        ${items.length ? `<div class="hero-cta"><button class="btn btn-wa btn-lg" data-serie>${icon('send')} ${items.length === 1 ? 'Enviar el mensaje' : `Enviar los ${items.length} mensajes`}</button></div>` : ''}` : `
        <p>Empecemos: registra tu primer cliente y la app se encarga de recordarte cuándo escribirle.</p>
        <div class="hero-cta">
          <button class="btn btn-primary btn-lg" data-nuevo>${icon('plus')} Registrar cliente</button>
          <button class="btn btn-glass btn-lg" data-importar>${icon('upload')} Pasar mis clientes</button>
        </div>`}
      </div>
    </header>

    <div class="page page-wide">
      <div class="home-search">
        <label class="search">
          ${icon('search')}<span class="sr-only">Buscar en toda la app</span>
          <input class="input" type="search" placeholder="Busca un cliente, una cita, un carro…" data-buscar autocomplete="off" enterkeyhint="search">
        </label>
        <div class="search-results" data-resultados hidden></div>
      </div>

      <div class="quick-grid">
        <button class="quick" data-venta><span class="icon-badge">${icon('star')}</span>Registrar venta</button>
        <button class="quick" data-agendar><span class="icon-badge">${icon('calendar')}</span>Agendar cita</button>
        <button class="quick" data-programar><span class="icon-badge">${icon('send')}</span>Programar mensaje</button>
        <button class="quick" data-importar><span class="icon-badge">${icon('upload')}</span>Pasar clientes</button>
      </div>

      ${avisoGuardado()}
      ${clientes.length ? '' : ayudas}

      <div class="home-grid">
        <div class="home-main">
          ${citasHoy.length ? `
          <section class="section">
            <div class="section-head">
              <h2 class="section-title" data-citas-hoy>Citas de hoy</h2>
              <span class="section-sub">${plural(citasHoy.length, 'cita', 'citas')}</span>
            </div>
            <div class="list">${citasHoy.map((ct) => filaCita(ct)).join('')}</div>
          </section>` : ''}
          ${clientes.length ? `
          <section class="section">
            <div class="section-head">
              <h2 class="section-title">Mensajes para hoy</h2>
              ${items.length ? `<span class="section-sub">${plural(items.length, 'mensaje', 'mensajes')}</span>` : ''}
            </div>
            ${items.length ? `<div class="list">${(verTodosHoy ? porFecha : porFecha.slice(0, 5)).map(tarea).join('')}</div>
              ${porFecha.length > 5 ? `<button class="btn btn-ghost btn-block mt-8" data-ver-hoy>${verTodosHoy ? 'Ver menos' : `Ver los ${porFecha.length}`}</button>` : ''}` : `
              <div class="card al-dia">
                <span class="al-dia-ic">${icon('check')}</span>
                <div class="li-body"><b>Estás al día</b>
                  <span class="small muted">Cuando haya cumpleaños, seguimientos u ofertas programadas, aparecerán aquí.</span></div>
              </div>`}
          </section>` : ''}

          ${clientes.length ? ayudas : ''}

          ${frios.length ? `
          <section class="section">
            <div class="section-head">
              <h2 class="section-title">Se están enfriando</h2>
              <span class="section-sub">En proceso y sin seguimiento</span>
            </div>
            <div class="list">${frios.slice(0, 5).map(filaFrio).join('')}</div>
            ${frios.length > 5 ? `<a class="btn btn-ghost btn-block mt-8" href="#/clientes">Ver ${frios.length - 5} más en Clientes</a>` : ''}
          </section>` : ''}

          <section class="section">
            <div class="section-head"><h2 class="section-title">Muestra un carro</h2><a class="link-btn" href="#/carros">Ver los videos</a></div>
            ${tiraCarros()}
          </section>

          ${mostrarPasos ? tarjetaPasos(pasos) : ''}
        </div>

        <aside class="home-side">
          ${clientes.length ? `
          <div class="segmented panel-tabs" role="group" aria-label="Tu negocio">
            ${PANELES.map((p) => `<button type="button" data-panel="${p.id}" class="${panel === p.id ? 'on' : ''}" aria-pressed="${panel === p.id}">${icon(p.icono, 'i-sm')} ${p.nombre}</button>`).join('')}
          </div>` : ''}

          <div data-en="agenda" ${clientes.length && panel !== 'agenda' ? 'hidden' : ''}>
            ${!clientes.length ? '' : citasProx.length ? `
            <section class="section">
              <div class="section-head">
                <h2 class="section-title">Próximas citas</h2>
                <button class="link-btn" data-agendar>+ Agendar</button>
              </div>
              <div class="list">${citasProx.slice(0, 5).map((ct) => filaCita(ct, { mostrarFecha: true })).join('')}</div>
            </section>` : `
            <section class="section">
              <div class="card al-dia"><span class="al-dia-ic" data-color="blue">${icon('calendar')}</span>
                <div class="li-body"><b>Sin citas esta semana</b><span class="small muted">¿Alguien quiere una prueba de manejo?</span></div>
                <button class="btn btn-sm btn-outline" data-agendar>Agendar</button></div>
            </section>`}

            ${prox.length ? `
            <section class="section">
              <div class="section-head">
                <h2 class="section-title">Mensajes que vienen</h2>
                <span class="section-sub">${plural(prox.length, 'mensaje', 'mensajes')}</span>
              </div>
              <div class="grouped">
                ${(verTodosProximos ? prox : prox.slice(0, 5)).map(filaProximo).join('')}
                ${prox.length > 5 ? `<button class="g-row g-mas" data-ver-prox>${verTodosProximos ? 'Ver menos' : `Ver los ${prox.length}`}</button>` : ''}
              </div>
            </section>` : ''}
          </div>

          <div data-en="numeros" ${clientes.length && panel !== 'numeros' ? 'hidden' : ''}>
            ${clientes.length ? `
            <div class="stats dos section section-first">
              <a class="stat" href="#/clientes"><span class="stat-value">${activos}</span><span class="stat-label">En proceso</span></a>
              <a class="stat" href="#/mensajes/automaticos"><span class="stat-value">${cumplesMes}</span><span class="stat-label">Cumplen años este mes</span></a>
            </div>` : ''}
            ${tarjetaMeta(a, ventasMes, h)}
            ${tarjetaNegociaciones(clientes, mes)}
            ${clientes.length ? `
            <section class="section">
              <div class="section-head"><h2 class="section-title">Tus clientes</h2><a class="link-btn" href="#/clientes">Ver todos</a></div>
              <div class="card card-pad">${embudo(clientes)}</div>
            </section>` : ''}
          </div>

          <div data-en="actividad" ${clientes.length && panel !== 'actividad' ? 'hidden' : ''}>
            ${actividad(clientes)}
            <section class="section">
              <div class="card card-pad consejo">
                <div class="hstack">
                  <span class="icon-badge" data-color="amber">${icon('sparkles')}</span>
                  <div class="li-body"><b>Consejo del día</b><span class="small muted">Para vender más</span></div>
                </div>
                <p class="mt-12">${esc(consejoDelDia())}</p>
              </div>
            </section>
          </div>
        </aside>
      </div>
    </div>`;

  // --- Eventos ---
  root.querySelectorAll('[data-serie]').forEach((b) => b.addEventListener('click', () => modoSerie(pendientesHoy())));
  root.querySelectorAll('[data-nuevo]').forEach((b) => b.addEventListener('click', () => abrirFormularioCliente()));
  root.querySelectorAll('[data-venta]').forEach((b) => b.addEventListener('click', () => abrirFormularioCliente(null, { venta: true })));
  root.querySelectorAll('[data-importar]').forEach((b) => b.addEventListener('click', () => menuImportar()));
  root.querySelectorAll('[data-programar]').forEach((b) => b.addEventListener('click', () => abrirFormularioProgramado()));
  root.querySelectorAll('[data-agendar]').forEach((b) => b.addEventListener('click', () => abrirFormularioCita()));
  conectarCitas(root);
  root.querySelectorAll('[data-respaldo]').forEach((b) => b.addEventListener('click', () => guardarRespaldo()));
  root.querySelector('[data-ver-hoy]')?.addEventListener('click', () => { verTodosHoy = !verTodosHoy; render(root, { navegar }); });
  root.querySelector('[data-ver-citas]')?.addEventListener('click', () => {
    const t = root.querySelector('[data-citas-hoy]');
    window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - 20, behavior: 'smooth' });
  });
  root.querySelector('[data-ver-prox]')?.addEventListener('click', () => { verTodosProximos = !verTodosProximos; render(root, { navegar }); });
  root.querySelector('[data-ocultar-pasos]')?.addEventListener('click', () => {
    store.actualizarAjustes({ ocultarPasos: true });
    aviso('Listo. Puedes volver a verlos en Ajustes.');
  });
  root.querySelectorAll('[data-recordatorio]').forEach((b) => b.addEventListener('click', () => abrirRecordatorio()));
  root.querySelectorAll('[data-meta]').forEach((b) => b.addEventListener('click', () => editarMeta()));
  root.querySelectorAll('[data-enviar]').forEach((b) => b.addEventListener('click', () => {
    const it = items.find((x) => x.key === b.dataset.enviar);
    const c = it && store.cliente(it.clienteId);
    if (c) abrirMensaje(c, { item: it });
  }));
  root.querySelectorAll('[data-escribir]').forEach((b) => b.addEventListener('click', () => {
    const c = store.cliente(b.dataset.escribir);
    if (c) abrirMensaje(c);
  }));
  root.querySelectorAll('[data-manana]').forEach((b) => b.addEventListener('click', () => {
    const c = store.cliente(b.dataset.manana);
    if (!c) return;
    c.proximoSeguimiento = sumarDias(hoy(), 1);
    store.guardarCliente(c);
    aviso(`${primerNombre(c.nombre)} te aparecerá mañana`);
  }));
  root.querySelectorAll('[data-panel]').forEach((b) => b.addEventListener('click', () => {
    panel = b.dataset.panel;
    root.querySelectorAll('[data-panel]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
    root.querySelectorAll('[data-en]').forEach((x) => { x.hidden = x.dataset.en !== panel; });
  }));
  root.querySelector('[data-practicar]')?.addEventListener('click', (e) => practicar(e.currentTarget.dataset.practicar, () => { if (root.isConnected) render(root, { navegar }); }));
  conectarBuscador(root.querySelector('[data-buscar]'), root.querySelector('[data-resultados]'));
  conectarFondos(root);
}

// --- Tablero --------------------------------------------------------------------------
const ARCO = (r) => { const d = r * Math.SQRT1_2; return `M${60 - d} ${60 + d}A${r} ${r} 0 1 1 ${60 + d} ${60 + d}`; };
/** Un reloj del tablero. `parte` (0 a 1) es lo encendido: en citas y mensajes, lo que
    falta (se va apagando al avanzar); en ventas, lo que va de la meta.  `abre` es la etiqueta y sus atributos. */
function dial({ valor, nombre, parte, grande = false, listo = false, abre }) {
  const p = Math.round(Math.max(0, Math.min(1, parte || 0)) * 100);
  return `
    <${abre} class="dial ${grande ? 'dial-g' : ''}" ${listo ? 'style="--d:#3ddc97"' : ''}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <path class="dial-f" d="${ARCO(54)}"/><path class="dial-m" d="${ARCO(46)}" pathLength="100"/>
        ${p ? `<path class="dial-v" d="${ARCO(54)}" pathLength="100" stroke-dasharray="${p} 200" style="--p:${p}"/>` : ''}
      </svg>
      <span class="dial-n"><b>${valor}</b></span><span class="dial-t">${nombre}</span>
    </${abre.split(' ')[0]}>`;
}

// --- Practicar -------------------------------------------------------------------
function tarjetaAprender(listas) {
  const sig = LECCIONES.find((l) => !terminadas().includes(l.id));
  return `
    <section class="aprende">
      <div class="li-body"><b>${listas ? 'Sigue practicando' : '¿Primera vez aquí?'}</b>
        <span class="small">${listas ? `Llevas ${listas} de ${LECCIONES.length} lecciones` : 'Practica con personas inventadas, tocando la pantalla'}</span></div>
      <button class="btn btn-primary" type="button" data-practicar="${sig.id}">${icon('play', 'i-sm')} ${listas ? 'Seguir' : 'Practicar'}</button>
    </section>`;
}

// --- Primeros pasos ------------------------------------------------------------
function primerosPasos(a, clientes) {
  const reales = clientes.filter((c) => !c.ejemplo);
  const enviados = store.envios().some((e) => e.estado === 'enviado');
  return [
    { hecho: !!a.nombre, titulo: 'Escribe tu nombre', sub: 'Para firmar tus mensajes', accion: '<a class="btn btn-sm btn-outline" href="#/ajustes">Ir</a>' },
    { hecho: reales.length > 0, titulo: 'Registra o pasa tus clientes', sub: 'Uno por uno, o desde tu cuaderno, Word, PDF o Excel', accion: '<button class="btn btn-sm btn-primary" data-importar>Pasar</button>' },
    { hecho: clientes.some((c) => c.proximoSeguimiento) || enviados, titulo: 'Ponle fecha de seguimiento a un cliente', sub: 'Así la app te recuerda escribirle', accion: '<a class="btn btn-sm btn-outline" href="#/clientes">Ver</a>' },
    { hecho: enviados, titulo: 'Envía tu primer mensaje', sub: 'Desde "Para hoy" o desde la ficha de un cliente' },
    { hecho: esInstalada() || !esMovil, titulo: 'Instala la app en tu celular', sub: 'Para abrirla con un toque y proteger tus datos', accion: '<a class="btn btn-sm btn-outline" href="#/ajustes">Cómo</a>' },
    nube.enCuenta()
      ? { hecho: !!a.pushActivo, titulo: 'Activa las notificaciones', sub: 'Un resumen cada mañana y un aviso antes de cada cita', accion: '<a class="btn btn-sm btn-outline" href="#/ajustes">Activar</a>' }
      : { hecho: !!a.recordatorioAgregado, titulo: 'Activa tu recordatorio diario', sub: 'Tu celular te avisa cada día a la hora que elijas', accion: '<button class="btn btn-sm btn-outline" data-recordatorio>Activar</button>' },
    nube.enCuenta()
      ? { hecho: true, titulo: 'Tus clientes se guardan en la nube', sub: 'Con tu cuenta no necesitas copias de seguridad' }
      : { hecho: !!a.ultimoRespaldo, titulo: 'Guarda tu primera copia de seguridad', sub: 'Por si cambias o pierdes el celular', accion: '<button class="btn btn-sm btn-outline" data-respaldo>Guardar</button>' },
  ];
}

function tarjetaPasos(pasos) {
  const listos = pasos.filter((p) => p.hecho).length;
  return `
    <section class="section">
      <div class="card card-pad pasos">
        <div class="card-cover">
          <img src="img/mini/frontier-negra.jpg" alt="" loading="lazy">
          <div class="card-cover-text"><h2>Primeros pasos</h2><span>${listos} de ${pasos.length} listos</span></div>
          <button class="btn btn-sm card-cover-btn" data-ocultar-pasos>Ocultar</button>
        </div>
        <div class="meta-bar"><span style="width:${(listos / pasos.length) * 100}%"></span></div>
        <ol class="pasos-list">
          ${pasos.map((p, i) => `
            <li class="paso ${p.hecho ? 'hecho' : ''}">
              <span class="paso-num">${p.hecho ? icon('check', 'i-sm') : i + 1}</span>
              <div class="li-body"><b>${esc(p.titulo)}</b><span class="small muted">${esc(p.sub)}</span></div>
              ${!p.hecho && p.accion ? p.accion : ''}
            </li>`).join('')}
        </ol>
      </div>
    </section>`;
}

// --- Se están enfriando ---------------------------------------------------------
function ultimoContacto(c) {
  const msg = c.historial.find((x) => x.tipo === 'mensaje');
  return (msg?.fecha || c.creado || new Date().toISOString());
}
function enfriando(clientes) {
  const h = hoy();
  return clientes
    .filter((c) => ETAPAS_ACTIVAS.includes(c.etapa) && !c.proximoSeguimiento && c.telefono)
    .map((c) => ({ c, dias: diasEntre(fechaStr(new Date(ultimoContacto(c))), h) }))
    .filter((x) => x.dias >= DIAS_ENFRIANDO)
    .sort((x, y) => y.dias - x.dias);
}
function filaFrio({ c, dias }) {
  const veh = c.vehiculoInteres;
  return `
    <div class="task">
      ${avatar(c.nombre)}
      <div class="li-body">
        <div class="li-title"><a href="#/cliente/${c.id}">${esc(c.nombre)}</a></div>
        <div class="li-sub"><span class="li-meta late">Hace ${dias} días</span>${veh ? ` · ${esc(veh)}` : ''}</div>
      </div>
      <div class="task-actions">
        <button class="btn btn-outline btn-sm" data-manana="${c.id}" title="Recordármelo mañana">Mañana</button>
        <button class="btn btn-wa btn-sm" data-escribir="${c.id}" aria-label="Escribir a ${esc(c.nombre)}">${icon('chat', 'i-sm')}</button>
      </div>
    </div>`;
}

// --- Meta del mes -----------------------------------------------------------------
function tarjetaMeta(a, ventas, h) {
  const mesNombre = nombreMes(Number(h.slice(5, 7)));
  const meta = Number(a.metaVentas) || 0;
  if (!meta) {
    return `
      <section class="section section-first">
        <button class="card card-pad meta-card meta-vacia" data-meta>
          <span class="aro" style="--p:0">${icon('flag')}</span>
          <div class="li-body"><b>Ponte una meta para ${esc(mesNombre)}</b><span class="small muted">¿Cuántos carros quieres vender este mes?</span></div>
          ${icon('chev-r', 'chev')}
        </button>
      </section>`;
  }
  const pct = Math.min(100, (ventas / meta) * 100);
  const faltan = Math.max(0, meta - ventas);
  return `
    <section class="section section-first">
      <div class="card card-pad meta-card">
        <div class="hstack">
          <span class="aro ${pct >= 100 ? 'ok' : ''}" style="--p:${pct}"><b>${Math.round(pct)}%</b></span>
          <div class="li-body"><b>Meta de ${esc(mesNombre)}</b><span class="small muted">${ventas} de ${meta} ${meta === 1 ? 'venta' : 'ventas'}</span></div>
          <button class="btn btn-ghost btn-sm" data-meta>Cambiar</button>
        </div>
        <p class="small mt-12" style="font-weight:600">${faltan ? `Te ${faltan === 1 ? 'falta 1 venta' : `faltan ${faltan} ventas`}. ¡Tú puedes! 💪` : '¡Meta cumplida! 🎉'}</p>
      </div>
    </section>`;
}

function editarMeta() {
  const actual = Number(store.ajustes().metaVentas) || 0;
  abrirHoja({
    titulo: 'Meta de ventas del mes',
    cuerpo: `
      <p class="muted small">¿Cuántos carros quieres vender este mes? Las ventas se cuentan cuando marcas un cliente como "Vendido".</p>
      <div class="meta-stepper mt-16">
        <button class="btn btn-outline btn-icon btn-lg" type="button" data-menos aria-label="Menos">−</button>
        <input class="input" type="number" min="0" max="999" inputmode="numeric" value="${actual || 5}" data-valor aria-label="Meta">
        <button class="btn btn-outline btn-icon btn-lg" type="button" data-mas aria-label="Más">+</button>
      </div>
      <div class="chips chips-wrap mt-16" style="justify-content:center">
        ${[3, 5, 8, 10, 15].map((n) => `<button class="chip" type="button" data-n="${n}">${n}</button>`).join('')}
      </div>`,
    pie: `${actual ? '<button class="btn btn-outline" data-quitar>Quitar meta</button>' : '<button class="btn btn-outline" data-cancel>Cancelar</button>'}
      <button class="btn btn-primary" data-ok>${icon('check')} Guardar</button>`,
    montar: (el) => {
      const v = el.querySelector('[data-valor]');
      const set = (n) => { v.value = Math.max(0, Math.min(999, n)); };
      el.querySelector('[data-menos]').addEventListener('click', () => set(Number(v.value) - 1));
      el.querySelector('[data-mas]').addEventListener('click', () => set(Number(v.value) + 1));
      el.querySelectorAll('[data-n]').forEach((b) => b.addEventListener('click', () => set(Number(b.dataset.n))));
      el.querySelector('[data-cancel]')?.addEventListener('click', () => cerrarHoja());
      el.querySelector('[data-quitar]')?.addEventListener('click', () => { store.actualizarAjustes({ metaVentas: 0 }); cerrarHoja(); });
      el.querySelector('[data-ok]').addEventListener('click', () => {
        store.actualizarAjustes({ metaVentas: Math.max(0, Number(v.value) || 0) });
        cerrarHoja();
        aviso('Meta guardada');
      });
    },
  });
}

// --- Dinero en negociación ----------------------------------------------------------
function tarjetaNegociaciones(clientes, mes) {
  const abiertas = clientes.filter((c) => ETAPAS_ACTIVAS.includes(c.etapa) && Number(c.precio) > 0);
  const vendidas = clientes.filter((c) => c.etapa === 'vendido' && (c.fechaCompra || '').startsWith(mes) && Number(c.precio) > 0);
  if (!abiertas.length && !vendidas.length) return '';
  const suma = (l) => l.reduce((t, c) => t + Number(c.precio), 0);
  const credito = abiertas.filter((c) => c.formaPago === 'credito');
  const conDocsPendientes = credito.filter((c) => documentosPendientes(c).length).length;
  return `
    <section class="section">
      <div class="card card-pad neg-resumen">
        <div class="hstack">
          <span class="icon-badge" data-color="green">${icon('tag')}</span>
          <div class="li-body"><span class="small muted">En negociación</span><b class="neg-total">${esc(dineroCorto(suma(abiertas)))}</b>
            <span class="small muted">${plural(abiertas.length, 'cliente', 'clientes')}${credito.length ? ` · ${credito.length} con crédito` : ''}</span></div>
        </div>
        ${vendidas.length || conDocsPendientes ? `<div class="neg-mini mt-12">
          ${vendidas.length ? `<span>${icon('star', 'i-sm')} Vendido este mes: <b>${esc(dineroCorto(suma(vendidas)))}</b></span>` : ''}
          ${conDocsPendientes ? `<a href="#/clientes/negociando">${icon('note', 'i-sm')} ${plural(conDocsPendientes, 'cliente con documentos pendientes', 'clientes con documentos pendientes')}</a>` : ''}
        </div>` : ''}
      </div>
    </section>`;
}

// --- Actividad reciente -----------------------------------------------------------
function actividad(clientes) {
  const eventos = clientes
    .flatMap((c) => c.historial.slice(0, 8).map((hh) => ({ ...hh, c })))
    .sort((x, y) => (y.fecha || '').localeCompare(x.fecha || ''))
    .slice(0, 6);
  if (!eventos.length) return '';
  const fila = (e) => {
    const n = esc(primerNombre(e.c.nombre));
    let ic = 'note', color = 'gray', txt = '';
    if (e.tipo === 'mensaje') { ic = 'send'; color = 'green'; txt = `Le escribiste a <b>${n}</b>${e.titulo ? ` · ${esc(e.titulo)}` : ''}`; }
    else if (e.tipo === 'creado') { ic = 'users'; color = 'blue'; txt = `Registraste a <b>${n}</b>`; }
    else if (e.tipo === 'etapa') { const et = infoEtapa(e.texto); ic = et.id === 'vendido' ? 'star' : 'flag'; color = et.color; txt = `<b>${n}</b> pasó a ${esc(et.nombre)}`; }
    else if (e.tipo === 'nota') { ic = 'note'; color = 'amber'; txt = `Nota sobre <b>${n}</b>`; }
    else if (e.tipo === 'cita') { ic = 'calendar'; color = /realizada/.test(e.titulo || '') ? 'green' : 'blue'; txt = `${esc(e.titulo || 'Cita')} · <b>${n}</b>`; }
    else txt = `<b>${n}</b>`;
    return `
      <a class="g-row" href="#/cliente/${e.c.id}">
        <span class="icon-badge" data-color="${color}">${icon(ic)}</span>
        <div class="li-body"><span style="font-size:14px">${txt}</span><span class="small muted">${esc(cuando(e.fecha))}</span></div>
      </a>`;
  };
  return `
    <section class="section">
      <div class="section-head"><h2 class="section-title">Actividad reciente</h2></div>
      <div class="grouped">${eventos.map(fila).join('')}</div>
    </section>`;
}

function consejoDelDia() {
  const inicio = new Date(new Date().getFullYear(), 0, 0);
  const dia = Math.floor((new Date() - inicio) / 86400000);
  return CONSEJOS[dia % CONSEJOS.length];
}

// --- Piezas existentes ------------------------------------------------------------
function tarea(it) {
  const c = store.cliente(it.clienteId);
  if (!c) return '';
  const tarde = it.fecha < hoy();
  return `
    <div class="task">
      ${avatar(c.nombre)}
      <div class="li-body">
        <div class="li-title"><a href="#/cliente/${c.id}">${esc(c.nombre)}</a></div>
        <div class="li-sub"><span class="li-meta ${tarde ? 'late' : 'today'}">${esc(relativo(it.fecha))}</span> · ${esc(it.titulo)}</div>
      </div>
      <div class="task-actions">
        <button class="btn btn-wa btn-sm" data-enviar="${esc(it.key)}" aria-label="Enviar a ${esc(c.nombre)}">${icon('chat', 'i-sm')} Enviar</button>
      </div>
    </div>`;
}

function filaProximo(it) {
  const c = store.cliente(it.clienteId);
  if (!c) return '';
  return `
    <a class="g-row" href="#/cliente/${c.id}">
      ${badgeCategoria(it.categoria)}
      <div class="li-body">
        <div class="li-title">${esc(c.nombre)}</div>
        <div class="li-sub">${esc(it.titulo)}</div>
      </div>
      <span class="li-meta">${esc(relativo(it.fecha))}</span>
    </a>`;
}

function embudo(clientes) {
  const total = clientes.length || 1;
  const conteo = ETAPAS.map((e) => ({ ...e, n: clientes.filter((c) => c.etapa === e.id).length }));
  return `
    <div class="hstack" style="justify-content:space-between;margin-bottom:12px">
      <span class="small muted" style="font-weight:700">${plural(clientes.length, 'cliente', 'clientes')} en total</span>
    </div>
    <div class="funnel" role="img" aria-label="${conteo.map((e) => `${e.nombre}: ${e.n}`).join(', ')}">
      ${conteo.filter((e) => e.n).map((e) => `<span data-color="${e.color}" style="flex:${e.n / total}" title="${esc(e.nombre)}: ${e.n}"></span>`).join('')}
    </div>
    <div class="funnel-legend">
      ${conteo.map((e) => `<a href="#/clientes/${e.id}" data-color="${e.color}">${esc(e.nombre)} <b>${e.n}</b></a>`).join('')}
    </div>`;
}

/** Urgente: va siempre arriba. */
const avisoGuardado = () => (store.almacenamientoOK ? '' : `
  <div class="banner warn mt-16">${icon('shield', 'i-lg')}<div><strong>No se están guardando los datos</strong>
    Tu navegador está bloqueando el almacenamiento (¿modo incógnito?). Abre la app en una ventana normal.</div></div>`);

function avisos(a, clientes, mostrarPasos) {
  if (esDemo) return '';
  const out = [];
  // Si está la tarjeta de primeros pasos, ella ya recuerda instalar la app
  if (esMovil && !esInstalada() && !mostrarPasos) {
    out.push(`<div class="banner info">${icon('download', 'i-lg')}<div><strong>Instala la app en tu celular</strong>
      ${esIOS
        ? 'En Safari toca <b>Compartir</b> (el cuadrado con flecha) y luego <b>"Agregar a inicio"</b>. Así tus datos quedan protegidos y la abres como una app.'
        : 'Toca el menú <b>⋮</b> del navegador y luego <b>"Instalar app"</b> o <b>"Agregar a pantalla principal"</b>.'}
      <div class="banner-actions"><a class="btn btn-sm btn-outline" href="#/ajustes">Ver cómo</a></div></div></div>`);
  }
  if (clientes.length >= 3 && !nube.enCuenta()) { // con cuenta, todo está en la nube
    const ult = a.ultimoRespaldo ? diasEntre(fechaStr(new Date(a.ultimoRespaldo)), hoy()) : Infinity;
    if (ult >= DIAS_RECORDAR_RESPALDO) {
      out.push(`<div class="banner warn">${icon('shield', 'i-lg')}<div><strong>Haz una copia de seguridad</strong>
        ${a.ultimoRespaldo ? `Tu última copia fue hace ${ult} días.` : 'Aún no has guardado ninguna copia.'} Si cambias o pierdes el celular, con la copia recuperas todo.
        <div class="banner-actions"><button class="btn btn-sm btn-primary" data-respaldo>${icon('download', 'i-sm')} Guardar copia ahora</button></div></div></div>`);
    }
  }
  return out.length ? `<div class="stack mt-16">${out.join('')}</div>` : '';
}
