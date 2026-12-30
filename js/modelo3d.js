// =============================================================================
// modelo3d.js — Modelo 3D "de rayos X" de un carro: carrocería transparente con las
// medidas reales y las piezas mecánicas por colores. Es un dibujo propio e
// ilustrativo (no usa modelos de Nissan).
//
// Coordenadas en metros: x = de la trompa (0) a la cola, y = alto, z = ancho
// (z positivo = lado del conductor).
// =============================================================================

import * as T from './vendor/three.module.min.js';
import { SISTEMAS, formaDe, partesDe } from './carros.js';

const HEX = Object.fromEntries(SISTEMAS.map((s) => [s.id, s.hex]));
const V = (x, y, z) => new T.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const LADOS = [1, -1];

// --- Figuras básicas ---------------------------------------------------------------------
/** Caja con bordes redondeados. a = largo (x), h = alto (y), f = fondo (z). */
function geoCaja(a, h, f, r = .03) {
  r = Math.min(r, a / 2.01, h / 2.01, f / 2.01);
  const s = new T.Shape(), x = a / 2 - r, y = h / 2 - r, k = r * .55;
  const R = r - k;
  s.moveTo(-x - R, -y); s.lineTo(-x - R, y);
  s.absarc(-x, y, R, Math.PI, Math.PI / 2, true); s.lineTo(x, y + R);
  s.absarc(x, y, R, Math.PI / 2, 0, true); s.lineTo(x + R, -y);
  s.absarc(x, -y, R, 0, -Math.PI / 2, true); s.lineTo(-x, -y - R);
  s.absarc(-x, -y, R, -Math.PI / 2, -Math.PI, true);
  const g = new T.ExtrudeGeometry(s, { depth: f - 2 * k, bevelEnabled: true, bevelSize: k, bevelThickness: k, bevelSegments: 3, curveSegments: 5 });
  g.translate(0, 0, -(f - 2 * k) / 2);
  return g;
}
const entre = (g, a, b) => { // orienta una figura hecha sobre el eje Y entre dos puntos
  const d = b.clone().sub(a);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()));
  const c = a.clone().add(b).multiplyScalar(.5);
  return g.translate(c.x, c.y, c.z);
};
const geoBarra = (a, b, r, r2 = r) => entre(new T.CylinderGeometry(r2, r, a.distanceTo(b), 18), a, b);
const geoTubo = (puntos, r, n = 60) => new T.TubeGeometry(new T.CatmullRomCurve3(puntos, false, 'catmullrom', .25), n, r, 10);
function geoResorte(a, b, radio, vueltas = 6, grueso = .011) {
  const eje = b.clone().sub(a), h = eje.length(), pts = [];
  for (let i = 0; i <= vueltas * 14; i++) { const t = i / (vueltas * 14), g = t * vueltas * Math.PI * 2; pts.push(V(Math.cos(g) * radio, (t - .5) * h, Math.sin(g) * radio)); }
  return entre(new T.TubeGeometry(new T.CatmullRomCurve3(pts), vueltas * 18, grueso, 7), a, b);
}

// --- Carrocería ----------------------------------------------------------------------------
/** Superficie de la carrocería: punto(x, u, lado). u va de 0 (piso) a 9 (centro del techo). */
function superficie(carro) {
  const f = formaDe(carro), { largo, ancho } = carro.medidas;
  const seccion = (x) => {
    const q = Math.min(1, Math.max(0, x / largo));
    const y0 = f.piso(q), t = f.techo(q), c = Math.min(f.cintura(q), t - .02), w = f.ancho(q) * ancho / 2;
    const cab = suave(.06, .42, t - c), wr = w * lerp(.86, .74, cab), h = c - y0, k = t - c;
    return [[y0, 0], [y0, .70 * w], [y0 + .06 * h, .93 * w], [y0 + .40 * h, w], [y0 + .80 * h, .985 * w], [c, .955 * w],
      [c + .52 * k, lerp(.955 * w, wr, .5) + .012], [t - Math.min(.075, .42 * k), wr], [t - Math.min(.012, .1 * k), .70 * wr], [t, 0]];
  };
  const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  const punto = (x, u, lado = 1, sec = seccion(x)) => {
    const i = Math.min(8, Math.floor(u)), t = u - i, n = sec.length - 1;
    const p = (j) => (j < 0 ? [sec[0][0], -sec[1][1]] : j > n ? [sec[n][0], -sec[n - 1][1]] : sec[j]);
    const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    return V(x, cr(a[0], b[0], c[0], d[0], t), cr(a[1], b[1], c[1], d[1], t) * lado);
  };
  /** u donde el costado tiene la altura y (para dibujar sobre la superficie). */
  const uDe = (x, y) => { let a = 1, b = 8.9; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (punto(x, m).y < y) a = m; else b = m; } return (a + b) / 2; };
  return { f, seccion, punto, uDe, enLado: (x, y, lado) => punto(x, uDe(x, y), lado) };
}

function carroceria(carro, S) {
  const { largo, ancho, voladizo, ejes, llanta } = carro.medidas;
  const g = new T.Group();
  const xs = new Set();
  for (let i = 0; i <= 120; i++) xs.add(+(i / 120).toFixed(4));
  S.f.puntos.techo.forEach(([x]) => xs.add(x));
  if (carro.forma === 'pickup') for (let x = .585; x < .665; x += .003) xs.add(+x.toFixed(4));
  const X = [...xs].sort((a, b) => a - b), U = [];
  for (let u = 0; u <= 9.001; u += .25) U.push(u);
  const anillo = [...U.map((u) => [u, 1]), ...U.slice(1, -1).reverse().map((u) => [u, -1])];
  const pos = [], idx = [], n = anillo.length;
  X.forEach((q) => { const sec = S.seccion(q * largo); anillo.forEach(([u, l]) => { const p = S.punto(q * largo, u, l, sec); pos.push(p.x, p.y, p.z); }); });
  for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = a + n, d = b + n; idx.push(a, b, c, b, d, c); }
  for (const [i, sal] of [[0, -.035], [X.length - 1, .02]]) { // tapas de trompa y cola, un poco abombadas
    const q = X[i], centro = pos.length / 3; pos.push(q * largo + sal, (S.f.piso(q) + S.f.techo(q)) / 2, 0);
    for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; if (i === 0) idx.push(centro, b, a); else idx.push(centro, a, b); }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide,
    uniforms: { fuerza: { value: 1 }, ejesX: { value: new T.Vector2(voladizo, voladizo + ejes) }, ejeY: { value: llanta }, arco: { value: llanta * 1.15 }, zMin: { value: ancho * .29 } },
    vertexShader: 'varying vec3 n; varying vec3 v; varying vec3 p; void main(){ p=position; n=normalize(normalMatrix*normal); vec4 m=modelViewMatrix*vec4(position,1.); v=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',
    fragmentShader: `uniform float fuerza; uniform vec2 ejesX; uniform float ejeY; uniform float arco; uniform float zMin; varying vec3 n; varying vec3 v; varying vec3 p;
      void main(){
        if(abs(p.z)>zMin && min(distance(p.xy,vec2(ejesX.x,ejeY)),distance(p.xy,vec2(ejesX.y,ejeY)))<arco) discard;
        vec3 N=normalize(n); float c=abs(dot(N,normalize(v)));
        float borde=pow(1.-c,2.4); float luz=max(0.,N.y*(gl_FrontFacing?1.:-1.));
        vec3 col=mix(vec3(.36,.55,.85),vec3(.86,.94,1.),borde);
        gl_FragColor=vec4(col,(.035+.055*luz+.62*borde)*fuerza);
      }`,
  });
  const piel = new T.Mesh(geo, mat); piel.renderOrder = 10; g.add(piel);

  // Líneas: puertas, arcos, ventanas, luces
  const linea = new T.MeshBasicMaterial({ color: '#cfe2ff', transparent: true, opacity: .55, depthWrite: false });
  const vidrio = new T.MeshBasicMaterial({ color: '#9cc4ff', transparent: true, opacity: .10, depthWrite: false, side: T.DoubleSide });
  const faro = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85, depthWrite: false, side: T.DoubleSide });
  const stop = new T.MeshBasicMaterial({ color: '#ff4d5e', transparent: true, opacity: .8, depthWrite: false, side: T.DoubleSide });
  const poner = (geometria, material) => { const m = new T.Mesh(geometria, material); m.renderOrder = 11; g.add(m); return m; };
  const trazo = (pts, r = .0055, cerrada = false) => poner(new T.TubeGeometry(new T.CatmullRomCurve3(pts, cerrada, 'catmullrom', .1), pts.length * 3, r, 5, cerrada), linea);
  const M = (q) => q * largo;
  /** Parche de superficie entre dos curvas x(v), para vidrios y luces. */
  const parche = (xIni, xFin, u0, u1, lado, material, nx = 10, nv = 8) => {
    const ps = [], ix = [];
    for (let j = 0; j <= nv; j++) { const v = j / nv, a = xIni(v), b = xFin(v); for (let i = 0; i <= nx; i++) { const p = S.punto(M(lerp(a, b, i / nx)), lerp(u0, u1, v), lado); ps.push(p.x, p.y, p.z); } }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; ix.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(ps, 3)); q.setIndex(ix); return poner(q, material);
  };
  for (const l of LADOS) {
    for (const cx of [voladizo, voladizo + ejes]) {
      const arco = llanta * 1.15, pts = [];
      for (let i = 0; i <= 28; i++) { const a = lerp(-.32, Math.PI + .32, i / 28), x = cx + Math.cos(a) * arco, y = llanta + Math.sin(a) * arco; if (y > S.f.piso(x / largo) + .02) pts.push(S.enLado(x, y, l)); }
      trazo(pts, .008);
    }
    S.f.puertas.forEach((q) => { const pts = []; const xr = voladizo + ejes; for (let u = 2.1; u <= 5.01; u += .22) { const p = S.punto(M(q), u, l); if (Math.hypot(p.x - xr, p.y - llanta) > llanta * 1.17) pts.push(p); } if (pts.length > 3) trazo(pts, .004); });
    { const pts = []; for (let q = .09; q <= .93; q += .035) pts.push(S.punto(M(q), 4.45, l)); trazo(pts, .004); }
    { const pts = []; for (let x = voladizo + llanta * 1.2; x <= voladizo + ejes - llanta * 1.2; x += .12) pts.push(S.punto(x, 2, l)); trazo(pts, .005); }
    S.f.ventanas.forEach(([a, b, c, d]) => {
      const u0 = 5.18, u1 = 6.92, borde = [];
      const izq = (v) => lerp(a, b, v), der = (v) => lerp(d, c, v);
      parche(izq, der, u0, u1, l, vidrio);
      for (let i = 0; i <= 8; i++) borde.push(S.punto(M(izq(i / 8)), lerp(u0, u1, i / 8), l));
      for (let i = 1; i <= 8; i++) borde.push(S.punto(M(lerp(b, c, i / 8)), u1, l));
      for (let i = 7; i >= 0; i--) borde.push(S.punto(M(der(i / 8)), lerp(u0, u1, i / 8), l));
      for (let i = 7; i >= 1; i--) borde.push(S.punto(M(lerp(a, d, i / 8)), u0, l));
      trazo(borde, .005, true);
    });
    parche((v) => lerp(.006, .012, v), (v) => lerp(.055, .092, v), 4.45, 4.95, l, faro);
    if (carro.forma === 'pickup') parche(() => .984, () => .998, 3.4, 5, l, stop);
    else parche((v) => lerp(.945, .925, v), () => .994, 4.4, 4.95, l, stop);
    if (carro.forma.startsWith('suv')) { const pts = []; for (let q = .43; q <= .86; q += .03) { const p = S.punto(M(q), 7.25, l); p.y += .035; pts.push(p); } trazo(pts, .009); }
    { const pts = []; for (let q = .05; q <= S.f.parabrisas[0] - .01; q += .02) pts.push(S.punto(M(q), 7.2, l)); trazo(pts, .004); }
    // Espejo
    const e = S.punto(M(S.f.ventanas[0][0] + .025), 5.35, l);
    const esp = new T.Mesh(geoCaja(.13, .13, .2, .05), vidrio.clone()); esp.material.opacity = .4; esp.position.set(e.x, e.y + .05, e.z + l * .1); esp.renderOrder = 11; g.add(esp);
  }
  // Parabrisas y vidrio de atrás
  for (const par of [S.f.parabrisas, S.f.trasero].filter(Boolean)) {
    const pts = [], [a, b] = par, mitad = (l) => { for (let i = 0; i <= 8; i++) { const q = lerp(a, b, l > 0 ? i / 8 : 1 - i / 8); pts.push(S.punto(M(q), 7.05, l)); } };
    mitad(1); for (let u = 7.5; u <= 9; u += .5) pts.push(S.punto(M(b), u, 1)); for (let u = 8.5; u >= 7.4; u -= .5) pts.push(S.punto(M(b), u, -1));
    mitad(-1); for (let u = 7.5; u <= 9; u += .5) pts.push(S.punto(M(a), u, -1)); for (let u = 8.5; u >= 7.4; u -= .5) pts.push(S.punto(M(a), u, 1));
    trazo(pts, .005, true);
  }
  // Parrilla: líneas que siguen la curva de la trompa
  const xDe = (z) => { let q = 0; while (q < .1 && S.f.ancho(q) * ancho / 2 * .96 < Math.abs(z)) q += .002; return M(q) - .02 * (1 - Math.min(1, Math.abs(z) / (ancho * .3))); };
  const alto0 = S.f.piso(0), altoT = S.f.techo(.012);
  for (const [t, w] of [[.12, .33], [.34, .30], [.50, .32], [.66, .35], [.82, .37]]) { const pts = []; for (let i = -8; i <= 8; i++) { const z = (i / 8) * ancho * w; pts.push(V(xDe(z), lerp(alto0, altoT, t), z)); } trazo(pts, .005); }
  if (S.f.platon) { // borde del platón
    const [a, b] = S.f.platon, y = .035;
    for (const u of [7.3, 6.4]) { const pts = []; for (let i = 0; i <= 12; i++) pts.push(S.punto(M(lerp(a, b, i / 12)), u, 1)); for (let i = 12; i >= 0; i--) pts.push(S.punto(M(lerp(a, b, i / 12)), u, -1)); pts.forEach((p) => { p.y += y - .03; }); trazo(pts, .006, true); }
  }
  return { grupo: g, materiales: [linea, vidrio, faro, stop], piel: mat };
}

// --- Piezas mecánicas -----------------------------------------------------------------------
function piezas(carro, S) {
  const { largo, ancho, ejes, voladizo: xf, llanta: R, rin, ancholl, alto } = carro.medidas;
  const m = carro.mecanica, xr = xf + ejes, zr = ancho / 2 - ancholl / 2 - .015; // centro de la llanta
  const k = alto / 1.69; // altura del habitáculo
  const P = {}, giran = [];
  const sistemaDe = Object.fromEntries(partesDe(carro).map((p) => [p.id, p.sistema]));
  const pieza = (id, ancla) => {
    const base = new T.Color(HEX[sistemaDe[id]]);
    const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .42, metalness: .25, transparent: true, ...o });
    const mats = {
      color: mat(base), claro: mat(base.clone().lerp(new T.Color('#ffffff'), .5)), oscuro: mat(base.clone().multiplyScalar(.36), { roughness: .6 }),
      metal: mat(base.clone().lerp(new T.Color('#aab4c4'), .72), { metalness: .55, roughness: .35 }), cable: mat('#ff8a3d', { roughness: .6 }), caucho: mat('#3b3f49', { roughness: .85, metalness: 0 }),
    };
    const g = new T.Group(); g.userData.id = id;
    P[id] = { id, grupo: g, mats, ancla, sistema: sistemaDe[id] };
    const add = (geo, cual = 'color', x = 0, y = 0, z = 0, padre = g) => { const o = new T.Mesh(geo, mats[cual]); o.position.set(x, y, z); padre.add(o); return o; };
    add.grupo = g; return add;
  };
  const cilZ = (r, l, r2 = r, seg = 28) => new T.CylinderGeometry(r2, r, l, seg).rotateX(Math.PI / 2);
  const cilX = (r, l, r2 = r, seg = 28) => new T.CylinderGeometry(r2, r, l, seg).rotateZ(Math.PI / 2);

  // Motor a gasolina
  const my = m.longitudinal ? R + .40 : R + .30;
  if (m.longitudinal) {
    const x = xf + .12, a = pieza('motor', V(x, my + .28, 0));
    a(geoCaja(.62, .34, .32, .04), 'color', x, my - .02, 0); a(geoCaja(.60, .12, .26, .04), 'claro', x, my + .2, 0); a(geoCaja(.58, .13, .26, .03), 'oscuro', x, my - .24, 0);
    for (let i = 0; i < 4; i++) a(new T.CylinderGeometry(.035, .035, .06, 16), 'oscuro', x - .21 + i * .14, my + .275, 0);
    a(cilX(.11, .04), 'metal', x - .34, my - .10, 0); a(cilX(.07, .04), 'metal', x - .34, my + .08, .08); a(cilX(.05, .05), 'metal', x - .34, my + .05, -.1);
    for (let i = 0; i < 4; i++) a(geoTubo([V(x - .21 + i * .14, my + .1, .15), V(x - .21 + i * .14, my + .13, .26), V(x - .1 + i * .06, my + .02, .32)], .022, 14), 'metal');
  } else if (m.motor === 'v6') {
    const x = xf - .06, z = -.2, a = pieza('motor', V(x, my + .32, z));
    a(geoCaja(.34, .30, .56, .05), 'color', x, my - .1, z); a(geoCaja(.30, .12, .5, .03), 'oscuro', x, my - .29, z);
    for (const s of LADOS) { const b = new T.Group(); b.position.set(x, my, z); b.rotation.z = -s * .52; a.grupo.add(b); a(geoCaja(.19, .26, .54, .04), 'color', 0, .15, 0, b); a(geoCaja(.17, .07, .5, .03), 'claro', 0, .30, 0, b); for (let i = 0; i < 3; i++) a(new T.CylinderGeometry(.03, .03, .05, 14), 'oscuro', 0, .345, -.16 + i * .16, b); }
    a(geoCaja(.2, .1, .4, .04), 'claro', x, my + .26, z); a(cilZ(.1, .04), 'metal', x, my - .12, z - .31); a(cilZ(.06, .04), 'metal', x + .1, my + .08, z - .31); a(cilZ(.06, .04), 'metal', x - .12, my + .06, z - .31);
  } else {
    const l = m.epower ? .42 : .5, x = xf - .1, z = m.epower ? -.3 : -.24, a = pieza('motor', V(x, my + .27, z));
    a(geoCaja(.32, .34, l, .04), 'color', x, my - .03, z); a(geoCaja(.25, .13, l - .02, .04), 'claro', x, my + .19, z); a(geoCaja(.26, .12, l - .05, .03), 'oscuro', x, my - .25, z);
    for (let i = 0; i < (m.epower ? 3 : 4); i++) a(new T.CylinderGeometry(.03, .03, .05, 16), 'oscuro', x, my + .27, z + (i - (m.epower ? 1 : 1.5)) * l / 4.3);
    a(cilZ(.1, .04), 'metal', x, my - .13, z - l / 2 - .03); a(cilZ(.055, .04), 'metal', x + .1, my + .06, z - l / 2 - .03); a(cilZ(.05, .04), 'metal', x - .1, my + .04, z - l / 2 - .03);
    for (let i = 0; i < (m.epower ? 3 : 4); i++) { const zi = z + (i - (m.epower ? 1 : 1.5)) * l / 4.3; a(geoTubo([V(x - .14, my + .1, zi), V(x - .25, my + .14, zi), V(x - .27, my, zi)], .02, 12), 'metal'); }
  }

  // Tanque
  if (m.longitudinal) { const x = xr - 1.0, a = pieza('tanque', V(x, .80, .30)); a(geoCaja(.95, .27, .34, .08), 'color', x, .62, .16); a(geoCaja(.06, .29, .36, .03), 'oscuro', x - .22, .62, .16); a(geoCaja(.06, .29, .36, .03), 'oscuro', x + .22, .62, .16); a(geoTubo([V(x + .35, .7, .3), V(x + .7, .85, .6), V(x + .85, 1.0, ancho / 2 - .1)], .025), 'metal'); }
  else { const x = xr - .52, a = pieza('tanque', V(x, .56, .22)); a(geoCaja(.46, .2, .98, .07), 'color', x, .42, 0); for (const z of [-.25, .25]) a(geoCaja(.48, .215, .05, .02), 'oscuro', x, .42, z); a(new T.CylinderGeometry(.07, .07, .03, 20), 'metal', x, .53, .1); a(geoTubo([V(x + .15, .46, -.4), V(x + .45, .72, -ancho / 2 + .22), V(x + .62, .86 * k, -ancho / 2 + .08)], .022), 'metal'); }

  // Escape
  { const y = m.longitudinal ? .50 : .27, z = m.longitudinal ? -.24 : -.1, a = pieza('escape', V(xf + 1.95, y + .03, z));
    const sal = largo - .1, x0 = m.longitudinal ? xf + .2 : xf - .02;
    a(geoTubo([V(x0, my - .1, z - .05), V(x0 + .22, y + .1, z), V(x0 + .45, y, z), V(xf + 1.5, y, z), V(xr - 1, y, z), V(xr - .5, y - .02, z - .04), V(xr - .1, y + .08, -.34), V(xr + .3, y + .06, -.42), V(sal, y + .05, -.5)], .026, 120), 'metal');
    a(cilX(.062, .28), 'color', xf + .72, y, z); a(cilX(.045, .06, .062), 'oscuro', xf + .56, y, z); a(cilX(.062, .06, .045), 'oscuro', xf + .88, y, z);
    a(geoCaja(.36, .15, .24, .06), 'color', xr + (m.longitudinal ? .5 : .42), y + .06, -.44); a(cilX(.036, .1), 'claro', sal, y + .05, -.5); }

  // Radiador
  if (!m.epower) { const x = m.longitudinal ? .36 : .34, y = m.longitudinal ? .84 : .60 * Math.min(1, k + .03), a = pieza('radiador', V(x, y + .22, .2)); a(geoCaja(.05, .40, .82, .02), 'oscuro', x, y, 0); for (let i = 0; i < 11; i++) a(geoCaja(.056, .012, .74, .004), 'color', x, y - .16 + i * .032, 0); for (const z of LADOS) a(geoCaja(.06, .42, .06, .02), 'claro', x, y, z * .42); a(cilX(.17, .03), 'metal', x + .06, y, 0); }

  // Sistema e-POWER
  if (m.epower) {
    const x = xf - .1, yg = my - .06;
    { const a = pieza('generador', V(x, yg + .15, .06)); a(cilZ(.135, .2), 'color', x, yg, .04); for (let i = 0; i < 4; i++) a(cilZ(.145, .012), 'oscuro', x, yg, -.03 + i * .045); a(cilZ(.1, .05), 'claro', x, yg, -.075); a(cilZ(.06, .05), 'metal', x, yg, .16); }
    const motorE = (id, cx, cy, cz, r = .15) => { const a = pieza(id, V(cx, cy + r + .02, cz)); a(cilZ(r, .24), 'color', cx, cy, cz); for (let i = 0; i < 5; i++) a(cilZ(r + .012, .012), 'claro', cx, cy, cz - .08 + i * .04); a(cilZ(r * .8, .05), 'oscuro', cx, cy, cz + .14); a(geoCaja(.2, .24, .13, .05), 'metal', cx - .02, cy, cz - .18); return a; };
    motorE('electrico', xf + .14, R + .06, .20);
    if (m.motorAtras) motorE('electrico2', xr + .02, R + .06, .08, .14);
    { const y = my + .22, a = pieza('inversor', V(xf - .04, y + .08, .33)); a(geoCaja(.34, .13, .36, .03), 'color', xf - .04, y, .28); a(geoCaja(.28, .025, .3, .01), 'claro', xf - .04, y + .075, .28); for (let i = 0; i < 3; i++) a(cilX(.018, .05), 'cable', xf + .15, y, .2 + i * .07);
      a(geoTubo([V(xf + .16, y, .27), V(xf + .3, y - .05, .25), V(xf + .42, .4, .16), V(xf + .7, .32, .12), V(xf + 1.0, .34, .1)], .014), 'cable');
      a(geoTubo([V(xf - .04, y - .06, .16), V(xf - .06, my + .05, .1), V(x, yg + .1, .06)], .013, 20), 'cable'); a(geoTubo([V(xf + .1, y - .05, .3), V(xf + .15, my, .28), V(xf + .14, R + .18, .22)], .013, 20), 'cable');
      if (m.motorAtras) a(geoTubo([V(xf + .16, y, .34), V(xf + .34, y - .06, .32), V(xf + .46, .4, .24), V(xf + .8, .28, .22), V(xr - .9, .28, .24), V(xr - .3, .30, .26), V(xr, R + .1, .16)], .014, 90), 'cable'); }
    { const cx = xf + 1.32, a = pieza('bateria', V(cx, .46, 0)); a(geoCaja(.62, .05, 1.0, .02), 'oscuro', cx, .30, 0); for (let i = 0; i < 2; i++) for (let j = 0; j < 6; j++) a(geoCaja(.27, .11, .145, .015), (i + j) % 2 ? 'color' : 'claro', cx - .145 + i * .29, .375, -.4 + j * .16); }
  }

  // Semiejes, diferenciales, caja y cardán
  const semieje = (a, x, z0, x0 = x, y0 = R) => { for (const s of LADOS) { const p = V(x0, y0, s * z0), q = V(x, R, s * (zr - .06)); a(geoBarra(p, q, .017), 'metal'); a(geoBarra(p.clone().lerp(q, .04), p.clone().lerp(q, .22), .05, .024), 'oscuro'); a(geoBarra(p.clone().lerp(q, .78), p.clone().lerp(q, .96), .024, .05), 'oscuro'); } };
  if (m.epower) { const a = pieza('ejes', V(xf + .02, R + .05, -.52)); semieje(a, xf, .2, xf + .1, R + .04); a(geoBarra(V(xf + .1, R + .04, -.2), V(xf + .1, R + .04, .1), .03), 'color'); for (const s of LADOS) a(cilZ(.07, .06), 'color', xf, R, s * (zr - .1)); if (m.motorAtras) { semieje(a, xr, .16, xr + .02, R + .04); for (const s of LADOS) a(cilZ(.07, .06), 'color', xr, R, s * (zr - .1)); } }
  else if (m.longitudinal) {
    { const a = pieza('caja', V(xf + .82, my + .05, 0)); a(cilX(.12, .16, .2), 'claro', xf + .52, my - .08, 0); a(geoCaja(.46, .25, .25, .06), 'color', xf + .80, my - .1, 0); a(geoCaja(.36, .06, .27, .02), 'oscuro', xf + .8, my - .23, 0); a(cilX(.09, .2, .11), 'color', xf + 1.12, my - .1, 0); for (let i = 0; i < 4; i++) a(geoCaja(.015, .265, .265, .01), 'claro', xf + .64 + i * .1, my - .1, 0); a(geoBarra(V(xf + 1.05, my, 0), V(xf + 1.12, my + .3, 0), .012), 'metal'); a(new T.SphereGeometry(.03, 14, 10), 'claro', xf + 1.12, my + .31, 0); }
    { const y = my - .12, a = pieza('cardan', V(xf + 1.9, y + .02, 0)); a(geoCaja(.24, .24, .4, .06), 'color', xf + 1.33, y, -.1); a(cilX(.09, .05), 'claro', xf + 1.19, y, 0); a(geoBarra(V(xf + 1.46, y, 0), V(xr - .2, R + .03, 0), .036), 'color'); for (const [x, yy] of [[xf + 1.5, y], [xr - .24, R + .04]]) a(new T.SphereGeometry(.052, 16, 12), 'oscuro', x, yy, 0); a(geoBarra(V(xf + 1.2, y - .04, -.24), V(xf + .22, R + .02, -.22), .025), 'claro'); }
    { const a = pieza('ejes', V(xr, R + .17, 0)); a(new T.SphereGeometry(.16, 26, 18), 'color', xr, R, 0).scale.set(1, 1, .85); a(cilX(.1, .03), 'claro', xr + .15, R, 0); a(geoBarra(V(xr, R, -(zr - .08)), V(xr, R, zr - .08), .045), 'metal'); a(new T.SphereGeometry(.11, 22, 16), 'color', xf + .06, R + .01, -.18); semieje(a, xf, .26, xf + .05); a(geoBarra(V(xf + .05, R, -.26), V(xf + .05, R, .26), .03), 'color'); }
  } else {
    const x = xf - .08, a = pieza('caja', V(x, my + .16, .32));
    a(cilZ(.2, .1, .17), 'claro', x, my - .08, .1); a(geoCaja(.36, .34, .3, .09), 'color', x + .02, my - .09, .3); a(geoCaja(.3, .06, .27, .02), 'oscuro', x + .02, my - .28, .3); a(cilZ(.12, .05), 'claro', x - .05, my - .02, .47); a(cilZ(.09, .05), 'claro', x + .1, my - .15, .47); a(cilX(.1, .2), 'color', x + .16, R + .02, .24);
    if (m.cajaTipo === 'auto') for (let i = 0; i < 4; i++) a(geoCaja(.37, .35, .012, .05), 'claro', x + .02, my - .09, .21 + i * .06);
    { const b = pieza('ejes', m.traccion === '4wd' ? V(xr, R + .14, 0) : V(xf + .02, R + .05, -.45)); semieje(b, xf, .3, xf + .06, R + .02); b(geoBarra(V(xf + .06, R + .02, -.3), V(xf + .06, R + .02, .3), .026), 'color'); for (const s of LADOS) b(cilZ(.07, .06), 'color', xf, R, s * (zr - .1));
      if (m.traccion === '4wd') { b(geoCaja(.26, .22, .24, .08), 'color', xr, R + .02, 0); b(cilX(.07, .08), 'claro', xr - .16, R + .02, 0); semieje(b, xr, .13, xr, R + .01); } }
    if (m.traccion === '4wd') { const c = pieza('cardan', V(xf + 1.5, .40, 0)); c(geoCaja(.2, .18, .2, .06), 'color', xf + .2, R - .01, .04); const p = V(xf + .3, R - .01, 0), h = V(xf + 1.45, .335, 0), q = V(xr - .2, R + .02, 0); c(geoBarra(p, h, .032), 'color'); c(geoBarra(h, q, .032), 'color'); for (const z of [p, h, q]) c(new T.SphereGeometry(.05, 16, 12), 'oscuro', z.x, z.y, z.z); }
  }

  // Suspensión, chasis y dirección
  if (m.atras === 'rigido') {
    const a = pieza('chasis', V(xf + 1.9, .60, .43)), y = .53;
    for (const s of LADOS) { const pts = [V(.32, y + .06, s * .40), V(.7, y + .10, s * .40), V(xf + .35, y + .06, s * .40), V(xf + .9, y, s * .43), V(xr - .8, y, s * .46), V(xr - .3, y + .12, s * .48), V(xr + .2, y + .13, s * .48), V(largo - .25, y + .06, s * .48)];
      const c = new T.CatmullRomCurve3(pts, false, 'catmullrom', .3), sh = new T.Shape(); sh.moveTo(-.055, -.03); sh.lineTo(.055, -.03); sh.lineTo(.055, .03); sh.lineTo(-.055, .03); a(new T.ExtrudeGeometry(sh, { steps: 60, bevelEnabled: false, extrudePath: c }), 'color'); }
    for (const [x, w, d] of [[.42, .40, .06], [xf + .95, .43, 0], [xf + 1.75, .45, 0], [xr - .55, .47, .06], [xr + .3, .48, .12], [largo - .28, .48, .06]]) a(geoBarra(V(x, y + d, -w), V(x, y + d, w), .035), 'claro');
  }
  { const a = pieza('suspdel', V(xf + .03, R + .56, zr - .30));
    for (const s of LADOS) { const zi = s * (zr - .17);
      if (m.atras === 'rigido') { a(geoResorte(V(xf + .04, R + .1, s * (zr - .24)), V(xf + .06, R + .46, s * (zr - .30)), .06), 'color'); a(geoBarra(V(xf + .03, R - .02, s * (zr - .22)), V(xf + .06, R + .5, s * (zr - .31)), .022), 'metal'); for (const [y, l] of [[R - .1, .36], [R + .2, .3]]) for (const d of [-.18, .18]) a(geoBarra(V(xf, y, zi), V(xf + d, y + .03, s * (zr - .17 - l)), .02), 'claro'); }
      else { a(geoResorte(V(xf + .02, R + .24, s * (zr - .23)), V(xf + .04, R + .52, s * (zr - .30)), .072), 'color'); a(geoBarra(V(xf, R - .02, zi), V(xf + .045, R + .56, s * (zr - .31)), .024), 'metal'); a(new T.CylinderGeometry(.085, .085, .025, 24), 'claro', xf + .045, R + .55, s * (zr - .305)); for (const d of [-.06, .28]) a(geoBarra(V(xf, R - .11, zi), V(xf + d, R - .1, s * .36), .021), 'claro'); } }
    a(geoTubo([V(xf + .05, R - .02, zr - .2), V(xf + .32, R - .06, zr - .28), V(xf + .34, R - .06, 0), V(xf + .32, R - .06, -zr + .28), V(xf + .05, R - .02, -zr + .2)], .013), 'metal'); if (m.atras !== 'rigido') a(geoCaja(.1, .06, .76, .02), 'oscuro', xf + .28, R - .1, 0); }
  { const a = pieza('susptras', V(xr - .05, R + .34, zr - .28));
    for (const s of LADOS) { const zi = s * (zr - .15), res = m.atras === 'rigido' ? [xr + .02, zr - .28] : [xr - .08, zr - .30];
      a(geoResorte(V(res[0], R + .04, s * res[1]), V(res[0], R + .32, s * res[1]), .062, 5), 'color'); a(geoBarra(V(xr + .1, R - .04, s * (zr - .19)), V(xr + .05, R + .46, s * (zr - .26)), .022), 'metal');
      if (m.atras === 'multilink') { a(geoBarra(V(xr - .02, R - .1, zi), V(xr - .08, R - .06, s * .28), .024), 'claro'); a(geoBarra(V(xr + .1, R - .05, zi), V(xr + .16, R - .02, s * .28), .018), 'claro'); a(geoBarra(V(xr, R + .13, zi), V(xr + .02, R + .14, s * .3), .018), 'claro'); a(geoBarra(V(xr, R, zi), V(xr - .42, R + .02, s * (zr - .22)), .024), 'color'); }
      if (m.atras === 'torsion') { a(geoTubo([V(xr, R, s * (zr - .1)), V(xr - .15, R - .01, s * (zr - .16)), V(xr - .45, R + .03, s * (zr - .24))], .034, 24), 'color'); }
      if (m.atras === 'rigido') { a(geoBarra(V(xr, R - .08, s * .5), V(xr - .62, .53, s * .42), .022), 'claro'); a(geoBarra(V(xr, R + .1, s * .22), V(xr - .5, .62, s * .36), .018), 'claro'); } }
    if (m.atras === 'multilink') { for (const x of [xr - .2, xr + .2]) a(geoBarra(V(x, R - .02, -.36), V(x, R - .02, .36), .03), 'oscuro'); for (const s of LADOS) a(geoBarra(V(xr - .2, R - .02, s * .3), V(xr + .2, R - .02, s * .3), .03), 'oscuro'); }
    if (m.atras === 'torsion') a(geoCaja(.11, .09, 2 * (zr - .17), .03), 'color', xr - .24, R + .01, 0);
    if (m.atras === 'rigido') a(geoBarra(V(xr + .16, R + .06, -.52), V(xr + .16, R + .2, .48), .018), 'metal'); }
  { const x = xf + .2, y = R + .03, vx = xf + (m.longitudinal ? .98 : 1.0), vy = (m.longitudinal ? 1.16 : 1.02) * (m.longitudinal ? 1 : k), a = pieza('direccion', V(vx, vy + .16, .38));
    a(cilZ(.03, .78), 'color', x, y, 0); for (const s of LADOS) { a(geoBarra(V(x, y, s * .38), V(xf + .1, R, s * (zr - .1)), .013), 'metal'); a(geoBarra(V(x, y, s * .3), V(x, y, s * .42), .042, .03), 'oscuro'); }
    a(geoBarra(V(x, y, .24), V(x + .22, y + .16, .34), .014), 'metal'); a(geoBarra(V(x + .22, y + .16, .34), V(vx, vy, .38), .018), 'metal'); if (!m.direccion) a(cilZ(.055, .13), 'claro', x + .02, y, -.14);
    const w = new T.Group(); w.position.set(vx, vy, .38); w.rotation.z = -.42; a.grupo.add(w); a(new T.TorusGeometry(.18, .017, 12, 48).rotateY(Math.PI / 2), 'color', 0, 0, 0, w); a(cilX(.055, .04), 'claro', 0, 0, 0, w); for (const g of [0, 2.3, -2.3]) { const b = a(geoCaja(.018, .17, .03, .008), 'color', 0, 0, 0, w); b.rotation.x = Math.PI - g; b.position.set(0, -Math.cos(g) * .09, Math.sin(g) * .09); } }

  // Frenos y llantas
  { const a = pieza('frenos', V(xf, R + .16, zr - .02)), ri = rin * .0127, rd = Math.min(.165, ri - .05);
    for (const [x, tr] of [[xf, false], [xr, m.frenosAtras === 'tambor']]) for (const s of LADOS) { const z = s * (zr - .02);
      if (tr) { a(cilZ(rd * .82, .09), 'color', x, R, z); a(cilZ(rd * .86, .02), 'oscuro', x, R, z - s * .04); }
      else { a(cilZ(rd, .014, rd, 44), 'color', x, R, z + s * .012); a(cilZ(rd, .014, rd, 44), 'color', x, R, z - s * .012); a(cilZ(rd * .52, .05), 'claro', x, R, z + s * .02); const c = a(geoCaja(.075, .17, .085, .025), 'claro', x + rd * .82, R + .02, z); c.rotation.z = -.1; } } }
  { const a = pieza('llantas', V(xr, R * 2 - .02, zr)), ri = rin * .0127, w = ancholl / 2, h = R - ri;
    const perfil = [[ri, -w * .86], [ri + h * .3, -w], [ri + h * .75, -w * .98], [R - .012, -w * .82], [R, -w * .62], [R, w * .62], [R - .012, w * .82], [ri + h * .75, w * .98], [ri + h * .3, w], [ri, w * .86]].map(([r, y]) => new T.Vector2(r, y));
    const gLl = new T.LatheGeometry(perfil, 56).rotateX(Math.PI / 2), gAro = new T.LatheGeometry([[ri + .004, -w * .88], [ri - .012, -w * .8], [ri - .03, 0], [ri - .012, w * .8], [ri + .004, w * .88]].map(([r, y]) => new T.Vector2(r, y)), 56).rotateX(Math.PI / 2);
    const gRadio = geoCaja(.034, ri - .04, .022, .008);
    for (const x of [xf, xr]) for (const s of LADOS) { const r = new T.Group(); r.position.set(x, R, s * zr); a.grupo.add(r); giran.push(r);
      a(gLl, 'caucho', 0, 0, 0, r); a(gAro, 'metal', 0, 0, 0, r).material.side = T.DoubleSide; a(new T.TorusGeometry(ri - .004, .009, 8, 56), 'claro', 0, 0, s * w * .84, r); a(cilZ(.045, .035), 'claro', 0, 0, s * w * .6, r);
      for (let i = 0; i < 5; i++) for (const d of [-.13, .13]) { const g = (i / 5) * Math.PI * 2 + d, b = a(gRadio, 'metal', Math.sin(g) * ri * .5, Math.cos(g) * ri * .5, s * w * .64, r); b.rotation.z = -g; } } }

  // Seguridad
  { const a = pieza('airbags', V(xf + 1.28, 1.24 * k, .38)), bola = new T.SphereGeometry(1, 28, 20), dx = m.longitudinal ? .02 : 0;
    a(bola, 'color', xf + 1.26 + dx, 1.10 * k, .38).scale.set(.13, .24, .25); a(bola, 'color', xf + 1.2 + dx, 1.12 * k, -.38).scale.set(.2, .27, .29);
    const f = S.f, q0 = f.ventanas[0][1] + .01, q1 = f.ventanas[f.ventanas.length > 2 ? 2 : 1][2];
    for (const s of LADOS) { a(bola, 'claro', xf + 1.78, .92 * k, s * (ancho / 2 - .2)).scale.set(.16, .24, .065); const n = 5; for (let i = 0; i < n; i++) { const q = lerp(q0, q1, (i + .5) / n), p = S.punto(q * largo, 6.55, s); a(bola, 'color', p.x, p.y - .06, p.z - s * .06).scale.set((q1 - q0) * largo / n * .62, .17, .05); } }
    if (m.rodilla) a(bola, 'claro', xf + 1.12, .74, .38).scale.set(.09, .1, .24); }
  { const q = S.f.parabrisas[1], c = S.punto(q * largo - .1, 9), a = pieza('sensores', V(c.x, c.y - .02, 0)); a(geoCaja(.1, .06, .16, .02), 'color', c.x + .04, c.y - .05, 0); a(cilX(.02, .03), 'claro', c.x - .02, c.y - .05, 0);
    a(geoCaja(.04, .1, .14, .02), 'color', .06, .55, 0); for (const s of LADOS) a(geoCaja(.06, .08, .08, .02), 'color', largo - .16, .66, s * (ancho / 2 - .2));
    const onda = (x, z, ang, r) => { const pts = []; for (let i = 0; i <= 16; i++) { const g = ang + (i / 16 - .5) * .9; pts.push(V(x + Math.cos(g) * r, .56, z + Math.sin(g) * r)); } a(geoTubo(pts, .009, 32), 'claro'); };
    for (const r of [.25, .42, .59]) { onda(.05, 0, Math.PI, r); for (const s of LADOS) onda(largo - .12, s * (ancho / 2 - .2), s * .6, r * .7); } }

  // Recorrido de la energía o la fuerza, para la animación
  const rutas = [], ruedas = (x, y = R, z = 0) => LADOS.map((s) => [V(x, y, z), V(x, R, s * .4), V(x, R, s * (zr - .05))]);
  if (m.epower) {
    rutas.push([V(xf - .1, my, -.3), V(xf - .1, my - .06, .04), V(xf - .04, my + .2, .24)], [V(xf - .04, my + .22, .28), V(xf + .3, my + .1, .25), V(xf + .44, .4, .16), V(xf + .9, .34, .1), V(xf + 1.32, .4, 0)], [V(xf - .04, my + .2, .3), V(xf + .14, my, .28), V(xf + .14, R + .06, .2)], ...ruedas(xf + .08, R + .04, .15));
    if (m.motorAtras) rutas.push([V(xf + .1, my + .2, .34), V(xf + .46, .4, .24), V(xf + .8, .28, .22), V(xr - .6, .28, .24), V(xr, R + .1, .1)], ...ruedas(xr));
  } else {
    const cj = m.longitudinal ? V(xf + .8, my - .1, 0) : V(xf - .06, my - .09, .3), mt = m.longitudinal ? V(xf + .1, my, 0) : V(xf - .1, my, -.24);
    rutas.push([P.tanque.ancla.clone().setY(.42), V(xf + 1.3, m.longitudinal ? .5 : .26, .2), V(xf + .4, m.longitudinal ? .55 : .3, .1), mt], [mt, cj]);
    if (m.longitudinal) rutas.push([cj, V(xf + 1.35, my - .12, 0), V(xr - .2, R + .03, 0), V(xr, R, 0)], ...ruedas(xr), [V(xf + 1.33, my - .15, -.2), V(xf + .22, R + .02, -.22), V(xf + .05, R, -.1)], ...ruedas(xf + .02));
    else { rutas.push([cj, V(xf + .06, R + .02, .2)], ...ruedas(xf + .02, R, .15)); if (m.traccion === '4wd') rutas.push([V(xf + .2, R, .04), V(xf + 1.45, .335, 0), V(xr - .1, R + .02, 0)], ...ruedas(xr)); }
  }
  return { P, giran, rutas };
}

// --- Escena -------------------------------------------------------------------------------------
const VISTAS = { lado: [0, .13], esquina: [-.62, .30], arriba: [-.02, 1.32], frente: [-1.38, .16] };

/**
 * Monta el modelo en `caja`. Devuelve { mostrar, vista, cuerpo, destruir }.
 * mostrar({ sistema, pieza, flujo }) resalta un sistema o una pieza.
 */
export function montar(caja, carro, { alTocar } = {}) {
  const calmado = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const render = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  render.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  render.domElement.className = 'm3-lienzo';
  render.domElement.setAttribute('aria-hidden', 'true');
  const capa = document.createElement('div'); capa.className = 'm3-etiquetas'; capa.setAttribute('aria-hidden', 'true');
  const hilos = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); capa.append(hilos);
  caja.prepend(render.domElement, capa);

  const escena = new T.Scene(), camara = new T.PerspectiveCamera(26, 1, .1, 60), raiz = new T.Group();
  const { largo, alto } = carro.medidas;
  raiz.position.set(-largo / 2, 0, 0); escena.add(raiz);
  escena.add(new T.HemisphereLight('#e8f0ff', '#26304a', 1.9));
  for (const [x, y, z, i] of [[-4, 6, 5, 2.4], [5, 3, -5, 1.5], [0, -3, 2, .35]]) { const l = new T.DirectionalLight('#fff', i); l.position.set(x, y, z); escena.add(l); }

  const S = superficie(carro), cuerpo = carroceria(carro, S), { P, giran, rutas } = piezas(carro, S);
  raiz.add(cuerpo.grupo); Object.values(P).forEach((p) => { raiz.add(p.grupo); p.op = p.meta = 1; });
  { // piso con brillo
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, 'rgba(120,165,255,.42)'); r.addColorStop(1, 'rgba(120,165,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    const p = new T.Mesh(new T.PlaneGeometry(largo * 1.35, largo * .8).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); p.position.set(largo / 2, 0, 0); p.renderOrder = -1; raiz.add(p);
  }
  // Partículas de energía
  const flujo = new T.Group(), matF = new T.MeshBasicMaterial({ color: '#fff3c4' }), gF = new T.SphereGeometry(.03, 12, 8), gotas = [];
  rutas.forEach((r) => { const c = new T.CatmullRomCurve3(r, false, 'catmullrom', .2), n = Math.max(2, Math.round(c.getLength() / .28)); for (let i = 0; i < n; i++) { const b = new T.Mesh(gF, matF); b.renderOrder = 5; flujo.add(b); gotas.push({ b, c, t: i / n, v: .55 / c.getLength() }); } });
  flujo.visible = false; raiz.add(flujo);

  // Etiquetas con número
  const etiquetas = partesDe(carro).map((p) => {
    const el = document.createElement('span'); el.className = 'm3-num'; el.style.setProperty('--m3', HEX[p.sistema]);
    el.innerHTML = `<b>${p.n}</b>`; const nom = document.createElement('i'); nom.textContent = p.nombre; el.append(nom);
    const l = document.createElementNS('http://www.w3.org/2000/svg', 'line'); l.setAttribute('stroke', HEX[p.sistema]); hilos.append(l); capa.append(el);
    return { id: p.id, sistema: p.sistema, el, l, ver: true };
  });

  const est = { sistema: '', pieza: '', flujo: false, foco: '', cuerpo: true };
  const cam = { a: VISTAS.esquina[0] - (calmado ? 0 : .7), e: VISTAS.esquina[1], z: 1, c: V(0, alto * .43, 0) };
  const meta = { a: VISTAS.esquina[0], e: VISTAS.esquina[1], z: 1, c: cam.c.clone() };
  let w = 0, h = 0, sucio = true, visible = true, vivo = true, antes = 0, pedido = 0;

  const colocar = () => {
    const f = Math.tan((camara.fov * Math.PI) / 360), asp = w / h;
    // Que siempre quepa el carro visto desde ese ángulo
    const anchoV = Math.abs(Math.cos(cam.a)) * largo + Math.abs(Math.sin(cam.a)) * 2, altoV = alto + Math.sin(cam.e) * (Math.abs(Math.sin(cam.a)) * largo + Math.abs(Math.cos(cam.a)) * 2) * .8;
    const d = Math.max((anchoV * .53) / (f * asp), (altoV * .6) / f) + .75;
    const r = d / cam.z;
    camara.position.set(cam.c.x + Math.sin(cam.a) * Math.cos(cam.e) * r, cam.c.y + Math.sin(cam.e) * r, cam.c.z + Math.cos(cam.a) * Math.cos(cam.e) * r);
    camara.lookAt(cam.c);
  };
  const v = new T.Vector3();
  const etiquetar = () => {
    const lista = [];
    for (const t of etiquetas) {
      const on = t.ver; t.el.hidden = !on; t.l.style.display = on ? '' : 'none'; if (!on) continue;
      v.copy(P[t.id].ancla); raiz.localToWorld(v); v.project(camara);
      t.ax = (v.x * .5 + .5) * w; t.ay = (-v.y * .5 + .5) * h; t.x = t.ax; t.y = t.ay - 16; lista.push(t);
    }
    for (let k = 0; k < 14; k++) for (let i = 0; i < lista.length; i++) for (let j = i + 1; j < lista.length; j++) {
      const a = lista[i], b = lista[j]; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d < .01) { dx = .5; dy = 1; d = 1.1; } if (d < 28) { const q = (28 - d) / 2 / d; a.x -= dx * q; a.y -= dy * q; b.x += dx * q; b.y += dy * q; }
    }
    for (const t of lista) { t.x = Math.min(w - 16, Math.max(16, t.x)); t.y = Math.min(h - 50, Math.max(16, t.y)); t.el.style.transform = `translate(${t.x.toFixed(1)}px,${t.y.toFixed(1)}px)`; for (const [k2, val] of [['x1', t.ax], ['y1', t.ay], ['x2', t.x], ['y2', t.y]]) t.l.setAttribute(k2, val.toFixed(1)); }
  };

  const cuadro = (ahora) => {
    pedido = 0; if (!vivo) return;
    if (!caja.isConnected) { destruir(); return; }
    const dt = Math.min(.05, (ahora - (antes || ahora)) / 1000); antes = ahora;
    const k = calmado ? 1 : 1 - Math.exp(-dt * 6); let mueve = false;
    for (const q of ['a', 'e', 'z']) { const d = meta[q] - cam[q]; if (Math.abs(d) > .0008) { cam[q] += d * k; mueve = true; } else cam[q] = meta[q]; }
    if (cam.c.distanceToSquared(meta.c) > 1e-6) { cam.c.lerp(meta.c, k); mueve = true; }
    for (const p of Object.values(P)) { const d = p.meta - p.op; if (Math.abs(d) > .004) { p.op += d * k; mueve = true; } else p.op = p.meta; pintarOp(p); }
    const fc = (est.cuerpo ? 1 : 0) * (est.pieza ? .55 : 1), u = cuerpo.piel.uniforms.fuerza; if (Math.abs(fc - u.value) > .004) { u.value += (fc - u.value) * k; mueve = true; } else u.value = fc;
    cuerpo.materiales.forEach((m2) => { m2.userData.base ??= m2.opacity; m2.opacity = m2.userData.base * u.value; }); cuerpo.grupo.visible = u.value > .01;
    if (est.flujo) { gotas.forEach((g) => { g.t = (g.t + g.v * dt) % 1; g.c.getPointAt(g.t, g.b.position); }); if (!calmado) giran.forEach((r) => { r.rotation.z += dt * 2.6; }); mueve = true; }
    if (mueve || sucio) { sucio = false; colocar(); camara.updateMatrixWorld(); etiquetar(); render.render(escena, camara); }
    if (mueve && visible) pedir(); else antes = 0;
  };
  const pintarOp = (p) => { const o = p.op; p.grupo.visible = o > .015; if (p.pintada === o) return; p.pintada = o; for (const m2 of Object.values(p.mats)) { m2.opacity = o; m2.depthWrite = o > .6; } };
  const pedir = () => { if (!pedido && vivo && visible) pedido = requestAnimationFrame(cuadro); };
  const refrescar = () => { sucio = true; pedir(); };

  const medir = () => { const r = caja.getBoundingClientRect(); if (!r.width || !r.height) return; w = r.width; h = r.height; render.setSize(w, h, false); camara.aspect = w / h; camara.updateProjectionMatrix(); hilos.setAttribute('viewBox', `0 0 ${w} ${h}`); refrescar(); };
  const tam = new ResizeObserver(medir); tam.observe(caja);
  const ojo = new IntersectionObserver(([x]) => { visible = x.isIntersecting; if (visible) refrescar(); }); ojo.observe(caja);

  // Dedo: de lado gira; con dos, acerca. Hacia arriba o abajo sigue moviendo la página.
  const dedos = new Map(); let inicio = null, pinza = 0;
  const dist = () => { const [a, b] = [...dedos.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const lienzo = render.domElement;
  lienzo.addEventListener('pointerdown', (e) => { dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (dedos.size === 1) inicio = { x: e.clientX, y: e.clientY, a: meta.a, e: meta.e, t: e.timeStamp, movio: false }; else { inicio = null; pinza = dist() / meta.z; } lienzo.setPointerCapture?.(e.pointerId); });
  lienzo.addEventListener('pointermove', (e) => {
    if (!dedos.has(e.pointerId)) return; dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (dedos.size === 2) { meta.z = Math.min(3, Math.max(.9, dist() / pinza)); pedir(); return; }
    if (!inicio) return; const dx = e.clientX - inicio.x, dy = e.clientY - inicio.y;
    if (Math.hypot(dx, dy) > 7) inicio.movio = true;
    if (inicio.movio) { meta.a = inicio.a - dx * .0085; if (e.pointerType === 'mouse') meta.e = Math.min(1.35, Math.max(-.05, inicio.e + dy * .006)); cam.a = lerp(cam.a, meta.a, .5); pedir(); }
  });
  const soltar = (e) => {
    const fue = dedos.delete(e.pointerId);
    if (fue && e.type === 'pointerup' && inicio && !inicio.movio && e.timeStamp - inicio.t < 600) tocar(e);
    if (!dedos.size) inicio = null;
  };
  lienzo.addEventListener('pointerup', soltar); lienzo.addEventListener('pointercancel', soltar);
  const rayo = new T.Raycaster();
  const tocar = (e) => {
    const r = lienzo.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let mejor = null, dm = 24; for (const t of etiquetas) if (t.ver) { const d = Math.hypot(t.x - x, t.y - y); if (d < dm) { dm = d; mejor = t.id; } }
    if (!mejor) { rayo.setFromCamera(new T.Vector2((x / w) * 2 - 1, -(y / h) * 2 + 1), camara); const c = rayo.intersectObjects(Object.values(P).filter((p) => p.meta > .5).map((p) => p.grupo), true)[0]; let o = c?.object; while (o && !o.userData.id) o = o.parent; mejor = o?.userData.id || null; }
    alTocar?.(mejor);
  };

  function mostrar(cambios) {
    Object.assign(est, cambios);
    for (const p of Object.values(P)) {
      const seg = p.sistema === 'seguridad';
      p.meta = est.pieza ? (p.id === est.pieza ? 1 : seg ? 0 : .07) : est.sistema ? (p.sistema === est.sistema ? 1 : seg ? 0 : .07) : seg ? 0 : 1;
      if (est.flujo && !seg) p.meta = p.id === est.foco ? 1 : .22;
    }
    for (const t of etiquetas) { t.ver = est.flujo ? t.id === est.foco : est.pieza ? t.id === est.pieza : est.sistema ? t.sistema === est.sistema : t.sistema !== 'seguridad'; t.el.classList.toggle('sola', t.id === est.pieza || t.id === est.foco); }
    flujo.visible = est.flujo;
    if (est.pieza) { const a = P[est.pieza].ancla; meta.c.set((a.x - largo / 2) * .42, lerp(alto * .43, a.y, .4), a.z * .3); meta.z = 1.22; }
    else { meta.c.set(0, alto * .43, 0); meta.z = 1; }
    refrescar();
  }
  function destruir() {
    if (!vivo) return; vivo = false; cancelAnimationFrame(pedido); tam.disconnect(); ojo.disconnect();
    escena.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m2) => { m2.map?.dispose(); m2.dispose(); }); });
    render.dispose(); render.forceContextLoss(); lienzo.remove(); capa.remove();
  }
  mostrar({}); Object.values(P).forEach((p) => { p.op = p.meta; }); medir();
  return { mostrar, destruir, vista: (n) => { [meta.a, meta.e] = VISTAS[n]; const vuelta = Math.round((cam.a - meta.a) / (Math.PI * 2)); cam.a -= vuelta * Math.PI * 2; meta.z = 1; pedir(); }, cuerpo: (si) => mostrar({ cuerpo: si }) };
}
