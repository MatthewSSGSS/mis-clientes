// =============================================================================
// carros.js — Los siete carros de la biblioteca: ficha, partes mecánicas y forma.
//
// ⚠️ Este archivo es público (lo ve el cliente que lee el código QR). Las cifras
// salen SOLO de los catálogos públicos de nissan.com.co, nunca de las diapositivas
// de capacitación. Si cambia un catálogo, corrige aquí y sube REVISADO.
// =============================================================================

import { norm } from './util.js';

export const REVISADO = 'diciembre de 2026';

const SHOWROOM = 'https://nos.dinissan.com.co/models/';
const PAGINA = 'https://www.nissan.com.co/vehiculos/nuevos/';
const CATALOGO = 'https://www.nissan-cdn.net/content/dam/Nissan/co/brochures/';

// Un color por sistema. El orden es el orden en que se explican y se numeran.
// `hex` es para el modelo 3D (fondo oscuro, igual en tema claro y oscuro).
export const SISTEMAS = [
  { id: 'motor',      nombre: 'Motor y combustible',     corto: 'Motor',      hex: '#ffab40' },
  { id: 'electrico',  nombre: 'Sistema eléctrico',       corto: 'Eléctrico',  hex: '#5b9dff' },
  { id: 'traccion',   nombre: 'Caja y tracción',         corto: 'Tracción',   hex: '#b794ff' },
  { id: 'suspension', nombre: 'Suspensión y dirección',  corto: 'Suspensión', hex: '#46d68c' },
  { id: 'frenos',     nombre: 'Frenos y llantas',        corto: 'Frenos',     hex: '#ff5a6e' },
  { id: 'seguridad',  nombre: 'Seguridad',               corto: 'Seguridad',  hex: '#ff8fd0' },
];

// --- Formas de la carrocería ---------------------------------------------------------
// Puntos [posición a lo largo (0 = trompa, 1 = cola), altura en metros].
// techo: línea de arriba · cintura: borde inferior de las ventanas · piso: línea de abajo
// ventanas: [inicio abajo, inicio arriba, fin arriba, fin abajo] · puertas: cortes
const FORMAS = {
  suv: { // X-Trail: trompa alta y recta, techo largo
    techo: [[0, .74], [.006, .93], [.022, 1.03], [.07, 1.085], [.16, 1.13], [.245, 1.17], [.262, 1.185], [.33, 1.41], [.395, 1.59], [.46, 1.665], [.58, 1.69], [.74, 1.67], [.86, 1.625], [.915, 1.585], [.935, 1.50], [.965, 1.20], [.982, 1.08], [.994, .96], [1, .78]],
    cintura: [[0, .66], [.022, .94], [.16, 1.05], [.28, 1.075], [.6, 1.10], [.85, 1.15], [.94, 1.13], [.98, 1.02], [1, .72]],
    piso: [[0, .42], [.02, .29], [.08, .24], [.5, .23], [.91, .27], [.97, .37], [1, .50]],
    ancho: [[0, .70], [.012, .82], [.035, .90], [.08, .955], [.18, .985], [.5, 1], [.8, .99], [.93, .955], [.98, .90], [1, .80]],
    ventanas: [[.315, .405, .56, .565], [.575, .57, .735, .755], [.77, .75, .85, .885]],
    puertas: [.30, .57, .765],
    parabrisas: [.272, .40], trasero: [.972, .925],
  },
  suvCompacta: { // Qashqai, Kait y Kicks: techo que baja hacia atrás y cintura que sube
    techo: [[0, .72], [.007, .90], [.025, 1.0], [.08, 1.065], [.17, 1.12], [.25, 1.165], [.27, 1.185], [.335, 1.40], [.40, 1.575], [.47, 1.665], [.56, 1.69], [.70, 1.66], [.82, 1.585], [.885, 1.52], [.91, 1.44], [.945, 1.21], [.97, 1.10], [.99, .95], [1, .76]],
    cintura: [[0, .64], [.025, .92], [.17, 1.045], [.28, 1.075], [.6, 1.115], [.80, 1.19], [.90, 1.20], [.975, 1.03], [1, .70]],
    piso: [[0, .42], [.025, .29], [.09, .24], [.5, .23], [.90, .28], [.97, .39], [1, .52]],
    ancho: [[0, .66], [.014, .80], [.04, .89], [.09, .95], [.19, .985], [.5, 1], [.8, .99], [.92, .945], [.975, .885], [1, .77]],
    ventanas: [[.325, .415, .57, .575], [.585, .58, .735, .775]],
    puertas: [.31, .58, .785],
    parabrisas: [.28, .405], trasero: [.945, .90],
  },
  suvGrande: { // Pathfinder: cuadrada, techo recto y tercera ventana amplia
    techo: [[0, .80], [.005, 1.0], [.018, 1.09], [.06, 1.135], [.15, 1.165], [.225, 1.19], [.242, 1.205], [.30, 1.41], [.36, 1.59], [.42, 1.665], [.55, 1.69], [.75, 1.685], [.88, 1.655], [.935, 1.62], [.952, 1.52], [.974, 1.22], [.988, 1.08], [.996, .96], [1, .82]],
    cintura: [[0, .72], [.018, 1.01], [.15, 1.085], [.26, 1.10], [.6, 1.115], [.88, 1.13], [.96, 1.11], [.985, 1.02], [1, .76]],
    piso: [[0, .42], [.018, .30], [.07, .26], [.5, .25], [.92, .28], [.98, .37], [1, .48]],
    ancho: [[0, .76], [.01, .86], [.03, .925], [.07, .965], [.16, .99], [.5, 1], [.85, .99], [.95, .965], [.985, .92], [1, .84]],
    ventanas: [[.29, .37, .53, .535], [.545, .54, .725, .735], [.75, .74, .895, .915]],
    puertas: [.275, .54, .745],
    parabrisas: [.252, .365], trasero: [.976, .945],
  },
  sedan: {
    techo: [[0, .60], [.012, .73], [.04, .83], [.12, .92], [.21, .985], [.262, 1.02], [.33, 1.19], [.40, 1.365], [.47, 1.445], [.57, 1.46], [.68, 1.405], [.76, 1.27], [.835, 1.115], [.88, 1.075], [.965, 1.055], [.988, .92], [1, .68]],
    cintura: [[0, .54], [.04, .78], [.20, .91], [.28, .94], [.6, .975], [.82, 1.015], [.93, .985], [.975, .88], [1, .6]],
    piso: [[0, .34], [.03, .22], [.10, .19], [.5, .18], [.90, .23], [.97, .32], [1, .42]],
    ancho: [[0, .58], [.02, .72], [.06, .86], [.12, .945], [.22, .985], [.5, 1], [.8, .985], [.92, .93], [.97, .86], [1, .72]],
    ventanas: [[.31, .415, .545, .55], [.56, .555, .69, .755]],
    puertas: [.30, .555, .755],
    parabrisas: [.272, .405], trasero: [.845, .685],
  },
  pickup: {
    techo: [[0, .78], [.012, .98], [.035, 1.09], [.10, 1.16], [.17, 1.20], [.218, 1.225], [.27, 1.45], [.32, 1.685], [.37, 1.765], [.45, 1.785], [.55, 1.77], [.592, 1.735], [.618, 1.45], [.632, 1.235], [.66, 1.225], [.985, 1.225], [.995, 1.18], [1, .95]],
    cintura: [[0, .72], [.035, 1.03], [.16, 1.13], [.24, 1.15], [.60, 1.185], [.64, 1.19], [.985, 1.19], [.995, 1.12], [1, .88]],
    piso: [[0, .54], [.03, .42], [.10, .40], [.5, .40], [.9, .46], [.97, .54], [1, .60]],
    ancho: [[0, .62], [.018, .78], [.05, .90], [.10, .96], [.2, .985], [.5, 1], [.9, .99], [.985, .97], [1, .93]],
    ventanas: [[.262, .335, .43, .435], [.445, .44, .555, .585]],
    puertas: [.25, .44, .595], platon: [.64, .985],
    parabrisas: [.228, .328], trasero: null,
  },
};

const SEGURIDAD_BASE = ['Frenos ABS, EBD y BA', 'Control dinámico del vehículo (VDC)', 'Asistente de arranque en pendientes (HSA)', 'Anclajes ISOFIX', 'Monitoreo de presión de llantas (TPMS)'];

// --- Los carros ----------------------------------------------------------------------------
// fichas: [grupo, [[dato, valor], …]] · mecanica: lo que cambia en los textos y en el modelo
export const CARROS = [
  {
    id: 'xtrail', nombre: 'X-Trail e-POWER', tipo: 'SUV de 7 puestos', titulo: /x.?trail/i,
    alias: ['x trail', 'xtrail'], consulta: 'X-Trail',
    showroom: `${SHOWROOM}xtrail-epower`, pagina: `${PAGINA}xtrail-epower.html`, catalogo: `${CATALOGO}2023/brochure-nissan-x-trail-e-power-v3.pdf`,
    lema: 'Las ruedas las mueven dos motores eléctricos y no se enchufa: un motor a gasolina carga la batería.',
    destacados: [['205 hp', 'Potencia'], ['330 Nm', 'Torque'], ['4 ruedas', 'Tracción e-4ORCE'], ['7', 'Puestos']],
    versiones: ['Sense', 'Advance', 'Adventure', 'Exclusive'],
    ficha: [
      ['Motor', [['Impulso', '2 motores eléctricos (adelante y atrás)'], ['Potencia combinada', '205 hp'], ['Torque combinado', '330 Nm'], ['Motor a gasolina', '1.5 L turbo (1.497 cc), solo genera electricidad'], ['Batería', 'Iones de litio, 1,8 kWh'], ['Combustible', 'Se recomienda gasolina extra']]],
      ['Manejo', [['Tracción', 'e-4ORCE en las 4 ruedas'], ['Dirección', 'Asistida eléctricamente'], ['Suspensión', 'Adelante McPherson, atrás Multi-Link'], ['Frenos', 'Discos ventilados en las 4 ruedas'], ['Modos', 'Normal, Eco, Sport, Off Road y EV, con e-PEDAL Step']]],
      ['Tamaño', [['Largo', '4.645 mm'], ['Ancho sin espejos', '1.840 mm'], ['Alto', '1.695 mm'], ['Entre ejes', '2.705 mm'], ['Puestos', '7'], ['Baúl', '1.298 L con la segunda fila abatida'], ['Tanque', '55 L'], ['Llantas', '235/60 R18 (Exclusive: 235/55 R19)']]],
    ],
    seguridad: {
      todas: ['Bolsas de aire frontales, laterales y de cortina', ...SEGURIDAD_BASE, 'Freno de emergencia inteligente (IEB)', 'Alerta de colisión frontal (FCW)', 'Alerta e intervención de punto ciego (BSW y BSI)', 'Alerta y asistencia de carril (LDW y LDP)', 'Alerta de tráfico cruzado (RCTA)', 'Control de descenso en pendientes (HDC)'],
      segun: ['Asistente de mantenimiento en carril (LKA), en Exclusive', 'Cámaras de visión periférica 3D, en Exclusive'],
    },
    mecanica: { epower: true, motorAtras: true, cilindrada: '1.5 L turbo', potencia: '205 hp combinados y 330 Nm', bateria: '1,8 kWh', tanque: '55 L', atras: 'multilink', frenosAtras: 'disco' },
    medidas: { largo: 4.645, ancho: 1.84, alto: 1.695, ejes: 2.705, voladizo: .93, llanta: .37, rin: 18, ancholl: .235 },
    forma: 'suv',
  },
  {
    id: 'qashqai', nombre: 'Qashqai e-POWER', tipo: 'SUV de 5 puestos', titulo: /qashqai/i,
    alias: ['qashqai', 'qasqai', 'cascai', 'kashkai', 'qashkai'], consulta: 'Qashqai',
    showroom: `${SHOWROOM}QASHQAI%20e-POWER`, pagina: `${PAGINA}qashqai-e-power.html`, catalogo: `${CATALOGO}nissan/Brochure_Nueva_Nissan_Qashqai_e_Power_Colombia.pdf`,
    lema: 'Se siente como un eléctrico y no se enchufa: un motor a gasolina carga la batería.',
    destacados: [['188 hp', 'Potencia'], ['311 Nm', 'Torque'], ['Eléctrico', 'Impulso'], ['5', 'Puestos']],
    versiones: ['Advance Plus', 'Exclusive'],
    ficha: [
      ['Motor', [['Impulso', '1 motor eléctrico adelante'], ['Potencia', '188 hp'], ['Torque', '311 Nm'], ['Motor a gasolina', '1.5 L turbo (1.497 cc), solo genera electricidad'], ['Batería', 'Iones de litio']]],
      ['Manejo', [['Tracción', 'Delantera (2WD)'], ['Dirección', 'Asistida electrónicamente'], ['Suspensión', 'Adelante McPherson, atrás Multi-Link'], ['Frenos', 'Discos ventilados en las 4 ruedas'], ['Modos', 'Normal, Eco, Sport, Braking y EV, con e-PEDAL Step']]],
      ['Tamaño', [['Largo', '4.425 mm'], ['Ancho sin espejos', '1.835 mm'], ['Alto', '1.625 mm'], ['Entre ejes', '2.665 mm'], ['Puestos', '5'], ['Llantas', '235/55 R18 (Exclusive: 235/50 R19)']]],
    ],
    seguridad: {
      todas: ['Bolsas de aire frontales, laterales y de cortina', ...SEGURIDAD_BASE, 'Freno de emergencia inteligente (IEB), también en reversa', 'Alerta de colisión frontal (FCW)', 'Alerta e intervención de punto ciego (BSW y BSI)', 'Alerta y asistencia de carril (LDW y LDP)', 'Alerta de tráfico cruzado (RCTA)', 'Alerta de atención al conductor (DAA)', 'Cámaras de visión periférica 3D'],
      segun: [],
    },
    mecanica: { epower: true, cilindrada: '1.5 L turbo', potencia: '188 hp y 311 Nm', atras: 'multilink', frenosAtras: 'disco' },
    medidas: { largo: 4.425, ancho: 1.835, alto: 1.625, ejes: 2.665, voladizo: .89, llanta: .358, rin: 19, ancholl: .235 },
    forma: 'suvCompacta',
  },
  {
    id: 'pathfinder', nombre: 'Pathfinder', tipo: 'SUV de 8 puestos', titulo: /pathfinder/i,
    alias: ['pathfinder', 'patfinder', 'path finder'], consulta: 'Pathfinder',
    showroom: `${SHOWROOM}pathfinder`, pagina: `${PAGINA}pathfinder.html`, catalogo: `${CATALOGO}nissan/catalogo-nissan-pathfinder.pdf`,
    lema: 'Motor V6 con tracción en las cuatro ruedas y espacio para ocho personas.',
    destacados: [['270 hp', 'Potencia'], ['340 Nm', 'Torque'], ['4WD', 'Tracción'], ['8', 'Puestos']],
    versiones: ['Advance', 'Exclusive'],
    ficha: [
      ['Motor', [['Tipo', '3.5 L V6 de 24 válvulas, inyección directa'], ['Potencia', '270 hp a 6.400 rpm'], ['Torque', '340 Nm a 4.800 rpm'], ['Caja', 'Automática de 9 velocidades, con levas en el timón']]],
      ['Manejo', [['Tracción', '4WD'], ['Dirección', 'Asistencia electrohidráulica'], ['Suspensión', 'Independiente: adelante McPherson, atrás Multi-Link'], ['Frenos', 'Discos ventilados en las 4 ruedas'], ['Modos', 'Normal, Eco, Sport, Remolque, Arena y Barro']]],
      ['Tamaño', [['Largo', '5.004 mm'], ['Ancho', '1.978 mm'], ['Alto', '1.800 mm'], ['Entre ejes', '2.900 mm'], ['Puestos', '8'], ['Tanque', '70 L (18,5 gal)'], ['Llantas', '255/50 R20']]],
    ],
    seguridad: {
      todas: ['Bolsas de aire frontales, laterales y de cortina', 'Bolsa de aire de rodilla para el conductor', ...SEGURIDAD_BASE, 'Freno de emergencia inteligente con detección de peatones (IEB)', 'Alerta de colisión frontal (FCW)', 'Alerta de punto ciego (BSW)', 'Alerta y asistencia de carril (LDW y LDP)', 'Alerta de tráfico cruzado (RCTA)', 'Control de estabilidad del tráiler'],
      segun: ['Intervención de punto ciego (BSI), en Exclusive', 'Asistente de mantenimiento en carril (LKA), en Exclusive'],
    },
    mecanica: { motor: 'v6', cilindrada: '3.5 L V6', potencia: '270 hp y 340 Nm', caja: 'automática de 9 velocidades', cajaTipo: 'auto', traccion: '4wd', tanque: '70 L', atras: 'multilink', frenosAtras: 'disco', rodilla: true, direccion: 'electrohidráulica' },
    medidas: { largo: 5.004, ancho: 1.978, alto: 1.8, ejes: 2.9, voladizo: .98, llanta: .381, rin: 20, ancholl: .255 },
    forma: 'suvGrande',
  },
  {
    id: 'kait', nombre: 'Kait', tipo: 'SUV compacta de 5 puestos', titulo: /kait/i,
    alias: ['kait', 'cait', 'kaid'], consulta: 'Kait',
    showroom: `${SHOWROOM}kait`, pagina: `${PAGINA}kait.html`, catalogo: `${CATALOGO}nissan/brochure_nissan_kait_colombia.pdf`,
    lema: 'SUV compacta de 1.6 litros con caja automática y buen baúl para la ciudad y los viajes.',
    destacados: [['122 hp', 'Potencia'], ['155 Nm', 'Torque'], ['432 L', 'Baúl'], ['5', 'Puestos']],
    versiones: ['Sense', 'Advance', 'Exclusive'],
    ficha: [
      ['Motor', [['Tipo', '1.6 L de 4 cilindros a gasolina'], ['Potencia', '122 hp a 6.400 rpm'], ['Torque', '155 Nm a 4.000 rpm'], ['Caja', 'Automática Xtronic CVT']]],
      ['Manejo', [['Tracción', 'Delantera'], ['Dirección', 'Asistida eléctricamente'], ['Suspensión', 'Adelante independiente, atrás barra de torsión'], ['Frenos', 'Discos adelante y tambor atrás']]],
      ['Tamaño', [['Largo', '4.304 mm'], ['Ancho', '1.760 mm'], ['Alto', '1.611 mm'], ['Entre ejes', '2.620 mm'], ['Puestos', '5'], ['Baúl', '432 L'], ['Tanque', '41 L'], ['Llantas', '205/55 R17 (Sense: 205/60 R16)']]],
    ],
    seguridad: {
      todas: ['Bolsas de aire frontales, laterales y de cortina', ...SEGURIDAD_BASE, 'Sensores de parqueo traseros'],
      segun: ['Freno de emergencia con detección de peatones, alerta de colisión y asistencias de carril: Advance y Exclusive (opcional en Sense)', 'Alerta de punto ciego, tráfico cruzado y cámaras de visión periférica: Exclusive'],
    },
    mecanica: { cilindrada: '1.6 L de 4 cilindros', potencia: '122 hp y 155 Nm', caja: 'automática Xtronic CVT', cajaTipo: 'cvt', traccion: 'delantera', tanque: '41 L', atras: 'torsion', frenosAtras: 'tambor' },
    medidas: { largo: 4.304, ancho: 1.76, alto: 1.611, ejes: 2.62, voladizo: .84, llanta: .329, rin: 17, ancholl: .205 },
    forma: 'suvCompacta',
  },
  {
    id: 'kicks', nombre: 'Kicks', tipo: 'SUV compacta de 5 puestos', titulo: /kicks/i,
    alias: ['kicks', 'kick', 'kiks'], consulta: 'Kicks',
    showroom: `${SHOWROOM}kicks`, pagina: `${PAGINA}kicks.html`, catalogo: `${CATALOGO}nissan/Brochure_Nuevo_Nissan_Kicks_Colombia.pdf`,
    lema: 'SUV compacta de 2.0 litros, con caja automática CVT y baúl de 470 litros.',
    destacados: [['139 hp', 'Potencia'], ['190 Nm', 'Torque'], ['470 L', 'Baúl'], ['5', 'Puestos']],
    versiones: ['Sense', 'Advance', 'Exclusive'],
    ficha: [
      ['Motor', [['Tipo', '2.0 L a gasolina'], ['Potencia', '139 hp a 6.000 rpm'], ['Torque', '190 Nm a 4.000 rpm'], ['Caja', 'Automática CVT']]],
      ['Manejo', [['Tracción', 'Delantera'], ['Dirección', 'Asistida eléctricamente'], ['Suspensión', 'Adelante McPherson, atrás barra de torsión'], ['Frenos', 'Discos en las 4 ruedas'], ['Modos', 'Normal, Eco y Sport']]],
      ['Tamaño', [['Largo', '4.365 mm'], ['Ancho con espejos', '2.090 mm'], ['Alto', '1.620 mm'], ['Entre ejes', '2.655 mm'], ['Altura al piso', '21,3 cm'], ['Puestos', '5'], ['Baúl', '470 L'], ['Tanque', '45 L'], ['Rines', '17" (Exclusive: 19")']]],
    ],
    seguridad: {
      todas: ['Bolsas de aire frontales, laterales y de cortina', ...SEGURIDAD_BASE, 'Freno de emergencia con detección de peatones', 'Alerta de colisión frontal (FCW)', 'Alerta y asistencia de carril (LDW y LDP)', 'Alerta de atención al conductor (DAA)', 'Control crucero inteligente (ICC)'],
      segun: ['Sensores de parqueo traseros y cámaras de visión periférica: Exclusive'],
    },
    mecanica: { cilindrada: '2.0 L', potencia: '139 hp y 190 Nm', caja: 'automática CVT', cajaTipo: 'cvt', traccion: 'delantera', tanque: '45 L', atras: 'torsion', frenosAtras: 'disco' },
    medidas: { largo: 4.365, ancho: 1.8, alto: 1.62, ejes: 2.655, voladizo: .86, llanta: .343, rin: 19, ancholl: .225 },
    forma: 'suvCompacta',
  },
  {
    id: 'versa', nombre: 'Versa', tipo: 'Sedán de 5 puestos', titulo: /versa/i,
    alias: ['versa', 'bersa'], consulta: 'Versa',
    showroom: `${SHOWROOM}versa`, pagina: `${PAGINA}versa.html`, catalogo: `${CATALOGO}nissan/Brochure_Nissan_Nuevo_Versa_Colombia.pdf`,
    lema: 'Sedán de 1.6 litros, con caja mecánica o automática y baúl de hasta 482 litros.',
    destacados: [['122 hp', 'Potencia'], ['155 Nm', 'Torque'], ['Hasta 482 L', 'Baúl'], ['5', 'Puestos']],
    versiones: ['Sense (mecánica o CVT)', 'Advance (mecánica o CVT)', 'Exclusive (CVT)'],
    ficha: [
      ['Motor', [['Tipo', '1.6 L de 4 cilindros y 16 válvulas'], ['Potencia', '122 hp a 6.300 rpm'], ['Torque', '155 Nm a 4.000 rpm'], ['Caja', 'Mecánica de 5 velocidades o automática CVT']]],
      ['Manejo', [['Tracción', 'Delantera'], ['Dirección', 'Asistida eléctricamente'], ['Suspensión', 'Adelante McPherson, atrás eje semirrígido'], ['Frenos', 'Discos adelante y tambor atrás']]],
      ['Tamaño', [['Largo', '4.495 mm'], ['Ancho', '1.740 mm'], ['Alto', '1.465 mm (Exclusive: 1.475 mm)'], ['Entre ejes', '2.620 mm'], ['Puestos', '5'], ['Baúl', '466 L en Sense, 482 L en Advance y Exclusive'], ['Tanque', '41 L (11 gal)'], ['Llantas', '195/65 R15, 205/55 R16 o 205/50 R17, según versión']]],
    ],
    seguridad: {
      todas: ['6 bolsas de aire: frontales, laterales y de cortina', ...SEGURIDAD_BASE, 'Freno de emergencia con detección de peatones', 'Alerta de colisión frontal', 'Sensores de parqueo traseros'],
      segun: ['Cámaras de visión periférica: Advance y Exclusive', 'Punto ciego, carril, tráfico cruzado y alerta al conductor: Exclusive'],
    },
    mecanica: { cilindrada: '1.6 L de 4 cilindros', potencia: '122 hp y 155 Nm', caja: 'mecánica de 5 velocidades o automática CVT, según la versión', cajaTipo: 'cvt', traccion: 'delantera', tanque: '41 L', atras: 'torsion', frenosAtras: 'tambor' },
    medidas: { largo: 4.495, ancho: 1.74, alto: 1.475, ejes: 2.62, voladizo: .86, llanta: .318, rin: 17, ancholl: .205 },
    forma: 'sedan',
  },
  {
    id: 'frontier', nombre: 'Frontier', tipo: 'Pickup doble cabina', titulo: /frontier/i,
    alias: ['frontier', 'frontie', 'np300'], consulta: 'Frontier',
    showroom: `${SHOWROOM}frontier-gasolina`, pagina: `${PAGINA}frontier-gasolina.html`, catalogo: `${CATALOGO}nissan/catalogo-nissan-frontier-gasolina-y-diesel.pdf`,
    lema: 'Pickup de trabajo y aventura, con chasis en escalera, en 4x2 o 4x4 con bajo.',
    nota: 'Estos datos son de la Frontier a gasolina, la que aparece hoy en la página de Nissan Colombia.',
    destacados: [['Hasta 162 hp', 'Potencia'], ['Hasta 238 Nm', 'Torque'], ['4x2 o 4x4', 'Tracción'], ['80 L', 'Tanque']],
    versiones: ['SE 4x2', 'Sabanera 4x2', 'Pro-S 4x2', 'LE 4x4', 'Pro-4X 4x4'],
    ficha: [
      ['Motor', [['Tipo', '2.5 L de 4 cilindros y 16 válvulas, a gasolina'], ['4x2 (SE, Sabanera, Pro-S)', '158 hp y 233 Nm'], ['4x4 (LE, Pro-4X)', '162 hp y 238 Nm'], ['Caja 4x2', 'Mecánica de 6 velocidades'], ['Caja 4x4', 'Automática de 7 velocidades']]],
      ['Manejo', [['Tracción', 'Trasera 4x2, o 4x4 "Shift on the fly" con bajo'], ['Dirección', 'Asistida hidráulicamente'], ['Suspensión', 'Adelante doble horquilla, atrás Multi-Link con eje rígido'], ['Frenos', 'Discos ventilados adelante y tambor atrás'], ['Bloqueo de diferencial trasero', 'En las 4x4']]],
      ['Tamaño', [['Largo', '5.255 mm'], ['Ancho', '1.877 mm'], ['Alto', '1.810 mm (4x4: 1.825 mm)'], ['Entre ejes', '3.150 mm'], ['Puestos', '5'], ['Tanque', '80 L'], ['Largo del platón', '1.517 mm'], ['Remolque (4x4)', '1.588 kg']]],
    ],
    seguridad: {
      todas: ['Bolsas de aire frontales, laterales y de cortina', ...SEGURIDAD_BASE, 'Freno de emergencia inteligente (IEB)', 'Alerta de colisión frontal (FCW)', 'Alerta de atención al conductor (DAA)'],
      segun: ['Control de descenso en pendientes (HDC): LE y Pro-4X', 'Carril, punto ciego, tráfico cruzado y cámaras de visión periférica: Pro-4X'],
    },
    mecanica: { longitudinal: true, cilindrada: '2.5 L de 4 cilindros', potencia: '158 hp (4x2) o 162 hp (4x4)', caja: 'mecánica de 6 velocidades en las 4x2 y automática de 7 en las 4x4', cajaTipo: 'long', traccion: '4x4', tanque: '80 L', atras: 'rigido', frenosAtras: 'tambor', direccion: 'hidráulica' },
    medidas: { largo: 5.255, ancho: 1.85, alto: 1.825, ejes: 3.15, voladizo: .9, llanta: .381, rin: 17, ancholl: .255 },
    forma: 'pickup',
  },
];

export const carroDe = (id) => CARROS.find((c) => c.id === id) || null;

/** Carros que se mencionan en una búsqueda ("garantía x-trail" → X-Trail). */
export function carrosEn(consulta) {
  const q = norm(consulta).replace(/[^a-z0-9]+/g, ' ').trim();
  if (q.length < 3) return [];
  return CARROS.filter((c) => c.alias.some((a) => ` ${q} `.includes(` ${a} `) || a.startsWith(q)));
}

// --- Forma ---------------------------------------------------------------------------------
/** Curva suave que pasa por los puntos sin pasarse de largo (Hermite monótona). */
export function curva(p) {
  const n = p.length;
  const d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  for (let i = 0; i < n; i++) {
    if (i === 0) m.push(d[0]);
    else if (i === n - 1) m.push(d[n - 2]);
    else m.push(d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  }
  return (x) => {
    if (x <= p[0][0]) return p[0][1];
    if (x >= p[n - 1][0]) return p[n - 1][1];
    let i = 0;
    while (x > p[i + 1][0]) i++;
    const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * p[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}

/** Forma lista para dibujar: las alturas se ajustan al alto real de ese carro. */
export function formaDe(carro) {
  const f = FORMAS[carro.forma];
  const k = (carro.medidas.alto - 0.01) / Math.max(...f.techo.map((x) => x[1]));
  const alzar = (p) => p.map(([x, y]) => [x, y * k]);
  return { ...f, puntos: f, techo: curva(alzar(f.techo)), cintura: curva(alzar(f.cintura)), piso: curva(alzar(f.piso)), ancho: curva(f.ancho) };
}

/** Silueta de lado (SVG) para las tarjetas. */
export function silueta(carro) {
  const { largo, alto, ejes, voladizo, llanta } = carro.medidas;
  const f = formaDe(carro);
  const u = 100; // 1 metro = 100
  const X = (x) => (x * largo * u).toFixed(1), Y = (y) => ((alto - y) * u + 4).toFixed(1);
  const N = 90, arriba = [], abajo = [];
  for (let i = 0; i <= N; i++) { const x = i / N; arriba.push(`${X(x)} ${Y(f.techo(x))}`); }
  const arco = llanta * 1.14;
  for (let i = 160; i >= 0; i--) {
    const x = i / 160, m = x * largo;
    let y = f.piso(x);
    for (const eje of [voladizo, voladizo + ejes]) { const d = Math.abs(m - eje); if (d < arco) y = Math.max(y, llanta + Math.sqrt(arco * arco - d * d)); }
    abajo.push(`${X(x)} ${Y(y)}`);
  }
  const vidrio = f.ventanas.map(([a, b, c, d]) => {
    const p = (x, t) => { const y0 = f.cintura(x) + .03; return `${X(x)} ${Y(y0 + (f.techo(x) - .09 - y0) * t)}`; };
    return `M${p(a, .05)}L${p(b, 1)}L${p((b + c) / 2, 1)}L${p(c, 1)}L${p(d, .05)}Z`;
  }).join('');
  const rueda = (x) => `<circle cx="${(x * u).toFixed(1)}" cy="${Y(llanta)}" r="${(llanta * u).toFixed(1)}" class="sil-llanta"/><circle cx="${(x * u).toFixed(1)}" cy="${Y(llanta)}" r="${(llanta * u * .62).toFixed(1)}" class="sil-rin"/>`;
  return `<svg class="silueta" viewBox="-4 0 ${(largo * u + 8).toFixed(0)} ${(alto * u + 8).toFixed(0)}" aria-hidden="true">
    <path class="sil-cuerpo" d="M${arriba.join('L')}L${abajo.join('L')}Z"/><path class="sil-vidrio" d="${vidrio}"/>
    ${rueda(voladizo)}${rueda(voladizo + ejes)}</svg>`;
}

// --- Partes mecánicas ------------------------------------------------------------------------
/**
 * Lista ordenada de partes de un carro: { id, n, sistema, nombre, dato, texto }.
 * `id` es también el nombre de la pieza en js/modelo3d.js.
 */
export function partesDe(carro) {
  const m = carro.mecanica;
  const p = [];
  const poner = (sistema, id, nombre, dato, texto) => p.push({ id, sistema, nombre, dato, texto, n: p.length + 1 });

  if (m.epower) {
    poner('motor', 'motor', 'Motor a gasolina', m.cilindrada, 'No mueve las ruedas. Su trabajo es girar el generador para producir electricidad, por eso puede funcionar en un ritmo cómodo.');
    poner('motor', 'tanque', 'Tanque de gasolina', m.tanque || '', 'Es lo único que se llena: en la estación, como en cualquier carro. No hay que buscar dónde cargarlo.');
    poner('motor', 'escape', 'Escape', '', 'Saca los gases del motor a gasolina y baja el ruido. Solo trabaja cuando ese motor está encendido.');
    poner('electrico', 'generador', 'Generador', '', 'Convierte el giro del motor a gasolina en electricidad.');
    poner('electrico', 'inversor', 'Inversor', '', 'Es el que reparte la energía: decide cuánta va a las ruedas y cuánta se guarda en la batería.');
    poner('electrico', 'bateria', 'Batería de litio', m.bateria || '', 'Guarda energía y la entrega de inmediato al acelerar. También recibe la que se recupera al frenar. No se enchufa.');
    poner('electrico', 'electrico', m.motorAtras ? 'Motor eléctrico delantero' : 'Motor eléctrico', m.motorAtras ? '' : m.potencia, `${m.motorAtras ? 'Mueve las ruedas de adelante' : 'Es el que mueve las ruedas'}. Responde apenas pisas el acelerador, sin cambios de marcha.`);
    if (m.motorAtras) poner('electrico', 'electrico2', 'Motor eléctrico trasero', m.potencia, 'Mueve las ruedas de atrás. Con los dos motores, el carro reparte la fuerza entre las cuatro ruedas.');
    poner('traccion', 'ejes', m.motorAtras ? 'Tracción e-4ORCE' : 'Tracción delantera', m.motorAtras ? 'En las 4 ruedas' : '2WD', m.motorAtras
      ? 'Ajusta la fuerza y el freno de cada rueda. Ayuda en piso mojado o destapado y hace que el carro cabecee menos.'
      : 'Los semiejes llevan la fuerza del motor eléctrico a las ruedas de adelante.');
  } else {
    poner('motor', 'motor', 'Motor a gasolina', `${m.cilindrada} · ${m.potencia}`, m.motor === 'v6'
      ? 'Seis cilindros en V: entrega fuerza suave y de sobra para ir lleno, subir o remolcar.'
      : 'Quema la gasolina y convierte esa fuerza en giro. Es lo que mueve todo lo demás.');
    poner('motor', 'radiador', 'Radiador', '', 'Mantiene el motor a buena temperatura con el aire que entra por la parrilla.');
    poner('motor', 'tanque', 'Tanque de gasolina', m.tanque || '', 'Guarda el combustible lejos del motor y entre los ejes, una zona protegida.');
    poner('motor', 'escape', 'Escape', '', 'Limpia los gases en el catalizador, los saca por detrás y baja el ruido.');
    poner('traccion', 'caja', 'Caja de cambios', m.caja, m.cajaTipo === 'cvt'
      ? `La CVT no tiene cambios fijos: ajusta la relación todo el tiempo, así que no se sienten jalones.${carro.id === 'versa' ? ' En la mecánica, los cambios los haces tú.' : ''}`
      : m.cajaTipo === 'auto' ? 'Tiene marchas para arrancar con fuerza y marchas largas para ir relajado en carretera.'
        : 'Adapta la fuerza del motor: marchas cortas para carga y subidas, largas para carretera.');
    if (m.traccion === 'delantera') poner('traccion', 'ejes', 'Tracción delantera', '', 'Dos semiejes llevan la fuerza de la caja a las ruedas de adelante. Es un sistema sencillo y liviano.');
    else {
      poner('traccion', 'cardan', m.traccion === '4x4' ? 'Cardán y caja de transferencia' : 'Cardán', m.traccion === '4x4' ? '4x2 o 4x4 con bajo, según la versión' : '4WD', m.traccion === '4x4'
        ? 'Llevan la fuerza al eje de atrás. En las 4x4, la caja de transferencia también la manda adelante y tiene bajo para terreno difícil.'
        : 'Es el eje largo que lleva la fuerza de adelante hacia las ruedas de atrás.');
      poner('traccion', 'ejes', 'Diferenciales y ejes', m.traccion === '4x4' ? 'Bloqueo trasero en las 4x4' : '', 'Reparten la fuerza a cada rueda y dejan que giren a distinta velocidad en las curvas.');
    }
  }

  if (m.atras === 'rigido') poner('suspension', 'chasis', 'Chasis en escalera', '', 'Dos vigas de acero de punta a punta. Soportan la carga, el remolque y el trabajo pesado.');
  poner('suspension', 'suspdel', 'Suspensión delantera', m.atras === 'rigido' ? 'Doble horquilla' : carro.id === 'kait' ? 'Independiente' : 'Independiente McPherson', 'Cada rueda sube y baja por su cuenta, así un hueco de un lado casi no se siente en el otro.');
  poner('suspension', 'susptras', 'Suspensión trasera', { multilink: 'Multi-Link', torsion: carro.id === 'versa' ? 'Eje semirrígido' : 'Barra de torsión', rigido: 'Multi-Link con eje rígido' }[m.atras], {
    multilink: 'Varios brazos sujetan cada rueda por separado: más comodidad atrás y mejor agarre en curva.',
    torsion: 'Una viga une las dos ruedas y se tuerce lo justo. Es resistente, ocupa poco y deja más espacio para el baúl.',
    rigido: 'Un eje fuerte con resortes en vez de ballestas: aguanta carga y va más cómoda cuando está vacía.',
  }[m.atras]);
  poner('suspension', 'direccion', 'Dirección', m.direccion ? `Asistencia ${m.direccion}` : 'Asistida eléctricamente', `Pasa el giro del timón a las ruedas. La asistencia hace que sea ${m.direccion ? 'liviano al maniobrar' : 'liviano al parquear y más firme en carretera'}.`);

  const tambor = m.frenosAtras === 'tambor';
  poner('frenos', 'frenos', 'Frenos', tambor ? 'Disco adelante, tambor atrás' : 'Disco en las 4 ruedas', `ABS para que las ruedas no se bloqueen, EBD para repartir la frenada y BA para ayudar en una emergencia.${m.epower ? ' Además, al soltar el acelerador el motor eléctrico frena y recarga la batería.' : ''}`);
  poner('frenos', 'llantas', 'Llantas y rines', '', 'Son el único contacto con la vía. El sistema TPMS avisa si una pierde presión.');

  poner('seguridad', 'airbags', 'Bolsas de aire', m.rodilla ? 'Frontales, laterales, de cortina y de rodilla' : 'Frontales, laterales y de cortina', 'Las frontales protegen cabeza y pecho, las laterales el torso y las de cortina la cabeza junto a las ventanas.');
  poner('seguridad', 'sensores', 'Asistencias de manejo', 'Según la versión', 'Cámaras y sensores vigilan alrededor: avisan de un posible choque y pueden frenar si no alcanzas a reaccionar.');
  return p;
}

/** Cómo se mueve el carro, paso a paso: { pieza, texto }. */
export function pasosDe(carro) {
  const m = carro.mecanica;
  if (m.epower) {
    return [
      { pieza: 'motor', texto: 'El motor a gasolina enciende cuando hace falta energía.' },
      { pieza: 'generador', texto: 'Gira el generador, que produce electricidad.' },
      { pieza: 'inversor', texto: 'El inversor reparte esa electricidad.' },
      { pieza: 'bateria', texto: 'Lo que sobra se guarda en la batería.' },
      { pieza: 'electrico', texto: m.motorAtras ? 'Los motores eléctricos mueven las cuatro ruedas.' : 'El motor eléctrico mueve las ruedas de adelante.' },
      { pieza: 'frenos', texto: 'Al soltar el acelerador, parte de la energía vuelve a la batería.' },
    ];
  }
  return [
    { pieza: 'tanque', texto: 'La gasolina sale del tanque hacia el motor.' },
    { pieza: 'motor', texto: 'El motor la quema y produce la fuerza.' },
    { pieza: 'caja', texto: 'La caja la adapta: más fuerza o más velocidad.' },
    ...(m.traccion === 'delantera' ? [] : [{ pieza: 'cardan', texto: 'El cardán lleva la fuerza hacia atrás.' }]),
    { pieza: 'ejes', texto: m.traccion === 'delantera' ? 'Los semiejes la llevan a las ruedas de adelante.' : m.traccion === '4x4' ? 'Los diferenciales la reparten: 2 ruedas en las 4x2, las 4 en las 4x4.' : 'Los diferenciales la reparten a las cuatro ruedas.' },
    { pieza: 'llantas', texto: 'Las llantas agarran la vía y el carro avanza.' },
  ];
}
