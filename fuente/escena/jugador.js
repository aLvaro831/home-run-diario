// Jugadores articulados: esqueleto con cinemática inversa en brazos y piernas.
// Espacio local: mira hacia +Z, su izquierda es +X, arriba +Y. Medidas en metros.
import { Vector3, Quaternion, Euler, Group, Mesh, LatheGeometry, SphereGeometry, CylinderGeometry, BoxGeometry, CapsuleGeometry, TorusGeometry, Vector2, MeshStandardMaterial, CanvasTexture, SRGBColorSpace } from 'three';

const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const ABAJO = V(0, -1, 0);
const MUSLO = .44, GEMELO = .43, BRAZO = .29, ANTE = .27;

/* ---- geometrías compartidas ---- */
function hueso(L, r0, rm, r1, pm = .35) { // miembro redondeado que cuelga de 0 a -L
  const p = [];
  for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i / 5 * Math.PI / 2; p.push(new Vector2(Math.max(.0005, Math.cos(a) * r1), -L + Math.sin(a) * r1)); }
  for (let i = 1; i < 8; i++) { const u = 1 - i / 8, r = u < pm ? r0 + (rm - r0) * Math.sin(u / pm * Math.PI / 2) : rm + (r1 - rm) * (1 - Math.cos((u - pm) / (1 - pm) * Math.PI)) / 2; p.push(new Vector2(r, -L * u)); }
  for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; p.push(new Vector2(Math.max(.0005, Math.cos(a) * r0), Math.sin(a) * r0)); }
  return new LatheGeometry(p, 14);
}
const perfil = (l, n = 22, ini = 0) => new LatheGeometry(l.map(p => new Vector2(p[0], p[1])), n, ini);
const G = {
  muslo: hueso(MUSLO, .098, .094, .068), gemelo: hueso(GEMELO, .06, .066, .04, .3), pernera: hueso(.17, .07, .078, .071),
  brazo: hueso(BRAZO, .058, .056, .042), manga: hueso(.17, .078, .076, .074), ante: hueso(ANTE, .044, .047, .029, .28), puno: new CylinderGeometry(.036, .034, .06, 12),
  torso: perfil([[.001, -.02], [.142, -.02], [.146, .05], [.158, .15], [.178, .27], [.19, .36], [.178, .43], [.13, .485], [.07, .51], [.001, .515]], 26, -Math.PI / 2),
  cadera: new SphereGeometry(.158, 18, 12), cinto: new CylinderGeometry(.149, .151, .042, 24), hebilla: new BoxGeometry(.05, .034, .012),
  cuello: new CylinderGeometry(.05, .058, .12, 12), craneo: new SphereGeometry(.112, 22, 16), nariz: new SphereGeometry(.018, 8, 6), ojo: new SphereGeometry(.0165, 10, 8), iris: new SphereGeometry(.0085, 8, 6), oreja: new SphereGeometry(.026, 8, 6), ceja: new CapsuleGeometry(.0055, .03, 3, 6), boca: new CapsuleGeometry(.005, .032, 3, 6),
  casco: new SphereGeometry(.134, 24, 14, 0, 6.2832, 0, 1.72), gorra: new SphereGeometry(.123, 20, 12, 0, 6.2832, 0, 1.45), visera: new CylinderGeometry(.1, .1, .012, 18, 1, false, -1.25, 2.5), orejera: new SphereGeometry(.062, 12, 10),
  zapato: new CapsuleGeometry(.045, .16, 5, 12), suela: new BoxGeometry(.084, .02, .27), palma: new SphereGeometry(.047, 12, 10), dedos: new TorusGeometry(.031, .0165, 8, 12, 4.6), pulgar: new CapsuleGeometry(.013, .035, 4, 8),
  guante: new SphereGeometry(.115, 14, 10), peto: perfil([[.16, 0], [.185, .1], [.205, .3], [.19, .42], [.1, .47]], 14, -1.15), espinilla: perfil([[.066, -.42], [.08, -.3], [.086, -.12], [.098, -.02], [.07, .06]], 10, -1.5)
};
{ const s = (g, x, y, z) => g.scale(x, y, z); s(G.craneo, .93, 1.16, 1); s(G.cadera, 1.02, .72, .78); s(G.torso, 1.06, 1, .7); s(G.cinto, 1.04, 1, .74); s(G.casco, .95, 1.02, 1.06); s(G.gorra, .97, 1.02, 1.04); G.zapato.rotateX(Math.PI / 2); s(G.zapato, 1, .95, 1); s(G.palma, .85, 1, .6); s(G.guante, .95, 1.15, .42); s(G.orejera, .35, 1.15, .9); G.boca.rotateZ(Math.PI / 2); G.ceja.rotateZ(Math.PI / 2); s(G.peto, 1.08, 1, .8); }

const mats = new Map();
export function mat(color, rug = .8, extra) { const k = color + rug + (extra ? JSON.stringify(extra) : ''); if (!mats.has(k)) mats.set(k, new MeshStandardMaterial({ color, roughness: rug, ...extra })); return mats.get(k); }

export function camiseta(base, tinta, numero, rayas) { // u: 0.25 = pecho, 0.75 = espalda
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 1024, 512);
  if (rayas) { g.fillStyle = tinta; g.globalAlpha = .42; for (let x = 8; x < 1024; x += 32) g.fillRect(x, 0, 3, 512); g.globalAlpha = 1; }
  for (let i = 0; i < 26; i++) { const x = (i * 173) % 1024, q = g.createLinearGradient(x, 0, x + 46, 0); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(.5, 'rgba(0,0,0,.07)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x, 120, 46, 392); } // pliegues
  g.fillStyle = tinta; g.fillRect(250, 0, 5, 512); g.fillRect(262, 0, 5, 512); g.fillStyle = '#fff'; for (let y = 130; y < 500; y += 62) { g.beginPath(); g.arc(259, y, 5, 0, 7); g.fill(); }
  g.fillStyle = tinta; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 900 74px Georgia,serif'; g.fillText('Diario', 258, 215);
  g.font = '900 190px "Arial Narrow",Arial,sans-serif'; g.strokeStyle = '#fff'; g.lineWidth = 12; g.strokeText(numero, 768, 270); g.fillText(numero, 768, 270);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
}

/* ---- figura ---- */
// o: {tela, tinta (material), pantalon, piel, pelo, casco, guante, receptor, detalle}
export function crearJugador(o) {
  const raiz = new Group(), piel = mat(o.piel || '#c98f68', .62), pant = o.pantalon || mat('#ece6d6', .85), tela = o.tela, liso = o.liso, tinta = o.tinta, negro = mat('#15171b', .5);
  const m = (g, ma, p = raiz) => { const x = new Mesh(g, ma); x.castShadow = o.sombra !== false; x.receiveShadow = !!o.detalle; p.add(x); return x; };
  const f = { raiz, piernas: [], brazos: [] };
  f.pelvis = new Group(); raiz.add(f.pelvis); m(G.cadera, pant, f.pelvis);
  f.torso = new Group(); raiz.add(f.torso); m(G.torso, tela, f.torso);
  const ci = m(G.cinto, negro, f.torso); ci.position.y = .005; if (o.detalle) { const h = m(G.hebilla, mat('#d9c27a', .3, { metalness: .8 }), f.torso); h.position.set(0, .005, .112); }
  f.cabeza = new Group(); raiz.add(f.cabeza);
  const cu = m(G.cuello, piel, f.torso); cu.position.y = .535;
  m(G.craneo, piel, f.cabeza).position.y = .1;
  const mandibula = m(G.craneo, piel, f.cabeza); mandibula.scale.set(.8, .55, .78); mandibula.position.set(0, .035, .022);
  if (o.detalle || o.cara) {
    m(G.nariz, piel, f.cabeza).position.set(0, .088, .118); f.cabeza.children.at(-1).scale.set(.85, 1.3, 1.1);
    for (const s of [1, -1]) {
      m(G.ojo, mat('#f7f4ee', .25), f.cabeza).position.set(s * .038, .112, .095); m(G.iris, mat('#2a1a10', .2), f.cabeza).position.set(s * .037, .111, .1085);
      const ce = m(G.ceja, mat(o.pelo || '#22160f'), f.cabeza); ce.position.set(s * .039, .138, .107); ce.rotation.z += s * .16;
      m(G.oreja, piel, f.cabeza).position.set(s * .106, .095, 0);
    }
    m(G.boca, mat('#7d3f34', .6), f.cabeza).position.set(0, .036, .112);
    const barba = m(G.craneo, mat(o.pelo || '#22160f', 1), f.cabeza); barba.scale.set(.82, .42, .74); barba.position.set(0, .014, .018);
  }
  if (o.casco) {
    const brillo = tinta.clone(); brillo.roughness = .22; brillo.metalness = .1; f.matCasco = brillo;
    const c = m(G.casco, brillo, f.cabeza); c.position.y = .115; c.rotation.x = -.12;
    const v = m(G.visera, brillo, f.cabeza); v.position.set(0, .148, .08); v.rotation.x = .12; v.scale.set(1.05, 1, 1.05);
    const or = m(G.orejera, brillo, f.cabeza); or.position.set(.118, .075, .012); // protege la oreja que mira al lanzador
    const logo = m(new TorusGeometry(.026, .008, 8, 16), mat('#ffffff', .4), f.cabeza); logo.position.set(0, .196, .118); logo.rotation.x = -.5;
  } else {
    const pelo = m(G.craneo, mat(o.pelo || '#22160f', 1), f.cabeza); pelo.scale.set(1.04, .86, 1.0); pelo.position.set(0, .115, -.014);
    const c = m(G.gorra, tinta, f.cabeza); c.position.y = .128; c.rotation.x = o.receptor ? 0 : -.1;
    const v = m(G.visera, tinta, f.cabeza); v.position.set(0, .15, o.receptor ? -.07 : .075); v.rotation.x = .14; if (o.receptor) v.rotation.y = Math.PI;
  }
  if (o.receptor) {
    for (const y of [.03, .085, .14]) { const r = m(new TorusGeometry(.118, .0075, 6, 20, 3.5), mat('#3a4048', .3, { metalness: .7 }), f.cabeza); r.rotation.set(Math.PI / 2, 0, -.18); r.position.set(0, y, .03); }
    for (const x of [-.045, .045]) { const r = m(new CylinderGeometry(.007, .007, .16, 6), mat('#3a4048', .3, { metalness: .7 }), f.cabeza); r.position.set(x, .085, .142); }
    const p = m(G.peto, tinta, f.torso); p.material = tinta.clone(); p.material.side = 2; f.matPeto = p.material;
  }
  for (const s of [1, -1]) { // 1 = izquierda
    const pi = { muslo: new Group(), gemelo: new Group(), pie: new Group() }; raiz.add(pi.muslo, pi.gemelo, pi.pie);
    m(G.muslo, pant, pi.muslo); m(G.gemelo, tinta, pi.gemelo); m(G.pernera, pant, pi.gemelo);
    if (o.receptor) { const e = m(G.espinilla, tinta, pi.gemelo); e.material = f.matPeto; e.position.y = 0; }
    const za = m(G.zapato, negro, pi.pie); za.position.set(0, .052, .045); const su = m(G.suela, mat('#e9e6df', .7), pi.pie); su.position.set(0, .012, .045);
    f.piernas.push(pi);
    const br = { brazo: new Group(), ante: new Group(), mano: new Group(), hombro: m(G.palma, liso) }; br.hombro.scale.set(1.9, 1.6, 2.4); raiz.add(br.brazo, br.ante, br.mano);
    m(G.brazo, piel, br.brazo); m(G.manga, liso, br.brazo); m(G.ante, piel, br.ante);
    if (o.detalle) { const pu = m(G.puno, tinta, br.ante); pu.position.y = -.2; }
    const lleva = (s === 1 && o.guante);
    if (lleva) { const gu = m(G.guante, mat('#7a4522', .75), br.mano); gu.position.set(0, -.07, .02); const bo = m(new TorusGeometry(.07, .022, 8, 14), mat('#5d3317', .8), br.mano); bo.position.set(0, -.08, .055); bo.scale.z = .6; }
    else { const mg = o.guantillas ? mat('#f4f1ea', .55) : piel; m(G.palma, mg, br.mano); if (o.detalle) { const d = m(G.dedos, o.guantillas ? tinta : piel, br.mano); d.position.set(0, -.012, .012); m(G.pulgar, mg, br.mano).position.set(.02, -.01, .038); } }
    f.brazos.push(br);
  }
  f.poloCodo = [V(.55, -1, -.5), V(-.55, -1, -.5)];
  return f;
}

/* ---- cinemática ---- */
const q1 = new Quaternion(), e1 = new Euler(0, 0, 0, 'YXZ'), a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V(), mid = V();
function articula(A, B, l1, l2, polo, out) {
  a1.subVectors(B, A); const d = a1.length() || 1e-4, L = Math.min(d, (l1 + l2) * .998); a1.divideScalar(d);
  const a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  a2.copy(polo).addScaledVector(a1, -polo.dot(a1)).normalize();
  return out.copy(A).addScaledVector(a1, a).addScaledVector(a2, h);
}
const apunta = (g, desde, hasta) => { g.position.copy(desde); g.quaternion.setFromUnitVectors(ABAJO, a3.subVectors(hasta, desde).normalize()); };

/* Postura (25 números): pelvis xyz, giro pelvis, giro torso, inclinación, ladeo, mano izq xyz, mano der xyz, pie izq xyz giro talón, pie der xyz giro talón, cabeza giro/inclinación */
export const postura = p => [...p.pel, p.gp, p.gt, p.inc, p.lad || 0, ...p.mi, ...p.md, ...p.pi, ...p.pd, ...p.cab];
export function colocar(f, p, bate) {
  f.pelvis.position.set(p[0], p[1], p[2]); f.pelvis.rotation.set(0, p[3], 0);
  f.torso.position.set(p[0], p[1] + .075, p[2]); f.torso.rotation.order = 'YXZ'; f.torso.rotation.set(p[5], p[4], p[6]); f.torso.updateMatrix(); f.pelvis.updateMatrix();
  f.cabeza.position.set(0, .56, .015).applyMatrix4(f.torso.matrix); f.cabeza.rotation.order = 'YXZ'; f.cabeza.rotation.set(p[24], p[23], 0);
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1, k = 13 + i * 5, pi = f.piernas[i], br = f.brazos[i];
    // pierna: el talón se levanta girando sobre la puntera
    const fx = Math.sin(p[k + 3]), fz = Math.cos(p[k + 3]), tal = p[k + 4];
    pi.pie.rotation.order = 'YXZ'; pi.pie.rotation.set(tal, p[k + 3], 0);
    a4.set(0, 0, -.13).applyEuler(e1.set(tal, p[k + 3], 0)); pi.pie.position.set(p[k] + fx * .13 + a4.x, p[k + 1] + a4.y, p[k + 2] + fz * .13 + a4.z);
    const tob = a5.set(0, .085, 0).applyEuler(e1).add(pi.pie.position).clone();
    const cad = a4.set(s * .098, -.02, 0).applyMatrix4(f.pelvis.matrix).clone();
    articula(cad, tob, MUSLO, GEMELO, a4.set(fx + s * .12, .25, fz), mid); apunta(pi.muslo, cad, mid); apunta(pi.gemelo, mid, tob);
    pi.gemelo.rotateY(p[k + 3]);
    // brazo
    const hom = a4.set(s * .198, .415, 0).applyMatrix4(f.torso.matrix).clone(), j = 7 + i * 3, man = a5.set(p[j], p[j + 1], p[j + 2]).clone();
    const polo = a4.copy(f.poloCodo[i]).applyAxisAngle(a3.set(0, 1, 0), p[4]).clone(), alc = man.distanceTo(hom), mx = (BRAZO + ANTE) * .998; if (alc > mx && !bate) man.lerp(hom, 1 - mx / alc);
    articula(hom, man, BRAZO, ANTE, polo, mid); apunta(br.brazo, hom, mid); apunta(br.ante, mid, man); br.hombro.position.copy(hom).addScaledVector(a4.set(0, 1, 0), -.012);
    br.mano.position.copy(man);
    if (bate) { br.mano.quaternion.setFromUnitVectors(a4.set(0, 1, 0), bate); br.mano.rotateY(i ? 2.4 : -.4); } else br.mano.quaternion.copy(br.ante.quaternion);
  }
}

// Interpolación de Hermite entre posturas clave: movimiento continuo, sin paradas en cada clave
export function claves(lista) {
  const T = lista.map(k => k[0]), P = lista.map(k => k[1]), n = T.length, w = P[0].length;
  const M = P.map((p, i) => p.map((_, j) => i === 0 || i === n - 1 ? 0 : (P[i + 1][j] - P[i - 1][j]) / (T[i + 1] - T[i - 1])));
  return (t, out = new Array(w)) => {
    if (t <= T[0]) return P[0].slice(); if (t >= T[n - 1]) return P[n - 1].slice();
    let i = 0; while (t > T[i + 1]) i++;
    const h = T[i + 1] - T[i], u = (t - T[i]) / h, u2 = u * u, u3 = u2 * u;
    for (let j = 0; j < w; j++) out[j] = (2 * u3 - 3 * u2 + 1) * P[i][j] + (u3 - 2 * u2 + u) * h * M[i][j] + (3 * u2 - 2 * u3) * P[i + 1][j] + (u3 - u2) * h * M[i + 1][j];
    return out;
  };
}

/* ---- movimientos ---- */
const r = g => g * Math.PI / 180;
// Bateador diestro. +X va hacia el lanzador y +Z hacia el plato. t = 0 es el contacto.
const B = (t, pel, gp, gt, inc, lad, pi, pd, cab, mano, dir) => [t, [...postura({ pel, gp: r(gp), gt: r(gt), inc, lad, mi: [0, 0, 0], md: [0, 0, 0], pi: [pi[0], pi[1], pi[2], r(pi[3]), pi[4]], pd: [pd[0], pd[1], pd[2], r(pd[3]), pd[4]], cab: [r(cab[0]), cab[1]] }), ...mano, ...dir]];
export const swing = claves([
  B(-1.3, [-.03, .87, -.05], -8, -14, .2, 0, [.31, 0, 0, 14, 0], [-.33, 0, 0, -4, 0], [66, .05], [-.27, 1.36, .2], [-.3, .92, -.28]),
  B(-.62, [-.07, .85, -.05], -16, -28, .2, .04, [.27, .1, .02, 10, .25], [-.33, 0, 0, -4, 0], [68, .05], [-.37, 1.42, .12], [-.1, .95, -.32]),
  B(-.3, [.0, .83, -.04], -8, -30, .22, .03, [.5, .02, 0, 32, 0], [-.33, 0, 0, 2, .05], [66, .08], [-.39, 1.4, .14], [-.28, .9, -.36]),
  B(-.16, [.07, .82, -.03], 24, -10, .24, .06, [.52, 0, 0, 40, 0], [-.33, 0, 0, 16, .2], [58, .16], [-.22, 1.24, .28], [-.82, .5, -.24]),
  B(-.07, [.12, .83, -.02], 52, 22, .22, .1, [.52, 0, 0, 44, 0], [-.31, 0, .01, 40, .45], [46, .26], [.0, 1.08, .4], [-.8, -.02, .55]),
  B(0, [.15, .85, -.01], 72, 48, .16, .14, [.52, 0, 0, 46, 0], [-.28, 0, .02, 62, .7], [38, .3], [.21, 1.03, .46], [.1, -.07, .99]),
  B(.06, [.17, .87, 0], 82, 72, .08, .14, [.52, 0, 0, 48, 0], [-.26, 0, .03, 74, .85], [46, .2], [.46, 1.14, .34], [.93, .06, .3]),
  B(.14, [.18, .88, 0], 88, 96, -.02, .1, [.52, 0, 0, 50, 0], [-.25, 0, .03, 80, .92], [66, -.02], [.5, 1.36, .05], [.52, .3, -.8]),
  B(.3, [.18, .89, 0], 94, 118, -.1, .05, [.52, 0, 0, 50, 0], [-.24, 0, .03, 84, .98], [86, -.2], [.28, 1.5, -.19], [-.66, .28, -.7]),
  B(.6, [.17, .9, 0], 94, 122, -.12, .04, [.52, 0, 0, 50, 0], [-.23, 0, .03, 84, .98], [88, -.3], [.2, 1.5, -.22], [-.86, .02, -.45])
]);

// Lanzador diestro mirando a +Z (hacia el plato). t = 0 es la suelta.
const L = (t, o) => [t, postura(o)];
export const lanza = claves([
  L(-1.2, { pel: [0, .9, 0], gp: -.9, gt: -1.0, inc: .06, mi: [.06, 1.22, .24], md: [.0, 1.2, .22], pi: [.1, 0, .12, -1, 0], pd: [-.1, 0, -.12, -1.3, 0], cab: [-.1, .04] }),
  L(-.72, { pel: [0, .9, -.04], gp: -1.5, gt: -1.6, inc: .02, mi: [-.02, 1.3, .24], md: [-.1, 1.28, .2], pi: [.05, .62, .28, -1.2, .5], pd: [-.06, 0, -.1, -1.5, 0], cab: [-.1, .04] }),
  L(-.34, { pel: [.02, .8, .42], gp: -1.2, gt: -1.5, inc: .08, mi: [.12, 1.38, .98], md: [-.2, 1.12, -.22], pi: [.1, .14, 1.02, -.4, 0], pd: [-.06, 0, -.1, -1.4, .2], cab: [-.02, .04] }),
  L(-.12, { pel: [.04, .72, .78], gp: -.3, gt: -.8, inc: .1, mi: [.36, 1.2, 1.1], md: [-.46, 1.62, .42], pi: [.1, 0, 1.28, 0, 0], pd: [-.1, 0, 0, -.8, .8], cab: [0, .06] }),
  L(0, { pel: [.06, .72, .92], gp: .15, gt: .2, inc: .42, mi: [.3, 1.02, 1.06], md: [-.3, 1.72, 1.36], pi: [.1, 0, 1.28, 0, 0], pd: [-.14, .02, .12, -.3, 1.2], cab: [0, .02] }),
  L(.22, { pel: [.1, .76, 1.06], gp: .5, gt: .85, inc: .78, mi: [.36, .98, 1.02], md: [.3, .72, 1.55], pi: [.1, 0, 1.28, 0, 0], pd: [-.4, .34, .5, 0, .9], cab: [0, -.1] }),
  L(.6, { pel: [0, .84, 1.2], gp: .1, gt: .15, inc: .35, mi: [.28, 1.0, 1.6], md: [-.22, .96, 1.62], pi: [.2, 0, 1.28, .1, 0], pd: [-.26, 0, 1.2, -.1, 0], cab: [0, -.15] })
]);
export const enGuardia = t => postura({ pel: [0, .78 + Math.sin(t * 2) * .012, -.08], gp: 0, gt: 0, inc: .5, mi: [.22, .78, .42], md: [-.2, .78, .38], pi: [.3, 0, .04, .25, 0], pd: [-.3, 0, -.02, -.25, 0], cab: [0, -.02] });
export const agachado = t => postura({ pel: [0, .4, -.14], gp: 0, gt: .12, inc: .34 + Math.sin(t * 1.7) * .012, mi: [.1, .82, .5], md: [-.3, .52, -.02], pi: [.27, 0, .06, .5, .25], pd: [-.27, 0, .06, -.5, .25], cab: [0, .02] });
export function crearBate() {
  const g = perfil([[.001, 0], [.027, .004], [.027, .02], [.0155, .034], [.0145, .2], [.0165, .34], [.024, .48], [.034, .62], [.0365, .78], [.035, .85], [.024, .872], [.001, .877]], 18);
  const c = document.createElement('canvas'); c.width = 64; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#c68a4c'; x.fillRect(0, 0, 64, 512);
  for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(${i % 2 ? '90,50,20' : '235,190,130'},.16)`; x.fillRect((i * 29) % 64, 0, 1 + i % 3, 512); } // veta
  x.fillStyle = '#22262b'; x.fillRect(0, 330, 64, 180); x.fillStyle = 'rgba(255,255,255,.12)'; for (let y = 330; y < 510; y += 12) x.fillRect(0, y, 64, 2); x.fillStyle = '#7d1d14'; x.fillRect(8, 150, 26, 44);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace;
  const b = new Mesh(g, new MeshStandardMaterial({ map: t, roughness: .34 })); b.castShadow = true; return b;
}
