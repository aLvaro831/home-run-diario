// Estadio, aparcamiento, ciudad, mar, cielo y Luna. Plato en el origen, campo hacia -Z, metros.
import { Vector3, Group, Mesh, InstancedMesh, Points, BufferGeometry, BufferAttribute, Float32BufferAttribute, PlaneGeometry, SphereGeometry, CylinderGeometry, BoxGeometry, ConeGeometry, IcosahedronGeometry, CircleGeometry, MeshStandardMaterial, MeshLambertMaterial, MeshBasicMaterial, ShaderMaterial, CanvasTexture, Color, Matrix4, Object3D, SRGBColorSpace, RepeatWrapping, AdditiveBlending, BackSide, DoubleSide } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const LUNA = new Vector3(430, 1180, -3000), RLUNA = 170, COSTA = -588;
const rad = g => g * Math.PI / 180, mez = (a, b, t) => a + (b - a) * t, paso = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
let sem = 7; const azar = () => { sem = sem + 0x6D2B79F5 | 0; let t = Math.imul(sem ^ sem >>> 15, 1 | sem); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const textura = (c, rx, ry) => { const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; if (rx) { t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(rx, ry); } return t; };

// Distancia de la valla según el ángulo (0 = jardín central)
export function valla(a) { a = Math.abs(a); const f = rad(45); return Math.min(mez(136, 108, paso(rad(22), f, a)), a > f ? Math.max(18, 18 / Math.sin(Math.min(a - f, Math.PI / 2))) : 999); }
const fondo = a => mez(15, 31, paso(rad(42), rad(62), Math.abs(a))), pend = a => mez(.5, .64, paso(rad(42), rad(62), Math.abs(a)));
const polar = (a, r, y = 0) => [Math.sin(a) * r, y, -Math.cos(a) * r];

function anillo(n, cols, a0 = -Math.PI, a1 = Math.PI, uvU = 1) { // cols(a) -> [[radio, altura, v]...]
  const p = [], uv = [], ix = [], m = cols(0).length;
  for (let i = 0; i <= n; i++) { const a = mez(a0, a1, i / n); cols(a).forEach(([r, y, v]) => { p.push(...polar(a, r, y)); uv.push(i / n * uvU, v); }); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(p, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

function ruidoCesped(g, w, h, n) { for (let i = 0; i < n; i++) { g.fillStyle = azar() < .5 ? 'rgba(10,40,15,.16)' : 'rgba(150,205,110,.1)'; g.fillRect(azar() * w, azar() * h, 1 + azar() * 2, 2 + azar() * 4); } }

function campo() {
  const A = 300, B = 200, px = 7, cv = lienzo(A * px, B * px, (g, w, h) => {
    const X = x => (x + A / 2) * px, Z = z => (z + 155) * px; // z de -155 a 45
    g.fillStyle = '#8a5d39'; g.fillRect(0, 0, w, h);
    const borde = k => { g.beginPath(); for (let i = 0; i <= 180; i++) { const a = -Math.PI + i / 180 * 2 * Math.PI, r = valla(a) - k, p = polar(a, r); g.lineTo(X(p[0]), Z(p[2])); } g.closePath(); };
    g.save(); borde(4.6); g.clip(); g.fillStyle = '#2f7a35'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { if (i % 2) { g.fillStyle = 'rgba(120,200,90,.17)'; g.save(); g.translate(X(0), Z(0)); g.rotate(Math.PI / 4); g.fillRect((i - 20) * 7.5 * px, -w, 7.5 * px, w * 2); g.restore(); } if (i % 2) { g.fillStyle = 'rgba(0,30,0,.12)'; g.save(); g.translate(X(0), Z(0)); g.rotate(-Math.PI / 4); g.fillRect((i - 20) * 7.5 * px, -w, 7.5 * px, w * 2); g.restore(); } }
    g.restore();
    g.fillStyle = '#9b6a42'; g.beginPath(); g.arc(X(0), Z(-18.4), 29 * px, 0, 7); g.save(); g.clip(); g.beginPath(); g.moveTo(X(0), Z(5)); g.lineTo(X(-60), Z(-55)); g.lineTo(X(0), Z(-120)); g.lineTo(X(60), Z(-55)); g.fill(); g.restore();
    g.fillStyle = '#33803a'; g.beginPath(); for (const [x, z] of [[0, -3.5], [17, -19.4], [0, -35.5], [-17, -19.4]]) g.lineTo(X(x), Z(z)); g.fill();
    g.fillStyle = '#9b6a42'; g.beginPath(); g.arc(X(0), Z(-18.4), 2.9 * px, 0, 7); g.fill(); g.beginPath(); g.arc(X(0), Z(0), 4.6 * px, 0, 7); g.fill();
    g.strokeStyle = '#f4f1e8'; g.lineWidth = .16 * px * 1.6; for (const s of [1, -1]) { g.beginPath(); g.moveTo(X(1.2 * s), Z(-1.2)); g.lineTo(X(76 * s), Z(-76)); g.stroke(); }
    ruidoCesped(g, w, h, 90000);
  });
  const m = new Mesh(new PlaneGeometry(A, B), new MeshStandardMaterial({ map: textura(cv), roughness: .95 })); m.rotation.x = -Math.PI / 2; m.position.z = -55; m.receiveShadow = true;
  return m;
}
function zonaPlato() { // detalle cercano: tierra, cajas de bateo y plato
  const px = 100, n = 10.24 * px, cv = lienzo(n, n, (g, w) => {
    const c = w / 2, X = v => c + v * px, Z = X;
    g.beginPath(); g.arc(c, c, 4.6 * px, 0, 7); g.fillStyle = '#9b6a42'; g.fill(); g.save(); g.clip();
    for (let i = 0; i < 26000; i++) { const q = azar(); g.fillStyle = q < .5 ? `rgba(60,34,16,${.1 + q * .3})` : `rgba(214,168,120,${q * .22})`; const s = 1 + azar() * 4; g.fillRect(azar() * w, azar() * w, s, s * .7); }
    for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(70,40,20,.2)'; g.beginPath(); g.ellipse(X(-1 + (azar() - .5) * 1.3), Z((azar() - .5) * 1.8), 7, 16, azar() * 3, 0, 7); g.fill(); } // pisadas
    g.strokeStyle = 'rgba(248,245,236,.9)'; g.lineWidth = 9; for (const s of [-1, 1]) g.strokeRect(X(s > 0 ? .42 : -1.64), Z(-1.15), 1.22 * px, 1.83 * px);
    g.restore(); g.fillStyle = '#fbfaf5'; g.beginPath(); for (const [x, z] of [[-.22, -.45], [.22, -.45], [.22, -.23], [0, 0], [-.22, -.23]]) g.lineTo(X(x), Z(z)); g.fill();
    g.globalCompositeOperation = 'destination-in'; const q = g.createRadialGradient(c, c, 3.9 * px, c, c, 4.6 * px); q.addColorStop(0, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w);
  });
  const m = new Mesh(new PlaneGeometry(10.24, 10.24), new MeshStandardMaterial({ map: textura(cv), roughness: 1, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.rotation.x = -Math.PI / 2; m.position.y = .015; m.receiveShadow = true; return m;
}

function gradas(G, uPub) {
  const filas = textura(lienzo(8, 256, (g, w, h) => { g.fillStyle = '#39444f'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = '#1d252d'; g.fillRect(0, y, w, 6); g.fillStyle = '#5a6773'; g.fillRect(0, y + 6, w, 2); } }), 1, 1);
  G.add(new Mesh(anillo(220, a => { const R = valla(a) + .6, f = fondo(a), k = pend(a); return [[R, 3.2, 0], [R + f, 3.2 + f * k, 1]]; }), new MeshLambertMaterial({ map: filas, side: DoubleSide })));
  const muro = textura(lienzo(2048, 64, (g, w, h) => { g.fillStyle = '#12503d'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.25)'; for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 1, h); g.fillStyle = '#ffc53d'; g.fillRect(0, 0, w, 7); }), 1, 1);
  G.add(new Mesh(anillo(220, a => [[valla(a), 0, 0], [valla(a), 3.3, 1], [valla(a) + .6, 3.3, 1]]), new MeshLambertMaterial({ map: muro, side: DoubleSide })));
  const fach = textura(lienzo(256, 128, (g, w, h) => { g.fillStyle = '#2b3440'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { g.fillStyle = '#1b222b'; g.fillRect(x, 0, 6, h); for (let y = 14; y < 110; y += 32) { g.fillStyle = azar() < .75 ? '#ffd58a' : '#3c4753'; g.fillRect(x + 10, y, 16, 17); } } }), 70, 1);
  G.add(new Mesh(anillo(220, a => { const r = valla(a) + .6 + fondo(a), y = 3.2 + fondo(a) * pend(a); return [[r, y, 1], [r + .1, y + 1.4, 1], [r + .5, y + 1.4, 1], [r + .5, 0, 0]]; }), new MeshBasicMaterial({ map: fach, color: '#8f949c', side: DoubleSide })));
  for (const s of [1, -1]) { // cubierta de la tribuna
    const g = anillo(90, a => { const b = valla(a) + fondo(a), y = 3.2 + fondo(a) * pend(a) + 7; return [[b - 15, y + 1, 0], [b + 2, y, 1], [b + 2, y - .8, 1], [b - 15, y + .4, 0]]; }, s > 0 ? rad(64) : -Math.PI, s > 0 ? Math.PI : -rad(64));
    G.add(new Mesh(g, new MeshLambertMaterial({ color: '#3a4550', emissive: '#10161d', side: DoubleSide })));
    const po = new Mesh(new CylinderGeometry(.14, .14, 14, 8), new MeshBasicMaterial({ color: '#ffd23e' })); po.position.set(...polar(s * rad(45), 108, 7)); G.add(po);
  }
  // público
  const sit = [];
  for (let i = 0; i < 400000 && sit.length < 6200; i++) { const a = (azar() * 2 - 1) * Math.PI, R = valla(a), q = Math.floor(azar() * 30) / 30, f = fondo(a); if (azar() * 150 > R + f * q + 18) continue; const d = .9 + q * (f - 1.8); sit.push([a, R + .6 + d, 3.2 + d * pend(a)]); }
  const cuerpo = new CylinderGeometry(.17, .27, .78, 6); cuerpo.translate(0, .42, 0); const cab = new IcosahedronGeometry(.16, 1); cab.translate(0, .98, 0); const brz = new BoxGeometry(.1, .6, .12), b2 = brz.clone(); brz.rotateZ(-.45); b2.rotateZ(.45); brz.translate(.3, .95, 0); b2.translate(-.3, .95, 0);
  const salto = ma => { ma.onBeforeCompile = s => { s.uniforms.uT = uPub.t; s.uniforms.uE = uPub.e; s.vertexShader = 'uniform float uT,uE;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position; float fa=instanceMatrix[3].x*3.7+instanceMatrix[3].z*2.3; float al=abs(sin(uT*(4.+sin(fa)*1.2)+fa)); if(abs(position.x)>.24&&position.y>.6) transformed.y+=(uE*al-.5)*.7; transformed.y+=al*uE*.55;'); }; return ma; };
  const mc = new InstancedMesh(mergeGeometries([cuerpo, brz, b2].map(g => g.index ? g.toNonIndexed() : g)), salto(new MeshLambertMaterial()), sit.length), mh = new InstancedMesh(cab, salto(new MeshLambertMaterial()), sit.length);
  const o = new Object3D(), c = new Color(), ropa = ['#e9dcc0', '#d5392c', '#3f78bd', '#f0b84a', '#6fa088', '#ffffff', '#31465c', '#d5392c', '#8b4a9c'], piel = ['#e0ac84', '#c98f68', '#8d5a3b', '#f0c9a8'];
  sit.forEach(([a, r, y], i) => { o.position.set(...polar(a, r, y)); o.rotation.y = -a; o.scale.setScalar(.9 + azar() * .25); o.updateMatrix(); mc.setMatrixAt(i, o.matrix); mh.setMatrixAt(i, o.matrix); mc.setColorAt(i, c.set(ropa[Math.floor(azar() * 9)])); mh.setColorAt(i, c.set(piel[Math.floor(azar() * 4)])); });
  mc.frustumCulled = mh.frustumCulled = false; G.add(mc, mh);
}

export function cochesEn() { const l = []; for (let f = 0; f < 7; f++) for (const s of [-1, 1]) for (let x = -118; x <= 118; x += 2.9) if (azar() < .8) l.push([x, -170 - f * 17.5 + s * 6.2, s > 0 ? 0 : Math.PI]); for (let z = -300; z > -580; z -= 7) for (const s of [-1, 1]) if (azar() < .6) l.push([s * 15.6, z, s > 0 ? Math.PI : 0]); return l; }

export function crearMundo() {
  const mundo = new Group(), uPub = { t: { value: 0 }, e: { value: .15 } }, luces = [];
  mundo.add(campo(), zonaPlato());
  gradas(mundo, uPub);
  // montículo y bases
  const mo = new Mesh(new CylinderGeometry(.7, 2.8, .25, 40), new MeshStandardMaterial({ color: '#a06e45', roughness: 1 })); mo.position.set(0, .115, -18.4); mo.receiveShadow = true; mundo.add(mo);
  const go = new Mesh(new BoxGeometry(.61, .04, .15), new MeshStandardMaterial({ color: '#fff' })); go.position.set(0, .255, -18.4); mundo.add(go);
  for (const [x, z] of [[19.4, -19.4], [0, -38.8], [-19.4, -19.4]]) { const b = new Mesh(new BoxGeometry(.42, .1, .42), new MeshStandardMaterial({ color: '#fffdf5' })); b.position.set(x, .05, z); b.rotation.y = Math.PI / 4; b.castShadow = true; mundo.add(b); }
  // focos
  const torres = [], panel = [];
  for (const a of [-118, -64, -30, 30, 64, 118].map(rad)) {
    const r = valla(a) + fondo(a) + 7, h = 50, t = new CylinderGeometry(.5, .9, h, 8); t.translate(...polar(a, r, h / 2)); torres.push(t);
    const p = new BoxGeometry(15, 8, .8); p.lookAt(new Vector3(0, -38, 1 * r)); p.rotateY(Math.PI); const q = new Object3D(); q.position.set(...polar(a, r, h + 3)); q.lookAt(0, 5, -20); q.updateMatrix(); const pp = new BoxGeometry(15, 8, .8); pp.applyMatrix4(q.matrix); torres.push(pp);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const l = new CircleGeometry(1.1, 10); l.translate(-5.8 + i * 2.9, -2.5 + j * 2.5, .5); l.applyMatrix4(q.matrix); panel.push(l); const c = new Vector3(-5.8 + i * 2.9, -2.5 + j * 2.5, 1.2).applyMatrix4(q.matrix); luces.push([c.x, c.y, c.z, 11, '#dcebff', .5]); }
    const c = new Vector3(0, 0, 2).applyMatrix4(q.matrix); luces.push([c.x, c.y, c.z, 62, '#b9d4ff', .34]);
  }
  mundo.add(new Mesh(mergeGeometries(torres), new MeshLambertMaterial({ color: '#37434f' })), new Mesh(mergeGeometries(panel), new MeshBasicMaterial({ color: '#ffffff' })));
  // marcador gigante
  const marco = new Group(), cvM = document.createElement('canvas'); cvM.width = 1024; cvM.height = 480; const tM = textura(cvM);
  const caja = new Mesh(new BoxGeometry(47, 23, 2), new MeshLambertMaterial({ color: '#f1e9d6' })); caja.position.z = -1.2;
  const pant = new Mesh(new PlaneGeometry(44.5, 20.6), new MeshBasicMaterial({ map: tM })); marco.add(caja, pant);
  for (const x of [-15, 15]) { const p = new Mesh(new BoxGeometry(2, 22, 2), new MeshLambertMaterial({ color: '#37434f' })); p.position.set(x, -18, -1.5); marco.add(p); }
  marco.position.set(0, 25.5, -156); mundo.add(marco);
  // suelo exterior, aparcamiento y avenida
  const suelo = new Mesh(new PlaneGeometry(3600, 1700), new MeshLambertMaterial({ color: '#1c2626' })); suelo.rotation.x = -Math.PI / 2; suelo.position.set(0, -.5, COSTA + 850); mundo.add(suelo);
  const lot = new Mesh(new PlaneGeometry(250, 134), new MeshStandardMaterial({ roughness: .8, map: textura(lienzo(1000, 536, (g, w, h) => { g.fillStyle = '#3c4147'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16000; i++) { g.fillStyle = azar() < .5 ? 'rgba(0,0,0,.15)' : 'rgba(255,255,255,.06)'; g.fillRect(azar() * w, azar() * h, 2, 2); } g.fillStyle = 'rgba(240,240,230,.8)'; for (let f = 0; f < 7; f++) for (const s of [-1, 1]) for (let x = -119.5; x <= 120; x += 2.9) g.fillRect((x + 125) * 4, (134 - (158 - 170 - f * 17.5 + s * 6.2) * -1 + 0) * 4 - 10.4, 1.2, 20.8); })) })); lot.rotation.x = -Math.PI / 2; lot.position.set(0, -.06, -225); lot.receiveShadow = true; mundo.add(lot);
  const ave = new Mesh(new PlaneGeometry(40, 296), new MeshStandardMaterial({ roughness: .75, map: textura(lienzo(320, 256, (g, w, h) => { g.fillStyle = '#6a6d70'; g.fillRect(0, 0, w, h); g.fillStyle = '#34383d'; g.fillRect(22, 0, w - 44, h); for (let i = 0; i < 3500; i++) { g.fillStyle = azar() < .5 ? 'rgba(0,0,0,.2)' : 'rgba(255,255,255,.06)'; g.fillRect(azar() * w, azar() * h, 2, 2); } g.fillStyle = '#ffc93d'; g.fillRect(w / 2 - 5, 0, 3, h); g.fillRect(w / 2 + 3, 0, 3, h); g.fillStyle = '#e8e8e2'; for (const x of [90, 228]) g.fillRect(x, 0, 3, h * .5); }), 1, 9.25) })); ave.rotation.x = -Math.PI / 2; ave.position.set(0, -.08, -440); ave.receiveShadow = true; mundo.add(ave);
  // edificios: una sola malla; cada ventana ocupa 3x3 m reales
  const bl = [], vent = textura(lienzo(512, 512, (g) => { g.fillStyle = '#1b222c'; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const q = azar(); g.fillStyle = q < .3 ? ['#ffd991', '#ffc46b', '#fff0c9', '#bcdcff'][Math.floor(azar() * 4)] : '#2c3745'; g.globalAlpha = q < .3 ? .55 + azar() * .45 : 1; g.fillRect(x * 32 + 7, y * 32 + 7, 18, 20); g.globalAlpha = 1; } }), 1, 1); vent.wrapS = vent.wrapT = RepeatWrapping;
  const techo = [];
  for (let x = 37; x < 420; x += 35) for (const s of [1, -1]) for (let z = -312; z > COSTA + 14; z -= 37) {
    const alto = 14 + azar() * azar() * 62 + (x < 120 ? 10 : 0), w = 21 + azar() * 8, d = 22 + azar() * 8, g = new BoxGeometry(w, alto, d), uv = g.attributes.uv, n = g.attributes.normal, o = Math.floor(azar() * 16) / 16;
    for (let i = 0; i < uv.count; i++) { const l = Math.abs(n.getX(i)) > .5 ? d : w; if (Math.abs(n.getY(i)) > .5) uv.setXY(i, .01, .01); else uv.setXY(i, o + uv.getX(i) * Math.round(l / 3) / 16, o + uv.getY(i) * Math.round(alto / 3) / 16); }
    const px = s * (x + azar() * 4), pz = z + azar() * 5; g.translate(px, alto / 2 - .1, pz); bl.push(g);
    const t = new BoxGeometry(4 + azar() * 4, 3, 4); t.translate(px + azar() * 5, alto + 1.4, pz); techo.push(t); if (alto > 55) { luces.push([px, alto + 4, pz, 5, '#ff5040', .8]); }
  }
  mundo.add(new Mesh(mergeGeometries(bl), new MeshBasicMaterial({ map: vent })), new Mesh(mergeGeometries(techo), new MeshLambertMaterial({ color: '#3a4656' })));
  // farolas y árboles
  const far = [], arb = [], trn = [];
  const farola = (x, z) => { const p = new CylinderGeometry(.09, .13, 8, 6); p.translate(x, 4, z); far.push(p); luces.push([x, 8, z, 5.5, '#ffd49a', .85]); };
  for (let z = -304; z > COSTA + 6; z -= 24) for (const s of [1, -1]) farola(s * 18.6, z);
  for (let z = -178.7; z > -290; z -= 35) for (let x = -105; x <= 105; x += 42) farola(x, z);
  for (let x = -280; x <= 280; x += 28) farola(x, COSTA + 3);
  const arbol = (x, z, k) => { const t = new CylinderGeometry(.18 * k, .28 * k, 2.4 * k, 6); t.translate(x, 1.2 * k, z); trn.push(t); for (let i = 0; i < 3; i++) { const c = new IcosahedronGeometry((1.7 - i * .3) * k, 1); c.translate(x + (azar() - .5) * k, (3 + i * 1.1) * k, z + (azar() - .5) * k); arb.push(c); } };
  for (let z = -292; z > COSTA + 10; z -= 12) for (const s of [1, -1]) arbol(s * 22.6, z, .9 + azar() * .4);
  for (let i = 0; i < 130; i++) { const s = azar() < .5 ? -1 : 1; arbol(s * (130 + azar() * 190), -150 - azar() * 135, 1.2 + azar()); }
  mundo.add(new Mesh(mergeGeometries(far), new MeshLambertMaterial({ color: '#4b5660' })), new Mesh(mergeGeometries(arb), new MeshLambertMaterial({ color: '#2d6a3b', flatShading: true })), new Mesh(mergeGeometries(trn), new MeshLambertMaterial({ color: '#5a4030' })));
  // coches
  const pinta = (g, c) => { g = g.index ? g.toNonIndexed() : g; const a = new Float32Array(g.attributes.position.count * 3), q = new Color(c); for (let i = 0; i < a.length; i += 3) q.toArray(a, i); g.setAttribute('color', new BufferAttribute(a, 3)); return g; };
  const caj = (w, h, l, x, y, z, c, est = 1) => { const g = new BoxGeometry(w, h, l), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setZ(i, p.getZ(i) * est); p.setX(i, p.getX(i) * (est < 1 ? .86 : 1)); } g.translate(x, y, z); g.computeVertexNormals(); return pinta(g, c); };
  const ruedas = []; for (const x of [-.82, .82]) for (const z of [-1.35, 1.35]) { const r = new CylinderGeometry(.33, .33, .22, 12); r.rotateZ(Math.PI / 2); r.translate(x, .33, z); ruedas.push(pinta(r, '#111418')); }
  const coche = mergeGeometries([caj(1.8, .55, 4.3, 0, .62, 0, '#ffffff'), caj(1.62, .55, 2.5, 0, 1.15, -.15, '#1a2430', .68), caj(1.36, .05, 1.55, 0, 1.43, -.15, '#ffffff'), caj(.36, .14, .05, -.62, .7, 2.16, '#fff6d8'), caj(.36, .14, .05, .62, .7, 2.16, '#fff6d8'), caj(.36, .14, .05, -.62, .7, -2.16, '#ff3b30'), caj(.36, .14, .05, .62, .7, -2.16, '#ff3b30'), ...ruedas]);
  const lc = cochesEn(), co = new InstancedMesh(coche, new MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .25 }), lc.length), o3 = new Object3D(), cc = new Color();
  lc.forEach(([x, z, a], i) => { o3.position.set(x, -.05, z); o3.rotation.y = a + (azar() - .5) * .05; o3.updateMatrix(); co.setMatrixAt(i, o3.matrix); co.setColorAt(i, cc.set(['#c8ccd0', '#8f1f1a', '#24364d', '#e8e6e0', '#22262b', '#4c6a8c', '#b98a2c', '#55616b'][Math.floor(azar() * 8)])); }); co.frustumCulled = false; co.castShadow = true; mundo.add(co);
  // mar y orilla de enfrente
  const uMar = { t: { value: 0 } };
  const mar = new Mesh(new PlaneGeometry(5200, 2600, 1, 1), new ShaderMaterial({ uniforms: { uT: uMar.t, uL: { value: LUNA.clone().normalize() } }, vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }', fragmentShader: `uniform float uT; uniform vec3 uL; varying vec3 w;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    float ola(vec2 p){return n(p*.16+vec2(uT*.35,uT*.2))*1.+n(p*.45-vec2(uT*.5,uT*.3))*.5+n(p*1.3+uT*.8)*.22;}
    void main(){ vec3 v=normalize(cameraPosition-w); float d=length(cameraPosition-w), k=1./(1.+d*.0016); vec2 p=w.xz; float e=.4; float a=ola(p); vec3 N=normalize(vec3((a-ola(p+vec2(e,0)))*k*2.2,1.,(a-ola(p+vec2(0,e)))*k*1.6));
      float fr=pow(1.-max(dot(v,N),0.),4.); vec3 R=reflect(-v,N); vec3 c=mix(vec3(.002,.011,.022),vec3(.018,.042,.075),fr); c+=vec3(1.,.95,.82)*pow(max(dot(R,uL),0.),60.)*.9; c+=vec3(1.,.75,.4)*(1.-smoothstep(0.,90.,abs(w.z-(${COSTA.toFixed(1)}))))*.06*(.4+a);
      c=mix(c,vec3(.022,.042,.068),smoothstep(700.,2400.,d)); gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` })); mar.rotation.x = -Math.PI / 2; mar.position.set(0, -1.6, COSTA - 1300); mundo.add(mar);
  const mal = new Mesh(new BoxGeometry(1600, 3, 5), new MeshLambertMaterial({ color: '#6d7680' })); mal.position.set(0, -1.45, COSTA + .5); mundo.add(mal);
  for (let i = 0; i < 260; i++) luces.push([(azar() - .5) * 3400, 2 + azar() * azar() * 50, COSTA - 1500 - azar() * 120, 9, azar() < .7 ? '#ffcf8a' : '#bcd8ff', .7]);
  for (let i = 0; i < 9; i++) { const x = (azar() - .5) * 700 + (i % 2 ? 120 : -120), z = COSTA - 90 - azar() * 420, g = new Group(), h = new Mesh(new CylinderGeometry(2.1, 1.1, 1.6, 8), new MeshLambertMaterial({ color: '#e9e4d6' })); h.scale.set(1, 1, 3); h.position.y = .3; const v = new Mesh(new ConeGeometry(2.6, 9, 3), new MeshLambertMaterial({ color: '#f5f0e2', emissive: '#2a2a30' })); v.scale.z = .1; v.position.set(0, 6, 0); v.rotation.y = 1.57; g.add(h, v); g.position.set(x, -1.2, z); g.rotation.y = azar() * 6; mundo.add(g); luces.push([x, 3, z, 4, '#ffdca0', .9]); }
  // luces como halos
  const halo = textura(lienzo(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(.12, 'rgba(255,255,255,.75)'); q.addColorStop(.35, 'rgba(255,255,255,.16)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));
  const gh = new BufferGeometry(), P = [], C = [], S = []; for (const [x, y, z, s, c, a] of luces) { P.push(x, y, z); const q = new Color(c).multiplyScalar(a); C.push(q.r, q.g, q.b); S.push(s); }
  gh.setAttribute('position', new Float32BufferAttribute(P, 3)); gh.setAttribute('color', new Float32BufferAttribute(C, 3)); gh.setAttribute('tam', new Float32BufferAttribute(S, 1));
  const uEsc = { value: 800 }; const halos = new Points(gh, new ShaderMaterial({ uniforms: { uEsc, t: { value: halo } }, transparent: true, depthWrite: false, blending: AdditiveBlending, vertexShader: 'attribute float tam; attribute vec3 color; varying vec3 c; uniform float uEsc; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); c=color; gl_Position=projectionMatrix*p; gl_PointSize=min(420.,max(2.,tam*uEsc/-p.z)); }', fragmentShader: 'uniform sampler2D t; varying vec3 c; void main(){ gl_FragColor=vec4(c*texture2D(t,gl_PointCoord).rgb*texture2D(t,gl_PointCoord).a,1.); }' })); halos.frustumCulled = false; mundo.add(halos);

  // cielo
  const uAlt = { value: 0 };
  const cielo = new Mesh(new SphereGeometry(5200, 32, 20), new ShaderMaterial({ side: BackSide, depthWrite: false, uniforms: { uAlt }, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform float uAlt; varying vec3 d; float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
    void main(){ vec3 n=normalize(d); float y=n.y; vec3 c=mix(vec3(.075,.13,.2),vec3(.008,.02,.055),smoothstep(-.02,.5,y)); c+=vec3(.22,.13,.07)*exp(-abs(y)*9.)*.55; c=mix(c,vec3(.002,.003,.01),uAlt);
      vec3 p=n*170.; vec3 i=floor(p); float s=h(i); vec3 q=fract(p)-.5; float e=smoothstep(.22,.0,length(q))*step(.985,s); c+=e*(.35+.65*h(i+3.))*mix(smoothstep(.04,.4,y)*.8,1.4,uAlt); gl_FragColor=vec4(c,1.);
     
      #include <colorspace_fragment>
    }` })); cielo.renderOrder = -2;

  // Luna con mares y cráteres
  const tl = lienzo(1024, 512, (g, w, h) => { g.fillStyle = '#c9c5b8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const x = azar() * w, y = h * (.2 + azar() * .6), r = 25 + azar() * 70, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(98,96,96,.55)'); q.addColorStop(1, 'rgba(98,96,96,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } for (let i = 0; i < 900; i++) { const x = azar() * w, y = azar() * h, r = 1 + azar() ** 4 * 17; g.fillStyle = 'rgba(70,68,68,.35)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,252,240,.5)'; g.lineWidth = Math.max(.6, r * .16); g.beginPath(); g.arc(x, y, r, 2.4, 5.2); g.stroke(); } });
  const tL = textura(tl), luna = new Mesh(new SphereGeometry(RLUNA, 72, 48), new MeshStandardMaterial({ map: tL, bumpMap: tL, bumpScale: 9, roughness: 1, emissive: '#8d8a80', emissiveMap: tL, emissiveIntensity: .75, fog: false })); luna.position.copy(LUNA);
  const tie = textura(lienzo(1024, 512, (g, w, h) => { g.fillStyle = '#1c56a0'; g.fillRect(0, 0, w, h); for (let c = 0; c < 8; c++) { let x = azar() * w, y = h * (.2 + azar() * .6); for (let i = 0; i < 70; i++) { x += (azar() - .5) * 44; y += (azar() - .5) * 34; g.fillStyle = azar() < .6 ? '#4f8a4b' : '#a89a63'; g.beginPath(); g.ellipse(x, y, 10 + azar() * 26, 8 + azar() * 18, azar() * 3, 0, 7); g.fill(); } } g.fillStyle = '#eef4f8'; g.fillRect(0, 0, w, 26); g.fillRect(0, h - 30, w, 30); for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.ellipse(azar() * w, azar() * h, 12 + azar() * 60, 3 + azar() * 8, (azar() - .5) * .5, 0, 7); g.fill(); } }));
  const tierra = new Mesh(new SphereGeometry(300, 48, 32), new MeshStandardMaterial({ map: tie, roughness: 1, emissive: '#26415f', emissiveMap: tie, emissiveIntensity: .7, fog: false })); tierra.visible = false;

  return { mundo, cielo, luna, tierra, marco, pant, cvM, tM, uPub, uMar, uAlt, uEsc };
}
export { azar as semillaAzar, lienzo, textura };
