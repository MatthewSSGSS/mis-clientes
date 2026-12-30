// =============================================================================
// views/biblioteca.js — Biblioteca Nissan: buscador de diapositivas, lista de
// presentaciones, glosario y visor a pantalla completa.
// Al buscar un carro sale primero su modelo 3D, su mecánica y su ficha.
// Solo aparece en las cuentas autorizadas (ver js/biblioteca.js).
// Rutas: #/biblioteca · #/biblioteca/carro/<id>
// =============================================================================

import * as bib from '../biblioteca.js';
import { icon, vacio, aviso, botonTema, botonInicio } from '../ui.js';
import { esc, plural, debounce, norm } from '../util.js';
import { CARROS, carroDe, carrosEn, silueta } from '../carros.js';
import { destacados, boton3dOficial, fichaCarro, montarMecanica } from '../carro-vista.js';
import { compartirCarro } from '../compartir-carro.js';

const POR_PAGINA = 20;
const EJEMPLOS = ['garantía Kicks', 'baúl X-Trail', 'cilindros Hilux', 'pasos del Test Drive', 'punto ciego Tucson', 'torque Frontier'];
const PESTANAS = [
  { id: 'buscar', nombre: 'Buscar', ayuda: 'Ej: garantía Kicks, baúl X-Trail…' },
  { id: 'presentaciones', nombre: 'Presentaciones', ayuda: 'Buscar en las diapositivas…' },
  { id: 'glosario', nombre: 'Glosario', ayuda: 'Filtrar términos: freno, híbrido…' },
];

// Se conservan mientras la app esté abierta
let pestana = 'buscar';
let busqueda = '';
let limite = POR_PAGINA;
let subiendo = null; // { hechas, total } mientras se carga el contenido
let glosario = null; // { version, lista }
let actual = null; // { root, ctx } de la última vez que se dibujó
let detalle = null; // { id, cuerpo, mecanica } del carro abierto (se reutiliza al redibujar)
const repintar = () => { if (actual?.root.isConnected) render(actual.root, actual.ctx); };

// --- Imágenes: se piden solo cuando están por verse -----------------------------------
const hueco = (deck, n, alt) => `<img class="bib-img" data-ruta="${esc(bib.rutaImagen(deck, n))}" alt="${esc(alt)}">`;

function ponerImagen(img) {
  bib.imagen(img.dataset.ruta).then((u) => { img.src = u; }, () => img.classList.add('sin-imagen'));
}
let observador = null;
function conectarImagenes(el) {
  observador?.disconnect();
  observador = new IntersectionObserver((entradas) => entradas.forEach((x) => {
    if (!x.isIntersecting) return;
    observador?.unobserve(x.target);
    ponerImagen(x.target);
  }), { rootMargin: '400px' });
  el.querySelectorAll('img[data-ruta]').forEach((img) => observador.observe(img));
}

// --- Vista ---------------------------------------------------------------------------------
export function render(root, ctx) {
  actual = { root, ctx };
  const carro = ctx.params[0] === 'carro' && bib.tieneAcceso() ? carroDe(ctx.params[1]) : null;
  if (carro) { pintarCarro(root, carro); return; }
  const pagina = document.createElement('div');
  pagina.className = 'page page-wide';
  root.replaceChildren(pagina);

  const datos = bib.tieneAcceso() ? bib.datosListos() : null;
  pagina.innerHTML = `
    <div class="page-head">
      <div>
        <h1>Biblioteca Nissan</h1>
        <p>${datos ? `${plural(datos.decks.length, 'presentación', 'presentaciones')} · ${plural(datos.slides.length, 'diapositiva', 'diapositivas')}` : 'Tus lecciones en un solo lugar'}</p>
      </div>
      <div class="hstack">${botonInicio()}${botonTema()}</div>
    </div>
    <div data-cuerpo></div>`;
  const cuerpo = pagina.querySelector('[data-cuerpo]');

  if (!bib.tieneAcceso()) {
    cuerpo.innerHTML = vacio({ icono: 'lock', titulo: 'Contenido privado', texto: 'Esta cuenta no tiene permiso para ver la biblioteca.' });
    return;
  }
  if (subiendo) { pintarSubida(cuerpo); return; }
  if (!datos) {
    cuerpo.innerHTML = '<p class="muted center mt-16" role="status">Abriendo la biblioteca…</p>';
    bib.cargar(repintar).then((d) => {
      if (!pagina.isConnected) return;
      if (d) { repintar(); return; }
      cuerpo.innerHTML = vacio({
        icono: 'book', titulo: 'Todavía no tiene contenido',
        texto: bib.puedeSubir() ? 'Elige el archivo Biblioteca_Nissan_Shirley.html que descargaste. Hazlo desde el computador.' : 'Cuando lo carguen, aparecerá aquí.',
        accion: bib.puedeSubir() ? botonCargar('Cargar biblioteca', 'btn-primary') : '',
      });
      conectarCarga(cuerpo);
    }).catch((e) => {
      console.error('biblioteca', e);
      cuerpo.innerHTML = vacio({
        icono: 'book', titulo: 'No se pudo abrir', texto: 'Revisa tu conexión a internet y vuelve a intentar.',
        accion: '<button class="btn btn-primary" data-otra>Reintentar</button>',
      });
      cuerpo.querySelector('[data-otra]').addEventListener('click', repintar);
    });
    return;
  }

  cuerpo.innerHTML = `
    <div class="sticky-tools">
      <label class="search">
        ${icon('search')}<span class="sr-only">Buscar en la biblioteca</span>
        <input class="input" type="search" value="${esc(busqueda)}" data-buscar autocomplete="off" enterkeyhint="search">
      </label>
      <div class="chips" role="group" aria-label="Secciones de la biblioteca">
        ${PESTANAS.map((p) => `<button class="chip" type="button" data-pestana="${p.id}">${p.nombre}</button>`).join('')}
      </div>
    </div>
    <div data-panel></div>
    ${bib.puedeSubir() ? `<p class="center mt-16">${botonCargar('Actualizar contenido', 'btn-ghost btn-sm')}</p>` : ''}`;

  const input = cuerpo.querySelector('[data-buscar]');
  const panel = cuerpo.querySelector('[data-panel]');
  const pintar = () => {
    cuerpo.querySelectorAll('[data-pestana]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.pestana === pestana));
    input.placeholder = PESTANAS.find((p) => p.id === pestana).ayuda;
    panel.innerHTML = { buscar: panelBuscar, presentaciones: panelPresentaciones, glosario: panelGlosario }[pestana](datos);
    conectarImagenes(panel);
  };
  const irA = (p, q = busqueda) => {
    pestana = p; busqueda = q; limite = POR_PAGINA;
    if (input.value !== q) input.value = q;
    pintar();
    window.scrollTo(0, 0);
  };
  const alEscribir = debounce(() => {
    if (!pagina.isConnected || input.value === busqueda) return;
    irA(pestana === 'glosario' ? 'glosario' : 'buscar', input.value);
  }, 220);
  input.addEventListener('input', alEscribir);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });

  cuerpo.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.pestana) irA(b.dataset.pestana, input.value);
    else if (b.dataset.consulta) irA('buscar', b.dataset.consulta);
    else if (b.dataset.ver) { const [d, n] = b.dataset.ver.split('/').map(Number); abrirVisor(datos, d, n); }
    else if ('mas' in b.dataset) { limite += POR_PAGINA; pintar(); }
  });
  conectarCarga(cuerpo);
  pintar();
}

// --- Buscar ----------------------------------------------------------------------------------
function panelBuscar(datos) {
  if (!busqueda.trim()) {
    return `
      <p class="muted mt-16">Escribe lo que necesitas y te muestro la diapositiva donde está. Por ejemplo:</p>
      <div class="chips chips-wrap mt-12">${EJEMPLOS.map((x) => `<button class="chip" type="button" data-consulta="${esc(x)}">${esc(x)}</button>`).join('')}</div>
      <h2 class="bib-sub">Carros: mecánica, ficha y código QR</h2>
      <div class="carros-grid">${CARROS.map(tarjetaCarro).join('')}</div>`;
  }
  const { palabras, completas, parciales } = bib.buscar(busqueda);
  const todas = [...completas, ...parciales];
  const carros = carrosEn(busqueda).map(tarjetaAncha).join('');
  if (!todas.length) {
    return carros + vacio({ icono: 'search', titulo: 'No encontré nada', texto: `Ninguna diapositiva menciona “${esc(busqueda.trim())}”. Prueba con menos palabras o solo con el nombre del carro.` });
  }
  const estado = completas.length
    ? `<b>${plural(completas.length, 'diapositiva', 'diapositivas')}</b> con todo lo que buscaste`
    : 'Ninguna tiene todas las palabras. Estas tienen una parte:';
  return `${carros}
    <p class="muted small mt-12" role="status">${estado}</p>
    <div class="bib-lista mt-8">
      ${todas.slice(0, limite).map((x, k) => `
        ${k === completas.length && completas.length ? '<h2 class="bib-sub">Tienen una parte de la búsqueda</h2>' : ''}
        ${filaResultado(datos.decks[x.d], x, palabras)}`).join('')}
    </div>
    ${todas.length > limite ? `<button class="btn btn-outline btn-block mt-16" type="button" data-mas>Ver más (${todas.length - limite})</button>` : ''}
    ${notaLectura}`;
}
const notaLectura = '<p class="hint mt-16">El texto se leyó automáticamente de las imágenes y puede traer errores. Confirma siempre el dato en la diapositiva.</p>';

function filaResultado(deck, x, palabras) {
  const texto = bib.extracto(x.t, palabras).map((r) => r.map((p) => (p.marca ? `<mark>${esc(p.t)}</mark>` : esc(p.t))).join('')).join(' · ');
  return `
    <button class="bib-hit" type="button" data-ver="${x.d}/${x.n}">
      ${hueco(deck, x.n, `Diapositiva ${x.n} de ${deck.title}`)}
      <span class="bib-hit-txt">
        <b>${esc(deck.title)}</b>
        <span class="small muted">Diapositiva ${x.n} de ${deck.n}</span>
        <span class="small bib-extracto">${texto}</span>
      </span>
    </button>`;
}

// --- Carros ------------------------------------------------------------------------------------
const rutaCarro = (c) => `#/biblioteca/carro/${c.id}`;
const tarjetaCarro = (c) => `
  <a class="carro-card" href="${rutaCarro(c)}">${silueta(c)}<b>${esc(c.nombre)}</b><span class="small muted">${esc(c.tipo)}</span></a>`;
const tarjetaAncha = (c) => `
  <a class="carro-card ancha mt-12" href="${rutaCarro(c)}">
    ${silueta(c)}
    <span class="li-body"><b>${esc(c.nombre)}</b><span class="small muted">Mecánica en 3D, ficha y código QR</span></span>
    ${icon('chev-r', 'chev')}
  </a>`;

function pintarCarro(root, carro) {
  // Si los datos de la app cambian, se conserva el modelo 3D que ya está armado
  if (detalle?.id !== carro.id || !detalle.mecanica.vivo()) {
    detalle?.mecanica.destruir();
    const cuerpo = document.createElement('div');
    cuerpo.innerHTML = `
      ${destacados(carro)}
      <div class="carro-acciones">
        <button class="btn btn-primary btn-lg btn-block" type="button" data-compartir>${icon('qr')} Compartir con el cliente</button>
      </div>
      <h2 class="bib-sub">Mecánica</h2>
      <div data-mecanica></div>
      <div class="mt-24 oficial">${boton3dOficial(carro)}</div>
      ${fichaCarro(carro)}
      <h2 class="bib-sub">Tus lecciones de ${esc(carro.nombre)}</h2>
      <p class="hint mb-12">Solo para ti: el cliente no las ve.</p>
      <div class="chips chips-wrap mb-12">${['garantía', 'seguridad', 'torque', 'baúl'].map((x) => `<button class="chip" type="button" data-consulta="${esc(`${x} ${carro.consulta}`)}">${esc(x[0].toUpperCase() + x.slice(1))}</button>`).join('')}</div>
      <div data-lecciones></div>`;
    cuerpo.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if ('compartir' in b.dataset) compartirCarro(carro);
      else if (b.dataset.consulta) { pestana = 'buscar'; busqueda = b.dataset.consulta; limite = POR_PAGINA; location.hash = '#/biblioteca'; }
      else if (b.dataset.ver) { const [d, n] = b.dataset.ver.split('/').map(Number); abrirVisor(bib.datosListos(), d, n); }
    });
    detalle = { id: carro.id, cuerpo, mecanica: montarMecanica(cuerpo.querySelector('[data-mecanica]'), carro) };
  }
  const pagina = document.createElement('div');
  pagina.className = 'page carro-pag';
  pagina.innerHTML = `
    <a class="carro-volver" href="#/biblioteca">${icon('chev-l')} Biblioteca</a>
    <div class="page-head">
      <div><h1>${esc(carro.nombre)}</h1><p>${esc(carro.lema)}</p></div>
      <div class="hstack">${botonInicio()}${botonTema()}</div>
    </div>`;
  pagina.append(detalle.cuerpo);
  root.replaceChildren(pagina);

  const lecciones = detalle.cuerpo.querySelector('[data-lecciones]');
  const pintarLecciones = (datos) => {
    const suyas = (datos?.decks || []).map((d, k) => [d, k]).filter(([d]) => carro.titulo.test(d.title));
    lecciones.innerHTML = suyas.length
      ? `<div class="bib-decks">${suyas.map(([d, k]) => tarjetaDeck(d, k)).join('')}</div>`
      : '<p class="muted">Todavía no hay presentaciones de este carro.</p>';
    // Solo los atajos que sí encuentran algo
    detalle.cuerpo.querySelectorAll('[data-consulta]').forEach((b) => { b.hidden = !datos || !bib.buscar(b.dataset.consulta).completas.length; });
    conectarImagenes(lecciones);
  };
  const datos = bib.datosListos();
  if (datos) pintarLecciones(datos);
  else {
    lecciones.innerHTML = '<p class="muted" role="status">Abriendo tus lecciones…</p>';
    bib.cargar(repintar).then(pintarLecciones, () => { lecciones.innerHTML = '<p class="muted">No se pudieron abrir las lecciones. Revisa tu conexión a internet.</p>'; });
  }
}

// --- Presentaciones ----------------------------------------------------------------------------
const tarjetaDeck = (d, k) => `
  <button class="bib-deck" type="button" data-ver="${k}/1">
    ${hueco(d, 1, '')}
    <span class="bib-hit-txt"><b>${esc(d.title)}</b><span class="small muted">${plural(d.n, 'diapositiva', 'diapositivas')}</span></span>
  </button>`;
function panelPresentaciones(datos) {
  return [...new Set(datos.decks.map((d) => d.course))].map((curso) => `
    <h2 class="bib-sub">${esc(curso)}</h2>
    <div class="bib-decks">
      ${datos.decks.map((d, k) => (d.course !== curso ? '' : tarjetaDeck(d, k))).join('')}
    </div>`).join('');
}

// --- Glosario --------------------------------------------------------------------------------------
function panelGlosario(datos) {
  if (glosario?.version !== datos.version) {
    glosario = {
      version: datos.version,
      lista: datos.glossary.map((g) => ({ ...g, total: bib.buscar(g.q).completas.length }))
        .filter((g) => g.total).sort((a, b) => a.t.localeCompare(b.t, 'es')),
    };
  }
  const f = norm(busqueda);
  const lista = glosario.lista.filter((g) => !f || norm(`${g.t} ${g.x} ${g.d}`).includes(f));
  if (!lista.length) return vacio({ icono: 'book', titulo: 'Ningún término coincide', texto: `No hay términos con “${esc(busqueda.trim())}”.` });
  return `<div class="bib-lista mt-12">${lista.map((g) => `
    <article class="card card-pad bib-termino">
      <h2>${esc(g.t)}</h2>
      <p class="small bib-significa">${esc(g.x)}</p>
      <p>${esc(g.d)}</p>
      <button class="link-btn" type="button" data-consulta="${esc(g.q)}">Ver ${plural(g.total, 'diapositiva', 'diapositivas')}</button>
    </article>`).join('')}</div>`;
}

// --- Visor ---------------------------------------------------------------------------------------------
function abrirVisor(datos, d, n) {
  if (document.querySelector('.visor')) return;
  const deck = datos.decks[d];
  const app = document.getElementById('app');
  const focoAnterior = document.activeElement;
  const el = document.createElement('div');
  el.className = 'visor';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', deck.title);
  el.innerHTML = `
    <header class="visor-top">
      <div class="li-body"><b class="una-linea">${esc(deck.title)}</b><span class="small" data-num aria-live="polite"></span></div>
      <button class="btn btn-glass btn-icon" type="button" data-cerrar aria-label="Cerrar">${icon('x')}</button>
    </header>
    <div class="visor-img"><img alt=""><p class="small" data-estado role="status"></p></div>
    <footer class="visor-pie">
      <button class="btn btn-glass" type="button" data-paso="-1">${icon('chev-l')} Anterior</button>
      <button class="btn btn-glass" type="button" data-paso="1">Siguiente ${icon('chev-r')}</button>
    </footer>`;
  const img = el.querySelector('img');
  const estado = el.querySelector('[data-estado]');

  const mostrar = () => {
    const pedida = n;
    el.querySelector('[data-num]').textContent = `Diapositiva ${n} de ${deck.n}`;
    el.querySelector('[data-paso="-1"]').disabled = n <= 1;
    el.querySelector('[data-paso="1"]').disabled = n >= deck.n;
    img.hidden = true;
    estado.textContent = 'Cargando…';
    bib.imagen(bib.rutaImagen(deck, n)).then((u) => {
      if (pedida !== n) return; // ya pasó a otra
      img.src = u; img.alt = `Diapositiva ${n} de ${deck.title}`; img.hidden = false; estado.textContent = '';
    }, () => { if (pedida === n) estado.textContent = 'No se pudo cargar esta diapositiva. Revisa tu conexión a internet.'; });
    if (n < deck.n) bib.imagen(bib.rutaImagen(deck, n + 1)).catch(() => {}); // adelantar la siguiente
  };
  const mover = (k) => { const m = Math.min(deck.n, Math.max(1, n + k)); if (m !== n) { n = m; mostrar(); } };

  // El botón "atrás" del celular cierra el visor en vez de salir de la biblioteca
  const quitar = () => {
    window.removeEventListener('popstate', quitar);
    document.removeEventListener('keydown', tecla);
    el.remove();
    app.inert = false;
    document.body.style.overflow = '';
    focoAnterior?.focus?.({ preventScroll: true });
  };
  const cerrar = () => history.back();
  const tecla = (e) => {
    if (e.key === 'Escape') cerrar();
    else if (e.key === 'ArrowRight') mover(1);
    else if (e.key === 'ArrowLeft') mover(-1);
  };
  window.addEventListener('popstate', quitar);
  document.addEventListener('keydown', tecla);
  el.querySelector('[data-cerrar]').addEventListener('click', cerrar, { once: true });
  el.querySelectorAll('[data-paso]').forEach((b) => b.addEventListener('click', () => mover(Number(b.dataset.paso))));

  // Deslizar con un dedo cambia de diapositiva; con dos (o ya ampliada) es para acercar
  let inicio = null;
  const zona = el.querySelector('.visor-img');
  zona.addEventListener('touchstart', (e) => {
    inicio = e.touches.length === 1 && (window.visualViewport?.scale || 1) < 1.05 ? e.touches[0] : null;
  }, { passive: true });
  zona.addEventListener('touchend', (e) => {
    if (!inicio) return;
    const dx = e.changedTouches[0].clientX - inicio.clientX;
    const dy = e.changedTouches[0].clientY - inicio.clientY;
    inicio = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) mover(dx < 0 ? 1 : -1);
  });

  history.pushState({ visor: true }, '');
  document.body.style.overflow = 'hidden';
  document.body.appendChild(el);
  app.inert = true;
  mostrar();
  el.querySelector('[data-cerrar]').focus({ preventScroll: true });
}

// --- Cargar el contenido ---------------------------------------------------------------------------------
const botonCargar = (texto, clase) => `
  <button class="btn ${clase}" type="button" data-cargar>${icon('upload')} ${esc(texto)}</button>
  <input type="file" accept=".html,text/html" data-archivo hidden>`;

function pintarSubida(cuerpo) {
  cuerpo.innerHTML = `
    <div class="card card-pad mt-16">
      <b>Cargando la biblioteca…</b>
      <p class="small muted" data-avance></p>
      <progress class="bib-progreso" aria-label="Avance de la carga"></progress>
      <p class="hint mt-8">No cierres esta ventana hasta que termine.</p>
    </div>`;
  pintarAvance();
}
function pintarAvance() {
  const texto = actual?.root.querySelector('[data-avance]');
  if (!texto || !subiendo) return;
  texto.textContent = subiendo.total ? `${subiendo.hechas} de ${subiendo.total} diapositivas` : 'Leyendo el archivo…';
  const barra = texto.parentElement.querySelector('progress');
  if (subiendo.total) { barra.max = subiendo.total; barra.value = subiendo.hechas; }
}

function conectarCarga(cuerpo) {
  const input = cuerpo.querySelector('[data-archivo]');
  if (!input) return;
  cuerpo.querySelector('[data-cargar]').addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    const archivo = input.files[0];
    if (!archivo || subiendo) return;
    subiendo = { hechas: 0, total: 0 };
    repintar();
    pintarAvance();
    try {
      const contenido = await bib.leerArchivo(archivo).catch((e) => { throw Object.assign(e, { claro: true }); });
      subiendo = { hechas: 0, total: contenido.imagenes.length };
      pintarAvance();
      await bib.subir(contenido, (hechas, total) => { subiendo = { hechas, total }; pintarAvance(); });
      aviso('Biblioteca cargada', { ms: 5000 });
    } catch (e) {
      console.error('cargar biblioteca', e);
      aviso(e.claro ? e.message : 'La carga se interrumpió. Vuelve a elegir el archivo para intentarlo otra vez.', { icono: 'x', ms: 8000 });
    } finally {
      subiendo = null;
      repintar();
    }
  });
}
