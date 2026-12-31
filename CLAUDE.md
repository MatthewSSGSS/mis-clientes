# CLAUDE.md

App web estática ("Mis Clientes") para seguimiento de clientes de una vendedora de vehículos Nissan, con mensajes de WhatsApp programados. El dueño (Matthew) la mantiene y le agrega funciones; la usuaria principal es su mamá (iPhone), pero cualquiera puede usar el link.

## Restricciones clave
- **Sin build ni npm.** Vanilla JS con módulos ES, servida tal cual por GitHub Pages. supabase-js está copiado en `js/vendor/`. No introducir bundlers ni frameworks sin que se pida.
- **Backend: Supabase** (proyecto "Agenda"), opcional para el usuario. Modo sin cuenta: `localStorage` clave `misclientes:datos`. Modo cuenta: copia local en `misclientes:cuenta:<uid>`, sincronizada con la tabla `datos_usuario` (jsonb + `version`). Ver `js/nube.js`, `js/sincro.js` y `supabase/`.
- Cualquier cambio en la forma de los datos requiere subir `SCHEMA` y agregar un paso en `MIGRACIONES` (`js/store.js`). Nunca romper datos existentes. Todo lo que se guarde debe llevar `actualizado`, y lo que se borre debe pasar por `marcarBorrado` (si no, la sincronización lo resucita).
- `privado/` tiene secretos y está en `.gitignore`: nunca subirlo ni mostrar su contenido.
- **Biblioteca Nissan** (`js/biblioteca.js`): material de capacitación con reproducción prohibida. El repositorio es público: nunca subir diapositivas, sus textos ni correos autorizados. Vive en Supabase Storage (`supabase/biblioteca.sql`).
- **Carros** (`js/carros.js`, `carro.html`): lo ve cualquiera con el QR. Cifras solo de los catálogos públicos de nissan.com.co (actualizar `REVISADO`), nunca de las diapositivas. `carro.html` no puede importar `store.js` ni `ui.js`: no toca los datos de la app.
- **Videos** (`js/videos.js`): los de los carros son solo del canal oficial de Nissan Colombia (`@NissanColombiaOficial`), no de otros países: la usuaria vende en Barranquilla y afuera cambian la forma y las versiones. Solo se incrustan con YouTube, nunca se descargan al repositorio. Solo carros: revisar cuadro por cuadro que el tramo `ini`–`fin` no muestre personas. Los fondos de `video/` deben tener licencia libre y pesar menos de 1 MB.
- **WhatsApp solo por enlaces** (`whatsapp://send` en móvil, `wa.me` en escritorio). No usar APIs no oficiales que automaticen la cuenta (riesgo de bloqueo del número).
- **Gratis.** Nada que requiera pago.
- Textos de la interfaz y comentarios del código **en español** (es-CO, tuteo). Nombres de funciones y variables en español, como el resto del código.
- Debe verse bien en iPhone: inputs de 16px (evita el zoom), `env(safe-area-inset-*)`, sin desborde horizontal a 390px.

## Arquitectura
- `js/config.js`: constantes editables (etapas, categorías, plantillas y reglas por defecto, fotos, `APP_VERSION`).
- `js/store.js`: única fuente de verdad. Las mutaciones llaman a `cambio()`, que guarda y notifica. `main.js` vuelve a dibujar la vista actual en cada cambio, salvo que haya un input enfocado (entonces espera al blur).
- `js/engine.js`: genera los "pendientes" (`{key, clienteId, fecha, categoria, tipo, plantillaId|texto, titulo}`) a partir de reglas y programados. Un pendiente desaparece cuando su `key` está en `store.envios`.
- Vistas en `js/views/*.js`: `render(root, ctx)` arma el HTML con template strings (siempre escapar con `esc()`) y conecta eventos sobre `root`.
- `js/formato.js`: el "formato" de cada cuenta (`ajustes.formato`): columnas de su cuaderno en su orden. Ids de `CAMPOS` (config.js) se guardan en ese campo del cliente; ids `x_…` son columnas propias en `cliente.extras`. Nombre y celular siempre van. Con él se arman el formulario, la tabla de listas leídas, la tabla de clientes en computador, la ficha y la plantilla de Excel.
- `js/atajos.js`: lista única de lo que se puede hacer; con ella se arman el Menú (`#/menu`) y el grupo "Para hacer" del buscador. `js/buscar.js` busca en toda la app, con los grupos siempre en el mismo orden.
- `js/tutorial.js`: lecciones con pantallas de mentira. Nunca toca `store.js`; el avance va en `localStorage` `misclientes:tutorial`. Si cambia un flujo real, actualizar su lección.
- `js/demo.js`: vista previa pública (`?demo`, botón en iniciar sesión y enlace del README). Es la app real con personas inventadas en memoria: con `esDemo` (`util.js`) `store.js` no lee ni escribe en el equipo, no hay cuenta y no se abre WhatsApp. Nunca poner ahí datos reales ni nada de la biblioteca. Si se guarda algo nuevo por fuera de `store.js`, respetar `esDemo`. Si cambia una pantalla, revisar el `mira` de su paso.
- Color: **uno solo** sobre grafito, como un tablero de carro. `--luz` (sobre oscuro) y `--honda` (sobre claro) en `styles.css`; menú, encabezados y portada son oscuros en los dos temas. El elegido es el **rojo Nissan**: marca lo que se toca (y borrar, siempre con borde y sin relleno). Verde = WhatsApp, hoy y vendido; ámbar = atrasado o negociando; acero y gris = las demás etapas. No usar rojo para "atrasado" ni para etapas. No poner un color por sección (al dueño no le gustó). Los encabezados salen de `cabecera()` (`js/ui.js`).
- `js/ui.js`: `abrirHoja` (ventana inferior, maneja el botón atrás), `aviso` (toast con acción), `confirmar`.

## Al cambiar algo
- Subir `APP_VERSION` (config.js). Si hay archivos nuevos, agregarlos a `ARCHIVOS` en `sw.js` y subir su `VERSION`.
- Probar localmente: `python -m http.server 8000`. Si está Playwright (miniconda), conviene un recorrido headless con `channel="msedge"` a 390×844 para revisar errores de consola y desborde horizontal.
