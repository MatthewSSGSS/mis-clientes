# Mis Clientes

Hice esta app para mi mamá, que vende carros y llevaba sus clientes en un cuaderno. Guarda los clientes, le recuerda a quién escribirle cada día y le deja el mensaje de WhatsApp listo para enviar.

**[Ver la vista previa](https://matthewssgss.github.io/mis-clientes/?demo)** · [Abrir la app](https://matthewssgss.github.io/mis-clientes/)

La vista previa es la app completa con personas inventadas y un recorrido de ocho pasos. No pide cuenta, no envía nada y no guarda datos.

![Inicio, clientes y mensajes en el celular](imagenes/pantallas.png)

*Los clientes de la imagen son inventados.*

## Qué hace

- **Recordatorios:** cumpleaños, seguimientos, mantenimientos y aniversarios de compra.
- **Mensajes de WhatsApp:** abre el chat con el texto ya escrito y la persona toca "Enviar". No automatiza la cuenta, así el número no corre riesgo de bloqueo.
- **Del cuaderno a la app:** lee fotos de las hojas con IA y las convierte en una tabla para revisar. También recibe Excel, Word, PDF y contactos.
- **Citas:** pruebas de manejo, visitas y entregas.
- **Carros en video y en 3D:** el video de Nissan Colombia de cada carro, su mecánica en 3D, la ficha y un código QR para el cliente.
- **Un solo buscador:** clientes, citas, mensajes, carros y acciones, siempre en el mismo orden.
- **Lecciones para practicar:** seis ejercicios con personas inventadas, tocando la pantalla.
- **Celular y computador:** se instala desde el navegador y también abre sin internet.
- **Con o sin cuenta:** sin cuenta, los datos se quedan en el equipo. Con cuenta, se sincronizan entre equipos y cada usuario solo ve lo suyo.

## Con qué está hecha

HTML, CSS y JavaScript, sin frameworks. Supabase para las cuentas, la base de datos y los avisos. GitHub Pages para publicarla.

**In English:** ([live preview](https://matthewssgss.github.io/mis-clientes/?demo), in Spanish) a client follow-up app I built for my mother, a car salesperson. It reminds her who to contact each day, prepares the WhatsApp message and turns photos of her paper notebook into client records.

---

## Probarla en tu computador

Los módulos de JavaScript necesitan un servidor; abrir el `index.html` con doble clic no funciona. Desde esta carpeta:

```bash
python -m http.server 8000
```

Luego abre <http://localhost:8000>.

> Truco: para empezar de cero, en las herramientas de desarrollador (F12) ve a **Application → Local Storage** y borra la clave `misclientes:datos`.

## Publicar y actualizar

La app se publica con **GitHub Pages** (Settings → Pages → Deploy from branch → `main` / root). Para actualizarla:

```bash
git add .
git commit -m "Describe el cambio"
git push
```

En uno o dos minutos el link ya tiene la versión nueva. La app pide primero la versión de internet, así que la gente ve los cambios al abrirla.

**Antes de publicar:**
1. Sube `APP_VERSION` en [js/config.js](js/config.js).
2. Si agregaste archivos nuevos, súmalos a `ARCHIVOS` en [sw.js](sw.js) y cambia su `VERSION` (así funcionan sin internet).
3. Si cambiaste la forma de los datos, agrega una **migración** (ver abajo).

## Estructura

```
index.html            Estructura base + íconos SVG (<symbol id="i-...">)
styles.css            Todos los estilos (colores en :root, modo oscuro incluido)
sw.js                 Service worker: modo sin internet
manifest.webmanifest  Datos para instalar la app
img/                  Fotos (Unsplash, licencia libre)
video/                Fondos de carretera (Mixkit, licencia gratuita) con su foto
icons/                Íconos de la app
js/
  config.js           ⭐ Lo editable: etapas, secciones, plantillas, reglas, modelos, países
  store.js            Datos, guardado en localStorage y migraciones
  engine.js           Calcula qué mensajes tocan cada día
  whatsapp.js         Arma los enlaces de WhatsApp
  enviar.js           Ventanas de envío (individual y "enviar en serie")
  cliente-form.js     Formulario de cliente
  importar.js         Excel/CSV, contactos .vcf, copia de seguridad, exportar, ejemplos
  documentos.js       PDF, Word, fotos (OCR) y listas escritas → clientes
  cuaderno.js         Lee las ventas del cuaderno y las guarda como "listas leídas" (tabla para revisar y pasar a clientes)
  formato.js          El formato de cada persona: las columnas de su cuaderno (orden, nombres, columnas propias)
  formato-editor.js   Pantalla "Tu formato" (Ajustes)
  recordatorios.js    Recordatorio diario (calendario) y número de pendientes en el ícono
  citas.js            Citas (pruebas de manejo, visitas, entregas): agendar, lista, hecha, calendario
  sesion.js           Cerrar sesión, pantalla de entrada y PIN opcional
cal/                  Eventos .ics del recordatorio diario (generados por tools/generar_calendarios.py)
  ui.js               Piezas visuales: hoja/ventana, avisos, confirmaciones, avatares
  util.js             Fechas, textos y teléfonos
  atajos.js           ⭐ Todo lo que se puede hacer (con esto se arman el Menú y el buscador)
  buscar.js           Buscador de toda la app
  tutorial.js         Lecciones para practicar con personas inventadas
  demo.js             Vista previa (?demo): la app con datos inventados y un recorrido
  videos.js           Fondos en movimiento y el video de cada carro
  main.js             Arranque y navegación (rutas con #)
  views/              Una pantalla por archivo: hoy, clientes, ficha, mensajes, carros, biblioteca, aprender, menu, ajustes, bienvenida, acceso
```

## Cómo agregar cosas

| Quiero… | Dónde |
|---|---|
| Cambiar cómo se leen las ventas del cuaderno | `js/cuaderno.js` (`lineaAVenta`) y los sinónimos de columnas en `js/importar.js` |
| Agregar una etapa o una sección de mensajes | `ETAPAS` / `CATEGORIAS` en `js/config.js` |
| Un campo nuevo que la app entienda (para el formato) | `CAMPOS` en `js/config.js` y su valor inicial en `nuevoCliente()` de `js/store.js`; el formulario, la tabla y la ficha lo toman solos. Si lo lee la IA, agrégalo a `CAMPO_IA` (`js/documentos.js`) y a `CAMPOS` de `supabase/functions/leer-cuaderno/index.ts` |
| Un campo fijo del cliente (fuera del formato) | `js/cliente-form.js` (HTML + `submit`), valor inicial en `nuevoCliente()` de `js/store.js`, y mostrarlo en `js/views/ficha.js` |
| Filtros u orden de la lista de clientes | `FILTROS` y `ORDENES` en `js/views/clientes.js` |
| Una regla automática nueva (p. ej. "SOAT por vencer") | `REGLAS_POR_DEFECTO` en config, `DESCRIPCION_REGLAS` y `pendientesDeReglas()` en `js/engine.js` |
| Una pantalla nueva | `js/views/<nombre>.js` con `export function render(root, ctx)`, registrarla en `RUTAS` de `js/main.js` y agregar el link en `index.html` |
| Una acción en el Menú y en el buscador | `atajos()` en `js/atajos.js` |
| Una lección para practicar | `LECCIONES` en `js/tutorial.js` |
| Un paso del recorrido o los datos de la vista previa | `PASOS` y `datosInventados()` en `js/demo.js` |
| Cambiar el video de un carro | `VIDEOS` en `js/videos.js` (solo del canal de Nissan Colombia; `ini` y `fin` dejan por fuera las partes con personas) |
| El color de la app | `--luz` y `--honda` al inicio de `styles.css` |
| Un ícono | Un `<symbol id="i-nombre">` en `index.html` (estilo [Lucide](https://lucide.dev)), y luego `icon('nombre')` |
| Colores | Variables en `:root` de `styles.css` (y su versión oscura) |

### Cuentas y nube (Supabase)

La app puede usarse **sin cuenta** (datos solo en el equipo) o **con cuenta** (correo y contraseña; datos en Supabase y sincronizados entre equipos).

- Conexión: `NUBE` en `js/config.js` (URL, clave *publishable* y clave pública VAPID; todas públicas).
- Base de datos: `supabase/esquema.sql`. Crea tablas, reglas RLS (cada usuario solo ve lo suyo), permisos y tareas programadas (pg_cron). Se ejecuta en *SQL Editor*.
- Lector del cuaderno con IA: función `supabase/functions/leer-cuaderno/index.ts` (Claude Opus 5.5), desplegada como **`leer-cuaderno`** (`NUBE.funcionLector`) con *Verify JWT* apagado y el secreto `ANTHROPIC_API_KEY`. Solo con sesión iniciada; máximo 40 hojas por usuario al día (tabla `lecturas_cuaderno`). Devuelve las columnas que ve en la hoja (`columnas` + `filas`); la app manda el formato de la persona como pista y, si las columnas son distintas, le propone usarlas como su formato. La app también entiende la respuesta anterior (`ventas`), por si la función no se ha vuelto a desplegar.
- Notificaciones: función `supabase/functions/avisos/index.ts`, desplegada en Supabase como **`Avisos`** (`NUBE.funcionAvisos`) con *Verify JWT* apagado. Usa los secretos `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` y `CRON_SECRET`.
- Biblioteca Nissan (`js/biblioteca.js`, `js/views/biblioteca.js`): material privado de capacitación. **Las diapositivas no van en este repositorio**, que es público: están en un espacio privado de Supabase Storage y solo las ven las cuentas de la tabla `biblioteca_acceso`. Para activarla, ejecuta `supabase/biblioteca.sql` con los correos autorizados; luego entra con la cuenta que puede cargar, abre *Biblioteca Nissan* y elige el HTML exportado.
- Carros (`js/carros.js`): ficha, partes mecánicas y forma de cada carro. Es **público**: solo datos de los catálogos de nissan.com.co, nunca de las diapositivas. `js/modelo3d.js` dibuja la mecánica con three.js (dibujo propio, ilustrativo) y `js/carro-vista.js` arma la pantalla. El botón de 3D por fuera y por dentro abre el Showroom oficial de Dinissan, que no se copia ni se incrusta.
- Página del cliente (`carro.html` + `js/carro-publico.js`): la abre el código QR (`js/compartir-carro.js`). No pide cuenta ni guarda nada. El nombre y el WhatsApp de quien comparte van en el enlace, después del `#`.
- `privado/` (no se sube a GitHub) tiene las claves, el SQL con los valores puestos y los secretos.
- Correos (confirmar cuenta, recuperar contraseña): SMTP propio configurado en *Authentication → Emails*.
- Sincronización (`js/nube.js` + `js/sincro.js`): una fila por usuario con `version`. Si dos equipos cambian a la vez, se unen los cambios. Todo lo que se guarda lleva `actualizado`, y lo que se borra queda en `borrados`.

### Notificaciones

Una página web no puede programar notificaciones con la app cerrada, así que la app usa dos caminos sin servidor:

- **Recordatorio diario:** se agrega al calendario del celular un evento que se repite y trae una alerta. Los archivos están en `cal/`; si cambia la URL de la app, edita `URL_APP` en `tools/generar_calendarios.py` y vuelve a ejecutarlo.
- **Número en el ícono** (`navigator.setAppBadge`): se actualiza cada vez que se abre la app.

Para notificaciones push con texto personalizado ("Hoy cumple Laura") haría falta un servidor pequeño que las envíe a una hora fija. Por ejemplo, un Cloudflare Worker gratis con Cron Triggers y KV para guardar las suscripciones, más un evento `push` en `sw.js` que arme el texto con lo pendiente del día.

### Migraciones (para no perder datos)

Los datos de cada persona quedan guardados con un número de `schema`. Si un cambio necesita transformar datos existentes, sube `SCHEMA` en `js/store.js` y agrega el paso:

```js
const MIGRACIONES = {
  1: (d) => d,
  2: (d) => { d.clientes.forEach((c) => { c.placa ??= ''; }); return d; },
};
```

Al abrir la app, los datos viejos se actualizan solos. Las copias de seguridad viejas también pasan por la migración al restaurarse.

## Fotos

Todas las fotos son de [Unsplash](https://unsplash.com) (licencia libre, uso comercial permitido): Nissan Qashqai, Xterra, Navara, Frontier, GT-R y un volante Nissan.

Los fondos en movimiento son de [Mixkit](https://mixkit.co) (Stock Video Free License). El video de cada carro es del canal oficial de Nissan Colombia en YouTube: se muestra con el reproductor de YouTube y no se copia al repositorio.
