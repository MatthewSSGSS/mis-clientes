// =============================================================================
// atajos.js — Todo lo que se puede hacer en la app, en una sola lista ordenada.
// La usan el menú (views/menu.js) y el buscador (buscar.js).
// Cada uno: { id, grupo, titulo, sub, icono, color, href | fn, palabras, si }
// =============================================================================

import * as store from './store.js';
import * as nube from './nube.js';
import { tieneAcceso } from './biblioteca.js';
import { abrirFormularioCliente } from './cliente-form.js';
import { abrirFormularioCita } from './citas.js';
import { abrirFormularioProgramado } from './views/mensajes.js';
import { menuImportar } from './documentos.js';
import { abrirListas } from './cuaderno.js';
import { guardarRespaldo } from './importar.js';
import { temaOscuro } from './ui.js';

export const GRUPOS = [
  { id: 'nissan', nombre: 'Nissan' },
  { id: 'dia', nombre: 'Tu día' },
  { id: 'clientes', nombre: 'Tus clientes' },
  { id: 'ayuda', nombre: 'Ayuda y ajustes' },
];

const ATAJOS = [
  { id: 'carros', grupo: 'nissan', titulo: 'Carros', sub: 'Videos, 3D, ficha y código QR', icono: 'car', color: 'amber', href: '#/carros', palabras: 'vehiculos modelos video mecanica qr compartir ficha' },
  { id: 'biblioteca', grupo: 'nissan', titulo: 'Biblioteca', sub: 'Tus lecciones y el glosario', icono: 'book', color: 'violet', href: '#/biblioteca', palabras: 'nissan lecciones diapositivas presentaciones glosario capacitacion', si: tieneAcceso },

  { id: 'cita', grupo: 'dia', titulo: 'Agendar cita', sub: 'Prueba de manejo, visita…', icono: 'calendar', color: 'blue', fn: () => abrirFormularioCita(), palabras: 'agenda prueba manejo visita entrega' },
  { id: 'programar', grupo: 'dia', titulo: 'Programar mensaje', sub: 'Escríbelo hoy, envíalo ese día', icono: 'send', color: 'green', fn: () => abrirFormularioProgramado(), palabras: 'whatsapp saludo oferta navidad' },
  { id: 'recordatorios', grupo: 'dia', titulo: 'Recordatorios', sub: 'Cumpleaños y seguimientos', icono: 'bell', color: 'pink', href: '#/mensajes/automaticos', palabras: 'automaticos avisos mantenimiento aniversario' },

  { id: 'nuevo', grupo: 'clientes', titulo: 'Nuevo cliente', sub: 'Alguien interesado', icono: 'plus', color: 'blue', fn: () => abrirFormularioCliente(), palabras: 'registrar agregar crear' },
  { id: 'venta', grupo: 'clientes', titulo: 'Registrar venta', sub: 'Alguien que ya compró', icono: 'star', color: 'green', fn: () => abrirFormularioCliente(null, { venta: true }), palabras: 'vendido comision pedido' },
  { id: 'pasar', grupo: 'clientes', titulo: 'Pasar clientes', sub: 'Del cuaderno, Excel o contactos', icono: 'upload', color: 'amber', fn: () => menuImportar(), palabras: 'importar cuaderno foto pdf word excel contactos' },
  { id: 'listas', grupo: 'clientes', titulo: 'Listas leídas', sub: 'Las hojas de tu cuaderno', icono: 'sheet', color: 'violet', fn: () => abrirListas(), palabras: 'cuaderno fotos hojas', si: () => store.lecturas().length > 0 },

  { id: 'aprender', grupo: 'ayuda', titulo: 'Aprende a usarla', sub: 'Practica con ejemplos', icono: 'sparkles', color: 'cyan', href: '#/aprender', palabras: 'tutorial ayuda como funciona leccion guia' },
  { id: 'ajustes', grupo: 'ayuda', titulo: 'Ajustes', sub: 'Tu nombre, avisos y tu cuenta', icono: 'sliders', color: 'gray', href: '#/ajustes', palabras: 'configuracion perfil pais notificaciones formato pin instalar borrar exportar' },
  { id: 'copia', grupo: 'ayuda', titulo: 'Guardar copia', sub: 'Por si cambias de celular', icono: 'shield', color: 'green', fn: () => guardarRespaldo(), palabras: 'respaldo seguridad backup', si: () => !nube.enCuenta() },
  { id: 'tema', grupo: 'ayuda', titulo: 'Claro u oscuro', sub: 'Cambia los colores', icono: 'moon', color: 'violet', fn: () => store.actualizarAjustes({ tema: temaOscuro() ? 'light' : 'dark' }), palabras: 'tema modo oscuro claro noche colores' },
];

export const atajos = () => ATAJOS.filter((a) => !a.si || a.si());

/** Hace lo que dice el atajo: abre su pantalla o su ventana. */
export function usarAtajo(id) {
  const a = ATAJOS.find((x) => x.id === id);
  if (a?.href) location.hash = a.href; else a?.fn();
}
